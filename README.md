# Hercules

Internal workspace: request -> ranked, sourced contacts -> tailored draft -> reviewed send -> follow-up; plus permission-filtered knowledge, cited answers and editable PPTX/DOCX exports.

## Quick start

```
npm install
cp .env.example .env.local      # AUTH_MODE=fixture for local use
npm run dev
npm run check                    # format, lint, typecheck, unit tests
```

See `docs/architecture.md`, `docs/contracts.md`, `docs/status.md`, `docs/demo.md`, `docs/deploy.md`.

## Module status

See `docs/status.md`.

## Modes

- `AUTH_MODE=fixture` (local and CI): user switcher in the header, file-backed data in `.data/`, mail goes to `.data/outbox.json`.
- `AUTH_MODE=supabase`: real login against Supabase; data in Postgres under row-level security. Needs `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_AUTH_MODE=supabase`.
- Synthetic users (fixture mode only; the hosted app is limited to @volopay.co accounts): product@, regular@, leadership@, design@volopay.test.

## Tests

```
npm run check                                   # format, lint, typecheck, unit tests
APP_URL=http://127.0.0.1:3100 npx vitest run --config tests/api/vitest.config.ts   # API tests against a running server
PW_NO_SERVER=1 APP_URL=http://127.0.0.1:3100 npx playwright test                   # browser tests
SUPABASE_TEST=1 npx vitest run src/features/outreach src/features/knowledge       # live Supabase tests
```

Database: `supabase/migrations/*.sql`, seeds `supabase/seed.sql` and `supabase/seed_knowledge.sql`, policy tests `supabase/tests/run.sh`.
