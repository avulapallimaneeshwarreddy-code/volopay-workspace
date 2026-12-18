# Marketing collateral in the Product library

## What is seeded

`scripts/seed-collateral.mjs` loads the PMM guide (`content/pmm/*.md`) and the print PDFs (`content/pdf/*.pdf`) into the Product library, as `product@volopay.test`, under RLS (no service role). Idempotent by title.

| Asset                                                         | Type | approved_for_external                             | Chunks                                            |
| ------------------------------------------------------------- | ---- | ------------------------------------------------- | ------------------------------------------------- |
| `PMM guide: <name>` (13 guides)                               | md   | false, except `PMM guide: facts and names` = true | one per heading section                           |
| Company overview flyer, Welcome folder, Product insert sheets | pdf  | true                                              | a hand-written description of what the pages show |

All assets: library `product`, publish_state `live`, tags `marketing` (PDFs add topic tags such as `overview`, `cards`), product `Volopay platform`. Originals are stored in the private `assets` bucket at `{workspace}/product/<file>` (the full 9.8 MB insert sheets fit the bucket limit, no subset needed). Personal names found in the guides are scrubbed before storing (`scrubPersonalNames` in `src/features/knowledge/collateral.ts`); visiting cards are not included. The PDFs are image-only, so their chunks are descriptions written from the rendered pages and `facts-and-names`, not extracted text.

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
