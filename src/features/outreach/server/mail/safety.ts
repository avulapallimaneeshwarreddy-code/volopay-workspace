import { ServiceError } from "../types";
import { domainOf, readMailConfig } from "./config";

/** Reject any recipient outside MAIL_ALLOWED_RECIPIENT_DOMAINS (when set), before anything is sent. */
export function assertRecipientAllowed(to: string, allowed = readMailConfig().allowedDomains): void {
  if (allowed.length === 0) return;
  const d = domainOf(to);
  if (!allowed.includes(d))
    throw new ServiceError(
      "forbidden",
      `Recipient domain "${d || "unknown"}" is not in MAIL_ALLOWED_RECIPIENT_DOMAINS; message not sent`,
    );
}

const WINDOW_MS = 3_600_000;
const hits = new Map<string, number[]>();

/**
 * Per-user sliding-hour limit, enforced server side. In memory: it is per server instance, so on
 * serverless it is a best-effort brake, not a global quota (see docs/deliverability.md).
 * Returns a release function to give the slot back when the send definitely failed.
 */
export function reserveSendSlot(userId: string, max = readMailConfig().maxPerHour, now = Date.now()): () => void {
  const recent = (hits.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= max) {
    hits.set(userId, recent);
    const waitMin = Math.ceil((recent[0] + WINDOW_MS - now) / 60_000);
    throw new ServiceError("forbidden", `Hourly send limit of ${max} reached; try again in about ${waitMin} min`);
  }
  recent.push(now);
  hits.set(userId, recent);
  return () => {
    const cur = hits.get(userId) ?? [];
    const i = cur.indexOf(now);
    if (i >= 0) cur.splice(i, 1);
  };
}

export function resetRateLimitForTests() {
  hits.clear();
}

/** Rate limiting applies to real sending (smtp) or whenever MAIL_MAX_PER_HOUR is set explicitly. */
export function rateLimitActive(): boolean {
  return process.env.MAIL_PROVIDER === "smtp" || !!process.env.MAIL_MAX_PER_HOUR;
}
