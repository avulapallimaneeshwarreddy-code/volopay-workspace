import { fail, ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";
import { adminGuard } from "@/features/admin/http";
import { updateMember } from "@/features/admin/service";
import { MemberPatch, UserIdParam } from "@/features/admin/types";

/** Changes a member's role and/or teams. Admins only; cannot demote yourself or the last admin. */
export async function PATCH(req: Request, { params }: { params: Promise<{ userId: string }> }) {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  const id = UserIdParam.safeParse((await params).userId);
  if (!id.success) return fail("validation", "Invalid user id");
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return fail("validation", "Body must be JSON");
  }
  const body = MemberPatch.safeParse(json);
  if (!body.success) return fail("validation", "Invalid input", body.error.issues);
  return adminGuard(async () => ok(await updateMember(ctx, id.data, body.data)));
}
