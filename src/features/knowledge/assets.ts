import { randomUUID } from "node:crypto";
import { z } from "zod";
import { ASSET_STATES, LIBRARIES, type Asset, type AuthContext } from "@/contracts";
import { canReadAsset, canWriteLibrary, isRestrictedAsset } from "./access";
import { extractChunks, fileTypeOf, SUPPORTED_TYPES } from "./extract";
import { getRepo } from "./repo";
import { DOWNLOAD_TTL_SECONDS, signDownloadToken, verifyDownloadToken } from "./signing";
import { errR, okR, type Result, type StoredAsset, type StoredFile } from "./types";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export const ListFilter = z.object({
  library: z.enum(LIBRARIES).optional(),
  q: z.string().optional(),
  publishState: z.enum(ASSET_STATES).optional(),
});
export type ListFilter = z.infer<typeof ListFilter>;

export const UploadMeta = z.object({
  title: z.string().min(1).max(200),
  library: z.enum(LIBRARIES),
  product: z.string().optional(),
  publishState: z.enum(ASSET_STATES).default("live"),
  tags: z.array(z.string()).default([]),
  approvedForExternal: z.boolean().default(false),
  restricted: z.boolean().default(false),
  publishedForAll: z.boolean().default(false),
});
export type UploadMeta = z.infer<typeof UploadMeta>;

const toPublic = (s: StoredAsset): Asset => ({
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

export async function listAssets(ctx: AuthContext, filter: ListFilter = {}): Promise<Result<Asset[]>> {
  const repo = await getRepo();
  const q = filter.q?.toLowerCase();
  const out = (await repo.listAssets(ctx.workspaceId))
    .filter((a) => canReadAsset(ctx, a))
    .filter((a) => !filter.library || a.library === filter.library)
    .filter((a) => !filter.publishState || a.publishState === filter.publishState)
    .filter((a) => !q || a.title.toLowerCase().includes(q) || a.tags.some((t) => t.toLowerCase().includes(q)))
    .map(toPublic);
  return okR(out);
}

export async function uploadAsset(
  ctx: AuthContext,
  file: { name: string; bytes: Uint8Array; contentType?: string },
  metaIn: z.input<typeof UploadMeta>,
): Promise<Result<Asset>> {
  const parsed = UploadMeta.safeParse(metaIn);
  if (!parsed.success) return errR("validation", "Invalid asset metadata", parsed.error.issues);
  const meta = parsed.data;
  const type = fileTypeOf(file.name);
  if (!(SUPPORTED_TYPES as readonly string[]).includes(type))
    return errR("validation", `Unsupported file type. Allowed: ${SUPPORTED_TYPES.join(", ")}`);
  if (file.bytes.length === 0 || file.bytes.length > MAX_UPLOAD_BYTES)
    return errR("validation", "File is empty or larger than 10 MB");
  if (!canWriteLibrary(ctx, meta.library)) return errR("forbidden", "You cannot upload to this library");

  const id = randomUUID();
  let chunks;
  try {
    chunks = await extractChunks(id, file.name, file.bytes);
  } catch (e) {
    return errR("validation", `Could not read file: ${(e as Error).message}`);
  }
  if (chunks.length === 0) return errR("validation", "No extractable text found in file");

  const asset: StoredAsset = {
    id,
    title: meta.title,
    library: meta.library,
    owner: ctx.email,
    fileType: type,
    product: meta.product,
    publishState: meta.publishState,
    revision: 1,
    tags: meta.tags,
    approvedForExternal: meta.approvedForExternal,
    restricted: meta.restricted || meta.library === "leadership",
    workspaceId: ctx.workspaceId,
    publishedForAll: isRestrictedAssetInput(meta) ? false : meta.publishedForAll,
    createdAt: new Date().toISOString(),
    sizeBytes: file.bytes.length,
    contentType: file.contentType || "application/octet-stream",
  };
  const stored: StoredFile = { bytes: file.bytes, contentType: asset.contentType, name: file.name };
  await (await getRepo()).insertAsset(asset, chunks, stored);
  return okR(toPublic(asset));
}

function isRestrictedAssetInput(m: UploadMeta) {
  return isRestrictedAsset({ library: m.library, restricted: m.restricted });
}

export interface SignedDownload {
  url: string;
  expiresAt: string;
}

/** Short-lived download URL. Unreadable and missing assets are both not_found. */
export async function getSignedDownload(ctx: AuthContext, id: string): Promise<Result<SignedDownload>> {
  const repo = await getRepo();
  const asset = await repo.getAsset(ctx.workspaceId, id);
  if (!asset || !canReadAsset(ctx, asset)) return errR("not_found", "Asset not found");
  const expiresAt = new Date(Date.now() + DOWNLOAD_TTL_SECONDS * 1000).toISOString();
  const remote = await repo.createSignedUrl(id, DOWNLOAD_TTL_SECONDS);
  const url = remote ?? `/api/assets/${id}/download?token=${signDownloadToken(id, ctx.userId)}`;
  return okR({ url, expiresAt });
}

/** Serves bytes for a fixture-mode token; rechecks token AND current access. */
export async function readSignedFile(ctx: AuthContext, id: string, token: string): Promise<Result<StoredFile>> {
  const repo = await getRepo();
  const asset = await repo.getAsset(ctx.workspaceId, id);
  if (!asset || !canReadAsset(ctx, asset) || !verifyDownloadToken(token, id, ctx.userId))
    return errR("not_found", "Asset not found");
  const file = await repo.getFile(id);
  return file ? okR(file) : errR("not_found", "Asset not found");
}
