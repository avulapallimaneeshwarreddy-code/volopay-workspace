import { z } from "zod";
import { ok } from "@/lib/api";
import { withBody } from "@/features/outreach/server/http";
import { Profile, writeNote } from "@/app/mail/_lib/profile";

const Body = z.object({
  template: z.string().trim().min(10).max(3000),
  profile: Profile,
  senderName: z.string().trim().max(100).default(""),
  senderRole: z.string().trim().max(100).default(""),
});

/** Generates a LinkedIn connection note from the saved template and one profile. */
export async function POST(req: Request) {
  return withBody(req, Body, async (_ctx, body) => ok(await writeNote(body)));
}
