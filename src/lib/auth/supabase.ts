import { TEAMS, type AuthContext, type Role, type Team } from "@/contracts";
import { createClient } from "@/lib/supabase/server";

const isTeam = (t: string): t is Team => (TEAMS as readonly string[]).includes(t);

/**
 * Resolve the caller from the Supabase session. Identity comes from `auth.getUser()` (validated
 * against the auth server, never the unverified cookie); membership/teams are read under RLS.
 * Returns null when unauthenticated or the user belongs to no workspace.
 */
export async function getSupabaseAuthContext(): Promise<AuthContext | null> {
  const supabase = await createClient();
  const { data: auth, error } = await supabase.auth.getUser();
  if (error || !auth.user) return null;
  const user = auth.user;
  // Defense in depth: the database already blocks other domains at sign-up.
  const allowed = (process.env.ALLOWED_EMAIL_DOMAINS ?? "volopay.co").split(",").map((d) => d.trim().toLowerCase());
  const domain = (user.email ?? "").toLowerCase().split("@")[1];
  if (!domain || !allowed.includes(domain)) return null;

  const { data: memberships } = await supabase
    .from("memberships")
    .select("workspace_id, role, email")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1);
  const membership = memberships?.[0];
  if (!membership) return null;

  const { data: roles } = await supabase
    .from("team_roles")
    .select("team")
    .eq("user_id", user.id)
    .eq("workspace_id", membership.workspace_id);

  return {
    userId: user.id,
    email: user.email ?? membership.email,
    workspaceId: membership.workspace_id,
    role: membership.role as Role,
    teams: (roles ?? []).map((r) => r.team).filter(isTeam),
  };
}
