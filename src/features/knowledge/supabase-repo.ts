import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Library } from "@/contracts";
import type { Chunk, KnowledgeRepo, StoredArtifact, StoredAsset } from "./types";

/**
 * Supabase-backed repo, isolated here. Uses a service-role client (server only); every method is
 * workspace-scoped and callers apply canReadAsset on top of RLS.
 * TODO(supabase teammate): confirm table/column/bucket names against supabase/migrations
 * (assumed: assets, asset_chunks, generated_artifacts; buckets: assets, exports) and switch to
 * @/lib/supabase/admin once it exists.
 */
let client: SupabaseClient | null = null;
function db(): SupabaseClient {
  client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });
  return client;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const toAsset = (r: any): StoredAsset => ({
  id: r.id,
  title: r.title,
  library: r.library,
  owner: r.owner ?? "",
  fileType: r.file_type,
  product: r.product ?? undefined,
  publishState: r.publish_state,
  revision: r.revision,
  tags: r.tags ?? [],
  approvedForExternal: r.approved_for_external,
  restricted: r.restricted,
  workspaceId: r.workspace_id,
  publishedForAll: r.published_for_all,
  createdAt: r.created_at,
  sizeBytes: r.size_bytes ?? 0,
  contentType: r.content_type ?? "application/octet-stream",
});

export function createSupabaseRepo(): KnowledgeRepo {
  return {
    async listAssets(ws) {
      const { data, error } = await db().from("assets").select("*").eq("workspace_id", ws);
      if (error) throw new Error(error.message);
      return (data ?? []).map(toAsset);
    },
    async getAsset(ws, id) {
      const { data } = await db().from("assets").select("*").eq("workspace_id", ws).eq("id", id).maybeSingle();
      return data ? toAsset(data) : null;
    },
    async insertAsset(a, chunks, file) {
      const path = `${a.workspaceId}/${a.id}/${file.name}`;
      const up = await db().storage.from("assets").upload(path, file.bytes, { contentType: file.contentType });
      if (up.error) throw new Error(up.error.message);
      const row = {
        id: a.id,
        workspace_id: a.workspaceId,
        title: a.title,
        library: a.library,
        owner: a.owner,
        file_type: a.fileType,
        product: a.product ?? null,
        publish_state: a.publishState,
        revision: a.revision,
        tags: a.tags,
        approved_for_external: a.approvedForExternal,
        restricted: a.restricted,
        published_for_all: a.publishedForAll,
        size_bytes: a.sizeBytes,
        content_type: a.contentType,
        storage_path: path,
      };
      const ins = await db().from("assets").insert(row);
      if (ins.error) throw new Error(ins.error.message);
      const rows = chunks.map((c) => ({
        id: c.id,
        asset_id: c.assetId,
        ord: c.ord,
        text: c.text,
        section: c.section ?? null,
        page: c.page ?? null,
      }));
      const ic = await db().from("asset_chunks").insert(rows);
      if (ic.error) throw new Error(ic.error.message);
    },
    async getChunks(ids) {
      if (!ids.length) return [];
      const { data, error } = await db().from("asset_chunks").select("*").in("asset_id", ids).order("ord");
      if (error) throw new Error(error.message);
      return (data ?? []).map((r: any): Chunk => ({
        id: r.id,
        assetId: r.asset_id,
        ord: r.ord,
        text: r.text,
        section: r.section ?? undefined,
        page: r.page ?? undefined,
      }));
    },
    async getFile(id) {
      const { data } = await db().from("assets").select("storage_path,content_type").eq("id", id).maybeSingle();
      if (!data) return null;
      const dl = await db().storage.from("assets").download(data.storage_path);
      if (dl.error || !dl.data) return null;
      return {
        bytes: new Uint8Array(await dl.data.arrayBuffer()),
        contentType: data.content_type,
        name: String(data.storage_path).split("/").pop()!,
      };
    },
    async createSignedUrl(id, ttl) {
      const { data } = await db().from("assets").select("storage_path").eq("id", id).maybeSingle();
      if (!data) return null;
      const s = await db().storage.from("assets").createSignedUrl(data.storage_path, ttl);
      return s.data?.signedUrl ?? null;
    },
    async saveArtifact(m: StoredArtifact, bytes) {
      const path = `${m.workspaceId}/${m.id}/${m.name}`;
      const up = await db().storage.from("exports").upload(path, bytes, { contentType: "application/octet-stream" });
      if (up.error) throw new Error(up.error.message);
      const ins = await db().from("generated_artifacts").insert({
        id: m.id,
        workspace_id: m.workspaceId,
        owner_user_id: m.ownerUserId,
        name: m.name,
        format: m.format,
        restricted_by: m.restrictedBy,
        source_asset_ids: m.sourceAssetIds,
        storage_path: path,
      });
      if (ins.error) throw new Error(ins.error.message);
    },
    async getArtifact(ws, id) {
      const { data } = await db()
        .from("generated_artifacts")
        .select("*")
        .eq("workspace_id", ws)
        .eq("id", id)
        .maybeSingle();
      if (!data) return null;
      const dl = await db().storage.from("exports").download(data.storage_path);
      if (dl.error || !dl.data) return null;
      const meta: StoredArtifact = {
        id: data.id,
        workspaceId: data.workspace_id,
        ownerUserId: data.owner_user_id,
        name: data.name,
        format: data.format,
        restrictedBy: data.restricted_by as Library[],
        sourceAssetIds: data.source_asset_ids,
        createdAt: data.created_at,
      };
      return { meta, bytes: new Uint8Array(await dl.data.arrayBuffer()) };
    },
  };
}
