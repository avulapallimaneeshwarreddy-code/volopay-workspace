"use client";
import { useState } from "react";

type Company = { name: string; domain?: string };

/** Type a company and press Enter or comma to add it. Any name is allowed. */
export function CompanyChips({
  id,
  value,
  onChange,
}: {
  id: string;
  value: Company[];
  onChange: (c: Company[]) => void;
}) {
  const [draft, setDraft] = useState("");
  const add = (raw: string) => {
    const names = raw
      .split(",")
      .map((n) => n.trim())
      .filter((n) => n && !value.some((c) => c.name.toLowerCase() === n.toLowerCase()));
    if (names.length) onChange([...value, ...names.map((name) => ({ name }))]);
    setDraft("");
  };
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-black/15 bg-white px-2.5 py-2 focus-within:border-brand-indigo focus-within:ring-4 focus-within:ring-brand-indigo/20">
      {value.map((c) => (
        <span
          key={c.name}
          className="inline-flex items-center gap-1 rounded-full bg-black/[0.06] py-1 pl-3 pr-1 text-sm text-[#1d1d1f]"
        >
          {c.name}
          <button
            type="button"
            aria-label={`Remove ${c.name}`}
            onClick={() => onChange(value.filter((x) => x.name !== c.name))}
            className="flex h-6 w-6 items-center justify-center rounded-full text-muted hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-brand-indigo"
          >
            ×
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        placeholder={value.length ? "" : "Type a company, press Enter"}
        className="min-w-[10rem] flex-1 bg-transparent px-1 py-1 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] focus:outline-none"
        onChange={(e) => {
          if (e.target.value.includes(",")) add(e.target.value);
          else setDraft(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add(draft);
          } else if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={() => draft.trim() && add(draft)}
      />
    </div>
  );
}
