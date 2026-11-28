# V2134 G337 — email activation checklist

Date: 2026-11-28
Host changed: no
Email sent: no
DNS changed: no

This is the operator sequence. It does not activate email.

G332 through G336 local source and reports are still in the worktree. `HEAD` and `origin/V13` are `a293f945374460acaa01f490d1a1b83977df1303`. `main` is `44eafec486a18aeef2777bbcc9683e43f68ebe0d`. Both hosts report `gitSha=a293f9453744`, `environment=testing`, `deploymentCode=moovex-platform-testing`, `schemaCompatible=true`, and `jobsEnabled=false`. The displayed branch remains `V11` from `GETPRO_GIT_BRANCH`.

## DNS coexistence

Read on 2026-11-28. Authority is `ns1.dns-parking.com` and `ns2.dns-parking.com` (the Hostinger DNS zone).

| Name | Published | Coexistence |
| --- | --- | --- |
| `pronline.org` TXT | `v=spf1 include:_spf.mail.hostinger.com ~all` | Leave it. Resend return-path SPF goes on its own hostname. |
| `pronline.org` MX | `5 mx1.hostinger.com`, `10 mx2.hostinger.com` | Leave it. Inbound Hostinger mail stays here. |
| `_dmarc.pronline.org` | `v=DMARC1; p=none` | Leave it. It does not verify Resend. |
| `resend._domainkey.pronline.org` | DKIM TXT present | Its own name. Compare the dashboard value before trusting it. |
| `send.pronline.org` | CNAME `send.forge.rmta.net` | Occupied. The Forge MX and SPF are on that target. A CNAME cannot also hold Resend MX and TXT. |
| `bounce`, `bounces`, `mail`, `em`, `resend`, `feedback`, `links`, `email`, `outbound`, `notify` | no CNAME, MX, or TXT | Empty today. Usable only if the Resend dashboard assigns that exact name. |

Do not replace `send.pronline.org`. If the dashboard's return-path name is `send`, stop and choose a different return-path name in Resend before any DNS edit.

## Resend account

No Resend credential is available in this session. DNS publication is not account verification. The operator opens the Resend domain page for `pronline.org` and records, outside git:

1. Domain status: verified or not verified.
2. DKIM hostname and TXT. Compare it with `resend._domainkey.pronline.org`. A mismatch means the published key is a different setup.
3. Return-path hostname, MX target, MX priority, and SPF TXT, copied exactly.
4. Confirmation that the return-path hostname is not `send.pronline.org` and is empty in public DNS.
5. Sender status for `qa-blessboard@pronline.org` and `qa-activeclinic@pronline.org`.

Then, and only then, add those copied records in the Hostinger DNS zone. Do not edit the apex SPF or apex MX.

## Current secret state

All unset in this session: `RESEND_API_KEY`, `GETPRO_RESEND_VERIFIED_DOMAINS`, `GETPRO_RESEND_SENDER_PROFILE`, `GETPRO_RESEND_QA_RECIPIENTS`, `GETPRO_OTP_PEPPER`, `GETPRO_OTP_EMAIL_DELIVERY`, `GETPRO_OTP_ACTIVATION`, `GETPRO_OTP_SCHEMA_APPLIED`, `GETPRO_OTP_QA_LIVE_DELIVERY`.

No mailbox has been approved.

## What the current code will and will not do

The catalog send gate can accept one mock delivery for `NODE_ENV=production` only when every testing-host condition in `docs/qa/V2134_G336_TESTING_EMAIL_ACTIVATION_RUNBOOK.md` is true. `DEPLOYMENT_ENV=production` or `DATABASE_IDENTITY_ENV=production` returns `production_environment` and does not call Resend. `resolveOtpActivation` stays `BLOCKED` on any production signal, including `NODE_ENV=production`.

Staff, patient, and member login OTP stay off on that process. Their accepted delivery reasons are `fake_accepted` and, for the isolated observer only, `qa_observer_accepted`. A real Resend acceptance uses reason `resend`, which these login paths do not treat as accepted. Setting the send secrets on the host therefore does not start a login OTP and must not be used as the mailbox test.

When a login path has already required OTP, a missing provider, a refused send, or a missing schema returns HTTP 503 and does not issue the session cookie. BlessBoard also refuses the session if the gate reports `sessionAllowed` while the route required OTP.

Public booking stays closed: both hosted booking URLs returned 403 in G336. SMS has no approved gateway. Community Benefits stays off on any production signal, and financial posting stays false.

## Minimum sequence

Do the steps in order. Stop at the first missing proof.

1. Verified testing backup and isolated restore. Follow `docs/qa/V2134_G337_BACKUP_AND_MIGRATION_APPROVAL.md`. Evidence must exist before any hosted SQL.
2. Read-only comparison of hosted `platform.otp_challenges` and `platform.otp_rate_buckets` with migration 048. If the shapes differ, stop.
3. Approved migration 048 only. Do not run the full migrator.
4. Resend dashboard verification and the DNS records from the section above. Apex Hostinger mail and `send.pronline.org` stay as they are.
5. Owner names one mailbox. Set `GETPRO_RESEND_QA_RECIPIENTS` to that one address. No wildcard.
6. Set the testing-app secrets from the G336 runbook only after steps 1 through 5. Store them in the Hostinger testing environment, never in Git.
7. Approved code binding, in a later gate, that starts ActiveClinic and BlessBoard login OTP only for `moovex-platform-testing` and accepts reason `resend` only for that identity. Production identity stays refused. A failed send or missing table still returns 503 with no session.
8. Controlled testing deployment of that reviewed binding. Confirm both `/healthz` values stay `environment=testing` and `deploymentCode=moovex-platform-testing`.
9. One ActiveClinic email OTP to the approved mailbox. Record the provider id, not the code. Enter the code from the mailbox once. Confirm a second use is refused.
10. One BlessBoard email OTP to the same mailbox, with the same receipt and one-time check.
11. Repeat the G336 contract, HTTP, and browser suites on the disposable database.
12. Rollback is unsetting the send flags and restarting the testing workers. Restore the testing database only if the owner approves that restore. Do not restore a production project.

QA handoff stays NO-GO until steps 1 through 10 have recorded proof.
