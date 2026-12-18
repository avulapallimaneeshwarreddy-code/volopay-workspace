"use client";
import { useRef, useState } from "react";
import { ASSET_STATES, type Library } from "@/contracts";
import { uploadAsset } from "@/components/lib/client";
import { Button, Card, ErrorNote, Field, Select, TextArea, TextInput } from "@/components/ui/primitives";
import { noteTag } from "./assetMeta";

export function AssetUpload({ library, onUploaded }: { library: Library; onUploaded: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [tags, setTags] = useState("");
  const [note, setNote] = useState("");
  const [product, setProduct] = useState("");
  const [publishState, setPublishState] = useState<string>("live");
  const [external, setExternal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) return setMsg({ ok: false, text: "Choose a file to upload." });
    setBusy(true);
    setMsg(undefined);
    const res = await uploadAsset(file, {
      title,
      library,
      tags: [tags, noteTag(note)].filter(Boolean).join(","),
      product,
      publishState,
      approvedForExternal: external,
    });
    setBusy(false);
    if (!res.ok) return setMsg({ ok: false, text: res.error.message });
    setMsg({ ok: true, text: `Uploaded ${res.data.title}.` });
    setTitle("");
    setTags("");
    setNote("");
    if (fileRef.current) fileRef.current.value = "";
    onUploaded();
  };

  return (
    <Card>
      <form onSubmit={submit} className="grid gap-5 md:grid-cols-2">
        <h2 className="text-xl font-semibold tracking-tight text-ink md:col-span-2">Upload to this library</h2>
        <Field id="up-file" label="File">
          <input
            id="up-file"
            ref={fileRef}
            type="file"
            className="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-black/[0.06] file:px-4 file:py-2 file:text-sm file:font-medium hover:file:bg-black/10"
          />
        </Field>
        <Field id="up-title" label="Title" hint="Defaults to the file name">
          <TextInput id="up-title" value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <div className="md:col-span-2">
          <Field id="up-note" label="Description" hint="Optional, one or two lines">
            <TextArea id="up-note" rows={2} maxLength={160} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>
        <details className="md:col-span-2">
          <summary className="cursor-pointer text-sm font-medium text-muted">More options</summary>
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            <Field id="up-tags" label="Tags" hint="Comma separated">
              <TextInput id="up-tags" value={tags} onChange={(e) => setTags(e.target.value)} />
            </Field>
            <Field id="up-product" label="Product">
              <TextInput id="up-product" value={product} onChange={(e) => setProduct(e.target.value)} />
            </Field>
            <Field id="up-state" label="Publish state">
              <Select id="up-state" value={publishState} onChange={(e) => setPublishState(e.target.value)}>
                {ASSET_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </Field>
            <label className="flex items-center gap-2 self-end text-sm">
              <input type="checkbox" checked={external} onChange={(e) => setExternal(e.target.checked)} />
              Approved for external sharing
            </label>
          </div>
        </details>
        <div className="flex items-center gap-3 md:col-span-2">
          <Button type="submit" disabled={busy}>
            {busy ? "Uploading..." : "Upload"}
          </Button>
          {msg ? (
            msg.ok ? (
              <span role="status" className="text-sm text-green-800">
                {msg.text}
              </span>
            ) : (
              <ErrorNote message={msg.text} />
            )
          ) : null}
        </div>
      </form>
    </Card>
  );
}
