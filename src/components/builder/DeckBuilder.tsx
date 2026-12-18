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
    <div className="grid gap-8 lg:grid-cols-2">
      <Card>
        <div className="grid gap-5">
          <Field id="db-req" label="What should the deck cover?">
            <textarea
              id="db-req"
              rows={3}
              value={request}
              onChange={(e) => setRequest(e.target.value)}
              placeholder="e.g. 6-slide partnership pitch for accounting firms, focus on AR automation"
              className="w-full rounded-2xl border border-black/25 bg-white px-4 py-2.5 text-sm placeholder:text-[#6e6e73] focus:border-brand-indigo focus:outline-none focus:ring-4 focus:ring-brand-indigo/20"
            />
          </Field>
          <Button disabled={busy || ids.length === 0 || request.trim().length < 3} onClick={createDeck}>
            Create deck with AI
          </Button>
          <p className="text-xs text-muted">
            Choose your sources below first. Or skip the AI: fill in audience and purpose, then preview the outline
            yourself.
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
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Sources to build from</legend>
            <ResultView loading={loading} result={data}>
              {(assets) =>
                assets.length === 0 ? (
                  <p className="text-sm text-muted">
                    No documents available to build from yet. Add some in the Library.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-1">
                    {assets.map((a) => (
                      <li key={a.id}>
                        <label className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm">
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
          <p className="text-xs text-muted">The deck gets the strictest access level of the sources you pick.</p>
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
