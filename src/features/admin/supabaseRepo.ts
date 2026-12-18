import { TEAMS, type Team } from "@/contracts";
import { createClient } from "@/lib/supabase/server";
import type { MemberRepo } from "./types";

const isTeam = (t: string): t is Team => (TEAMS as readonly string[]).includes(t);

/**
 * Members via the caller's own session, so RLS (memberships/team_roles admin policies) applies
 * on top of the service checks. Every query is filtered by workspace.
 */
export function createSupabaseRepo(): MemberRepo {
  return {
    async list(ws) {
      const sb = await createClient();
      const [{ data: rows, error }, { data: roles, error: rErr }] = await Promise.all([
        sb.from("memberships").select("user_id, email, role").eq("workspace_id", ws).order("email"),
        sb.from("team_roles").select("user_id, team").eq("workspace_id", ws),
      ]);
      if (error || rErr) throw new Error(`member list failed: ${(error ?? rErr)?.message}`);
      return (rows ?? []).map((r) => ({
        userId: r.user_id,
        email: r.email,
        role: r.role,
        teams: (roles ?? [])
          .filter((t) => t.user_id === r.user_id)
          .map((t) => t.team)
          .filter(isTeam)
          .sort(),
      }));
    },
    async setRole(ws, id, role) {
      const sb = await createClient();
      const { error } = await sb.from("memberships").update({ role }).eq("workspace_id", ws).eq("user_id", id);
      if (error) throw new Error(`role update failed: ${error.message}`);
    },
    async setTeams(ws, id, teams) {
      const sb = await createClient();
      const { error: insErr } = await sb.from("team_roles").upsert(
        teams.map((team) => ({ workspace_id: ws, user_id: id, team })),
        { onConflict: "workspace_id,user_id,team", ignoreDuplicates: true },
      );
      if (insErr) throw new Error(`team add failed: ${insErr.message}`);
      const { error: delErr } = await sb
        .from("team_roles")
        .delete()
        .eq("workspace_id", ws)
        .eq("user_id", id)
        .not("team", "in", `(${teams.join(",")})`);
      if (delErr) throw new Error(`team remove failed: ${delErr.message}`);
    },
  };
}
