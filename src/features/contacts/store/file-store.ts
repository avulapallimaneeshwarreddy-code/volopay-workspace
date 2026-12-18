import fs from "node:fs";
import path from "node:path";
import type { Contact } from "@/contracts";
import type { ContactStore } from "./types";

interface Row {
  workspaceId: string;
  createdBy: string;
  contact: Contact;
}

/** Fixture-mode store: a JSON file under .data/ (or CONTACTS_DATA_DIR). Workspace scoped. */
export function createFileStore(dir: string): ContactStore {
  const file = path.join(dir, "contacts.json");
  const read = (): Row[] => {
    try {
      return JSON.parse(fs.readFileSync(file, "utf8")) as Row[];
    } catch {
      return [];
    }
  };
  const write = (rows: Row[]) => {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(rows, null, 2));
  };
  return {
    async list(ctx) {
      return read()
        .filter((r) => r.workspaceId === ctx.workspaceId)
        .map((r) => r.contact);
    },
    async insertMany(ctx, contacts) {
      write([
        ...read(),
        ...contacts.map((contact) => ({ workspaceId: ctx.workspaceId, createdBy: ctx.userId, contact })),
      ]);
    },
    async remove(ctx, id) {
      const rows = read();
      const keep = rows.filter((r) => !(r.workspaceId === ctx.workspaceId && r.contact.id === id));
      if (keep.length === rows.length) return false;
      write(keep);
      return true;
    },
  };
}
