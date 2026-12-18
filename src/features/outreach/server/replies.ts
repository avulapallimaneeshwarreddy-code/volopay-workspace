import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { AuthContext } from "@/contracts";
import { getRepo } from "./repo";
import { REPLY_OUTCOMES, ServiceError, type FollowUpTask, type StoredReply } from "./types";

export const LogReplyInput = z.object({
  requestId: z.string().uuid(),
  messageId: z.string().uuid().optional(),
  outcome: z.enum(REPLY_OUTCOMES),
  summary: z.string().trim().max(4000).default(""),
  fromAddress: z.string().trim().email().max(254).optional(),
  receivedAt: z.string().datetime({ offset: true }).optional(),
});
export type LogReplyInput = z.infer<typeof LogReplyInput>;

/** An out-of-office reply is not a real answer, so the follow-up sequence keeps running. */
const KEEPS_SEQUENCE_OPEN = new Set<StoredReply["outcome"]>(["out_of_office"]);

/**
 * Records a reply on a request and, unless it is an auto-reply, closes the request's open
 * follow-ups so nobody chases a contact who already answered. Never sends anything.
 */
export async function logReply(
  ctx: AuthContext,
  input: LogReplyInput,
): Promise<{ reply: StoredReply; closedFollowUps: number }> {
  const repo = await getRepo();
  const request = await repo.getRequest(ctx.workspaceId, input.requestId);
  if (!request) throw new ServiceError("not_found", "Request not found");
  if (input.messageId) {
    const m = await repo.getMessage(ctx.workspaceId, input.messageId);
    if (!m || m.requestId !== input.requestId) throw new ServiceError("not_found", "Message not found on this request");
    if (m.state === "draft") throw new ServiceError("validation", "That message was never sent");
  }
  const now = new Date().toISOString();
  const reply: StoredReply = {
    id: randomUUID(),
    workspaceId: ctx.workspaceId,
    requestId: input.requestId,
    messageId: input.messageId,
    fromAddress: input.fromAddress?.toLowerCase(),
    outcome: input.outcome,
    summary: input.summary,
    receivedAt: input.receivedAt ?? now,
    loggedBy: ctx.userId,
    createdAt: now,
  };
  await repo.addReply(reply);

  let closed = 0;
  if (!KEEPS_SEQUENCE_OPEN.has(reply.outcome)) {
    for (const t of await repo.listFollowUps(ctx.workspaceId, input.requestId)) {
      if (t.done) continue;
      await repo.setFollowUpDone(ctx.workspaceId, t.id, true);
      closed++;
    }
  }
  await repo.addAudit({
    workspaceId: ctx.workspaceId,
    userId: ctx.userId,
    action: "reply.log",
    entityType: "request",
    entityId: input.requestId,
    meta: { replyId: reply.id, outcome: reply.outcome, closedFollowUps: closed },
  });
  return { reply, closedFollowUps: closed };
}

export const SetFollowUpInput = z.object({ done: z.boolean() });

export async function setFollowUpDone(ctx: AuthContext, id: string, done: boolean): Promise<FollowUpTask> {
  const repo = await getRepo();
  const t = await repo.setFollowUpDone(ctx.workspaceId, id, done);
  if (!t) throw new ServiceError("not_found", "Follow-up not found");
  await repo.addAudit({
    workspaceId: ctx.workspaceId,
    userId: ctx.userId,
    action: "followup.update",
    entityType: "follow_up",
    entityId: id,
    meta: { done },
  });
  return t;
}
