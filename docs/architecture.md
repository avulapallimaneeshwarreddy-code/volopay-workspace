# Architecture

```
Browser -> Next.js (App Router)
  src/app          pages (frontend) + thin API routes
  src/components   UI
  src/features/    domain logic: contacts (ranking), outreach (drafts, mail, pipeline), knowledge (assets, retrieval, ask), exports (pptx/docx)
  src/integrations connector adapters (Drive/GitHub/Supabase MCP assessment; runtime uses APIs, not local MCP)
  src/lib          auth context, api helpers, supabase clients
  src/contracts    shared zod types
Supabase: Auth, Postgres (RLS on every table, workspace scoped), private Storage buckets
```

Decisions: ranking is deterministic (capability, ownership, market, freshness before seniority) so the objective switch visibly reorders. Evidence is stored separately from rank. Access is enforced in both RLS and server code. Mail defaults to a `test_sink` adapter; real SMTP is enabled only with configured secrets, and a send is idempotent with uncertain results kept recoverable. AI defaults to deterministic local adapters (`AI_PROVIDER=none`).
