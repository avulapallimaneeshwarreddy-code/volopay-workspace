import type { OrgRole } from "@/contracts";

/** Canonical organisations with documented brands/aliases and their org roles. */
export interface OrgInfo {
  canonical: string;
  brands: string[];
  orgRoles: OrgRole[];
  capabilities: string[];
}

export const ORG_DIRECTORY: OrgInfo[] = [
  {
    canonical: "Pine Labs",
    brands: [],
    orgRoles: ["issuer", "processor"],
    capabilities: ["issuing", "processing", "sandbox", "virtual_cards"],
  },
  {
    canonical: "Visa",
    brands: [],
    orgRoles: ["network"],
    capabilities: ["card_network", "commercial_cards", "money_movement"],
  },
  { canonical: "NPCI", brands: ["RuPay"], orgRoles: ["network"], capabilities: ["card_network", "rupay"] },
];

const EXTRA_ALIASES: Record<string, string> = {
  "national payments corporation of india": "NPCI",
  "pine labs ltd": "Pine Labs",
  "pine labs limited": "Pine Labs",
  "pine labs pvt ltd": "Pine Labs",
  pinelabs: "Pine Labs",
  "visa inc": "Visa",
};

export function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[.,]/g, "").replace(/\s+/g, " ").trim();
}

const LOOKUP = new Map<string, string>();
for (const o of ORG_DIRECTORY) {
  LOOKUP.set(normalizeName(o.canonical), o.canonical);
  for (const b of o.brands) LOOKUP.set(normalizeName(b), o.canonical);
}
for (const [k, v] of Object.entries(EXTRA_ALIASES)) LOOKUP.set(normalizeName(k), v);

/** Resolve a company name or brand ("RuPay") to its canonical organisation, or null if unknown. */
export function resolveOrg(name: string): string | null {
  return LOOKUP.get(normalizeName(name)) ?? null;
}

export function orgInfo(canonical: string): OrgInfo | undefined {
  return ORG_DIRECTORY.find((o) => o.canonical === canonical);
}

/** Comparable key for a company: canonical name when known, else the normalised raw name (unseen companies). */
export function companyKey(name: string): string {
  const canon = resolveOrg(name);
  return normalizeName(canon ?? name);
}
