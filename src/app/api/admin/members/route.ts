import { fail, ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";
import { adminGuard } from "@/features/admin/http";
import { listMembers } from "@/features/admin/service";

/** Lists members of the caller's workspace with role and teams. Admins only. */
export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  return adminGuard(async () => ok(await listMembers(ctx)));
}
