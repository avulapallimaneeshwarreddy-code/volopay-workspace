"use client";
import { useState } from "react";
import { Button, Field, Select, TextArea } from "@/components/ui/primitives";
import { REPLY_OUTCOMES, type StoredReply } from "@/features/outreach/server/types";
import { logReply, type Tracking } from "./api";

const LABEL: Record<StoredReply["outcome"], string> = {
  interested: "Interested",
  not_now: "Not now",
  not_interested: "Not interested",
  out_of_office: "Out of office (keeps follow-ups running)",
  wrong_person: "Wrong person",
  other: "Other",
};
export const outcomeLabel = (o: StoredReply["outcome"]) => LABEL[o].replace(/ \(.*\)$/, "");

/** Records a reply the user received; the server closes open follow-ups unless it is an out-of-office. */
export function LogReplyForm({
  requestId,
  messages,
  onDone,
}: {
  requestId: string;
  messages: Tracking["messages"];
  onDone: (note: string) => void;
}) {
  const [outcome, setOutcome] = useState<StoredReply["outcome"]>("interested");
  const [messageId, setMessageId] = useState(messages[0]?.id ?? "");
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setErr(null);
    const r = await logReply({ requestId, messageId: messageId || undefined, outcome, summary });
    setBusy(false);
    if (!r.ok) return setErr(r.error.message);
    setSummary("");
    onDone(
      r.data.closedFollowUps
        ? `Reply logged. Closed ${r.data.closedFollowUps} open follow-up(s).`
        : "Reply logged. Follow-ups left open.",
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Field id="lr-outcome" label="Reply">
          <Select
            id="lr-outcome"
            value={outcome}
            onChange={(e) => setOutcome(e.target.value as StoredReply["outcome"])}
          >
            {REPLY_OUTCOMES.map((o) => (
              <option key={o} value={o}>
                {LABEL[o]}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="lr-msg" label="In reply to">
          <Select id="lr-msg" value={messageId} onChange={(e) => setMessageId(e.target.value)}>
            <option value="">Not sure</option>
            {messages.map((m) => (
              <option key={m.id} value={m.id}>
                {m.subject || "(no subject)"}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field id="lr-sum" label="What they said" hint="A short summary or the key lines. Stored with the request.">
        <TextArea id="lr-sum" rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} />
      </Field>
      <div className="flex items-center gap-3">
        <Button disabled={busy} onClick={submit}>
          {busy ? "Saving..." : "Log reply"}
        </Button>
        {err ? (
          <span role="alert" className="text-sm text-red-800">
            {err}
          </span>
        ) : null}
      </div>
    </div>
  );
}
