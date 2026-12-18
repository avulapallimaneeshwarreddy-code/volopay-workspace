import { describe, expect, it } from "vitest";
import { RankedContactSchema, RequestFieldsSchema, ContactSchema } from "@/contracts";
import { ALL_FIXTURES } from "./fixtures";
import { resolveOrg } from "./aliases";
import { rankContacts, ImportedListProvider, LiveProvider, parseImportedList } from "./index";
import { validateEvidence } from "./validate";

const NOW = new Date("2026-12-18");
const base = { need: "n", requestType: "technical_partnership" as const, companies: [] };
const f = (o: object) => RequestFieldsSchema.parse({ ...base, ...o });
const rank = (o: object, now = NOW) => rankContacts(f(o), undefined, { now });

describe("fixtures", () => {
  it("all fixtures satisfy the contract", () => {
    for (const c of ALL_FIXTURES) expect(ContactSchema.safeParse(c).success).toBe(true);
  });
  it("synthetics are role-level with no linkedin", () => {
    for (const c of ALL_FIXTURES.filter((x) => x.synthetic)) {
      expect(c.linkedinUrl).toBeNull();
      expect(c.verification).toBe("role_level_only");
    }
  });
});

describe("ranking", () => {
  it("reranks between objectives", async () => {
    const net = (await rank({ objective: "network_route" })).contacts;
    const iss = (await rank({ objective: "issuing_apis_sandbox" })).contacts;
    expect(["Visa", "NPCI"]).toContain(net[0].contact.organization);
    expect(net.map((r) => r.contact.organization)).not.toContain("Pine Labs");
    expect(iss[0].contact.organization).toBe("Pine Labs");
    expect(net[0].firstAsk).not.toBe(iss[0].firstAsk);
    expect(net[0].fitReason).not.toBe(iss[0].fitReason);
    RankedContactSchema.parse(net[0]);
  });
  it("is deterministic", async () => {
    const a = await rank({ objective: "network_route" });
    expect(await rank({ objective: "network_route" })).toEqual(a);
  });
  it("direct_sales: AP ops leads, controller is separate executive sponsor", async () => {
    const r = (await rank({ requestType: "direct_sales" })).contacts;
    expect(r[0].contact.id).toBe("synthetic-ap-ops-lead");
    expect(r[0].role).toBe("lead");
    const cfo = r.find((x) => x.contact.id === "synthetic-controller-cfo")!;
    expect(cfo.role).toBe("executive_sponsor");
  });
  it("maps referral and erp request types", async () => {
    expect((await rank({ requestType: "referral_advisory" })).contacts[0].contact.id).toBe(
      "synthetic-referral-advisory",
    );
    expect((await rank({ requestType: "erp_implementation" })).contacts[0].contact.id).toBe(
      "synthetic-erp-implementation",
    );
  });
  it("keeps unknowns as needs_verification and flags empty evidence", async () => {
    const r = (await rank({ objective: "issuing_apis_sandbox" })).contacts;
    expect(r.find((x) => x.contact.id.startsWith("seed-pine"))!.contact.verification).toBe("needs_verification");
    const sp = r.find((x) => x.contact.id === "synthetic-issuer-sponsor")!;
    expect(sp.contact.verification).toBe("role_level_only");
    expect(sp.fitReason).toMatch(/no evidence/i);
    expect(sp.role).toBe("technical");
  });
  it("penalises and labels stale evidence", async () => {
    const fresh = (await rank({ objective: "network_route" })).contacts[0];
    const stale = (await rank({ objective: "network_route" }, new Date("2027-07-01"))).contacts.find(
      (x) => x.contact.id === fresh.contact.id,
    )!;
    expect(stale.scoreBreakdown.freshness).toBeLessThan(fresh.scoreBreakdown.freshness);
    expect(stale.fitReason).toMatch(/stale evidence/i);
    expect(stale.contact.verification).toBe("needs_verification");
  });
  it("seniority is only a tie-breaker", async () => {
    const r = (await rank({ objective: "network_route" })).contacts;
    expect(Math.max(...r.map((x) => x.scoreBreakdown.seniority))).toBeLessThanOrEqual(3);
  });
});

describe("aliases", () => {
  it("resolves RuPay and Pine Labs aliases", () => {
    expect(resolveOrg("RuPay")).toBe("NPCI");
    expect(resolveOrg("rupay")).toBe("NPCI");
    expect(resolveOrg("Pine Labs Ltd.")).toBe("Pine Labs");
    expect(resolveOrg("Unknown Co")).toBeNull();
  });
  it("a RuPay company request boosts NPCI", async () => {
    const r = (await rank({ objective: "network_route", companies: [{ name: "RuPay" }] })).contacts;
    expect(r[0].contact.organization).toBe("NPCI");
  });
  it("distinguishes issuer/processor from network", () => {
    const by = (o: string) => ALL_FIXTURES.find((c) => c.organization === o)!;
    expect(by("Pine Labs").orgRoles).toEqual(["issuer", "processor"]);
    expect(by("Visa").orgRoles).toEqual(["network"]);
    expect(by("NPCI").orgRoles).toEqual(["network"]);
  });
});

describe("validateEvidence", () => {
  const ev = {
    url: "https://example.com/a",
    label: "x",
    kind: "other" as const,
    checkedOn: "2026-12-18",
    supports: "identity" as const,
  };
  it("accepts real linkedin hosts with evidence", () => {
    expect(validateEvidence("https://in.linkedin.com/in/abc", [ev]).ok).toBe(true);
  });
  it("rejects non-linkedin hosts and look-alikes", () => {
    expect(validateEvidence("https://example.com/in/abc", [ev]).ok).toBe(false);
    expect(validateEvidence("https://linkedin.com.evil.io/in/abc", [ev]).ok).toBe(false);
    expect(validateEvidence("https://notlinkedin.com/in/abc", [ev]).ok).toBe(false);
  });
  it("rejects linkedin url without evidence", () => {
    expect(validateEvidence("https://www.linkedin.com/in/abc", []).ok).toBe(false);
  });
  it("rejects bad evidence url/date", () => {
    expect(validateEvidence(null, [{ ...ev, url: "nope" }]).ok).toBe(false);
    expect(validateEvidence(null, [{ ...ev, checkedOn: "yesterday" }]).ok).toBe(false);
  });
});

describe("providers", () => {
  const csv = [
    "name,title,company,linkedin_url,evidence_url,checked_on",
    'Jane Doe,"Head, Cards",RuPay,https://www.linkedin.com/in/jane-doe-1,https://example.com/p,2026-12-01',
    "Bad Link,Head,Visa,https://evil.com/in/x,https://example.com/p,2026-12-01",
    "No Ev,Head,Visa,https://www.linkedin.com/in/noev,,",
    ",Head of Cards,Acme,,,",
  ].join("\n");
  it("imports valid rows, reports invalid ones, never verifies", async () => {
    const r = parseImportedList(csv);
    expect(r.contacts).toHaveLength(2);
    expect(r.errors.map((e) => e.line)).toEqual([3, 4]);
    const jane = r.contacts[0];
    expect(jane.organization).toBe("NPCI");
    expect(jane.designation).toBe("Head, Cards");
    expect(jane.verification).toBe("needs_verification");
    expect(r.contacts[1].verification).toBe("role_level_only");
  });
  it("reports missing columns", () => {
    expect(parseImportedList("a,b\n1,2").errors[0].message).toMatch(/missing columns/);
  });
  it("imported contacts flow through ranking", async () => {
    const out = await rankContacts(f({ objective: "network_route" }), [new ImportedListProvider(csv)], { now: NOW });
    expect(out.contacts[0].contact.source).toBe("imported_list");
  });
  it("live provider is a stub", async () => {
    const p = new LiveProvider();
    expect(await p.search(f({}))).toEqual([]);
    expect(p.status()).toBe("not configured");
    const out = await rankContacts(f({}), [p]);
    expect(out.contacts).toEqual([]);
    expect(out.providerLabel).toMatch(/not configured/);
  });
});
