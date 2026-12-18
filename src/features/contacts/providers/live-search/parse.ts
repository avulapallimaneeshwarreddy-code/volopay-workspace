import type { Evidence } from "@/contracts";
import { isLinkedInProfileUrl } from "../../validate";
import { normalizeName } from "../../aliases";
import type { SearchHit } from "./backends";

/** Strip tags/entities/control chars and cap length. Fetched text is data only. */
export function clean(s: string, max = 200): string {
  return s
    .replace(/<[^>]*>/g, " ")
    .replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, " ")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

const NAME_TOKEN = /^[\p{L}][\p{L}'.\u2019-]*$/u;
const NOT_NAME = /linkedin|profile|jobs?|hiring|company|login|sign|top|best|\d/i;

export function looksLikeName(s: string): boolean {
  const t = s.split(" ").filter(Boolean);
  return t.length >= 2 && t.length <= 5 && t.every((x) => NAME_TOKEN.test(x)) && !NOT_NAME.test(s);
}

export interface ParsedProfile {
  fullName: string | null;
  designation: string | null;
  company: string | null;
}

/** Parse 'Name - Title - Company | LinkedIn' conservatively. Null fields when unsure. */
export function parseLinkedInTitle(rawTitle: string): ParsedProfile {
  const title = clean(rawTitle).replace(/\s*[|\u00b7]\s*LinkedIn.*$/i, "");
  const parts = title.split(/\s+[-\u2013\u2014]\s+/).map((p) => p.trim());
  if (parts.length < 3 || !looksLikeName(parts[0])) return { fullName: null, designation: null, company: null };
  const company = parts[parts.length - 1];
  const designation = parts.slice(1, -1).join(" - ");
  if (!designation || !company) return { fullName: null, designation: null, company: null };
  return { fullName: parts[0], designation, company };
}

export function mentionsCompany(text: string, names: string[]): boolean {
  const t = ` ${normalizeName(text)} `;
  return names.some((n) => {
    const k = normalizeName(n);
    return k.length > 1 && t.includes(` ${k}`);
  });
}

export function isProfileHit(h: SearchHit): boolean {
  return isLinkedInProfileUrl(h.url);
}

export function evidenceKind(url: string): Evidence["kind"] {
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return "other";
  }
  if (host.endsWith("linkedin.com")) return "social_post";
  if (
    /(news|times|reuters|bloomberg|economictimes|livemint|business-standard|forbes|techcrunch|moneycontrol)/.test(host)
  )
    return "news";
  if (/press|prnewswire|businesswire/.test(host + url.toLowerCase())) return "press_release";
  return "company_page";
}

export function hitEvidence(h: SearchHit, today: string, supports: Evidence["supports"]): Evidence {
  return {
    url: h.url,
    label: clean(h.title, 140) || h.url,
    kind: evidenceKind(h.url),
    checkedOn: today,
    supports,
  };
}

export function shortHash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
