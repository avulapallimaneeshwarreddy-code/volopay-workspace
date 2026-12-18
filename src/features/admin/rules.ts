import type { AuthContext } from "@/contracts";
import { AdminError, type Member, type MemberPatch } from "./types";

export function requireAdmin(ctx: AuthContext): void {
  if (ctx.role !== "admin") throw new AdminError("forbidden", "Only workspace admins can manage members");
}

/**
 * Checks a change against the current members and returns the normalised patch.
 * Admins cannot demote themselves, and the workspace always keeps at least one admin.
 */
export function checkPatch(ctx: AuthContext, members: Member[], userId: string, patch: MemberPatch): MemberPatch {
  requireAdmin(ctx);
  const target = members.find((m) => m.userId === userId);
  if (!target) throw new AdminError("not_found", "Member not found");
  if (patch.role === "member" && target.role === "admin") {
    if (userId === ctx.userId) throw new AdminError("conflict", "You cannot remove your own admin role");
    if (members.filter((m) => m.role === "admin").length <= 1)
      throw new AdminError("conflict", "The workspace needs at least one admin");
  }
  return { ...patch, teams: patch.teams ? [...new Set(patch.teams)].sort() : undefined };
}
