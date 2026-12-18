import type { AuditAction } from "@/contracts";
import type { AuditEvent, FollowUpTask, StoredMessage, StoredRequest } from "./types";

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
  addAudit(e: NewAudit & { action: AuditAction }): Promise<void>;
  listAudit(ws: string): Promise<AuditEvent[]>;
}

let override: OutreachRepo | null = null;
let cached: OutreachRepo | null = null;

export function setRepoForTests(r: OutreachRepo | null) {
  override = r;
}

/** File-backed in fixture mode or when Supabase env is missing; Supabase otherwise. */
export async function getRepo(): Promise<OutreachRepo> {
  if (override) return override;
  if (cached) return cached;
  const hasSupabase = !!(
    (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
  if (process.env.AUTH_MODE === "fixture" || !hasSupabase) {
    const { FileRepo } = await import("./file-repo");
    cached = new FileRepo();
  } else {
    const { SupabaseRepo } = await import("./supabase-repo");
    cached = new SupabaseRepo();
  }
  return cached;
}
