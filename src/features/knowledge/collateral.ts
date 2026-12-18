/**
 * Marketing collateral loader for the Product library (PMM guides + print-ready PDFs).
 * Dependency-free on purpose: scripts/seed-collateral.mjs imports this file directly.
 *
 * The descriptions, names and scrub rules come from Volopay's marketing files, so they are NOT kept in git.
 * They live in a private JSON file next to the content (default `<contentDir>/collateral-seed.json`,
 * shape: `CollateralSeedFile`). Only the shapes and the generic helpers are committed.
 */

export interface PdfCollateral {
  file: string;
  title: string;
  tags: string[];
  /** Chunks of plain-text description (heading -> text). */
  description: { section: string; text: string }[];
}

export interface ScrubRule {
  pattern: string;
  flags: string;
  replacement: string;
}

export interface CollateralConfig {
  tags: string[];
  product: string;
  /** PMM guide filenames cleared for external citation. */
  externalMd: string[];
  pdfs: PdfCollateral[];
  /** Applied in order to PMM guide text before storing, to remove personal names. */
  scrubRules: ScrubRule[];
  /** Regex source; stored text must not match it. */
  personalNamePattern: string;
}

export interface CollateralSeedFile {
  collateral: CollateralConfig;
}

export function parseCollateralConfig(json: string): CollateralConfig {
  const c = (JSON.parse(json) as Partial<CollateralSeedFile>).collateral;
  if (!c || !Array.isArray(c.pdfs) || !Array.isArray(c.scrubRules) || typeof c.personalNamePattern !== "string")
    throw new Error("collateral seed file: missing collateral.pdfs, scrubRules or personalNamePattern");
  return c;
}

/** Remove personal names using the private scrub rules (company and mockup business names stay). */
export function scrubPersonalNames(md: string, rules: ScrubRule[]): string {
  return rules.reduce((text, r) => text.replace(new RegExp(r.pattern, r.flags), r.replacement), md);
}

export function titleFromFilename(file: string): string {
  const base = file.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
  return base.charAt(0).toUpperCase() + base.slice(1);
}
