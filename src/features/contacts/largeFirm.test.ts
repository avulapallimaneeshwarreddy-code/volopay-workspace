import { beforeEach, describe, expect, it } from "vitest";
import { RequestFieldsSchema } from "@/contracts";
import { LiveProvider, rankContacts } from "./index";
import { largeFirm } from "./largeFirms";
import { seniorityScore } from "./rank";
import { resetLiveGuards } from "./providers/live-search/guard";
import { mentionsCompany } from "./providers/live-search/parse";

const NOW = new Date("2026-12-18T10:00:00Z");
const env = { SEARCH_PROVIDER: "tavily", TAVILY_API_KEY: "k" };
const fields = RequestFieldsSchema.parse({
  need: "KPMG partnership for accounts receivable",
  requestType: "referral_advisory",
  product: "AR",
  capability: "accounts receivable",
  market: "India",
  companies: [{ name: "KPMG" }],
});
// Synthetic hits: partner-level and regional-entity headlines, plus decoys.
const li = (slug: string, title: string) => ({
  url: `https://in.linkedin.com/in/${slug}`,
  title,
  content: "Profile.",
});
const HITS = [
  li("rv", "Rahul Verma - Partner, Finance Transformation - KPMG-India | LinkedIn"),
  li("sd", "Sunita Das - Principal, Alliances and Ecosystem - KPMG in India | LinkedIn"),
  li("mg", "Manoj Gupta - Managing Director, CFO Advisory - KPMG Assurance and Consulting Services LLP | LinkedIn"),
  li("au", "Asha Uppal - Partner, Audit - KPMG India | LinkedIn"), // wrong practice
  li("pv", "Pooja Vyas - Partnerships Manager - Rivalkpmg Vendors | LinkedIn"), // other employer
];

beforeEach(() => resetLiveGuards());
const mk = (calls: string[] = [], e: Record<string, string> = env) =>
  new LiveProvider({
    env: e,
    now: () => NOW,
    userKey: "u",
    fetchImpl: (async (_u: unknown, init?: RequestInit) => {
      calls.push(JSON.parse(String(init?.body)).query);
      return new Response(JSON.stringify({ results: HITS }));
    }) as unknown as typeof fetch,
  });

describe("large-firm search", () => {
  it("recognises large firms by name or regional brand", () => {
    expect(largeFirm(["KPMG India"])?.sites).toContain("home.kpmg");
    expect(largeFirm(["Acme"])).toBeNull();
  });
  it("matches regional entity names, hyphen and slash forms", () => {
    expect(mentionsCompany("KPMG-India", ["KPMG"])).toBe(true);
    expect(mentionsCompany("KPMG/India", ["KPMG"])).toBe(true);
    expect(mentionsCompany("Rivalkpmg Vendors", ["KPMG"])).toBe(false);
  });
  it("scores partner-level roles above lead and not 'partnerships'", () => {
    expect(seniorityScore("Partner, Finance Transformation")).toBe(0.8);
    expect(seniorityScore("Principal")).toBe(0.8);
    expect(seniorityScore("Partnerships Manager")).toBe(0.45);
  });
  it("keeps partner-level people in relevant practices only", async () => {
    const out = await rankContacts(fields, [mk()], { now: NOW });
    expect(out.contacts.map((r) => r.contact.fullName).sort()).toEqual(["Manoj Gupta", "Rahul Verma", "Sunita Das"]);
  });
  it("adds partner terms to queries and regional site queries when AI reading is on", async () => {
    const calls: string[] = [];
    await mk(calls, { ...env, GROQ_API_KEY: "g" }).search(fields);
    expect(calls.some((c) => c.includes('"Partner" OR "Principal"') && c.endsWith("site:linkedin.com/in"))).toBe(true);
    expect(calls.some((c) => c.startsWith("site:home.kpmg "))).toBe(true);
    expect(calls.some((c) => c.startsWith("site:kpmg.com "))).toBe(true);
  });
});
