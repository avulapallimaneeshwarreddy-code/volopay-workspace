"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_GROUPS, SETTINGS_ITEM, type NavItem } from "./nav-items";

/** Grouped vertical sidebar (collapses to a scrollable row on small screens). */
export function SideNav() {
  const pathname = usePathname();
  const isActive = (item: NavItem) =>
    item.href === "/" ? pathname === "/" : item.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
  const link = (item: NavItem) => {
    const active = isActive(item);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-indigo ${
          active ? "bg-[#1d1d1f] text-white" : "text-[#3a3a3d] hover:bg-black/[0.06]"
        }`}
      >
        {item.label}
      </Link>
    );
  };
  return (
    <nav aria-label="Primary" className="flex gap-4 overflow-x-auto md:h-full md:flex-col md:gap-6 md:overflow-visible">
      {NAV_GROUPS.map((g) => (
        <div key={g.title} className="flex items-center gap-1 md:flex-col md:items-stretch">
          <p className="hidden px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted md:block">
            {g.title}
          </p>
          {g.items.map(link)}
        </div>
      ))}
      <div className="flex items-center md:mt-auto md:flex-col md:items-stretch">{link(SETTINGS_ITEM)}</div>
    </nav>
  );
}
