// Seed the Product library with marketing collateral (PMM guides + print PDFs).
// Usage (Supabase, signs in as product@volopay.test under RLS):
//   NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=~/.ccr/ca-bundle.crt node --env-file=.env.local scripts/seed-collateral.mjs [contentDir]
// Usage (file-backed fixture repo, .data/knowledge/knowledge.json):
//   AUTH_MODE=fixture node scripts/seed-collateral.mjs [contentDir]
// contentDir holds pmm/*.md, pdf/*.pdf and the private collateral-seed.json (default /home/user/work/content;
// override the JSON path with COLLATERAL_SEED_FILE). Idempotent by title.
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { parseCollateralConfig, scrubPersonalNames, titleFromFilename } from "../src/features/knowledge/collateral.ts";
import { chunkText, textToPieces } from "../src/features/knowledge/chunk.ts";

const contentDir = process.argv[2] ?? "/home/user/work/content";
// Private seed data (never committed): descriptions, scrub rules, name pattern.
const seedFile = process.env.COLLATERAL_SEED_FILE ?? path.join(contentDir, "collateral-seed.json");
const CFG = parseCollateralConfig(fs.readFileSync(seedFile, "utf8"));
const COLLATERAL_PRODUCT = CFG.product;
const COLLATERAL_TAGS = CFG.tags;
const EXTERNAL_MD = new Set(CFG.externalMd);
const PDF_COLLATERAL = CFG.pdfs;
const PERSONAL_NAME_PATTERN = new RegExp(CFG.personalNamePattern);
const FIXTURE_WS = "00000000-0000-0000-0000-0000000000a1";
const MAX_BYTES = Number(process.env.COLLATERAL_MAX_BYTES ?? 50 * 1024 * 1024);

/** Build the list of items to seed (ids are assigned later). */
function loadItems() {
  const items = [];
  const pmmDir = path.join(contentDir, "pmm");
  for (const f of fs
    .readdirSync(pmmDir)
    .filter((n) => n.endsWith(".md"))
    .sort()) {
    const text = scrubPersonalNames(fs.readFileSync(path.join(pmmDir, f), "utf8"), CFG.scrubRules);
    if (PERSONAL_NAME_PATTERN.test(text)) throw new Error(`personal name left in ${f}`);
    items.push({
      file: f,
      title: `PMM guide: ${titleFromFilename(f).toLowerCase()}`,
      fileType: "md",
      contentType: "text/markdown",
      bytes: Buffer.from(text, "utf8"),
      approved: EXTERNAL_MD.has(f),
      pieces: textToPieces(text),
      tags: COLLATERAL_TAGS,
    });
  }
  for (const p of PDF_COLLATERAL) {
    const bytes = fs.readFileSync(path.join(contentDir, "pdf", p.file));
    const pieces = p.description.map((d) => ({ section: d.section, text: d.text }));
    if (pieces.some((x) => PERSONAL_NAME_PATTERN.test(x.text))) throw new Error(`personal name in ${p.file}`);
    items.push({
      file: p.file,
      title: p.title,
      fileType: "pdf",
      contentType: "application/pdf",
      bytes,
      approved: true,
      pieces,
      tags: p.tags,
    });
  }
  return items;
}

const stableId = (ws, title) => {
  const h = createHash("sha1").update(`${ws}:collateral:${title}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

function seedFixture(items) {
  const dir = process.env.KNOWLEDGE_DATA_DIR ?? ".data/knowledge";
  const file = path.join(dir, "knowledge.json");
  const p = fs.existsSync(file)
    ? JSON.parse(fs.readFileSync(file, "utf8"))
    : { assets: [], chunks: [], files: {}, artifacts: {} };
  for (const it of items) {
    const id = stableId(FIXTURE_WS, it.title);
    p.assets = p.assets.filter((a) => a.id !== id);
    p.chunks = p.chunks.filter((c) => c.assetId !== id);
    p.assets.push({
      id,
      title: it.title,
      library: "product",
      owner: "product@volopay.test",
      fileType: it.fileType,
      product: COLLATERAL_PRODUCT,
      publishState: "live",
      revision: 1,
      tags: it.tags,
      approvedForExternal: it.approved,
      restricted: false,
      workspaceId: FIXTURE_WS,
      publishedForAll: true,
      createdAt: "2026-12-18T00:00:00.000Z",
      sizeBytes: it.bytes.length,
      contentType: it.contentType,
    });
    p.chunks.push(...chunkText(id, it.pieces));
    p.files[id] = { b64: it.bytes.toString("base64"), contentType: it.contentType, name: it.file };
    console.log(`fixture: ${it.title} (${it.fileType}, external=${it.approved})`);
  }
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(p));
  console.log(`wrote ${file}`);
}

async function seedSupabase(items) {
  const { createClient } = await import("@supabase/supabase-js");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase env missing (use --env-file=.env.local)");
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: s, error: e } = await sb.auth.signInWithPassword({
    email: "product@volopay.test",
    password: process.env.DEMO_USER_PASSWORD ?? fail("Set DEMO_USER_PASSWORD (see docs/HANDOFF.md)"),
  });
  if (e || !s.user) throw new Error(`sign in failed: ${e?.message}`);
  const { data: mem, error: me } = await sb.from("memberships").select("workspace_id").eq("user_id", s.user.id);
  if (me || !mem?.length) throw new Error(`no workspace membership: ${me?.message}`);
  const ws = mem[0].workspace_id;

  const { data: existing, error: le } = await sb
    .from("assets")
    .select("id,title")
    .eq("workspace_id", ws)
    .eq("library", "product");
  if (le) throw new Error(`list assets: ${le.message}`);
  const have = new Map((existing ?? []).map((a) => [a.title, a.id]));

  for (const it of items) {
    if (have.has(it.title)) {
      console.log(`skip (exists): ${it.title}`);
      continue;
    }
    if (it.bytes.length > MAX_BYTES) {
      console.log(`SKIP (over ${MAX_BYTES} bytes): ${it.title} ${it.bytes.length}`);
      continue;
    }
    const id = randomUUID();
    const storagePath = `${ws}/product/${it.file}`;
    const up = await sb.storage
      .from("assets")
      .upload(storagePath, it.bytes, { contentType: it.contentType, upsert: true });
    if (up.error) throw new Error(`upload ${it.file}: ${up.error.message}`);
    const ins = await sb.from("assets").insert({
      id,
      workspace_id: ws,
      title: it.title,
      library: "product",
      owner: "product@volopay.test",
      file_type: it.fileType,
      product: COLLATERAL_PRODUCT,
      publish_state: "live",
      revision: 1,
      tags: it.tags,
      approved_for_external: it.approved,
      restricted: false,
      storage_path: storagePath,
      created_by: s.user.id,
    });
    if (ins.error) throw new Error(`insert asset ${it.title}: ${ins.error.message}`);
    const rows = chunkText(id, it.pieces).map((c) => ({
      id: randomUUID(),
      workspace_id: ws,
      asset_id: id,
      ord: c.ord,
      text: c.text,
      section: c.section ?? null,
      page: c.page ?? null,
    }));
    const ic = await sb.from("chunks").insert(rows);
    if (ic.error) {
      await sb.from("assets").delete().eq("id", id);
      throw new Error(`insert chunks ${it.title}: ${ic.error.message}`);
    }
    console.log(
      `seeded: ${it.title} (${it.fileType}, ${it.bytes.length} bytes, ${rows.length} chunks, external=${it.approved})`,
    );
  }
}

const items = loadItems();
if (process.env.AUTH_MODE === "fixture") seedFixture(items);
else await seedSupabase(items);

function fail(msg) {
  throw new Error(msg);
}
