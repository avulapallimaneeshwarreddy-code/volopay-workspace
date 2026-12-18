import type { PublicDetail } from "@/contracts";
import { normalizeName } from "../../aliases";
import type { SearchHit } from "./backends";

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
// International or local numbers with at least 8 digits; must start with + or a digit, allow spaces, dashes, brackets.
const PHONE = /(?<![\w@.])(?:\+\d{1,3}[\s-]?)?(?:\(?\d{2,5}\)?[\s-]?){2,4}\d{2,4}(?![\w@])/g;
const FREE_MAIL = /@(?:gmail|yahoo|hotmail|outlook|proton|icloud)\./i;
const SKIP_HOSTS =
  /(?:^|\.)(?:linkedin|facebook|twitter|instagram|youtube|wikipedia|glassdoor|crunchbase|zoominfo)\.[a-z.]+$|^(?:x|t)\.com$/i;
const PHONE_CONTEXT = /(?:tel|phone|call|mobile|mob|contact|ph|whatsapp)\W{0,3}$/i;
/** A value counts as the person's only if it sits this close to their name in the page text. */
const NEAR = 100;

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
    if (SKIP_HOSTS.test(host(h.url))) continue;
    const text = `${h.title}\n${h.snippet}`;
    const nameRe = new RegExp(
      n
        .split(" ")
        .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("\\W+"),
      "gi",
    );
    const spots = [...text.matchAll(nameRe)].map((m) => m.index ?? 0);
    if (spots.length === 0) continue;
    const near = (i: number) => spots.some((p) => Math.abs(i - p) <= NEAR);
    const found: PublicDetail[] = [];
    for (const m of text.matchAll(EMAIL)) {
      if (near(m.index ?? 0) && !FREE_MAIL.test(m[0]))
        found.push({ kind: "email", value: m[0].toLowerCase(), sourceUrl: h.url });
    }
    for (const m of text.matchAll(PHONE)) {
      const v = m[0].trim();
      const digits = v.replace(/\D/g, "");
      const i = m.index ?? 0;
      // "+" prefix, or explicit phone context just before; bare digit groups (dates, ids) never count.
      const ok = v.startsWith("+") || PHONE_CONTEXT.test(text.slice(Math.max(0, i - 12), i));
      if (near(i) && ok && digits.length >= 10 && digits.length <= 15 && !/^\d{4}[\s-]\d{1,2}[\s-]\d{1,2}$/.test(v))
        found.push({ kind: "phone", value: v, sourceUrl: h.url });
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
    if (!hh || SKIP_HOSTS.test(hh)) continue;
    const labels = hh.split(".");
    const registrable = labels.length > 2 && labels[labels.length - 2].length <= 3 ? labels.at(-3)! : labels.at(-2)!;
    if (keys.some((k) => registrable === k.toLowerCase().replace(/[^a-z0-9]/g, "")))
      return { url: `https://${hh}`, sourceUrl: h.url };
  }
  return undefined;
}
