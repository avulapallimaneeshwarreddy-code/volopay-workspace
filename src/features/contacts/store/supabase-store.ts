import type { SupabaseClient } from "@supabase/supabase-js";
import type { Contact, Evidence } from "@/contracts";
import { createClient } from "@/lib/supabase/server";
import type { ContactStore } from "./types";

type Db = Pick<SupabaseClient, "from">;

/** Cookie-session client acting as the signed-in user: RLS applies, no service role. */
export function createSupabaseStore(
  getDb: () => Promise<Db> = createClient as unknown as () => Promise<Db>,
): ContactStore {
  return {
    async list(ctx) {
      const db = await getDb();
      const { data, error } = await db
        .from("contacts")
        .select("*")
        .eq("workspace_id", ctx.workspaceId)
        .eq("source", "imported_list")
        .order("created_at", { ascending: true });
      if (error) throw new Error(`contacts list failed: ${error.message}`);
      const rows = (data ?? []) as Record<string, unknown>[];
      if (rows.length === 0) return [];
      const ev = await db
        .from("contact_evidence")
        .select("*")
        .eq("workspace_id", ctx.workspaceId)
        .in(
          "contact_id",
          rows.map((r) => r.id as string),
        );
      if (ev.error) throw new Error(`evidence list failed: ${ev.error.message}`);
      const byContact = new Map<string, Evidence[]>();
      for (const e of (ev.data ?? []) as Record<string, string>[]) {
        const list = byContact.get(e.contact_id) ?? [];
        list.push({
          url: e.url,
          label: e.label,
          kind: e.kind as Evidence["kind"],
          checkedOn: e.checked_on,
          supports: e.supports as Evidence["supports"],
        });
        byContact.set(e.contact_id, list);
      }
      return rows.map(
        (r): Contact => ({
          id: r.id as string,
          fullName: (r.full_name as string | null) ?? null,
          designation: r.designation as string,
          organization: r.organization as string,
          brand: (r.brand as string | null) ?? undefined,
          orgRoles: (r.org_roles as Contact["orgRoles"]) ?? [],
          market: r.market as string,
          capabilities: (r.capabilities as string[]) ?? [],
          linkedinUrl: (r.linkedin_url as string | null) ?? null,
          evidence: byContact.get(r.id as string) ?? [],
          verification: r.verification as Contact["verification"],
          source: "imported_list",
          synthetic: false,
        }),
      );
    },
    async insertMany(ctx, contacts) {
      if (contacts.length === 0) return;
      const db = await getDb();
      const ins = await db.from("contacts").insert(
        contacts.map((c) => ({
          id: c.id,
          workspace_id: ctx.workspaceId,
          created_by: ctx.userId,
          full_name: c.fullName,
          designation: c.designation,
          organization: c.organization,
          brand: c.brand ?? null,
          org_roles: c.orgRoles,
          market: c.market,
          capabilities: c.capabilities,
          linkedin_url: c.linkedinUrl,
          verification: c.verification,
          source: "imported_list",
          synthetic: false,
        })),
      );
      if (ins.error) throw new Error(`contacts insert failed: ${ins.error.message}`);
      const evidence = contacts.flatMap((c) =>
        c.evidence.map((e) => ({
          workspace_id: ctx.workspaceId,
          contact_id: c.id,
          url: e.url,
          label: e.label,
          kind: e.kind,
          checked_on: e.checkedOn.slice(0, 10),
          supports: e.supports,
        })),
      );
      if (evidence.length === 0) return;
      const ev = await db.from("contact_evidence").insert(evidence);
      if (ev.error) {
        await db
          .from("contacts")
          .delete()
          .in(
            "id",
            contacts.map((c) => c.id),
          );
        throw new Error(`evidence insert failed: ${ev.error.message}`);
      }
    },
    async remove(ctx, id) {
      const db = await getDb();
      const { data, error } = await db
        .from("contacts")
        .delete()
        .eq("id", id)
        .eq("workspace_id", ctx.workspaceId)
        .eq("source", "imported_list")
        .select("id");
      if (error) throw new Error(`contact delete failed: ${error.message}`);
      return (data ?? []).length > 0;
    },
  };
}
