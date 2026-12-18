import type { AuthContext } from "@/contracts";

/** Synthetic users used in fixture mode and seeded into Supabase (see supabase/seed.sql). */
export const FIXTURE_WORKSPACE_ID = "00000000-0000-0000-0000-0000000000a1";
export const FIXTURE_USERS: Record<string, AuthContext> = {
  product: {
    userId: "00000000-0000-0000-0000-000000000001",
    email: "product@volopay.test",
    workspaceId: FIXTURE_WORKSPACE_ID,
    role: "member",
    teams: ["product", "partnerships"],
  },
  regular: {
    userId: "00000000-0000-0000-0000-000000000002",
    email: "regular@volopay.test",
    workspaceId: FIXTURE_WORKSPACE_ID,
    role: "member",
    teams: ["sales"],
  },
  leadership: {
    userId: "00000000-0000-0000-0000-000000000003",
    email: "leadership@volopay.test",
    workspaceId: FIXTURE_WORKSPACE_ID,
    role: "admin",
    teams: ["leadership", "product"],
  },
  design: {
    userId: "00000000-0000-0000-0000-000000000004",
    email: "design@volopay.test",
    workspaceId: FIXTURE_WORKSPACE_ID,
    role: "member",
    teams: ["design"],
  },
};
