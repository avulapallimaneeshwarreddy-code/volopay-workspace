import { fail } from "@/lib/api";
import { AdminError } from "./types";

export async function adminGuard(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof AdminError) return fail(e.code, e.message);
    console.error("admin route error", e);
    return fail("internal", "Unexpected error");
  }
}
