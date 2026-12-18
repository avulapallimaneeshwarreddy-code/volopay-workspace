import { z } from "zod";
import { ROLES, TEAMS, type Role, type Team } from "@/contracts";

/** A workspace member as shown to admins. Local to admin until the lead adds it to contracts. */
export interface Member {
  userId: string;
  email: string;
  role: Role;
  teams: Team[];
}

export const MemberPatch = z
  .object({
    role: z.enum(ROLES).optional(),
    teams: z.array(z.enum(TEAMS)).min(1, "Keep at least one team").max(TEAMS.length).optional(),
  })
  .strict()
  .refine((p) => p.role !== undefined || p.teams !== undefined, "Change a role or teams");
export type MemberPatch = z.infer<typeof MemberPatch>;

/** Any UUID shape (seeded fixture ids are not RFC 4122 versioned, so z.uuid() would reject them). */
export const UserIdParam = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);

export class AdminError extends Error {
  constructor(
    public code: "forbidden" | "not_found" | "conflict" | "validation",
    message: string,
  ) {
    super(message);
  }
}

/** Storage for members of one workspace. Implementations must scope every call by workspaceId. */
export interface MemberRepo {
  list(workspaceId: string): Promise<Member[]>;
  setRole(workspaceId: string, userId: string, role: Role): Promise<void>;
  setTeams(workspaceId: string, userId: string, teams: Team[]): Promise<void>;
}
