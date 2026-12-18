import { fail, ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";
import { indexDriveAssets } from "@/features/knowledge/drive-index";

/** Admins only. Extracts the text of the next batch of Drive-imported files into the library so Ask can answer from it. */
export async function POST() {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  if (ctx.role !== "admin") return fail("forbidden", "Only workspace admins can index Drive files");
  const res = await indexDriveAssets(ctx);
  return res.ok ? ok(res.data) : fail(res.error.code, res.error.message);
}
