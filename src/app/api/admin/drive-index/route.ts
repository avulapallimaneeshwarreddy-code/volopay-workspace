import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";
import { indexDriveAssets } from "@/features/knowledge/drive-index";

/** Admins only. Extracts the text of the next batch of Drive-imported files into the library so Ask can answer from it. */
const Body = z.object({ skip: z.array(z.string().uuid()).max(500).default([]) });

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  if (ctx.role !== "admin") return fail("forbidden", "Only workspace admins can index Drive files");
  const body = Body.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return fail("validation", "Invalid input");
  const res = await indexDriveAssets(ctx, 10, body.data.skip);
  return res.ok ? ok(res.data) : fail(res.error.code, res.error.message);
}
