import type { CompanyInfo, RequestFields } from "@/contracts";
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

function host(u: string): string {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return "source";
  }
}

function Source({ url, checkedOn }: { url: string; checkedOn?: string }) {
  return (
    <span className="text-xs text-muted">
      Source:{" "}
      <a href={url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
        {host(url)}
      </a>
      {checkedOn ? ` (checked ${checkedOn})` : ""}
    </span>
  );
}

function ExtLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-brand-indigo underline underline-offset-4">
      {children}
    </a>
  );
}

/** Company links with source labels. Only values that were entered or sourced are shown; nothing is guessed. */
export function CompanyCards({
  companies,
  info = [],
}: {
  companies: RequestFields["companies"];
  info?: CompanyInfo[];
}) {
  if (!companies.length) return null;
  return (
    <section aria-labelledby="company-h" className="flex flex-col gap-3">
      <h2 id="company-h" className="text-xl font-semibold tracking-tight text-ink">
        Company
      </h2>
      {companies.map((c) => {
        const i = info.find((x) => x.company.trim().toLowerCase() === c.name.trim().toLowerCase());
        const site = c.domain ? `https://${c.domain.replace(/^https?:\/\//, "")}` : undefined;
        return (
          <Card key={c.name}>
            <details open>
              <summary className="cursor-pointer text-lg font-semibold tracking-tight text-ink">{c.name}</summary>
              <dl className="mt-3 divide-y divide-hairline">
                {i?.description ? (
                  <Row label="About">
                    <p>{i.description.value}</p> <Source url={i.description.sourceUrl} checkedOn={i.checkedOn} />
                  </Row>
                ) : null}
                {i?.hq ? (
                  <Row label="Headquarters">
                    <span>{i.hq.value}</span> <Source url={i.hq.sourceUrl} checkedOn={i.checkedOn} />
                  </Row>
                ) : null}
                <Row label="LinkedIn page">
                  {i?.linkedin ? (
                    <span className="flex flex-wrap items-center gap-2">
                      <ExtLink href={i.linkedin.url}>Company page</ExtLink>
                      <Source url={i.linkedin.sourceUrl} checkedOn={i.checkedOn} />
                    </span>
                  ) : (
                    <NotFound manual={search(`${c.name} company LinkedIn`)} />
                  )}
                </Row>
                <Row label="Public contact details">
                  {i?.contactDetails?.length ? (
                    <ul className="flex flex-col gap-1">
                      {i.contactDetails.map((d) => (
                        <li key={d.kind + d.value} className="flex flex-wrap items-center gap-2">
                          <span>{d.value}</span>
                          <Source url={d.sourceUrl} checkedOn={i.checkedOn} />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <NotFound manual={search(`${c.name} contact us`)} />
                  )}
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
                  ) : i?.website ? (
                    <span className="flex flex-wrap items-center gap-2">
                      <ExtLink href={i.website.url}>{host(i.website.url)}</ExtLink>
                      <Source url={i.website.sourceUrl} checkedOn={i.checkedOn} />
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
