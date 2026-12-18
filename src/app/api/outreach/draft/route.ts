import { ContactSchema, DraftInput } from "@/contracts";
import { ok } from "@/lib/api";
import { withBody } from "@/features/outreach/server/http";
import { createDraft } from "@/features/outreach/server";

// `contact` lets the client pass the selected contact until @/features/contacts offers lookup by id.
const Body = DraftInput.extend({ contact: ContactSchema.optional() });

export async function POST(req: Request) {
  return withBody(req, Body, async (ctx, body) => ok(await createDraft(ctx, body)));
}
