"use client";
import { useRouter } from "next/navigation";
import {
  FIXTURE_USER_OPTIONS,
  IS_FIXTURE_AUTH,
  setFixtureUser,
  useFixtureUser,
  type FixtureUserKey,
} from "@/components/lib/user";
import { SignOutButton } from "./SignOutButton";

/** Fixture mode: sets the fixture_user cookie. Supabase mode: email + sign out / switch account. */
export function UserSwitcher() {
  if (!IS_FIXTURE_AUTH) return <SessionControls />;
  return <FixtureSwitcher />;
}

function SessionControls() {
  const user = useFixtureUser();
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {user.email ? <span className="hidden w-full truncate text-muted md:block">{user.email}</span> : null}
      <SignOutButton label="Switch account" />
      <SignOutButton />
    </div>
  );
}

function FixtureSwitcher() {
  const user = useFixtureUser();
  const router = useRouter();
  return (
    <div className="flex items-center gap-2 text-sm">
      <label htmlFor="fixture-user" className="hidden text-muted sm:inline">
        Acting as
      </label>
      <select
        id="fixture-user"
        value={user.key}
        onChange={(e) => {
          setFixtureUser(e.target.value as FixtureUserKey);
          router.refresh();
        }}
        className="rounded-full border-0 bg-black/[0.06] px-3 py-1.5 text-sm font-medium text-[#1d1d1f] hover:bg-black/[0.1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-indigo"
      >
        {FIXTURE_USER_OPTIONS.map((u) => (
          <option key={u.key} value={u.key}>
            {u.label}
          </option>
        ))}
      </select>
    </div>
  );
}
