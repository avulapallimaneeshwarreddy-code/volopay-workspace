import { randomUUID } from "node:crypto";
import { STAGES, type AuthContext, type SendInput, type SendResult } from "@/contracts";
import { getAssetCatalog } from "./assets";
import { getMailProvider, MailDefiniteFailure } from "./mail";
import { readMailConfig } from "./mail/config";
import { assertRecipientAllowed, rateLimitActive, reserveSendSlot } from "./mail/safety";
import { getRepo, type OutreachRepo } from "./repo";
import { ServiceError, type StoredMessage } from "./types";

const SEND_TIMEOUT_MS = 30_000;
const FOLLOW_UP_DAYS = 3;

function toResult(m: StoredMessage, duplicate: boolean): SendResult {
  const state = m.state === "sent" || m.state === "failed" ? m.state : "send_uncertain";
  return {
    messageId: m.id,
    state,
    providerMessageId: m.providerMessageId,
    providerAccepted: m.providerAccepted ?? false,
    duplicate,
  };
}

/** Same key seen before: return the first result. If it is still in flight, wait briefly, never re-send. */
async function replay(repo: OutreachRepo, ws: string, key: string, first: StoredMessage): Promise<SendResult> {
  let m = first;
  for (let i = 0; i < 50 && m.state === "sending"; i++) {
    await new Promise((r) => setTimeout(r, 100));
    m = (await repo.getMessageByKey(ws, key)) ?? m;
  }
  return toResult(m, true);
}

async function loadAttachments(ctx: AuthContext, ids: string[]) {
  const catalog = getAssetCatalog();
  const out: { filename: string; content: Uint8Array; contentType: string }[] = [];
  for (const id of new Set(ids)) {
    const asset = await catalog.get(ctx, id); // null when missing OR not readable by sender
    if (!asset) throw new ServiceError("forbidden", `Attachment ${id} is not available to you`);
    if (!asset.approvedForExternal)
      throw new ServiceError("forbidden", `Attachment "${asset.title}" is not approved for external sharing`);
    const file = await catalog.content(ctx, id);
    if (!file) throw new ServiceError("not_found", `Attachment ${id} has no readable file`);
    out.push(file);
  }
  return out;
}

export async function sendEmail(ctx: AuthContext, input: SendInput): Promise<SendResult> {
  const repo = await getRepo();
  const ws = ctx.workspaceId;

  const prior = await repo.getMessageByKey(ws, input.idempotencyKey);
  if (prior) return replay(repo, ws, input.idempotencyKey, prior);

  const draft = await repo.getMessage(ws, input.draftId);
  if (!draft) throw new ServiceError("not_found", "Draft not found");
  if (draft.channel !== "email") throw new ServiceError("validation", "Only email drafts can be sent");

  assertRecipientAllowed(input.to); // before claiming: a rejected recipient leaves the draft untouched

  // Re-checked on every real send, never trusted from the draft's earlier recommendation.
  const attachments = await loadAttachments(ctx, input.attachmentAssetIds);

  // Rate limit before claiming so a refusal is a clean error and leaves the draft untouched.
  const releaseSlot = rateLimitActive() ? reserveSendSlot(ctx.userId) : undefined;
  const claimed = await repo.claimForSend(ws, draft.id, {
    idempotencyKey: input.idempotencyKey,
    toAddress: input.to,
    mailboxId: input.mailboxId,
    subject: input.subject,
    body: input.body,
    attachmentAssetIds: input.attachmentAssetIds,
  });
  if (!claimed) {
    releaseSlot?.();
    // Lost a race with the same key (double click) or the draft is already being/been sent.
    const again = await repo.getMessageByKey(ws, input.idempotencyKey);
    if (again) return replay(repo, ws, input.idempotencyKey, again);
    throw new ServiceError("conflict", `Draft is already ${draft.state}; a new send needs a fresh draft`);
  }

  let patch: Partial<StoredMessage>;
  try {
    const provider = getMailProvider();
    let timer: ReturnType<typeof setTimeout>;
    const timeout = new Promise<never>((_, rej) => {
      timer = setTimeout(() => rej(new Error("provider timeout")), SEND_TIMEOUT_MS);
    });
    const res = await Promise.race([
      provider.send({
        from: readMailConfig().from,
        to: input.to,
        subject: input.subject,
        text: input.body,
        attachments,
        idempotencyKey: input.idempotencyKey,
      }),
      timeout,
    ]).finally(() => clearTimeout(timer));
    patch = res.accepted
      ? { state: "sent", providerAccepted: true, providerMessageId: res.providerMessageId }
      : {
          state: "failed",
          providerAccepted: false,
          providerMessageId: res.providerMessageId,
          error: "Provider declined the message",
        };
  } catch (e) {
    // Definite failure => failed (user may retry with a new key). Anything else: outcome unknown,
    // so send_uncertain, which is never retried automatically.
    patch =
      e instanceof ServiceError || e instanceof MailDefiniteFailure
        ? { state: "failed", providerAccepted: false, error: e.message }
        : {
            state: "send_uncertain",
            providerAccepted: false,
            error: e instanceof Error ? e.message : "unknown provider outcome",
          };
  }

  if (patch.state === "failed") releaseSlot?.();
  const final = (await repo.updateMessage(ws, claimed.id, patch)) ?? { ...claimed, ...patch };
  await repo.addAudit({
    workspaceId: ws,
    userId: ctx.userId,
    action: "email.send",
    entityType: "message",
    entityId: final.id,
    meta: {
      state: final.state,
      requestId: final.requestId,
      to: input.to,
      providerMessageId: final.providerMessageId,
      attachments: input.attachmentAssetIds,
    },
  });

  if (final.state === "sent") await afterSent(repo, ctx, final);
  return toResult(final, false);
}

async function afterSent(repo: OutreachRepo, ctx: AuthContext, m: StoredMessage) {
  const now = new Date();
  const due = new Date(now.getTime() + FOLLOW_UP_DAYS * 86_400_000).toISOString();
  const req = await repo.getRequest(ctx.workspaceId, m.requestId);
  if (req && STAGES.indexOf(req.stage) < STAGES.indexOf("email_sent")) {
    const action = "Follow up if no reply";
    await repo.putRequest({
      ...req,
      stage: "email_sent",
      nextAction: req.nextAction || action, // keep a next action the user already set
      nextActionDue: req.nextAction ? req.nextActionDue : due,
      updatedAt: now.toISOString(),
      stageHistory: [
        ...req.stageHistory,
        {
          stage: "email_sent",
          note: "Email sent",
          ownerUserId: req.ownerUserId,
          nextAction: action,
          nextActionDue: due,
          at: now.toISOString(),
          by: ctx.userId,
        },
      ],
    });
  }
  await repo.addFollowUp({
    id: randomUUID(),
    workspaceId: ctx.workspaceId,
    requestId: m.requestId,
    messageId: m.id,
    title: "Follow up if no reply",
    dueAt: due,
    ownerUserId: req?.ownerUserId ?? ctx.userId,
    done: false,
    createdAt: now.toISOString(),
  });
}
