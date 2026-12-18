# Contact provenance

Seeded directory records (`src/features/contacts/fixtures.ts`). Only documented public examples were supplied by the lead; nothing else (URLs, emails, titles) was added or inferred. All evidence `checkedOn` is 2026-12-18. LinkedIn URLs are used exactly as supplied and are never constructed from names. Evidence becomes "stale" after 180 days and is then penalised, labelled, and forced to `needs_verification`.

| Record         | Org / roles                   | Title (as documented)                                               | LinkedIn (as supplied)                           | Evidence                                                                                              | Verification       |
| -------------- | ----------------------------- | ------------------------------------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------- | ------------------ |
| Shashank Kohli | Pine Labs; issuer + processor | EVP, Product, Issuing Business                                      | https://in.linkedin.com/in/kohlishashank         | https://marketing.pinelabs.com/gff (Pine Labs event team); https://www.pinelabs.com/credit-processing | needs_verification |
| Shruti Gupta   | Visa; network                 | Head of Commercial & Money Movement Solutions, India and South Asia | https://in.linkedin.com/in/shruti-gupta-18805725 | Visa India press release (appointment announcement); Economic Times video feature                     | needs_verification |
| Viral Maru     | NPCI (brand RuPay); network   | Head of RuPay, NPCI                                                 | https://in.linkedin.com/in/viralvora333          | NPCI LinkedIn post (activity-7405115672994988032)                                                     | needs_verification |

Full evidence URLs are in `fixtures.ts` (`SEEDED_CONTACTS`).

## Caveats

- Kohli: title comes from an event-team page; the credit-processing page supports the business area, not the person. Confirm current role.
- Gupta: the press release is an appointment announcement and may be dated; the Economic Times item supports market context only. Confirm current role.
- Maru: the only evidence is a LinkedIn post, and the supplied profile slug (`viralvora333`) does not match the name. Confirm the profile belongs to this person before any use.
- No record is marked `verified`. A human must verify before outreach.

## Synthetic placeholders

All have `synthetic: true`, `fullName: null`, `linkedinUrl: null`, no evidence, `role_level_only`. They are role guidance, not people or real companies:

- `synthetic-ap-ops-lead`: AP Operations / Finance Operations lead (direct-sales workflow owner)
- `synthetic-controller-cfo`: Controller / CFO (direct-sales executive sponsor, separate from workflow owner)
- `synthetic-erp-implementation`: ERP implementation partner lead
- `synthetic-referral-advisory`: Referral / advisory partner lead
- `synthetic-issuer-sponsor`: Issuer-sponsor partnerships lead (placeholder)

## Providers

- `SeededDirectoryProvider`: the records above.
- `ImportedListProvider`: CSV `name,title,company,linkedin_url,evidence_url,checked_on`. Rows with a non-linkedin.com profile URL, a LinkedIn URL without evidence, or a bad evidence URL/date are rejected with a line-numbered error. Imported contacts are never auto-verified.
- `LiveProvider`: live web search (Tavily or Brave) for companies without seeded or imported rows; see `docs/live-search.md`. Not configured => returns `[]` with a notice.

## Aliases

RuPay resolves to NPCI; Pine Labs variants (Ltd, Limited, Pvt Ltd, Pinelabs) resolve to Pine Labs; Visa Inc resolves to Visa. Pine Labs is issuer/processor; Visa and NPCI are networks.

## Labels and seed mode

- Every seeded record shows "Sample record from public sources, verify before outreach" plus a "Data source" badge; synthetic placeholders show "Synthetic" (`src/features/contacts/labels.ts`).
- `CONTACT_SEED_MODE` (default `sample`; `off` returns no seeded rows at all, named executives and synthetic placeholders) lets external demos disable samples. Documented in `.env.example`.

## Reviewed CSV import (the real source)

- `POST /api/contacts/import` (multipart `file`, or a text body; `dryRun=1` previews). Columns `name,title,company,linkedin_url,evidence_url,checked_on` plus optional `market,capabilities` (`;`-separated). Template: `docs/contacts-template.csv` (3 synthetic rows).
- Response: `{accepted, rejected: [{line, message}], persisted}`. Duplicates (name+title+company) are rejected.
- Accepted rows are stored in `contacts` / `contact_evidence` (source `imported_list`, workspace scoped, under the signed-in user's RLS; file-backed `.data/contacts` in fixture mode). They are never `verified`: named rows are `needs_verification`, nameless rows `role_level_only`.
- `GET /api/contacts` lists them; `DELETE /api/contacts/[id]` removes one with its evidence. UI: `/contacts`.
- `rankContacts(fields, providers, { ctx })` adds the workspace's imported contacts. A requested company we know nothing about matches imported contacts by normalised name.
- Requested companies with no candidates come back in `noResults`; the UI shows "No verified contacts for <company>. Import a reviewed CSV or add one manually." linking to `/contacts`.
