import { createHmac, timingSafeEqual } from "node:crypto";

const secret = () => process.env.DOWNLOAD_SIGNING_SECRET ?? "dev-only-download-secret";
const sig = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

export const DOWNLOAD_TTL_SECONDS = 120;

export function signDownloadToken(
  assetId: string,
  userId: string,
  ttl = DOWNLOAD_TTL_SECONDS,
  now = Date.now(),
): string {
  const payload = Buffer.from(JSON.stringify({ a: assetId, u: userId, e: now + ttl * 1000 })).toString("base64url");
  return `${payload}.${sig(payload)}`;
}

export function verifyDownloadToken(token: string, assetId: string, userId: string, now = Date.now()): boolean {
  const [payload, mac] = token.split(".");
  if (!payload || !mac) return false;
  const expected = sig(payload);
  if (mac.length !== expected.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return false;
  try {
    const p = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return p.a === assetId && p.u === userId && typeof p.e === "number" && p.e > now;
  } catch {
    return false;
  }
}
