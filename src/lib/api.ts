import { NextResponse } from "next/server";
import type { ApiErrorCode, ApiResult } from "@/contracts";

const STATUS: Record<ApiErrorCode, number> = {
  unauthenticated: 401,
  forbidden: 403,
  not_found: 404,
  validation: 400,
  conflict: 409,
  provider_error: 502,
  send_uncertain: 202,
  internal: 500,
};
export function ok<T>(data: T): NextResponse<ApiResult<T>> {
  return NextResponse.json({ ok: true, data });
}
export function fail(code: ApiErrorCode, message: string, details?: unknown): NextResponse<ApiResult<never>> {
  return NextResponse.json({ ok: false, error: { code, message, details } }, { status: STATUS[code] });
}
