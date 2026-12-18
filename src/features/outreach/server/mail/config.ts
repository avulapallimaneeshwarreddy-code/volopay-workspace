/** Mail env config. Read lazily so tests and Vercel env changes take effect; never logged. */
export interface MailConfig {
  host?: string;
  port: number;
  user?: string;
  pass?: string;
  from: string;
  fromExplicit: boolean;
  replyTo?: string;
  footer?: string;
  requireVerifiedSender: boolean;
  allowedDomains: string[];
  maxPerHour: number;
}

const DEFAULT_FROM = "outreach@volopay.test";

export function addressOf(s: string): string {
  const m = /<([^>]+)>/.exec(s);
  return (m ? m[1] : s).trim().toLowerCase();
}

export function domainOf(email: string): string {
  return addressOf(email).split("@").pop() ?? "";
}

function flag(v: string | undefined): boolean {
  return ["1", "true", "yes", "on"].includes((v ?? "").trim().toLowerCase());
}

export function readMailConfig(env: Record<string, string | undefined> = process.env): MailConfig {
  const maxRaw = Number(env.MAIL_MAX_PER_HOUR);
  return {
    host: env.SMTP_HOST?.trim() || undefined,
    port: Number(env.SMTP_PORT) || 587,
    user: env.SMTP_USER?.trim() || undefined,
    pass: env.SMTP_PASS || undefined,
    from: env.MAIL_FROM?.trim() || DEFAULT_FROM,
    fromExplicit: !!env.MAIL_FROM?.trim(),
    replyTo: env.MAIL_REPLY_TO?.trim() || undefined,
    footer: env.MAIL_FOOTER?.trim() || undefined,
    requireVerifiedSender: flag(env.REQUIRE_VERIFIED_SENDER),
    allowedDomains: (env.MAIL_ALLOWED_RECIPIENT_DOMAINS ?? "")
      .split(",")
      .map((d) => d.trim().toLowerCase().replace(/^@/, ""))
      .filter(Boolean),
    maxPerHour: Number.isFinite(maxRaw) && maxRaw > 0 ? Math.floor(maxRaw) : 20,
  };
}

/** Why SMTP cannot send right now (no secrets in the strings), or null when configured. */
export function smtpConfigProblem(c: MailConfig): string | null {
  if (!c.host) return "SMTP_HOST is not set";
  if (!c.user || !c.pass) return "SMTP_USER / SMTP_PASS are not set";
  if (c.requireVerifiedSender) {
    if (!c.fromExplicit) return "REQUIRE_VERIFIED_SENDER is on but MAIL_FROM is not set";
    if (addressOf(c.from) !== addressOf(c.user))
      return "REQUIRE_VERIFIED_SENDER is on: MAIL_FROM must equal the authenticated SMTP_USER address";
  }
  return null;
}
