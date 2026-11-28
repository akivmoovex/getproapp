# V2134 G343 final handoff

```
FINAL=V2134_G343_REAL_EMAIL_OTP_ACCEPTANCE
HOSTED_SHA=4badf6db677b
TESTING_IDENTITY=moovex-platform-testing / moovex-platform-v7 / testing
RESEND_DOMAIN_VERIFIED=NO
SCHEMA_READY=NO
AC_STAFF_EMAIL_RECEIVED=NOT_EXECUTED
AC_STAFF_OTP_VERIFIED=NOT_EXECUTED
AC_STAFF_SESSION_CREATED=NOT_EXECUTED
AC_PATIENT_EMAIL_RECEIVED=NOT_EXECUTED
AC_PATIENT_OTP_VERIFIED=NOT_EXECUTED
AC_RECOVERY_EMAIL_RECEIVED=NOT_EXECUTED
BB_MEMBER_EMAIL_RECEIVED=NOT_EXECUTED
BB_MEMBER_OTP_VERIFIED=NOT_EXECUTED
BB_MEMBER_SESSION_CREATED=NOT_EXECUTED
BB_RECOVERY_EMAIL_RECEIVED=NOT_EXECUTED
OTP_REPLAY_DENIED=NOT_EXECUTED
OTP_CROSS_TENANT_DENIED=NOT_EXECUTED
OTP_RATE_LIMITS=NOT_EXECUTED
LOCAL_REGRESSION=PASS
HOSTED_QA_RESULT=BLOCKED
BLOCKERS=domain unverified; sender unverified; hosted API key absent; recipient unapproved; pepper absent; OTP tables absent; QA switch unset; backup unverified; hosted sign-in writes not authorized
RELEASE_GO_NO_GO=NO-GO
```

No live OTP challenge was started. The last healthy testing build remains `4badf6db677bbd3024a82f55b7dd2dfe059dedb8`. Nothing was pushed.

Local regression passed twice: contract 705/705, OTP security 15/15, HTTP 41/41, and every listed browser suite. Those runs are mocked. They are not mailbox receipt and they are not hosted login.

## Exact missing prerequisites

1. Read `pronline.org` in Resend with a key that is allowed to list domains. The located local key is send-only and is not in `~/Development/getproapp-v13/.env.qa.local`. Keep the Hostinger apex SPF and MX. Do not reuse `send.pronline.org`.
2. After Resend shows the domain verified, treat `qa-activeclinic@pronline.org` and `qa-blessboard@pronline.org` as verified senders. They are not verified now.
3. Approve one QA recipient address. `GETPRO_RESEND_QA_RECIPIENTS` must be that single address.
4. Create `GETPRO_OTP_PEPPER` for `moovex-platform-testing` only: at least 32 characters and different from `SESSION_SECRET`.
5. Back up the testing database and restore that backup to a separate target.
6. Apply only `db/migrations/platform/048_otp_challenges.sql`. Do not apply the full migrator. `048_website_structured_drafts.sql` is already in the ledger and is not the OTP migration.
7. Store `RESEND_API_KEY` on `moovex-platform-testing` only. A local env file does not do this.
8. Set `GETPRO_RESEND_SENDER_PROFILE=hosted-qa`, `GETPRO_RESEND_VERIFIED_DOMAINS=pronline.org`, `GETPRO_OTP_EMAIL_DELIVERY=owner-approved`, `GETPRO_OTP_SCHEMA_APPLIED=048`, `GETPRO_OTP_PROVIDER=resend`, `GETPRO_OTP_ACTIVATION=ACTIVE`, and `GETPRO_OTP_QA_EMAIL=ACTIVE`.
9. Authorize hosted authentication writes after the backup. Then rerun each staff, patient, recovery, member, and member-recovery journey separately, and record provider acceptance, mailbox receipt, and session creation as three different results.

Evidence: `V2134_G343_REAL_EMAIL_ACCEPTANCE.md`, `V2134_G343_AC_OTP_RESULTS.md`, `V2134_G343_BB_OTP_RESULTS.md`, and `V2134_G343_SECURITY_REGRESSION.md`.
