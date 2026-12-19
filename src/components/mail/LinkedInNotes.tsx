"use client";
import { useEffect, useState } from "react";
import { MailTabs } from "./MailTabs";
import { Banner, Card, Field, ghostBtn, inputCls, PageShell, primaryBtn } from "./ui";
import { DEFAULT_TEMPLATE, type Profile } from "@/app/mail/_lib/profile";
import { DEFAULT_REPLY_TEMPLATE } from "@/app/mail/_lib/replyTemplate";

const TPL_KEY = "hercules.linkedin.replyTemplates"; // legacy device-only copy, migrated to the account on load
const SEL_KEY = "hercules.linkedin.replyTemplateSel";
const DEFAULT_ID = "default";
interface ReplyTpl {
  id: string;
  name: string;
  body: string;
}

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
  const [out, setOut] = useState<{
    personName: string;
    stage: string;
    theirReply: string;
    reply: string;
    why: string;
  } | null>(null);
  const [tpls, setTpls] = useState<ReplyTpl[]>([]);
  const [tplId, setTplId] = useState(DEFAULT_ID);
  const [draftText, setDraftText] = useState<string | null>(null);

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

  async function api<T>(method: string, body?: unknown, query = ""): Promise<T | null> {
    try {
      const res = await fetch(`/api/mail/templates${query}`, {
        method,
        ...(body ? { headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}),
      });
      const j = (await res.json()) as Result<T>;
      if (!j.ok || !j.data) throw new Error(j.error?.message ?? "Failed");
      return j.data;
    } catch (e) {
      setMsg((e as Error).message);
      return null;
    }
  }

  async function loadTemplates() {
    let list = (await api<ReplyTpl[]>("GET")) ?? [];
    // One-time move of templates saved on this device into the account.
    try {
      const old = JSON.parse(localStorage.getItem(TPL_KEY) ?? "null") as {
        list: { name: string; text: string }[];
      } | null;
      if (old?.list?.length && !list.length) {
        for (const t of old.list) await api("POST", { name: t.name, body: t.text });
        list = (await api<ReplyTpl[]>("GET")) ?? [];
      }
      if (old) localStorage.removeItem(TPL_KEY);
    } catch {}
    setTpls(list);
    const sel = localStorage.getItem(SEL_KEY);
    if (sel && list.some((t) => t.id === sel)) setTplId(sel);
  }

  /* eslint-disable react-hooks/set-state-in-effect -- load the account's templates once */
  useEffect(() => {
    void loadTemplates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const current = tpls.find((t) => t.id === tplId);
  const tplText = draftText ?? (current ? current.body : DEFAULT_REPLY_TEMPLATE);
  function pick(id: string) {
    setTplId(id);
    setDraftText(null);
    localStorage.setItem(SEL_KEY, id);
  }
  async function newTpl() {
    const name = window.prompt("Name this template");
    if (!name?.trim()) return;
    const t = await api<ReplyTpl>("POST", { name: name.trim(), body: tplText });
    if (!t) return;
    setTpls([...tpls, t]);
    pick(t.id);
    setMsg("Template saved to your account.");
  }
  async function saveTpl() {
    if (!current || draftText === null) return;
    if (!(await api("PUT", { id: current.id, name: current.name, body: draftText }))) return;
    setTpls(tpls.map((t) => (t.id === current.id ? { ...t, body: draftText } : t)));
    setDraftText(null);
    setMsg("Template saved to your account.");
  }
  async function deleteTpl() {
    if (!current || !(await api("DELETE", undefined, `?id=${current.id}`))) return;
    setTpls(tpls.filter((t) => t.id !== current.id));
    pick(DEFAULT_ID);
  }

  async function fromScreens() {
    const fd = new FormData();
    fd.set("senderName", sender.name);
    fd.set("template", tplText);
    shots.forEach((f) => fd.append("images", f));
    const r = await call<NonNullable<typeof out>>("/api/mail/screens", { method: "POST", body: fd });
    if (r) setOut(r);
  }

  const set = (k: keyof Profile) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setProfile({ ...profile, [k]: e.target.value });

  return (
    <PageShell title="LinkedIn note" tabs={<MailTabs active="linkedin" />}>
      <Card title="Reply from screenshots">
        <Field
          label="Screenshots"
          hint="A profile or the conversation. Hercules works out the stage and writes the reply."
        >
          <input
            className={`${inputCls} file:mr-3 file:rounded-lg file:border-0 file:bg-black/[0.06] file:px-3 file:py-1.5 file:text-sm`}
            type="file"
            accept="image/*"
            multiple
            data-testid="screens-input"
            onChange={(e) => setShots(Array.from(e.target.files ?? []))}
          />
        </Field>
        <div>
          <button className={primaryBtn} disabled={busy || !shots.length} onClick={fromScreens}>
            {busy ? "Reading…" : "Write my reply"}
          </button>
        </div>
        {out && (
          <div className="grid gap-4">
            <p className="text-xs text-muted">
              {out.personName && `${out.personName} · `}
              {out.stage}
              {out.why && ` · ${out.why}`}
            </p>
            {out.theirReply && <Banner kind="info">They said: {out.theirReply}</Banner>}
            <textarea
              className={inputCls}
              rows={8}
              aria-label="Reply"
              value={out.reply}
              onChange={(e) => setOut({ ...out, reply: e.target.value })}
            />
            <div>
              <button className={ghostBtn} onClick={() => navigator.clipboard.writeText(out.reply)}>
                Copy reply
              </button>
            </div>
          </div>
        )}
        <div className="grid gap-3 border-t border-black/10 pt-4">
          <Field label="Reply template" hint="Saved to your account. Replies follow the template you pick.">
            <select
              className={inputCls}
              value={tplId}
              onChange={(e) => pick(e.target.value)}
              aria-label="Reply template"
            >
              <option value={DEFAULT_ID}>Default (from team conversations)</option>
              {tpls.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </Field>
          <textarea
            className={inputCls}
            rows={10}
            aria-label="Template text"
            value={tplText}
            readOnly={!current}
            onChange={(e) => setDraftText(e.target.value)}
          />
          <div className="flex gap-2">
            <button className={ghostBtn} onClick={newTpl}>
              {current ? "Save as new template" : "Customise as new template"}
            </button>
            {current && draftText !== null && (
              <button className={ghostBtn} onClick={saveTpl}>
                Save changes
              </button>
            )}
            {current && (
              <button className={ghostBtn} onClick={deleteTpl}>
                Delete template
              </button>
            )}
          </div>
        </div>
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
