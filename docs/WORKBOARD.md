# Work board

Read `docs/HANDOFF.md` first. Claim a task by committing a change to this file **before** you start, touch only the files listed for it, and work on your own branch.

| Task                                                                         | Owner                     | Status       | Branch            | Files                                                                                                                    |
| ---------------------------------------------------------------------------- | ------------------------- | ------------ | ----------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Request page: dropdowns, company chips, voice input                          | session A                 | done, merged | agent/rqui        | src/components/requests/**, src/components/lib/extract.ts                                                                |
| Role-targeted live contact search                                            | session A                 | done, merged | agent/rqrole      | src/features/contacts/**                                                                                                 |
| Show backend `searchPlan` in the request UI (replace static `searchPlan.ts`) | session A                 | in progress  | main              | src/components/requests/searchPlan.ts                                                                                    |
| Verify real Tavily responses and tune parsing                                | unclaimed (account B)     | open         |                   | src/features/contacts/providers/live-search/**                                                                           |
| Drive import (Partnership/product collateral only)                           | unclaimed (account B)     | open         |                   | src/features/knowledge/**                                                                                                |
| LLM-backed Ask                                                               | thread "Continue handoff" | in progress  | agent/llm-ask     | src/features/knowledge/ask*, src/features/knowledge/llm/**                                                               |
| Reply sync and campaigns                                                     | unclaimed (account B)     | open         |                   | src/features/outreach/**                                                                                                 |
| Admin user management                                                        | account B                 | in progress  | agent/admin-users | src/components/shell/AdminPanel*, src/components/admin/** (new), src/app/api/admin/** (new), src/features/admin/** (new) |
| Fix live Supabase test scripts (demo passwords were randomised)              | unclaimed (account B)     | open         |                   | scripts/**, tests/**                                                                                                     |

Update this file and `docs/HANDOFF.md` with every push.
