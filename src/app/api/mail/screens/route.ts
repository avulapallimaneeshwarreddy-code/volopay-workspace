export const maxDuration = 60;

import { fail, ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";
import { nameFromEmail } from "@/app/mail/_lib/draft";
import { writeFromScreens } from "@/app/mail/_lib/screens";

const MAX_IMG = 4 * 1024 * 1024;

/** Screenshots (multipart "images") of a LinkedIn profile/conversation -> initial message + follow-up. */
export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("validation", "Body must be multipart form data");
  }
  const files = form.getAll("images").filter((f): f is File => f instanceof File && f.type.startsWith("image/"));
  if (!files.length) return fail("validation", "Add at least one screenshot");
  if (files.length > 4 || files.some((f) => f.size > MAX_IMG)) return fail("validation", "Up to 4 images, 4 MB each");
  const template = String(form.get("template") ?? "").slice(0, 8000);
  const hint = String(form.get("hint") ?? "").slice(0, 1000);
  const sender =
    String(form.get("senderName") ?? "")
      .trim()
      .slice(0, 100) || nameFromEmail(ctx.email);
  const images = await Promise.all(
    files.map(async (f) => `data:${f.type};base64,${Buffer.from(await f.arrayBuffer()).toString("base64")}`),
  );
  const r = await writeFromScreens(images, sender, template, hint);
  if (!r) return fail("provider_error", "Could not read the screenshots. Try clearer images or retry shortly.");
  return ok(r);
}
