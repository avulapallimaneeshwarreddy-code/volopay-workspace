import type { Contact, ContactProvider, RequestFields, RequestType } from "@/contracts";
import { orgInfo, resolveOrg, companyKey } from "../aliases";
import { roleKeywordsIn } from "../liveScore";
import { backendFromEnv, SearchError, type Backend, type SearchHit } from "./live-search/backends";
import { cacheGet, cacheSet, maxPerHour, takeQuota } from "./live-search/guard";
import { clean, hitEvidence, isProfileHit, mentionsCompany, parseLinkedInTitle, shortHash } from "./live-search/parse";

import { LIVE_CARD_LABEL as _L } from "../labels";
export { _L as LIVE_CARD_LABEL };
export const NOT_CONFIGURED_NOTICE = "Live web search is not configured (add SEARCH_PROVIDER and key)";
const TIMEOUT_MS = 8000;

export interface LiveOptions {
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  now?: () => Date;
  /** Per-user rate limiting key (user id). */
  userKey?: string;
  maxPerCompany?: number;
}

const ROLE_TERMS: Record<RequestType, string[]> = {
  direct_sales: ["head of payments", "finance operations controller"],
  referral_advisory: ["head of partnerships alliances"],
  erp_implementation: ["alliances partnerships ERP"],
  technical_partnership: ["head of product payments cards", "partnerships issuing"],
};

interface Q {
  query: string;
  domains?: string[];
}

export function buildQueries(name: string, f: RequestFields): Q[] {
  const roles = ROLE_TERMS[f.requestType];
  const topic = clean(f.capability || f.product || f.need, 60);
  const m = clean(f.market, 40);
  return [
    { query: `${name} ${roles[0]} ${m} LinkedIn`, domains: ["linkedin.com"] },
    { query: `${name} ${roles[1] ?? topic} ${m} LinkedIn`, domains: ["linkedin.com"] },
    { query: `${name} ${topic} ${m} leadership partnerships`, domains: undefined },
  ].map((q) => ({ ...q, query: q.query.replace(/\s+/g, " ").trim() }));
}

/** Typed name plus canonical name / brand aliases (via resolveOrg), deduped. */
export function companyNames(name: string): string[] {
  const canon = resolveOrg(name);
  const names = [name.trim()];
  if (canon) names.push(canon, ...(orgInfo(canon)?.brands ?? []));
  return [...new Map(names.filter(Boolean).map((n) => [n.toLowerCase(), n])).values()].slice(0, 3);
}

function profileKey(url: string): string {
  try {
    const u = new URL(url);
    return u.pathname.replace(/\/+$/, "").toLowerCase();
  } catch {
    return url;
  }
}

export class LiveProvider implements ContactProvider {
  readonly id = "live_integration";
  readonly source = "live_integration" as const;
  /** Per-search messages for the UI (errors by class only, never secrets). */
  notices: string[] = [];
  private readonly env: Record<string, string | undefined>;
  private readonly backend: Backend | null;
  constructor(private readonly opts: LiveOptions = {}) {
    this.env = opts.env ?? process.env;
    this.backend = backendFromEnv(this.env).backend;
  }
  get label(): string {
    return this.backend ? `Live web search (${this.backend.name})` : "Live integration: not configured";
  }
  status(): "not configured" | "configured" {
    return this.backend ? "configured" : "not configured";
  }

  async search(fields: RequestFields): Promise<Contact[]> {
    this.notices = [];
    const companies = fields.companies.map((c) => c.name.trim()).filter(Boolean);
    if (companies.length === 0) return [];
    if (!this.backend) {
      this.notices.push(NOT_CONFIGURED_NOTICE);
      return [];
    }
    const nowMs = (this.opts.now?.() ?? new Date()).getTime();
    if (!takeQuota(this.opts.userKey ?? "anonymous", maxPerHour(this.env), nowMs)) {
      this.notices.push("Live web search limit reached for this hour. Try again later.");
      return [];
    }
    const errors = new Set<string>();
    const lists = await Promise.all([...new Set(companies)].map((c) => this.forCompany(c, fields, errors)));
    if (errors.size) this.notices.push(`Live web search error: ${[...errors].join(", ")}`);
    return lists.flat();
  }

  private async run(backend: Backend, q: Q, errors: Set<string>, max: number): Promise<SearchHit[]> {
    const nowMs = (this.opts.now?.() ?? new Date()).getTime();
    const key = JSON.stringify([backend.name, q.query, q.domains ?? null, max]);
    const hit = cacheGet<SearchHit[]>(key, nowMs);
    if (hit) return hit;
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), TIMEOUT_MS);
    try {
      const res = await backend.search(
        { query: q.query, maxResults: 10, includeDomains: q.domains },
        this.opts.fetchImpl ?? fetch,
        ac.signal,
      );
      cacheSet(key, res, nowMs);
      return res;
    } catch (e) {
      if (e instanceof SearchError) errors.add(e.status ? `${e.kind} ${e.status}` : e.kind);
      else errors.add(ac.signal.aborted ? "timeout" : "network");
      return [];
    } finally {
      clearTimeout(timer);
    }
  }

  private async forCompany(company: string, f: RequestFields, errors: Set<string>): Promise<Contact[]> {
    const backend = this.backend!;
    const names = companyNames(company);
    const today = (this.opts.now?.() ?? new Date()).toISOString().slice(0, 10);
    const max = this.opts.maxPerCompany ?? 5;
    const queries = names.flatMap((n) => buildQueries(n, f));
    const all = (await Promise.all(queries.map((q) => this.run(backend, q, errors, max)))).flat();

    const canon = resolveOrg(company);
    const info = canon ? orgInfo(canon) : undefined;
    const organization = canon ?? company;
    const brand = canon && companyKey(company) !== companyKey(canon) ? company : undefined;
    const pages = all.filter((h) => !isProfileHit(h));
    const seen = new Set<string>();
    const out: Contact[] = [];
    for (const h of all) {
      if (out.length >= max) break;
      if (!isProfileHit(h)) continue;
      const k = profileKey(h.url);
      if (seen.has(k)) continue;
      seen.add(k);
      const p = parseLinkedInTitle(h.title);
      const text = `${h.title} ${h.snippet}`;
      // Only keep a profile that is actually tied to the company in the result text.
      if (!mentionsCompany(text, names)) continue;
      const parsed = p.fullName !== null && p.designation !== null;
      const designation = parsed ? p.designation! : "Role not confirmed (see source)";
      const extra = parsed
        ? pages
            .filter((pg) => mentionsCompany(pg.title + " " + pg.snippet, [p.fullName!]))
            .slice(0, 2)
            .map((pg) => hitEvidence(pg, today, "identity"))
        : [];
      out.push({
        id: `live:${shortHash(`${companyKey(company)}|${k}`)}`,
        fullName: parsed ? p.fullName : null,
        designation,
        organization,
        ...(brand ? { brand } : {}),
        orgRoles: info?.orgRoles ?? ["other"],
        market: f.market,
        capabilities: roleKeywordsIn(parsed ? designation : ""),
        linkedinUrl: h.url,
        evidence: [hitEvidence(h, today, parsed ? "title" : "identity"), ...extra],
        verification: "needs_verification",
        source: "live_integration",
        synthetic: false,
      });
    }
    return out;
  }
}
