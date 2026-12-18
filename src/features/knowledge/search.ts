import type { AuthContext, Library } from "@/contracts";
import { canReadAsset } from "./access";
import { getRepo } from "./repo";
import type { Chunk, StoredAsset } from "./types";

const STOP = new Set(
  "a an and are as at be by can do does for from has have how i in is it its of on or that the this to was what when where which who why will with we our you your about tell me".split(
    " ",
  ),
);

export function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((t) => !STOP.has(t)).map(stem);
}
function stem(t: string): string {
  if (t.length > 4 && t.endsWith("ies")) return t.slice(0, -3) + "y";
  if (t.length > 3 && t.endsWith("s") && !t.endsWith("ss")) return t.slice(0, -1);
  return t;
}

export interface Hit {
  chunk: Chunk;
  asset: StoredAsset;
  score: number;
  /** fraction of distinct query terms present in the chunk */
  coverage: number;
  queryTerms: string[];
}

/** BM25 over the given chunks only (IDF is computed on permitted chunks so nothing leaks). */
export function bm25(
  query: string,
  chunks: Chunk[],
  k1 = 1.5,
  b = 0.75,
): { chunk: Chunk; score: number; coverage: number }[] {
  const q = [...new Set(tokenize(query))];
  if (!q.length || !chunks.length) return [];
  const docs = chunks.map((c) => ({ c, toks: tokenize(`${c.section ?? ""} ${c.text}`) }));
  const avg = docs.reduce((s, d) => s + d.toks.length, 0) / docs.length || 1;
  const df = new Map<string, number>();
  for (const d of docs) for (const t of new Set(d.toks)) df.set(t, (df.get(t) ?? 0) + 1);
  const out = [];
  for (const d of docs) {
    const tf = new Map<string, number>();
    for (const t of d.toks) tf.set(t, (tf.get(t) ?? 0) + 1);
    let score = 0;
    let matched = 0;
    for (const t of q) {
      const f = tf.get(t) ?? 0;
      if (!f) continue;
      matched++;
      const n = df.get(t) ?? 0;
      const idf = Math.log(1 + (docs.length - n + 0.5) / (n + 0.5));
      score += (idf * f * (k1 + 1)) / (f + k1 * (1 - b + (b * d.toks.length) / avg));
    }
    if (score > 0) out.push({ chunk: d.c, score, coverage: matched / q.length });
  }
  return out.sort((a, b2) => b2.score - a.score || a.chunk.ord - b2.chunk.ord);
}

/**
 * Permission filter runs BEFORE retrieval (only permitted chunks are ever scored) and the
 * assets are re-read and re-checked AFTER retrieval, before anything is returned.
 */
export async function search(
  ctx: AuthContext,
  query: string,
  opts: { library?: Library; limit?: number } = {},
): Promise<Hit[]> {
  const repo = await getRepo();
  const permitted = (await repo.listAssets(ctx.workspaceId)).filter(
    (a) => canReadAsset(ctx, a) && (!opts.library || a.library === opts.library),
  );
  const chunks = await repo.getChunks(permitted.map((a) => a.id));
  const ranked = bm25(query, chunks).slice(0, opts.limit ?? 8);
  const queryTerms = [...new Set(tokenize(query))];
  const hits: Hit[] = [];
  for (const r of ranked) {
    const asset = await repo.getAsset(ctx.workspaceId, r.chunk.assetId);
    if (!asset || !canReadAsset(ctx, asset)) continue; // re-check before delivery
    hits.push({ ...r, asset, queryTerms });
  }
  return hits;
}
