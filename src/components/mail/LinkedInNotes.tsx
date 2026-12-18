"use client";
import { useEffect, useState } from "react";
import { MailTabs } from "./MailTabs";
import { DEFAULT_TEMPLATE, type Profile } from "@/app/mail/_lib/profile";

const input = "w-full rounded-md border border-neutral-300 px-3 py-2 text-sm";
const btn = "rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50 bg-neutral-900 text-white";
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

  const set = (k: keyof Profile) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setProfile({ ...profile, [k]: e.target.value });

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-6">
      <MailTabs active="linkedin" />
      <div className="grid gap-6 md:grid-cols-2">
        <section className="space-y-3">
          <h2 className="text-sm font-medium">1. Profile</h2>
          <input
            className={input}
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => setImages(Array.from(e.target.files ?? []))}
          />
          <textarea
            className={input}
            rows={3}
            placeholder="Or paste profile text"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button className={btn} disabled={busy || (!images.length && !text.trim())} onClick={read}>
            Read profile
          </button>
          <input className={input} placeholder="Name" value={profile.name} onChange={set("name")} />
          <input className={input} placeholder="Company" value={profile.company} onChange={set("company")} />
          <input className={input} placeholder="Role" value={profile.role} onChange={set("role")} />
          <input
            className={input}
            placeholder="Highlight to mention"
            value={profile.highlights}
            onChange={set("highlights")}
          />
        </section>
        <section className="space-y-3">
          <h2 className="text-sm font-medium">2. Your template</h2>
          <div className="flex gap-2">
            <input
              className={input}
              placeholder="Your name"
              value={sender.name}
              onChange={(e) => setSender({ ...sender, name: e.target.value })}
            />
            <input
              className={input}
              placeholder="Your role"
              value={sender.role}
              onChange={(e) => setSender({ ...sender, role: e.target.value })}
            />
          </div>
          <textarea className={input} rows={10} value={template} onChange={(e) => setTemplate(e.target.value)} />
          <p className="text-xs text-neutral-500">
            Placeholders: {"{first_name} {company} {role} {highlight} {sender_name} {sender_role}"}
          </p>
          <button className="text-sm underline" onClick={saveTemplate}>
            Save template
          </button>
        </section>
      </div>
      <button className={btn} disabled={busy || !profile.name} onClick={generate}>
        Generate note
      </button>
      {note && (
        <div className="space-y-2">
          <textarea className={input} rows={10} value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="text-sm underline" onClick={() => navigator.clipboard.writeText(note)}>
            Copy
          </button>
        </div>
      )}
      {msg && <p className="text-sm text-neutral-600">{msg}</p>}
    </div>
  );
}
