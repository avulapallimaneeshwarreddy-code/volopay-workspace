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
      <header className="sticky top-0 z-40 bg-black md:hidden">
        <div className="flex items-center justify-between px-4 py-2.5">
          <Link href="/" className="text-lg font-semibold tracking-[-0.03em]">
            <span className="brand-gradient-text">Hercules</span>
          </Link>
          <UserSwitcher />
        </div>
        <div className="px-4 pb-2">
          <SideNav />
        </div>
      </header>
      <div className="flex min-h-screen flex-1">
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-6 bg-black px-3 py-5 md:flex">
          <Link href="/" className="px-3 text-xl font-semibold tracking-[-0.03em]">
            <span className="brand-gradient-text">Hercules</span>
          </Link>
          <div className="min-h-0 flex-1">
            <SideNav />
          </div>
          <div className="flex flex-col gap-2 px-1 [&_label]:!text-white/70 [&_select]:!bg-white/15 [&_select]:!text-white [&_span:not([data-testid])]:!text-white/70 [&_button]:!bg-white/15 [&_button]:!text-white">
            <ModeBadge />
            <UserSwitcher />
          </div>
        </aside>
        <main id="main" className="mx-auto w-full max-w-5xl min-w-0 flex-1 px-4 py-8 md:px-10 md:py-12">
          {children}
        </main>
      </div>
    </div>
  );
}
