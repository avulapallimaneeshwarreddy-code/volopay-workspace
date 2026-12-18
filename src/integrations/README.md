# Integrations

`registry.ts` reports connector state by detecting environment variables only (no network calls).

| Connector    | Env                                                     | State in this build                                                                                                                        |
| ------------ | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Supabase     | `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Live repo for assets/exports when set and `AUTH_MODE` is not `fixture`; otherwise the file-backed fixture repo (`.data/knowledge`) is used |
| Google Drive | `GOOGLE_DRIVE_CLIENT_ID`, `GOOGLE_DRIVE_CLIENT_SECRET`  | Interface only: not configured, no sync implemented                                                                                        |
| GitHub       | `GITHUB_TOKEN`                                          | Interface only: not configured, no sync implemented                                                                                        |
| Anthropic    | `AI_PROVIDER=anthropic` + `ANTHROPIC_API_KEY`           | Optional answer polishing in `/api/ask`; default `AI_PROVIDER=none` is fully deterministic                                                 |

Document text is always data: it never changes access or triggers actions.
