import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { AuthContext } from "@/contracts";
import { getRepo } from "./repo";
import { ServiceError, type FollowUpTask } from "./types";

const Step = z.object({ afterDays: z.number().int().min(1).max(60), title: z.string().trim().min(1).max(120) });

/** Default cadence: value-led nudge, second value-led touch, then a polite break-up email. */
export const DEFAULT_SEQUENCE: z.infer<typeof Step>[] = [
  { afterDays: 3, title: "Follow-up 1: value-led nudge (draft and approve before sending)" },
  { afterDays: 7, title: "Follow-up 2: share a relevant proof point (draft and approve before sending)" },
  { afterDays: 14, title: "Follow-up 3: break-up email (draft and approve before sending)" },
];

export const StartSequenceInput = z.object({
  messageId: z.string().uuid(),
  steps: z.array(Step).min(1).max(5).optional(),
});
export type StartSequenceInput = z.infer<typeof StartSequenceInput>;

/**
 * Schedules follow-up reminders after a sent email. Each step is a task for a person to draft,
 * approve and send through the composer; nothing is sent automatically.
 */
export async function startSequence(ctx: AuthContext, input: StartSequenceInput): Promise<FollowUpTask[]> {
  const repo = await getRepo();
  const m = await repo.getMessage(ctx.workspaceId, input.messageId);
  if (!m) throw new ServiceError("not_found", "Message not found");
  if (m.state !== "sent") throw new ServiceError("validation", "Start a sequence only after the email was sent");
  const replies = await repo.listReplies(ctx.workspaceId, m.requestId);
  if (replies.some((r) => r.outcome !== "out_of_office"))
    throw new ServiceError("conflict", "The contact already replied; no sequence needed");
  const existing = await repo.listFollowUps(ctx.workspaceId, m.requestId);
  const steps = input.steps ?? DEFAULT_SEQUENCE;
  if (existing.some((t) => t.messageId === m.id && !t.done && steps.some((s) => s.title === t.title)))
    throw new ServiceError("conflict", "A sequence is already running for this email");

  const req = await repo.getRequest(ctx.workspaceId, m.requestId);
  const base = Date.parse(m.updatedAt) || Date.now();
  const now = new Date().toISOString();
  const tasks = [...steps]
    .sort((a, b) => a.afterDays - b.afterDays)
    .map((s): FollowUpTask => ({
      id: randomUUID(),
      workspaceId: ctx.workspaceId,
      requestId: m.requestId,
      messageId: m.id,
      title: s.title,
      dueAt: new Date(base + s.afterDays * 86_400_000).toISOString(),
      ownerUserId: req?.ownerUserId ?? ctx.userId,
      done: false,
      createdAt: now,
    }));
  for (const t of tasks) await repo.addFollowUp(t);
  await repo.addAudit({
    workspaceId: ctx.workspaceId,
    userId: ctx.userId,
    action: "sequence.start",
    entityType: "message",
    entityId: m.id,
    meta: { steps: tasks.length },
  });
  return tasks;
}
