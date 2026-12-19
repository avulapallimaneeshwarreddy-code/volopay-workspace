"use client";
import { useEffect, useState } from "react";
import type { ApiResult } from "@/contracts";
import { Card, ErrorNote, Loading } from "@/components/ui/primitives";
import type { Member } from "@/features/admin/types";
import { MemberRow } from "./MemberRow";

async function call<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const res = await fetch(path, { credentials: "same-origin", ...init });
    return (await res.json()) as ApiResult<T>;
  } catch {
    return { ok: false, error: { code: "internal", message: "Network error" } };
  }
}

/** Admin-only list of workspace members with editable role and teams. The server enforces access. */
export function MembersCard({ fixture }: { fixture: boolean }) {
  const [members, setMembers] = useState<Member[] | null>(null);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);

  useEffect(() => {
    let live = true;
    call<Member[]>("/api/admin/members").then((r) => {
      if (!live) return;
      if (r.ok) setMembers(r.data);
      else setError(r.error);
    });
    return () => {
      live = false;
    };
  }, []);

  const save = async (m: Member) => {
    const r = await call<Member>(`/api/admin/members/${m.userId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ role: m.role, teams: m.teams }),
    });
    if (!r.ok) return r.error.message;
    setMembers((cur) => cur?.map((x) => (x.userId === m.userId ? r.data : x)) ?? null);
    return null;
  };

  return (
    <Card>
      <h2 className="mb-2 text-xl font-semibold tracking-[-0.025em]">Members and teams</h2>
      <p className="mb-4 text-sm text-muted">
        New @volopay.co users join as members of product, design and partnerships on first sign-in. Leadership gives
        access to the Leadership Vault.
        {fixture ? " Fixture mode: changes are kept in memory and reset when the server restarts." : ""}
      </p>
      {error?.code === "forbidden" ? (
        <p className="text-sm text-muted">Only workspace admins can manage members.</p>
      ) : error ? (
        <ErrorNote message={error.message} />
      ) : !members ? (
        <Loading label="Loading members" />
      ) : (
        <ul>
          {[...members]
            // Real people first; the built-in demo accounts (@volopay.test) go last.
            .sort((a, b) => Number(a.email.endsWith("@volopay.test")) - Number(b.email.endsWith("@volopay.test")))
            .filter((m) => process.env.NEXT_PUBLIC_AUTH_MODE === "fixture" || !m.email.endsWith("@volopay.test"))
            .map((m) => (
              <MemberRow key={`${m.userId}:${m.role}:${m.teams.join()}`} member={m} onSave={save} />
            ))}
        </ul>
      )}
    </Card>
  );
}
