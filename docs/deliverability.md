# Deliverability

## Why a personal Gmail is only for testing

Gmail SMTP sends as the Gmail address, so there is no domain authentication of your own. Google caps consumer accounts (about 500 recipients a day, less in practice for new or flagged accounts), may suspend accounts for cold outreach, and App Passwords can be revoked at any time. Mail from a free mailbox pitching a company looks like spam. Use it to prove the pipeline, with `MAIL_ALLOWED_RECIPIENT_DOMAINS` set.

## Real sending domain

Use a dedicated sending domain or subdomain (for example `mail.volopay.com`) through a transactional or workspace provider, so outreach reputation cannot damage the main domain.

- **SPF**: one TXT record on the sending domain listing the provider, e.g. `v=spf1 include:_spf.google.com ~all`. Only one SPF record per domain; stay under 10 DNS lookups.
- **DKIM**: enable signing at the provider and publish the CNAME/TXT key it gives you (selector record). Prefer 2048-bit keys.
- **DMARC**: TXT at `_dmarc.<domain>`. Start `v=DMARC1; p=none; rua=mailto:dmarc@<domain>`, read reports for 2 to 4 weeks, then move to `quarantine`, then `reject`. SPF or DKIM must align with the visible From domain.
- Add reverse DNS/PTR (provider-managed), and keep `MAIL_FROM` on the authenticated domain. Set `REQUIRE_VERIFIED_SENDER=true`.
- Verify with a message to a mail-tester or Gmail "Show original" (SPF, DKIM, DMARC should all say PASS).

## Unsubscribe and identification

Set `MAIL_FOOTER` to identify the sender and give a clear opt-out (name, postal address, "reply STOP to opt out"). Honour opt-outs by not creating further drafts for that contact. For bulk or marketing-style sending, Gmail and Yahoo require one-click `List-Unsubscribe` headers; this app sends 1:1 outreach and does not yet add them. Keep spam complaints below 0.1 percent (never above 0.3).

## Volume limits

Warm up: a handful a day for new domains, doubling weekly. Keep `MAIL_MAX_PER_HOUR` low (default 20). The limit is per user and per server instance in memory, so it resets on redeploy and is not shared across serverless instances; treat it as a safety brake and rely on provider quotas for hard caps. Only send to real, verified addresses (unknown stays `needs_verification`), since bounces damage reputation. Use `MAIL_ALLOWED_RECIPIENT_DOMAINS` in every non-production environment.

## gmail.send OAuth caveat

An alternative to SMTP is the Gmail API with the `gmail.send` scope. That scope is classified as sensitive: an unverified Google Cloud app is limited to 100 test users and shows a warning screen, and public use requires Google's OAuth app verification (privacy policy, domain verification, demo video, sometimes weeks). Tokens for apps left in "Testing" status expire after 7 days. For a small internal tool, a Workspace account with an app password or SMTP relay is simpler; a Workspace admin can also mark an internal app as trusted without public verification.
