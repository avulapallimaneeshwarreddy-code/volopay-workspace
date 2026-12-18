"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ModeBadge } from "./ModeBadge";
import { SideNav } from "./SideNav";
import { UserSwitcher } from "./UserSwitcher";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/login") return <main id="main">{children}</main>;
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-2">
        Skip to content
      </a>
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
        <Link href="/" className="text-lg font-semibold text-indigo-700">
          Hercules
        </Link>
        <div className="flex items-center gap-4">
          <ModeBadge />
          <UserSwitcher />
        </div>
      </header>
      <div className="flex flex-1 flex-col md:flex-row">
        <aside className="border-b border-slate-200 bg-white p-2 md:w-56 md:border-r md:border-b-0 md:p-3">
          <SideNav />
        </aside>
        <main id="main" className="min-w-0 flex-1 bg-slate-50 p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
