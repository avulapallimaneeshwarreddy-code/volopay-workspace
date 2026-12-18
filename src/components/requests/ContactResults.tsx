import type { Contact, RankedContact } from "@/contracts";
import { EmptyState } from "@/components/ui/primitives";
import { ContactCard } from "./ContactCard";

export function ContactResults({
  contacts,
  providerLabel,
  selectedId,
  busy,
  onUse,
  onSave,
}: {
  contacts: RankedContact[];
  providerLabel?: string;
  selectedId?: string;
  busy?: boolean;
  onUse: (c: Contact) => void;
  onSave: (c: Contact) => void;
}) {
  if (contacts.length === 0)
    return (
      <EmptyState title="No matching contacts">Adjust the market, companies or objective and try again.</EmptyState>
    );
  return (
    <div>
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
