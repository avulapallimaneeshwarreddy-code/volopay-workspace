import { ok } from "@/lib/api";
import { withBody } from "@/features/outreach/server/http";
import { DraftInput, draftMail, fillPlaceholders, nameFromEmail } from "@/app/mail/_lib/draft";
import { productContext } from "@/app/mail/_lib/product";

/** AI-drafts an email, grounded in approved Product library content. Never sends. */
export async function POST(req: Request) {
  return withBody(req, DraftInput, async (ctx, body) => {
    const facts = body.grounded ? await productContext(ctx, `${body.context} ${body.notes}`).catch(() => "") : "";
    const sender = body.senderName || nameFromEmail(ctx.email);
    const d = await draftMail({ ...body, senderName: sender }, facts);
    return ok({ ...d, subject: fillPlaceholders(d.subject, sender), body: fillPlaceholders(d.body, sender) });
  });
}
