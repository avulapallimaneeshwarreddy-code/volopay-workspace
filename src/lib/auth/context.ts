import { cookies } from "next/headers";
import type { AuthContext } from "@/contracts";
import { FIXTURE_USERS } from "./fixtures";

/**
 * Resolve the caller. AUTH_MODE=fixture (local/CI only) reads a `fixture_user` cookie;
 * AUTH_MODE=supabase (default in staging) is implemented by the Supabase teammate in ./supabase.ts.
 * Every server route MUST call this first and never trust client-sent identity.
 */
export async function getAuthContext(): Promise<AuthContext | null> {
  if (process.env.AUTH_MODE === "fixture") {
    const key = (await cookies()).get("fixture_user")?.value ?? "";
    return FIXTURE_USERS[key] ?? null;
  }
  const mod = await import("./supabase");
  return mod.getSupabaseAuthContext();
}
