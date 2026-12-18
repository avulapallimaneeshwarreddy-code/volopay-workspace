"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FIXTURE_USER_OPTIONS, IS_FIXTURE_AUTH, setFixtureUser } from "@/components/lib/user";
import { Button, Card, ErrorNote, Field, TextInput } from "@/components/ui/primitives";
import { createClient } from "@/lib/supabase/client";

/** Synthetic demo accounts seeded in the staging project; not real people. */
const DEMO_PASSWORD = "volopay-test-1234";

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

function PasswordForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: err } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    if (err) {
      setError(err.message);
      setBusy(false);
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <>
      <p className="mb-10 text-center text-base text-white/70">Sign in with your work email and password.</p>
      <Card className="glass-dark">
        <form onSubmit={submit} className="flex flex-col gap-5 login-form">
          <Field id="email" label="Email">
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
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          {error ? <ErrorNote message={error} /> : null}
          <Button type="submit" disabled={busy}>
            {busy ? "Signing in" : "Sign in"}
          </Button>
        </form>
      </Card>
      <Card className="glass-dark mt-5">
        <h2 className="mb-2 text-sm font-semibold text-white">Demo accounts (synthetic)</h2>
        <ul className="flex flex-col gap-2">
          {FIXTURE_USER_OPTIONS.map((u) => (
            <li key={u.key} className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-white">{u.email}</p>
                <p className="text-xs text-white/65">Synthetic: {u.teams.join(", ")}</p>
              </div>
              <Button
                variant="secondary"
                onClick={() => {
                  setEmail(u.email);
                  setPassword(DEMO_PASSWORD);
                  setError(null);
                }}
              >
                Fill
              </Button>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
