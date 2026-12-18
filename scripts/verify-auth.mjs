// Sign in with each demo user via supabase-js and check memberships/teams read through RLS.
// Usage: node --env-file=.env.local scripts/verify-auth.mjs   (needs NEXT_PUBLIC_SUPABASE_URL + publishable key)
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !key) throw new Error("Supabase env missing");
// Demo users' passwords were randomised on the live project: pass the current one in DEMO_USER_PASSWORD.
const PASSWORD = process.env.DEMO_USER_PASSWORD;
if (!PASSWORD) throw new Error("Set DEMO_USER_PASSWORD (see docs/HANDOFF.md)");
const WS = "00000000-0000-0000-0000-0000000000a1";
// Mirrors src/lib/auth/fixtures.ts
const EXPECTED = {
  "product@volopay.test": {
    id: "00000000-0000-0000-0000-000000000001",
    role: "member",
    teams: ["partnerships", "product"],
  },
  "regular@volopay.test": { id: "00000000-0000-0000-0000-000000000002", role: "member", teams: ["sales"] },
  "leadership@volopay.test": {
    id: "00000000-0000-0000-0000-000000000003",
    role: "admin",
    teams: ["leadership", "product"],
  },
};

let failed = 0;
const check = (label, cond, extra = "") => {
  console.log(`${cond ? "PASS" : "FAIL"} ${label}${extra ? ` ${extra}` : ""}`);
  if (!cond) failed++;
};

for (const [email, exp] of Object.entries(EXPECTED)) {
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: s, error: e } = await sb.auth.signInWithPassword({ email, password: PASSWORD });
  if (e || !s.user) {
    check(`${email} sign in`, false, e?.message);
    continue;
  }
  check(`${email} sign in, id matches fixture`, s.user.id === exp.id);
  const { data: u } = await sb.auth.getUser();
  check(`${email} getUser`, u.user?.id === exp.id);

  const { data: ms, error: me } = await sb
    .from("memberships")
    .select("user_id, workspace_id, role, email")
    .eq("user_id", s.user.id);
  check(
    `${email} membership`,
    !me && ms?.length === 1 && ms[0].workspace_id === WS && ms[0].role === exp.role,
    me?.message,
  );
  const { data: tr, error: te } = await sb
    .from("team_roles")
    .select("team")
    .eq("user_id", s.user.id)
    .eq("workspace_id", WS);
  const teams = (tr ?? []).map((r) => r.team).sort();
  check(
    `${email} teams ${JSON.stringify(teams)}`,
    !te && JSON.stringify(teams) === JSON.stringify(exp.teams),
    te?.message,
  );

  // What other users' team_roles are visible under RLS?
  const { data: all } = await sb.from("team_roles").select("user_id, team");
  const others = (all ?? []).filter((r) => r.user_id !== s.user.id);
  const leadershipOthers = others.filter((r) => r.team === "leadership");
  console.log(
    `INFO ${email} sees ${all?.length ?? 0} team_roles rows (${others.length} of others, ${leadershipOthers.length} leadership of others)`,
  );
  if (email === "regular@volopay.test")
    check("regular sees no leadership team rows of others", leadershipOthers.length === 0);
  await sb.auth.signOut();
}
process.exit(failed ? 1 : 0);
