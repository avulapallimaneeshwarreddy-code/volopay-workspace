"use client";
import { useEffect, useRef, useState } from "react";
import { MailTabs } from "./MailTabs";
import { Banner, Card, ghostBtn, inputCls, PageShell, primaryBtn } from "./ui";
import { DEFAULT_REPLY_TEMPLATE } from "@/app/mail/_lib/replyTemplate";

const SEL_KEY = "hercules.linkedin.replyTemplateSel";
const DEFAULT_ID = "default";
interface Tpl {
  id: string;
  name: string;
  body: string;
}
interface Out {
  personName: string;
  stage: string;
  theirReply: string;
  reply: string;
  why: string;
}
interface Result<T> {
  ok: boolean;
  data?: T;
  error?: { message: string };
}

/** Shrinks a screenshot to a JPEG of at most 1600px so uploads stay small and fast. */
async function shrink(file: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext("2d")?.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.85));
    return blob ? new File([blob], "screenshot.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

async function api<T>(method: string, body?: unknown, query = ""): Promise<T> {
  const res = await fetch(`/api/mail/templates${query}`, {
    method,
    ...(body ? { headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}),
  });
  const j = (await res.json()) as Result<T>;
  if (!j.ok || !j.data) throw new Error(j.error?.message ?? "Failed");
  return j.data;
}

export function LinkedInNotes() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [out, setOut] = useState<Out | null>(null);
  const [copied, setCopied] = useState(false);
  const [tpls, setTpls] = useState<Tpl[]>([]);
  const [tplId, setTplId] = useState(DEFAULT_ID);
  const [draft, setDraft] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const current = tpls.find((t) => t.id === tplId);
  const tplText = draft ?? current?.body ?? DEFAULT_REPLY_TEMPLATE;

  /* eslint-disable react-hooks/set-state-in-effect -- load the account's templates once */
  useEffect(() => {
    void (async () => {
      try {
        const list = await api<Tpl[]>("GET");
        setTpls(list);
        const sel = localStorage.getItem(SEL_KEY);
        if (sel && list.some((t) => t.id === sel)) setTplId(sel);
      } catch {
        /* templates are optional; the default still works */
      }
    })();
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  async function run(files: File[]) {
    const imgs = files.filter((f) => f.type.startsWith("image/")).slice(0, 4);
    if (!imgs.length) return;
    setBusy(true);
    setMsg("");
    setOut(null);
    try {
      const fd = new FormData();
      fd.set("template", tplText);
      for (const f of imgs) fd.append("images", await shrink(f));
      const j = (await (await fetch("/api/mail/screens", { method: "POST", body: fd })).json()) as Result<Out>;
      if (!j.ok || !j.data) throw new Error(j.error?.message ?? "Failed");
      setOut(j.data);
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function pick(id: string) {
    setTplId(id);
    setDraft(null);
    localStorage.setItem(SEL_KEY, id);
  }
  async function guard(fn: () => Promise<void>) {
    try {
      await fn();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }
  const saveAsNew = () =>
    guard(async () => {
      const name = window.prompt("Name this template");
      if (!name?.trim()) return;
      const t = await api<Tpl>("POST", { name: name.trim(), body: tplText });
      setTpls([...tpls, t]);
      pick(t.id);
    });
  const saveChanges = () =>
    guard(async () => {
      if (!current || draft === null) return;
      await api("PUT", { id: current.id, name: current.name, body: draft });
      setTpls(tpls.map((t) => (t.id === current.id ? { ...t, body: draft } : t)));
      setDraft(null);
    });
  const remove = () =>
    guard(async () => {
      if (!current) return;
      await api("DELETE", undefined, `?id=${current.id}`);
      setTpls(tpls.filter((t) => t.id !== current.id));
      pick(DEFAULT_ID);
    });

  return (
    <PageShell title="LinkedIn reply" tabs={<MailTabs active="linkedin" />}>
      <Card title="Drop a screenshot, get the reply">
        <div
          data-testid="screens-drop"
          tabIndex={0}
          role="button"
          aria-label="Add screenshots"
          onClick={() => input.current?.click()}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void run(Array.from(e.dataTransfer.files));
          }}
          onPaste={(e) => void run(Array.from(e.clipboardData.files))}
          className="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-black/30 bg-white px-6 text-center text-sm text-muted hover:border-black/60 focus:outline-none focus:ring-4 focus:ring-brand-indigo/20"
        >
          <span className="text-base font-semibold text-[#1d1d1f]">
            {busy ? "Reading your screenshot…" : "Drop, paste or click to add a screenshot"}
          </span>
          <span>A profile or a conversation. The reply is written as soon as it is added.</span>
        </div>
        <input
          ref={input}
          hidden
          type="file"
          accept="image/*"
          multiple
          data-testid="screens-input"
          onChange={(e) => {
            void run(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        {msg && <Banner kind="info">{msg}</Banner>}
        {out && (
          <div className="grid gap-3">
            <p className="text-xs text-muted">
              {[out.personName, out.stage].filter(Boolean).join(" · ")}
              {out.why && ` — ${out.why}`}
            </p>
            {out.theirReply && <Banner kind="ok">They said: {out.theirReply}</Banner>}
            <textarea
              className={inputCls}
              rows={7}
              aria-label="Reply"
              value={out.reply}
              onChange={(e) => setOut({ ...out, reply: e.target.value })}
            />
            <div>
              <button
                className={primaryBtn}
                onClick={() => {
                  void navigator.clipboard.writeText(out.reply);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
              >
                {copied ? "Copied" : "Copy reply"}
              </button>
            </div>
          </div>
        )}
        <details className="rounded-2xl bg-white/60 px-4 py-3 text-sm">
          <summary className="cursor-pointer font-semibold text-[#1d1d1f]">
            Reply style (optional){current ? ` · ${current.name}` : ""}
          </summary>
          <div className="mt-3 grid gap-3">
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
            <textarea
              className={inputCls}
              rows={9}
              aria-label="Template text"
              value={tplText}
              readOnly={!current}
              onChange={(e) => setDraft(e.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              <button className={ghostBtn} onClick={saveAsNew}>
                {current ? "Save as new template" : "Customise as new template"}
              </button>
              {current && draft !== null && (
                <button className={ghostBtn} onClick={saveChanges}>
                  Save changes
                </button>
              )}
              {current && (
                <button className={ghostBtn} onClick={remove}>
                  Delete template
                </button>
              )}
            </div>
          </div>
        </details>
      </Card>
    </PageShell>
  );
}
