import { fail, ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";
import { importContacts } from "@/features/contacts";

const MAX_BYTES = 1_000_000;

/**
 * Reviewed CSV import. Body: multipart (`file`, optional `dryRun`) or a text/csv body (`?dryRun=1`).
 * dryRun previews accepted rows and line-numbered rejections without persisting.
 */
export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  let csv = "";
  let dryRun = new URL(req.url).searchParams.get("dryRun") === "1";
  try {
    if ((req.headers.get("content-type") ?? "").includes("multipart/form-data")) {
      const form = await req.formData();
      const file = form.get("file");
      if (!(file instanceof File)) return fail("validation", "Attach a CSV as form field 'file'");
      if (file.size > MAX_BYTES) return fail("validation", "CSV is larger than 1 MB");
      csv = await file.text();
      if (form.get("dryRun") === "1") dryRun = true;
    } else {
      csv = await req.text();
    }
  } catch {
    return fail("validation", "Could not read the request body");
  }
  if (csv.length > MAX_BYTES) return fail("validation", "CSV is larger than 1 MB");
  if (!csv.trim()) return fail("validation", "CSV is empty");
  try {
    return ok(await importContacts(ctx, csv, { dryRun }));
  } catch {
    return fail("internal", "Import failed");
  }
}
