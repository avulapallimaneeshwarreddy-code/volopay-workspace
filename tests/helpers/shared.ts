import fs from "node:fs";
import path from "node:path";

export type FixtureUser = "product" | "regular" | "leadership";
/** Same location the test_sink provider writes to (OUTREACH_DATA_DIR, default .data). */
export const OUTBOX = path.resolve(process.env.OUTREACH_DATA_DIR ?? path.join(process.cwd(), ".data"), "outbox.json");

/** Read test_sink deliveries written by the mail provider (.data/outbox.json). Missing file => []. */
export function readOutbox(): Record<string, unknown>[] {
  try {
    const raw = JSON.parse(fs.readFileSync(OUTBOX, "utf8"));
    return Array.isArray(raw) ? raw : (raw.messages ?? raw.outbox ?? []);
  } catch {
    return [];
  }
}

/** Unwrap an ApiResult envelope, throwing with the body on failure. */
export function unwrap<T>(body: unknown): T {
  const b = body as { ok: boolean; data?: T; error?: unknown };
  if (!b || b.ok !== true) throw new Error(`Expected ok envelope, got ${JSON.stringify(body)}`);
  return b.data as T;
}

export const ISSUING_REQUEST = {
  need: "Issuing APIs and sandbox access for commercial cards",
  why: "Launch virtual cards for SMEs",
  market: "India",
  product: "AP > Cards",
  capability: "issuing",
  requestType: "technical_partnership",
  objective: "issuing_apis_sandbox",
  companies: [{ name: "Pine Labs" }, { name: "Visa" }, { name: "NPCI" }],
  desiredNextStep: "Intro call",
} as const;

export const NETWORK_REQUEST = {
  ...ISSUING_REQUEST,
  need: "Network route for card acceptance",
  objective: "network_route",
} as const;
