import type { ApiResult } from "@/contracts";

export type ClientResult<T> = ApiResult<T> & { fixture?: boolean };

export function failure(code: "internal" | "validation", message: string): ClientResult<never> {
  return { ok: false, error: { code, message } };
}

/**
 * Calls a real route. Falls back to a typed fixture ONLY when the route does not exist
 * (404 without an ApiResult envelope) and we are not in production. A 404 that carries
 * an envelope (e.g. restricted asset => not_found) is a real answer and is returned as is.
 */
export async function callApi<T>(
  path: string,
  init?: RequestInit,
  fallback?: () => T | Promise<T>,
): Promise<ClientResult<T>> {
  let res: Response;
  try {
    res = await fetch(path, { credentials: "same-origin", ...init });
  } catch {
    return failure("internal", "Network error. Check your connection and try again.");
  }
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  const isEnvelope = typeof body === "object" && body !== null && "ok" in body;
  if (isEnvelope) return body as ClientResult<T>;
  if (res.status === 404 && fallback && process.env.NODE_ENV !== "production") {
    try {
      return { ok: true, data: await fallback(), fixture: true };
    } catch {
      return { ok: false, error: { code: "not_found", message: "Not found." } };
    }
  }
  return failure("internal", `Unexpected response (${res.status}).`);
}

export function jsonInit(method: string, payload: unknown): RequestInit {
  return { method, headers: { "content-type": "application/json" }, body: JSON.stringify(payload) };
}
