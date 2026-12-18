import { normalizeName } from "./aliases";

/**
 * Large professional-services firms: results are thin on LinkedIn alone because senior people are "Partner",
 * "Principal" or "Managing Director" in a practice, and the firm publishes regional leadership pages.
 * Sites are public domains used only to aim site: queries; nothing here is shown as a fact.
 */
export const LARGE_FIRMS: Record<string, { sites: string[] }> = {
  kpmg: { sites: ["kpmg.com", "home.kpmg"] },
  deloitte: { sites: ["deloitte.com"] },
  pwc: { sites: ["pwc.in", "pwc.com"] },
  ey: { sites: ["ey.com"] },
  accenture: { sites: ["accenture.com"] },
};

export function largeFirm(names: string[]): { stem: string; sites: string[] } | null {
  for (const n of names) {
    const first = normalizeName(n).split(/[\s-]+/)[0];
    if (first && LARGE_FIRMS[first]) return { stem: first, ...LARGE_FIRMS[first] };
  }
  return null;
}

/** Partner-level phrases that stand in for seniority at these firms. */
export const PARTNER_TERMS = ["Partner", "Principal", "Managing Director"];
