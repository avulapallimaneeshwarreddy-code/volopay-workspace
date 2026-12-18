# Marketing collateral in the Product library

## Private seed data

The descriptions, scrub rules and name patterns are derived from Volopay's marketing files, so they are not in git. They live in a private `collateral-seed.json` (gitignored; keys `collateral` and `design`, shapes in `src/features/knowledge/collateral.ts` and `design-collateral.ts`). Both seed scripts read it from the content folder, or from `COLLATERAL_SEED_FILE`. The owner keeps the file outside the repo.

## What is seeded

`scripts/seed-collateral.mjs` loads the PMM guide (`content/pmm/*.md`) and the print PDFs (`content/pdf/*.pdf`) into the Product library, as `product@volopay.test`, under RLS (no service role). Idempotent by title.

| Asset                                                         | Type | approved_for_external                             | Chunks                                            |
| ------------------------------------------------------------- | ---- | ------------------------------------------------- | ------------------------------------------------- |
| `PMM guide: <name>` (13 guides)                               | md   | false, except `PMM guide: facts and names` = true | one per heading section                           |
| Company overview flyer, Welcome folder, Product insert sheets | pdf  | true                                              | a hand-written description of what the pages show |

All assets: library `product`, publish_state `live`, tags `marketing` (PDFs add topic tags such as `overview`, `cards`), product `Volopay platform`. Originals are stored in the private `assets` bucket at `{workspace}/product/<file>` (the full 9.8 MB insert sheets fit the bucket limit, no subset needed). Personal names found in the guides are scrubbed before storing (`scrubPersonalNames` with the private scrub rules); visiting cards are not included. The PDFs are image-only, so their chunks are descriptions written from the rendered pages and `facts-and-names`, not extracted text.

```
NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=~/.ccr/ca-bundle.crt node --env-file=.env.local scripts/seed-collateral.mjs [contentDir]
AUTH_MODE=fixture node scripts/seed-collateral.mjs [contentDir]   # writes .data/knowledge/knowledge.json for the file-backed repo
```

## Outreach use

- `src/features/outreach/server/assets.ts` implements `AssetCatalog` on the knowledge repo. `list` returns assets the sender can read (`canReadAsset`) that are approved for external use and live. `content` rechecks access, approval and publish state on every send, and returns the original file bytes only (never the chunk-text fallback).
- Recommendation (`recommendAsset`): topic terms from product/capability/need matched against title, product and tags; otherwise the company overview when the request or pasted conversation asks for context/background/overview. A short intro with no match gets no attachment. Each recommendation carries `reason` and `revision`.
- Cited facts (`citations.ts`): an email draft may add at most two sentences, built only from the confirmed facts table (customers, payments processed) and live-markets line of approved-for-external assets. Missing facts are omitted. The Draft response carries `sources: [{assetId,title,excerpt}]` and the composer shows them as "Sources used". LinkedIn notes cite nothing.

## Limitations

- `Draft` in `src/contracts` has no `sources` field (lead-owned); the server returns `DraftWithSources` (`Draft & {sources}`) and the Composer reads it as optional. Lead may add it to the contract.
- Supabase storage policies are team-by-path (`{ws}/product/...` readable only by the product team). A sender outside the product team can be recommended a PDF whose original bytes they cannot read; sending then fails with "no readable file" instead of attaching a text stand-in. A storage policy allowing reads of approved-for-external, live assets would remove this.

## Design library: screen proofs

`scripts/seed-design.mjs` loads PNG screen proofs of the printed pieces into the Design library as `design@volopay.test` (member, team `design`; added by `supabase/migrations/20260101000011_design_user.sql`, also in `src/lib/auth/fixtures.ts` as `design` and in the fixture user switcher). Idempotent by title; no service role.

- 25 assets (all `png`, library `design`, `publish_state` live, `approved_for_external` false, `restricted` false): flyer front and back; welcome folder cover, inside left, inside right (a plain black panel), pocket flap and back cover; insert sheets 1 to 7 front and back; visiting cards (2 designs, front and back). The Product library already holds the approved PDFs, so these are internal proofs only.
- Tags: `png`, `screen-proof`, `print` plus a piece tag (`flyer`, `folder`, `insert-sheet`, `visiting-card`, topic tags). `product` holds the piece name (Company overview flyer, Welcome folder, Product insert sheets, Visiting cards).
- Files: private `assets` bucket at `{workspace}/design/<file>` (readable only by the design team, via the team-by-path policy). Sources are the "03 Screen proof" `*screen*.png` files (all under 2 MB, none needed downsampling; the script downsamples to 1600 px wide with ImageMagick above 2 MB). Print, PSD and editable folders are not used.
- One text chunk per asset, written from the rendered image. Visiting-card chunks describe layout only; names, titles, phone numbers and emails are not stored (guarded by the private `design.namePattern`). The PNGs of the cards themselves do show that data, so they stay Design-only.

```
NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=~/.ccr/ca-bundle.crt node --env-file=.env.local scripts/seed-design.mjs [proofsDir]
```

`proofsDir` (default `/tmp/zz-design/stage`) holds the PNGs named in the private seed file (`flyer-front.png`, `folder-1-cover.png`, `insert-01-...png`, `visiting-card-1-front.png`, ...).

### Access observed on the live project

- design@ lists 26 Design assets (the 25 new ones plus the pre-existing "Brand guidelines export (approved)", which has no file), reads 27 chunks and downloads all 25 PNGs (9.4 MB).
- regular@ (sales), product@ and leadership@ (admin, no design team) list the same 26 asset rows and 27 chunks, because live, unrestricted, non-leadership assets are readable by any workspace member under the existing `can_read_asset` rule (metadata and the description text, not only the design team). They cannot download any PNG (25 of 25 refused) and cannot list the `design/` folder: bytes follow team-by-path, and the "approved for external" read policy does not apply because these are not approved. If proof descriptions should be hidden from non-design teams, mark them `restricted` (not done here).
