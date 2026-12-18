"use client";
import { useRouter } from "next/navigation";
import { FIXTURE_USER_OPTIONS, setFixtureUser, useFixtureUser, type FixtureUserKey } from "@/components/lib/user";

/** Fixture-mode only: sets the fixture_user cookie. Real auth ignores this cookie. */
export function UserSwitcher() {
  const user = useFixtureUser();
  const router = useRouter();
  return (
    <div className="flex items-center gap-2 text-sm">
      <label htmlFor="fixture-user" className="text-slate-600">
        Acting as
      </label>
      <select
        id="fixture-user"
        value={user.key}
        onChange={(e) => {
          setFixtureUser(e.target.value as FixtureUserKey);
          router.refresh();
        }}
        className="rounded-md border border-slate-300 bg-white px-2 py-1 focus-visible:outline-2 focus-visible:outline-indigo-600"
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
