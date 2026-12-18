# Hercules handoff (for a new Claude account or engineer)

Hercules is an internal Volopay tool: request, live-searched or reviewed contacts, tailored draft, approved send, follow-up; plus a permission-filtered library with cited answers and PPTX/DOCX export.

## Current state (update this after every change)

- Last updated: 2026-12-18 night IST. App sections now: Requests, Mail (email + LinkedIn note), Library, Ask, Builder, Settings. The Contacts page and Home were removed (live search stays inside Requests; contacts import/list API routes remain but have no UI). Mail drafts use the shared Groq client (`src/lib/groq.ts`: `GROQ_API_KEY`, `GROQ_API_KEY_2` fallback, model discovery); admin health check at `/api/health/ai`. Previous note: `main` includes the Apple-style UI branch (`ui/apple-polish`, already merged).
- Login: one field, work email, emailed sign-in link, @volopay.co only (database trigger plus app check). Needs Supabase dashboard Site URL and Redirect URL set to the live URL and `/auth/callback`; not yet confirmed by the owner.
- Live contact search: `SEARCH_PROVIDER=tavily` and key set in Vercel; verified 2026-12-18 against real Tavily responses (branch `agent/tavily-verify`): Tavily often returns the profile URL as the title with `# Name / Headline: ... at Company / Current role:` in the content, and titles like `Name - Title at Company`; the parser now handles both. Recall is still modest (0 to 1 strong candidates per company in 6 trials, e.g. Razorpay 1, Freshworks 1, Zoho 1, Zerodha/Infosys/Swiggy 0); precision is deliberately strict (employer must be in the headline).
- Real email: Gmail SMTP configured in Vercel (allowlist gmail.com); one test send from Settings, Email test, still to be confirmed by the owner.
- GitHub repo visibility: public at last check; the owner was asked to make it private.
- LLM Ask: built (`src/features/knowledge/llm/answer.ts`, Anthropic SDK, structured output, citation validation, lexical fallback). Turn on with `AI_PROVIDER=anthropic` and `ANTHROPIC_API_KEY` in Vercel; not yet tested against the live API.
- Admin user management (account B, 2026-12-18): Settings shows "Members and teams" for admins; `GET /api/admin/members`, `PATCH /api/admin/members/[userId]` (role, teams; admin only; no self-demotion; always one admin left). Tested in fixture mode (unit tests, curl, browser). Not yet exercised against live Supabase, which needs an admin account there first (see item 1).
- Replies and follow-up sequences (account B, 2026-12-18; owner chose in-app only, no inbox reading): the request page has a "Replies and follow-ups" card. Log a reply (outcome + summary) and the request's open follow-ups close, except for out-of-office. "Start 3-step follow-up" schedules reminders at days 3, 7 and 14 after a sent email; nothing auto-sends. Routes: `POST /api/outreach/replies`, `POST /api/outreach/sequence`, `PATCH /api/outreach/follow-ups/[id]`. Tested in fixture mode (unit tests and browser). **Live needs migration `20260101000013_inbound_replies.sql` applied to Supabase first**; until then requests load normally but logging a reply fails. Gmail inbox sync is not built.
- Test scripts (account B, 2026-12-18): `supabase/tests/run.sh` passes again (seed order fixed, `seed_knowledge.sql` loaded, checks keyed to current seed ids, artifact and `inbound_replies` checks added). Live scripts and `SUPABASE_TEST=1` tests no longer hardcode the demo password: set `DEMO_USER_PASSWORD` to the current one (it was randomised on the live project, so the owner must reset the @volopay.test demo users to a known password in Supabase first). API tests honour `OUTREACH_DATA_DIR`. Verified locally: unit 123, API 29, e2e 18 (`PW_CHROME=/usr/bin/google-chrome`), policy tests all pass. Live runs not done (no Supabase access from this sandbox).
- Drive import (account B, 2026-12-18): Settings, "Import from Google Drive". An admin pastes folder links, previews and imports. Only partnership/product collateral is taken; hiring, meetings, performance, pay and people-data folders or names are skipped (deny wins). Files land as `planned`, never approved for external use, tagged `drive:<id>`; re-imports are skipped, and updating a changed file is not built. Auth is a Google service account (`GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON`, read-only scope), so the owner only shares the chosen folders with its email, with no personal sign-in. Tested with a synthetic tree in fixture mode; not yet run against real Drive.
- Google sign-in: not built.

- Mail (2026-12-18): `/mail` (compose, AI draft grounded in approved live Product assets, preview, send through the SMTP pipeline with allowlist, hourly limit and audit) and `/mail/linkedin` (profile screenshots or pasted text to name/company/role via Groq vision, note filled from a template saved in the browser). Routes `POST /api/mail/{draft,send,profile,note}`. Not yet tested against live Groq or real SMTP.

## Where things are

- Code: GitHub repo `avulapallimaneeshwarreddy-code/volopay-workspace`, branch `main` (make sure it is private).
- Live app: https://volopay-workspace.vercel.app (Vercel project `volopay-workspace`, team `basisfi`, deployed with the Vercel CLI).
- Database: Supabase project ref `befdsemamgfimgxrvjow` (ap-south-1), migrations in `supabase/migrations` (applied through 0011 plus the domain-restriction migration, see below).
- Read first: `README.md`, `docs/status.md`, `docs/architecture.md`, `docs/contracts.md`, `CLAUDE.md`, `docs/email-setup.md`, `docs/live-search.md`, `docs/collateral.md`.

## What the new account needs from the owner (never commit these)

Give the new session: this repo access, the Supabase project (connector on the owner's personal org), a `VERCEL_TOKEN`, and the values below as environment secrets.
Vercel production env vars (names only): `AUTH_MODE=supabase`, `NEXT_PUBLIC_AUTH_MODE=supabase`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `MAIL_PROVIDER=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `MAIL_ALLOWED_RECIPIENT_DOMAINS`, `MAIL_MAX_PER_HOUR`, `REQUIRE_VERIFIED_SENDER`, `SEARCH_PROVIDER=tavily`, `TAVILY_API_KEY`, `OUTREACH_DATA_DIR=/tmp`, `KNOWLEDGE_DATA_DIR=/tmp`.
Network hosts the sandbox must allow: `<ref>.supabase.co`, `api.vercel.com`, `api.tavily.com`.

## Resume commands

```
git clone <repo> && cd volopay-workspace && npm install --legacy-peer-deps
cp .env.example .env.local   # AUTH_MODE=fixture NEXT_PUBLIC_AUTH_MODE=fixture for local use
npm run check                # format, lint, typecheck, unit tests
npm run build && AUTH_MODE=fixture NEXT_PUBLIC_AUTH_MODE=fixture npm start -- -p 3100
APP_URL=http://127.0.0.1:3100 npx vitest run --config tests/api/vitest.config.ts
PW_NO_SERVER=1 APP_URL=http://127.0.0.1:3100 npx playwright test
vercel deploy --prod --yes   # with VERCEL_TOKEN set
```

Note: in some sandboxes node needs `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=<proxy ca>` to reach hosts.

## Working method that worked

Lead keeps contracts (`src/contracts/index.ts`, `docs/contracts.md`) and merges. Each helper gets its own git worktree and branch (`git worktree add ../wt/<name> -b agent/<name>`), a narrow set of owned paths and a test requirement, then the lead merges, runs all checks and deploys. See `CLAUDE.md`.

## Remaining work, in priority order (each is independent)

1. Sign-in is limited to @volopay.co in the database (trigger on `auth.users`) and the app. Still needed in the Supabase dashboard: Authentication, URL Configuration, Site URL = the live URL and the same under Redirect URLs; optionally Google provider (then set `NEXT_PUBLIC_GOOGLE_AUTH=1`). Promote the owner to admin and add the `leadership` team with SQL in `team_roles`/`memberships` after their first sign-in (only this first admin needs SQL; after that use Settings, Members and teams).
2. Verify live Tavily contact search for several unseen companies; tune parsing from real responses.
3. Send one real email from the live app (Settings, Email test) and a full request-to-send flow; confirm delivery.
4. Drive import is built: create a Google Cloud service account with the Drive API enabled, put its JSON key in Vercel as `GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON`, share only the partnership and product folders with its email, then preview from Settings.
5. Live-test LLM Ask with a real key; reply sync, Google Slides deck export.
6. Marketing-derived text is out of the current tree (moved to the private, gitignored `collateral-seed.json`). Still to do once the repo is private and other sessions are paused: purge it from git history (`git filter-repo` on `src/features/knowledge/collateral.ts`, `design-collateral.ts` and the two collateral tests), force-push, and have every clone re-clone.
7. Rotate the Gmail app password and the Vercel and Tavily tokens after the demo.

## Honesty rules

Do not claim live discovery unless a search key is configured, do not claim email delivery unless a message was received, never invent URLs, emails or titles, and label every sample or test-mode element in the UI. Keep `docs/status.md` accurate.

## Prompt to paste into the next Claude session

> You are continuing the build of Hercules, an internal Volopay tool, from where the previous session stopped. Read `docs/HANDOFF.md`, `CLAUDE.md`, `docs/status.md` and `docs/contracts.md` in the repo `avulapallimaneeshwarreddy-code/volopay-workspace` first. Then (1) run the resume commands and confirm all checks pass, (2) work down the "Remaining work" list in `docs/HANDOFF.md`, using separate git worktrees for parallel helpers with clear file ownership and merging them yourself, (3) never commit secrets, never claim a live integration without testing it, keep every sample or test-mode element labelled, and keep `docs/status.md` and the "Current state" section of `docs/HANDOFF.md` up to date. I will provide repo access, the Supabase connector, `VERCEL_TOKEN` and the secrets listed in the handoff. Ask me only for things only I can do, one list at a time, and keep working on everything else.

## Ask Hercules: Library + Shared Drive + web (branch feat/ask)

- With `GROQ_API_KEY` set, Ask (`src/features/knowledge/ask-live.ts`) gathers passages from the Library (permission-filtered as before), live Drive files (`src/integrations/drive/live.ts`) and Tavily web results (`web.ts`), and Groq (`llm/groq.ts`) writes a cited answer. No key, or any failure, falls back to the old deterministic library answer.
- Web is queried only when the Library answer is weak. Picking a single library in the UI searches only that library.
- Drive needs `GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON` and `GOOGLE_DRIVE_ROOT_ID` (the shared drive id). Set `GOOGLE_DRIVE_IMPERSONATE=1` (domain-wide delegation, drive.readonly) so Drive applies each asker's own permissions; without it the service account's access applies to everyone in the workspace. Hits under Hiring/Performance/Meetings-style folders are dropped (same deny list as the import policy); unknown ancestry is dropped too.
- Drive reads Docs, Slides, Sheets, txt, md, csv only for now (no PDF/docx). Web and Drive citations use `assetId` `web:n` / `drive:<id>` with external URLs (contracts untouched).
- Untested live: Groq, Tavily, Drive.

## Library page (branch feat/library)

- Search over title, tags and note; file-type chips; list/grid toggle (Design opens as a grid with lazy thumbnails for image files). Upload is a button that opens a short form (file, title, optional description); tags, product, state and external approval sit under "More options".
- Assets imported from Drive (tag `drive:<id>`) show "Open in Drive" instead of Download.
- Descriptions are stored as a `note:` tag because the Asset contract has no description field; the UI hides `note:`/`drive:` tags.

## Drive text stored in the library (branch feat/drive-index)

- Drive-imported assets start with one catalogue chunk (title, path, link). `POST /api/admin/drive-index` (admin, session/RLS, batches of 10) reads each file via the service account and stores its text as chunks 1..40 (`repo.addChunks`). The Admin > Drive card has a "Read file text for Ask" button that loops until done. Ask also stores a file's text the first time it has to read it live.
- Anything that searches the library (Ask, Mail drafts, Decks) now finds that text. Needs `GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON`/`GOOGLE_DRIVE_ROOT_ID` in Production and the account as Viewer on the Shared Drive.
- Not done: refreshing text of files changed in Drive after indexing (chunks are only added, no delete, because chunk delete RLS is unverified).
