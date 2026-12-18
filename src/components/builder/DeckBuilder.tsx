"use client";
import { useState } from "react";
import type { DeckOutline, GeneratedArtifact } from "@/contracts";
import { exportDeck, listAssets } from "@/components/lib/client";
import { callApi, jsonInit } from "@/components/lib/envelope";
import { useAsync } from "@/components/lib/useAsync";
import { useFixtureUser } from "@/components/lib/user";
import { Badge, Button, Card, ErrorNote, Field, Select, TextInput } from "@/components/ui/primitives";
import { ResultView } from "@/components/ui/ResultView";
import { OutlinePreview } from "./OutlinePreview";

export function DeckBuilder() {
  const user = useFixtureUser();
  const { loading, data } = useAsync(() => listAssets(), `builder-${user.key}`);
  const [audience, setAudience] = useState("");
  const [purpose, setPurpose] = useState("");
  const [format, setFormat] = useState<"pptx" | "docx">("pptx");
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [outline, setOutline] = useState<DeckOutline>();
  const [artifact, setArtifact] = useState<GeneratedArtifact>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const ids = Object.keys(picked);
  const run = async (outlineOnly: boolean) => {
    setBusy(true);
    setError(undefined);
    const res = await exportDeck({ audience, purpose, assetIds: ids, format, outlineOnly }, Object.values(picked));
    setBusy(false);
    if (!res.ok) return setError(res.error.message);
    if ("slides" in res.data) {
      setOutline(res.data);
      setArtifact(undefined);
    } else setArtifact(res.data);
  };
  const [request, setRequest] = useState("");
  const [aiNote, setAiNote] = useState<string>();
  const createDeck = async () => {
    setBusy(true);
    setError(undefined);
    setAiNote(undefined);
    const res = await callApi<GeneratedArtifact & { ai?: boolean }>(
      "/api/exports/ai",
      jsonInit("POST", { request, assetIds: ids }),
      () => ({ id: "fx", name: "deck.pptx", format: "pptx" as const, restrictedBy: [], downloadUrl: "#", ai: false }),
    );
    setBusy(false);
    if (!res.ok) return setError(res.error.message);
    setArtifact(res.data);
    setOutline(undefined);
    setAiNote(
      res.data.ai
        ? "Slides written by AI from your sources. Open the PPTX to edit."
        : "AI is not configured or failed, so this is the plain outline deck from your sources.",
    );
  };
  const toggle = (id: string, title: string) =>
    setPicked((p) => {
      const n = { ...p };
      if (id in n) delete n[id];
      else n[id] = title;
      return n;
    });

  return (
    <div className="grid max-w-[1120px] gap-8 lg:grid-cols-2">
      <Card>
        <div className="grid gap-5">
          <Field id="db-req" label="Create deck: describe what you need">
            <textarea
              id="db-req"
              rows={3}
              value={request}
              onChange={(e) => setRequest(e.target.value)}
              placeholder="e.g. 6-slide partnership pitch for accounting firms, focus on AR automation"
              className="w-full rounded-lg border border-black/10 p-2 text-sm"
            />
          </Field>
          <Button disabled={busy || request.trim().length < 3} onClick={createDeck}>
            Create deck with AI
          </Button>
          <p className="text-xs text-muted">
            Type a product or topic and the matching Library files are found for you. Auto-pick only uses live, approved
            Product and Design files; tick sources below to use others.
          </p>
          <Field id="db-aud" label="Audience">
            <TextInput id="db-aud" value={audience} onChange={(e) => setAudience(e.target.value)} />
          </Field>
          <Field id="db-purpose" label="Purpose">
            <TextInput id="db-purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)} />
          </Field>
          <Field id="db-format" label="Format">
            <Select id="db-format" value={format} onChange={(e) => setFormat(e.target.value as "pptx" | "docx")}>
              <option value="pptx">PowerPoint (pptx)</option>
              <option value="docx">Word (docx)</option>
            </Select>
          </Field>
          <details open>
            <summary className="cursor-pointer text-sm font-medium">
              Choose sources (needed for Preview and Export)
            </summary>
            <fieldset>
              <ResultView loading={loading} result={data}>
                {(assets) =>
                  assets.length === 0 ? (
                    <p className="text-sm text-muted">No accessible assets to build from.</p>
                  ) : (
                    <ul className="flex flex-col gap-1">
                      {assets.map((a) => (
                        <li key={a.id}>
                          <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" checked={a.id in picked} onChange={() => toggle(a.id, a.title)} />
                            {a.title} <Badge>{a.library}</Badge>
                            {a.restricted ? <Badge tone="red">restricted</Badge> : null}
                          </label>
                        </li>
                      ))}
                    </ul>
                  )
                }
              </ResultView>
            </fieldset>
          </details>
          <p className="text-xs text-muted">Output inherits the most restrictive library among its sources.</p>
          {ids.length === 0 || !audience ? (
            <p className="text-xs text-muted" data-testid="deck-disabled-hint">
              Preview and Export need {ids.length === 0 ? "at least one source ticked above" : ""}
              {ids.length === 0 && !audience ? " and " : ""}
              {!audience ? "an audience" : ""}. Create deck with AI picks approved Product and Design files for you.
            </p>
          ) : null}
          <div className="flex gap-2">
            <Button variant="secondary" disabled={busy || ids.length === 0 || !audience} onClick={() => run(true)}>
              Preview outline
            </Button>
            <Button disabled={busy || ids.length === 0 || !audience} onClick={() => run(false)}>
              Export {format}
            </Button>
          </div>
          {error ? <ErrorNote message={error} /> : null}
          {aiNote ? <p className="text-sm text-muted">{aiNote}</p> : null}
        </div>
      </Card>
      <Card>
        <h2 className="mb-2 text-xl font-semibold tracking-tight text-ink">Outline</h2>
        <div aria-live="polite">
          {artifact ? (
            <p className="mb-3 text-sm">
              Generated <strong>{artifact.name}</strong>
              {artifact.restrictedBy.length ? ` (restricted by: ${artifact.restrictedBy.join(", ")})` : ""}.{" "}
              <a
                href={artifact.downloadUrl}
                className="text-brand-indigo underline decoration-black/20 underline-offset-4 hover:decoration-current"
              >
                Download
              </a>
            </p>
          ) : null}
          {outline ? (
            <OutlinePreview outline={outline} />
          ) : (
            <p className="text-sm text-muted">Pick sources and preview the outline.</p>
          )}
        </div>
      </Card>
    </div>
  );
}
