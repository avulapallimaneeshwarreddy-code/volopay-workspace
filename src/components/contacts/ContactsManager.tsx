"use client";
import { useCallback, useEffect, useState } from "react";
import type { ApiResult, Contact } from "@/contracts";
import { Badge, Button, Card, EmptyState, ErrorNote, Loading, PageHeader } from "@/components/ui/primitives";
import { ImportPreview, type Outcome } from "./ImportPreview";
import { TEMPLATE_CSV } from "./template";

async function call<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const res = await fetch(path, { credentials: "same-origin", ...init });
    return (await res.json()) as ApiResult<T>;
  } catch {
    return { ok: false, error: { code: "internal", message: "Network error. Try again." } };
  }
}

export function ContactsManager() {
  const [contacts, setContacts] = useState<Contact[] | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Outcome | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await call<{ contacts: Contact[] }>("/api/contacts");
    if (res.ok) setContacts(res.data.contacts);
    else setError(res.error.message);
  }, []);
  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  const send = async (dryRun: boolean) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const form = new FormData();
    form.set("file", file);
    if (dryRun) form.set("dryRun", "1");
    const res = await call<Outcome>("/api/contacts/import", { method: "POST", body: form });
    setBusy(false);
    if (!res.ok) return setError(res.error.message);
    if (dryRun) return setPreview(res.data);
    setPreview(res.data);
    setNotice(`Saved ${res.data.persisted} contact(s) as needs verification.`);
    setFile(null);
    void load();
  };

  const remove = async (c: Contact) => {
    if (!window.confirm(`Delete ${c.fullName ?? c.designation} and its evidence?`)) return;
    const res = await call<{ id: string }>(`/api/contacts/${encodeURIComponent(c.id)}`, { method: "DELETE" });
    if (!res.ok) return setError(res.error.message);
    void load();
  };

  const href = `data:text/csv;charset=utf-8,${encodeURIComponent(TEMPLATE_CSV)}`;
  return (
    <>
      <PageHeader
        title="Contacts"
        subtitle="Import a reviewed CSV as your contact source. Imported contacts are never auto-verified."
      />
      <div className="flex max-w-[1120px] flex-col gap-8">
        <Card>
          <h2 className="mb-2 text-xl font-semibold tracking-tight text-ink">Import reviewed CSV</h2>
          <p className="mb-5 text-sm leading-relaxed text-muted">
            Columns: name, title, company, linkedin_url, evidence_url, checked_on (optional: market, capabilities).{" "}
            <a
              href={href}
              download="contacts-template.csv"
              className="text-brand-indigo underline decoration-black/20 underline-offset-4 hover:decoration-current"
            >
              Download template
            </a>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="file"
              accept=".csv,text/csv"
              aria-label="CSV file"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setPreview(null);
              }}
            />
            <Button disabled={!file || busy} variant="secondary" onClick={() => void send(true)}>
              Preview
            </Button>
            <Button
              disabled={!file || busy || !preview || preview.accepted.length === 0}
              onClick={() => void send(false)}
            >
              Save accepted rows
            </Button>
          </div>
          {error ? (
            <div className="mt-3">
              <ErrorNote message={error} />
            </div>
          ) : null}
          {notice ? (
            <p role="status" className="mt-3 text-sm text-green-900">
              {notice}
            </p>
          ) : null}
          {preview ? (
            <div className="mt-4">
              <ImportPreview outcome={preview} />
            </div>
          ) : null}
        </Card>
        <Card>
          <h2 className="mb-2 text-xl font-semibold tracking-tight text-ink">Imported contacts</h2>
          {contacts === null ? (
            <Loading />
          ) : contacts.length === 0 ? (
            <EmptyState title="No imported contacts yet">Upload a reviewed CSV above.</EmptyState>
          ) : (
            <ul className="flex flex-col divide-y divide-hairline">
              {contacts.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm">
                  <span>
                    {c.fullName ?? "Role-level"}, {c.designation}, {c.organization}{" "}
                    <Badge tone="amber">
                      {c.verification === "role_level_only" ? "Role-level only" : "Needs verification"}
                    </Badge>{" "}
                    <Badge tone="indigo">Data source: Imported list</Badge>
                  </span>
                  <Button variant="secondary" onClick={() => void remove(c)}>
                    Delete
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
