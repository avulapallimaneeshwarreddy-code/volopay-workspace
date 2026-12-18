import { fail, ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";
import { guard } from "@/features/outreach/server/http";
import { getRequest } from "@/features/outreach/server";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  const { id } = await params;
  return guard(async () => {
    const detail = await getRequest(ctx, id);
    return detail ? ok(detail) : fail("not_found", "Request not found");
  });
}
