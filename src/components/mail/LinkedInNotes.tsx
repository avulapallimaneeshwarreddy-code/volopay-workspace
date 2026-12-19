"use client";
import { useEffect, useState } from "react";
import { MailTabs } from "./MailTabs";
import { Banner, Card, Field, ghostBtn, inputCls, PageShell, primaryBtn } from "./ui";
import { DEFAULT_TEMPLATE, type Profile } from "@/app/mail/_lib/profile";

const KEY = "hercules.linkedin.template";
interface Result<T> {
  ok: boolean;
  data?: T;
  error?: { message: string };
}
const empty: Profile = { name: "", company: "", role: "", highlights: "" };

export function LinkedInNotes() {
  const [template, setTemplate] = useState(DEFAULT_TEMPLATE);
  const [sender, setSender] = useState({ name: "", role: "" });
  const [images, setImages] = useState<File[]>([]);
  const [text, setText] = useState("");
  const [profile, setProfile] = useState<Profile>(empty);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [shots, setShots] = useState<File[]>([]);
  const [hint, setHint] = useState("");
  const [out, setOut] = useState<{ personName: string; theirReply: string; initial: string; followUp: string } | null>(
    null,
  );

  /* eslint-disable react-hooks/set-state-in-effect -- one-time load from localStorage */
  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    if (saved) setTemplate(saved);
    const s = localStorage.getItem(`${KEY}.sender`);
    if (s) setSender(JSON.parse(s) as { name: string; role: string });
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  function saveTemplate() {
    localStorage.setItem(KEY, template);
    localStorage.setItem(`${KEY}.sender`, JSON.stringify(sender));
    setMsg("Template saved on this device.");
  }

  async function call<T>(url: string, init: RequestInit): Promise<T | null> {
    setBusy(true);
    setMsg("");
    try {
      const j = (await (await fetch(url, init)).json()) as Result<T>;
      if (!j.ok || !j.data) throw new Error(j.error?.message ?? "Failed");
      return j.data;
    } catch (e) {
      setMsg((e as Error).message);
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function read() {
    const fd = new FormData();
    fd.set("text", text);
    images.forEach((f) => fd.append("images", f));
    const p = await call<Profile>("/api/mail/profile", { method: "POST", body: fd });
    if (p) setProfile(p);
  }

  async function generate() {
    const r = await call<{ note: string; source: string }>("/api/mail/note", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ template, profile, senderName: sender.name, senderRole: sender.role }),
    });
    if (r) {
      setNote(r.note);
      if (r.source === "template") setMsg("AI unavailable; filled the template directly.");
    }
  }

  async function fromScreens() {
    const fd = new FormData();
    fd.set("hint", hint);
    fd.set("senderName", sender.name);
    shots.forEach((f) => fd.append("images", f));
    const r = await call<NonNullable<typeof out>>("/api/mail/screens", { method: "POST", body: fd });
    if (r) setOut(r);
  }

  const set = (k: keyof Profile) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setProfile({ ...profile, [k]: e.target.value });

  return (
    <PageShell title="LinkedIn note" tabs={<MailTabs active="linkedin" />}>
      <Card title="From screenshots">
        <Field label="Screenshots" hint="A profile and/or the conversation, up to 4 images">
          <input
            className={`${inputCls} file:mr-3 file:rounded-lg file:border-0 file:bg-black/[0.06] file:px-3 file:py-1.5 file:text-sm`}
            type="file"
            accept="image/*"
            multiple
            data-testid="screens-input"
            onChange={(e) => setShots(Array.from(e.target.files ?? []))}
          />
        </Field>
        <Field label="Anything to add (optional)">
          <input className={inputCls} value={hint} onChange={(e) => setHint(e.target.value)} />
        </Field>
        <div>
          <button className={primaryBtn} disabled={busy || !shots.length} onClick={fromScreens}>
            {busy ? "Reading…" : "Write messages from screenshots"}
          </button>
        </div>
        {out && (
          <div className="grid gap-4">
            {out.theirReply && <Banner kind="info">They replied: {out.theirReply}</Banner>}
            <Field label={`Initial message${out.personName ? ` to ${out.personName}` : ""}`}>
              <textarea
                className={inputCls}
                rows={8}
                value={out.initial}
                onChange={(e) => setOut({ ...out, initial: e.target.value })}
              />
            </Field>
            <button className={ghostBtn} onClick={() => navigator.clipboard.writeText(out.initial)}>
              Copy initial message
            </button>
            <Field label={out.theirReply ? "Follow-up replying to them" : "Follow-up if they do not reply"}>
              <textarea
                className={inputCls}
                rows={7}
                value={out.followUp}
                onChange={(e) => setOut({ ...out, followUp: e.target.value })}
              />
            </Field>
            <button className={ghostBtn} onClick={() => navigator.clipboard.writeText(out.followUp)}>
              Copy follow-up
            </button>
          </div>
        )}
      </Card>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card title="1. Profile">
          <Field label="Screenshots" hint="Experience and title card">
            <input
              className={`${inputCls} file:mr-3 file:rounded-lg file:border-0 file:bg-black/[0.06] file:px-3 file:py-1.5 file:text-sm`}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setImages(Array.from(e.target.files ?? []))}
            />
          </Field>
          <Field label="Or paste profile text">
            <textarea className={inputCls} rows={3} value={text} onChange={(e) => setText(e.target.value)} />
          </Field>
          <button className={ghostBtn} disabled={busy || (!images.length && !text.trim())} onClick={read}>
            {busy ? "Reading…" : "Read profile"}
          </button>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name">
              <input className={inputCls} value={profile.name} onChange={set("name")} />
            </Field>
            <Field label="Company">
              <input className={inputCls} value={profile.company} onChange={set("company")} />
            </Field>
            <Field label="Role">
              <input className={inputCls} value={profile.role} onChange={set("role")} />
            </Field>
            <Field label="Highlight">
              <input className={inputCls} value={profile.highlights} onChange={set("highlights")} />
            </Field>
          </div>
        </Card>
        <Card title="2. Your template">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Your name">
              <input
                className={inputCls}
                value={sender.name}
                onChange={(e) => setSender({ ...sender, name: e.target.value })}
              />
            </Field>
            <Field label="Your role">
              <input
                className={inputCls}
                value={sender.role}
                onChange={(e) => setSender({ ...sender, role: e.target.value })}
              />
            </Field>
          </div>
          <Field label="Template" hint="Saved on this device">
            <textarea className={inputCls} rows={11} value={template} onChange={(e) => setTemplate(e.target.value)} />
          </Field>
          <p className="text-xs text-muted">
            Placeholders: {"{first_name} {company} {role} {highlight} {sender_name} {sender_role}"}
          </p>
          <button className={ghostBtn} onClick={saveTemplate}>
            Save template
          </button>
        </Card>
      </div>
      <Card title="3. Your note">
        <div>
          <button className={primaryBtn} disabled={busy || !profile.name} onClick={generate}>
            {busy ? "Working…" : "Generate note"}
          </button>
        </div>
        {note && (
          <>
            <textarea className={inputCls} rows={10} value={note} onChange={(e) => setNote(e.target.value)} />
            <button className={ghostBtn} onClick={() => navigator.clipboard.writeText(note)}>
              Copy note
            </button>
          </>
        )}
        {msg && <Banner kind="info">{msg}</Banner>}
      </Card>
    </PageShell>
  );
}
