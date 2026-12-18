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
    <Card className={selected ? "ring-2 ring-brand-indigo/70" : ""}>
      <article aria-label={c.fullName ?? c.designation} data-testid="contact-row">
        <div>
          <h3 className="text-2xl font-semibold tracking-[-0.03em] text-ink">
            <span className="mr-2 text-muted">{ranked.rank}.</span>
            {c.fullName ?? "Role-level recommendation"}
          </h3>
          <p className="mt-1 text-base text-muted">
            {c.designation}, {c.organization}
            {c.brand ? ` (${c.brand})` : ""}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {selected ? <Badge tone="green">Selected</Badge> : null}
            <Badge tone={v.tone}>{v.label}</Badge>
            <Badge tone="indigo">Data source: {SOURCE_BADGE[c.source]}</Badge>
            {c.synthetic ? <Badge>Synthetic</Badge> : null}
          </div>
        </div>
        {label && !c.synthetic ? (
          <p className="mt-2 rounded-xl bg-amber-50 px-2 py-1 text-xs text-amber-900" data-testid="provenance-label">
            {label}
          </p>
        ) : null}
        {c.linkedinUrl ? (
          <p className="mt-2 text-sm">
            <a
              href={c.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex rounded-full bg-brand-indigo/10 px-3 py-1 text-xs font-semibold text-[#3d41a8] hover:bg-brand-indigo/20"
            >
              LinkedIn profile
            </a>
          </p>
        ) : null}
        {c.website || c.publicDetails?.length ? (
          <ul className="mt-2 flex flex-col gap-1 text-sm" data-testid="public-details">
            {c.website ? (
              <li>
                <span className="text-muted">Website: </span>
                <a
                  href={c.website.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-indigo underline"
                >
                  {c.website.url.replace(/^https?:\/\//, "")}
                </a>{" "}
                <a
                  href={c.website.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-muted underline"
                >
                  source
                </a>{" "}
                <Badge tone="amber">
                  {c.website.sourceUrl === c.website.url ? "As entered" : "Unverified, from search"}
                </Badge>
              </li>
            ) : null}
            {c.publicDetails?.map((d) => (
              <li key={d.kind + d.value}>
                <span className="text-muted">{d.kind === "email" ? "Public email: " : "Public phone: "}</span>
                {d.value}{" "}
                <a
                  href={d.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-muted underline"
                >
                  source
                </a>
              </li>
            ))}
          </ul>
        ) : null}
        <dl className="mt-5 grid gap-4 rounded-2xl bg-white p-5 text-sm">
          <div>
            <dt className="mb-0.5 text-xs font-semibold uppercase tracking-wider text-muted">Why this contact</dt>
            <dd className="text-foreground">{ranked.fitReason}</dd>
          </div>
          <div>
            <dt className="mb-0.5 text-xs font-semibold uppercase tracking-wider text-muted">First ask</dt>
            <dd className="text-foreground">{ranked.firstAsk}</dd>
          </div>
          <div>
            <dt className="mb-0.5 text-xs font-semibold uppercase tracking-wider text-muted">Sources</dt>
            <dd>
              {c.evidence.length === 0 ? (
                <span className="text-muted">No sources on file. Verify before outreach.</span>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {c.evidence.map((e) => (
                    <li key={e.url}>
                      <a
                        href={e.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand-indigo underline decoration-black/20 underline-offset-4 hover:decoration-current"
                      >
                        {e.label}
                      </a>{" "}
                      <span className="text-muted">(checked {e.checkedOn})</span>
                    </li>
                  ))}
                </ul>
              )}
            </dd>
          </div>
        </dl>
        <div className="mt-5 flex flex-wrap gap-2">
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
