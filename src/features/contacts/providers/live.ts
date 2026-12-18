import type { Contact, ContactProvider, RequestFields } from "@/contracts";

/** Stub: no live data source is configured. Never fabricates contacts. */
export class LiveProvider implements ContactProvider {
  readonly id = "live_integration";
  readonly source = "live_integration" as const;
  readonly label = "Live integration: not configured";
  status(): "not configured" {
    return "not configured";
  }
  async search(_fields: RequestFields): Promise<Contact[]> {
    return [];
  }
}
