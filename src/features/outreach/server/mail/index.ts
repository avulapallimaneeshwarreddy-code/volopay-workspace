import type { MailProvider } from "@/contracts";
import { testSinkProvider } from "./test-sink";
import { createSmtpProvider } from "./smtp";

let override: MailProvider | null = null;
export function setMailProviderForTests(p: MailProvider | null) {
  override = p;
}
export function getMailProvider(): MailProvider {
  if (override) return override;
  if (process.env.MAIL_PROVIDER === "smtp") return createSmtpProvider();
  return testSinkProvider;
}
export { MailDefiniteFailure } from "./errors";
