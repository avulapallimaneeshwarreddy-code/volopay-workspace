import type { SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import type { ClaimPatch, NewAudit, OutreachRepo } from "./repo";
import {
  ServiceError,
  type AuditEvent,
  type FollowUpTask,
  type StoredMessage,
  type StoredReply,
  type StoredRequest,
} from "./types";

/**
 * Supabase implementation, acting as the signed-in user (RLS applies; there is no service role).
 * Tables: requests (+ stage_history, selected_contact jsonb), outbound_messages (drafts are rows with
 * state='draft'; UNIQUE (workspace_id, idempotency_key)), follow_up_tasks, audit_events.
 * Every query also filters by workspace_id. Audit reads are admin-only under RLS, so listAudit
 * returns [] for non-admins; audit inserts must carry user_id = auth.uid().
 */
type Row = Record<string, unknown>;
type Mapping = Record<string, string>; // object key -> column

const REQUEST_COLS: Mapping = {
  id: "id",
  workspaceId: "workspace_id",
  ownerUserId: "owner_user_id",
  createdBy: "created_by",
  fields: "fields",
  stage: "stage",
  selectedContactId: "selected_contact_id",
  selectedContact: "selected_contact",
  nextAction: "next_action",
  nextActionDue: "next_action_due",
  stageNote: "stage_note",
  stageHistory: "stage_history",
  createdAt: "created_at",
  updatedAt: "updated_at",
};
const MESSAGE_COLS: Mapping = {
  id: "id",
  workspaceId: "workspace_id",
  requestId: "request_id",
  contactId: "contact_id",
  channel: "channel",
  state: "state",
  subject: "subject",
  body: "body",
  facts: "facts",
  recommendedAttachment: "recommended_attachment",
  toAddress: "to_email",
  mailboxId: "mailbox_ref",
  attachmentAssetIds: "attachment_asset_ids",
  idempotencyKey: "idempotency_key",
  providerMessageId: "provider_message_id",
  providerAccepted: "provider_accepted",
  attempts: "attempts",
  error: "last_error",
  createdBy: "created_by",
  createdAt: "created_at",
  updatedAt: "updated_at",
};
const FOLLOW_UP_COLS: Mapping = {
  id: "id",
  workspaceId: "workspace_id",
  requestId: "request_id",
  messageId: "message_id",
  title: "title",
  dueAt: "due_at",
  ownerUserId: "assignee_user_id",
  done: "done",
  createdAt: "created_at",
};

const REPLY_COLS: Mapping = {
  id: "id",
  workspaceId: "workspace_id",
  requestId: "request_id",
  messageId: "message_id",
  fromAddress: "from_email",
  outcome: "outcome",
  summary: "summary",
  receivedAt: "received_at",
  loggedBy: "logged_by", // RLS: must equal auth.uid()
  createdAt: "created_at",
};

const MISSING_TABLE = new Set(["42P01", "PGRST205"]);

function toRow(o: object, cols: Mapping): Row {
  const out: Row = {};
  for (const [k, v] of Object.entries(o)) if (v !== undefined && cols[k]) out[cols[k]] = v;
  return out;
}
function fromRow<T>(r: Row | null, cols: Mapping): T | null {
  if (!r) return null;
  const out: Row = {};
  for (const [k, col] of Object.entries(cols)) if (r[col] !== null && r[col] !== undefined) out[k] = r[col];
  return out as T;
}
function check<T>(res: { data: T; error: { message: string; code?: string } | null }): T {
  if (res.error) {
    if (res.error.code === "23505")
      throw new ServiceError("conflict", "idempotencyKey already used for another message");
    throw new ServiceError("internal", `database error: ${res.error.message}`);
  }
  return res.data;
}

export type ClientSource = SupabaseClient | (() => Promise<SupabaseClient>);

export class SupabaseRepo implements OutreachRepo {
  private client?: SupabaseClient;
  /** Defaults to the request's cookie session client. Tests inject a signed-in client. */
  constructor(private source?: ClientSource) {}

  private async db(): Promise<SupabaseClient> {
    if (!this.client) {
      if (typeof this.source === "function") this.client = await this.source();
      else if (this.source) this.client = this.source;
      else this.client = (await (await import("@/lib/supabase/server")).createClient()) as unknown as SupabaseClient;
    }
    return this.client;
  }

  private req = (r: Row | null) => fromRow<StoredRequest>(r, REQUEST_COLS);
  private msg = (r: Row | null) => fromRow<StoredMessage>(r, MESSAGE_COLS);

  async putRequest(r: StoredRequest) {
    const db = await this.db();
    check(await db.from("requests").upsert(toRow(r, REQUEST_COLS)));
  }
  async getRequest(ws: string, id: string) {
    const db = await this.db();
    return this.req(check(await db.from("requests").select("*").eq("workspace_id", ws).eq("id", id).maybeSingle()));
  }
  async listRequests(ws: string) {
    const db = await this.db();
    const d = check(
      await db.from("requests").select("*").eq("workspace_id", ws).order("updated_at", { ascending: false }),
    );
    return (d ?? []).map((r) => this.req(r)!);
  }

  async putMessage(m: StoredMessage) {
    const db = await this.db();
    check(await db.from("outbound_messages").upsert(toRow(m, MESSAGE_COLS)));
  }
  async getMessage(ws: string, id: string) {
    const db = await this.db();
    return this.msg(
      check(await db.from("outbound_messages").select("*").eq("workspace_id", ws).eq("id", id).maybeSingle()),
    );
  }
  async getMessageByKey(ws: string, key: string) {
    const db = await this.db();
    return this.msg(
      check(
        await db.from("outbound_messages").select("*").eq("workspace_id", ws).eq("idempotency_key", key).maybeSingle(),
      ),
    );
  }
  async listMessages(ws: string, requestId: string) {
    const db = await this.db();
    const d = check(
      await db
        .from("outbound_messages")
        .select("*")
        .eq("workspace_id", ws)
        .eq("request_id", requestId)
        .order("created_at"),
    );
    return (d ?? []).map((r) => this.msg(r)!);
  }
  async claimForSend(ws: string, id: string, p: ClaimPatch) {
    const cur = await this.getMessage(ws, id);
    if (!cur || (cur.state !== "draft" && cur.state !== "failed")) return null;
    const db = await this.db();
    // Conditional update on the state/attempts we read: only one concurrent caller can win.
    // A key already owned by another message violates the unique constraint (23505 => conflict).
    const d = check(
      await db
        .from("outbound_messages")
        .update({
          ...toRow(p, MESSAGE_COLS),
          state: "sending",
          attempts: cur.attempts + 1,
          last_error: null,
          updated_at: new Date().toISOString(),
        })
        .eq("workspace_id", ws)
        .eq("id", id)
        .eq("state", cur.state)
        .eq("attempts", cur.attempts)
        .select(),
    );
    return d && d.length ? this.msg(d[0]) : null;
  }
  async updateMessage(ws: string, id: string, patch: Partial<StoredMessage>) {
    const db = await this.db();
    const row = toRow(patch, MESSAGE_COLS);
    if ("error" in patch && patch.error === undefined) row.last_error = null;
    const d = check(
      await db
        .from("outbound_messages")
        .update({ ...row, updated_at: new Date().toISOString() })
        .eq("workspace_id", ws)
        .eq("id", id)
        .select(),
    );
    return d && d.length ? this.msg(d[0]) : null;
  }

  async addFollowUp(t: FollowUpTask) {
    const db = await this.db();
    check(await db.from("follow_up_tasks").insert({ ...toRow(t, FOLLOW_UP_COLS), due_on: t.dueAt.slice(0, 10) }));
  }
  async listFollowUps(ws: string, requestId: string) {
    const db = await this.db();
    const d = check(
      await db
        .from("follow_up_tasks")
        .select("*")
        .eq("workspace_id", ws)
        .eq("request_id", requestId)
        .order("created_at"),
    );
    return (d ?? []).map((r) => fromRow<FollowUpTask>(r, FOLLOW_UP_COLS)!);
  }
  async setFollowUpDone(ws: string, id: string, done: boolean) {
    const db = await this.db();
    const d = check(await db.from("follow_up_tasks").update({ done }).eq("workspace_id", ws).eq("id", id).select());
    return d && d.length ? fromRow<FollowUpTask>(d[0], FOLLOW_UP_COLS) : null;
  }
  async addReply(r: StoredReply) {
    const db = await this.db();
    check(await db.from("inbound_replies").insert(toRow(r, REPLY_COLS)));
  }
  async listReplies(ws: string, requestId: string) {
    const db = await this.db();
    const res = await db
      .from("inbound_replies")
      .select("*")
      .eq("workspace_id", ws)
      .eq("request_id", requestId)
      .order("received_at");
    // Until migration 0013 is applied the table is missing; reading requests must keep working.
    if (res.error && MISSING_TABLE.has(res.error.code ?? "")) return [];
    return (check(res) ?? []).map((r) => fromRow<StoredReply>(r, REPLY_COLS)!);
  }
  async addAudit(e: NewAudit) {
    const db = await this.db();
    check(
      await db.from("audit_events").insert({
        id: randomUUID(),
        workspace_id: e.workspaceId,
        user_id: e.userId, // RLS: must equal auth.uid()
        action: e.action,
        target_type: e.entityType,
        target_id: e.entityId,
        details: e.meta,
      }),
    );
  }
  async listAudit(ws: string) {
    const db = await this.db();
    const d = check(await db.from("audit_events").select("*").eq("workspace_id", ws).order("created_at"));
    return (d ?? []).map((r): AuditEvent => ({
      id: r.id,
      workspaceId: r.workspace_id,
      userId: r.user_id,
      action: r.action,
      entityType: r.target_type,
      entityId: r.target_id,
      meta: r.details ?? {},
      createdAt: r.created_at,
    }));
  }
}
