import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";
import { driveClient, folderIdOf, runImport } from "@/integrations/drive";

const Body = z.object({
  folders: z.array(z.string().max(300)).min(1).max(10),
  dryRun: z.boolean().default(true),
});

/**
 * Previews (dryRun, the default) or runs an import of partnership and product collateral from
 * Drive folders shared with the service account. Admins only. Imported files land as "planned".
 */
export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  if (ctx.role !== "admin") return fail("forbidden", "Only workspace admins can import from Drive");
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return fail("validation", "Body must be JSON");
  }
  const body = Body.safeParse(json);
  if (!body.success) return fail("validation", "Invalid input", body.error.issues);
  const ids = body.data.folders.map(folderIdOf);
  if (ids.some((id) => !id)) return fail("validation", "Each entry must be a Drive folder id or folder link");
  const client = driveClient();
  if (!client) return fail("provider_error", "Google Drive is not configured (GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON)");
  try {
    return ok(await runImport(ctx, client, ids as string[], body.data.dryRun));
  } catch (e) {
    console.error("drive import failed", e);
    return fail("provider_error", `Drive request failed: ${(e as Error).message}`);
  }
}
