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

interface Pick {
  id: string;
  title: string;
  library: string;
  approvedForExternal: boolean;
}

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
  const [found, setFound] = useState<Pick[]>();
  const [skip, setSkip] = useState<Set<string>>(new Set());
  const post = (body: object) =>
    callApi<GeneratedArtifact & { ai?: boolean; picks: Pick[] }>("/api/exports/ai", jsonInit("POST", body), () => ({
      picks: [],
      id: "fx",
      name: "deck.pptx",
      format: "pptx" as const,
      restrictedBy: [],
      downloadUrl: "#",
      ai: false,
    }));
  const findSources = async () => {
    setBusy(true);
    setError(undefined);
    setAiNote(undefined);
    const res = await post({ request, findOnly: true });
    setBusy(false);
    if (!res.ok) return setError(res.error.message);
    setFound(res.data.picks);
    setSkip(new Set());
    if (res.data.picks.length === 0) setError("No Library files match that request. Try a product name.");
  };
  const createDeck = async () => {
    setBusy(true);
    setError(undefined);
    let list = found;
    if (!ids.length && !list) {
      // One click: find the matching Library files first, then write the deck from them.
      const f = await post({ request, findOnly: true });
      if (!f.ok) {
        setBusy(false);
        return setError(f.error.message);
      }
      list = f.data.picks;
      setFound(list);
      if (!list.length) {
        setBusy(false);
        return setError("No Library files match that request. Try a product name.");
      }
    }
    const chosen = ids.length ? ids : (list ?? []).filter((f) => !skip.has(f.id)).map((f) => f.id);
    const res = await post({ request, assetIds: chosen });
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
              onChange={(e) => {
                setRequest(e.target.value);
                setFound(undefined);
              }}
              placeholder="e.g. 6-slide partnership pitch for accounting firms, focus on AR automation"
              className="w-full rounded-lg border border-black/10 p-2 text-sm"
            />
          </Field>
          <Button disabled={busy || request.trim().length < 3} onClick={createDeck}>
            {busy ? "Working…" : "Create deck"}
          </Button>
          {found && found.length ? (
            <ul className="flex flex-col gap-1" aria-label="Sources to use">
              {found.map((f) => (
                <li key={f.id}>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={!skip.has(f.id)}
                      onChange={() =>
                        setSkip((p) => {
                          const n = new Set(p);
                          if (!n.delete(f.id)) n.add(f.id);
                          return n;
                        })
                      }
                    />
                    {f.title} <Badge>{f.library}</Badge>
                    {f.approvedForExternal ? null : <Badge tone="red">not approved for external</Badge>}
                  </label>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="text-xs text-muted">
            Describe the deck. Matching Library files are found for you and used as sources.
          </p>
          <details>
            <summary className="cursor-pointer text-sm font-medium">
              Advanced: choose sources and export manually
            </summary>
            <div className="mt-4 grid gap-5">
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
              <details>
                <summary className="cursor-pointer text-sm font-medium">Pick source files yourself</summary>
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
                                <input
                                  type="checkbox"
                                  checked={a.id in picked}
                                  onChange={() => toggle(a.id, a.title)}
                                />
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
              {ids.length === 0 || !audience ? (
                <p className="text-xs text-muted">
                  Manual export needs an audience and at least one source file ticked.
                </p>
              ) : null}
              <p className="text-xs text-muted">Output inherits the most restrictive library among its sources.</p>
              <div className="flex gap-2">
                <Button variant="secondary" disabled={busy || ids.length === 0 || !audience} onClick={() => run(true)}>
                  Preview outline
                </Button>
                <Button disabled={busy || ids.length === 0 || !audience} onClick={() => run(false)}>
                  Export {format}
                </Button>
              </div>
            </div>
          </details>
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
            <p className="text-sm text-muted">Your deck appears here once created.</p>
          )}
        </div>
      </Card>
    </div>
  );
}
