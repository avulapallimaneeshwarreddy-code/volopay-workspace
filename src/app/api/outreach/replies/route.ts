import { ok } from "@/lib/api";
import { withBody } from "@/features/outreach/server/http";
import { LogReplyInput, logReply } from "@/features/outreach/server";

/** Logs a reply on a request; closes open follow-ups unless it is an out-of-office. Sends nothing. */
export async function POST(req: Request) {
  return withBody(req, LogReplyInput, async (ctx, body) => ok(await logReply(ctx, body)));
}
