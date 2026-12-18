import { ask } from "@/features/knowledge";
import { fail, ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  const body = await req.json().catch(() => null);
  const res = await ask(ctx, body);
  return res.ok ? ok(res.data) : fail(res.error.code, res.error.message, res.error.details);
}
