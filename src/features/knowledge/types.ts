import type { ApiErrorCode, ApiResult, Asset, Library } from "@/contracts";

/** Asset as stored server-side: contract Asset plus tenancy/publication fields. */
export interface StoredAsset extends Asset {
  workspaceId: string;
  publishedForAll: boolean;
  createdAt: string;
  sizeBytes: number;
  contentType: string;
}
export interface Chunk {
  id: string;
  assetId: string;
  ord: number;
  text: string;
  section?: string;
  page?: number;
}
export interface StoredFile {
  bytes: Uint8Array;
  contentType: string;
  name: string;
}
export interface StoredArtifact {
  id: string;
  workspaceId: string;
  ownerUserId: string;
  name: string;
  format: "pptx" | "docx";
  restrictedBy: Library[];
  sourceAssetIds: string[];
  createdAt: string;
}

export interface KnowledgeRepo {
  listAssets(workspaceId: string): Promise<StoredAsset[]>;
  getAsset(workspaceId: string, id: string): Promise<StoredAsset | null>;
  insertAsset(asset: StoredAsset, chunks: Chunk[], file: StoredFile): Promise<void>;
  getChunks(assetIds: string[]): Promise<Chunk[]>;
  /** Adds chunks to an existing asset (used to attach text extracted later, e.g. from Drive). */
  addChunks(workspaceId: string, assetId: string, chunks: Chunk[]): Promise<void>;
  getFile(assetId: string): Promise<StoredFile | null>;
  /** Backend-issued short-lived URL (Supabase storage). Fixture repo returns null; we sign our own token. */
  createSignedUrl(assetId: string, ttlSeconds: number): Promise<string | null>;
  saveArtifact(meta: StoredArtifact, bytes: Uint8Array): Promise<void>;
  getArtifact(workspaceId: string, id: string): Promise<{ meta: StoredArtifact; bytes: Uint8Array } | null>;
}

export type Result<T> = ApiResult<T>;
export const okR = <T>(data: T): Result<T> => ({ ok: true, data });
export const errR = (code: ApiErrorCode, message: string, details?: unknown): Result<never> => ({
  ok: false,
  error: { code, message, details },
});
