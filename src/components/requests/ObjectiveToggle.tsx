import type { Objective } from "@/contracts";

const OPTIONS: { value: Objective; label: string }[] = [
  { value: "network_route", label: "We need a commercial card network route" },
  { value: "issuing_apis_sandbox", label: "We need issuing APIs and a sandbox first" },
];

export function ObjectiveToggle({ value, onChange }: { value?: Objective; onChange: (o: Objective) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-foreground">Objective</legend>
      <div role="radiogroup" className="flex flex-wrap gap-2">
        {OPTIONS.map((o) => (
          <label
            key={o.value}
            className={`cursor-pointer rounded-full border px-4 py-2.5 text-sm transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-indigo ${
              value === o.value
                ? "border-ink bg-ink text-white"
                : "border-hairline bg-surface text-foreground hover:bg-black/5"
            }`}
          >
            <input
              type="radio"
              name="objective"
              className="sr-only"
              checked={value === o.value}
              onChange={() => onChange(o.value)}
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
