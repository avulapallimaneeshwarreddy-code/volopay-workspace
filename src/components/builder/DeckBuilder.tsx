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
import { autoSelect, PRODUCTS } from "./products";

export function DeckBuilder() {
  const user = useFixtureUser();
  const { loading, data } = useAsync(() => listAssets(), `builder-${user.key}`);
  const [audience, setAudience] = useState("");
  const [purpose, setPurpose] = useState("");
  const [format, setFormat] = useState<"pptx" | "docx">("pptx");
  const [product, setProduct] = useState("");
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [extra, setExtra] = useState<Set<string>>(new Set());
  const [outline, setOutline] = useState<DeckOutline>();
  const [artifact, setArtifact] = useState<GeneratedArtifact>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const assetList = data && data.ok ? data.data : [];
  const auto = product ? autoSelect(assetList, product) : [];
  const chosen = assetList.filter((a) => (auto.some((x) => x.id === a.id) && !excluded.has(a.id)) || extra.has(a.id));
  const ids = chosen.map((a) => a.id);
  const pickProduct = (p: string) => {
    setProduct(p === product ? "" : p);
    setExcluded(new Set());
    setExtra(new Set());
  };
  const run = async (outlineOnly: boolean) => {
    setBusy(true);
    setError(undefined);
    const res = await exportDeck(
      { audience, purpose, assetIds: ids, format, outlineOnly },
      chosen.map((a) => a.title),
    );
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
  const toggle = (id: string) => {
    const on = ids.includes(id);
    const inAuto = auto.some((x) => x.id === id);
    const flip = (set: Set<string>, add: boolean) => {
      const n = new Set(set);
      if (add) n.add(id);
      else n.delete(id);
      return n;
    };
    if (inAuto) setExcluded((e) => flip(e, on));
    else setExtra((e) => flip(e, !on));
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <Card>
        <div className="grid gap-5">
          <Field id="db-req" label="Create deck: describe what you need">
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
            Pick a product, describe the deck, then create. Or use the manual outline options.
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
            <legend className="mb-2 text-sm font-semibold">Product</legend>
            <div className="flex flex-wrap gap-2">
              {Object.keys(PRODUCTS).map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={p === product}
                  onClick={() => pickProduct(p)}
                  className={`rounded-full border px-4 py-1.5 text-sm font-medium ${p === product ? "border-ink bg-ink text-white" : "border-black/20 bg-white text-ink hover:bg-black/5"}`}
                >
                  {p}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted" aria-live="polite">
              {loading
                ? "Loading library…"
                : !product
                  ? "Pick a product and the matching library files are used automatically."
                  : ids.length
                    ? `Using ${ids.length} file${ids.length === 1 ? "" : "s"}: ${chosen.map((a) => a.title).join(", ")}`
                    : "No library files match this product yet. Open Adjust sources to add some."}
            </p>
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer font-medium">Adjust sources</summary>
              <ResultView loading={loading} result={data}>
                {(assets) =>
                  assets.length === 0 ? (
                    <p className="mt-2 text-sm text-muted">No accessible assets to build from.</p>
                  ) : (
                    <ul className="mt-2 flex max-h-64 flex-col gap-1 overflow-auto">
                      {assets.map((a) => (
                        <li key={a.id}>
                          <label className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm">
                            <input type="checkbox" checked={ids.includes(a.id)} onChange={() => toggle(a.id)} />
                            {a.title} <Badge>{a.library}</Badge>
                            {a.restricted ? <Badge tone="red">restricted</Badge> : null}
                          </label>
                        </li>
                      ))}
                    </ul>
                  )
                }
              </ResultView>
            </details>
          </fieldset>
          <p className="text-xs text-muted">Output inherits the most restrictive library among its sources.</p>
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
            <p className="text-sm text-muted">Pick a product and preview the outline.</p>
          )}
        </div>
      </Card>
    </div>
  );
}
