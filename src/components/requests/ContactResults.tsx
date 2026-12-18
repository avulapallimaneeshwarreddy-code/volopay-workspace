import type { Contact, RankedContact } from "@/contracts";
import { EmptyState } from "@/components/ui/primitives";
import Link from "next/link";
import { ContactCard } from "./ContactCard";

export function ContactResults({
  contacts,
  providerLabel,
  noResults = [],
  notices = [],
  selectedId,
  busy,
  onUse,
  onSave,
}: {
  contacts: RankedContact[];
  providerLabel?: string;
  /** Requested companies with no candidates. */
  noResults?: string[];
  /** Live-search status messages (not configured, errors by class). */
  notices?: string[];
  selectedId?: string;
  busy?: boolean;
  onUse: (c: Contact) => void;
  onSave: (c: Contact) => void;
}) {
  const notice = notices.length ? (
    <ul className="mb-3 flex flex-col gap-1" data-testid="contact-notices">
      {notices.map((n) => (
        <li key={n} className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {n}
        </li>
      ))}
    </ul>
  ) : null;
  const missing = (
    <ul className="mb-3 flex flex-col gap-2" data-testid="no-verified-results">
      {noResults.map((n) => (
        <li key={n} className="rounded-md border border-dashed border-slate-300 p-3 text-sm text-slate-800">
          No verified contacts for {n}. Import a reviewed CSV or add one manually.{" "}
          <Link href="/contacts" className="text-indigo-700 underline">
            Go to Contacts
          </Link>
        </li>
      ))}
    </ul>
  );
  if (contacts.length === 0)
    return noResults.length ? (
      <>
        {notice}
        {missing}
      </>
    ) : (
      <EmptyState title="No matching contacts">Adjust the market, companies or objective and try again.</EmptyState>
    );
  return (
    <div>
      {notice}
      {noResults.length ? missing : null}
      {providerLabel ? <p className="mb-2 text-xs text-slate-600">Provider: {providerLabel}</p> : null}
      <ul className="flex flex-col gap-3" aria-live="polite">
        {contacts.map((r) => (
          <li key={r.contact.id}>
            <ContactCard ranked={r} selected={selectedId === r.contact.id} busy={busy} onUse={onUse} onSave={onSave} />
          </li>
        ))}
      </ul>
    </div>
  );
}
