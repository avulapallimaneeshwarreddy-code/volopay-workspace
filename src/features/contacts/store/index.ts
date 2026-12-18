import { createFileStore } from "./file-store";
import type { ContactStore } from "./types";

export type { ContactStore } from "./types";

export function shouldUseFileStore(): boolean {
  if (process.env.AUTH_MODE === "supabase") return false;
  return process.env.AUTH_MODE === "fixture" || !process.env.NEXT_PUBLIC_SUPABASE_URL;
}

const g = globalThis as unknown as { __contactStore?: ContactStore };

/** File-backed (.data/contacts or CONTACTS_DATA_DIR) in fixture mode, else Supabase under the user's RLS. */
export async function getContactStore(): Promise<ContactStore> {
  if (g.__contactStore) return g.__contactStore;
  if (shouldUseFileStore()) return createFileStore(process.env.CONTACTS_DATA_DIR ?? ".data/contacts");
  const { createSupabaseStore } = await import("./supabase-store");
  return createSupabaseStore();
}

/** Test hook. */
export function setContactStore(s: ContactStore | undefined): void {
  g.__contactStore = s;
}
