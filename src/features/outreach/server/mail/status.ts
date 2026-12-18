import { addressOf, readMailConfig, smtpConfigProblem } from "./config";

export interface MailStatus {
  provider: string;
  from: string;
  allowlistActive: boolean;
  ready: boolean;
}

/** Safe to show to any signed-in user: only the sender domain (local part masked), no secrets. */
export function getMailStatus(env: Record<string, string | undefined> = process.env): MailStatus {
  const c = readMailConfig(env);
  const provider = env.MAIL_PROVIDER === "smtp" ? "smtp" : "test_sink";
  const domain = addressOf(c.from).split("@")[1];
  return {
    provider,
    from: domain ? `***@${domain}` : "***",
    allowlistActive: c.allowedDomains.length > 0,
    ready: provider === "smtp" ? smtpConfigProblem(c) === null : true,
  };
}
