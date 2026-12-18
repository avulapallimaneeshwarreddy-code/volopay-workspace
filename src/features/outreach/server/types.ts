import type { AuditAction, Contact, Draft, RequestFields, Stage } from "@/contracts";

export type MessageState = Draft["state"];

export interface StageEvent {
  stage: Stage;
  note?: string;
  ownerUserId: string;
  nextAction?: string;
  nextActionDue?: string;
  at: string;
  by: string;
}

export interface StoredRequest {
  id: string;
  workspaceId: string;
  ownerUserId: string;
  createdBy: string;
  fields: RequestFields;
  stage: Stage;
  selectedContactId?: string;
  selectedContact?: Contact;
  nextAction?: string;
  nextActionDue?: string;
  stageNote?: string;
  stageHistory: StageEvent[];
  createdAt: string;
  updatedAt: string;
}

/** One row serves as draft and (once claimed for sending) as the outbound message. */
export interface StoredMessage {
  id: string;
  workspaceId: string;
  requestId: string;
  contactId: string;
  channel: "email" | "linkedin_note";
  state: MessageState;
  subject: string;
  body: string;
  facts: Draft["facts"];
  recommendedAttachment: Draft["recommendedAttachment"];
  toAddress?: string;
  mailboxId?: string;
  attachmentAssetIds: string[];
  idempotencyKey?: string;
  providerMessageId?: string;
  providerAccepted?: boolean;
  attempts: number;
  error?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface FollowUpTask {
  id: string;
  workspaceId: string;
  requestId: string;
  messageId?: string;
  title: string;
  dueAt: string;
  ownerUserId: string;
  done: boolean;
  createdAt: string;
}

export const REPLY_OUTCOMES = [
  "interested",
  "not_now",
  "not_interested",
  "out_of_office",
  "wrong_person",
  "other",
] as const;
export type ReplyOutcome = (typeof REPLY_OUTCOMES)[number];

/** A reply recorded against a request (logged by a user; inbox sync may write the same shape later). */
export interface StoredReply {
  id: string;
  workspaceId: string;
  requestId: string;
  messageId?: string;
  fromAddress?: string;
  outcome: ReplyOutcome;
  summary: string;
  receivedAt: string;
  loggedBy: string;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  workspaceId: string;
  userId: string;
  action: AuditAction;
  entityType: string;
  entityId: string;
  meta: Record<string, unknown>;
  createdAt: string;
}

/** Draft response with the approved-document facts cited in the body (contract Draft + sources). */
export type DraftWithSources = Draft & { sources: { assetId: string; title: string; excerpt: string }[] };

export class ServiceError extends Error {
  constructor(
    public code: "not_found" | "validation" | "conflict" | "forbidden" | "provider_error" | "internal",
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}
