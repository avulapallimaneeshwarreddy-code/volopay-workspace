import type { AuthContext } from "@/contracts";
/** OWNER: Supabase teammate. Resolve session via @supabase/ssr, join memberships + team roles. */
export async function getSupabaseAuthContext(): Promise<AuthContext | null> {
  return null; // TODO(supabase teammate)
}
