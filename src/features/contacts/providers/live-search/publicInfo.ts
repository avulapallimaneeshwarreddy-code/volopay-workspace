import type { PublicDetail } from "@/contracts";
import { normalizeName } from "../../aliases";
import type { SearchHit } from "./backends";

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
// International or local numbers with at least 8 digits; must start with + or a digit, allow spaces, dashes, brackets.
const PHONE = /(?<![\w@.])(?:\+\d{1,3}[\s-]?)?(?:\(?\d{2,5}\)?[\s-]?){2,4}\d{2,4}(?![\w@])/g;
const FREE_MAIL = /@(?:gmail|yahoo|hotmail|outlook|proton|icloud)\./i;
const SKIP_HOSTS = /(?:linkedin|facebook|twitter|x|instagram|youtube|wikipedia|glassdoor|crunchbase|zoominfo)\./i;

function host(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

/**
 * Publicly listed business email/phone for a named person: only from a non-LinkedIn page whose own text
 * (title + snippet) names the person, and only values present verbatim in that text. At most 3 values.
 */
export function publicDetailsFor(name: string, hits: SearchHit[], max = 3): PublicDetail[] {
  const n = normalizeName(name);
  if (!n) return [];
  const out: PublicDetail[] = [];
  const seen = new Set<string>();
  for (const h of hits) {
    if (SKIP_HOSTS.test(host(h.url) + ".")) continue;
    const text = `${h.title}\n${h.snippet}`;
    if (!` ${normalizeName(text)} `.includes(` ${n} `)) continue;
    const found: PublicDetail[] = [];
    for (const m of text.match(EMAIL) ?? []) {
      if (!FREE_MAIL.test(m)) found.push({ kind: "email", value: m.toLowerCase(), sourceUrl: h.url });
    }
    for (const m of text.match(PHONE) ?? []) {
      const digits = m.replace(/\D/g, "");
      if (digits.length >= 8 && digits.length <= 15 && /^[+(\d]/.test(m.trim()) && /[\s+()-]/.test(m.trim()))
        found.push({ kind: "phone", value: m.trim(), sourceUrl: h.url });
    }
    for (const d of found) {
      const k = `${d.kind}:${d.value.replace(/\D/g, "") || d.value}`;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(d);
      if (out.length >= max) return out;
    }
  }
  return out;
}

/**
 * Company website: the domain the user typed (source = the request), else the origin of a fetched page whose
 * host contains the company's domain stem or name key. Never constructed from the company name alone.
 */
export function companyWebsite(
  hits: SearchHit[],
  opts: { domain?: string; stem?: string; nameKeys: string[] },
): { url: string; sourceUrl: string } | undefined {
  if (opts.domain) {
    const h = host(/^https?:/i.test(opts.domain) ? opts.domain : `https://${opts.domain}`);
    if (h.includes(".")) return { url: `https://${h}`, sourceUrl: `https://${h}` };
  }
  const keys = [opts.stem, ...opts.nameKeys].filter((k): k is string => !!k && k.length > 2);
  for (const h of hits) {
    const hh = host(h.url);
    if (!hh || SKIP_HOSTS.test(hh + ".")) continue;
    const labels = hh.split(".");
    const registrable = labels.length > 2 && labels[labels.length - 2].length <= 3 ? labels.at(-3)! : labels.at(-2)!;
    if (keys.some((k) => registrable === k.toLowerCase().replace(/[^a-z0-9]/g, "")))
      return { url: `https://${hh}`, sourceUrl: h.url };
  }
  return undefined;
}
