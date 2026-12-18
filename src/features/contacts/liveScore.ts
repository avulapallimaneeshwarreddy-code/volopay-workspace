import type { Contact, RequestFields, RequestType } from "@/contracts";
import { roleFit, rolePlan } from "./roleTarget";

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

/** Role-fit of a live candidate's designation (see roleTarget): matched role terms and a 0..1 capability score. */
export function liveFit(c: Contact, f: RequestFields): { matched: string[]; cap: number; own: number; fit: number } {
  const r = roleFit(c.designation, rolePlan(f));
  return { matched: r.matched, cap: Math.min(1, r.score), own: r.score > 0 ? 1 : 0, fit: r.score };
}
