import { readServiceAccount } from "./auth";
import { createFixtureClient } from "./fixture";
import { createRestClient } from "./rest";
import type { DriveClient } from "./types";

export { runImport, planImport } from "./importer";
export type { PlannedFile, DriveClient } from "./types";

/** Fixture data in AUTH_MODE=fixture; otherwise the service account, or null when not configured. */
export function driveClient(env: Record<string, string | undefined> = process.env): DriveClient | null {
  if (env.AUTH_MODE === "fixture") return createFixtureClient();
  const sa = readServiceAccount(env);
  return sa ? createRestClient(sa) : null;
}

/** Accepts a folder id or a drive.google.com folder link. */
export function folderIdOf(input: string): string | null {
  const s = input.trim();
  const m = /\/folders\/([A-Za-z0-9_-]+)/.exec(s) ?? /[?&]id=([A-Za-z0-9_-]+)/.exec(s);
  const id = m ? m[1] : s;
  return /^[A-Za-z0-9_-]{6,128}$/.test(id) ? id : null;
}
