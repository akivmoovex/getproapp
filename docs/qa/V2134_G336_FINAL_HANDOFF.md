# V2134 G336 — final handoff

FINAL=V2134_G336_EMAIL_ACTIVATION_READINESS

BASE_SHA=a293f945374460acaa01f490d1a1b83977df1303
HOSTED_SHA=a293f945374460acaa01f490d1a1b83977df1303
AC_HEALTH=ok testing moovex-platform-testing schemaCompatible=true gitSha=a293f9453744
BB_HEALTH=ok testing moovex-platform-testing schemaCompatible=true gitSha=a293f9453744

RESEND_DOMAIN=pronline.org
RESEND_DKIM=PUBLISHED_DASHBOARD_NOT_CHECKED
RESEND_SPF_RETURN_PATH=NOT_RESEND
RESEND_DOMAIN_VERIFIED=NO
RESEND_SENDER_VERIFIED=NO
RESEND_API_KEY_PRESENT=NO
APPROVED_RECIPIENT_PRESENT=NO
OTP_PEPPER_PRESENT=NO

TESTING_ACTIVATION_GUARD=PASS_LOCAL_NOT_ENABLED
PRODUCTION_DENIAL=PASS
MIGRATION_048_PREPARED=YES
MIGRATION_048_LOCAL_PASS=YES
HOSTED_SCHEMA_READY=NO

AC_OTP_TESTS=26/26 twice
BB_OTP_TESTS=10/10 twice
PROVIDER_TESTS=5/5 twice
SAFE_TESTS=698/698 twice
HTTP_TESTS=41/41 twice
AC_BROWSER=36/36 twice
BB_BROWSER=23/23 twice

HOSTED_EMAIL_SENT=NO
HOSTED_DB_WRITES=NO
HOSTED_MIGRATION_APPLIED=NO
COMMIT=NO
PUSH=NO
MAIN_UNCHANGED=YES

BLOCKERS=Resend dashboard verification is unknown; the published DKIM key is not proof of account verification; send.pronline.org is Forge/RMTA rather than a confirmed Resend return path; RESEND_API_KEY, the approved recipient, and GETPRO_OTP_PEPPER are unset; hosted migration 048 is not applied.
NEXT_OWNER_ACTION=In the Resend dashboard, confirm pronline.org, copy the DKIM and return-path records without changing the Hostinger apex SPF, and approve one mailbox. Then authorize a backed-up hosted apply of migration 048 before any testing secret is set.
RELEASE_GO_NO_GO=NO-GO

## What is ready

The idempotent platform migration `db/migrations/platform/048_otp_challenges.sql` matches the disposable OTP tables. The disposable HTTP suite applied it twice without removing rows and without writing a ledger row.

The testing send gate accepts a mock delivery only for `moovex-platform-testing` when `NODE_ENV=production`, both deployment and database identity are `testing`, the sender profile is `hosted-qa`, the verified domain is exactly `pronline.org`, owner delivery is approved, activation is `ACTIVE`, schema attestation is `048`, the pepper is valid, the API key is present, and the destination is the one allowlisted recipient. A production deployment or production database identity is refused and does not call the provider. Login OTP stays off for that same environment, so password login is unchanged.

None of those variables are set on the host. No secret was written to Git.

## What remains blocked

Real email stays blocked until the owner completes the Resend dashboard checks, names one recipient, and approves the hosted schema change. `schemaCompatible=true` on `/healthz` is the V7 checklist. It does not mean `platform.otp_challenges` exists on the hosted database.

## Preserved local files

`bb-lifecycle.log` and `docs/qa/V2131_GAP_G08_FINAL_REPORT.md` remain untracked. `main` is still `44eafec486a18aeef2777bbcc9683e43f68ebe0d`.
