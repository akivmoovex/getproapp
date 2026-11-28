# V2134 G341 — provider configuration evidence

Date: 2026-11-28
Network send: no
Dashboard read: no

## Account and domain

| Check | Evidence | Result |
| --- | --- | --- |
| Authorized Resend account access | No API key file and no key in the local testing env | Not available |
| `pronline.org` accepted by Resend | No domains API response | Not verified |
| DKIM, SPF, and return-path required by Resend | Not returned by the provider | Not obtained |
| Published DKIM name | `resend._domainkey.pronline.org` has a TXT | Published only |
| Apex mail | Hostinger SPF and MX unchanged | Preserved |
| `send.pronline.org` | CNAME `send.forge.rmta.net` | Not reused |
| Alternative return path | No hostname assigned by Resend | Not verified |

## Shared configuration for both products

`diagnoseResendOtpTransport` uses one transport. The sender catalog selects `qa-blessboard@pronline.org` or `qa-activeclinic@pronline.org` only when `GETPRO_RESEND_SENDER_PROFILE=hosted-qa` and `GETPRO_RESEND_VERIFIED_DOMAINS` is exactly `pronline.org`. Neither value is set. Both product diagnoses on an empty environment returned `liveSendAuthorized: false`.

The hosted testing app is `moovex-platform-testing` on project `xpcpvbtzqdzhwkwlyhtb`, identity `moovex-platform-v7` / `testing`. Both `/healthz` endpoints still report `environment=testing` and `gitSha=a293f9453744`. That checkout does not have the uncommitted G339 switch, and the switch is not set in any local secret file.

The hosted send path in `testingHostProductionNodeBlocker` allows a message only when all of these are true together: deployment and database identity are `testing`, deployment code is `moovex-platform-testing`, sender profile is `hosted-qa`, verified domains are exactly `pronline.org`, email delivery is `owner-approved`, activation is `ACTIVE`, schema attestation is `048`, purpose is `login` or `password_recovery`, the recipient is the single allowlisted address, the pepper is at least 32 characters and is not the session secret, and `RESEND_API_KEY` is set. `DEPLOYMENT_ENV=production` or `DATABASE_IDENTITY_ENV=production` returns `production_environment` and does not call Resend.

`qaEmailOtpActive` is a separate login switch. It is false unless that same testing contract is present, including `GETPRO_OTP_QA_EMAIL=ACTIVE`. A production deployment profile cannot turn it on. Provider acceptance remains reason `resend` with `delivered: false`. None of those flags are configured.

## Secrets and schema

| Item | State |
| --- | --- |
| API key | Absent. Permissions were not queried. |
| OTP pepper | Absent. It cannot be compared with the session secret. |
| QA recipient allowlist | Absent. No address was approved. |
| Sender profile `hosted-qa` | Unset. Catalog proposals are not provider-verified senders. |
| Platform OTP tables | Absent on the testing database. Ledger maximum is platform `047`. |

No secret was written into a source file.
