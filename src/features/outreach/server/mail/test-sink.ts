import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { MailProvider } from "@/contracts";
import { dataDir } from "../file-repo";

/** Default provider: appends to .data/outbox.json instead of sending. Dedupes on idempotencyKey. */
let chain: Promise<unknown> = Promise.resolve();
export const testSinkProvider: MailProvider = {
  id: "test_sink",
  send(m) {
    const run = chain.then(async () => {
      const file = path.join(process.env.OUTREACH_DATA_DIR ?? dataDir(), "outbox.json");
      let box: { providerMessageId: string; idempotencyKey: string }[] = [];
      try {
        box = JSON.parse(await fs.readFile(file, "utf8"));
      } catch {
        /* first write */
      }
      const prior = box.find((b) => b.idempotencyKey === m.idempotencyKey);
      if (prior) return { providerMessageId: prior.providerMessageId, accepted: true };
      const providerMessageId = `sink-${randomUUID()}`;
      box.push({
        providerMessageId,
        idempotencyKey: m.idempotencyKey,
        from: m.from,
        to: m.to,
        subject: m.subject,
        text: m.text,
        attachments: m.attachments.map((a) => ({
          filename: a.filename,
          contentType: a.contentType,
          bytes: a.content.length,
        })),
        at: new Date().toISOString(),
      } as never);
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, JSON.stringify(box, null, 2));
      return { providerMessageId, accepted: true };
    });
    chain = run.catch(() => undefined);
    return run;
  },
};
