"use client";
import { useEffect, useState } from "react";
import { AskPanel } from "@/components/ask/AskPanel";

/** Floating "Ask Hercules" button + pop-up panel, available on every page. */
export function AskLauncher() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <>
      {open ? (
        <div
          role="dialog"
          aria-label="Ask Hercules"
          className="fixed inset-x-3 bottom-40 z-50 flex max-h-[70vh] flex-col overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-black/10 md:inset-x-auto md:right-6 md:w-[440px]"
        >
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="text-lg font-semibold tracking-[-0.03em]">Ask Hercules</h2>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="rounded-full px-3 py-1 text-sm font-medium text-muted hover:bg-black/[0.06]"
            >
              Close
            </button>
          </div>
          <div className="overflow-y-auto px-5 pb-5">
            <AskPanel compact />
          </div>
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Ask Hercules"
        className="fixed bottom-20 right-5 z-50 flex h-14 items-center gap-2 rounded-full bg-gradient-to-r from-brand-pink to-brand-indigo px-5 text-sm font-semibold text-white shadow-lg transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black md:right-6"
      >
        <span aria-hidden>✦</span> Ask
      </button>
    </>
  );
}
