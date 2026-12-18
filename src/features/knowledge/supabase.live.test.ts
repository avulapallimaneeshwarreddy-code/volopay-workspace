import fs from "node:fs";
import JSZip from "jszip";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TEAMS, type AuthContext, type Team } from "@/contracts";
import { generatePptx, getArtifactDownload } from "@/features/exports";
import { ask, getSignedDownload, listAssets, readSignedFile, setRepo, uploadAsset } from "./index";
import { createSupabaseRepo } from "./supabase-repo";

/** Live access-matrix against the staging project. Run with SUPABASE_TEST=1 (reads .env.local, never prints keys). */
const live = process.env.SUPABASE_TEST === "1";
const WS = "00000000-0000-0000-0000-0000000000a1";
/** Demo users' passwords were randomised on the live project: pass the current one in DEMO_USER_PASSWORD. */
const PASSWORD = process.env.DEMO_USER_PASSWORD ?? "";
if (live && !PASSWORD) throw new Error("SUPABASE_TEST=1 needs DEMO_USER_PASSWORD (see docs/HANDOFF.md)");

function env(): { url: string; key: string } {
  let url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  let key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if ((!url || !key) && fs.existsSync(".env.local")) {
    for (const l of fs.readFileSync(".env.local", "utf8").split("\n")) {
      const m = /^([A-Z_]+)=(.*)$/.exec(l.trim());
      if (!m) continue;
      const v = m[2].replace(/^["']|["']$/g, "");
      if (m[1] === "NEXT_PUBLIC_SUPABASE_URL") url ??= v;
      if (m[1] === "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY" || m[1] === "NEXT_PUBLIC_SUPABASE_ANON_KEY") key ??= v;
    }
  }
  return { url: url!, key: key! };
}

interface Session {
  ctx: AuthContext;
  db: SupabaseClient;
}
async function signIn(name: string): Promise<Session> {
  const { url, key } = env();
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await db.auth.signInWithPassword({ email: `${name}@volopay.test`, password: PASSWORD });
  if (error || !data.user) throw new Error(`sign-in failed for ${name}: ${error?.message}`);
  const uid = data.user.id;
  const { data: m } = await db
    .from("memberships")
    .select("role,email")
    .eq("user_id", uid)
    .eq("workspace_id", WS)
    .single();
  const { data: roles } = await db.from("team_roles").select("team").eq("user_id", uid).eq("workspace_id", WS);
  const teams = (roles ?? []).map((r) => r.team as Team).filter((t) => (TEAMS as readonly string[]).includes(t));
  return {
    db,
    ctx: { userId: uid, email: data.user.email!, workspaceId: WS, role: m!.role, teams } as AuthContext,
  };
}
const as = (s: Session) => setRepo(createSupabaseRepo(async () => s.db));

describe.skipIf(!live)("supabase access matrix (live project)", () => {
  let product: Session, regular: Session, leader: Session;
  let strategyId = "";
  let cardsId = "";
  const cleanup: { db: SupabaseClient; id: string }[] = [];

  beforeAll(async () => {
    [product, regular, leader] = await Promise.all([signIn("product"), signIn("regular"), signIn("leadership")]);
    as(leader);
    const l = await listAssets(leader.ctx);
    if (!l.ok) throw new Error("list failed");
    strategyId = l.data.find((a) => a.library === "leadership")!.id;
    cardsId = l.data.find((a) => a.title === "Cards product overview")!.id;
  }, 30_000);
  afterAll(async () => {
    setRepo(undefined);
    for (const c of cleanup) {
      await c.db.from("generated_artifacts").delete().eq("id", c.id);
    }
  });

  it("regular cannot see, ask, export or download the leadership asset", async () => {
    as(regular);
    const list = await listAssets(regular.ctx);
    expect(list.ok && list.data.some((a) => a.id === strategyId || a.library === "leadership")).toBe(false);
    expect(JSON.stringify(list)).not.toMatch(/FY27/);
    const a = await ask(regular.ctx, { question: "What is the FY27 revenue target?" });
    expect(a.ok && a.data.evidence).toBe("none");
    expect(JSON.stringify(a)).not.toMatch(/12\.0M|strategy/i);
    for (const r of [
      await generatePptx(regular.ctx, { audience: "x", purpose: "y", assetIds: [strategyId] }),
      await getSignedDownload(regular.ctx, strategyId),
      await readSignedFile(regular.ctx, strategyId, "bogus"),
    ]) {
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error.code).toBe("not_found");
    }
  }, 30_000);

  it("product gets a cited answer; leadership asset stays hidden from product", async () => {
    as(product);
    const a = await ask(product.ctx, { question: "What is the default monthly spend limit per card?" });
    expect(a.ok).toBe(true);
    if (a.ok) {
      expect(a.data.citations.length).toBeGreaterThan(0);
      expect(a.data.citations[0].assetId).toBe(cardsId);
      expect(a.data.answer).toMatch(/5,000/);
    }
    const list = await listAssets(product.ctx);
    expect(list.ok && list.data.some((x) => x.library === "leadership")).toBe(false);
  }, 30_000);

  it("regular reads a live product asset via chunks and gets a generated text download", async () => {
    as(regular);
    const d = await getSignedDownload(regular.ctx, cardsId);
    expect(d.ok).toBe(true);
    if (!d.ok) return;
    const token = new URL(d.data.url, "http://x").searchParams.get("token");
    expect(token).toBeTruthy(); // storage is team-by-path: no storage URL for another team's library
    const f = await readSignedFile(regular.ctx, cardsId, token!);
    expect(f.ok && new TextDecoder().decode(f.data.bytes)).toMatch(/spend limit/);
  }, 30_000);

  it("upload stores bytes in the private bucket and issues a short-TTL storage signed URL", async () => {
    as(product);
    const up = await uploadAsset(
      product.ctx,
      {
        name: "live-test.md",
        bytes: new TextEncoder().encode("# Live test\nZebrafish quarterly widget policy is 42 days."),
        contentType: "text/markdown",
      },
      { title: "Live test upload", library: "product", publishState: "planned" },
    );
    expect(up.ok).toBe(true);
    if (!up.ok) return;
    const d = await getSignedDownload(product.ctx, up.data.id);
    expect(d.ok && d.data.url).toMatch(/\/storage\/v1\/object\/sign\/assets\//);
    if (d.ok) {
      const res = await fetch(d.data.url);
      expect(res.status).toBe(200);
      expect(await res.text()).toMatch(/Zebrafish/);
    }
    const a = await ask(product.ctx, { question: "How many days is the zebrafish widget policy?" });
    expect(a.ok && a.data.citations[0]?.assetId).toBe(up.data.id);
    // regular cannot see the planned asset
    as(regular);
    const l = await listAssets(regular.ctx);
    expect(l.ok && l.data.some((x) => x.id === up.data.id)).toBe(false);
    await product.db.from("assets").delete().eq("id", up.data.id);
  }, 60_000);

  it("leadership exports a real pptx; regular and product cannot fetch it", async () => {
    as(leader);
    const g = await generatePptx(leader.ctx, { audience: "board", purpose: "FY27 live test", assetIds: [strategyId] });
    expect(g.ok).toBe(true);
    if (!g.ok) return;
    cleanup.push({ db: leader.db, id: g.data.id });
    const dl = await getArtifactDownload(leader.ctx, g.data.id);
    expect(dl.ok).toBe(true);
    if (!dl.ok) return;
    const zip = await JSZip.loadAsync(dl.data.bytes);
    expect(Object.keys(zip.files)).toContain("[Content_Types].xml");
    const slide = await zip.file("ppt/slides/slide1.xml")!.async("string");
    expect(slide.length).toBeGreaterThan(200);
    fs.writeFileSync("/tmp/live-leadership.pptx", dl.data.bytes);
    for (const s of [regular, product]) {
      as(s);
      const r = await getArtifactDownload(s.ctx, g.data.id);
      expect(r.ok).toBe(false);
    }
  }, 60_000);
});
