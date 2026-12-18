import { createHmac } from "node:crypto";

export const LOGIN_DOMAIN = "volopay.co";

export function isWorkEmail(email: string): boolean {
  return /^[^@\s]+@volopay\.co$/.test(email.trim().toLowerCase());
}

/** Deterministic password for an email, derived from a server-only secret. Never shown to anyone. */
export function directPassword(email: string, secret: string): string {
  return createHmac("sha256", secret).update(email.trim().toLowerCase()).digest("hex");
}
