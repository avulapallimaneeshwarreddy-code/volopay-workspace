import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";
import {
  createTemplate,
  deleteTemplate,
  listTemplates,
  TemplateInput,
  updateTemplate,
} from "@/app/mail/_lib/templateStore";

const Id = z.string().uuid();

async function guard<T>(fn: (userId: string) => Promise<T>) {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  try {
    return ok(await fn(ctx.userId));
  } catch (e) {
    return fail("provider_error", (e as Error).message);
  }
}

/** The signed-in user's own LinkedIn reply templates. */
export const GET = () => guard((u) => listTemplates(u));

export async function POST(req: Request) {
  const p = TemplateInput.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail("validation", "Name and template text are required");
  return guard((u) => createTemplate(u, p.data));
}

export async function PUT(req: Request) {
  const j = (await req.json().catch(() => null)) as { id?: string } | null;
  const id = Id.safeParse(j?.id);
  const p = TemplateInput.safeParse(j);
  if (!id.success || !p.success) return fail("validation", "Valid id, name and text required");
  return guard(async (u) => {
    if (!(await updateTemplate(u, id.data, p.data))) throw new Error("Template not found");
    return { id: id.data };
  });
}

export async function DELETE(req: Request) {
  const id = Id.safeParse(new URL(req.url).searchParams.get("id"));
  if (!id.success) return fail("validation", "Valid id required");
  return guard(async (u) => {
    await deleteTemplate(u, id.data);
    return { id: id.data };
  });
}
