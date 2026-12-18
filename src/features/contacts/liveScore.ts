import type { Contact, RequestFields, RequestType } from "@/contracts";

/** Designation keywords we recognise for companies with no seeded profile. */
export const ROLE_KEYWORDS = [
  "payments",
  "partnerships",
  "alliances",
  "product",
  "cards",
  "commercial",
  "issuing",
  "finance",
  "treasury",
  "procurement",
  "operations",
  "ecosystem",
  "advisory",
  "erp",
  "technology",
  "integration",
  "platform",
  "api",
  "cfo",
  "controller",
];

const TYPE_KEYWORDS: Record<RequestType, string[]> = {
  direct_sales: ["payments", "finance", "treasury", "procurement", "operations", "cfo", "controller", "cards"],
  referral_advisory: ["partnerships", "alliances", "advisory", "ecosystem"],
  erp_implementation: ["erp", "alliances", "partnerships", "technology", "integration"],
  technical_partnership: ["product", "partnerships", "payments", "cards", "issuing", "platform", "api", "commercial"],
};

export function roleKeywordsIn(designation: string): string[] {
  const words = new Set(designation.toLowerCase().match(/[a-z]+/g) ?? []);
  return ROLE_KEYWORDS.filter((k) => words.has(k));
}

export function typeKeywords(t: RequestType): string[] {
  return TYPE_KEYWORDS[t];
}

/** Keyword scoring of a live candidate's designation against the request's capability and type. */
export function liveFit(c: Contact, f: RequestFields): { matched: string[]; cap: number; own: number } {
  const text = ` ${[f.capability, f.product, f.need, f.why].join(" ").toLowerCase()} `;
  const mine = c.capabilities.length ? c.capabilities : roleKeywordsIn(c.designation);
  const wanted = new Set([...typeKeywords(f.requestType), ...ROLE_KEYWORDS.filter((k) => text.includes(k))]);
  const matched = mine.filter((k) => wanted.has(k));
  const typeHit = mine.some((k) => typeKeywords(f.requestType).includes(k));
  return {
    matched,
    cap: Math.min(1, matched.length / 2),
    // Requested company, unknown fit: stay visible at low ownership.
    own: typeHit ? 1 : 0.3,
  };
}
