import { fail, ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";
import { getContactStore } from "@/features/contacts";

/** Lists the workspace's imported contacts (never the seeded samples). */
export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  try {
    const contacts = await (await getContactStore()).list(ctx);
    return ok({ contacts });
  } catch {
    return fail("internal", "Could not load contacts");
  }
}
