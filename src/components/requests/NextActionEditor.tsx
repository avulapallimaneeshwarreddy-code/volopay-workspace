"use client";
import { useState } from "react";
import { STAGES, type Stage } from "@/contracts";
import type { RequestRecord } from "@/components/lib/client";
import { saveRequest } from "@/components/lib/client";
import { Button, Card, ErrorNote, Field, Select, TextInput } from "@/components/ui/primitives";

export function NextActionEditor({ request, onSaved }: { request: RequestRecord; onSaved: () => void }) {
  const [stage, setStage] = useState<Stage>(request.stage ?? "researching");
  const [action, setAction] = useState(request.nextAction ?? "");
  const [due, setDue] = useState(request.nextActionDue ?? "");
  const [owner, setOwner] = useState(request.fields.ownerUserId ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>();
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    setMsg(undefined);
    const res = await saveRequest({
      id: request.id,
      fields: { ...request.fields, ownerUserId: owner || undefined },
      stage,
      selectedContactId: request.selectedContactId,
      nextAction: action,
      nextActionDue: due || undefined,
    });
    setBusy(false);
    setMsg(res.ok ? { ok: true, text: "Saved." } : { ok: false, text: res.error.message });
    if (res.ok) onSaved();
  };

  return (
    <Card>
      <h2 className="mb-5 text-xl font-semibold tracking-tight text-ink">Next action</h2>
      <div className="grid gap-5 md:grid-cols-2">
        <Field id="na-action" label="Next action">
          <TextInput id="na-action" value={action} onChange={(e) => setAction(e.target.value)} />
        </Field>
        <Field id="na-owner" label="Owner" hint="User id or name">
          <TextInput id="na-owner" value={owner} onChange={(e) => setOwner(e.target.value)} />
        </Field>
        <Field id="na-due" label="Due date">
          <TextInput id="na-due" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </Field>
        <Field id="na-stage" label="Stage">
          <Select id="na-stage" value={stage} onChange={(e) => setStage(e.target.value as Stage)}>
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {s.replaceAll("_", " ")}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="mt-6 flex items-center gap-3">
        <Button disabled={busy} onClick={save}>
          Save next action
        </Button>
        {msg ? (
          msg.ok ? (
            <span role="status" className="text-sm text-green-800">
              {msg.text}
            </span>
          ) : (
            <ErrorNote message={msg.text} />
          )
        ) : null}
      </div>
    </Card>
  );
}
