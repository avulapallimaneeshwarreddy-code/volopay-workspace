import { SendInput } from "@/contracts";
import { fail, ok } from "@/lib/api";
import { withBody } from "@/features/outreach/server/http";
import { sendEmail } from "@/features/outreach/server";

export async function POST(req: Request) {
  return withBody(req, SendInput, async (ctx, body) => {
    const r = await sendEmail(ctx, body);
    // Unknown outcome: 202, recoverable, and the client must not auto-retry.
    return r.state === "send_uncertain"
      ? fail("send_uncertain", "Delivery outcome unknown; check before resending", r)
      : ok(r);
  });
}
