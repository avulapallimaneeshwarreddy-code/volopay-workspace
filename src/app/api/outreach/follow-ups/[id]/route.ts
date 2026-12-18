import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { withBody } from "@/features/outreach/server/http";
import { SetFollowUpInput, setFollowUpDone } from "@/features/outreach/server";

/** Marks one follow-up task done or open again. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = z
    .string()
    .uuid()
    .safeParse((await params).id);
  if (!id.success) return fail("validation", "Invalid follow-up id");
  return withBody(req, SetFollowUpInput, async (ctx, body) => ok(await setFollowUpDone(ctx, id.data, body.done)));
}
