import fs from "node:fs";
import path from "node:path";
import { buildSeed } from "./seed";
import type { Chunk, KnowledgeRepo, StoredArtifact, StoredAsset, StoredFile } from "./types";

interface Persisted {
  assets: StoredAsset[];
  chunks: Chunk[];
  files: Record<string, { b64: string; contentType: string; name: string }>;
  artifacts: Record<string, { meta: StoredArtifact; b64: string }>;
}

/** In-memory repo, seeded; user data is persisted to `<dir>/knowledge.json` when dir is given (.data/ by default). */
export function createFixtureRepo(dir: string | null): KnowledgeRepo {
  const seed = buildSeed();
  const assets = new Map(seed.assets.map((a) => [a.id, a]));
  const chunks = new Map<string, Chunk[]>();
  for (const c of seed.chunks) chunks.set(c.assetId, [...(chunks.get(c.assetId) ?? []), c]);
  const files = new Map(seed.files);
  const artifacts = new Map<string, { meta: StoredArtifact; bytes: Uint8Array }>();
  const seedIds = new Set(assets.keys());
  const file = dir ? path.join(dir, "knowledge.json") : null;

  if (file && fs.existsSync(file)) {
    try {
      const p = JSON.parse(fs.readFileSync(file, "utf8")) as Persisted;
      for (const a of p.assets) assets.set(a.id, a);
      for (const c of p.chunks) chunks.set(c.assetId, [...(chunks.get(c.assetId) ?? []), c]);
      for (const [id, f] of Object.entries(p.files))
        files.set(id, { bytes: Buffer.from(f.b64, "base64"), contentType: f.contentType, name: f.name });
      for (const [id, a] of Object.entries(p.artifacts))
        artifacts.set(id, { meta: a.meta, bytes: Buffer.from(a.b64, "base64") });
    } catch {
      /* corrupt cache: start from seed */
    }
  }

  const persist = () => {
    if (!file || !dir) return;
    const p: Persisted = { assets: [], chunks: [], files: {}, artifacts: {} };
    for (const a of assets.values()) {
      if (seedIds.has(a.id)) continue;
      p.assets.push(a);
      p.chunks.push(...(chunks.get(a.id) ?? []));
      const f = files.get(a.id);
      if (f) p.files[a.id] = { b64: Buffer.from(f.bytes).toString("base64"), contentType: f.contentType, name: f.name };
    }
    for (const [id, a] of artifacts) p.artifacts[id] = { meta: a.meta, b64: Buffer.from(a.bytes).toString("base64") };
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(p));
  };

  return {
    async listAssets(ws) {
      return [...assets.values()].filter((a) => a.workspaceId === ws);
    },
    async getAsset(ws, id) {
      const a = assets.get(id);
      return a && a.workspaceId === ws ? a : null;
    },
    async insertAsset(asset, cs, f: StoredFile) {
      assets.set(asset.id, asset);
      chunks.set(asset.id, cs);
      files.set(asset.id, f);
      persist();
    },
    async addChunks(_ws, assetId, cs) {
      chunks.set(assetId, [...(chunks.get(assetId) ?? []), ...cs]);
      persist();
    },
    async getChunks(ids) {
      return ids.flatMap((id) => chunks.get(id) ?? []);
    },
    async getFile(id) {
      return files.get(id) ?? null;
    },
    async createSignedUrl() {
      return null;
    },
    async saveArtifact(meta, bytes) {
      artifacts.set(meta.id, { meta, bytes });
      persist();
    },
    async getArtifact(ws, id) {
      const a = artifacts.get(id);
      return a && a.meta.workspaceId === ws ? a : null;
    },
  };
}
