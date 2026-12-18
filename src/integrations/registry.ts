export type ConnectorState = "live" | "not_configured";
export interface ConnectorStatus {
  id: "supabase" | "google_drive" | "github" | "anthropic";
  label: string;
  state: ConnectorState;
  detail: string;
}
export interface ConnectorAdapter {
  id: ConnectorStatus["id"];
  status(env?: Record<string, string | undefined>): ConnectorStatus;
}

const mk = (id: ConnectorStatus["id"], label: string, vars: string[], live: string): ConnectorAdapter => ({
  id,
  status(env = process.env) {
    const missing = vars.filter((v) => !env[v]);
    return missing.length
      ? { id, label, state: "not_configured", detail: `Not configured (missing ${missing.join(", ")})` }
      : { id, label, state: "live", detail: live };
  },
});

/** Detects env/config only; never calls the external service. */
export const adapters: ConnectorAdapter[] = [
  mk("supabase", "Supabase", ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"], "Supabase credentials present"),
  mk(
    "google_drive",
    "Google Drive",
    ["GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON"],
    "Service account present (admin import from shared folders; not yet tested against real Drive)",
  ),
  mk("github", "GitHub", ["GITHUB_TOKEN"], "GitHub token present (sync not yet implemented)"),
  mk(
    "anthropic",
    "Anthropic AI provider",
    ["ANTHROPIC_API_KEY"],
    "API key present (used only if AI_PROVIDER=anthropic)",
  ),
];

export function listConnectors(env: Record<string, string | undefined> = process.env): ConnectorStatus[] {
  return adapters.map((a) => a.status(env));
}
