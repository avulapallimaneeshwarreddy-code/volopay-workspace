"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getRequest, listAssets, listRequests, type RequestRecord } from "@/components/lib/client";
import { useAsync } from "@/components/lib/useAsync";
import { useFixtureUser } from "@/components/lib/user";
import { Badge, Button, Card, TextArea } from "@/components/ui/primitives";
import { ASKED_KEY } from "@/components/ask/asked";
import type { Progress } from "./GettingStarted";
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
  const DONE = [...SENT, "closed", "lost", "archived"];
  const needs = (data?.rows ?? []).filter((r) => !DONE.includes(r.stage)).slice(0, 5);
  const label = (r: RequestRecord) => r.nextAction || r.stageNote || r.stage?.replaceAll("_", " ");
  return (
    <div className="flex max-w-4xl flex-col gap-8">
      <section className="animate-rise pt-2">
        <h1 className="text-4xl font-semibold tracking-[-0.04em] text-[#1d1d1f] md:text-5xl">
          What do you want to do?
        </h1>
        <Card className="mt-5 !rounded-3xl !border-0 !bg-[#f5f5f7] !shadow-none">
          <TextArea
            className="!rounded-3xl !border-2 !border-black !bg-white"
            id="home-need"
            aria-label="What do you want to do?"
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g. Find a commercial card network contact in India for AP > Cards"
          />
          <div className="mt-4">
            <Button disabled={!text.trim()} onClick={go}>
              Go
            </Button>
          </div>
        </Card>
      </section>
      <section aria-labelledby="needs-you">
        <h2 id="needs-you" className="mb-3 text-lg font-semibold tracking-[-0.025em]">
          Needs you now
        </h2>
        <Card className="!rounded-3xl !border-0 !bg-[#f5f5f7] !shadow-none">
          {loading || !data ? (
            <p role="status" className="text-sm text-muted">
              Loading...
            </p>
          ) : needs.length ? (
            <ul className="divide-y divide-hairline">
              {needs.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <Link href={`/requests/${r.id}`} className="link font-medium">
                    {label(r)}
                  </Link>
                  <Badge tone="indigo">{r.stage?.replaceAll("_", " ")}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Nothing waiting on you.</p>
          )}
        </Card>
      </section>
      <section aria-labelledby="recent">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 id="recent" className="text-lg font-semibold tracking-[-0.025em]">
            All requests
          </h2>
        </div>
        <Card className="!rounded-3xl !border-0 !bg-[#f5f5f7] !shadow-none">
          {loading || !data ? null : <RequestTable rows={data.rows} />}
        </Card>
      </section>
      <nav aria-label="Quick links" className="flex flex-wrap gap-2">
        {[
          ["/requests/new", "New request"],
          ["/mail", "Mail"],
          ["/library/product", "Library"],
          ["/ask", "Ask"],
        ].map(([h, l]) => (
          <Link
            key={h}
            href={h}
            className="rounded-full bg-black px-4 py-1.5 text-sm font-medium text-white hover:bg-black/80"
          >
            {l}
          </Link>
        ))}
      </nav>
    </div>
  );
}
