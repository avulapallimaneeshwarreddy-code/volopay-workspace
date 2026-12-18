"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FIXTURE_USER_OPTIONS, IS_FIXTURE_AUTH, setFixtureUser } from "@/components/lib/user";
import { Button, Card, ErrorNote, Field, TextInput } from "@/components/ui/primitives";
import { createClient } from "@/lib/supabase/client";

export function LoginPanel() {
  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-black p-12 md:flex">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-gradient-to-br from-brand-peach via-brand-pink to-brand-indigo opacity-60 blur-3xl" />
        <p className="brand-gradient-text relative text-2xl font-semibold tracking-[-0.03em]">Hercules</p>
        <h2 className="relative max-w-md text-5xl font-semibold leading-[1.05] tracking-[-0.04em] text-white">
          Reach the right people, faster.
        </h2>
      </div>
      <div className="flex items-center justify-center bg-white px-6 py-16">
        <div className="animate-rise w-full max-w-sm">
          <p className="brand-gradient-text mb-6 text-xl font-semibold tracking-[-0.03em] md:hidden">Hercules</p>
          <h1 className="mb-2 text-4xl font-semibold leading-[1.08] tracking-[-0.04em] text-[#1d1d1f]">Sign in</h1>
          {IS_FIXTURE_AUTH ? <FixturePicker /> : <PasswordForm />}
        </div>
      </div>
    </div>
  );
}

function FixturePicker() {
  const router = useRouter();
  return (
    <>
      <p className="mb-8 text-base text-muted">Local fixture mode: choose a test user.</p>
      <Card>
        <ul className="flex flex-col gap-3">
          {FIXTURE_USER_OPTIONS.map((u) => (
            <li key={u.key} className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#1d1d1f]">{u.label}</p>
                <p className="text-xs text-muted">Teams: {u.teams.join(", ")}</p>
              </div>
              <Button
                onClick={() => {
                  setFixtureUser(u.key);
                  router.push("/");
                }}
              >
                Continue
              </Button>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}

const DOMAIN = "volopay.co";

function PasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("error")
      ? "That sign-in link has expired or was already used. Enter your email to get a new one."
      : null,
  );
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const googleOn = process.env.NEXT_PUBLIC_GOOGLE_AUTH === "1";

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const addr = email.trim().toLowerCase();
    if (!addr.endsWith(`@${DOMAIN}`)) {
      setError(`Use your @${DOMAIN} work email.`);
      return;
    }
    setBusy(true);
    const { error: err } = await createClient().auth.signInWithOtp({
      email: addr,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback`, shouldCreateUser: true },
    });
    setBusy(false);
    if (err) return setError(err.message);
    setSent(true);
  }

  async function google() {
    await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback`, queryParams: { hd: DOMAIN } },
    });
  }

  return (
    <>
      <p className="mb-8 text-base text-muted">Enter your @{DOMAIN} work email. We will email you a sign-in link.</p>
      <Card>
        {sent ? (
          <p role="status" className="text-sm text-[#1d1d1f]">
            Check your inbox. We sent a sign-in link to {email.trim()}. Open it on this device to continue.
          </p>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-5">
            <Field id="email" label="Work email">
              <TextInput
                id="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            {error ? <ErrorNote message={error} /> : null}
            <Button type="submit" disabled={busy}>
              {busy ? "Sending link" : "Email me a sign-in link"}
            </Button>
            {googleOn ? (
              <Button type="button" variant="secondary" onClick={google}>
                Continue with Google
              </Button>
            ) : null}
          </form>
        )}
      </Card>
    </>
  );
}
