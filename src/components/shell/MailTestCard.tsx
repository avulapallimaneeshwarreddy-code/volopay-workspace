"use client";
import { useState } from "react";
import { Button, Card, Field, TextInput } from "@/components/ui/primitives";

/** Sends one test message through the configured mail provider (server enforces the hourly rate limit). */
export function MailTestCard() {
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const send = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/mail/test", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ to }),
      });
      const j = await res.json();
      setMsg(
        j.ok
          ? { ok: true, text: "Test email accepted by the mail provider. Check the inbox to confirm delivery." }
          : { ok: false, text: j.error?.message ?? "Send failed" },
      );
    } catch {
      setMsg({ ok: false, text: "Network error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <h2 className="mb-2 text-xl font-semibold tracking-[-0.025em]">Email test</h2>
      <p className="mb-5 text-sm text-muted">
        Sends one short test message. Works only when live email is configured. The hourly sending limit still applies.
      </p>
      <Field id="mt-to" label="Send test to">
        <TextInput id="mt-to" type="email" value={to} onChange={(e) => setTo(e.target.value)} />
      </Field>
      <div className="mt-5 flex items-center gap-3">
        <Button disabled={busy || !to.includes("@")} onClick={send}>
          {busy ? "Sending..." : "Send test email"}
        </Button>
        {msg ? (
          <span role="status" className={msg.ok ? "text-sm text-green-800" : "text-sm text-red-800"}>
            {msg.text}
          </span>
        ) : null}
      </div>
    </Card>
  );
}
