import { DeckInput } from "@/contracts";
import { buildOutline, generateDocx, generatePptx } from "@/features/exports";
import { fail, ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  const parsed = DeckInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("validation", "Invalid export request", parsed.error.issues);
  const input = parsed.data;
  const res = input.outlineOnly
    ? await buildOutline(ctx, input)
    : input.format === "docx"
      ? await generateDocx(ctx, input)
      : await generatePptx(ctx, input);
  return res.ok ? ok(res.data) : fail(res.error.code, res.error.message, res.error.details);
}
