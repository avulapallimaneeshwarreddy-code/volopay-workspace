import Link from "next/link";
import type { RequestRecord } from "@/components/lib/client";
import { Badge, EmptyState } from "@/components/ui/primitives";

export function RequestTable({ rows }: { rows: RequestRecord[] }) {
  if (rows.length === 0)
    return (
      <EmptyState title="No requests yet">
        <Link
          href="/requests/new"
          className="text-brand-indigo underline decoration-black/20 underline-offset-4 hover:decoration-current"
        >
          Start your first request
        </Link>
      </EmptyState>
    );
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <caption className="sr-only">Requests</caption>
        <thead className="text-xs font-medium uppercase tracking-wide text-muted">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">
              Need
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Market
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Stage
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Next action
            </th>
            <th scope="col" className="px-4 py-4">
              Due
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-hairline transition-colors hover:bg-black/[0.02]">
              <td className="px-4 py-3 font-medium">
                <Link href={`/requests/${r.id}`} className="font-semibold text-ink hover:text-brand-indigo">
                  {r.fields.need}
                </Link>
              </td>
              <td className="px-4 py-3 font-medium">{r.fields.market}</td>
              <td className="px-4 py-3 font-medium">
                <Badge tone="indigo">{r.stage?.replaceAll("_", " ")}</Badge>
              </td>
              <td className="px-4 py-3 font-medium">{r.nextAction || "Not set"}</td>
              <td className="px-4 py-4">{r.nextActionDue || "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
