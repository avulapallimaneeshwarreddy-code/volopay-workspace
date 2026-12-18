import { FIXTURE_USERS } from "@/lib/auth/fixtures";
import type { Member, MemberRepo } from "./types";

/** In-memory members for AUTH_MODE=fixture (local/CI only). Changes reset when the server restarts. */
export function createFixtureRepo(): MemberRepo {
  const byWs = new Map<string, Member[]>();
  const members = (ws: string) => {
    if (!byWs.has(ws))
      byWs.set(
        ws,
        Object.values(FIXTURE_USERS)
          .filter((u) => u.workspaceId === ws)
          .map((u) => ({ userId: u.userId, email: u.email, role: u.role, teams: [...u.teams] })),
      );
    return byWs.get(ws)!;
  };
  const find = (ws: string, id: string) => members(ws).find((m) => m.userId === id);
  return {
    async list(ws) {
      return members(ws).map((m) => ({ ...m, teams: [...m.teams] }));
    },
    async setRole(ws, id, role) {
      const m = find(ws, id);
      if (m) m.role = role;
    },
    async setTeams(ws, id, teams) {
      const m = find(ws, id);
      if (m) m.teams = [...teams];
    },
  };
}
