import type { Contact } from "@/contracts";
import { Badge } from "@/components/ui/primitives";

export interface Outcome {
  accepted: Contact[];
  rejected: { line: number; message: string }[];
  persisted: number;
}

export function ImportPreview({ outcome }: { outcome: Outcome }) {
  return (
    <div className="grid gap-4 text-sm" data-testid="import-preview">
      <div>
        <h3 className="font-medium text-slate-900">Accepted ({outcome.accepted.length})</h3>
        {outcome.accepted.length === 0 ? (
          <p className="text-slate-600">No rows accepted.</p>
        ) : (
          <ul className="mt-1 flex flex-col gap-1">
            {outcome.accepted.map((c) => (
              <li key={c.id}>
                {c.fullName ?? "Role-level"}, {c.designation}, {c.organization}{" "}
                <Badge tone="amber">
                  {c.verification === "role_level_only" ? "Role-level only" : "Needs verification"}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <h3 className="font-medium text-slate-900">Rejected ({outcome.rejected.length})</h3>
        {outcome.rejected.length === 0 ? (
          <p className="text-slate-600">No rejections.</p>
        ) : (
          <ul className="mt-1 flex flex-col gap-1">
            {outcome.rejected.map((r, i) => (
              <li key={`${r.line}-${i}`} className="text-red-900">
                Line {r.line}: {r.message}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
