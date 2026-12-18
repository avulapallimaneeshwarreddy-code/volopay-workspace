import type { AuditAction } from "@/contracts";
import type { AuditEvent, FollowUpTask, StoredMessage, StoredReply, StoredRequest } from "./types";

export type NewAudit = Omit<AuditEvent, "id" | "createdAt">;

export interface ClaimPatch {
  idempotencyKey: string;
  toAddress: string;
  mailboxId: string;
  subject: string;
  body: string;
  attachmentAssetIds: string[];
}

/**
 * Persistence boundary. EVERY method takes workspaceId first and must filter by it:
 * a record from another workspace is indistinguishable from a missing one.
 */
export interface OutreachRepo {
  putRequest(r: StoredRequest): Promise<void>;
  getRequest(ws: string, id: string): Promise<StoredRequest | null>;
  listRequests(ws: string): Promise<StoredRequest[]>;

  putMessage(m: StoredMessage): Promise<void>;
  getMessage(ws: string, id: string): Promise<StoredMessage | null>;
  getMessageByKey(ws: string, key: string): Promise<StoredMessage | null>;
  listMessages(ws: string, requestId: string): Promise<StoredMessage[]>;
  /**
   * Atomically move a draft (or a definitively `failed` message) to `sending`, recording the
   * idempotency key and one attempt. Returns null if the message is not claimable
   * (already sending/sent/send_uncertain). Throws ServiceError(conflict) if the key
   * is already used by a different message in the workspace.
   */
  claimForSend(ws: string, id: string, patch: ClaimPatch): Promise<StoredMessage | null>;
  updateMessage(ws: string, id: string, patch: Partial<StoredMessage>): Promise<StoredMessage | null>;

  addFollowUp(t: FollowUpTask): Promise<void>;
  listFollowUps(ws: string, requestId: string): Promise<FollowUpTask[]>;
  /** Sets `done` on one task; null when it is not in the workspace. */
  setFollowUpDone(ws: string, id: string, done: boolean): Promise<FollowUpTask | null>;
  addReply(r: StoredReply): Promise<void>;
  listReplies(ws: string, requestId: string): Promise<StoredReply[]>;
  addAudit(e: NewAudit & { action: AuditAction }): Promise<void>;
  listAudit(ws: string): Promise<AuditEvent[]>;
}

let override: OutreachRepo | null = null;
let cached: OutreachRepo | null = null;

export function setRepoForTests(r: OutreachRepo | null) {
  override = r;
}

/**
 * Supabase when AUTH_MODE=supabase (a fresh repo per call: it binds the request's cookie session,
 * so it must not be cached). File-backed otherwise.
 */
export async function getRepo(): Promise<OutreachRepo> {
  if (override) return override;
  if (process.env.AUTH_MODE === "supabase") {
    const { SupabaseRepo } = await import("./supabase-repo");
    return new SupabaseRepo();
  }
  if (cached) return cached;
  const { FileRepo } = await import("./file-repo");
  cached = new FileRepo();
  return cached;
}
