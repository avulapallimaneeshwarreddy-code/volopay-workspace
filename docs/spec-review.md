# Hercules spec review (2026-12-18)

Source-based audit by two product reviewers (design/UX, data/content). The live site was not reachable from the audit sandbox, so Library, Mail and Builder findings are spot checks. Backend is out of scope per owner: section B is a proposal only, nothing in it should be built now. No data reset or Supabase work is part of this spec.

## A. Frontend fixes (build now, hand to design thread)

### P0

1. `useAsync` has no `.catch` (`src/components/lib/useAsync.ts`): a failed fetch leaves a permanent "Loading". Store `{error}`, render `ErrorNote` with Retry. S
2. Test-mode label only in the desktop sidebar. Show `ModeBadge` in the mobile header (`AppShell.tsx`) and suffix Send in `Composer.tsx` / `MailComposer.tsx`, e.g. "Send (test sink, not delivered)". S
3. Sample data labelling is partial. Replace `FixtureNotice` copy with "Sample data, not real contacts" on Library, Ask, Builder; add a "Sample" chip to all `SEED_IDS` library assets and to drafts made in `test_sink` mode. S
4. Mail draft honesty is prompt-only (`src/app/mail/_lib/draft.ts`, temperature 0.4). Add an app-side validator: reject any URL, email or number in the draft not present in the input or approved library text; fall back to the template. Pass recipient name/title as structured fields only when verified. Add "no pricing or commitments". S/M
5. Unverified contacts: add a clear "No match: import a list or paste a LinkedIn profile" path and warn in the composer when the recipient is `needs_verification`. S

### P1

6. Company card (new feature) on request detail between Request and Contacts (`RequestDetail.tsx`), one collapsible block per company, three rows: LinkedIn company page, public contact details (generic inbox/phone/address only), website. Every row shows link + source label + checked date, or an explicit "Not found publicly" badge with a "Search manually" link; never an empty cell. Add shared `SourceLink` and `NotFound` components, and website/LinkedIn icon columns in `RequestTable.tsx`. M
   - Automatic lookup already exists on branch `agent/contact-links` (`publicInfo.ts`, `ContactCard.tsx`, contract fields). Build the Company card on top of those contract fields once that branch is merged; do not re-implement extraction. Until then, website from `companies[].domain` labelled "as entered".
   - Never guess or construct addresses (e.g. `info@`); show only values with a source link.
7. Request detail is a long scroll: add sticky step nav (Company, Contacts, Draft, Follow-up); collapse the Request card to a summary once saved. M
8. Merge "Use in email" and "Save to request" in `ContactCard.tsx` (both call `choose`) into one "Select and draft". S
9. Contrast: sidebar group titles `white/50` to `white/70`; darken Badge text on tints. Selected contact gets a "Selected" badge, not ring only. S
10. Library card is a clickable div (`AssetGrid.tsx`): use button/anchor, check thumbnail alt. S
11. Surface tokens: `Card` uses `rounded-3xl bg-[#f5f5f7]` vs documented `rounded-[20px] border bg-surface`; use tokens, remove hardcoded hex, fix the comment. M
12. Library content: curate and approve 6 to 10 product assets (partnership one-pager, per-product facts, ICP, objections); composer shows "no approved facts found" when empty. M (content)
13. Draft rules: subject rule, one clear ask, 120-word cap in code, LinkedIn note 300-char check; show which facts were used (`grounded`). S
14. Show `checkedOn` and evidence URL beside every contact plus a stale-evidence label. S

### P2

15. Mobile: stack `RequestTable` rows as cards below `md`; scroll fade or bottom tab bar for nav. M
16. Replace `!important` recolours on UserSwitcher/`.glass-dark` with a `tone="dark"` prop. M
17. Table polish: drop blanket `font-medium`, consistent `py-3`, one empty-value convention ("Not set"), sentence-case stage badges. S
18. Skeleton loading states; real `EmptyState` for Replies, Messages, Ask, and the "Choose a contact" hint. S
19. Copy: "Data source: Imported/Synthetic" to plain wording; "What do you want to do?" to "Goal"; admin-only note on Settings Email test; Ask example prompts. S
20. Chip remove "x" hit area to 24px. S

Keep: skip link, `aria-live` on Ask/Builder, `role="alert"` ErrorNote, labelled Fields.

## B. Backend proposals (NOT to be built now)

1. Company enrichment: done on `agent/contact-links` (per-contact LinkedIn, website, public contact details). Remaining gap to confirm after merge: whether org-level (company page) data is returned, not only per contact.
2. Recall: fall back to company team/leadership pages via `domain` and role-level candidates with a source (today 0 to 1 strong candidates per company; Zerodha, Infosys, Swiggy 0). M
3. Docs/ops: HANDOFF/status still mention email+password auth; two migrations numbered `0013` and `20260101000013_inbound_replies.sql` unapplied live.
