import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { directPassword, isWorkEmail } from "@/lib/auth/direct";

/** Signs in any @volopay.co address directly (no email link). The domain rule is also enforced in the database. */
export async function POST(req: Request) {
  const secret = process.env.DIRECT_LOGIN_SECRET;
  const body = (await req.json().catch(() => ({}))) as { email?: unknown };
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!isWorkEmail(email))
    return NextResponse.json({ ok: false, error: "Use your @volopay.co work email." }, { status: 400 });
  if (!secret) return NextResponse.json({ ok: false, error: "Direct sign-in is not configured." }, { status: 500 });
  const password = directPassword(email, secret);
  const supabase = await createClient();
  const ensured = await supabase.rpc(
    "hercules_ensure_user" as never,
    {
      p_email: email,
      p_password: password,
      p_secret: secret,
    } as never,
  );
  if (ensured.error) return NextResponse.json({ ok: false, error: "Could not create your account." }, { status: 500 });
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return NextResponse.json({ ok: false, error: "Sign-in failed. Try again." }, { status: 401 });
  return NextResponse.json({ ok: true });
}
