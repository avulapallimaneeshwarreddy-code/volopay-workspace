import Link from "next/link";
import type { RequestRecord } from "@/components/lib/client";
import { Badge, EmptyState } from "@/components/ui/primitives";

export function RequestTable({ rows }: { rows: RequestRecord[] }) {
  if (rows.length === 0)
    return (
      <EmptyState title="No requests yet">
        <Link href="/requests/new" className="text-indigo-700 underline">
          Start your first request
        </Link>
      </EmptyState>
    );
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Requests</caption>
        <thead className="text-slate-600">
          <tr>
            <th scope="col" className="py-2 pr-4">
              Need
            </th>
            <th scope="col" className="py-2 pr-4">
              Market
            </th>
            <th scope="col" className="py-2 pr-4">
              Stage
            </th>
            <th scope="col" className="py-2 pr-4">
              Next action
            </th>
            <th scope="col" className="py-2">
              Due
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-slate-100">
              <td className="py-2 pr-4">
                <Link href={`/requests/${r.id}`} className="font-medium text-indigo-700 underline">
                  {r.fields.need}
                </Link>
              </td>
              <td className="py-2 pr-4">{r.fields.market}</td>
              <td className="py-2 pr-4">
                <Badge tone="indigo">{r.stage?.replaceAll("_", " ")}</Badge>
              </td>
              <td className="py-2 pr-4">{r.nextAction || "Not set"}</td>
              <td className="py-2">{r.nextActionDue || "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
