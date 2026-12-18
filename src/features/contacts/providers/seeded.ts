import type { Contact, ContactProvider, RequestFields } from "@/contracts";
import { ALL_FIXTURES } from "../fixtures";

export class SeededDirectoryProvider implements ContactProvider {
  readonly id = "seeded_directory";
  readonly source = "seeded_directory" as const;
  readonly label = "Seeded directory (documented public examples + synthetic placeholders; verify before outreach)";
  async search(_fields: RequestFields): Promise<Contact[]> {
    return ALL_FIXTURES.map((c) => ({ ...c }));
  }
}
