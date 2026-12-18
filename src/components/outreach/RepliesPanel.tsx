"use client";
import { useEffect, useState } from "react";
import { Badge, Button, Card, ErrorNote } from "@/components/ui/primitives";
import { loadTracking, setDone, startSequence, type Tracking } from "./api";
import { LogReplyForm, outcomeLabel } from "./LogReplyForm";

const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });

/**
 * Replies and follow-ups for one request. Replies are logged by hand (inbox sync is not built);
 * a sequence only schedules reminders, and every follow-up email is drafted and approved as usual.
 */
export function RepliesPanel({ requestId }: { requestId: string }) {
  const [data, setData] = useState<Tracking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const refresh = (msg?: string) => {
    if (msg) setNote(msg);
    setTick((t) => t + 1);
  };

  useEffect(() => {
    let live = true;
    loadTracking(requestId).then((r) => {
      if (!live) return;
      if (r.ok) setData(r.data);
      else setError(r.error.message);
    });
    return () => {
      live = false;
    };
  }, [requestId, tick]);

  if (error) return <ErrorNote message={error} />;
  if (!data) return null;
  const sent = data.messages.filter((m) => m.state === "sent");
  if (!sent.length && !data.replies.length) return null;
  const replied = data.replies.some((r) => r.outcome !== "out_of_office");
  const act = async (p: Promise<{ ok: boolean; error?: { message: string } }>, msg: string) => {
    const r = await p;
    if (!r.ok) setNote(r.error?.message ?? "Failed");
    else refresh(msg);
  };

  return (
    <Card>
      <h2 className="mb-1 text-xl font-semibold tracking-tight text-ink">Replies and follow-ups</h2>
      <p className="mb-5 text-sm text-muted">
        Replies are logged by hand; Hercules does not read the inbox yet. Follow-up steps are reminders, and each email
        is still drafted and approved before it is sent.
      </p>
      {note ? (
        <p role="status" className="mb-4 text-sm text-green-800">
          {note}
        </p>
      ) : null}

      {data.replies.length ? (
        <ul className="mb-5 text-sm">
          {data.replies.map((r) => (
            <li key={r.id} className="py-1">
              <Badge tone={r.outcome === "interested" ? "green" : "slate"}>{outcomeLabel(r.outcome)}</Badge>{" "}
              {`${day(r.receivedAt)}${r.summary ? `: ${r.summary}` : ""}`}
            </li>
          ))}
        </ul>
      ) : null}

      <h3 className="mb-2 text-sm font-semibold">Follow-ups</h3>
      {data.followUps.length ? (
        <ul className="mb-4 text-sm">
          {[...data.followUps]
            .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
            .map((t) => (
              <li key={t.id} className="flex items-center gap-2 py-1">
                <input
                  type="checkbox"
                  aria-label={`Done: ${t.title}`}
                  checked={t.done}
                  onChange={() => act(setDone(t.id, !t.done), t.done ? "Reopened." : "Marked done.")}
                />
                <span className={t.done ? "text-muted line-through" : ""}>
                  {day(t.dueAt)}: {t.title}
                </span>
              </li>
            ))}
        </ul>
      ) : (
        <p className="mb-4 text-sm text-muted">No follow-ups yet.</p>
      )}
      {!replied
        ? sent.map((m) => (
            <Button
              key={m.id}
              variant="secondary"
              className="mb-5 mr-2"
              onClick={() => act(startSequence(m.id), "Follow-up sequence scheduled (days 3, 7 and 14).")}
            >
              Start 3-step follow-up for &quot;{m.subject || "(no subject)"}&quot;
            </Button>
          ))
        : null}

      <h3 className="mb-3 text-sm font-semibold">Log a reply</h3>
      <LogReplyForm requestId={requestId} messages={sent} onDone={(n) => refresh(n)} />
    </Card>
  );
}
