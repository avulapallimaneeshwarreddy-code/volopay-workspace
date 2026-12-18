import { ContactSchema, SaveRequestInput } from "@/contracts";
import { fail, ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";
import { guard, withBody } from "@/features/outreach/server/http";
import { listRequests, saveRequest } from "@/features/outreach/server";

const Body = SaveRequestInput.extend({ selectedContact: ContactSchema.optional() });

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  return guard(async () => ok(await listRequests(ctx)));
}

export async function POST(req: Request) {
  return withBody(req, Body, async (ctx, body) => ok(await saveRequest(ctx, body)));
}
