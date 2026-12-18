# Deploy: Vercel + staging Supabase

Variable names below follow `docs/contracts.md`; confirm the full list against `.env.example` (lead-owned) before the first deploy.

## 1. Supabase staging project

1. Create a project (staging only, separate from any production one). Note the project ref, URL, anon key and service-role key.
2. Link and push migrations from a machine with the Supabase CLI: `supabase link --project-ref <ref>`, then `supabase db push --dry-run`, review, then `supabase db push`. The same is available as the gated **Deploy staging** workflow (see Gated migrations).
3. Seed only synthetic data (`supabase/seed.sql` users are `@volopay.test`). Never run the fixture seed against production.
4. Auth > URL configuration:
   - Site URL: `https://<staging-domain>`
   - Redirect URLs: `https://<staging-domain>/**` and, for Vercel previews, `https://*-<team>.vercel.app/**`; `http://localhost:3000/**` for local only.
5. Create storage buckets as defined by the migrations (private; access is via signed URLs only). Confirm RLS is enabled on every table.

## 2. Vercel

1. Import the GitHub repo. Framework: Next.js. Install command: `npm ci --legacy-peer-deps`. Build: `npm run build`.
2. Environment variables (Production/Preview = staging values):

| Variable                        | Value                                   | Notes                                        |
| ------------------------------- | --------------------------------------- | -------------------------------------------- |
| `AUTH_MODE`                     | `supabase`                              | **Never `fixture` on a deployment.**         |
| `NEXT_PUBLIC_SUPABASE_URL`      | project URL                             |                                              |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key                                | safe for the browser; protected by RLS       |
| `SUPABASE_SERVICE_ROLE_KEY`     | service-role key                        | server only; Sensitive; never `NEXT_PUBLIC_` |
| `MAIL_PROVIDER`                 | `test_sink` until real sending approved | then `smtp` with `SMTP_*` variables          |
| `SMTP_HOST/PORT/USER/PASS/FROM` | provider credentials                    | only when `MAIL_PROVIDER=smtp`               |

3. Deploy. `scripts/smoke.mjs` run after deploy confirms fixture auth is off.

## Gated migrations

Migrations are never applied by the app or by CI on push. They run only through the manual `deploy-staging.yml` workflow (`workflow_dispatch`, `push_migrations=true`) which targets the `staging` GitHub Environment. Configure required reviewers on that Environment, plus:

- secrets: `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`
- variables: `SUPABASE_STAGING_PROJECT_REF`, `STAGING_URL`

The workflow runs `supabase db push --dry-run` before the real push. Policy tests (`supabase/tests/*.sql`) must be green in CI first. Make migrations forward-only and backwards compatible with the currently deployed app.

## Secret rotation

- Supabase keys: rotate JWT secret/API keys in the dashboard, update Vercel variables, redeploy, then run the smoke script. Rotate immediately if a service-role key ever appears in a log, client bundle or PR.
- `SUPABASE_ACCESS_TOKEN` / DB password: regenerate, update GitHub Environment secrets.
- SMTP credentials: rotate at the provider, update Vercel, redeploy.
- Record the date of each rotation in the team runbook, never the secret.

## Troubleshooting

| Symptom                               | Likely cause / fix                                                                  |
| ------------------------------------- | ----------------------------------------------------------------------------------- |
| Login loops or "redirect not allowed" | Auth redirect URLs missing the deployed domain.                                     |
| Everything 401                        | `AUTH_MODE` unset or cookies blocked; check Site URL matches the domain used.       |
| Empty libraries for a legit user      | Team membership rows missing; RLS hides the rest by design.                         |
| `npm ci` peer dependency errors       | Use `npm ci --legacy-peer-deps`.                                                    |
| Send returns `send_uncertain` (202)   | Provider outcome unknown; never auto-retry; check provider log, then resolve in UI. |
| 502 `provider_error`                  | SMTP/contact provider credentials or network.                                       |
| Build fails on missing env            | Variables must be set for the Preview environment too.                              |

## Post-deploy smoke checklist

1. `node scripts/smoke.mjs https://<staging-domain>` exits 0 (login page, unauthenticated 401 envelopes, fixture cookie rejected).
2. Sign in with a real staging user via Supabase; the dashboard loads.
3. Create a request, rank contacts, confirm ordering changes with the objective and sources/LinkedIn links are present.
4. Draft and send to a controlled inbox (or confirm `test_sink`); double-click Send yields one message.
5. As a non-leadership user, the Leadership file is absent from library, ask, export and download.
6. As leadership, export a pptx and open it: editable text and notes.
7. No errors in the Vercel function logs; Supabase advisors show no missing-RLS warnings.
