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

/** Picks the readable assets that best match a request by title, tags, headings and body text. */
export async function autoPickAssets(ctx: AuthContext, request: string, max = 6): Promise<string[]> {
  const q = terms(request);
  if (!q.length) return [];
  const repo = await getRepo();
  const assets = (await repo.listAssets(ctx.workspaceId)).filter((a) => canReadAsset(ctx, a));
  const chunks = await repo.getChunks(assets.map((a) => a.id));
  const scored = assets.map((a) => {
    const meta = terms(`${a.title} ${a.tags.join(" ")} ${a.library}`);
    let score = q.filter((t) => meta.some((m) => m.includes(t) || t.includes(m))).length * 5;
    for (const c of chunks.filter((x) => x.assetId === a.id)) {
      const head = terms(c.section ?? "");
      const body = c.text.toLowerCase();
      score += q.filter((t) => head.includes(t)).length * 3;
      score += Math.min(q.filter((t) => body.includes(t)).length, 3);
    }
    return { id: a.id, score };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((s) => s.id);
}
