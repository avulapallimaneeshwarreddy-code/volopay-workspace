import type { AuthContext, Library, Team } from "@/contracts";
import type { StoredAsset } from "./types";

type AccessAsset = Pick<StoredAsset, "workspaceId" | "library" | "restricted" | "publishedForAll">;

export function isRestrictedAsset(asset: Pick<StoredAsset, "library" | "restricted">): boolean {
  return asset.restricted || asset.library === "leadership";
}

/**
 * Single source of truth (docs/contracts.md): same workspace AND (library in user's teams OR
 * (not restricted AND published for all)). Restricted assets are leadership-team only.
 */
export function canReadAsset(ctx: AuthContext, asset: AccessAsset): boolean {
  if (asset.workspaceId !== ctx.workspaceId) return false;
  if (ctx.teams.includes(asset.library as Team)) return true;
  return !isRestrictedAsset(asset) && asset.publishedForAll;
}

export function canWriteLibrary(ctx: AuthContext, library: Library): boolean {
  return ctx.teams.includes(library as Team);
}

/** Libraries that restrict a set of sources (most restrictive wins; artifacts inherit). */
export function restrictedByOf(assets: Pick<StoredAsset, "library" | "restricted">[]): Library[] {
  return [...new Set(assets.filter(isRestrictedAsset).map((a) => a.library))];
}
