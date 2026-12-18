import { beforeEach, describe, expect, it } from "vitest";
import { RequestFieldsSchema } from "@/contracts";
import { LiveProvider } from "./index";
import { resetLiveGuards } from "./providers/live-search/guard";
import { LOOKUP_SET, type Hit } from "./__fixtures__/lookup-set";

const NOW = new Date("2026-12-18T10:00:00Z");
const env = { SEARCH_PROVIDER: "tavily", TAVILY_API_KEY: "k-test" };
beforeEach(() => resetLiveGuards());

const textOf = (hits: Hit[], url: string) => {
  const h = hits.find((x) => x.url === url);
  return h ? `${h.url}\n${h.title}\n${h.content}`.toLowerCase() : undefined;
};

describe.each(LOOKUP_SET)("lookup set: $company", (c) => {
  const run = async () => {
    const p = new LiveProvider({
      env,
      now: () => NOW,
      userKey: "u",
      fetchImpl: (async () => new Response(JSON.stringify({ results: c.hits }))) as unknown as typeof fetch,
    });
    const fields = RequestFieldsSchema.parse({
      need: "payments partnerships",
      requestType: "technical_partnership",
      capability: "commercial cards payments",
      companies: [{ name: c.company, ...(c.domain ? { domain: c.domain } : {}) }],
    });
    return { contacts: await p.search(fields), info: p.companyInfos[0] };
  };

  it("extracts exactly the expected people", async () => {
    const { contacts } = await run();
    expect(contacts.map((x) => x.fullName).sort()).toEqual([...c.people].sort());
  });

  it("every contact field is backed by a fetched page", async () => {
    const { contacts } = await run();
    const urls = new Set(c.hits.map((h) => h.url));
    for (const x of contacts) {
      if (x.linkedinUrl) expect(urls.has(x.linkedinUrl)).toBe(true);
      for (const e of x.evidence) expect(urls.has(e.url)).toBe(true);
      for (const d of x.publicDetails ?? []) {
        const t = textOf(c.hits, d.sourceUrl);
        expect(t, `source of ${d.value}`).toBeDefined();
        expect(t).toContain(d.value.toLowerCase());
        // value must be near the person's name in the source, never a neighbour's
        const i = t!.indexOf(d.value.toLowerCase());
        const j = t!.indexOf((x.fullName ?? "").toLowerCase());
        expect(Math.abs(i - j)).toBeLessThanOrEqual(100 + d.value.length);
      }
      if (x.website) expect(urls.has(x.website.sourceUrl) || x.website.sourceUrl === x.website.url).toBe(true);
    }
  });

  it("company facts match the set and are source-backed", async () => {
    const { info } = await run();
    expect(info?.linkedin?.url).toBe(c.linkedin);
    expect(info?.website?.url).toBe(c.website);
    expect(info?.hq?.value).toBe(c.hq);
    expect((info?.contactDetails ?? []).map((d) => d.value).sort()).toEqual([...(c.contactEmails ?? [])].sort());
    const urls = new Set(c.hits.map((h) => h.url));
    for (const v of [info?.linkedin, info?.hq, info?.description].filter(Boolean) as { sourceUrl: string }[])
      expect(urls.has(v.sourceUrl)).toBe(true);
    if (info?.hq) expect(textOf(c.hits, info.hq.sourceUrl)).toContain(info.hq.value.toLowerCase());
    if (info?.description)
      expect(textOf(c.hits, info.description.sourceUrl)).toContain(info.description.value.toLowerCase().slice(0, 40));
    for (const d of info?.contactDetails ?? []) expect(textOf(c.hits, d.sourceUrl)).toContain(d.value);
  });
});
