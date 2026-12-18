import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

/*
 * Hercules UI primitives. Visual language: spacious, hairline borders, large radii, pill buttons.
 * Reusable vocabulary for other components:
 *   card surface:  rounded-[20px] border border-hairline bg-surface shadow-soft
 *   muted text:    text-muted      headings: font-semibold tracking-tight
 *   links:         className="link" (indigo, underline on hover)
 *   motion:        animate-rise / animate-rise-2 / animate-rise-3, card-hover
 *   gradient text: brand-gradient-text        dark hero: dark-ground
 */

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-indigo";

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" }) {
  const styles = {
    primary: "bg-[#1d1d1f] text-white hover:bg-black active:scale-[0.98] disabled:bg-[#1d1d1f]/30 disabled:text-white",
    secondary:
      "bg-black/[0.06] text-[#1d1d1f] hover:bg-black/[0.1] active:scale-[0.98] disabled:text-[#1d1d1f]/40 disabled:hover:bg-black/[0.06]",
    ghost:
      "text-brand-indigo hover:bg-brand-indigo/10 active:scale-[0.98] disabled:text-[#1d1d1f]/40 disabled:hover:bg-transparent",
  }[variant];
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold transition duration-200 disabled:cursor-not-allowed ${styles} ${focus} ${className}`}
      {...props}
    />
  );
}

const fieldBase = `w-full rounded-2xl border border-black/25 bg-white px-4 py-2.5 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] shadow-[inset_0_1px_0_rgba(0,0,0,0.02)] transition duration-150 hover:border-black/50 focus:border-brand-indigo focus:outline-none focus:ring-4 focus:ring-brand-indigo/20 disabled:bg-black/[0.03] disabled:text-[#6e6e73]`;

export function Field({
  label,
  hint,
  children,
  id,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  id: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-[#1d1d1f]">
        {label}
      </label>
      {children}
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${fieldBase} ${props.className ?? ""}`} />;
}
export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${fieldBase} ${props.className ?? ""}`} />;
}
export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${fieldBase} ${props.className ?? ""}`} />;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`animate-rise rounded-3xl bg-[#f5f5f7] p-6 md:p-7 ${className}`}>{children}</section>;
}

export function Badge({
  children,
  tone = "slate",
}: {
  children: ReactNode;
  tone?: "slate" | "green" | "amber" | "indigo" | "red";
}) {
  const t = {
    slate: "bg-black/[0.06] text-[#1d1d1f]",
    green: "bg-green-100 text-green-900",
    amber: "bg-amber-100 text-amber-900",
    indigo: "bg-brand-indigo/10 text-[#3d41a8]",
    red: "bg-red-100 text-red-900",
  }[tone];
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${t}`}>
      {children}
    </span>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="animate-rise mb-10 flex flex-wrap items-end justify-between gap-4 pt-2">
      <div className="min-w-0">
        <h1 className="text-4xl font-semibold leading-[1.05] tracking-[-0.04em] text-[#1d1d1f] md:text-5xl">{title}</h1>
        {subtitle ? <p className="mt-2 max-w-2xl text-base text-muted md:text-lg">{subtitle}</p> : null}
      </div>
      {actions}
    </div>
  );
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
      {message}
    </p>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-3xl border-2 border-dashed border-black/20 bg-[#f5f5f7] px-8 py-12 text-center">
      <p className="text-base font-semibold text-[#1d1d1f]">{title}</p>
      {children ? <div className="mt-1.5 text-sm text-muted">{children}</div> : null}
    </div>
  );
}

export function Loading({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" className="flex animate-pulse flex-col gap-3">
      <span className="sr-only">{label}...</span>
      <div className="h-5 w-1/3 rounded-full bg-black/[0.08]" />
      <div className="h-24 rounded-2xl bg-black/[0.06]" />
    </div>
  );
}

export function FixtureNotice({ show }: { show?: boolean }) {
  return show ? (
    <p className="mb-4 rounded-full bg-amber-50 px-4 py-1.5 text-xs text-amber-900">
      Sample data, not real contacts or documents.
    </p>
  ) : null;
}

/** Titled content block with generous spacing. */
export function Section({
  title,
  action,
  children,
  className = "",
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`animate-rise ${className}`}>
      {title || action ? (
        <div className="mb-4 flex items-baseline justify-between gap-3">
          {title ? <h2 className="text-xl font-semibold tracking-[-0.025em] text-[#1d1d1f]">{title}</h2> : <span />}
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** Large number with a small label. */
export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <p className="text-3xl font-semibold tracking-[-0.03em] text-[#1d1d1f]">{value}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </div>
  );
}

/** Neutral pill for filters / tags. */
export function Pill({ children, active = false }: { children: ReactNode; active?: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
        active ? "bg-[#1d1d1f] text-white" : "bg-black/[0.06] text-[#1d1d1f]"
      }`}
    >
      {children}
    </span>
  );
}
