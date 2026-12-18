import type { Asset, AskAnswer, Contact, DeckOutline, Library, RankedContact, RequestFields } from "@/contracts";

/** Dev-only fallbacks used when a route returns 404. Synthetic; no real people, emails or URLs. */
const base = {
  linkedinUrl: null,
  verification: "needs_verification" as const,
  source: "seeded_directory" as const,
  synthetic: true,
  market: "India",
};

export const FIXTURE_CONTACTS: Contact[] = [
  {
    ...base,
    id: "fx-network-1",
    fullName: null,
    designation: "Head of Commercial Cards, Network Partnerships",
    organization: "NPCI",
    brand: "RuPay",
    orgRoles: ["network"],
    capabilities: ["card_network", "commercial_cards"],
    evidence: [],
    verification: "role_level_only",
  },
  {
    ...base,
    id: "fx-issuer-1",
    fullName: null,
    designation: "Director, Issuing Platform and Developer Sandbox",
    organization: "Example Issuer Bank",
    orgRoles: ["issuer", "processor"],
    capabilities: ["issuing", "sandbox"],
    evidence: [],
    verification: "role_level_only",
  },
];

export function fixtureRanking(fields: RequestFields): { contacts: RankedContact[]; providerLabel: string } {
  const wantsNetwork = fields.objective !== "issuing_apis_sandbox";
  const sorted = [...FIXTURE_CONTACTS].sort((a, b) => {
    const score = (c: Contact) => (c.orgRoles.includes("network") === wantsNetwork ? 1 : 0);
    return score(b) - score(a);
  });
  return {
    providerLabel: "Local fixtures (route not available)",
    contacts: sorted.map((contact, i) => ({
      contact,
      rank: i + 1,
      score: 1 - i * 0.2,
      scoreBreakdown: { capability: 0.8, ownership: 0.6, market: 1, freshness: 0.5, seniority: 0.7 },
      fitReason: `Role matches the ${wantsNetwork ? "network route" : "issuing APIs and sandbox"} objective in ${fields.market}.`,
      firstAsk: "Who owns this on your side, and what is the first step to start a conversation?",
      role: "lead",
    })),
  };
}

const lib = (library: Library, n: number, title: string, extra: Partial<Asset> = {}): Asset => ({
  id: `00000000-0000-0000-0000-00000000f${library.length}${String(n).padStart(2, "0")}`,
  title,
  library,
  owner: "fixture",
  fileType: "pdf",
  publishState: "live",
  revision: 1,
  tags: [],
  approvedForExternal: false,
  restricted: library === "leadership",
  ...extra,
});
export const FIXTURE_ASSETS: Asset[] = [
  lib("product", 1, "AP Cards overview", { tags: ["cards", "ap"], approvedForExternal: true, product: "AP > Cards" }),
  lib("product", 2, "Issuing API roadmap", { publishState: "planned", tags: ["api"] }),
  lib("sales", 1, "Sales one-pager", { tags: ["sales"], approvedForExternal: true }),
  lib("leadership", 1, "Board strategy memo", { tags: ["strategy"], fileType: "docx" }),
];

export function fixtureAsk(question: string): AskAnswer {
  return {
    answer: `Fixture answer for "${question}". AP Cards supports supplier payments by card (local fixture, not live data).`,
    evidence: "partial",
    citations: [
      {
        assetId: FIXTURE_ASSETS[0].id,
        title: FIXTURE_ASSETS[0].title,
        excerpt: "AP Cards lets finance teams pay suppliers by card.",
        section: "Overview",
        page: 1,
        url: "#",
      },
    ],
  };
}

export function fixtureOutline(audience: string, titles: string[]): DeckOutline {
  return {
    title: `Briefing for ${audience || "audience"}`,
    slides: titles.map((t) => ({ heading: t, bullets: ["Key point from source"], sources: [t], gaps: [] })),
  };
}
