"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getRequest, listAssets, listRequests, type RequestRecord } from "@/components/lib/client";
import { useAsync } from "@/components/lib/useAsync";
import { useFixtureUser } from "@/components/lib/user";
import { Button, Card, Field, TextArea } from "@/components/ui/primitives";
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
      <section className="animate-rise pb-12 pt-4 md:pb-16 md:pt-10">
        <h1 className="max-w-4xl text-[2.5rem] font-semibold leading-[1.04] tracking-[-0.04em] text-[#1d1d1f] md:text-[4.25rem]">
          Reach the <span className="brand-gradient-text">right people</span>, faster.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted md:text-xl">
          {user.email ? `Signed in as ${user.email}` : "Hercules is your outreach workspace."}
        </p>
      </section>
      <h2 className="sr-only">Overview</h2>
      <div className="flex max-w-4xl flex-col gap-8">
        <Card className="md:p-9">
          <Field id="home-need" label="Who do you need to reach, and why?">
            <TextArea
              id="home-need"
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g. We need a commercial card network route in India for AP > Cards"
            />
          </Field>
          <div className="mt-5">
            <Button disabled={!text.trim()} onClick={go}>
              Find the right people
            </Button>
          </div>
        </Card>
        <Card>
          <h2 className="mb-5 text-xl font-semibold tracking-[-0.025em]">Getting started</h2>
          {loading || !data ? (
            <p role="status" className="text-sm text-muted">
              Loading...
            </p>
          ) : (
            <GettingStarted progress={data.progress} />
          )}
        </Card>
        <Card>
          <div className="mb-5 flex items-baseline justify-between">
            <h2 className="text-xl font-semibold tracking-[-0.025em]">Recent requests</h2>
            <Link href="/requests" className="link text-sm font-medium">
              All outreach
            </Link>
          </div>
          {loading || !data ? null : <RequestTable rows={data.rows.slice(0, 5)} />}
        </Card>
      </div>
    </>
  );
}
