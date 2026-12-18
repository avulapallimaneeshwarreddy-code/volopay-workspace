import { describe, expect, it } from "vitest";
import { FIXTURE_USERS, FIXTURE_WORKSPACE_ID } from "@/lib/auth/fixtures";
import { createFixtureRepo } from "./fixtureRepo";
import { listMembers, updateMember } from "./service";
import { AdminError, MemberPatch } from "./types";

const admin = FIXTURE_USERS.leadership;
const regular = FIXTURE_USERS.regular;
const code = async (p: Promise<unknown>) => {
  try {
    await p;
    return "ok";
  } catch (e) {
    return e instanceof AdminError ? e.code : "other";
  }
};

describe("admin member management", () => {
  it("lists workspace members for admins only", async () => {
    const repo = createFixtureRepo();
    const list = await listMembers(admin, repo);
    expect(list.map((m) => m.email)).toContain("regular@volopay.test");
    expect(await code(listMembers(regular, repo))).toBe("forbidden");
  });

  it("updates teams and role", async () => {
    const repo = createFixtureRepo();
    const m = await updateMember(
      admin,
      regular.userId,
      { teams: ["sales", "partnerships", "sales"], role: "admin" },
      repo,
    );
    expect(m.teams).toEqual(["partnerships", "sales"]);
    expect(m.role).toBe("admin");
  });

  it("blocks non-admins, unknown users, self-demotion and removing the last admin", async () => {
    const repo = createFixtureRepo();
    expect(await code(updateMember(regular, regular.userId, { role: "admin" }, repo))).toBe("forbidden");
    expect(await code(updateMember(admin, "00000000-0000-0000-0000-00000000ffff", { role: "admin" }, repo))).toBe(
      "not_found",
    );
    expect(await code(updateMember(admin, admin.userId, { role: "member" }, repo))).toBe("conflict");
    await updateMember(admin, regular.userId, { role: "admin" }, repo);
    const promoted = { ...regular, role: "admin" as const };
    expect(await code(updateMember(promoted, admin.userId, { role: "member" }, repo))).toBe("ok");
  });

  it("does not leak other workspaces", async () => {
    const repo = createFixtureRepo();
    const other = { ...admin, workspaceId: "00000000-0000-0000-0000-0000000000b2" };
    expect(await listMembers(other, repo)).toEqual([]);
    expect(FIXTURE_WORKSPACE_ID).not.toBe(other.workspaceId);
  });

  it("validates patches", () => {
    expect(MemberPatch.safeParse({}).success).toBe(false);
    expect(MemberPatch.safeParse({ teams: [] }).success).toBe(false);
    expect(MemberPatch.safeParse({ teams: ["finance"] }).success).toBe(false);
    expect(MemberPatch.safeParse({ role: "owner" }).success).toBe(false);
    expect(MemberPatch.safeParse({ role: "member", email: "x" }).success).toBe(false);
  });
});
