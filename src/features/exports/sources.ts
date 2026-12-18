import type { AuthContext } from "@/contracts";
import { canReadAsset, restrictedByOf } from "@/features/knowledge/access";
import { getRepo } from "@/features/knowledge/repo";
import { errR, okR, type Chunk, type Result, type StoredAsset } from "@/features/knowledge/types";

export interface LoadedSources {
  assets: StoredAsset[];
  chunks: Chunk[];
  restrictedBy: ReturnType<typeof restrictedByOf>;
}

/** Any unreadable or missing source fails the whole request as not_found (existence never revealed). */
export async function loadSources(ctx: AuthContext, assetIds: string[]): Promise<Result<LoadedSources>> {
  const repo = await getRepo();
  const assets: StoredAsset[] = [];
  for (const id of [...new Set(assetIds)]) {
    const a = await repo.getAsset(ctx.workspaceId, id);
    if (!a || !canReadAsset(ctx, a)) return errR("not_found", "One or more sources were not found");
    assets.push(a);
  }
  const chunks = await repo.getChunks(assets.map((a) => a.id));
  return okR({ assets, chunks, restrictedBy: restrictedByOf(assets) });
}
