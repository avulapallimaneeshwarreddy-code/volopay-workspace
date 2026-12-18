import { randomUUID } from "node:crypto";
import type { AuthContext } from "@/contracts";
import { getRepo } from "@/features/outreach/server/repo";
import { ServiceError } from "@/features/outreach/server/types";
import { getMailProvider, MailDefiniteFailure } from "@/features/outreach/server/mail";
import { readMailConfig, smtpConfigProblem } from "@/features/outreach/server/mail/config";
import { assertRecipientAllowed, reserveSendSlot } from "@/features/outreach/server/mail/safety";

export const MAX_ATTACH_BYTES = 10 * 1024 * 1024;

export interface MailFile {
  filename: string;
  content: Uint8Array;
  contentType: string;
}

/** Sends one user-approved message through the shared SMTP pipeline (allowlist, hourly limit, audit). */
export async function sendMail(
  ctx: AuthContext,
  m: { to: string; subject: string; body: string; files: MailFile[] },
): Promise<{ providerMessageId?: string }> {
  const cfg = readMailConfig();
  if (process.env.MAIL_PROVIDER === "smtp") {
    const problem = smtpConfigProblem(cfg);
    if (problem) throw new ServiceError("conflict", `SMTP not ready: ${problem}`);
  }
  assertRecipientAllowed(m.to, cfg.allowedDomains);
  if (m.files.reduce((n, f) => n + f.content.byteLength, 0) > MAX_ATTACH_BYTES)
    throw new ServiceError("validation", "Attachments are over 10 MB in total");
  const release = reserveSendSlot(ctx.userId, cfg.maxPerHour);
  let result: Awaited<ReturnType<ReturnType<typeof getMailProvider>["send"]>>;
  try {
    result = await getMailProvider().send({
      from: cfg.from,
      to: m.to,
      subject: m.subject,
      text: m.body,
      attachments: m.files,
      idempotencyKey: `mail-${randomUUID()}`,
    });
  } catch (e) {
    if (e instanceof MailDefiniteFailure) {
      release();
      throw new ServiceError("provider_error", e.message);
    }
    throw new ServiceError("provider_error", "Delivery outcome unknown; check the mailbox before trying again");
  }
  if (!result.accepted) {
    release();
    throw new ServiceError("provider_error", "Provider declined the message");
  }
  await (
    await getRepo()
  ).addAudit({
    workspaceId: ctx.workspaceId,
    userId: ctx.userId,
    action: "email.send",
    entityType: "mail_compose",
    entityId: result.providerMessageId ?? "mail",
    meta: { to: m.to, attachments: m.files.length },
  });
  return { providerMessageId: result.providerMessageId };
}
