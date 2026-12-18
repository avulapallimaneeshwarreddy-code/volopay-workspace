import { fail, ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";
import { getContactStore } from "@/features/contacts";

/** Removes one imported contact and its evidence (data removal). */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  const { id } = await params;
  if (!id || id.length > 100) return fail("validation", "Invalid id");
  try {
    const removed = await (await getContactStore()).remove(ctx, id);
    return removed ? ok({ id }) : fail("not_found", "Contact not found");
  } catch {
    return fail("internal", "Could not delete contact");
  }
}
