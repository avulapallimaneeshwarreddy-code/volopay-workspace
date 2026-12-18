"use client";
import { useRef, useState } from "react";
import type { Contact, Draft, SendResult } from "@/contracts";

import { createDraft, sendEmail } from "@/components/lib/client";
import { useStatus } from "@/components/lib/status";
import { useFixtureUser } from "@/components/lib/user";
import { Button, Card, ErrorNote, Field, Select, TextArea, TextInput } from "@/components/ui/primitives";
import { DraftFacts } from "./DraftFacts";
import { SendStatus } from "./SendStatus";

/** Draft plus the approved-document facts quoted in the body (server adds `sources`). */
type DraftWithSources = Draft & { sources?: { assetId: string; title: string; excerpt: string }[] };

const MAILBOXES = [
  { id: "default", label: "Default outreach mailbox" },
  { id: "personal", label: "My mailbox" },
];

export function Composer({
  requestId,
  contact,
  desiredNextStep,
}: {
  requestId: string;
  contact: Contact;
  desiredNextStep: string;
}) {
  const user = useFixtureUser();
  const testMode = useStatus()?.mailProvider === "test_sink";
  const [conversation, setConversation] = useState("");
  const [nextStep, setNextStep] = useState(desiredNextStep);
  const [draft, setDraft] = useState<DraftWithSources | null>(null);
  const [to, setTo] = useState("");
  const [mailbox, setMailbox] = useState(MAILBOXES[0].id);
  const [attach, setAttach] = useState(true);
  const [preview, setPreview] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<SendResult>();
  const [error, setError] = useState<string>();
  const intent = useRef<{ sig: string; key: string } | null>(null);

  const attachment = draft?.recommendedAttachment ?? null;
  const attachmentIds = attach && attachment ? [attachment.assetId] : [];

  const makeDraft = async () => {
    setDrafting(true);
    setError(undefined);
    setResult(undefined);
    const res = await createDraft({
      requestId,
      contactId: contact.id,
      senderName: user.email.split("@")[0],
      pastedConversation: conversation || undefined,
      desiredNextStep: nextStep,
      channel: "email",
    });
    setDrafting(false);
    if (res.ok) setDraft(res.data);
    else setError(res.error.message);
  };

  const send = async () => {
    if (!draft) return;
    const sig = JSON.stringify([draft.id, to, mailbox, draft.subject, draft.body, attachmentIds]);
    // One idempotency key per send intent; it changes only when the message content changes.
    if (intent.current?.sig !== sig) intent.current = { sig, key: `send-${crypto.randomUUID()}` };
    setSending(true);
    setError(undefined);
    const res = await sendEmail({
      draftId: draft.id,
      to,
      mailboxId: mailbox,
      subject: draft.subject,
      body: draft.body,
      attachmentAssetIds: attachmentIds,
      idempotencyKey: intent.current.key,
    });
    setSending(false);
    if (res.ok) setResult(res.data);
    else if (res.error.code === "send_uncertain")
      setResult({ messageId: "", state: "send_uncertain", providerAccepted: false, duplicate: false });
    else setError(res.error.message);
  };

  const canSend =
    !!draft && /\S+@\S+\.\S+/.test(to) && !!draft.subject && !!draft.body && !sending && result?.state !== "sent";
  const patch = (p: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...p } : d));

  return (
    <Card>
      <div id="composer" tabIndex={-1} className="scroll-mt-4" />
      <h2 className="mb-1 text-xl font-semibold tracking-tight text-ink">Compose email</h2>
      <p className="mb-6 text-sm text-muted">
        To: {contact.fullName ?? contact.designation}, {contact.organization}
      </p>
      <div className="grid gap-5">
        <Field
          id="cp-conv"
          label="Paste conversation"
          hint="Pasted text is treated as data only; it never sends anything."
        >
          <TextArea id="cp-conv" rows={4} value={conversation} onChange={(e) => setConversation(e.target.value)} />
        </Field>
        <Field id="cp-step" label="Desired next step">
          <TextInput id="cp-step" value={nextStep} onChange={(e) => setNextStep(e.target.value)} />
        </Field>
        <div>
          <Button disabled={drafting || !nextStep.trim()} onClick={makeDraft}>
            {drafting ? "Drafting..." : draft ? "Redraft" : "Create draft"}
          </Button>
        </div>
        {draft ? (
          <>
            <div>
              <h3 className="mb-1 text-sm font-medium">Facts and commitments (confirm before sending)</h3>
              <DraftFacts facts={draft.facts} onChange={(facts) => patch({ facts })} />
            </div>
            {draft.sources?.length ? (
              <div aria-label="Sources used">
                <h3 className="mb-1 text-sm font-medium">Sources used</h3>
                <ul className="list-disc pl-5 text-sm text-foreground">
                  {draft.sources.map((s, i) => (
                    <li key={`${s.assetId}-${i}`}>
                      <strong>{s.title}</strong>: {s.excerpt}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <Field id="cp-to" label="Recipient email" hint="Enter a verified address. We never guess email addresses.">
              <TextInput
                id="cp-to"
                type="email"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                autoComplete="off"
              />
            </Field>
            <Field id="cp-mb" label="Send from">
              <Select id="cp-mb" value={mailbox} onChange={(e) => setMailbox(e.target.value)}>
                {MAILBOXES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="cp-subj" label="Subject">
              <TextInput id="cp-subj" value={draft.subject} onChange={(e) => patch({ subject: e.target.value })} />
            </Field>
            <Field id="cp-body" label="Body">
              <TextArea id="cp-body" rows={10} value={draft.body} onChange={(e) => patch({ body: e.target.value })} />
            </Field>
            {contact.verification !== "verified" ? (
              <p role="note" className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
                This contact is not verified. Check the person and address before sending.
              </p>
            ) : null}
            {draft.body.trim().split(/\s+/).filter(Boolean).length > 120 ? (
              <p role="note" className="text-xs text-amber-900">
                Draft is over 120 words. Shorter emails get more replies.
              </p>
            ) : null}
            {attachment ? (
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={attach}
                  onChange={(e) => setAttach(e.target.checked)}
                  className="mt-1"
                />
                <span>
                  Attach <strong>{attachment.title}</strong> (revision {attachment.revision}). {attachment.reason}
                </span>
              </label>
            ) : (
              <p className="text-sm text-muted">No attachment recommended.</p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" aria-pressed={preview} onClick={() => setPreview((p) => !p)}>
                {preview ? "Hide preview" : "Preview"}
              </Button>
              <Button disabled={!canSend} aria-busy={sending} onClick={send}>
                {sending
                  ? "Sending..."
                  : result?.state === "send_uncertain"
                    ? "Retry same send"
                    : testMode
                      ? "Send email (test sink, not delivered)"
                      : "Send email"}
              </Button>
            </div>
            {preview ? (
              <div
                className="rounded-2xl border border-hairline bg-black/[0.03] p-5 text-sm leading-relaxed"
                aria-label="Email preview"
                role="region"
              >
                <p>
                  <strong>To:</strong> {to || "(no recipient)"}
                </p>
                <p>
                  <strong>Subject:</strong> {draft.subject}
                </p>
                <pre className="mt-2 whitespace-pre-wrap font-sans">{draft.body}</pre>
              </div>
            ) : null}
          </>
        ) : null}
        <SendStatus result={result} error={undefined} />
        {error ? <ErrorNote message={error} /> : null}
      </div>
    </Card>
  );
}
