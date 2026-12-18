"use client";
import { useRouter } from "next/navigation";
import { FIXTURE_USER_OPTIONS, setFixtureUser } from "@/components/lib/user";
import { Button, Card } from "@/components/ui/primitives";

export function LoginPanel() {
  const router = useRouter();
  return (
    <div className="mx-auto mt-24 max-w-md px-4">
      <h1 className="mb-2 text-2xl font-semibold text-slate-900">Sign in to Volopay Workspace</h1>
      <p className="mb-6 text-sm text-slate-600">
        Local fixture mode: choose a test user. Production uses your company sign-in.
      </p>
      <Card>
        <ul className="flex flex-col gap-3">
          {FIXTURE_USER_OPTIONS.map((u) => (
            <li key={u.key} className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-900">{u.label}</p>
                <p className="text-xs text-slate-600">Teams: {u.teams.join(", ")}</p>
              </div>
              <Button
                onClick={() => {
                  setFixtureUser(u.key);
                  router.push("/");
                }}
              >
                Continue
              </Button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
