import { ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";
import { adminGuard } from "@/features/admin/http";
import { groqComplete, groqKeys } from "@/lib/groq";

/** Admin only. Makes one tiny Groq call and reports the result (never the key). */
export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) return new Response("Sign in required", { status: 401 });
  return adminGuard(async () => {
    const r = await groqComplete({ max_tokens: 200, messages: [{ role: "user", content: "Reply with: ok" }] });
    return ok({ keys: groqKeys().length, working: !!r.text, error: r.error ?? null });
  });
}
