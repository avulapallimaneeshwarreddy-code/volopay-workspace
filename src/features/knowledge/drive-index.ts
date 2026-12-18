import type { AuthContext } from "@/contracts";
import { liveDriveConfig, readDriveChunks } from "@/integrations/drive/live";
import { canReadAsset, canWriteLibrary } from "./access";
import { getRepo } from "./repo";
import { errR, okR, type Chunk, type Result, type StoredAsset } from "./types";

export const MAX_CHUNKS_PER_FILE = 40;

export const driveIdOf = (a: Pick<StoredAsset, "tags">) => a.tags.find((t) => t.startsWith("drive:"))?.slice(6) ?? null;

/** The catalogue entry made at import time: title, folder path and link, no file text. */
export const isStubChunk = (c: Pick<Chunk, "ord" | "text">) => c.ord === 0 && c.text.includes("Google Drive file in");

/** Stores a file's extracted text next to its stub chunk, once. Safe to call for an already indexed asset. */
export async function indexOne(ctx: AuthContext, asset: StoredAsset, existing: Chunk[]): Promise<number> {
  const id = driveIdOf(asset);
  const cfg = liveDriveConfig();
  if (!id || !cfg || existing.some((c) => c.ord > 0)) return 0;
  const chunks = (
    await readDriveChunks({ ...cfg, asUser: false }, ctx.email, { id, title: asset.title, fileType: asset.fileType })
  ).slice(0, MAX_CHUNKS_PER_FILE);
  const rows = chunks.map((c, i) => ({ ...c, assetId: asset.id, ord: i + 1 }));
  if (rows.length) await (await getRepo()).addChunks(asset.workspaceId, asset.id, rows);
  return rows.length;
}

/**
 * Extracts and stores the text of Drive-imported files that only have a catalogue entry so far.
 * Works in small batches (call again while `remaining` > 0, passing the failed ids as `skip` so a bad file never blocks the rest). Only files the caller can write to.
 */
export async function indexDriveAssets(
  ctx: AuthContext,
  batch = 10,
  skip: string[] = [],
): Promise<Result<{ indexed: number; remaining: number; failed: string[]; failedIds: string[] }>> {
  if (!liveDriveConfig()) return errR("provider_error", "Google Drive is not configured on the server");
  const repo = await getRepo();
  const assets = (await repo.listAssets(ctx.workspaceId)).filter(
    (a) => driveIdOf(a) && canReadAsset(ctx, a) && canWriteLibrary(ctx, a.library),
  );
  const chunks = await repo.getChunks(assets.map((a) => a.id));
  const byAsset = new Map<string, Chunk[]>();
  for (const c of chunks) byAsset.set(c.assetId, [...(byAsset.get(c.assetId) ?? []), c]);
  const skipSet = new Set(skip);
  const todo = assets.filter((a) => !skipSet.has(a.id) && !(byAsset.get(a.id) ?? []).some((c) => c.ord > 0));
  const failed: string[] = [];
  const failedIds: string[] = [];
  let indexed = 0;
  const now = todo.slice(0, batch);
  for (let i = 0; i < now.length; i += 3)
    await Promise.all(
      now.slice(i, i + 3).map(async (a) => {
        try {
          if ((await indexOne(ctx, a, byAsset.get(a.id) ?? [])) > 0) indexed++;
          else {
            failed.push(`${a.title} (no readable text)`);
            failedIds.push(a.id);
          }
        } catch (e) {
          failed.push(`${a.title}: ${(e as Error).message.slice(0, 60)}`);
          failedIds.push(a.id);
        }
      }),
    );
  return okR({ indexed, remaining: Math.max(0, todo.length - now.length), failed, failedIds });
}
