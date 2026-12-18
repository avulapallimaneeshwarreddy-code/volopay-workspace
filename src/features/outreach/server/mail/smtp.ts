import nodemailer from "nodemailer";
import type { MailProvider } from "@/contracts";
import { MailDefiniteFailure } from "./errors";
import { readMailConfig, smtpConfigProblem, type MailConfig } from "./config";
import { assertRecipientAllowed } from "./safety";

/**
 * Definite = the message was certainly not accepted (safe to retry with a new key).
 * Everything else (timeouts, drops, reset, unknown) is uncertain => send_uncertain, never auto-retried.
 */
export function isDefinite(e: unknown): boolean {
  const err = e as {
    code?: string;
    command?: string;
    responseCode?: number;
    errno?: string | number;
    syscall?: string;
    message?: string;
  };
  // The server answered with an explicit 4xx/5xx to a command (incl. the end-of-DATA reply): not accepted.
  if (typeof err.responseCode === "number" && err.responseCode >= 400) return true;
  if (["EAUTH", "EENVELOPE", "ETLS", "ECONNREFUSED", "ENOTFOUND", "EDNS", "EAI_AGAIN"].includes(err.code ?? ""))
    return true;
  if (["ECONNREFUSED", "ENOTFOUND", "EAI_AGAIN"].includes(String(err.errno ?? ""))) return true;
  // Could not even connect (nodemailer: code ESOCKET, syscall "connect"): no data was sent.
  if (
    err.syscall === "connect" &&
    /ECONNREFUSED|ENOTFOUND|EAI_AGAIN|ENETUNREACH|EHOSTUNREACH/.test(String(err.message))
  )
    return true;
  // Timeouts, resets and "connection closed" cannot be told apart from a drop after DATA
  // (nodemailer reports command "CONN" for all of them), so they stay uncertain.
  return false;
}

/** Extract the server's queue id from the final SMTP response, e.g. "250 2.0.0 OK 1700000000 abc.123 - gsmtp". */
export function smtpResponseId(response?: string): string | undefined {
  if (!response) return undefined;
  const q = /queued as\s+([\w.@-]+)/i.exec(response) ?? /OK\s+(?:\d+\s+)?([\w.-]{6,})\s+-\s+gsmtp/i.exec(response);
  return q?.[1];
}

const isLoopback = (h?: string) => !!h && ["localhost", "127.0.0.1", "::1"].includes(h);

export function createSmtpProvider(cfg: MailConfig = readMailConfig()): MailProvider {
  const secure = cfg.port === 465; // implicit TLS; other ports must upgrade via STARTTLS
  const transport = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure,
    requireTLS: !secure && !isLoopback(cfg.host),
    auth: cfg.user ? { user: cfg.user, pass: cfg.pass } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 30_000,
    dnsTimeout: 10_000,
  });
  return {
    id: "smtp",
    async send(m) {
      const problem = smtpConfigProblem(cfg);
      if (problem) throw new MailDefiniteFailure(`SMTP not configured: ${problem}`);
      try {
        assertRecipientAllowed(m.to, cfg.allowedDomains);
      } catch (e) {
        throw new MailDefiniteFailure((e as Error).message);
      }
      const text = cfg.footer ? `${m.text.replace(/\s+$/, "")}\n\n-- \n${cfg.footer}\n` : m.text;
      try {
        const info = await transport.sendMail({
          from: m.from,
          to: m.to,
          replyTo: cfg.replyTo,
          subject: m.subject,
          text,
          headers: { "X-Idempotency-Key": m.idempotencyKey },
          attachments: m.attachments.map((a) => ({
            filename: a.filename,
            content: Buffer.from(a.content),
            contentType: a.contentType,
          })),
        });
        const accepted = info.accepted.length > 0 && info.rejected.length === 0;
        return { providerMessageId: smtpResponseId(info.response) ?? info.messageId, accepted };
      } catch (e) {
        if (isDefinite(e)) throw new MailDefiniteFailure((e as Error).message);
        throw e; // unknown outcome => caller marks send_uncertain
      }
    },
  };
}
