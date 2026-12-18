import type { AuthContext } from "@/contracts";
import { createFixtureRepo } from "./fixtureRepo";
import { checkPatch, requireAdmin } from "./rules";
import type { Member, MemberPatch, MemberRepo } from "./types";

let fixtureRepo: MemberRepo | null = null;
async function defaultRepo(): Promise<MemberRepo> {
  if (process.env.AUTH_MODE === "fixture") return (fixtureRepo ??= createFixtureRepo());
  const { createSupabaseRepo } = await import("./supabaseRepo");
  return createSupabaseRepo();
}

export async function listMembers(ctx: AuthContext, repo?: MemberRepo): Promise<Member[]> {
  requireAdmin(ctx);
  return (repo ?? (await defaultRepo())).list(ctx.workspaceId);
}

export async function updateMember(
  ctx: AuthContext,
  userId: string,
  patch: MemberPatch,
  repo?: MemberRepo,
): Promise<Member> {
  requireAdmin(ctx);
  const r = repo ?? (await defaultRepo());
  const clean = checkPatch(ctx, await r.list(ctx.workspaceId), userId, patch);
  if (clean.teams) await r.setTeams(ctx.workspaceId, userId, clean.teams);
  if (clean.role) await r.setRole(ctx.workspaceId, userId, clean.role);
  const updated = (await r.list(ctx.workspaceId)).find((m) => m.userId === userId);
  if (!updated) throw new Error("member vanished after update");
  return updated;
}
