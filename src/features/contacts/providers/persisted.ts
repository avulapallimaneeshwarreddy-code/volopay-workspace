import type { AuthContext, Contact, ContactProvider, RequestFields } from "@/contracts";
import { getContactStore, type ContactStore } from "../store";

/** Imported contacts persisted for the caller's workspace. */
export class PersistedImportedProvider implements ContactProvider {
  readonly id = "imported_list";
  readonly source = "imported_list" as const;
  readonly label = "Imported contacts (workspace, reviewed CSV; unverified)";
  constructor(
    private readonly ctx: AuthContext,
    private readonly store?: ContactStore,
  ) {}
  async search(_fields: RequestFields): Promise<Contact[]> {
    return (this.store ?? (await getContactStore())).list(this.ctx);
  }
}
