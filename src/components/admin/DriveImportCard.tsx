"use client";
import { useState } from "react";
import type { ApiResult } from "@/contracts";
import { Badge, Button, Card, ErrorNote, Field, TextArea } from "@/components/ui/primitives";
import type { PlannedFile } from "@/integrations/drive/types";

interface Result {
  source: string;
  files: PlannedFile[];
  imported: number;
}

async function post(folders: string[], dryRun: boolean): Promise<ApiResult<Result>> {
  try {
    const res = await fetch("/api/admin/drive-import", {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ folders, dryRun }),
    });
    return (await res.json()) as ApiResult<Result>;
  } catch {
    return { ok: false, error: { code: "internal", message: "Network error" } };
  }
}

interface IndexResult {
  indexed: number;
  remaining: number;
  failed: string[];
  failedIds: string[];
}

/** Runs the extraction in batches until every imported Drive file has its text stored. */
async function indexAll(onProgress: (msg: string) => void): Promise<string> {
  let total = 0;
  const failed: string[] = [];
  const skip: string[] = [];
  for (let round = 0; round < 40; round++) {
    const res = await fetch("/api/admin/drive-index", {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ skip }),
    }).catch(() => null);
    const j = (await res?.json().catch(() => null)) as ApiResult<IndexResult> | null;
    if (!j) return "Network error";
    if (!j.ok) return j.error.message;
    total += j.data.indexed;
    failed.push(...j.data.failed);
    skip.push(...j.data.failedIds);
    onProgress(`Read ${total} files so far, ${j.data.remaining} to go...`);
    if (j.data.remaining === 0) break;
  }
  return `Stored the text of ${total} files.${failed.length ? ` ${failed.length} could not be read: ${failed.slice(0, 3).join("; ")}` : ""}`;
}

/** Admin preview-then-import of partnership and product collateral from shared Drive folders. */
export function DriveImportCard() {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [previewed, setPreviewed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [indexMsg, setIndexMsg] = useState<string | null>(null);
  const folders = text
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);

  const go = async (dryRun: boolean) => {
    setBusy(true);
    setError(null);
    const r = await post(folders, dryRun);
    setBusy(false);
    if (!r.ok) return setError(r.error.message);
    setResult(r.data);
    setPreviewed(dryRun);
  };
  const toImport = result?.files.filter((f) => f.action === "import").length ?? 0;

  return (
    <Card>
      <h2 className="mb-2 text-xl font-semibold tracking-[-0.025em]">Import from Google Drive</h2>
      <p className="mb-5 text-sm text-muted">
        Only partnership and product collateral is imported. Folders or files about hiring, meetings, performance, pay
        or other people data are skipped. Imported files arrive as planned, for the library owner to review.
      </p>
      <Field
        id="di-folders"
        label="Folder links or ids"
        hint="One per line. The folders must be shared with the service account."
      >
        <TextArea
          id="di-folders"
          rows={2}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setPreviewed(false);
          }}
        />
      </Field>
      <div className="mt-4 flex gap-3">
        <Button variant="secondary" disabled={busy || !folders.length} onClick={() => go(true)}>
          {busy && !previewed ? "Checking..." : "Preview"}
        </Button>
        <Button disabled={busy || !previewed || toImport === 0} onClick={() => go(false)}>
          Import {previewed ? toImport : ""} files
        </Button>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setIndexMsg("Starting...");
            setIndexMsg(await indexAll(setIndexMsg));
            setBusy(false);
          }}
        >
          Read file text for Ask
        </Button>
        {indexMsg ? (
          <span role="status" className="text-sm text-muted">
            {indexMsg}
          </span>
        ) : null}
      </div>
      {error ? (
        <div className="mt-4">
          <ErrorNote message={error} />
        </div>
      ) : null}
      {result ? (
        <div className="mt-5">
          <p className="mb-2 text-xs text-muted">
            Source: {result.source}
            {previewed ? " (preview, nothing imported yet)" : `. Imported ${result.imported}.`}
          </p>
          <ul className="text-sm">
            {result.files.map((f) => (
              <li key={f.id} className="flex flex-wrap items-baseline gap-2 py-1">
                <Badge tone={f.action === "import" ? "green" : "slate"}>
                  {f.action === "import" ? (f.library ?? "import") : "skip"}
                </Badge>
                <span>{f.name}</span>
                <span className="text-xs text-muted">
                  {f.path}: {f.reason}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}
