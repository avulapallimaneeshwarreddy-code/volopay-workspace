import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";
import { guard } from "@/features/outreach/server/http";
import { MAX_ATTACH_BYTES, sendMail } from "@/app/mail/_lib/send";

const Fields = z.object({
  to: z.string().trim().email().max(254),
  subject: z.string().trim().min(1).max(300),
  body: z.string().trim().min(1).max(20000),
});

/** Sends the previewed message (multipart: to, subject, body, files). Only on explicit user action. */
export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("validation", "Body must be multipart form data");
  }
  const parsed = Fields.safeParse({ to: form.get("to"), subject: form.get("subject"), body: form.get("body") });
  if (!parsed.success) return fail("validation", "Invalid input", parsed.error.issues);
  const blobs = form.getAll("files").filter((f): f is File => f instanceof File);
  if (blobs.length > 10 || blobs.some((f) => f.size > MAX_ATTACH_BYTES))
    return fail("validation", "Up to 10 files, 10 MB total");
  const files = await Promise.all(
    blobs.map(async (f) => ({
      filename: f.name.replace(/[\r\n\\/]/g, "_").slice(0, 200),
      content: new Uint8Array(await f.arrayBuffer()),
      contentType: f.type || "application/octet-stream",
    })),
  );
  return guard(async () => ok(await sendMail(ctx, { ...parsed.data, files })));
}
