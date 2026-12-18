import type { Asset, AuthContext } from "@/contracts";
import { canReadAsset, getRepo, type StoredAsset } from "@/features/knowledge";

export interface AssetContent {
  filename: string;
  content: Uint8Array;
  contentType: string;
}
export interface AssetChunk {
  text: string;
  section?: string;
}
/**
 * Boundary to the knowledge module. `get` and `list` MUST return only assets the caller can read
 * (canReadAsset); null/absent => treated as not readable. `chunks` is optional (fact citations).
 */
export interface AssetCatalog {
  list(ctx: AuthContext): Promise<Asset[]>;
  get(ctx: AuthContext, id: string): Promise<Asset | null>;
  content(ctx: AuthContext, id: string): Promise<AssetContent | null>;
  chunks?(ctx: AuthContext, id: string): Promise<AssetChunk[]>;
}

const toAsset = (s: StoredAsset): Asset => ({
  id: s.id,
  title: s.title,
  library: s.library,
  owner: s.owner,
  fileType: s.fileType,
  product: s.product,
  publishState: s.publishState,
  revision: s.revision,
  tags: s.tags,
  approvedForExternal: s.approvedForExternal,
  restricted: s.restricted,
});

/** Readable by the sender (workspace + team/published rule) AND approved for external use AND live. */
const shareable = (ctx: AuthContext, a: StoredAsset | null): a is StoredAsset =>
  !!a && canReadAsset(ctx, a) && a.approvedForExternal && a.publishState === "live";

/** Catalog backed by the knowledge repo. Every call re-reads current state, so approval/access changes apply at send. */
export const knowledgeCatalog: AssetCatalog = {
  async list(ctx) {
    const repo = await getRepo();
    return (await repo.listAssets(ctx.workspaceId)).filter((a) => shareable(ctx, a)).map(toAsset);
  },
  async get(ctx, id) {
    const a = await (await getRepo()).getAsset(ctx.workspaceId, id);
    // Unreadable assets are reported as absent; approval is checked by the caller (send) for a clear error.
    return a && canReadAsset(ctx, a) ? toAsset(a) : null;
  },
  async content(ctx, id) {
    const repo = await getRepo();
    const a = await repo.getAsset(ctx.workspaceId, id);
    if (!shareable(ctx, a)) return null;
    const f = await repo.getFile(id);
    if (!f) return null;
    // Storage is team-by-path: when the original bytes are not readable the repo serves chunk text. Never attach that as the document.
    if (a.fileType !== "txt" && f.contentType === "text/plain") return null;
    return { filename: f.name, content: f.bytes, contentType: f.contentType };
  },
  async chunks(ctx, id) {
    const repo = await getRepo();
    const a = await repo.getAsset(ctx.workspaceId, id);
    if (!shareable(ctx, a)) return [];
    return (await repo.getChunks([id]))
      .sort((x, y) => x.ord - y.ord)
      .map((c) => ({ text: c.text, section: c.section }));
  },
};

let override: AssetCatalog | null = null;
export const setAssetCatalog = (c: AssetCatalog | null) => void (override = c);
export const getAssetCatalog = (): AssetCatalog => override ?? knowledgeCatalog;
