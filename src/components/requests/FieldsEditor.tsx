import { REQUEST_TYPES, type Objective, type RequestFields } from "@/contracts";
import { Field, Select, TextArea, TextInput } from "@/components/ui/primitives";
import { ObjectiveToggle } from "./ObjectiveToggle";

export function FieldsEditor({
  fields,
  onChange,
  idPrefix = "f",
}: {
  fields: RequestFields;
  onChange: (f: RequestFields) => void;
  idPrefix?: string;
}) {
  const set = <K extends keyof RequestFields>(k: K, v: RequestFields[K]) => onChange({ ...fields, [k]: v });
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="md:col-span-2">
        <Field id={`${idPrefix}-need`} label="Need">
          <TextInput
            id={`${idPrefix}-need`}
            value={fields.need}
            onChange={(e) => set("need", e.target.value)}
            required
          />
        </Field>
      </div>
      <div className="md:col-span-2">
        <Field id={`${idPrefix}-why`} label="Why">
          <TextArea id={`${idPrefix}-why`} rows={2} value={fields.why} onChange={(e) => set("why", e.target.value)} />
        </Field>
      </div>
      <Field id={`${idPrefix}-market`} label="Market">
        <TextInput id={`${idPrefix}-market`} value={fields.market} onChange={(e) => set("market", e.target.value)} />
      </Field>
      <Field id={`${idPrefix}-product`} label="Product" hint='For example "AP > Cards"'>
        <TextInput id={`${idPrefix}-product`} value={fields.product} onChange={(e) => set("product", e.target.value)} />
      </Field>
      <Field id={`${idPrefix}-type`} label="Request type">
        <Select
          id={`${idPrefix}-type`}
          value={fields.requestType}
          onChange={(e) => set("requestType", e.target.value as RequestFields["requestType"])}
        >
          {REQUEST_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.replaceAll("_", " ")}
            </option>
          ))}
        </Select>
      </Field>
      <Field id={`${idPrefix}-companies`} label="Companies" hint="Comma separated">
        <TextInput
          id={`${idPrefix}-companies`}
          value={fields.companies.map((c) => c.name).join(", ")}
          onChange={(e) =>
            set(
              "companies",
              e.target.value
                .split(",")
                .map((n) => n.trim())
                .filter(Boolean)
                .map((name) => ({ name })),
            )
          }
        />
      </Field>
      <div className="md:col-span-2">
        <ObjectiveToggle value={fields.objective} onChange={(o: Objective) => set("objective", o)} />
      </div>
    </div>
  );
}
