import type { Contact } from "@/contracts";

export const SAMPLE_LABEL = "Sample record from public sources, verify before outreach";
export const SYNTHETIC_LABEL = "Synthetic";

export type SeedMode = "sample" | "off";

/** CONTACT_SEED_MODE: 'sample' (default) shows seeded samples; 'off' returns no seeded rows (external demos). */
export function seedMode(env: Record<string, string | undefined> = process.env): SeedMode {
  return env.CONTACT_SEED_MODE?.trim().toLowerCase() === "off" ? "off" : "sample";
}

export const SOURCE_BADGE: Record<Contact["source"], string> = {
  seeded_directory: "Seeded directory",
  imported_list: "Imported list",
  live_integration: "Live integration",
};

/** The visible provenance label every record must carry. Imported and live records carry none here. */
export function provenanceLabel(c: Pick<Contact, "source" | "synthetic">): string | null {
  if (c.synthetic) return SYNTHETIC_LABEL;
  return c.source === "seeded_directory" ? SAMPLE_LABEL : null;
}

export const LIVE_CARD_LABEL = "Live web result, verify before outreach";
