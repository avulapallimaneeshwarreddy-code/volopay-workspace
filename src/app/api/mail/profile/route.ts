import { fail, ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";
import { extractProfile } from "@/app/mail/_lib/profile";

const MAX_IMG = 4 * 1024 * 1024;

/** Reads name, company and role from LinkedIn screenshots (multipart "images") and/or pasted "text". */
export async function POST(req: Request) {
  if (!(await getAuthContext())) return fail("unauthenticated", "Sign in required");
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("validation", "Body must be multipart form data");
  }
  const text = String(form.get("text") ?? "").slice(0, 6000);
  const files = form.getAll("images").filter((f): f is File => f instanceof File && f.type.startsWith("image/"));
  if (files.length > 4 || files.some((f) => f.size > MAX_IMG)) return fail("validation", "Up to 4 images, 4 MB each");
  if (!files.length && !text.trim()) return fail("validation", "Add a screenshot or paste profile text");
  const images = await Promise.all(
    files.map(async (f) => `data:${f.type};base64,${Buffer.from(await f.arrayBuffer()).toString("base64")}`),
  );
  const profile = await extractProfile(images, text);
  if (!profile) return fail("provider_error", "Could not read the profile. Fill the fields by hand.");
  return ok(profile);
}
