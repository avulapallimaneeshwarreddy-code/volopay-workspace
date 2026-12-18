import type { Draft } from "@/contracts";
import { TextInput } from "@/components/ui/primitives";

type Fact = Draft["facts"][number];

export function DraftFacts({ facts, onChange }: { facts: Fact[]; onChange: (f: Fact[]) => void }) {
  if (facts.length === 0) return <p className="text-sm text-slate-600">No facts or commitments extracted.</p>;
  const update = (i: number, patch: Partial<Fact>) => onChange(facts.map((f, j) => (j === i ? { ...f, ...patch } : f)));
  return (
    <ul className="flex flex-col gap-2">
      {facts.map((f, i) => (
        <li key={i} className="flex items-center gap-2">
          <input
            type="checkbox"
            aria-label={`Confirm ${f.kind}: ${f.text}`}
            checked={f.confirmed}
            onChange={(e) => update(i, { confirmed: e.target.checked })}
          />
          <span className="w-24 shrink-0 text-xs uppercase text-slate-600">{f.kind}</span>
          <TextInput
            aria-label={`Edit ${f.kind} ${i + 1}`}
            value={f.text}
            onChange={(e) => update(i, { text: e.target.value })}
          />
        </li>
      ))}
    </ul>
  );
}
