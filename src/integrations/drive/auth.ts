import { createSign } from "node:crypto";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/drive.readonly";

export interface ServiceAccount {
  client_email: string;
  private_key: string;
}

export function readServiceAccount(env: Record<string, string | undefined> = process.env): ServiceAccount | null {
  const raw = env.GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  try {
    const j = JSON.parse(raw) as Partial<ServiceAccount>;
    return j.client_email && j.private_key ? { client_email: j.client_email, private_key: j.private_key } : null;
  } catch {
    return null;
  }
}

const b64url = (v: string | Buffer) => Buffer.from(v).toString("base64url");

/** Signed JWT assertion for the OAuth service-account flow (RS256, read-only Drive scope, 1 hour). */
export function signAssertion(sa: ServiceAccount, nowSec = Math.floor(Date.now() / 1000), sub?: string): string {
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(
    JSON.stringify({
      iss: sa.client_email,
      ...(sub ? { sub } : {}),
      scope: SCOPE,
      aud: TOKEN_URL,
      iat: nowSec,
      exp: nowSec + 3600,
    }),
  );
  const sig = createSign("RSA-SHA256").update(`${head}.${claims}`).sign(sa.private_key);
  return `${head}.${claims}.${b64url(sig)}`;
}

const cache = new Map<string, { token: string; until: number }>();

/** `sub` impersonates a Workspace user (domain-wide delegation), so Drive enforces that person's own permissions. */
export async function accessToken(sa: ServiceAccount, sub?: string): Promise<string> {
  const hit = cache.get(sub ?? "");
  if (hit && hit.until > Date.now() + 60_000) return hit.token;
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: signAssertion(sa, undefined, sub),
    }),
  });
  const j = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error?: string };
  if (!res.ok || !j.access_token) throw new Error(`Drive sign-in failed (${j.error ?? res.status})`);
  cache.set(sub ?? "", { token: j.access_token, until: Date.now() + (j.expires_in ?? 3600) * 1000 });
  return j.access_token;
}
