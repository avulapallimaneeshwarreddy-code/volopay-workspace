"use client";
import { useEffect, useState } from "react";

export interface RuntimeStatus {
  mailProvider: "test_sink" | "smtp";
  authMode: string;
  contactSource: string;
}

let cached: Promise<RuntimeStatus | null> | null = null;

function loadStatus() {
  cached ??= fetch("/api/status", { cache: "no-store" })
    .then((r) => r.json() as Promise<{ ok: boolean; data?: RuntimeStatus }>)
    .then((b) => (b.ok && b.data ? b.data : null))
    .catch(() => null);
  return cached;
}

/** Runtime mode flags from /api/status. Null until loaded (or if unavailable). */
export function useStatus(): RuntimeStatus | null {
  const [status, setStatus] = useState<RuntimeStatus | null>(null);
  useEffect(() => {
    let live = true;
    void loadStatus().then((s) => live && setStatus(s));
    return () => {
      live = false;
    };
  }, []);
  return status;
}
