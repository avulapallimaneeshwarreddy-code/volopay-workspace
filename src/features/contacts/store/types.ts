import type { AuthContext, Contact } from "@/contracts";

/** Persistence for imported contacts + evidence. Always scoped to ctx.workspaceId. */
export interface ContactStore {
  list(ctx: AuthContext): Promise<Contact[]>;
  insertMany(ctx: AuthContext, contacts: Contact[]): Promise<void>;
  /** Returns false when no such imported contact exists in the caller's workspace. */
  remove(ctx: AuthContext, id: string): Promise<boolean>;
}
