"use client";
import { FIXTURE_USER_OPTIONS, IS_FIXTURE_AUTH, useFixtureUser } from "@/components/lib/user";
import { Badge, Card } from "@/components/ui/primitives";
import { MailTestCard } from "./MailTestCard";

export function AdminPanel() {
  const user = useFixtureUser();
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <MailTestCard />
      <Card>
        <h2 className="mb-3 text-xl font-semibold tracking-[-0.025em]">Current session</h2>
        <p className="text-sm">{user.email}</p>
        <p className="mt-3 flex gap-1.5">
          {user.teams.map((t) => (
            <Badge key={t} tone="indigo">
              {t}
            </Badge>
          ))}
        </p>
      </Card>
      {IS_FIXTURE_AUTH ? <FixtureUsers /> : <AdminNote />}
    </div>
  );
}

function AdminNote() {
  return (
    <Card>
      <p className="text-xs text-muted">
        User and team management requires admin APIs that are not yet part of the contract.
      </p>
    </Card>
  );
}

function FixtureUsers() {
  return (
    <>
      <Card>
        <h2 className="mb-3 text-xl font-semibold tracking-[-0.025em]">Fixture users</h2>
        <ul className="text-sm">
          {FIXTURE_USER_OPTIONS.map((u) => (
            <li key={u.key} className="py-1">
              {u.label}: {u.teams.join(", ")}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-muted">
          User and team management requires admin APIs that are not yet part of the contract.
        </p>
      </Card>
    </>
  );
}
