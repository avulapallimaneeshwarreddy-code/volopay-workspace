# Hercules

Internal Volopay workspace. Sections in the sidebar:

- **Requests**: describe who you want to reach; get live-searched, sourced contacts and a tailored, cited draft; review, send, follow up.
- **Mail**: write an email (recipient, context, notes, attachments), draft it with AI grounded in the Product library, preview and send. The LinkedIn note tab reads profile screenshots and fills your saved note template.
- **Library**: permission-filtered team libraries, synced from Google Drive.
- **Ask**: cited answers from the Library, Drive and the web.
- **Builder**: editable PPTX/DOCX decks, with an AI outline.
- **Settings** (admin): members and teams, Drive import, email test.

Login is a work-email magic link (@volopay.co only). AI uses Groq (`GROQ_API_KEY`, optional `GROQ_API_KEY_2` fallback, `GROQ_MODEL`, `GROQ_VISION_MODEL`); without a key every AI step falls back to a plain template or library answer. Contacts management was dropped; contacts come from live search.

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
