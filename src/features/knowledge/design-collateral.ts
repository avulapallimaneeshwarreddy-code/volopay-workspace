/**
 * Screen proofs of the printed marketing pieces for the Design library.
 * Dependency-free on purpose: scripts/seed-design.mjs imports this file directly.
 *
 * The proof list and descriptions come from Volopay's marketing files, so they are NOT kept in git.
 * They live in the private seed JSON (`design` key, shape: `DesignSeedFile`).
 */

export interface DesignProof {
  /** Source file name, and the object name in the bucket ({ws}/design/<file>). */
  file: string;
  title: string;
  /** Product / campaign tag (stored in assets.product). */
  product: string;
  tags: string[];
  description: string;
}

export interface DesignSeedFile {
  design: { proofs: DesignProof[]; namePattern: string };
}

export const DESIGN_LIBRARY = "design";
export const DESIGN_BASE_TAGS = ["png", "screen-proof", "print"];

/** Proofs plus the pattern of words (names, phone numbers) that must never appear in stored chunk text. */
export function parseDesignConfig(json: string): { proofs: DesignProof[]; namePattern: RegExp } {
  const d = (JSON.parse(json) as Partial<DesignSeedFile>).design;
  if (!d || !Array.isArray(d.proofs) || typeof d.namePattern !== "string")
    throw new Error("design seed file: missing design.proofs or namePattern");
  return { proofs: d.proofs, namePattern: new RegExp(d.namePattern) };
}
