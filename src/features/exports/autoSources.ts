import type { AuthContext, Library } from "@/contracts";
import { canReadAsset } from "@/features/knowledge/access";
import { getRepo } from "@/features/knowledge/repo";

export interface PickedAsset {
  id: string;
  title: string;
  library: Library;
  approvedForExternal: boolean;
}

/** Deck sources come from these libraries only; leadership and restricted files never auto-feed a deck. */
const DECK_LIBRARIES: Library[] = ["product", "design", "partnerships"];
const STOP = new Set([
  "the",
  "and",
  "for",
  "with",
  "deck",
  "slide",
  "slides",
  "about",
  "from",
  "that",
  "this",
  "make",
  "create",
  "pitch",
  "plan",
  "focus",
]);
const words = (s: string) => s.toLowerCase().match(/[a-z0-9]+/g) ?? [];
/** Whole-word terms; 2-letter product names like "ar" and "ap" are kept, other short words are dropped. */
const terms = (s: string) =>
  [...new Set(words(s))].filter((t) => !STOP.has(t) && (t.length >= 4 || ["ar", "ap"].includes(t)));
const stem = (t: string) => t.replace(/(ies|s)$/, "");

/** Picks the best-matching deck sources for a request by whole-word match on title, tags, headings and body. */
export async function autoPickAssets(ctx: AuthContext, request: string, max = 6): Promise<PickedAsset[]> {
  const q = terms(request).map(stem);
  if (!q.length) return [];
  const repo = await getRepo();
  const assets = (await repo.listAssets(ctx.workspaceId)).filter(
    (a) => canReadAsset(ctx, a) && DECK_LIBRARIES.includes(a.library) && !a.restricted && a.publishState !== "archived",
  );
  const chunks = await repo.getChunks(assets.map((a) => a.id));
  const has = (text: string) => {
    const w = new Set(words(text).map(stem));
    return q.filter((t) => w.has(t)).length;
  };
  const scored = assets.map((a) => {
    let score = has(`${a.title} ${a.product ?? ""} ${a.tags.join(" ")}`) * 5;
    for (const c of chunks.filter((x) => x.assetId === a.id)) {
      score += has(c.section ?? "") * 3 + Math.min(has(c.text), 3);
    }
    if (score > 0 && a.publishState === "live") score += 1;
    if (score > 0 && a.approvedForExternal) score += 1;
    return { a, score };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((x, y) => y.score - x.score)
    .slice(0, max)
    .map(({ a }) => ({ id: a.id, title: a.title, library: a.library, approvedForExternal: a.approvedForExternal }));
}
