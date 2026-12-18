"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS, SETTINGS_ITEM, type NavItem } from "./nav-items";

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
        className={`whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-indigo-600 ${
          active ? "bg-indigo-100 text-indigo-900" : "text-slate-700 hover:bg-slate-100"
        }`}
      >
        {item.label}
      </Link>
    );
  };
  return (
    <nav aria-label="Primary" className="flex gap-1 overflow-x-auto md:h-full md:flex-col">
      {NAV_ITEMS.map(link)}
      <div className="md:mt-auto">{link(SETTINGS_ITEM)}</div>
    </nav>
  );
}
