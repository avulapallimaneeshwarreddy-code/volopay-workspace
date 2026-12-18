"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FIXTURE_USER_OPTIONS, IS_FIXTURE_AUTH, setFixtureUser } from "@/components/lib/user";
import { Button, Card, ErrorNote, Field, TextInput } from "@/components/ui/primitives";
import { createClient } from "@/lib/supabase/client";

export function LoginPanel() {
  return (
    <div className="dark-ground relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-16">
      <div className="animate-rise w-full max-w-md">
        <p className="brand-gradient-text mb-4 text-center text-sm font-semibold uppercase tracking-[0.2em]">
          Hercules
        </p>
        <h1 className="mb-3 text-center text-4xl font-semibold leading-[1.08] tracking-[-0.035em] text-white md:text-5xl">
          Sign in to Hercules
        </h1>
        {IS_FIXTURE_AUTH ? <FixturePicker /> : <PasswordForm />}
      </div>
    </div>
  );
}

function FixturePicker() {
  const router = useRouter();
  return (
    <>
      <p className="mb-10 text-center text-base text-white/70">Local fixture mode: choose a test user.</p>
      <Card className="glass-dark">
        <ul className="flex flex-col gap-3">
          {FIXTURE_USER_OPTIONS.map((u) => (
            <li key={u.key} className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-white">{u.label}</p>
                <p className="text-xs text-white/65">Teams: {u.teams.join(", ")}</p>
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
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const googleOn = process.env.NEXT_PUBLIC_GOOGLE_AUTH === "1";

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const addr = email.trim().toLowerCase();
    if (!addr.endsWith(`@${DOMAIN}`)) {
      setError(`Use your @${DOMAIN} work email.`);
      return;
    }
    setBusy(true);
    const supabase = createClient();
    if (mode === "signup") {
      const { error: err } = await supabase.auth.signUp({
        email: addr,
        password,
        options: { emailRedirectTo: `${window.location.origin}/` },
      });
      setBusy(false);
      if (err) return setError(err.message);
      return setNotice("Check your inbox for a confirmation link, then sign in.");
    }
    const { error: err } = await supabase.auth.signInWithPassword({ email: addr, password });
    if (err) {
      setError(err.message);
      setBusy(false);
      return;
    }
    router.push("/");
    router.refresh();
  }

  async function google() {
    await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/`, queryParams: { hd: DOMAIN } },
    });
  }

  return (
    <>
      <p className="mb-10 text-center text-base text-white/70">
        Hercules is for Volopay staff. Use your @{DOMAIN} email.
      </p>
      <Card className="glass-dark">
        <form onSubmit={submit} className="flex flex-col gap-5 login-form">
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
          <Field id="password" label="Password">
            <TextInput
              id="password"
              type="password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          {error ? <ErrorNote message={error} /> : null}
          {notice ? (
            <p role="status" className="text-sm text-white">
              {notice}
            </p>
          ) : null}
          <Button type="submit" disabled={busy}>
            {busy ? "Please wait" : mode === "signup" ? "Create account" : "Sign in"}
          </Button>
          {googleOn ? (
            <Button type="button" variant="secondary" onClick={google}>
              Continue with Google
            </Button>
          ) : null}
          <button
            type="button"
            className="text-sm text-white/70 underline"
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setError(null);
              setNotice(null);
            }}
          >
            {mode === "signin" ? "First time? Create an account" : "Have an account? Sign in"}
          </button>
        </form>
      </Card>
    </>
  );
}
