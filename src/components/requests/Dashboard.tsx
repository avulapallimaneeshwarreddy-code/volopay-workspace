"use client";
import Link from "next/link";
import { listRequests } from "@/components/lib/client";
import { useAsync } from "@/components/lib/useAsync";
import { useFixtureUser } from "@/components/lib/user";
import { Card, PageHeader } from "@/components/ui/primitives";
import { ResultView } from "@/components/ui/ResultView";
import { RequestTable } from "./RequestTable";

export function Dashboard() {
  const user = useFixtureUser();
  const { loading, data } = useAsync(listRequests, `dash-${user.key}`);
  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={`Signed in as ${user.email}`}
        actions={
          <Link
            href="/requests/new"
            className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            New request
          </Link>
        }
      />
      <Card>
        <h2 className="mb-3 text-lg font-medium">Open requests</h2>
        <ResultView loading={loading} result={data}>
          {(rows) => <RequestTable rows={rows} />}
        </ResultView>
      </Card>
    </>
  );
}
