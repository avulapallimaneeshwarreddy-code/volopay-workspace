import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { ClaimPatch, NewAudit, OutreachRepo } from "./repo";
import {
  ServiceError,
  type AuditEvent,
  type FollowUpTask,
  type StoredMessage,
  type StoredReply,
  type StoredRequest,
} from "./types";

interface Db {
  requests: StoredRequest[];
  messages: StoredMessage[];
  followUps: FollowUpTask[];
  replies: StoredReply[];
  audit: AuditEvent[];
}
const empty = (): Db => ({ requests: [], messages: [], followUps: [], replies: [], audit: [] });

/** Per-file serialization so read-modify-write is atomic within this process. */
const chains = new Map<string, Promise<unknown>>();

export function dataDir(): string {
  return process.env.OUTREACH_DATA_DIR ?? path.join(process.cwd(), ".data");
}

/**
 * JSON-file repo for local/fixture use. Atomic within one process only (single dev server);
 * the Supabase repo provides real cross-instance atomicity.
 */
export class FileRepo implements OutreachRepo {
  private file: string;
  constructor(dir: string = dataDir()) {
    this.file = path.join(dir, "outreach.json");
  }

  private async load(): Promise<Db> {
    try {
      return { ...empty(), ...JSON.parse(await fs.readFile(this.file, "utf8")) };
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return empty();
      throw e;
    }
  }

  private tx<T>(fn: (db: Db) => T, write: boolean): Promise<T> {
    const prev = chains.get(this.file) ?? Promise.resolve();
    const run = prev.then(async () => {
      const db = await this.load();
      const out = fn(db);
      if (write) {
        await fs.mkdir(path.dirname(this.file), { recursive: true });
        const tmp = `${this.file}.${process.pid}.${randomUUID()}.tmp`;
        await fs.writeFile(tmp, JSON.stringify(db, null, 2));
        await fs.rename(tmp, this.file);
      }
      return out;
    });
    chains.set(
      this.file,
      run.catch(() => undefined),
    );
    return run;
  }

  putRequest(r: StoredRequest) {
    return this.tx((db) => {
      const i = db.requests.findIndex((x) => x.id === r.id && x.workspaceId === r.workspaceId);
      if (i >= 0) db.requests[i] = r;
      else db.requests.push(r);
    }, true);
  }
  getRequest(ws: string, id: string) {
    return this.tx((db) => db.requests.find((x) => x.id === id && x.workspaceId === ws) ?? null, false);
  }
  listRequests(ws: string) {
    return this.tx(
      (db) => db.requests.filter((x) => x.workspaceId === ws).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      false,
    );
  }

  putMessage(m: StoredMessage) {
    return this.tx((db) => {
      const i = db.messages.findIndex((x) => x.id === m.id && x.workspaceId === m.workspaceId);
      if (i >= 0) db.messages[i] = m;
      else db.messages.push(m);
    }, true);
  }
  getMessage(ws: string, id: string) {
    return this.tx((db) => db.messages.find((x) => x.id === id && x.workspaceId === ws) ?? null, false);
  }
  getMessageByKey(ws: string, key: string) {
    return this.tx((db) => db.messages.find((x) => x.workspaceId === ws && x.idempotencyKey === key) ?? null, false);
  }
  listMessages(ws: string, requestId: string) {
    return this.tx(
      (db) =>
        db.messages
          .filter((x) => x.workspaceId === ws && x.requestId === requestId)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      false,
    );
  }
  claimForSend(ws: string, id: string, p: ClaimPatch) {
    return this.tx((db) => {
      const m = db.messages.find((x) => x.id === id && x.workspaceId === ws);
      if (!m) return null;
      const keyOwner = db.messages.find((x) => x.workspaceId === ws && x.idempotencyKey === p.idempotencyKey);
      if (keyOwner && keyOwner.id !== id)
        throw new ServiceError("conflict", "idempotencyKey already used for another message");
      if (m.state !== "draft" && m.state !== "failed") return null;
      Object.assign(m, p, {
        state: "sending",
        attempts: m.attempts + 1,
        error: undefined,
        updatedAt: new Date().toISOString(),
      });
      return { ...m };
    }, true);
  }
  updateMessage(ws: string, id: string, patch: Partial<StoredMessage>) {
    return this.tx((db) => {
      const m = db.messages.find((x) => x.id === id && x.workspaceId === ws);
      if (!m) return null;
      Object.assign(m, patch, { updatedAt: new Date().toISOString() });
      return { ...m };
    }, true);
  }

  addFollowUp(t: FollowUpTask) {
    return this.tx((db) => void db.followUps.push(t), true);
  }
  listFollowUps(ws: string, requestId: string) {
    return this.tx((db) => db.followUps.filter((x) => x.workspaceId === ws && x.requestId === requestId), false);
  }
  setFollowUpDone(ws: string, id: string, done: boolean) {
    return this.tx((db) => {
      const t = db.followUps.find((x) => x.id === id && x.workspaceId === ws);
      if (!t) return null;
      t.done = done;
      return { ...t };
    }, true);
  }
  addReply(r: StoredReply) {
    return this.tx((db) => void db.replies.push(r), true);
  }
  listReplies(ws: string, requestId: string) {
    return this.tx((db) => db.replies.filter((x) => x.workspaceId === ws && x.requestId === requestId), false);
  }
  addAudit(e: NewAudit) {
    return this.tx((db) => void db.audit.push({ ...e, id: randomUUID(), createdAt: new Date().toISOString() }), true);
  }
  listAudit(ws: string) {
    return this.tx((db) => db.audit.filter((x) => x.workspaceId === ws), false);
  }
}
