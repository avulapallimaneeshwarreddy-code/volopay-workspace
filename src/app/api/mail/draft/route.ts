import { ok } from "@/lib/api";
import { withBody } from "@/features/outreach/server/http";
import { DraftInput, draftMail } from "@/app/mail/_lib/draft";

/** AI-drafts an email from recipient, context, notes and attachment names. Never sends. */
export async function POST(req: Request) {
  return withBody(req, DraftInput, async (_ctx, body) => ok(await draftMail(body)));
}
