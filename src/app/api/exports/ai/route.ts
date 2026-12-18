import { z } from "zod";
import { autoPickAssets } from "@/features/exports/autoSources";
import { generateAiPptx } from "@/features/exports";
import { fail, ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";

const Body = z.object({
  request: z.string().trim().min(3).max(1000),
  assetIds: z.array(z.string().uuid()).max(20).default([]),
});

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("validation", "Invalid deck request", parsed.error.issues);
  const { request } = parsed.data;
  // No sources ticked: find the matching Library files by title, headings and content.
  const assetIds = parsed.data.assetIds.length ? parsed.data.assetIds : await autoPickAssets(ctx, request);
  if (!assetIds.length)
    return fail(
      "not_found",
      "No Library files match that request. Try a product name or tick files under Choose sources.",
    );
  const res = await generateAiPptx(
    ctx,
    { audience: "As requested", purpose: request, assetIds, format: "pptx" },
    request,
  );
  return res.ok ? ok(res.data) : fail(res.error.code, res.error.message, res.error.details);
}
