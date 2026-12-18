"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getRequest, listAssets, listRequests, type RequestRecord } from "@/components/lib/client";
import { useAsync } from "@/components/lib/useAsync";
import { useFixtureUser } from "@/components/lib/user";
import { Button, Card, Field, PageHeader, TextArea } from "@/components/ui/primitives";
import { ASKED_KEY } from "@/components/ask/asked";
import { GettingStarted, type Progress } from "./GettingStarted";
import { RequestTable } from "./RequestTable";

const SENT = ["email_sent", "meeting_booked", "technical_evaluation", "pilot_or_closed"];

async function loadProgress(email: string): Promise<{ rows: RequestRecord[]; progress: Progress }> {
  const [reqs, assets] = await Promise.all([listRequests(), listAssets()]);
  const rows = reqs.ok ? [...reqs.data].sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "")) : [];
  const sent = rows.some((r) => SENT.includes(r.stage));
  let drafted = sent;
  if (!drafted) {
    const open = rows.filter((r) => r.selectedContactId || r.stage === "contact_selected").slice(0, 5);
    const details = await Promise.all(open.map((r) => getRequest(r.id)));
    drafted = details.some((d) => d.ok && (d.data.drafts?.length ?? 0) > 0);
  }
  return {
    rows,
    progress: {
      request: rows.length > 0,
      draft: drafted,
      sent,
      document: assets.ok && assets.data.some((a) => a.owner === email || a.owner === "you"),
      asked: typeof window !== "undefined" && window.localStorage.getItem(ASKED_KEY) === "1",
    },
  };
}

export function Home() {
  const user = useFixtureUser();
  const router = useRouter();
  const [text, setText] = useState("");
  const { loading, data } = useAsync(() => loadProgress(user.email), `home-${user.key}`);
  const go = () => router.push(`/requests/new?q=${encodeURIComponent(text.trim())}&extract=1`);
  return (
    <>
      <PageHeader title="Home" subtitle={user.email ? `Signed in as ${user.email}` : undefined} />
      <div className="flex max-w-4xl flex-col gap-6">
        <Card>
          <Field id="home-need" label="Who do you need to reach, and why?">
            <TextArea
              id="home-need"
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g. We need a commercial card network route in India for AP > Cards"
            />
          </Field>
          <div className="mt-3">
            <Button disabled={!text.trim()} onClick={go}>
              Find the right people
            </Button>
          </div>
        </Card>
        <Card>
          <h2 className="mb-3 text-lg font-medium">Getting started</h2>
          {loading || !data ? (
            <p role="status" className="text-sm text-slate-600">
              Loading...
            </p>
          ) : (
            <GettingStarted progress={data.progress} />
          )}
        </Card>
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-medium">Recent requests</h2>
            <Link href="/requests" className="text-sm text-indigo-700 underline">
              All outreach
            </Link>
          </div>
          {loading || !data ? null : <RequestTable rows={data.rows.slice(0, 5)} />}
        </Card>
      </div>
    </>
  );
}
