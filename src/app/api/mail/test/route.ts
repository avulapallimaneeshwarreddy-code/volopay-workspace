import { z } from "zod";
import { ok } from "@/lib/api";
import { withBody } from "@/features/outreach/server/http";
import { sendTestMessage } from "@/features/outreach/server/mail/test-message";

const Body = z.object({ to: z.string().trim().email().max(254) });

/** Sends a one-line test to the address in the body, only with MAIL_PROVIDER=smtp and an allowlisted recipient. */
export async function POST(req: Request) {
  return withBody(req, Body, async (ctx, body) => ok(await sendTestMessage(ctx, body.to)));
}
