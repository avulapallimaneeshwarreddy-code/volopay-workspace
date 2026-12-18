"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { AuthContext, Team } from "@/contracts";

/** Client-visible auth mode. Anything other than "fixture" means real Supabase auth. */
export const IS_FIXTURE_AUTH = process.env.NEXT_PUBLIC_AUTH_MODE === "fixture";

export type FixtureUserKey = "product" | "regular" | "leadership" | "design";
export const FIXTURE_USER_OPTIONS: { key: FixtureUserKey; label: string; email: string; teams: Team[] }[] = [
  { key: "product", label: "Product user", email: "product@volopay.test", teams: ["product", "partnerships"] },
  { key: "regular", label: "Regular user (sales)", email: "regular@volopay.test", teams: ["sales"] },
  { key: "leadership", label: "Leadership admin", email: "leadership@volopay.test", teams: ["leadership", "product"] },
  { key: "design", label: "Design team", email: "design@volopay.test", teams: ["design"] },
];

const EVENT = "fixture-user-change";

function readCookie(): FixtureUserKey {
  const m = /(?:^|;\s*)fixture_user=([^;]+)/.exec(document.cookie);
  const v = m?.[1];
  return v === "regular" || v === "leadership" || v === "design" ? v : "product";
}

export function setFixtureUser(key: FixtureUserKey) {
  document.cookie = `fixture_user=${key}; path=/; max-age=2592000; samesite=lax`;
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

export interface CurrentUser {
  key: string;
  label: string;
  email: string;
  teams: Team[];
}

/** Fetch the signed-in caller from the server (supabase mode). Null when unauthenticated. */
export async function fetchMe(): Promise<AuthContext | null> {
  try {
    const res = await fetch("/api/me", { cache: "no-store" });
    const body = (await res.json()) as { ok: boolean; data?: AuthContext };
    return body.ok && body.data ? body.data : null;
  } catch {
    return null;
  }
}

const SIGNED_OUT: CurrentUser = { key: "anonymous", label: "Signed out", email: "", teams: [] };

function useMe(): CurrentUser {
  const [user, setUser] = useState<CurrentUser>(SIGNED_OUT);
  useEffect(() => {
    let live = true;
    void fetchMe().then((me) => {
      if (live && me) setUser({ key: me.userId, label: me.email, email: me.email, teams: me.teams });
    });
    return () => {
      live = false;
    };
  }, []);
  return user;
}

function useFixtureCookieUser(): CurrentUser {
  const key = useSyncExternalStore(subscribe, readCookie, () => "product" as FixtureUserKey);
  return FIXTURE_USER_OPTIONS.find((u) => u.key === key) ?? FIXTURE_USER_OPTIONS[0];
}

/** Current user: fixture cookie in fixture mode, GET /api/me in supabase mode (mode is a build-time constant). */
export const useFixtureUser: () => CurrentUser = IS_FIXTURE_AUTH ? useFixtureCookieUser : useMe;
