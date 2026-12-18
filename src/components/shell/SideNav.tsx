"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS, SETTINGS_ITEM, type NavItem } from "./nav-items";

/** Slim top navigation (kept under the SideNav name for import compatibility). */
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
        className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-indigo ${
          active ? "bg-[#1d1d1f] text-white" : "text-[#3a3a3d] hover:bg-black/[0.06]"
        }`}
      >
        {item.label}
      </Link>
    );
  };
  return (
    <nav aria-label="Primary" className="flex items-center gap-1 overflow-x-auto px-1 py-0.5 md:overflow-visible">
      {NAV_ITEMS.map(link)}
      <div className="ml-auto md:ml-0">{link(SETTINGS_ITEM)}</div>
    </nav>
  );
}
