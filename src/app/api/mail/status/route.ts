import { ok, fail } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";
import { getMailStatus } from "@/features/outreach/server/mail/status";

/** Mail readiness for the signed-in user: no secrets, sender shown as masked domain only. */
export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  return ok(getMailStatus());
}
