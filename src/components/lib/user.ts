"use client";
import { useSyncExternalStore } from "react";
import type { Team } from "@/contracts";

export type FixtureUserKey = "product" | "regular" | "leadership";
export const FIXTURE_USER_OPTIONS: { key: FixtureUserKey; label: string; email: string; teams: Team[] }[] = [
  { key: "product", label: "Product user", email: "product@volopay.test", teams: ["product", "partnerships"] },
  { key: "regular", label: "Regular user (sales)", email: "regular@volopay.test", teams: ["sales"] },
  { key: "leadership", label: "Leadership admin", email: "leadership@volopay.test", teams: ["leadership", "product"] },
];

const EVENT = "fixture-user-change";

function readCookie(): FixtureUserKey {
  const m = /(?:^|;\s*)fixture_user=([^;]+)/.exec(document.cookie);
  const v = m?.[1];
  return v === "regular" || v === "leadership" ? v : "product";
}

export function setFixtureUser(key: FixtureUserKey) {
  document.cookie = `fixture_user=${key}; path=/; max-age=2592000; samesite=lax`;
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

export function useFixtureUser() {
  const key = useSyncExternalStore(subscribe, readCookie, () => "product" as FixtureUserKey);
  return FIXTURE_USER_OPTIONS.find((u) => u.key === key) ?? FIXTURE_USER_OPTIONS[0];
}
