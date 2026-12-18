import type { Objective } from "@/contracts";

const OPTIONS: { value: Objective; label: string }[] = [
  { value: "network_route", label: "We need a commercial card network route" },
  { value: "issuing_apis_sandbox", label: "We need issuing APIs and a sandbox first" },
];

export function ObjectiveToggle({ value, onChange }: { value?: Objective; onChange: (o: Objective) => void }) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium text-slate-800">Objective</legend>
      <div role="radiogroup" className="flex flex-wrap gap-2">
        {OPTIONS.map((o) => (
          <label
            key={o.value}
            className={`cursor-pointer rounded-md border px-3 py-2 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-indigo-600 ${
              value === o.value
                ? "border-indigo-600 bg-indigo-50 text-indigo-900"
                : "border-slate-300 bg-white text-slate-800"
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
