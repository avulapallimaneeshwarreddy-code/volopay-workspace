import fs from "node:fs";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AuthContext } from "@/contracts";
import { importContacts } from "./import";
import { createSupabaseStore } from "./store/supabase-store";

/** Live check against the staging project. Run with SUPABASE_TEST=1. Synthetic data only; cleaned up after. */
const live = process.env.SUPABASE_TEST === "1";
/** Demo users' passwords were randomised on the live project: pass the current one in DEMO_USER_PASSWORD. */
const PASSWORD = process.env.DEMO_USER_PASSWORD ?? "";
if (live && !PASSWORD) throw new Error("SUPABASE_TEST=1 needs DEMO_USER_PASSWORD (see docs/HANDOFF.md)");
const WS = "00000000-0000-0000-0000-0000000000a1";

function env() {
  let url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  let key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if ((!url || !key) && fs.existsSync(".env.local")) {
    for (const l of fs.readFileSync(".env.local", "utf8").split("\n")) {
      const m = /^([A-Z_]+)=(.*)$/.exec(l.trim());
      if (!m) continue;
      const v = m[2].replace(/^["']|["']$/g, "");
      if (m[1] === "NEXT_PUBLIC_SUPABASE_URL") url ??= v;
      if (m[1].startsWith("NEXT_PUBLIC_SUPABASE_") && m[1].endsWith("KEY")) key ??= v;
    }
  }
  return { url: url!, key: key! };
}

async function signIn(name: string) {
  const { url, key } = env();
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await db.auth.signInWithPassword({
    email: `${name}@volopay.test`,
    password: PASSWORD,
  });
  if (error || !data.user) throw new Error(`sign-in failed: ${error?.message}`);
  const ctx: AuthContext = {
    userId: data.user.id,
    email: data.user.email!,
    workspaceId: WS,
    role: "member",
    teams: [],
  };
  return { db, ctx };
}

const CSV =
  "name,title,company,linkedin_url,evidence_url,checked_on,market,capabilities\n" +
  "ZZ Synthetic Test Person,Synthetic Test Lead,ZZ Synthetic Test Co,,https://example.com/synthetic,2026-12-18,India,issuing\n" +
  ",ZZ Synthetic Role Only,ZZ Synthetic Test Co,,,,,\n";

describe.skipIf(!live)("contacts import (live Supabase, RLS)", () => {
  let a: Awaited<ReturnType<typeof signIn>>;
  let b: Awaited<ReturnType<typeof signIn>>;
  let ids: string[] = [];
  let db: SupabaseClient;
  beforeAll(async () => {
    a = await signIn("product");
    b = await signIn("regular");
    db = a.db;
  });
  afterAll(async () => {
    if (ids.length) await db.from("contacts").delete().in("id", ids);
    await db.from("contacts").delete().like("organization", "ZZ Synthetic%");
  });
  it("persists under RLS, lists, never verifies, and deletes", async () => {
    const store = createSupabaseStore(async () => a.db);
    const r = await importContacts(a.ctx, CSV, { store });
    expect(r.persisted).toBe(2);
    ids = r.accepted.map((c) => c.id);
    const listed = (await store.list(a.ctx)).filter((c) => ids.includes(c.id));
    expect(listed).toHaveLength(2);
    expect(listed.every((c) => c.verification !== "verified" && c.source === "imported_list")).toBe(true);
    expect(listed.find((c) => c.fullName)?.evidence).toHaveLength(1);
    // same-workspace colleague sees it; delete by another workspace id would not match
    const seen = (await createSupabaseStore(async () => b.db).list(b.ctx)).filter((c) => ids.includes(c.id));
    expect(seen).toHaveLength(2);
    expect(await store.remove({ ...a.ctx, workspaceId: "00000000-0000-0000-0000-0000000000b2" }, ids[0])).toBe(false);
    expect(await store.remove(a.ctx, ids[0])).toBe(true);
    const ev = await db.from("contact_evidence").select("id").eq("contact_id", ids[0]);
    expect(ev.data ?? []).toHaveLength(0);
    expect(await store.remove(a.ctx, ids[1])).toBe(true);
    ids = [];
  });
  it("rejects verified imports are not possible via importer", async () => {
    const store = createSupabaseStore(async () => a.db);
    const r = await importContacts(a.ctx, CSV, { dryRun: true, store });
    expect(r.accepted.every((c) => c.verification !== "verified")).toBe(true);
  });
});
