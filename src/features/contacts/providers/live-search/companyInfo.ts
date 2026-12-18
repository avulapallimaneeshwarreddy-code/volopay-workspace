import type { CompanyInfo, PublicDetail } from "@/contracts";
import { normalizeName } from "../../aliases";
import { clean } from "./parse";
import type { SearchHit } from "./backends";
import { companyWebsite } from "./publicInfo";

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
const GENERIC_LOCAL =
  /^(info|contact|hello|hi|partners?|partnerships?|business|sales|enquir(?:y|ies)|inquir(?:y|ies)|support|care|corporate)$/i;
const HQ =
  /\b(?:[Hh]eadquarters|[Hh]eadquartered(?: in)?|[Hh]ead [Oo]ffice|HQ)\s*[:\-]?\s*(?:in\s+)?([A-Z][\p{L}.' -]{1,40}(?:,\s*[A-Z][\p{L}.' -]{1,30}){0,2})/u;

function host(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** linkedin.com/company/<slug> page whose title or text names the company. Never built from the name. */
export function companyLinkedIn(hits: SearchHit[], names: string[]): { url: string; sourceUrl: string } | undefined {
  for (const h of hits) {
    let u: URL;
    try {
      u = new URL(h.url);
    } catch {
      continue;
    }
    if (!/(^|\.)linkedin\.com$/.test(u.hostname) || !/^\/company\/[^/]+/.test(u.pathname)) continue;
    const text = ` ${normalizeName(`${h.title} ${h.snippet.slice(0, 200)}`)} `;
    if (names.some((n) => normalizeName(n).length > 1 && text.includes(` ${normalizeName(n)}`)))
      return { url: `https://www.linkedin.com${u.pathname.replace(/\/+$/, "")}`, sourceUrl: h.url };
  }
  return undefined;
}

/** One sentence (max 200 chars) from the company's LinkedIn or own-site page text; the page is the source. */
function describe(hits: SearchHit[], names: string[], siteHost?: string) {
  for (const h of hits) {
    const hh = host(h.url);
    const own = hh.endsWith("linkedin.com") ? /\/company\//.test(h.url) : !!siteHost && hh === siteHost;
    if (!own) continue;
    const text = clean(h.snippet.replace(/^#.*$/m, " "), 600);
    const first = text.match(/[^.!?]{40,}[.!?]/)?.[0]?.trim();
    const t = ` ${normalizeName(text)} `;
    if (first && names.some((n) => normalizeName(n).length > 1 && t.includes(` ${normalizeName(n)}`)))
      return { value: first.slice(0, 200), sourceUrl: h.url };
  }
  return undefined;
}

function hq(hits: SearchHit[], names: string[]) {
  for (const h of hits) {
    const text = clean(`${h.title}. ${h.snippet}`, 1500);
    const t = ` ${normalizeName(text)} `;
    if (!names.some((n) => normalizeName(n).length > 1 && t.includes(` ${normalizeName(n)}`))) continue;
    const m = text.match(HQ);
    if (m) return { value: m[1].trim().replace(/[ ,.-]+$/, ""), sourceUrl: h.url };
  }
  return undefined;
}

/** Generic company inbox only (info@, partnerships@...) on a page of the company's own site. */
function genericContacts(hits: SearchHit[], siteHost?: string): PublicDetail[] {
  if (!siteHost) return [];
  const out: PublicDetail[] = [];
  for (const h of hits) {
    if (host(h.url) !== siteHost) continue;
    for (const m of `${h.title}\n${h.snippet}`.match(EMAIL) ?? []) {
      const [local, dom] = m.toLowerCase().split("@");
      if (
        GENERIC_LOCAL.test(local) &&
        (dom === siteHost || dom.endsWith(`.${siteHost}`)) &&
        !out.some((d) => d.value === m.toLowerCase())
      )
        out.push({ kind: "email", value: m.toLowerCase(), sourceUrl: h.url });
    }
  }
  return out.slice(0, 2);
}

export function buildCompanyInfo(
  company: string,
  hits: SearchHit[],
  opts: { names: string[]; domain?: string; stem?: string; today: string },
): CompanyInfo | undefined {
  const website = companyWebsite(hits, {
    domain: opts.domain,
    stem: opts.stem,
    nameKeys: opts.names.map((n) => normalizeName(n).replace(/[^a-z0-9]/g, "")),
  });
  const siteHost = website ? host(website.url) : undefined;
  const linkedin = companyLinkedIn(hits, opts.names);
  const description = describe(hits, opts.names, siteHost);
  const hqv = hq(hits, opts.names);
  const contactDetails = genericContacts(hits, siteHost);
  if (!website && !linkedin && !description && !hqv && !contactDetails.length) return undefined;
  return {
    company,
    ...(linkedin ? { linkedin } : {}),
    ...(website ? { website } : {}),
    ...(hqv ? { hq: hqv } : {}),
    ...(description ? { description } : {}),
    ...(contactDetails.length ? { contactDetails } : {}),
    checkedOn: opts.today,
  };
}
