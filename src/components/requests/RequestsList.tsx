"use client";
import Link from "next/link";
import { listRequests } from "@/components/lib/client";
import { useAsync } from "@/components/lib/useAsync";
import { PageHeader } from "@/components/ui/primitives";
import { ResultView } from "@/components/ui/ResultView";
import { RequestTable } from "./RequestTable";

export function RequestsList() {
  const { loading, data } = useAsync(listRequests, "requests");
  return (
    <>
      <PageHeader
        title="Outreach"
        subtitle="Every partner or customer outreach request and where it stands."
        actions={
          <Link
            href="/requests/new"
            className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white transition hover:bg-black/80 active:scale-[0.98]"
          >
            New request
          </Link>
        }
      />
      <ResultView loading={loading} result={data}>
        {(rows) => <RequestTable rows={rows} />}
      </ResultView>
    </>
  );
}
