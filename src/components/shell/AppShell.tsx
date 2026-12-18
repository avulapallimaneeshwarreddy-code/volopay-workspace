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
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:shadow-soft"
      >
        Skip to content
      </a>
      <header className="glass sticky top-0 z-40 border-b border-hairline">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-2.5 md:flex-nowrap md:px-8">
          <Link
            href="/"
            className="rounded-full text-lg font-semibold tracking-[-0.03em] text-[#1d1d1f] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-indigo"
          >
            <span className="brand-gradient-text">Hercules</span>
          </Link>
          <div className="order-3 -mx-1 w-full min-w-0 md:order-none md:mx-0 md:w-auto md:flex-1">
            <SideNav />
          </div>
          <div className="ml-auto flex items-center gap-3 md:ml-0">
            <ModeBadge />
            <UserSwitcher />
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-10 md:px-8 md:py-14">
        {children}
      </main>
    </div>
  );
}
