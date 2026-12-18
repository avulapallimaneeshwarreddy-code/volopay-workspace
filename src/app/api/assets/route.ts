import { ListFilter, listAssets, uploadAsset } from "@/features/knowledge";
import { fail, ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";

export async function GET(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  const sp = new URL(req.url).searchParams;
  const parsed = ListFilter.safeParse(Object.fromEntries([...sp].filter(([, v]) => v !== "")));
  if (!parsed.success) return fail("validation", "Invalid filter", parsed.error.issues);
  const res = await listAssets(ctx, parsed.data);
  return res.ok ? ok(res.data) : fail(res.error.code, res.error.message);
}

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("validation", "Expected multipart/form-data");
  }
  const file = form.get("file");
  if (!(file instanceof File)) return fail("validation", "Missing file");
  const flag = (k: string) => form.get(k) === "true" || form.get(k) === "on";
  const meta = {
    title: String(form.get("title") ?? file.name),
    library: form.get("library") ?? undefined,
    product: form.get("product") ? String(form.get("product")) : undefined,
    publishState: form.get("publishState") ? String(form.get("publishState")) : undefined,
    tags: String(form.get("tags") ?? "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    approvedForExternal: flag("approvedForExternal"),
    restricted: flag("restricted"),
    publishedForAll: flag("publishedForAll"),
  };
  const res = await uploadAsset(
    ctx,
    { name: file.name, bytes: new Uint8Array(await file.arrayBuffer()), contentType: file.type },
    meta as never,
  );
  return res.ok ? ok(res.data) : fail(res.error.code, res.error.message, res.error.details);
}
