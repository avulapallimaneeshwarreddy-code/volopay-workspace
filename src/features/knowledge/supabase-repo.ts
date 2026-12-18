import type { SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import type { Library } from "@/contracts";
import { createClient as createSessionClient } from "@/lib/supabase/server";
import type { Chunk, KnowledgeRepo, StoredArtifact, StoredAsset, StoredFile } from "./types";

/**
 * Supabase-backed repo. Every call runs as the signed-in user (cookie session client), so RLS
 * (private.can_read_asset, team-by-path storage policies) applies in addition to the server-side
 * canReadAsset checks. There is no service-role key.
 *
 * Schema mapping: `chunks` (not asset_chunks) has no `published_for_all`; DB visibility is
 * "library in my teams OR (not restricted AND live)", so publishedForAll := live && !restricted.
 * Storage policies are team-by-path only: bytes of another team's library are NOT readable via
 * storage, so getFile/createSignedUrl fall back to a text file generated from the chunks
 * (which RLS exposes for every readable asset).
 */
export type ClientFactory = () => Promise<SupabaseClient>;

const CONTENT_TYPES: Record<string, string> = {
  md: "text/markdown",
  txt: "text/plain",
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};
const PAGE = 1000;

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
  publishedForAll: r.publish_state === "live" && !r.restricted && r.library !== "leadership",
  createdAt: r.created_at,
  sizeBytes: 0,
  contentType: CONTENT_TYPES[r.file_type] ?? "application/octet-stream",
});

const toChunk = (r: any): Chunk => ({
  id: r.id,
  assetId: r.asset_id,
  ord: r.ord ?? 0,
  text: r.text,
  section: r.section ?? undefined,
  page: r.page ?? undefined,
});

const safeName = (n: string) => n.replace(/[^\w.-]+/g, "_");
const fail = (what: string, e: { message: string } | null) => {
  if (e) throw new Error(`${what}: ${e.message}`);
};

export function createSupabaseRepo(getClient: ClientFactory = createSessionClient as ClientFactory): KnowledgeRepo {
  const textFromChunks = async (db: SupabaseClient, id: string, title: string): Promise<StoredFile> => {
    const { data, error } = await db.from("chunks").select("*").eq("asset_id", id).order("ord");
    fail("chunks", error);
    const text = (data ?? []).map((c: any) => (c.section ? `# ${c.section}\n${c.text}` : c.text)).join("\n\n");
    return { bytes: new TextEncoder().encode(text), contentType: "text/plain", name: `${safeName(title)}.txt` };
  };

  return {
    async listAssets(ws) {
      const db = await getClient();
      const { data, error } = await db.from("assets").select("*").eq("workspace_id", ws);
      fail("listAssets", error);
      return (data ?? []).map(toAsset);
    },
    async getAsset(ws, id) {
      const db = await getClient();
      const { data } = await db.from("assets").select("*").eq("workspace_id", ws).eq("id", id).maybeSingle();
      return data ? toAsset(data) : null;
    },
    async insertAsset(a, chunks, file) {
      const db = await getClient();
      const { data: u } = await db.auth.getUser();
      const path = `${a.workspaceId}/${a.library}/${a.id}-${safeName(file.name)}`;
      const up = await db.storage.from("assets").upload(path, file.bytes, { contentType: file.contentType });
      fail("upload", up.error);
      const ins = await db.from("assets").insert({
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
        storage_path: path,
        created_by: u.user?.id ?? null,
      });
      if (ins.error) {
        await db.storage.from("assets").remove([path]);
        throw new Error(`insert asset: ${ins.error.message}`);
      }
      const rows = chunks.map((c) => ({
        id: randomUUID(),
        workspace_id: a.workspaceId,
        asset_id: a.id,
        ord: c.ord,
        text: c.text,
        section: c.section ?? null,
        page: c.page ?? null,
      }));
      const ic = await db.from("chunks").insert(rows);
      if (ic.error) {
        await db.from("assets").delete().eq("id", a.id);
        await db.storage.from("assets").remove([path]);
        throw new Error(`insert chunks: ${ic.error.message}`);
      }
    },
    async addChunks(ws, assetId, cs) {
      const db = await getClient();
      const rows = cs.map((c) => ({
        id: randomUUID(),
        workspace_id: ws,
        asset_id: assetId,
        ord: c.ord,
        text: c.text,
        section: c.section ?? null,
        page: c.page ?? null,
      }));
      for (let i = 0; i < rows.length; i += 200)
        fail(
          "addChunks",
          (
            await db
              .from("chunks")
              .upsert(rows.slice(i, i + 200), { onConflict: "asset_id,ord", ignoreDuplicates: true })
          ).error,
        );
    },
    async getChunks(ids) {
      if (!ids.length) return [];
      const db = await getClient();
      const out: Chunk[] = [];
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await db
          .from("chunks")
          .select("*")
          .in("asset_id", ids)
          .order("asset_id")
          .order("ord")
          .range(from, from + PAGE - 1);
        fail("getChunks", error);
        out.push(...(data ?? []).map(toChunk));
        if ((data?.length ?? 0) < PAGE) return out;
      }
    },
    async getFile(id) {
      const db = await getClient();
      const { data } = await db.from("assets").select("title,storage_path,file_type").eq("id", id).maybeSingle();
      if (!data) return null;
      if (data.storage_path) {
        const dl = await db.storage.from("assets").download(data.storage_path);
        if (!dl.error && dl.data)
          return {
            bytes: new Uint8Array(await dl.data.arrayBuffer()),
            contentType: CONTENT_TYPES[data.file_type] ?? dl.data.type ?? "application/octet-stream",
            name: String(data.storage_path).split("/").pop()!,
          };
      }
      // Object missing, or another team's library (storage is team-by-path): serve chunk text.
      return textFromChunks(db, id, data.title);
    },
    async createSignedUrl(id, ttl) {
      const db = await getClient();
      const { data } = await db.from("assets").select("storage_path").eq("id", id).maybeSingle();
      if (!data?.storage_path) return null;
      const s = await db.storage.from("assets").createSignedUrl(data.storage_path, ttl);
      if (s.error || !s.data?.signedUrl) return null;
      // createSignedUrl can succeed for a missing object; confirm it exists so we never hand out a dead link.
      const dir = data.storage_path.split("/").slice(0, -1).join("/");
      const name = data.storage_path.split("/").pop()!;
      const ls = await db.storage.from("assets").list(dir, { search: name, limit: 5 });
      return ls.data?.some((o) => o.name === name) ? s.data.signedUrl : null;
    },
    async saveArtifact(m: StoredArtifact, bytes) {
      const db = await getClient();
      // restricted_by = libraries of ALL sources (RLS: caller must hold every one of them).
      const { data: src, error: se } = await db.from("assets").select("library").in("id", m.sourceAssetIds);
      fail("sources", se);
      const libs = [...new Set([...m.restrictedBy, ...(src ?? []).map((r: any) => r.library as Library)])].sort();
      if (!libs.length) throw new Error("export needs at least one source");
      const path = `${m.workspaceId}/${libs[0]}/${m.id}-${safeName(m.name)}`;
      const up = await db.storage.from("exports").upload(path, bytes, { contentType: CONTENT_TYPES[m.format] });
      fail("upload export", up.error);
      const ins = await db.from("generated_artifacts").insert({
        id: m.id,
        workspace_id: m.workspaceId,
        name: m.name,
        format: m.format,
        source_asset_ids: m.sourceAssetIds,
        restricted_by: libs,
        storage_path: path,
        created_by: m.ownerUserId,
      });
      if (ins.error) {
        await db.storage.from("exports").remove([path]);
        throw new Error(`insert artifact: ${ins.error.message}`);
      }
    },
    async getArtifact(ws, id) {
      const db = await getClient();
      const { data } = await db
        .from("generated_artifacts")
        .select("*")
        .eq("workspace_id", ws)
        .eq("id", id)
        .maybeSingle();
      if (!data?.storage_path) return null;
      const dl = await db.storage.from("exports").download(data.storage_path);
      if (dl.error || !dl.data) return null;
      const meta: StoredArtifact = {
        id: data.id,
        workspaceId: data.workspace_id,
        ownerUserId: data.created_by ?? "",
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
