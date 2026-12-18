import type { z } from "zod";
import { fail } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";
import type { AuthContext } from "@/contracts";
import { ServiceError } from "./types";

type Handler<S extends z.ZodType> = (ctx: AuthContext, body: z.infer<S>) => Promise<Response>;

/** Shared route wrapper: auth first, zod-validate JSON body, map ServiceError to ApiResult errors. */
export async function withBody<S extends z.ZodType>(req: Request, schema: S, handler: Handler<S>): Promise<Response> {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return fail("validation", "Body must be JSON");
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) return fail("validation", "Invalid input", parsed.error.issues);
  return guard(() => handler(ctx, parsed.data));
}

export async function guard(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof ServiceError) return fail(e.code, e.message, e.details);
    console.error("outreach route error", e);
    return fail("internal", "Unexpected error");
  }
}
