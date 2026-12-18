import { beforeEach, describe, expect, it, vi } from "vitest";
import { RequestFieldsSchema } from "@/contracts";
import { LiveProvider, rankContacts } from "./index";
import { resetLiveGuards } from "./providers/live-search/guard";
import { domainStem, maxQueriesFromEnv } from "./providers/live";
import { roleFit, rolePlan } from "./roleTarget";

const NOW = new Date("2026-12-18T10:00:00Z");
const env = { SEARCH_PROVIDER: "tavily", TAVILY_API_KEY: "k-test" };
const fields = (o: object = {}) =>
  RequestFieldsSchema.parse({
    need: "KPMG partnership for accounts receivable",
    requestType: "referral_advisory",
    product: "Accounts Receivable",
    companies: [{ name: "KPMG" }],
    ...o,
  });
const li = (slug: string, title: string, content = "") => ({
  url: `https://www.linkedin.com/in/${slug}`,
  title,
  content,
});
const fetchOf = (results: unknown[], calls: string[] = []) =>
  (async (_u: RequestInfo | URL, init?: RequestInit) => {
    calls.push(JSON.parse(String(init?.body)).query);
    return new Response(JSON.stringify({ results }), { status: 200 });
  }) as typeof fetch;
const mk = (results: unknown[], e: Record<string, string> = env, calls: string[] = []) =>
  new LiveProvider({ env: e, fetchImpl: fetchOf(results, calls), now: () => NOW, userKey: "u" });

beforeEach(() => resetLiveGuards());

const MIX = [
  li("a1", "Anita Rao - Director, Technology Alliances - KPMG India | LinkedIn"),
  li("a2", "Ravi Shah - Partner, Finance Transformation - KPMG India | LinkedIn"),
  li("a3", "Tina Roy - Tax Intern - KPMG India | LinkedIn"),
  li("a4", "Sam Lee - Talent Acquisition Partnerships Recruiter - KPMG | LinkedIn"),
  li("a5", "Neha Das - Head of Alliances - Acme Software | LinkedIn", "Previously at KPMG India."),
  li("a6", "Omar Khan - Order to Cash Practice Lead - KPMG India | LinkedIn"),
  li("a7", "Priya Nair - Audit Manager - KPMG India | LinkedIn"),
  li("a8", "Kiran Pal - Student - KPMG | LinkedIn"),
];

describe("role plan", () => {
  it("maps request type and product to clusters", () => {
    const ids = (f: object) => rolePlan(fields(f)).clusters.map((c) => c.id);
    expect(ids({})).toEqual(["partnerships", "advisory", "erp"]);
    expect(ids({ requestType: "direct_sales", product: "Accounts Payable", need: "sell to Tata" })).toEqual([
      "exec",
      "ops_ap",
    ]);
    expect(ids({ requestType: "technical_partnership" })).toEqual([
      "partnerships",
      "advisory",
      "ops_ar",
      "technical",
      "payments_tech",
    ]);
  });
  it("scores titles and applies negatives", () => {
    const plan = rolePlan(fields({ requestType: "direct_sales", product: "Accounts Payable" }));
    expect(roleFit("VP, Finance", plan).score).toBeGreaterThan(0.8);
    expect(roleFit("Head of Accounts Payable", plan).matched).toContain("accounts payable");
    expect(roleFit("Finance Intern", plan).negative).toBe("intern");
    expect(roleFit("Sales Development Representative, Finance", plan).score).toBe(0);
    expect(roleFit("Software Engineer", plan).score).toBe(0);
    const small = rolePlan(fields({ requestType: "direct_sales", need: "direct sales to small companies" }));
    expect(small.negatives).not.toContain("sdr");
  });
  it("parses helpers", () => {
    expect(domainStem("https://www.kpmg.com/in")).toBe("kpmg");
    expect(domainStem("tata.co.in")).toBe("tata");
    expect(maxQueriesFromEnv({})).toBe(4);
    expect(maxQueriesFromEnv({ SEARCH_MAX_QUERIES_PER_COMPANY: "2" })).toBe(2);
  });
});

describe("KPMG partnership + accounts receivable", () => {
  it("keeps only relevant KPMG people with a why-reason", async () => {
    const calls: string[] = [];
    const out = await rankContacts(fields(), [mk(MIX, env, calls)], { now: NOW });
    expect(out.contacts.map((r) => r.contact.fullName).sort()).toEqual(["Anita Rao", "Omar Khan", "Ravi Shah"]);
    const top = out.contacts[0];
    expect(top.fitReason).toMatch(
      /^Why this person: matched role terms "[^"]+".*headline "Anita Rao - Director, Technology Alliances - KPMG India \| LinkedIn"/,
    );
    expect(out.contacts.find((r) => r.contact.fullName === "Anita Rao")?.role).toBe("lead");
    expect(out.noResults).toEqual([]);
    expect(out.searchPlan).toEqual([
      {
        company: "KPMG",
        roles: [
          "Alliances, ecosystem and partnerships leads",
          "Finance transformation and CFO advisory practice leads",
          "ERP and enterprise applications practice leads",
        ],
      },
    ]);
    expect(calls).toHaveLength(4);
    expect(calls[0]).toMatch(
      /^"KPMG" \("Partner" OR "Principal" OR "Managing Director"\) \("technology alliances".*"alliances".*\) India site:linkedin\.com\/in$/,
    );
  });

  it("caps queries by env and adds the domain disambiguator", async () => {
    const calls: string[] = [];
    const f = fields({ companies: [{ name: "Acme", domain: "acme-corp.com" }] });
    await mk([], { ...env, SEARCH_MAX_QUERIES_PER_COMPANY: "2" }, calls).search(f);
    expect(calls).toHaveLength(3);
    expect(calls[0]).toContain('"acme-corp"');
  });

  it("returns an honest note when nobody survives", async () => {
    const p = mk([li("x", "Priya Nair - Audit Manager - KPMG India | LinkedIn")]);
    const out = await rankContacts(fields(), [p], { now: NOW });
    expect(out.contacts).toEqual([]);
    expect(out.noResults).toEqual(["KPMG"]);
    expect(out.notices).toEqual([
      "No people at KPMG matched the roles for KPMG partnership for accounts receivable. Broaden the roles or import a list.",
    ]);
  });
});

describe("direct sales accounts payable", () => {
  it("picks finance heads and sorts by role-fit before seniority", async () => {
    const f = fields({
      requestType: "direct_sales",
      product: "Accounts Payable",
      need: "direct sales of our AP product to Tata",
      companies: [{ name: "Tata" }],
    });
    const res = [
      li("b1", "Asha Iyer - Chief Financial Officer - Tata Motors | LinkedIn"),
      li("b2", "Dev Menon - Head of Accounts Payable - Tata Steel | LinkedIn"),
      li("b3", "Lena Fox - Vice President, Finance - Tata Consumer Products | LinkedIn"),
      li("b4", "Sid Jain - Sales Development Representative - Tata Digital | LinkedIn"),
      li("b5", "Maya Bose - HR Business Partner, Finance - Tata Motors | LinkedIn"),
      li("b6", "Raj Kohli - Finance Intern - Tata Steel | LinkedIn"),
      li("b7", "Tara Sen - VP Marketing - Tata Motors | LinkedIn"),
      li("b8", "Joe Black - CFO - Other Corp | LinkedIn", "Tata alumni"),
    ];
    const out = await rankContacts(f, [mk(res)], { now: NOW });
    expect(out.contacts.map((r) => r.contact.fullName)).toEqual(["Asha Iyer", "Dev Menon", "Lena Fox"]);
    expect(out.contacts[0].role).toBe("executive_sponsor");
    expect(out.contacts[1].role).toBe("lead");
  });
});

it("honours maxPerCompany of 5 default", async () => {
  const res = Array.from({ length: 9 }, (_, i) =>
    li(`c${i}`, `Person${String.fromCharCode(97 + i)} Name - Head of Alliances - KPMG | LinkedIn`),
  );
  const f = vi.fn();
  void f;
  expect(await mk(res).search(fields())).toHaveLength(5);
});
