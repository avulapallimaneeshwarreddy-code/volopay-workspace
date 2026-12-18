# QA review of branches merged 2026-12-18

Static code review of main (direct login, drive index, contact links). Not run against live; design-align and decks were not reviewed in depth (see end). Severity: S0 blocker, S1 serious, S2 minor.

## Direct login (`aa0aecb`) - owner: lead thread

- **S0 account takeover.** `hercules_ensure_user(p_email, p_password)` is `security definer` and granted to `anon, authenticated` (migration `20260101000013_direct_login.sql`). Anyone holding the public Supabase publishable key can call it from a browser with any `@volopay.co` address and a password of their choice, which creates the user or overwrites the existing password (including an admin's), then sign in as them. The server-side secret never reaches the DB check. Fix: revoke execute from `anon, authenticated`, grant to `service_role` only, and call it from the route with a server-only service key; or drop this flow for the emailed link.
- **S0 route cannot work as written.** `route.ts` calls the RPC with three args (`p_secret`), the SQL function takes two, so PostgREST returns an error and the user sees "Could not create your account". The `as never` casts hide the mismatch from the type checker.
- **S0 no identity verification.** The migration comment admits it: typing a colleague's address signs you in as them. For an internal tool holding drafts, replies and the Leadership Vault this is an impersonation hole. Needs owner sign-off or the emailed link.
- **S1 version collision.** Two migrations share version `20260101000013` (`direct_login`, `inbound_replies`). Supabase keys on the version, so only one can apply. Renumber one (e.g. `...14`). Also `inbound_replies` is still unapplied live.
- **S2** no rate limit on `/api/auth/direct`; `DIRECT_LOGIN_SECRET` missing returns 500 only after the email check; HANDOFF still says "emailed sign-in link".

## Drive index (`bb0cd9b`) - owner: Ask thread

- **S1 queue stalls on unreadable files.** In `indexDriveAssets`, a file that yields no text stays in `todo`, so every batch retries the same first 10 and `remaining` never falls. With 10+ unreadable files the admin button loops 40 rounds doing nothing. Fix: record failures (tag/marker chunk) and skip them.
- **S1 possible permission leak via write-through.** `indexOne` reads Drive as the asking user (`ctx.email`) and stores the text as library chunks readable by everyone allowed to read that asset. If impersonation is off, or the asker's Drive rights exceed the asset's library rights, text is stored that other users would not see in Drive. Confirm write-through only stores for assets the asker `canReadAsset` and that Drive access matches; otherwise index only via the admin batch.
- **S2 duplicate chunks.** The "already indexed" check is a read-then-write; two concurrent Asks on the same stub both insert. Add a unique (asset, ord) constraint or lock.
- **S2** the 40-round loop in `DriveImportCard` has no cancel; no check for HTTP timeouts on Vercel for 3 parallel Drive reads.

## Contact links (`c289a9a`) - owner: "Show LinkedIn and website on contacts" thread

- **S1 wrong-person details.** `publicDetailsFor` accepts any email/phone in a page whose text names the person, so a page listing several people can attach a colleague's email to the wrong contact. Require the value to be adjacent to the name (same sentence/line) and, for email, local-part or domain consistent with the company.
- **S1 phone false positives.** The `PHONE` regex plus the digit-count check matches dates and ids such as `2026 12 18` or `18-12-2026`. Raise the bar (leading `+`, or 10 digits with context like "tel"/"phone"), and unit-test dates.
- **S2 host filter too broad.** `SKIP_HOSTS` contains `x\.` unanchored, so any host label ending in x (wix, box, dropbox, index) is skipped as a possible website. Anchor to the registrable domain (`(^|\.)x\.com$`).
- **S2** website derived from a search hit is labelled with `sourceUrl` but not clearly marked "found via search" in `ContactCard`; show as unverified. Org-level LinkedIn company page is not returned (per-contact only).

## Decks (`32bbee6`, `9f14b4d`) - owner: decks thread

- **S1 leak risk in auto-pick.** `autoPickAssets` takes any asset the user can read, including restricted libraries (people/leadership), matched on loose substrings of the request and body text. A request like "pitch plan" can pull a "Hiring plan" into an external-facing deck. Restrict auto-pick to live, externally-approved Product/Design assets (non-archived) and show the chosen files to the user before generating.
- **S1 noisy matching.** `m.includes(t) || t.includes(m)` with 3-letter terms (e.g. "car" matches "card", "ap" style stems) and unscored common words; also loads every chunk for the whole workspace on each request. Use whole-word match and only query chunks for candidate assets.
- **S2 dead code.** `products.ts`, `products.test.ts` and `PRODUCTS`/`autoSelect` (from `9f14b4d`) are no longer used by `DeckBuilder.tsx` after `32bbee6`; the product picker was lost in the merge. Decide which UX wins and delete the other.
- **S2 manual path hidden.** "Preview outline" and "Create" stay disabled until sources are ticked, but the picker is now collapsed under "Refine sources" with no hint why the buttons are disabled. Open the details by default or explain the disabled state.
- **S2** "Create deck with AI" no longer shows which files were auto-picked; the artifact notes should list them.

## design-align and Requests (`23afdcb`, `b79a6fd`) - owner: design thread

- **S2 Requests mic** (`VoiceInput` on Home): works only in Chromium/Safari; unsupported browsers render nothing, which is fine, but recording keeps running when the user clicks Go and the final transcript is not re-read (`onDone` is a no-op). Stop recognition in `go()`.
- **S2** Quick-links nav removed from Home; confirm e2e/Playwright specs no longer reference it (none found by grep in `tests/`).
- Not run: full e2e, mobile and keyboard pass; layout commits (`b79a6fd`) only skimmed.

## Not reviewed in depth

Nothing was run against live; run `npm run check` and the Playwright suite on main to confirm.
