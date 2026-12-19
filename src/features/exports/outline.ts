import type { AuthContext, DeckOutline } from "@/contracts";
import { DeckInput as DeckInputSchema } from "@/contracts";
import { errR, okR, type Chunk, type Result, type StoredAsset } from "@/features/knowledge/types";
import { loadSources } from "./sources";

const MISSING = /\[MISSING:\s*([^\]]+)\]/g;
const MAX_BULLETS = 6;

export interface OutlineWithSources {
  outline: DeckOutline;
  /** Set when the AI wrote the deck: richer layouts for the PPTX renderer. */
  rich?: import("./richDeck").RichDeck;
  assets: StoredAsset[];
  restrictedBy: ReturnType<typeof import("@/features/knowledge/access").restrictedByOf>;
  audience: string;
  purpose: string;
}

function bulletsOf(text: string): string[] {
  return text
    .split(/\n+/)
    .flatMap((l) => (/^\s*[-*]\s+/.test(l) ? [l.replace(/^\s*[-*]\s+/, "")] : l.split(/(?<=[.!?])\s+/)))
    .map((s) => s.trim())
    .filter((s) => s.length > 3);
}

export function missingOf(text: string): string[] {
  return [...text.matchAll(MISSING)].map((m) => `[MISSING: ${m[1].trim()}]`);
}

function describe(a: StoredAsset, c: Chunk): string {
  return `${a.title} (rev ${a.revision}, ${a.library}${c.section ? `, ${c.section}` : ""}${c.page ? `, p.${c.page}` : ""})`;
}

/** Deterministic outline: one slide per (source, section); figures missing in sources become gap placeholders. */
export async function buildOutline(ctx: AuthContext, input: unknown): Promise<Result<OutlineWithSources>> {
  const parsed = DeckInputSchema.safeParse(input);
  if (!parsed.success) return errR("validation", "Invalid export request", parsed.error.issues);
  const di = parsed.data;
  const src = await loadSources(ctx, di.assetIds);
  if (!src.ok) return src;
  const { assets, chunks, restrictedBy } = src.data;

  const slides: DeckOutline["slides"] = [];
  for (const a of assets) {
    const groups = new Map<string, Chunk[]>();
    for (const c of chunks.filter((x) => x.assetId === a.id)) {
      const key = c.section ?? (c.page ? `Page ${c.page}` : a.title);
      groups.set(key, [...(groups.get(key) ?? []), c]);
    }
    for (const [heading, cs] of groups) {
      const all = cs.flatMap((c) => bulletsOf(c.text));
      slides.push({
        heading,
        bullets: all.slice(0, MAX_BULLETS),
        sources: [...new Set(cs.map((c) => describe(a, c)))],
        gaps: [...new Set(cs.flatMap((c) => missingOf(c.text)))],
      });
    }
  }
  const allGaps = [...new Set(slides.flatMap((s) => s.gaps))];
  if (allGaps.length)
    slides.push({
      heading: "Open gaps",
      bullets: allGaps.map((g) => `${g} - figure not available in the sources; confirm before presenting`),
      sources: [],
      gaps: allGaps,
    });
  const title = `${di.purpose} - for ${di.audience}`;
  return okR({ outline: { title, slides }, assets, restrictedBy, audience: di.audience, purpose: di.purpose });
}
