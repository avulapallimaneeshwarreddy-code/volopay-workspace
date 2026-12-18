"use client";
import type { SendResult } from "@/contracts";
import { useStatus } from "@/components/lib/status";
import { ErrorNote } from "@/components/ui/primitives";

export function SendStatus({ result, error }: { result?: SendResult; error?: string }) {
  const status = useStatus();
  if (error) return <ErrorNote message={error} />;
  if (!result) return null;
  if (result.state === "send_uncertain")
    return (
      <p role="status" className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Delivery is uncertain. The provider did not confirm acceptance. Do not assume it failed: retrying uses the same
        send intent, so a duplicate will not be sent twice.
      </p>
    );
  if (result.state === "failed")
    return <ErrorNote message="The email was not sent. Review the message and try again." />;
  return (
    <p role="status" className="rounded-md border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-900">
      {status?.mailProvider === "test_sink"
        ? "Recorded in test sink, not delivered."
        : result.providerAccepted
          ? "Accepted by the mail provider."
          : "Recorded as sent."}
      {result.duplicate ? " This was a duplicate of an earlier send; nothing new was sent." : ""}
    </p>
  );
}
