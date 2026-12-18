import type { Asset, AuthContext } from "@/contracts";

export interface AssetContent {
  filename: string;
  content: Uint8Array;
  contentType: string;
}
/**
 * Boundary to the knowledge module. `get` and `list` MUST return only assets the caller can read
 * (canReadAsset); null/absent => treated as not readable.
 * TODO(lead): wire to src/features/knowledge (listAssets / canReadAsset / file bytes) once it lands.
 * Until then, no assets are visible, so nothing is ever attached or recommended.
 */
export interface AssetCatalog {
  list(ctx: AuthContext): Promise<Asset[]>;
  get(ctx: AuthContext, id: string): Promise<Asset | null>;
  content(ctx: AuthContext, id: string): Promise<AssetContent | null>;
}

const none: AssetCatalog = {
  list: async () => [],
  get: async () => null,
  content: async () => null,
};
let catalog: AssetCatalog = none;
export const setAssetCatalog = (c: AssetCatalog | null) => void (catalog = c ?? none);
export const getAssetCatalog = () => catalog;
