import type { AuthContext } from "@/contracts";
import { canReadAsset } from "@/features/knowledge/access";
import { getRepo } from "@/features/knowledge/repo";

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
]);
const terms = (s: string) => [...new Set(s.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [])].filter((t) => !STOP.has(t));

/** Libraries safe to auto-pick for an external-facing deck. Everything else must be ticked by hand. */
const AUTO_LIBRARIES = new Set(["product", "design"]);
const stem = (t: string) => (t.length > 4 ? t.replace(/(?:es|s)$/, "") : t);
const words = (s: string) => new Set(terms(s).map(stem));

/**
 * Picks the best-matching assets for a request by title, tags, headings and body text. Only live,
 * externally approved, non-restricted Product/Design assets are eligible; matching is whole-word.
 */
export async function autoPickAssets(ctx: AuthContext, request: string, max = 6): Promise<string[]> {
  const q = [...words(request)];
  if (!q.length) return [];
  const repo = await getRepo();
  const assets = (await repo.listAssets(ctx.workspaceId)).filter(
    (a) =>
      canReadAsset(ctx, a) &&
      a.publishState === "live" &&
      a.approvedForExternal &&
      !a.restricted &&
      AUTO_LIBRARIES.has(a.library),
  );
  if (!assets.length) return [];
  const chunks = await repo.getChunks(assets.map((a) => a.id));
  const scored = assets.map((a) => {
    const meta = words(`${a.title} ${a.tags.join(" ")} ${a.library}`);
    let score = q.filter((t) => meta.has(t)).length * 5;
    for (const c of chunks.filter((x) => x.assetId === a.id)) {
      const head = words(c.section ?? "");
      const body = words(c.text);
      score += q.filter((t) => head.has(t)).length * 3;
      score += Math.min(q.filter((t) => body.has(t)).length, 3);
    }
    return { id: a.id, score };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((s) => s.id);
}
