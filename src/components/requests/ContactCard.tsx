import type { Contact, RankedContact } from "@/contracts";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { LIVE_CARD_LABEL, SOURCE_BADGE, provenanceLabel } from "@/features/contacts/labels";

const VERIFY: Record<Contact["verification"], { label: string; tone: "green" | "amber" | "slate" }> = {
  verified: { label: "Verified", tone: "green" },
  needs_verification: { label: "Needs verification", tone: "amber" },
  role_level_only: { label: "Role-level only", tone: "slate" },
};

export function ContactCard({
  ranked,
  selected,
  busy,
  onUse,
  onSave,
}: {
  ranked: RankedContact;
  selected: boolean;
  busy?: boolean;
  onUse: (c: Contact) => void;
  onSave: (c: Contact) => void;
}) {
  const c = ranked.contact;
  const v = VERIFY[c.verification];
  const label = c.source === "live_integration" ? LIVE_CARD_LABEL : provenanceLabel(c);
  return (
    <Card className={selected ? "ring-2 ring-indigo-600" : ""}>
      <article aria-label={c.fullName ?? c.designation} data-testid="contact-row">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              {ranked.rank}. {c.fullName ?? "Role-level recommendation"}
            </h3>
            <p className="text-sm text-slate-700">
              {c.designation}, {c.organization}
              {c.brand ? ` (${c.brand})` : ""}
            </p>
          </div>
          <div className="flex gap-1">
            <Badge tone={v.tone}>{v.label}</Badge>
            <Badge tone="indigo">Data source: {SOURCE_BADGE[c.source]}</Badge>
            {c.synthetic ? <Badge>Synthetic</Badge> : null}
          </div>
        </div>
        {label && !c.synthetic ? (
          <p className="mt-2 rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-900" data-testid="provenance-label">
            {label}
          </p>
        ) : null}
        {c.linkedinUrl ? (
          <p className="mt-2 text-sm">
            <a href={c.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-700 underline">
              LinkedIn profile
            </a>
          </p>
        ) : null}
        <dl className="mt-3 grid gap-2 text-sm">
          <div>
            <dt className="font-medium text-slate-800">Why this contact</dt>
            <dd className="text-slate-700">{ranked.fitReason}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-800">First ask</dt>
            <dd className="text-slate-700">{ranked.firstAsk}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-800">Sources</dt>
            <dd>
              {c.evidence.length === 0 ? (
                <span className="text-slate-600">No sources on file. Verify before outreach.</span>
              ) : (
                <ul className="list-disc pl-5">
                  {c.evidence.map((e) => (
                    <li key={e.url}>
                      <a href={e.url} target="_blank" rel="noopener noreferrer" className="text-indigo-700 underline">
                        {e.label}
                      </a>{" "}
                      <span className="text-slate-600">(checked {e.checkedOn})</span>
                    </li>
                  ))}
                </ul>
              )}
            </dd>
          </div>
        </dl>
        <div className="mt-3 flex gap-2">
          <Button disabled={busy} onClick={() => onUse(c)}>
            Use in email
          </Button>
          <Button variant="secondary" disabled={busy || selected} onClick={() => onSave(c)}>
            {selected ? "Saved to request" : "Save to request"}
          </Button>
        </div>
      </article>
    </Card>
  );
}
