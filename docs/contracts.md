# Contracts

Types and zod schemas live in `src/contracts/index.ts` (lead-owned). All APIs return `ApiResult<T>` via `ok()/fail()` from `src/lib/api.ts`.

## Auth

`getAuthContext()` (`src/lib/auth/context.ts`) -> `AuthContext | null`. `AUTH_MODE=fixture` uses cookie `fixture_user` in {product, regular, leadership} (local/CI only); `AUTH_MODE=supabase` uses real sessions. Fixture users: product (product+partnerships), regular (sales), leadership (leadership+product, admin).

## Access rule (single source of truth)

An asset is visible to a user iff same workspace AND (asset.library in user.teams OR (library not restricted AND published for all)). Leadership library is restricted: only `leadership` team members. Generated artifacts inherit the most restrictive source library. Enforced in SQL (RLS) and again in server code (`src/features/knowledge/access.ts`: `canReadAsset(ctx, asset)`).

## Pages (Frontend)

`/login`, `/` dashboard, `/requests`, `/requests/new`, `/requests/[id]` (contacts, composer, send, next action), `/library/[team]`, `/ask`, `/vault`, `/builder`, `/admin`. Fixture-mode user switcher in header.

## API routes

| Route                                                   | Input -> Output                                                                        | Owner             |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------- |
| `POST /api/contacts/rank`                               | `RequestFields` -> `RankedContact[]` (+`providerLabel`)                                | contacts          |
| `GET/POST /api/requests`, `GET /api/requests/[id]`      | `SaveRequestInput` -> saved request (+selected contact, drafts, messages, next action) | outreach          |
| `POST /api/outreach/draft`                              | `DraftInput` -> `Draft`                                                                | outreach          |
| `POST /api/outreach/send`                               | `SendInput` -> `SendResult` (idempotent on `idempotencyKey`)                           | outreach          |
| `GET/POST /api/assets`, `GET /api/assets/[id]/download` | multipart upload / list / signed URL                                                   | knowledge         |
| `POST /api/ask`                                         | `AskInput` -> `AskAnswer`                                                              | knowledge         |
| `POST /api/exports`                                     | `DeckInput` -> `DeckOutline` or `GeneratedArtifact`                                    | knowledge/exports |

## Module function contracts (route handlers are thin and call these)

- `src/features/contacts/index.ts`: `rankContacts(fields: RequestFields, providers?: ContactProvider[]): Promise<{contacts: RankedContact[]; providerLabel: string}>`. Objective `network_route` ranks network roles first; `issuing_apis_sandbox` ranks issuer/processor roles first. Fixtures: `src/features/contacts/fixtures.ts`.
- `src/features/outreach/server/`: `createDraft(ctx, DraftInput)`, `sendEmail(ctx, SendInput)`, `saveRequest(ctx, SaveRequestInput)`, `getRequest(ctx, id)`. Mail via `MailProvider` (`test_sink` default; `smtp`).
- `src/features/knowledge/`: `listAssets(ctx, filter)`, `uploadAsset(ctx, file, meta)`, `ask(ctx, AskInput)`, `getSignedDownload(ctx, id)`.
- `src/features/exports/`: `buildOutline(ctx, DeckInput)`, `generatePptx(ctx, DeckInput)`, `generateDocx(...)`.

## Errors

`unauthenticated` 401, `forbidden` 403 (and 404 for restricted assets so existence is not revealed: use `not_found`), `validation` 400, `conflict` 409, `provider_error` 502, `send_uncertain` 202 (state kept recoverable, never auto-retried).

## Ownership

| Teammate  | Paths                                                                                                                |
| --------- | -------------------------------------------------------------------------------------------------------------------- |
| frontend  | `src/app/**` (except `src/app/api/**`), `src/components/**`                                                          |
| supabase  | `supabase/**`, `src/lib/auth/supabase.ts`, `src/lib/supabase/**`, `src/types/database.ts`                            |
| backend   | `src/features/outreach/**`, `src/app/api/requests/**`, `src/app/api/outreach/**`                                     |
| contacts  | `src/features/contacts/**`, `src/app/api/contacts/**`, `docs/contact-provenance.md`                                  |
| knowledge | `src/features/knowledge/**`, `src/features/exports/**`, `src/integrations/**`, `src/app/api/{assets,ask,exports}/**` |
| qa        | `tests/**`, `.github/workflows/**`, `docs/{demo,deploy}.md`, `playwright.config.ts`                                  |
| lead      | everything else (contracts, package.json, configs, README, docs/architecture.md, docs/status.md)                     |
