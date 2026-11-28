# V2134 G341 — Resend QA activation

Date: 2026-11-28
DNS changed: no
Secrets changed: no
Email sent: no
Provider activation: no

The delivery gate is closed. This record does not mark QA delivery active.

## What was checked

Public DNS for `pronline.org`, authority `ns1.dns-parking.com` and `ns2.dns-parking.com`:

| Name | Published now | Action |
| --- | --- | --- |
| `pronline.org` TXT | `v=spf1 include:_spf.mail.hostinger.com ~all` | Leave it. This is Hostinger inbound mail. |
| `pronline.org` MX | `5 mx1.hostinger.com`, `10 mx2.hostinger.com` | Leave it. |
| `_dmarc.pronline.org` | `v=DMARC1; p=none` | Leave it. It does not verify Resend. |
| `resend._domainkey.pronline.org` | A DKIM TXT is published | Not compared with a Resend dashboard value. Publication is not provider verification. |
| `send.pronline.org` | CNAME `send.forge.rmta.net`, with Forge SPF and MX on that target | Occupied. Do not add Resend records here. |
| `bounce`, `bounces`, `mail`, `em`, `resend`, `feedback`, `links`, `email`, `outbound`, `notify` | No CNAME, MX, or TXT | Empty. None of these is a Resend-assigned return path until the dashboard names one. |

No Resend account call was possible. `.env.qa.local` is absent in this worktree and in the other local checkout. The local testing env file has no `RESEND_API_KEY`, `GETPRO_OTP_PEPPER`, `GETPRO_RESEND_QA_RECIPIENTS`, `GETPRO_RESEND_SENDER_PROFILE`, `GETPRO_RESEND_VERIFIED_DOMAINS`, `GETPRO_OTP_EMAIL_DELIVERY`, `GETPRO_OTP_ACTIVATION`, or `GETPRO_OTP_SCHEMA_APPLIED`. The key was not printed because it is not there. Domain status, the required DKIM value, the required SPF value, and the required return-path hostname were not copied from Resend. They are not invented here.

The catalog names `qa-blessboard@pronline.org` and `qa-activeclinic@pronline.org` are proposals in `src/platform/email/resendSenderCatalog.js`. The provider has not verified them in this session. No mailbox has been approved.

Hosted schema is not ready. G340's read-only transaction on testing project `xpcpvbtzqdzhwkwlyhtb` found no `platform.otp_challenges`, no `platform.otp_rate_buckets`, and no platform `048` ledger row. That transaction was rolled back. Migration 048 was not applied.

## Gate result

An empty configuration leaves OTP activation `BLOCKED`. Live send is unauthorized for both `activeclinic` and `blessboard`, with blockers `domain_not_verified` and `missing_api_key`.

A production identity with the QA flags set still leaves `qaEmailOtpActive` false and `resolveOtpActivation` `BLOCKED`. Live send stays unauthorized for both products. Production email OTP was not enabled.

No Hostinger secret was changed, so no worker restart and no checkout change came from this gate.

## Still required before any send

1. The Resend domain page for `pronline.org`: verified or not, the exact DKIM hostname and TXT, and the exact return-path hostname, MX, and SPF.
2. That return-path name must not be `send.pronline.org`. It must be empty in DNS before any record is added. Apex SPF and apex MX stay on Hostinger.
3. One owner-approved recipient. No wildcard.
4. `RESEND_API_KEY` and `GETPRO_OTP_PEPPER` stored outside Git. The pepper must be at least 32 characters and different from `SESSION_SECRET`.
5. Hosted migration 048 only after the G340 backup and scratch-restore gate. Then the testing-app flags from the G336 runbook.
6. A controlled testing release if setting those secrets restarts workers or replaces the checkout. That release is not this gate.
