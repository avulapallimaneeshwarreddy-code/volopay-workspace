"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { Contact, RequestFields } from "@/contracts";
import { saveRequest } from "@/components/lib/client";
import { AP_CARDS_EXAMPLE, extractRequest } from "@/components/lib/extract";
import { Button, Card, ErrorNote, Field, FixtureNotice, PageHeader, TextArea } from "@/components/ui/primitives";
import { ContactResults } from "./ContactResults";
import { FieldsEditor } from "./FieldsEditor";
import { useContacts } from "./useContacts";

export function IntakeForm() {
  const router = useRouter();
  const params = useSearchParams();
  const prefill = params.get("q") ?? "";
  const [text, setText] = useState(prefill);
  const [fields, setFields] = useState<RequestFields | null>(() =>
    prefill.trim() && params.get("extract") === "1" ? extractRequest(prefill) : null,
  );
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const contacts = useContacts(fields, searched);

  const persist = async (c: Contact | null, hash: string) => {
    if (!fields) return;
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
            <TextArea id="nl" rows={4} value={text} onChange={(e) => setText(e.target.value)} />
          </Field>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button disabled={!text.trim()} onClick={() => setFields(extractRequest(text))}>
              Extract fields
            </Button>
            <Button variant="secondary" onClick={() => setText(AP_CARDS_EXAMPLE)}>
              Use AP Cards example
            </Button>
          </div>
        </Card>
        {fields ? (
          <Card>
            <h2 className="mb-5 text-xl font-semibold tracking-tight text-ink">Review request</h2>
            <FieldsEditor fields={fields} onChange={setFields} />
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
          </Card>
        ) : null}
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
