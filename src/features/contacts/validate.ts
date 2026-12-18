import type { Contact, Evidence } from "@/contracts";

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

function parseUrl(u: string): URL | null {
  try {
    const url = new URL(u);
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

export function isLinkedInHost(host: string): boolean {
  const h = host.toLowerCase();
  return h === "linkedin.com" || h.endsWith(".linkedin.com");
}

/** A person's LinkedIn profile URL must be on linkedin.com (https) and be a /in/ profile path. */
export function isLinkedInProfileUrl(u: string): boolean {
  const url = parseUrl(u);
  return !!url && url.protocol === "https:" && isLinkedInHost(url.hostname) && /^\/in\/[^/]+/.test(url.pathname);
}

function validIsoDate(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}/.test(s) && !Number.isNaN(Date.parse(s));
}

/**
 * Reject unusable evidence. A LinkedIn URL is only acceptable when it is on linkedin.com AND
 * at least one evidence item exists. URLs are never constructed from names.
 */
export function validateEvidence(linkedinUrl: string | null | undefined, evidence: Evidence[]): ValidationResult {
  const errors: string[] = [];
  evidence.forEach((e, i) => {
    const url = parseUrl(e.url);
    if (!url) errors.push(`evidence[${i}]: url is not a valid http(s) URL`);
    else if (url.hostname.toLowerCase().includes("linkedin") && !isLinkedInHost(url.hostname))
      errors.push(`evidence[${i}]: look-alike LinkedIn host ${url.hostname}`);
    if (!validIsoDate(e.checkedOn)) errors.push(`evidence[${i}]: checkedOn is not an ISO date`);
  });
  if (linkedinUrl) {
    if (!isLinkedInProfileUrl(linkedinUrl)) errors.push("linkedinUrl must be an https linkedin.com /in/ profile URL");
    if (evidence.length === 0) errors.push("linkedinUrl requires at least one evidence item");
  }
  return { ok: errors.length === 0, errors };
}

export function validateContact(c: Contact): ValidationResult {
  return validateEvidence(c.linkedinUrl, c.evidence);
}

/** Drop unsupported LinkedIn URLs and downgrade verification; never invents data. */
export function sanitizeContact(c: Contact): Contact {
  const res = validateContact(c);
  if (res.ok) return c;
  return {
    ...c,
    linkedinUrl: null,
    evidence: c.evidence.filter((e) => validateEvidence(null, [e]).ok),
    verification: c.fullName === null ? "role_level_only" : "needs_verification",
  };
}
