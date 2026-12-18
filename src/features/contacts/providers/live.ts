import type { CompanyInfo, Contact, ContactProvider, RequestFields } from "@/contracts";
import { orgInfo, resolveOrg, companyKey, normalizeName } from "../aliases";
import { roleKeywordsIn } from "../liveScore";
import { largeFirm, PARTNER_TERMS } from "../largeFirms";
import { clusterQuery, planRoles, roleFit, rolePlan } from "../roleTarget";
import { seniorityScore } from "../rank";
import { backendFromEnv, SearchError, type Backend, type SearchHit } from "./live-search/backends";
import { cacheGet, cacheSet, maxPerHour, takeQuota } from "./live-search/guard";
import { groqKeys } from "@/lib/groq";
import { companyWebsite, publicDetailsFor } from "./live-search/publicInfo";
import { buildCompanyInfo } from "./live-search/companyInfo";
import { extractPeople } from "./live-search/llmExtract";
import { clean, hitEvidence, isProfileHit, mentionsCompany, parseProfileHit, shortHash } from "./live-search/parse";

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
  maxQueriesPerCompany?: number;
}

export const DEFAULT_MAX_QUERIES = 4;

export function maxQueriesFromEnv(env: Record<string, string | undefined>): number {
  const n = Number.parseInt(env.SEARCH_MAX_QUERIES_PER_COMPANY ?? "", 10);
  return Number.isFinite(n) && n >= 1 ? Math.min(n, 10) : DEFAULT_MAX_QUERIES;
}

interface Q {
  query: string;
  domains?: string[];
}

/** Domain stem ("kpmg" from "https://www.kpmg.com/in"), or undefined. */
export function domainStem(domain?: string): string | undefined {
  if (!domain) return undefined;
  const host = domain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split(/[/?#]/)[0];
  const parts = host.split(".").filter(Boolean);
  if (parts.length < 2) return undefined;
  const stem =
    parts.length > 2 && parts[parts.length - 2].length <= 3 ? parts[parts.length - 3] : parts[parts.length - 2];
  return /^[a-z0-9-]+$/.test(stem) ? stem : undefined;
}

/** One targeted query per role cluster (capped), with market and domain disambiguators. */
export function buildQueries(names: string[], f: RequestFields, maxQueries: number, domain?: string): Q[] {
  const stem = domainStem(domain);
  const extra = stem && !names.some((n) => normalizeName(n) === stem) ? stem : undefined;
  const market = clean(f.market, 40);
  return rolePlan(f)
    .clusters.slice(0, maxQueries)
    .map((c) => clusterQuery(names, c, market, extra, largeFirm(names) ? PARTNER_TERMS : []));
}

export interface SearchPlanEntry {
  company: string;
  roles: string[];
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
  /** Planned search roles per company of the last search (also set when not configured). */
  plans: SearchPlanEntry[] = [];
  /** Company-level facts (LinkedIn page, website, HQ, description) found in the last search. */
  companyInfos: CompanyInfo[] = [];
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
    this.companyInfos = [];
    const companies = fields.companies.map((c) => c.name.trim()).filter(Boolean);
    const roles = planRoles(rolePlan(fields), this.maxQueries());
    this.plans = [...new Set(companies)].map((company) => ({ company, roles }));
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

  private maxQueries(): number {
    return this.opts.maxQueriesPerCompany ?? maxQueriesFromEnv(this.env);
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
    const domain = f.companies.find((c) => c.name.trim() === company)?.domain;
    const stem = domainStem(domain);
    const matchNames = stem ? [...names, stem] : names;
    const today = (this.opts.now?.() ?? new Date()).toISOString().slice(0, 10);
    const max = this.opts.maxPerCompany ?? 5;
    const queries = buildQueries(names, f, this.maxQueries(), domain);
    if (groqKeys(this.env).length) {
      // Broader, non-LinkedIn queries for the LLM reader: leadership and practice pages, news and the company's own site.
      const co = names.map((n) => `"${n}"`).join(" OR ");
      const topic = clean(`${f.product} ${f.capability}`, 60);
      queries.push(
        { query: `(${co}) ${topic} alliances partner leader ${clean(f.market, 30)}`.replace(/\s+/g, " ") },
        { query: `(${co}) ${topic} leadership team head director`.replace(/\s+/g, " ") },
        ...(largeFirm(names)?.sites ?? (stem ? [`${stem}.com`] : [])).map((site) => ({
          query: `site:${site} ${clean(f.market, 30)} ${topic} partner leader`.replace(/\s+/g, " "),
        })),
      );
    }
    // One extra query for company-level facts (LinkedIn company page, HQ, about text).
    queries.push({ query: `"${names[0]}" company about headquarters LinkedIn website`.replace(/\s+/g, " ") });
    const before = errors.size;
    const perQuery = await Promise.all(queries.map((q) => this.run(backend, q, errors, max)));
    const all = perQuery.flat();

    const plan = rolePlan(f);
    const canon = resolveOrg(company);
    const info = canon ? orgInfo(canon) : undefined;
    const organization = canon ?? company;
    const brand = canon && companyKey(company) !== companyKey(canon) ? company : undefined;
    const pages = all.filter((h) => !isProfileHit(h));
    const companyInfo = buildCompanyInfo(company, all, { names: matchNames, domain, stem, today });
    if (companyInfo) this.companyInfos.push(companyInfo);
    const website = companyWebsite(all, {
      domain,
      stem,
      nameKeys: names.map((n) => companyKey(n).replace(/[^a-z0-9]/g, "")),
    });
    const publicInfo = (name: string) => {
      const d = publicDetailsFor(name, pages);
      return { ...(d.length ? { publicDetails: d } : {}), ...(website ? { website } : {}) };
    };
    const seen = new Set<string>();
    const kept: { contact: Contact; fit: number; sen: number }[] = [];
    for (const h of all) {
      if (!isProfileHit(h)) continue;
      const k = profileKey(h.url);
      if (seen.has(k)) continue;
      seen.add(k);
      const p = parseProfileHit(h);
      // Unparseable headlines show neither company nor role: dropped, never shown as "maybe".
      if (p.fullName === null || p.designation === null || p.company === null) continue;
      // (1) the company must be in the headline's company part, not just the bio snippet.
      if (!mentionsCompany(p.company, matchNames)) continue;
      // (2) the designation must match a relevant role term and no negative term.
      const fit = roleFit(p.designation, plan);
      if (fit.score <= 0) continue;
      const designation = p.designation;
      const extra = pages
        .filter((pg) => mentionsCompany(pg.title + " " + pg.snippet, [p.fullName!]))
        .slice(0, 2)
        .map((pg) => hitEvidence(pg, today, "identity"));
      kept.push({
        fit: fit.score,
        sen: seniorityScore(designation),
        contact: {
          id: `live:${shortHash(`${companyKey(company)}|${k}`)}`,
          fullName: p.fullName,
          designation,
          organization,
          ...(brand ? { brand } : {}),
          orgRoles: info?.orgRoles ?? ["other"],
          market: f.market,
          capabilities: roleKeywordsIn(designation),
          linkedinUrl: h.url,
          ...publicInfo(p.fullName),
          evidence: [hitEvidence(h, today, "title"), ...extra],
          verification: "needs_verification",
          source: "live_integration",
          synthetic: false,
        },
      });
    }
    if (groqKeys(this.env).length) {
      const ac = new AbortController();
      const timer = setTimeout(() => ac.abort(), 15000);
      try {
        // One compact reading: dedupe, keep pages that name the company, and put the ones that mention a wanted role first.
        const terms = plan.clusters.flatMap((c) => Object.keys(c.terms)).map((t) => t.toLowerCase());
        const seenUrl = new Set<string>();
        const cands = all
          .filter((pg) => (seenUrl.has(pg.url) ? false : (seenUrl.add(pg.url), true)))
          .filter((pg) => mentionsCompany(pg.title + " " + pg.snippet, matchNames))
          .map((pg) => {
            const t = (pg.title + " " + pg.snippet).toLowerCase();
            return { pg, n: terms.filter((x) => t.includes(x)).length };
          })
          .sort((x, y) => y.n - x.n)
          .slice(0, 14)
          .map((x) => x.pg);
        const found = await extractPeople(company, cands, this.env, this.opts.fetchImpl ?? fetch, ac.signal);
        const people = found.map((p) => ({ ...p, pg: cands[p.hitIndex] }));
        for (const person of people) {
          const fit = roleFit(person.title, plan);
          const pg = person.pg;
          const key = `${companyKey(company)}|${normalizeName(person.name)}`;
          if (
            fit.score <= 0 ||
            seen.has(key) ||
            kept.some((x) => normalizeName(x.contact.fullName ?? "") === normalizeName(person.name))
          )
            continue;
          seen.add(key);
          kept.push({
            fit: fit.score,
            sen: seniorityScore(person.title),
            contact: {
              id: `live:${shortHash(key)}`,
              fullName: person.name,
              designation: person.title,
              organization,
              ...(brand ? { brand } : {}),
              orgRoles: info?.orgRoles ?? ["other"],
              market: f.market,
              capabilities: roleKeywordsIn(person.title),
              linkedinUrl: isProfileHit(pg) ? pg.url : null,
              ...publicInfo(person.name),
              evidence: [hitEvidence(pg, today, "title")],
              verification: "needs_verification",
              source: "live_integration",
              synthetic: false,
            },
          });
        }
      } catch {
        // LLM step is optional; profile-based results still stand.
      } finally {
        clearTimeout(timer);
      }
    }
    kept.sort((a, b) => b.fit - a.fit || b.sen - a.sen || a.contact.id.localeCompare(b.contact.id));
    const out = kept.slice(0, max).map((x) => x.contact);
    if (out.length === 0 && errors.size === before) {
      this.notices.push(
        `No people at ${company} matched the roles for ${clean(f.need, 80)}. Broaden the roles or import a list.`,
      );
    }
    return out;
  }
}
