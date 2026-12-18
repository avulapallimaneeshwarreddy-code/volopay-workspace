"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Contact, RequestFields } from "@/contracts";
import { saveRequest } from "@/components/lib/client";
import { extractRequest } from "@/components/lib/extract";
import { Button, Card, ErrorNote, Field, FixtureNotice, PageHeader, TextArea } from "@/components/ui/primitives";
import { ContactResults } from "./ContactResults";
import { FieldsEditor } from "./FieldsEditor";
import { searchPlan } from "./searchPlan";
import { TYPE_OPTIONS } from "./options";
import { useContacts } from "./useContacts";
import { VoiceInput } from "./VoiceInput";

const EMPTY: RequestFields = {
  need: "",
  why: "",
  market: "India",
  product: "",
  capability: "",
  requestType: "technical_partnership",
  companies: [],
  desiredNextStep: "",
};

/** One plain sentence describing the controls, used to keep the text box in sync with them. */
function compose(f: RequestFields): string {
  const type = TYPE_OPTIONS.find((t) => t.value === f.requestType)?.label ?? "";
  const parts = [
    type,
    f.product && `for ${f.product}`,
    f.companies.length && `with ${f.companies.map((c) => c.name).join(", ")}`,
    f.market && `in ${f.market}`,
  ];
  return `${parts.filter(Boolean).join(" ")}.`;
}

export function IntakeForm() {
  const router = useRouter();
  const params = useSearchParams();
  const prefill = params.get("q") ?? "";
  const [text, setText] = useState(prefill);
  const [fields, setFields] = useState<RequestFields>(() =>
    prefill.trim() && params.get("extract") === "1" ? extractRequest(prefill) : EMPTY,
  );
  const auto = useRef("");
  const textRef = useRef(text);
  const updateText = (t: string) => {
    textRef.current = t;
    setText(t);
  };
  const runExtract = (t: string) => {
    if (!t.trim()) return;
    const f = extractRequest(t);
    auto.current = "";
    setFields(f);
  };
  // Controls changed: keep fields authoritative and, if the text is empty or still auto-written, rewrite it.
  const onControls = (f: RequestFields) => {
    const next = !f.need && textRef.current.trim() ? { ...f, need: textRef.current.split(/[.\n]/)[0].trim() } : f;
    if (
      f.requestType !== fields.requestType ||
      f.product !== fields.product ||
      f.market !== fields.market ||
      f.companies !== fields.companies
    ) {
      if (!textRef.current.trim() || textRef.current === auto.current) {
        auto.current = compose(f);
        updateText(auto.current);
        if (!f.need) next.need = auto.current;
      }
    }
    setFields(next);
  };
  const [searched, setSearched] = useState(params.get("auto") === "1" && !!prefill.trim());
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const contacts = useContacts(fields, searched);
  const autoRan = useRef(false);
  useEffect(() => {
    if (!searched || autoRan.current || !fields.need) return;
    autoRan.current = true;
    void contacts.run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persist = async (c: Contact | null, hash: string) => {
    setSaving(true);
    setError(undefined);
    const res = await saveRequest({
      fields,
      stage: c ? "contact_selected" : "researching",
      selectedContactId: c?.id,
    });
    setSaving(false);
    if (!res.ok) return setError(res.error.message);
    router.push(`/requests/${res.data.id}${hash}`);
  };

  return (
    <>
      <PageHeader
        title="New request"
        subtitle="Describe what you need in plain language. You can edit everything we extract."
      />
      <div className="flex max-w-[1120px] flex-col gap-8">
        <Card>
          <Field id="nl" label="What do you need?">
            <TextArea id="nl" rows={4} value={text} onChange={(e) => updateText(e.target.value)} />
          </Field>
          <VoiceInput getText={() => textRef.current} onText={updateText} onDone={runExtract} />
          <div className="mt-5 flex flex-wrap gap-2">
            <Button
              disabled={!text.trim() || contacts.loading}
              onClick={() => {
                runExtract(text);
                setSearched(true);
                setTimeout(() => void contacts.run(), 0);
              }}
            >
              Find people
            </Button>
            <Button variant="secondary" disabled={!text.trim()} onClick={() => runExtract(text)}>
              Extract fields
            </Button>
          </div>
        </Card>
        {
          <Card>
            <p data-testid="detected" className="mb-3 text-sm text-muted">
              <span className="font-semibold text-ink">We understood: </span>
              {fields.need ? searchPlan(fields).summary.split(":")[0] : "type what you need above"}
            </p>
            <details>
              <summary className="cursor-pointer text-sm font-semibold text-ink">Edit details (optional)</summary>
              <div className="mt-4">
                <FieldsEditor fields={fields} onChange={onControls} />
              </div>
            </details>
            <div className="mt-6 flex flex-wrap gap-2">
              <Button
                disabled={!fields.need || contacts.loading}
                onClick={() => {
                  setSearched(true);
                  void contacts.run();
                }}
              >
                Find contacts
              </Button>
              <Button variant="secondary" disabled={!fields.need || saving} onClick={() => persist(null, "")}>
                Save without contact
              </Button>
            </div>
            <p data-testid="search-plan" className="mt-5 text-sm text-muted">
              <span className="font-semibold text-ink">How we will search: </span>
              {searchPlan(fields).summary}
            </p>
          </Card>
        }
        {error ? <ErrorNote message={error} /> : null}
        {searched ? (
          <section aria-labelledby="results-h">
            <h2 id="results-h" className="mb-2 text-xl font-semibold tracking-tight text-ink">
              Contacts
            </h2>
            <FixtureNotice show={contacts.fixture} />
            {contacts.error ? <ErrorNote message={contacts.error} /> : null}
            {contacts.loading ? (
              <p role="status" className="text-sm text-muted">
                Ranking contacts...
              </p>
            ) : null}
            <ContactResults
              contacts={contacts.contacts}
              providerLabel={contacts.providerLabel}
              noResults={contacts.noResults}
              notices={contacts.notices}
              searchPlan={contacts.searchPlan}
              busy={saving}
              onUse={(c) => persist(c, "#composer")}
              onSave={(c) => persist(c, "")}
            />
          </section>
        ) : null}
      </div>
    </>
  );
}
