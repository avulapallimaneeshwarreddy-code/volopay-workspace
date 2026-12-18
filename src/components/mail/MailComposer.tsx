"use client";
import { useState } from "react";
import { MailTabs } from "./MailTabs";

const input =
  "mt-1.5 w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none";
const btn = "rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50";

interface Result<T> {
  ok: boolean;
  data?: T;
  error?: { message: string };
}

export function MailComposer() {
  const [to, setTo] = useState("");
  const [context, setContext] = useState("");
  const [notes, setNotes] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [drafted, setDrafted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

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
          kind: "ok",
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
    <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-2">
      <section className="space-y-5">
        <MailTabs active="email" />
        <label className="block text-sm font-medium text-neutral-700">
          To
          <input
            className={input}
            type="email"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="name@company.com"
          />
        </label>
        <label className="block text-sm font-medium text-neutral-700">
          Context (what is this email about?)
          <textarea className={input} rows={5} value={context} onChange={(e) => setContext(e.target.value)} />
        </label>
        <label className="block text-sm font-medium text-neutral-700">
          Notes (tone, ask, anything to include)
          <textarea className={input} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
        <label className="block text-sm font-medium text-neutral-700">
          Attachments
          <input className={input} type="file" multiple onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
        </label>
        <button className={`${btn} bg-neutral-900 text-white`} disabled={busy || !context.trim()} onClick={draft}>
          {busy ? "Working…" : "Draft with AI"}
        </button>
      </section>
      <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="text-base font-semibold text-neutral-900">Preview</h2>
        {drafted ? (
          <>
            <input
              className={input}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              aria-label="Subject"
            />
            <textarea
              className={input}
              rows={14}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              aria-label="Body"
            />
            {files.length > 0 && (
              <p className="text-xs text-neutral-500">Attached: {files.map((f) => f.name).join(", ")}</p>
            )}
            <button
              className={`${btn} bg-blue-600 text-white`}
              disabled={busy || !to || !subject || !body}
              onClick={send}
            >
              Send
            </button>
          </>
        ) : (
          <p className="text-sm text-neutral-400">Your draft will appear here for review before sending.</p>
        )}
        {msg && <p className={`text-sm ${msg.kind === "ok" ? "text-green-700" : "text-red-600"}`}>{msg.text}</p>}
      </section>
    </div>
  );
}
