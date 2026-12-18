
## Re-check on main @ 80996ca (2026-12-18 night)

Checked by reading the code plus `tsc` (clean), `vitest` (192 pass, 7 skipped) and the full Playwright suite on the dev server in fixture mode (22 of 23 pass). Nothing was run against live Supabase, Drive or Groq.

| Finding | Status |
|---|---|
| Direct login: RPC arg mismatch | Verified fixed (route and SQL both two args) |
| Direct login: migration version clash | Verified fixed (`...15_direct_login`; `...14` is chunks index) |
| Direct login: anon can call the function / no verification | Unchanged; owner accepted the risk |
| Drive index: failed files block the queue | Verified fixed (`skip` ids, `failedIds`) |
| Drive index: duplicate chunks | Verified fixed (unique index `chunks_asset_ord_uidx`; must be applied to live DB) |
| Drive index: write-through permission leak | Verified removed from Ask (service-account-only indexing) |
| Contacts: wrong-person email, date as phone | Fixed in code (name proximity check, date filter); no live check |
| Contacts: `x\.` host filter | Verified fixed (anchored regex) |
| Decks: auto-pick leaks restricted files | Verified fixed (Product/Design only, not restricted/archived; picks shown) |
| Decks: dead `products.ts` | Verified removed |
| Home mic keeps recording after Go | Fixed in `66e1832` (not browser-tested with a real mic) |

Open: `tests/e2e/hercules.spec.ts` "old routes still work" fails twice on the dev server with `ERR_ABORTED` on `/ask` (the route itself returns 200 by curl). Likely a navigation race after the previous route's client redirect, not an app bug, but unconfirmed; owner of the e2e should add `waitForLoadState` between gotos or confirm on the production build. Migrations 14 and 15 must be applied to live Supabase before deploy.
