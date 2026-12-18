import { randomUUID } from "node:crypto";
import type { AuthContext } from "@/contracts";
import { getRepo } from "../repo";
import { ServiceError } from "../types";
import { getMailProvider, MailDefiniteFailure } from "./index";
import { readMailConfig, smtpConfigProblem } from "./config";
import { assertRecipientAllowed, reserveSendSlot } from "./safety";

/** One-line test message to an address the signed-in user typed. Real SMTP only; counts toward the hourly limit. */
export async function sendTestMessage(ctx: AuthContext, to: string): Promise<{ providerMessageId?: string }> {
  if (process.env.MAIL_PROVIDER !== "smtp")
    throw new ServiceError(
      "conflict",
      "Test sends need MAIL_PROVIDER=smtp; the default provider only writes a sink file",
    );
  const cfg = readMailConfig();
  const problem = smtpConfigProblem(cfg);
  if (problem) throw new ServiceError("conflict", `SMTP not ready: ${problem}`);
  assertRecipientAllowed(to, cfg.allowedDomains);
  const release = reserveSendSlot(ctx.userId, cfg.maxPerHour);
  let result: Awaited<ReturnType<ReturnType<typeof getMailProvider>["send"]>>;
  try {
    result = await getMailProvider().send({
      from: cfg.from,
      to,
      subject: "Volopay outreach test message",
      text: "This is a test message from Volopay outreach. No action needed.",
      attachments: [],
      idempotencyKey: `test-${randomUUID()}`,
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
  const repo = await getRepo();
  await repo.addAudit({
    workspaceId: ctx.workspaceId,
    userId: ctx.userId,
    action: "email.send",
    entityType: "mail_test",
    entityId: result.providerMessageId ?? "test",
    meta: { to, test: true },
  });
  return { providerMessageId: result.providerMessageId };
}
