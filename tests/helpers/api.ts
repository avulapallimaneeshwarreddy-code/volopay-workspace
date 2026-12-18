/* eslint-disable @typescript-eslint/no-explicit-any -- loosely typed API envelopes in black-box tests */
import type { FixtureUser } from "./shared";

export const BASE_URL = process.env.BASE_URL ?? "http://localhost:3100";

export interface CallOpts {
  user?: FixtureUser | null;
  method?: string;
  json?: unknown;
  body?: BodyInit;
  headers?: Record<string, string>;
}

/** fetch against a running server with the fixture_user cookie (user=null => unauthenticated). */
export async function call(path: string, opts: CallOpts = {}) {
  const headers: Record<string, string> = { ...(opts.headers ?? {}) };
  if (opts.user) headers.cookie = `fixture_user=${opts.user}`;
  let body = opts.body;
  if (opts.json !== undefined) {
    headers["content-type"] = "application/json";
    body = JSON.stringify(opts.json);
  }
  const res = await fetch(BASE_URL + path, {
    method: opts.method ?? (body ? "POST" : "GET"),
    headers,
    body,
    redirect: "manual",
  });
  return res;
}

export async function callJson(path: string, opts: CallOpts = {}) {
  const res = await call(path, opts);
  let json: any = null;
  try {
    json = await res.clone().json();
  } catch {}
  return { res, status: res.status, json };
}

/** List assets visible to the user; tolerates `data` being an array or `{assets: []}`. */
export async function listAssets(user: FixtureUser): Promise<any[]> {
  const { json } = await callJson("/api/assets", { user });
  const d = json?.data;
  return Array.isArray(d) ? d : (d?.assets ?? []);
}
