import nodemailer from "nodemailer";
import type { MailProvider } from "@/contracts";
import { MailDefiniteFailure } from "./errors";

/** Errors raised before the server took responsibility for the message are definite failures. */
function isDefinite(e: unknown): boolean {
  const err = e as { code?: string; command?: string; responseCode?: number };
  if (err.code === "EENVELOPE" || err.code === "EAUTH") return true;
  if (err.code === "ECONNREFUSED" || err.code === "ENOTFOUND" || err.code === "EDNS") return true;
  // A rejection of MAIL/RCPT/auth happens before DATA; a failure at DATA/end is ambiguous.
  if (
    err.responseCode &&
    err.command &&
    ["MAIL FROM", "RCPT TO", "AUTH PLAIN", "AUTH LOGIN", "API"].includes(err.command)
  )
    return true;
  return false;
}

export function createSmtpProvider(): MailProvider {
  const port = Number(process.env.SMTP_PORT ?? 587);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 30_000,
  });
  return {
    id: "smtp",
    async send(m) {
      try {
        const info = await transport.sendMail({
          from: m.from,
          to: m.to,
          subject: m.subject,
          text: m.text,
          headers: { "X-Idempotency-Key": m.idempotencyKey },
          attachments: m.attachments.map((a) => ({
            filename: a.filename,
            content: Buffer.from(a.content),
            contentType: a.contentType,
          })),
        });
        return { providerMessageId: info.messageId, accepted: info.accepted.length > 0 && info.rejected.length === 0 };
      } catch (e) {
        if (isDefinite(e)) throw new MailDefiniteFailure((e as Error).message);
        throw e; // unknown outcome => caller marks send_uncertain
      }
    },
  };
}
