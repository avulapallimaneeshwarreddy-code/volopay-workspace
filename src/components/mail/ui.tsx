import type { ReactNode } from "react";

export const inputCls =
  "mt-1.5 w-full rounded-2xl border border-black/25 bg-white px-4 py-2.5 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] hover:border-black/50 focus:border-brand-indigo focus:outline-none focus:ring-4 focus:ring-brand-indigo/20";
export const primaryBtn =
  "rounded-full bg-[#1d1d1f] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-black active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#1d1d1f]/30";
export const ghostBtn =
  "rounded-full bg-black/[0.06] px-4 py-2 text-sm font-semibold text-[#1d1d1f] hover:bg-black/10 disabled:cursor-not-allowed disabled:opacity-40";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-semibold text-[#1d1d1f]">
      {label}
      {hint && <span className="ml-1.5 font-normal text-muted">{hint}</span>}
      {children}
    </label>
  );
}

export function Card({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl bg-[#f5f5f7] p-6 md:p-7 ${className}`}>
      <h2 className="mb-5 text-xl font-semibold tracking-[-0.025em] text-[#1d1d1f]">{title}</h2>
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
    <div className="space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl font-semibold tracking-[-0.04em] text-[#1d1d1f] md:text-5xl">{title}</h1>
        {tabs}
      </header>
      {children}
    </div>
  );
}
