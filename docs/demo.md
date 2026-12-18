# 2-minute demo

Setup (once, before the audience arrives): `AUTH_MODE=fixture MAIL_PROVIDER=test_sink npm run dev`, open http://localhost:3000/login. Delete `.data/outbox.json` for a clean outbox. Fixture users (header switcher, or cookie `fixture_user`):

| User       | Teams                 | Role   |
| ---------- | --------------------- | ------ |
| product    | product, partnerships | member |
| regular    | sales                 | member |
| leadership | leadership, product   | admin  |

## Script

**0:00 Product user: find the right contact (45s)**

1. Sign in as `product`. Go to Outreach > New.
2. Need: "Issuing APIs and sandbox for commercial cards". Market India, product "AP > Cards". Objective: **Issuing APIs and sandbox**. Click Rank.
   - Say: "Ranking is explainable. Pine Labs is first because the objective is issuer/processor capability. Each row shows why, the first ask, and the sources."
3. Open a source link and the LinkedIn link on the top contact.
   - Say: "LinkedIn links only appear when verified from a source. Unverified people stay needs-verification, and role-level-only recommendations have no name."
4. Switch the objective to **Network route** and re-rank. Visa / NPCI move to the top.
   - Say: "Same company list, different goal, different order."

**0:45 Outreach, sent exactly once (45s)**

5. Select the top contact, set next action "Follow up Friday", Save. The request page opens.
6. Generate draft. Edit the subject, confirm the recipient, then **double-click Send**.
   - Say: "Send is idempotent: one attempt, one delivery." Show `.data/outbox.json` has one entry.
7. Reload the page. Stage is `email_sent`; the saved next action is still there.

**1:30 Knowledge with access control (30s)**

8. Go to Ask. Ask "What is the card controls roadmap status?". Show the answer with citations to library files.
   - Say: "Answers cite approved documents only. Document text is data, never instructions."
9. Switch to `regular`. Open Vault and Library > Leadership: the Leadership file is not listed. Ask about it: no leak. Mention that API, download and export are denied too (404, existence hidden).
10. Switch to `leadership`. Open Vault, select the Leadership file, Export > pptx. Open the file: editable slide text and speaker notes. Say: "Generated decks inherit the most restrictive source library."

## If something goes wrong

- Rank empty: check the Need field is filled and the dev server console.
- Send shows "uncertain": do not retry; it is kept recoverable by design. Say so, then check the outbox.
- Reset state: stop the server, delete `.data/`, restart.
