import { beforeEach, describe, expect, it, vi } from "vitest";
import { RequestFieldsSchema, ContactSchema } from "@/contracts";
import { SeededDirectoryProvider, LiveProvider, rankContacts, NOT_CONFIGURED_NOTICE } from "./index";
import { validateContact } from "./validate";
import { parseLinkedInTitle } from "./providers/live-search/parse";
import { resetLiveGuards } from "./providers/live-search/guard";
import { liveSearchConfigured } from "./providers/live-search/backends";
import tavily from "./__fixtures__/tavily.json";
import brave from "./__fixtures__/brave.json";

const NOW = new Date("2026-12-18T10:00:00Z");
const fields = (o: object = {}) =>
  RequestFieldsSchema.parse({
    need: "payments partnerships",
    requestType: "technical_partnership",
    capability: "commercial cards payments",
    companies: [{ name: "Tata" }],
    ...o,
  });
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status });
const tavilyEnv = { SEARCH_PROVIDER: "tavily", TAVILY_API_KEY: "k-test" };
const mk = (fetchImpl: typeof fetch, env: Record<string, string> = tavilyEnv, extra = {}) =>
  new LiveProvider({ env, fetchImpl, now: () => NOW, userKey: "u1", ...extra });

beforeEach(() => resetLiveGuards());

describe("title parsing", () => {
  it("parses name, title, company conservatively", () => {
    expect(parseLinkedInTitle("Asha Rao - Head of Payments - Tata Digital | LinkedIn")).toEqual({
      fullName: "Asha Rao",
      designation: "Head of Payments",
      company: "Tata Digital",
    });
    expect(parseLinkedInTitle("Some Person | LinkedIn").fullName).toBeNull();
    expect(parseLinkedInTitle("Top 10 payments - jobs - Tata").fullName).toBeNull();
  });
});

describe("LiveProvider (tavily)", () => {
  it("turns results into needs_verification candidates with no invented data", async () => {
    const calls: { url: string; body: Record<string, unknown> }[] = [];
    const f = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(url), body: JSON.parse(String(init?.body)) });
      return json(tavily);
    }) as unknown as typeof fetch;
    const out = await mk(f).search(fields());
    expect(calls[0].url).toBe("https://api.tavily.com/search");
    expect(calls[0].body).toMatchObject({ search_depth: "basic" });
    expect(calls.length).toBeGreaterThan(1);
    const resultUrls = new Set(tavily.results.map((r) => r.url));
    expect(out.length).toBe(2); // Asha (deduped), Vikram; unparsed and unrelated company dropped
    for (const c of out) {
      ContactSchema.parse(c);
      expect(validateContact(c).ok).toBe(true);
      expect(c.verification).toBe("needs_verification");
      expect(c.source).toBe("live_integration");
      expect(c.synthetic).toBe(false);
      expect(c.linkedinUrl && resultUrls.has(c.linkedinUrl)).toBe(true);
      for (const e of c.evidence) expect(resultUrls.has(e.url)).toBe(true);
    }
    const asha = out.find((c) => c.fullName === "Asha Rao")!;
    expect(asha.designation).toBe("Head of Payments & Cards");
    expect(asha.evidence.map((e) => e.url)).toContain("https://example-news.com/tata-digital-payments-head");
    expect(asha.evidence.every((e) => !/[<>]/.test(e.label))).toBe(true);
  });

  it("caps results per company", async () => {
    const out = await mk((async () => json(tavily)) as typeof fetch, tavilyEnv, { maxPerCompany: 1 }).search(fields());
    expect(out).toHaveLength(1);
  });

  it("caches queries for 10 minutes", async () => {
    const f = vi.fn(async () => json(tavily));
    const p = mk(f as unknown as typeof fetch);
    await p.search(fields());
    const n = f.mock.calls.length;
    await p.search(fields());
    expect(f.mock.calls.length).toBe(n);
  });

  it("enforces the per-user hourly limit", async () => {
    const f = (async () => json({ results: [] })) as typeof fetch;
    const p = mk(f, { ...tavilyEnv, CONTACT_SEARCH_MAX_PER_HOUR: "1" });
    await p.search(fields());
    await p.search(fields());
    expect(p.notices.join()).toMatch(/limit reached/);
  });

  it("reports error class only, never the key", async () => {
    const p = mk((async () => json({ detail: "bad k-test" }, 401)) as typeof fetch);
    expect(await p.search(fields())).toEqual([]);
    expect(p.notices[0]).toMatch(/http 401/);
    expect(p.notices.join()).not.toMatch(/k-test/);
    const p2 = mk((async () => {
      throw new TypeError("boom k-test");
    }) as typeof fetch);
    await p2.search(fields());
    expect(p2.notices[0]).toMatch(/network/);
    expect(p2.notices.join()).not.toMatch(/k-test/);
  });
});

describe("LiveProvider (brave)", () => {
  it("uses the subscription token header and parses web.results", async () => {
    let init: RequestInit | undefined;
    let url = "";
    const f = (async (u: RequestInfo | URL, i?: RequestInit) => {
      url = String(u);
      init = i;
      return json(brave);
    }) as typeof fetch;
    const out = await mk(f, { SEARCH_PROVIDER: "brave", BRAVE_API_KEY: "b-test" }).search(fields());
    expect(url).toContain("https://api.search.brave.com/res/v1/web/search?");
    expect((init?.headers as Record<string, string>)["x-subscription-token"]).toBe("b-test");
    expect(out).toHaveLength(1);
    expect(out[0].fullName).toBe("Meera Iyer");
    expect(out[0].capabilities).toEqual(expect.arrayContaining(["commercial", "cards"]));
  });
});

describe("not configured", () => {
  it("reports status and notice, makes no fetch", async () => {
    const f = vi.fn();
    const p = mk(f as unknown as typeof fetch, {});
    expect(p.status()).toBe("not configured");
    expect(await p.search(fields())).toEqual([]);
    expect(p.notices).toEqual([NOT_CONFIGURED_NOTICE]);
    expect(f).not.toHaveBeenCalled();
    expect(liveSearchConfigured({})).toBe(false);
    expect(liveSearchConfigured(tavilyEnv)).toBe(true);
    expect(liveSearchConfigured({ SEARCH_PROVIDER: "tavily" })).toBe(false);
  });
  it("rankContacts surfaces the notice and the empty state list", async () => {
    const out = await rankContacts(fields(), [mk((async () => json({})) as typeof fetch, {})], { now: NOW });
    expect(out.notices).toEqual([NOT_CONFIGURED_NOTICE]);
    expect(out.noResults).toEqual(["Tata"]);
  });
});

describe("ranking an unseen company", () => {
  it("includes live candidates for Tata, freshness unknown, never verified", async () => {
    const out = await rankContacts(fields(), [mk((async () => json(tavily)) as typeof fetch)], { now: NOW });
    expect(out.providerLabel).toBe("Live web search (tavily)");
    expect(out.noResults).toEqual([]);
    expect(out.contacts.length).toBe(2);
    expect(out.searchPlan).toEqual([{ company: "Tata", roles: expect.any(Array) }]);
    expect(out.contacts[0].fitReason).toMatch(
      /Why this person: matched role terms .*headline "Vikram Sethi - Director, Partnerships/,
    );
    const top = out.contacts[0];
    expect(top.contact.fullName).toBe("Vikram Sethi");
    expect(top.fitReason).toMatch(/Freshness unknown/);
    expect(top.scoreBreakdown.freshness).toBe(0);
    for (const r of out.contacts) expect(r.contact.verification).not.toBe("verified");
  });
  it("skips live lookup for companies already covered by seeded rows", async () => {
    const f = vi.fn(async () => json(tavily));
    const f2 = fields({ companies: [{ name: "Visa" }], objective: "network_route" });
    const out = await rankContacts(f2, [new SeededDirectoryProvider(), mk(f as unknown as typeof fetch)], { now: NOW });
    expect(out.contacts.some((r) => r.contact.organization === "Visa")).toBe(true);
    expect(f).not.toHaveBeenCalled();
  });
});
