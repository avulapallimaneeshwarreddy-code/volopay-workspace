import type { ReactNode } from "react";

export const inputCls =
  "mt-1.5 w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none";
export const primaryBtn =
  "rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-50";
export const ghostBtn =
  "rounded-xl border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50 disabled:opacity-50";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-medium text-neutral-800">
      {label}
      {hint && <span className="ml-1.5 font-normal text-neutral-500">{hint}</span>}
      {children}
    </label>
  );
}

export function Card({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm ${className}`}>
      <h2 className="mb-5 text-base font-semibold text-neutral-900">{title}</h2>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

export function Banner({ kind, children }: { kind: "ok" | "err" | "info"; children: ReactNode }) {
  const c = {
    ok: "border-green-200 bg-green-50 text-green-800",
    err: "border-red-200 bg-red-50 text-red-700",
    info: "border-amber-200 bg-amber-50 text-amber-800",
  }[kind];
  return <p className={`rounded-xl border px-3.5 py-2.5 text-sm ${c}`}>{children}</p>;
}

export function PageShell({ tabs, title, children }: { tabs: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-2 py-2">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-neutral-900">{title}</h1>
        {tabs}
      </header>
      {children}
    </div>
  );
}
