import { RequestFieldsSchema } from "@/contracts";
import { fail, ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";
import { rankContacts } from "@/features/contacts";

export const maxDuration = 60;

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("validation", "Body must be JSON");
  }
  const parsed = RequestFieldsSchema.safeParse(body);
  if (!parsed.success) return fail("validation", "Invalid request fields", parsed.error.flatten());
  try {
    return ok(await rankContacts(parsed.data, undefined, { ctx }));
  } catch {
    return fail("internal", "Ranking failed");
  }
}
