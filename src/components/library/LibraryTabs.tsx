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
    <nav
      aria-label="Library sections"
      className="mb-6 flex gap-1 overflow-x-auto rounded-full bg-black/[0.04] p-1 w-fit max-w-full"
    >
      {TABS.filter((t) => !t.leadership || leader).map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={active === t.href ? "page" : undefined}
          className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition ${
            active === t.href ? "bg-surface text-ink shadow-soft" : "text-muted hover:text-ink"
          }`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
