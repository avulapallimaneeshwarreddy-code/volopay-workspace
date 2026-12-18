"use client";
import { useState } from "react";
import { LIBRARIES, type AskAnswer, type Library } from "@/contracts";
import { askVolopay } from "@/components/lib/client";
import { markAsked } from "./asked";
import { Badge, Button, Card, ErrorNote, Field, FixtureNotice, Select, TextInput } from "@/components/ui/primitives";

const sourceKind = (assetId: string) =>
  assetId.startsWith("web:") ? "Web" : assetId.startsWith("drive:") ? "Product (Drive)" : "Library";

const EVIDENCE_TONE = { supported: "green", partial: "amber", conflicting: "red", none: "slate" } as const;

export function AskPanel({ compact = false }: { compact?: boolean }) {
  const [question, setQuestion] = useState("");
  const [library, setLibrary] = useState<Library | "">("");
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<AskAnswer>();
  const [fixture, setFixture] = useState(false);
  const [error, setError] = useState<string>();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    const res = await askVolopay(question, library || undefined);
    setBusy(false);
    if (!res.ok) {
      setAnswer(undefined);
      return setError(res.error.message);
    }
    markAsked();
    setAnswer(res.data);
    setFixture(!!res.fixture);
  };

  return (
    <div className={`flex flex-col gap-6 ${compact ? "" : "max-w-[820px]"}`}>
      <Card>
        <form onSubmit={submit} className="grid gap-5">
          <Field
            id="ask-q"
            label="Ask a question"
            hint="Searches the Library, the Shared Drive and the web. Answers cite their sources."
          >
            <TextInput
              id="ask-q"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              minLength={3}
              required
            />
          </Field>
          <Field id="ask-lib" label="Library">
            <Select id="ask-lib" value={library} onChange={(e) => setLibrary(e.target.value as Library | "")}>
              <option value="">All accessible libraries</option>
              {LIBRARIES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          <div>
            <Button type="submit" disabled={busy || question.trim().length < 3}>
              {busy ? "Searching..." : "Ask"}
            </Button>
          </div>
        </form>
      </Card>
      {error ? <ErrorNote message={error} /> : null}
      {answer ? (
        <Card>
          <div aria-live="polite">
            <FixtureNotice show={fixture} />
            <div className="mb-2 flex items-center gap-2">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Answer</h2>
              <Badge tone={EVIDENCE_TONE[answer.evidence]}>Evidence: {answer.evidence}</Badge>
            </div>
            <p className="whitespace-pre-wrap max-w-prose text-base leading-7 text-ink">{answer.answer}</p>
            <h3 className="mb-2 mt-6 text-xs font-semibold uppercase tracking-wider text-muted">Citations</h3>
            {answer.citations.length === 0 ? (
              <p className="text-sm text-muted">No supporting documents found, so treat this answer as unverified.</p>
            ) : (
              <ol className="flex flex-col gap-3 text-sm">
                {answer.citations.map((c, i) => {
                  const external = c.assetId.includes(":");
                  return (
                    <li
                      key={`${c.assetId}-${i}`}
                      className="ml-5 list-decimal rounded-2xl bg-white p-4 marker:font-semibold marker:text-muted"
                      data-testid="citation"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="slate">{sourceKind(c.assetId)}</Badge>
                        <span className="font-semibold text-ink">{c.title}</span>
                        <a
                          href={c.url}
                          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                          className="rounded-full bg-brand-indigo/10 px-3 py-1 text-xs font-semibold text-[#3d41a8] hover:bg-brand-indigo/20"
                          aria-label={`Open ${c.title}`}
                        >
                          Open
                        </a>
                        {!external ? (
                          <a
                            href={c.url}
                            download
                            className="rounded-full bg-black/[0.06] px-3 py-1 text-xs font-semibold text-ink hover:bg-black/10"
                            aria-label={`Download ${c.title}`}
                          >
                            Download
                          </a>
                        ) : null}
                      </div>
                      <span className="text-muted">
                        {c.section ? `, ${c.section}` : ""}
                        {c.page ? `, p.${c.page}` : ""}
                      </span>
                      <blockquote className="mt-2 border-l-2 border-brand-indigo/40 pl-3 text-muted">
                        {c.excerpt}
                      </blockquote>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
