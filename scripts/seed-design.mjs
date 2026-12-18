// Seed the Design library with screen proofs (PNG) of the printed marketing pieces.
// Usage (Supabase, signs in as design@volopay.test under RLS, no service role):
//   NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=~/.ccr/ca-bundle.crt node --env-file=.env.local scripts/seed-design.mjs [proofsDir]
// proofsDir holds the PNGs named in src/features/knowledge/design-collateral.ts (default /tmp/zz-design/stage).
// PNGs over 2 MB are downsampled to 1600 px wide with ImageMagick (`convert`). Idempotent by title.
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { DESIGN_BASE_TAGS, DESIGN_LIBRARY, parseDesignConfig } from "../src/features/knowledge/design-collateral.ts";
import { chunkText } from "../src/features/knowledge/chunk.ts";

const dir = process.argv[2] ?? "/tmp/zz-design/stage";
// Private seed data (never committed): proof list, descriptions, name pattern.
const seedFile = process.env.COLLATERAL_SEED_FILE ?? path.join(dir, "collateral-seed.json");
const { proofs: DESIGN_PROOFS, namePattern: DESIGN_NAME_PATTERN } = parseDesignConfig(
  fs.readFileSync(seedFile, "utf8"),
);
const OWNER = "design@volopay.test";
const MAX_BYTES = 2 * 1024 * 1024;

function loadBytes(file) {
  const p = path.join(dir, file);
  let bytes = fs.readFileSync(p);
  if (bytes.length > MAX_BYTES) {
    const out = path.join(fs.mkdtempSync("/tmp/seed-design-"), file);
    execFileSync("convert", [p, "-resize", "1600x>", "-strip", out]);
    bytes = fs.readFileSync(out);
    console.log(`downsampled ${file}: ${bytes.length} bytes`);
  }
  return bytes;
}

const { createClient } = await import("@supabase/supabase-js");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) throw new Error("Supabase env missing (use --env-file=.env.local)");
const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
// Demo users' passwords were randomised on the live project: pass the current one in DEMO_USER_PASSWORD.
const PASSWORD = process.env.DEMO_USER_PASSWORD;
if (!PASSWORD) throw new Error("Set DEMO_USER_PASSWORD (see docs/HANDOFF.md)");
const { data: s, error: e } = await sb.auth.signInWithPassword({ email: OWNER, password: PASSWORD });
if (e || !s.user) throw new Error(`sign in failed: ${e?.message}`);
const { data: mem, error: me } = await sb.from("memberships").select("workspace_id").eq("user_id", s.user.id);
if (me || !mem?.length) throw new Error(`no workspace membership: ${me?.message}`);
const ws = mem[0].workspace_id;

const { data: existing, error: le } = await sb
  .from("assets")
  .select("id,title")
  .eq("workspace_id", ws)
  .eq("library", DESIGN_LIBRARY);
if (le) throw new Error(`list assets: ${le.message}`);
const have = new Set((existing ?? []).map((a) => a.title));

for (const p of DESIGN_PROOFS) {
  if (have.has(p.title)) {
    console.log(`skip (exists): ${p.title}`);
    continue;
  }
  if (DESIGN_NAME_PATTERN.test(p.description) || DESIGN_NAME_PATTERN.test(p.title))
    throw new Error(`personal data in description: ${p.file}`);
  const bytes = loadBytes(p.file);
  const id = randomUUID();
  const storagePath = `${ws}/${DESIGN_LIBRARY}/${p.file}`;
  const up = await sb.storage.from("assets").upload(storagePath, bytes, { contentType: "image/png", upsert: true });
  if (up.error) throw new Error(`upload ${p.file}: ${up.error.message}`);
  const ins = await sb.from("assets").insert({
    id,
    workspace_id: ws,
    title: p.title,
    library: DESIGN_LIBRARY,
    owner: OWNER,
    file_type: "png",
    product: p.product,
    publish_state: "live",
    revision: 1,
    tags: [...DESIGN_BASE_TAGS, ...p.tags],
    approved_for_external: false,
    restricted: false,
    storage_path: storagePath,
    created_by: s.user.id,
  });
  if (ins.error) throw new Error(`insert asset ${p.title}: ${ins.error.message}`);
  const rows = chunkText(id, [{ section: p.title, text: p.description }]).map((c) => ({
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
    throw new Error(`insert chunks ${p.title}: ${ic.error.message}`);
  }
  console.log(`seeded: ${p.title} (png, ${bytes.length} bytes, ${rows.length} chunk(s))`);
}
