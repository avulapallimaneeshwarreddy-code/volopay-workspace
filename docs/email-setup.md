# Email setup (SMTP, Gmail app password on a TEST mailbox)

Default is `MAIL_PROVIDER` unset: the test sink only writes `.data/outbox.json` and sends nothing. Real sending turns on only with `MAIL_PROVIDER=smtp`. Use a dedicated throwaway Gmail account, never a personal or company mailbox.

## 1. Create the app password (owner does this; never paste it in chat, code or git)

1. Sign in to the test Gmail account and open https://myaccount.google.com/security.
2. Turn on **2-Step Verification** (required for app passwords).
3. Open https://myaccount.google.com/apppasswords, name it "volopay-outreach", and click Create.
4. Copy the 16-character password once. Spaces are optional.

## 2. Environment variables (Vercel: Project, Settings, Environment Variables; mark secrets Sensitive)

| Variable                         | Value                                                                                                                                         |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `MAIL_PROVIDER`                  | `smtp`                                                                                                                                        |
| `SMTP_HOST`                      | `smtp.gmail.com`                                                                                                                              |
| `SMTP_PORT`                      | `587` (STARTTLS, required) or `465` (implicit SSL)                                                                                            |
| `SMTP_USER`                      | the test Gmail address                                                                                                                        |
| `SMTP_PASS`                      | the app password                                                                                                                              |
| `MAIL_FROM`                      | same address as `SMTP_USER` (Gmail rewrites other senders), e.g. `Name <you@gmail.com>`                                                       |
| `MAIL_REPLY_TO`                  | optional                                                                                                                                      |
| `MAIL_FOOTER`                    | optional line appended as a signature, e.g. `Volopay, address. Reply STOP to opt out.`                                                        |
| `MAIL_ALLOWED_RECIPIENT_DOMAINS` | strongly recommended while testing, e.g. `gmail.com,volopay.com`. Any other recipient is rejected before sending. Empty means no restriction. |
| `MAIL_MAX_PER_HOUR`              | per-user hourly cap, default `20`. Enforced server side (in memory per server instance, so a brake, not a global quota).                      |
| `REQUIRE_VERIFIED_SENDER`        | `true` makes the provider not ready unless `MAIL_FROM` is set and equals `SMTP_USER`.                                                         |

Ports other than 465 must upgrade with STARTTLS (plain SMTP is refused except to localhost). Timeouts: 10 s connect/greeting, 30 s socket, 30 s overall per send. Redeploy after changing env vars.

## 3. Verify

1. `GET /api/mail/status` (signed in) should return `{"provider":"smtp","from":"***@gmail.com","allowlistActive":true,"ready":true}`. It never returns secrets. `ready:false` means a variable is missing.
2. `POST /api/mail/test` with body `{"to":"<an allowlisted address you control>"}` sends a one-line message. It only works with `MAIL_PROVIDER=smtp` and an allowed recipient, and counts toward the hourly limit.
3. Check that inbox, then send one real outreach draft to yourself.

## Outcomes

- Auth failure, refused connection, 4xx/5xx reply: `failed`. Safe to retry with a new idempotency key.
- Timeout or connection drop after data was sent: `send_uncertain`. Never retried automatically; check the Sent folder before resending.
- Same idempotency key twice (double click): one message.
- The recorded provider message id is the SMTP queue id when the server reports one, else the Message-ID header.

If anything leaks, revoke the app password at the apppasswords page and create a new one.
