import type { RequestFields } from "@/contracts";
import {
  ADVISORY_EXTRA,
  CLUSTERS,
  ENGINEER_NEGATIVES,
  NEGATIVES,
  PRODUCT_OPS,
  PRODUCT_PATTERNS,
  SDR_NEGATIVES,
  TYPE_PLAN,
  type Product,
  type RoleCluster,
} from "./roleClusters";

export type PlannedCluster = RoleCluster & { mult: number };
export interface RolePlan {
  clusters: PlannedCluster[];
  negatives: string[];
}

/** Lowercase, strip punctuation and filler words so "VP, Finance" == "vp of finance". */
export function normRole(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((w) => w && !["of", "the", "and", "for", "at"].includes(w))
    .join(" ");
}

export function detectProducts(f: RequestFields): Product[] {
  const text = [f.product, f.capability, f.need, f.why].join(" ");
  return PRODUCT_PATTERNS.filter(([, re]) => re.test(text))
    .map(([p]) => p)
    .slice(0, 2);
}

export function rolePlan(f: RequestFields): RolePlan {
  const products = detectProducts(f);
  const clusters: PlannedCluster[] = [];
  for (const [id, mult] of TYPE_PLAN[f.requestType]) {
    if (id === "ops") {
      const ops = products.length ? products.map((p) => PRODUCT_OPS[p]) : [CLUSTERS.general_ops];
      for (const c of ops) clusters.push({ ...c, mult });
    } else if (id === "advisory") {
      const extra = Object.assign({}, ...products.map((p) => ADVISORY_EXTRA[p]));
      const c = CLUSTERS.advisory;
      clusters.push({ ...c, terms: { ...c.terms, ...extra }, mult });
    } else clusters.push({ ...CLUSTERS[id], mult });
  }
  const small = /\b(small|smb|sme|startup|start-up)\b/i.test([f.need, f.why, f.capability].join(" "));
  const negatives = [
    ...NEGATIVES,
    ...(f.requestType === "direct_sales" && small ? [] : SDR_NEGATIVES),
    ...(f.requestType === "technical_partnership" ? [] : ENGINEER_NEGATIVES),
  ];
  return { clusters, negatives };
}

export interface RoleFit {
  score: number;
  matched: string[];
  cluster: PlannedCluster | null;
  negative: string | null;
}

const JUNIOR = /\b(analyst|associate|specialist|consultant|accountant|clerk|assistant|executive officer|trainee)\b/;
const SENIOR =
  /\b(partner|director|head|vp|vice president|principal|lead|leader|chief|manager|president|managing|founder|owner)\b/;
const has = (text: string, term: string) => ` ${text} `.includes(` ${normRole(term)} `);

/** Score a designation against the plan. Negative keyword or no relevant keyword gives score 0. */
export function roleFit(designation: string, plan: RolePlan): RoleFit {
  const d = normRole(designation);
  const negative = plan.negatives.find((n) => has(d, n)) ?? null;
  if (negative) return { score: 0, matched: [], cluster: null, negative };
  let best: { w: number; cluster: PlannedCluster } | null = null;
  const matched = new Set<string>();
  for (const c of plan.clusters) {
    for (const [term, w] of Object.entries(c.terms)) {
      if (!has(d, term)) continue;
      matched.add(term);
      if (!best || w * c.mult > best.w) best = { w: w * c.mult, cluster: c };
    }
  }
  // Individual contributors (analysts, associates, consultants...) are not who you approach about a partnership.
  if (JUNIOR.test(d) && !SENIOR.test(d)) return { score: 0, matched: [], cluster: null, negative: "junior role" };
  // Weak single-word matches (for example "cards" in an engineer's headline) are not a fit.
  if (!best || best.w < 0.4) return { score: 0, matched: [], cluster: null, negative: null };
  const bonus = Math.min(3, matched.size - 1) * 0.05;
  return {
    score: Math.round((best.w + bonus) * 1000) / 1000,
    matched: [...matched],
    cluster: best.cluster,
    negative: null,
  };
}

/** Roles the UI can show for a company's search plan. */
export function planRoles(plan: RolePlan, maxQueries: number): string[] {
  return plan.clusters.slice(0, maxQueries).map((c) => c.label);
}

const q = (s: string) => `"${s}"`;

/** One targeted query per role cluster. */
export function clusterQuery(
  names: string[],
  c: RoleCluster,
  market: string,
  domainStem?: string,
  /** Partner-level phrases ORed in for large firms, e.g. Partner, Principal. */
  seniorTerms: string[] = [],
): { query: string; domains: string[] } {
  const terms = Object.entries(c.terms)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([t]) => q(t));
  const co = names.length > 1 ? `(${names.map(q).join(" OR ")})` : q(names[0]);
  const senior = seniorTerms.length ? `(${seniorTerms.map(q).join(" OR ")})` : "";
  const parts = [
    co,
    senior,
    `(${terms.join(" OR ")})`,
    market,
    domainStem ? q(domainStem) : "",
    "site:linkedin.com/in",
  ];
  return { query: parts.filter(Boolean).join(" ").replace(/\s+/g, " "), domains: ["linkedin.com"] };
}
