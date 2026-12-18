"use client";
import { useEffect, useRef, useState } from "react";
import type { CompanyInfo, RankedContact, RequestFields } from "@/contracts";
import { rankContacts } from "@/components/lib/client";

/** Ranks contacts; re-ranks when `fields.objective` changes (and on manual `run`). */
export function useContacts(fields: RequestFields | null, auto: boolean) {
  const [state, setState] = useState<{
    contacts: RankedContact[];
    providerLabel?: string;
    noResults?: string[];
    notices?: string[];
    searchPlan?: { company: string; roles: string[] }[];
    companies?: CompanyInfo[];
    error?: string;
    fixture?: boolean;
    loading: boolean;
  }>({ contacts: [], loading: false });
  const seq = useRef(0);
  const fieldsRef = useRef(fields);
  useEffect(() => {
    fieldsRef.current = fields;
  });

  const run = async () => {
    const f = fieldsRef.current;
    if (!f || !f.need) return;
    const mine = ++seq.current;
    setState((s) => ({ ...s, loading: true, error: undefined }));
    const res = await rankContacts(f);
    if (mine !== seq.current) return;
    setState(
      res.ok
        ? {
            contacts: res.data.contacts,
            providerLabel: res.data.providerLabel,
            noResults: (res.data as { noResults?: string[] }).noResults,
            notices: (res.data as { notices?: string[] }).notices,
            searchPlan: (res.data as { searchPlan?: { company: string; roles: string[] }[] }).searchPlan,
            companies: (res.data as { companies?: CompanyInfo[] }).companies,
            fixture: res.fixture,
            loading: false,
          }
        : { contacts: [], error: res.error.message, loading: false },
    );
  };

  const objective = fields?.objective;
  const ready = !!fields?.need;
  useEffect(() => {
    if (!auto || !ready) return;
    const t = setTimeout(() => void run(), 0);
    return () => clearTimeout(t);
  }, [auto, objective, ready]);

  return { ...state, run };
}
