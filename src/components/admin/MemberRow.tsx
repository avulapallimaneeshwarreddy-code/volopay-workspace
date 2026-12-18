"use client";
import { useState } from "react";
import { TEAMS, type Role, type Team } from "@/contracts";
import { Button, Select } from "@/components/ui/primitives";
import type { Member } from "@/features/admin/types";

/** One editable member: role and team checkboxes, saved together. */
export function MemberRow({ member, onSave }: { member: Member; onSave: (m: Member) => Promise<string | null> }) {
  const [role, setRole] = useState<Role>(member.role);
  const [teams, setTeams] = useState<Team[]>(member.teams);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const dirty = role !== member.role || [...teams].sort().join() !== [...member.teams].sort().join();
  const toggle = (t: Team) => setTeams((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]));

  const save = async () => {
    setBusy(true);
    setErr(await onSave({ ...member, role, teams }));
    setBusy(false);
  };

  return (
    <li className="flex flex-col gap-3 border-b border-hairline py-4 last:border-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-semibold">{member.email}</span>
        <div className="flex items-center gap-2">
          <Select
            aria-label={`Role for ${member.email}`}
            className="w-32"
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
          >
            <option value="member">Member</option>
            <option value="admin">Admin</option>
          </Select>
          <Button variant="secondary" disabled={!dirty || busy || teams.length === 0} onClick={save}>
            {busy ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>
      <fieldset className="flex flex-wrap gap-3 text-sm">
        <legend className="sr-only">Teams for {member.email}</legend>
        {TEAMS.map((t) => (
          <label key={t} className="flex items-center gap-1.5">
            <input type="checkbox" checked={teams.includes(t)} onChange={() => toggle(t)} />
            {t}
          </label>
        ))}
      </fieldset>
      {teams.length === 0 ? <p className="text-xs text-red-800">Keep at least one team.</p> : null}
      {err ? (
        <p role="alert" className="text-xs text-red-800">
          {err}
        </p>
      ) : null}
    </li>
  );
}
