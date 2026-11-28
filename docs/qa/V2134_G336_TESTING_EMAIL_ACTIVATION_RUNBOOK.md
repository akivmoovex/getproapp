# V2134 G336 — testing email activation runbook

Date: 2026-11-28
Host changed: no
Email sent: no

Hostinger testing runs `NODE_ENV=production` with `DEPLOYMENT_ENV=testing` and deployment code `moovex-platform-testing`. `resolveOtpActivation` stays `BLOCKED` whenever `NODE_ENV=production`. Staff, patient, and member login OTP stay off on that process. Password login remains the hosted path.

A real send is a separate path inside the Resend catalog transport. It is allowed only when every item below is true. Any miss returns a reason and does not call Resend.

## Required source variables

| Variable | Location | Format | Testing | Production |
| --- | --- | --- | --- | --- |
| `RESEND_API_KEY` | Hostinger testing env, never Git | non-empty provider secret | required for the send | must stay unset until a separate production approval |
| `GETPRO_RESEND_VERIFIED_DOMAINS` | same | exactly `pronline.org` | required | a production domain needs its own approval |
| `GETPRO_RESEND_SENDER_PROFILE` | same | exactly `hosted-qa` | required | production profile uses `security@notify.*` and is refused by this testing gate |
| `GETPRO_RESEND_QA_RECIPIENTS` | same | exactly one email, no wildcard | the approved mailbox | must stay unset |
| `GETPRO_OTP_PEPPER` | same | at least 32 characters, different from `SESSION_SECRET`, and not the published test pepper | required | a distinct production pepper is a separate approval |
| `GETPRO_OTP_EMAIL_DELIVERY` | same | exactly `owner-approved` | required | must stay unset |
| `GETPRO_OTP_ACTIVATION` | same | exactly `ACTIVE` | required for the send gate only | does not activate OTP while `NODE_ENV=production` |
| `GETPRO_OTP_SCHEMA_APPLIED` | same | exactly `048` | set only after hosted migration 048 is verified | must stay unset |
| `GETPRO_OTP_QA_LIVE_DELIVERY` | same | `owner-approved` | used by the local disposable BlessBoard probe, not by this hosted testing gate | must stay unset |

Current process values for all of these: unset.

Sender addresses already in the catalog, and still unverified:

- `qa-blessboard@pronline.org`
- `qa-activeclinic@pronline.org`

Do not invent a recipient, a sender, or an API key.

## Allowed testing identity

All of these must match:

- `NODE_ENV=production`
- `DEPLOYMENT_ENV=testing`
- `DATABASE_IDENTITY_ENV=testing`
- `PLATFORM_DEPLOYMENT_CODE=moovex-platform-testing`
- purpose `login` or `password_recovery`
- destination equal to the one allowlisted recipient
- Resend returns an acceptance id

The adapter still records `delivered: false`. Provider acceptance is not mailbox delivery.

## Denied configurations

The unit test covers the allowed mock send and these refusals:

- `DEPLOYMENT_ENV=production` or `DATABASE_IDENTITY_ENV=production` returns `production_environment` and performs no fetch
- missing `GETPRO_OTP_SCHEMA_APPLIED=048` returns `otp_schema_not_applied`
- a recipient outside the allowlist returns `qa_recipient_not_allowlisted`

The same function also refuses a missing testing identity, a deployment code other than `moovex-platform-testing`, a profile other than `hosted-qa`, a verified-domain list other than exactly `pronline.org`, a missing owner flag, activation other than `ACTIVE`, a purpose outside login and password recovery, a pepper shorter than 32 characters, a pepper equal to `SESSION_SECRET`, the published test pepper, and a missing API key.

`staffLoginOtpActive` stays false for the allowed testing-host environment. There is no password-only fallback after OTP is required, because this gate does not require OTP at login.

## Safe activation sequence

1. Confirm the Resend dashboard shows `pronline.org` verified, including the DKIM key and the return-path records copied in the DNS report.
2. Confirm the two QA senders are verified in that dashboard.
3. Owner names one recipient mailbox.
4. Take a verified hosted backup and apply migration 048 with the plan in the migration review.
5. Set the variables above on the Hostinger testing app only.
6. Restart the testing app and read `/healthz`. Confirm `deploymentCode=moovex-platform-testing` and `environment=testing`.
7. Send one OTP to the approved recipient and confirm the mailbox received it. Record the provider id, not the code.
8. If any check fails, stop. Do not retry against another mailbox.

## Redaction

Logs already mask addresses. Do not write the API key, pepper, recipient list, or OTP code into Git, docs, health output, or tickets. A presence check is `PRESENT` or `ABSENT`.

## Rollback

Unset `GETPRO_OTP_EMAIL_DELIVERY`, `GETPRO_OTP_ACTIVATION`, `GETPRO_OTP_SCHEMA_APPLIED`, `GETPRO_RESEND_QA_RECIPIENTS`, and `RESEND_API_KEY` on the testing app, then restart. The send path closes immediately. Login stays on the password path. Do not drop hosted OTP tables if they contain rows.
