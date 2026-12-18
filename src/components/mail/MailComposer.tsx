"use client";
import { useState } from "react";
import { useStatus } from "@/components/lib/status";
import { MailTabs } from "./MailTabs";
import { Banner, Card, Field, inputCls, PageShell, primaryBtn } from "./ui";

interface Result<T> {
  ok: boolean;
  data?: T;
  error?: { message: string };
}

export function MailComposer() {
  const testMode = useStatus()?.mailProvider === "test_sink";
  const [to, setTo] = useState("");
  const [context, setContext] = useState("");
  const [notes, setNotes] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [drafted, setDrafted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err" | "info"; text: string } | null>(null);

  async function draft() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/mail/draft", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ to, context, notes, attachmentNames: files.map((f) => f.name) }),
      });
      const j = (await res.json()) as Result<{ subject: string; body: string; source: string; aiError?: string }>;
      if (!j.ok || !j.data) throw new Error(j.error?.message ?? "Draft failed");
      setSubject(j.data.subject);
      setBody(j.data.body);
      setDrafted(true);
      if (j.data.source === "template")
        setMsg({
          kind: "info",
          text: `AI is unavailable (${j.data.aiError ?? "unknown"}); used a basic template. Edit below.`,
        });
    } catch (e) {
      setMsg({ kind: "err", text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function send() {
    if (!confirm(`Send this email to ${to}?`)) return;
    setBusy(true);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.set("to", to);
      fd.set("subject", subject);
      fd.set("body", body);
      files.forEach((f) => fd.append("files", f));
      const j = (await (await fetch("/api/mail/send", { method: "POST", body: fd })).json()) as Result<unknown>;
      if (!j.ok) throw new Error(j.error?.message ?? "Send failed");
      setMsg({ kind: "ok", text: `Sent to ${to}.` });
      setDrafted(false);
    } catch (e) {
      setMsg({ kind: "err", text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell title="Mail" tabs={<MailTabs active="email" />}>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card title="Compose">
          <Field label="To">
            <input
              className={inputCls}
              type="email"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="name@company.com"
            />
          </Field>
          <Field label="Context" hint="What is this email about?">
            <textarea
              className={inputCls}
              rows={5}
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="e.g. Intro to Volopay AR automation for a finance advisory firm"
            />
          </Field>
          <Field label="Notes" hint="Tone, the ask, anything to include">
            <textarea className={inputCls} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
          <Field label="Attachments">
            <input
              className={`${inputCls} file:mr-3 file:rounded-lg file:border-0 file:bg-black/[0.06] file:px-3 file:py-1.5 file:text-sm`}
              type="file"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
            />
          </Field>
          <button className={primaryBtn} disabled={busy || !context.trim()} onClick={draft}>
            {busy ? "Working…" : drafted ? "Redraft with AI" : "Draft with AI"}
          </button>
        </Card>
        <Card title="Preview">
          {drafted ? (
            <>
              <Field label="Subject">
                <input className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)} />
              </Field>
              <Field label="Message">
                <textarea className={inputCls} rows={14} value={body} onChange={(e) => setBody(e.target.value)} />
              </Field>
              {files.length > 0 && (
                <p className="text-xs text-muted">Attached: {files.map((f) => f.name).join(", ")}</p>
              )}
              <div className="flex items-center justify-between gap-3">
                <span className="truncate text-sm text-muted">To: {to || "add a recipient"}</span>
                <button className={primaryBtn} disabled={busy || !to || !subject || !body} onClick={send}>
                  {testMode ? "Send email (test sink, not delivered)" : "Send email"}
                </button>
              </div>
            </>
          ) : (
            <p className="rounded-3xl border-2 border-dashed border-black/20 bg-white px-4 py-12 text-center text-sm text-muted">
              Your draft will appear here for review before sending.
            </p>
          )}
          {msg && <Banner kind={msg.kind}>{msg.text}</Banner>}
        </Card>
      </div>
    </PageShell>
  );
}
