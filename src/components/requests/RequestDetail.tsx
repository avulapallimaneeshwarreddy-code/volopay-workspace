"use client";
import { useState } from "react";
import type { Contact, RequestFields } from "@/contracts";
import { getRequest, saveRequest, type RequestRecord } from "@/components/lib/client";
import { useAsync } from "@/components/lib/useAsync";
import { Badge, Card, ErrorNote, FixtureNotice, PageHeader } from "@/components/ui/primitives";
import { ResultView } from "@/components/ui/ResultView";
import { ContactResults } from "./ContactResults";
import { Composer } from "./Composer";
import { FieldsEditor } from "./FieldsEditor";
import { NextActionEditor } from "./NextActionEditor";
import { RepliesPanel } from "@/components/outreach/RepliesPanel";
import { CompanyCards } from "./CompanyCard";
import { useContacts } from "./useContacts";

function Body({ request, reload }: { request: RequestRecord; reload: () => void }) {
  const [fields, setFields] = useState<RequestFields>(request.fields);
  const [selected, setSelected] = useState<Contact | null>(null);
  const [selectedId, setSelectedId] = useState(request.selectedContactId);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const contacts = useContacts(fields, true);

  const choose = async (c: Contact) => {
    setBusy(true);
    setError(undefined);
    const res = await saveRequest({
      id: request.id,
      fields,
      stage: request.stage === "researching" || !request.stage ? "contact_selected" : request.stage,
      selectedContactId: c.id,
      nextAction: request.nextAction,
      nextActionDue: request.nextActionDue,
    });
    setBusy(false);
    if (!res.ok) return setError(res.error.message);
    setSelectedId(c.id);
    setSelected(c);
    reload();
  };
  const active = selected ?? contacts.contacts.find((r) => r.contact.id === selectedId)?.contact ?? null;

  return (
    <div className="flex flex-col gap-8">
      <nav
        aria-label="Steps"
        className="sticky top-0 z-30 -mx-1 flex gap-1 overflow-x-auto rounded-full bg-white/90 p-1 shadow-sm ring-1 ring-black/5 backdrop-blur"
      >
        {[
          ["#company-h", "Company"],
          ["#contacts-h", "Contacts"],
          ["#draft", "Draft"],
          ["#followup", "Follow-up"],
        ].map(([h, l]) => (
          <a
            key={h}
            href={h}
            className="whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium hover:bg-black/[0.06]"
          >
            {l}
          </a>
        ))}
      </nav>
      <Card>
        <h2 className="mb-5 text-xl font-semibold tracking-tight text-ink">Request</h2>
        <FieldsEditor fields={fields} onChange={setFields} idPrefix="rd" />
        <p className="mt-2 text-xs text-muted">Changing the objective re-ranks the contacts below.</p>
      </Card>
      <CompanyCards companies={fields.companies} />
      <section aria-labelledby="contacts-h">
        <h2 id="contacts-h" className="mb-2 text-xl font-semibold tracking-tight text-ink">
          Contacts
        </h2>
        <FixtureNotice show={contacts.fixture} />
        {contacts.error ? <ErrorNote message={contacts.error} /> : null}
        {error ? <ErrorNote message={error} /> : null}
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
          selectedId={selectedId}
          busy={busy}
          onUse={choose}
          onSave={choose}
        />
      </section>
      <div id="draft" className="scroll-mt-16">
        {active ? (
          <Composer key={active.id} requestId={request.id} contact={active} desiredNextStep={fields.desiredNextStep} />
        ) : (
          <p className="text-sm text-muted">Choose a contact with &quot;Use in email&quot; to start a draft.</p>
        )}
      </div>
      <div id="followup" className="scroll-mt-16">
        <NextActionEditor request={request} onSaved={reload} />
      </div>
      {request.messages?.length ? (
        <Card>
          <h2 className="mb-2 text-xl font-semibold tracking-tight text-ink">Messages</h2>
          <ul className="text-sm">
            {request.messages.map((m) => (
              <li key={m.id} className="flex gap-2 py-1">
                {m.subject ?? "(no subject)"} <Badge>{m.state}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      <RepliesPanel requestId={request.id} />
    </div>
  );
}

export function RequestDetail({ id }: { id: string }) {
  const { loading, data, reload } = useAsync(() => getRequest(id), id);
  return (
    <>
      <PageHeader title="Request" />
      <ResultView loading={loading} result={data}>
        {(req) => <Body key={`${req.id}`} request={req} reload={reload} />}
      </ResultView>
    </>
  );
}
