import { z } from "zod";

export const TemplateInput = z.object({
  name: z.string().trim().min(1).max(80),
  body: z.string().trim().min(1).max(8000),
});
export interface ReplyTemplate {
  id: string;
  name: string;
  body: string;
}

const mem = new Map<string, ReplyTemplate[]>();
const fixture = () => process.env.AUTH_MODE === "fixture";

async function db() {
  return (await import("@/lib/supabase/server")).createClient();
}
// The generated Database types do not know this table yet, so go through an untyped handle.
type Row = { id: string; name: string; body: string };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const table = async () => (await db()).from("linkedin_reply_templates" as never) as any;

export async function listTemplates(userId: string): Promise<ReplyTemplate[]> {
  if (fixture()) return mem.get(userId) ?? [];
  const { data, error } = await (await table()).select("id,name,body").order("created_at");
  if (error) throw new Error(error.message);
  return (data as Row[]).map(({ id, name, body }) => ({ id, name, body }));
}

export async function createTemplate(userId: string, t: z.infer<typeof TemplateInput>): Promise<ReplyTemplate> {
  if (fixture()) {
    const row = { id: crypto.randomUUID(), ...t };
    mem.set(userId, [...(mem.get(userId) ?? []), row]);
    return row;
  }
  const { data, error } = await (await table()).insert(t).select("id,name,body").single();
  if (error) throw new Error(error.message);
  return data as ReplyTemplate;
}

export async function updateTemplate(userId: string, id: string, t: z.infer<typeof TemplateInput>): Promise<boolean> {
  if (fixture()) {
    const list = mem.get(userId) ?? [];
    if (!list.some((x) => x.id === id)) return false;
    mem.set(
      userId,
      list.map((x) => (x.id === id ? { id, ...t } : x)),
    );
    return true;
  }
  const { data, error } = await (
    await table()
  )
    .update({ ...t, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id");
  if (error) throw new Error(error.message);
  return (data as unknown[]).length > 0;
}

export async function deleteTemplate(userId: string, id: string): Promise<void> {
  if (fixture()) {
    mem.set(
      userId,
      (mem.get(userId) ?? []).filter((x) => x.id !== id),
    );
    return;
  }
  const { error } = await (await table()).delete().eq("id", id);
  if (error) throw new Error(error.message);
}
