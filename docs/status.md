# Status

Last verified locally on 2026-12-18. "Live" means exercised against the real Supabase project.

| Module                                                                                                 | State                                                                                                     | Evidence                                                   |
| ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Request & Contact Finder (seeded Pine Labs, Visa, NPCI/RuPay; objective rerank; evidence validation)   | works                                                                                                     | 20 unit tests, API + browser tests                         |
| Outreach composer and email (draft, preview, idempotent send, send_uncertain state)                    | works with `test_sink` (writes `.data/outbox.json`); SMTP adapter written, not tested with a real mailbox | 14 contract tests on file repo and on Supabase repo (live) |
| Accounts / pipeline (stage, owner, next action, due date)                                              | works, saved request reloads                                                                              | browser test                                               |
| Product / Design libraries, upload, download                                                           | works (fixture and Supabase)                                                                              | tests                                                      |
| Ask Hercules with citations, conflict / no-evidence handling                                            | works (deterministic lexical retrieval, `AI_PROVIDER=none`)                                               | tests, live matrix                                         |
| Leadership Vault access control                                                                        | works: regular user gets not_found on list, ask, export, download                                         | API, browser and live Supabase tests                       |
| Deck builder (editable PPTX with source notes, DOCX)                                                   | works                                                                                                     | tests open the file                                        |
| Auth                                                                                                   | fixture mode (local/CI) and Supabase email+password (verified with the three synthetic users)             | `scripts/verify-auth.mjs`                                  |
| Supabase schema, RLS, private buckets                                                                  | applied to the project; 29 policy checks on local Postgres plus live checks                               | `supabase/tests`, live tests                               |
| Admin and access                                                                                       | read-only overview; no user management UI yet                                                             |                                                            |
| Campaigns, reply sync, screenshot extraction, live contact discovery, shared CRM sync, onboarding kits | not built                                                                                                 |                                                            |

## Known limits

- Real email delivery to a test inbox needs SMTP credentials (`MAIL_PROVIDER=smtp`, `SMTP_*`). Until then the send is recorded in the sink only.
- Storage policies are by team folder; reading another team's live asset returns chunks and a generated text download, not the original file.
- Exporting requires holding every source library.
- Hosting: needs a Vercel deploy; GitHub Pages cannot run the server routes.
