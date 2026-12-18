import { ok } from "@/lib/api";
import { withBody } from "@/features/outreach/server/http";
import { StartSequenceInput, startSequence } from "@/features/outreach/server";

/** Schedules follow-up reminders after a sent email. Each step is drafted and approved by a person. */
export async function POST(req: Request) {
  return withBody(req, StartSequenceInput, async (ctx, body) => ok(await startSequence(ctx, body)));
}
