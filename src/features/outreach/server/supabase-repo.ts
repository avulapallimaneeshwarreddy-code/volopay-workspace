import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import type { ClaimPatch, NewAudit, OutreachRepo } from "./repo";
import { ServiceError, type AuditEvent, type FollowUpTask, type StoredMessage, type StoredRequest } from "./types";

/**
 * Supabase implementation. Tables: requests, outbound_messages (drafts are rows with state='draft';
 * UNIQUE (workspace_id, idempotency_key)), follow_up_tasks, audit_events. Columns are the snake_case
 * of the Stored* fields (jsonb for fields, stage_history, selected_contact, facts,
 * recommended_attachment, attachment_asset_ids, meta). Server-side service role only; every query
 * filters by workspace_id.
 * TODO(lead/supabase): switch getClient() to `@/lib/supabase/admin` once that module exists.
 */
const snake = (s: string) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const camel = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
function toRow(o: object): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(o)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [snake(k), v]),
  );
}
function fromRow<T>(r: Record<string, unknown> | null): T | null {
  if (!r) return null;
  return Object.fromEntries(
    Object.entries(r)
      .filter(([, v]) => v !== null)
      .map(([k, v]) => [camel(k), v]),
  ) as T;
}
function check<T>(res: { data: T; error: { message: string; code?: string } | null }): T {
  if (res.error) {
    if (res.error.code === "23505")
      throw new ServiceError("conflict", "idempotencyKey already used for another message");
    throw new ServiceError("internal", `database error: ${res.error.message}`);
  }
  return res.data;
}

export class SupabaseRepo implements OutreachRepo {
  private client?: SupabaseClient;
  private get db(): SupabaseClient {
    if (!this.client) {
      const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL!;
      this.client = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
    }
    return this.client;
  }

  async putRequest(r: StoredRequest) {
    check(await this.db.from("requests").upsert(toRow(r)));
  }
  async getRequest(ws: string, id: string) {
    const d = check(await this.db.from("requests").select("*").eq("workspace_id", ws).eq("id", id).maybeSingle());
    return fromRow<StoredRequest>(d);
  }
  async listRequests(ws: string) {
    const d = check(
      await this.db.from("requests").select("*").eq("workspace_id", ws).order("updated_at", { ascending: false }),
    );
    return (d ?? []).map((r) => fromRow<StoredRequest>(r)!);
  }

  async putMessage(m: StoredMessage) {
    check(await this.db.from("outbound_messages").upsert(toRow(m)));
  }
  async getMessage(ws: string, id: string) {
    const d = check(
      await this.db.from("outbound_messages").select("*").eq("workspace_id", ws).eq("id", id).maybeSingle(),
    );
    return fromRow<StoredMessage>(d);
  }
  async getMessageByKey(ws: string, key: string) {
    const d = check(
      await this.db
        .from("outbound_messages")
        .select("*")
        .eq("workspace_id", ws)
        .eq("idempotency_key", key)
        .maybeSingle(),
    );
    return fromRow<StoredMessage>(d);
  }
  async listMessages(ws: string, requestId: string) {
    const d = check(
      await this.db
        .from("outbound_messages")
        .select("*")
        .eq("workspace_id", ws)
        .eq("request_id", requestId)
        .order("created_at"),
    );
    return (d ?? []).map((r) => fromRow<StoredMessage>(r)!);
  }
  async claimForSend(ws: string, id: string, p: ClaimPatch) {
    const cur = await this.getMessage(ws, id);
    if (!cur || (cur.state !== "draft" && cur.state !== "failed")) return null;
    // Conditional update on the state we read: only one concurrent caller can win.
    const d = check(
      await this.db
        .from("outbound_messages")
        .update({
          ...toRow(p),
          state: "sending",
          attempts: cur.attempts + 1,
          error: null,
          updated_at: new Date().toISOString(),
        })
        .eq("workspace_id", ws)
        .eq("id", id)
        .eq("state", cur.state)
        .eq("attempts", cur.attempts)
        .select(),
    );
    return d && d.length ? fromRow<StoredMessage>(d[0]) : null;
  }
  async updateMessage(ws: string, id: string, patch: Partial<StoredMessage>) {
    const d = check(
      await this.db
        .from("outbound_messages")
        .update({ ...toRow(patch), updated_at: new Date().toISOString() })
        .eq("workspace_id", ws)
        .eq("id", id)
        .select(),
    );
    return d && d.length ? fromRow<StoredMessage>(d[0]) : null;
  }

  async addFollowUp(t: FollowUpTask) {
    check(await this.db.from("follow_up_tasks").insert(toRow(t)));
  }
  async listFollowUps(ws: string, requestId: string) {
    const d = check(
      await this.db.from("follow_up_tasks").select("*").eq("workspace_id", ws).eq("request_id", requestId),
    );
    return (d ?? []).map((r) => fromRow<FollowUpTask>(r)!);
  }
  async addAudit(e: NewAudit) {
    check(await this.db.from("audit_events").insert(toRow({ ...e, id: randomUUID() })));
  }
  async listAudit(ws: string) {
    const d = check(await this.db.from("audit_events").select("*").eq("workspace_id", ws).order("created_at"));
    return (d ?? []).map((r) => fromRow<AuditEvent>(r)!);
  }
}
