import { connection } from "next/server";
import { ok } from "@/lib/api";

/** Non-secret runtime mode flags so the UI can label test mode. Public by design. */
export async function GET() {
  await connection(); // read env per request, not at build time
  return ok({
    mailProvider: process.env.MAIL_PROVIDER === "smtp" ? "smtp" : "test_sink",
    authMode: process.env.AUTH_MODE === "fixture" ? "fixture" : "supabase",
    contactSource: process.env.CONTACT_SOURCE === "live" ? "live" : "seed",
  });
}
