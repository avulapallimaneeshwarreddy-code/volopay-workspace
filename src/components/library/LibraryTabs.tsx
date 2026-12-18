"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchMe } from "@/components/lib/user";

const TABS = [
  { href: "/library/product", label: "Product Hub" },
  { href: "/library/design", label: "Design Library" },
  { href: "/ask", label: "Ask Hercules" },
  { href: "/vault", label: "Leadership Vault", leadership: true },
  { href: "/builder", label: "Deck Builder" },
];

/** Tabs inside the Library section. The Leadership Vault tab shows only for leadership team members. */
export function LibraryTabs({ active }: { active: string }) {
  const [leader, setLeader] = useState(false);
  useEffect(() => {
    let live = true;
    void fetchMe().then((me) => live && setLeader(!!me?.teams.includes("leadership")));
    return () => {
      live = false;
    };
  }, []);
  return (
    <nav aria-label="Library sections" className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">
      {TABS.filter((t) => !t.leadership || leader).map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={active === t.href ? "page" : undefined}
          className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium ${
            active === t.href
              ? "border-indigo-600 text-indigo-800"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
