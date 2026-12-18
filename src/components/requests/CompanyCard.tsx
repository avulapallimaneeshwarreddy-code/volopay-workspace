import type { RequestFields } from "@/contracts";
import { Badge, Card } from "@/components/ui/primitives";

const search = (q: string) => `https://www.google.com/search?q=${encodeURIComponent(q)}`;

function NotFound({ manual }: { manual: string }) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Badge tone="amber">Not found publicly</Badge>
      <a
        href={manual}
        target="_blank"
        rel="noopener noreferrer"
        className="text-xs font-semibold text-brand-indigo underline underline-offset-4"
      >
        Search manually
      </a>
    </span>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-3 md:grid-cols-[180px_1fr]">
      <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

/** Company links with source labels. Only values that were entered or sourced are shown; nothing is guessed. */
export function CompanyCards({ companies }: { companies: RequestFields["companies"] }) {
  if (!companies.length) return null;
  return (
    <section aria-labelledby="company-h" className="flex flex-col gap-3">
      <h2 id="company-h" className="text-xl font-semibold tracking-tight text-ink">
        Company
      </h2>
      {companies.map((c) => {
        const site = c.domain ? `https://${c.domain.replace(/^https?:\/\//, "")}` : undefined;
        return (
          <Card key={c.name}>
            <details open>
              <summary className="cursor-pointer text-lg font-semibold tracking-tight text-ink">{c.name}</summary>
              <dl className="mt-3 divide-y divide-hairline">
                <Row label="LinkedIn page">
                  <NotFound manual={search(`${c.name} company LinkedIn`)} />
                </Row>
                <Row label="Public contact details">
                  <NotFound manual={search(`${c.name} contact us`)} />
                </Row>
                <Row label="Website">
                  {site ? (
                    <span className="flex flex-wrap items-center gap-2">
                      <a
                        href={site}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand-indigo underline underline-offset-4"
                      >
                        {c.domain}
                      </a>
                      <Badge>As entered</Badge>
                    </span>
                  ) : (
                    <NotFound manual={search(`${c.name} official website`)} />
                  )}
                </Row>
              </dl>
            </details>
          </Card>
        );
      })}
    </section>
  );
}
