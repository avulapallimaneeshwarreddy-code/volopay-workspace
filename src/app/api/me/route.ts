import { fail, ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";

/** The caller's resolved AuthContext (identity, workspace, role, teams). */
export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  return ok(ctx);
}
