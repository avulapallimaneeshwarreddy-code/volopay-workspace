import type { Objective, RequestFields } from "@/contracts";
import { Field, Select, TextArea, TextInput } from "@/components/ui/primitives";
import { CompanyChips } from "./CompanyChips";
import { MARKET_OPTIONS, OTHER, PRODUCT_OPTIONS, TYPE_OPTIONS } from "./options";
import { ObjectiveToggle } from "./ObjectiveToggle";

/** A select over fixed options plus "Other (type it)", which reveals a text input. */
function OptionSelect({
  id,
  label,
  value,
  options,
  placeholder,
  otherLabel,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: readonly string[];
  placeholder?: string;
  otherLabel: string;
  onChange: (v: string) => void;
}) {
  const selected = options.includes(value) ? value : !value && placeholder ? "" : OTHER;
  return (
    <Field id={id} label={label}>
      <Select id={id} value={selected} onChange={(e) => onChange(e.target.value === OTHER ? "Other" : e.target.value)}>
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
        <option value={OTHER}>{otherLabel}</option>
      </Select>
      {selected === OTHER ? (
        <TextInput
          aria-label={`${label}, other`}
          value={value === "Other" ? "" : value}
          placeholder="Type it"
          onChange={(e) => onChange(e.target.value || "Other")}
        />
      ) : null}
    </Field>
  );
}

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
    <div className="grid gap-5 md:grid-cols-2">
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
      <Field id={`${idPrefix}-type`} label="What do you want to do?">
        <Select
          id={`${idPrefix}-type`}
          value={fields.requestType}
          onChange={(e) => set("requestType", e.target.value as RequestFields["requestType"])}
        >
          {TYPE_OPTIONS.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </Select>
      </Field>
      <OptionSelect
        id={`${idPrefix}-product`}
        label="Volopay product"
        value={fields.product}
        options={PRODUCT_OPTIONS}
        placeholder="Choose a product"
        otherLabel="Other (type it)"
        onChange={(v) => set("product", v)}
      />
      <OptionSelect
        id={`${idPrefix}-market`}
        label="Market"
        value={fields.market}
        options={MARKET_OPTIONS}
        otherLabel="Other"
        onChange={(v) => set("market", v)}
      />
      <Field id={`${idPrefix}-companies`} label="Companies" hint="Type a company and press Enter or comma">
        <CompanyChips id={`${idPrefix}-companies`} value={fields.companies} onChange={(c) => set("companies", c)} />
      </Field>
      <div className="md:col-span-2">
        <ObjectiveToggle value={fields.objective} onChange={(o: Objective) => set("objective", o)} />
      </div>
    </div>
  );
}
