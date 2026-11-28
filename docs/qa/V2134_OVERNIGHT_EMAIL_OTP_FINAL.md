# V2134 overnight email OTP final

```
FINAL=OVERNIGHT_MISSION_BLOCKED
LAST_PASSING_SHA=4badf6db677bbd3024a82f55b7dd2dfe059dedb8
HOSTED_SHA=4badf6db677b
TESTING_IDENTITY=moovex-platform-testing / moovex-platform-v7 / testing
AC_HEALTH=ok=true environment=testing schemaCompatible=true
BB_HEALTH=ok=true environment=testing schemaCompatible=true
PUBLIC_BOOKING_DENIED=YES
REAL_EMAIL_DELIVERED=NO
REAL_EMAIL_VERIFIED=NO
RELEASE_GO_NO_GO=NO-GO
```

The mission is blocked. Code on the testing hosts is healthy, and public booking remains closed. Real email OTP was not delivered or verified for ActiveClinic or BlessBoard. A pushed SHA is not completion.

Re-read at the end of this controller, 28 November 2026: both `/healthz` endpoints returned the SHA above, and `GET /clinics/julflona-clinic/book` returned 403 with "Online booking is not currently offered". No Hostinger application was created. No hosted OTP row was written. `origin/V13` was not moved.

## Gate record

| Gate | Safe work completed | Stopped before |
| --- | --- | --- |
| G339 | Shared Resend binding for both products. Session stays closed until a mocked code verifies. Provider acceptance is `reason=resend` and `delivered=false`. Local binding tests passed. | Live mailbox delivery. |
| G340 | Read-only identity check. Migration `048_otp_challenges.sql` reviewed. Backup and restore were not verified. | Any hosted schema write. |
| G341 | DNS left on Hostinger apex mail and Forge `send.pronline.org`. Activation flags absent. A located key is send-only and was refused for `GET /domains` with `restricted_api_key`. | Provider activation and any real send. |
| G342 | Five commits pushed to `origin/V13`. Both hosts healthy on `4badf6db677b`. Password login still renders. OTP flags remain unset. | Treating the deploy as an active email service. |
| G343 | Local regression passed twice. Hosted journeys left unexecuted. | Every live OTP challenge. |

## Local regression from G343

Each suite passed twice on the disposable database and the loopback provider:

| Suite | Result |
| --- | --- |
| Contract | 705 passed, 0 failed |
| OTP security | 15 passed, 0 failed |
| HTTP | 41 passed, 0 failed |
| Browser `ac` | 36 |
| Browser `bb` | 23 |
| Browser `ac-otp` | 9 |
| Browser `ac-staff-otp` | 8 |
| Browser `ac-patient-otp` | 7 |
| Browser `ac-staff-closed` | 1 |
| Browser `ac-patient-closed` | 1 |
| Browser `bb-d161` | 10 |
| Browser `ac-resend-staff` | 8 |
| Browser `ac-resend-patient` | 7 |
| Browser `ac-resend-recovery` | 9 |
| Browser `bb-resend` | 10 |
| Browser `bb-resend-recovery` | 5 |

No ordinary product test failed, so no OTP rule was weakened and no security gate was bypassed. Two local test files remain uncommitted. They classify a send-only domains response as `restricted_api_key` and still refuse to activate OTP from a key alone. They were not deployed.

## Hosted schema, read only

Identity `moovex-platform-v7` / `testing`. The read-only transaction was rolled back.

| Object | State |
| --- | --- |
| `platform.otp_challenges` | Absent |
| `platform.otp_rate_buckets` | Absent |
| `048_otp_challenges.sql` ledger row | Absent |
| `048_website_structured_drafts.sql` | Present, and it is not the OTP migration |
| `074_phone_otp_verifications.sql` | Present, and it is not the email OTP table |

## Journeys left unexecuted

| Journey | Email received | Code verified | Session created |
| --- | --- | --- | --- |
| ActiveClinic staff | Not executed | Not executed | Not executed |
| ActiveClinic patient | Not executed | Not executed | Not executed |
| ActiveClinic recovery | Not executed | Not executed | Not executed |
| BlessBoard member | Not executed | Not executed | Not executed |
| BlessBoard recovery | Not executed | Not executed | Not executed |

Hosted replay, cross-tenant, and rate-limit journeys were not executed. Local mocked tests cover those controls and are not mailbox evidence.

## Exact blockers

1. Resend has not confirmed `pronline.org`. The only located API key cannot list domains. `~/Development/getproapp-v13/.env.qa.local` is absent. The key in the other checkout is not a Hostinger setting.
2. Senders `qa-activeclinic@pronline.org` and `qa-blessboard@pronline.org` are unverified catalog proposals.
3. No QA recipient is approved. `GETPRO_RESEND_QA_RECIPIENTS` is unset.
4. `GETPRO_OTP_PEPPER` is unset.
5. OTP tables are absent. Backup and restore are unverified, so migration `048_otp_challenges.sql` stays unapplied.
6. `GETPRO_OTP_QA_EMAIL`, `GETPRO_OTP_ACTIVATION`, `GETPRO_OTP_EMAIL_DELIVERY`, `GETPRO_RESEND_SENDER_PROFILE`, `GETPRO_RESEND_VERIFIED_DOMAINS`, `GETPRO_OTP_SCHEMA_APPLIED`, and `GETPRO_OTP_PROVIDER` are unset on the testing app.
7. Hosted sign-in writes were not authorized.

## Operator sequence

Keep `moovex-platform-testing`. Leave production environment and the current SHA in place until every step below is true.

1. With a Resend key that can read domains, confirm `pronline.org` is verified. Keep apex SPF `v=spf1 include:_spf.mail.hostinger.com ~all` and Hostinger MX. Do not reuse `send.pronline.org`.
2. Record the DKIM status, the SPF name Resend requires, and the return-path hostname Resend assigns. Publish them on a hostname other than the apex MX and other than `send.pronline.org`.
3. Approve one recipient address.
4. Create `GETPRO_OTP_PEPPER` for the testing app only: at least 32 characters and different from `SESSION_SECRET`.
5. Back up the testing database and restore that backup to a separate target.
6. Apply only `db/migrations/platform/048_otp_challenges.sql`. Confirm both OTP tables exist. Do not run the full migrator.
7. Store `RESEND_API_KEY` on `moovex-platform-testing` only.
8. Set `GETPRO_RESEND_QA_RECIPIENTS` to that one address, `GETPRO_RESEND_SENDER_PROFILE=hosted-qa`, `GETPRO_RESEND_VERIFIED_DOMAINS=pronline.org`, `GETPRO_OTP_EMAIL_DELIVERY=owner-approved`, `GETPRO_OTP_SCHEMA_APPLIED=048`, `GETPRO_OTP_PROVIDER=resend`, `GETPRO_OTP_ACTIVATION=ACTIVE`, and `GETPRO_OTP_QA_EMAIL=ACTIVE`. Saving these restarts the workers. Do it once, after steps 1–7.
9. Require both `/healthz` endpoints to stay `ok=true`, `environment=testing`, `deploymentCode=moovex-platform-testing`, and `schemaCompatible=true`.
10. Authorize hosted sign-in writes. Then run staff, patient, recovery, member, and member recovery separately. Record provider acceptance, mailbox receipt, and session creation as three results for each journey. Replay and cross-tenant checks come after a successful verification, using the same approved mailbox.

## Evidence

- `docs/qa/V2134_G339_REAL_RESEND_LOGIN_BINDING.md`
- `docs/qa/V2134_G339_FINAL_HANDOFF.md`
- `docs/qa/V2134_G340_BACKUP_EVIDENCE.md`
- `docs/qa/V2134_G340_MIGRATION_048_APPROVAL.md`
- `docs/qa/V2134_G340_FINAL_HANDOFF.md`
- `docs/qa/V2134_G341_RESEND_ACTIVATION.md`
- `docs/qa/V2134_G341_PROVIDER_CONFIG_EVIDENCE.md`
- `docs/qa/V2134_G341_FINAL_HANDOFF.md`
- `docs/qa/V2134_G342_DEPLOYMENT_REPORT.md`
- `docs/qa/V2134_G342_HOSTED_SMOKE_RESULTS.md`
- `docs/qa/V2134_G343_REAL_EMAIL_ACCEPTANCE.md`
- `docs/qa/V2134_G343_AC_OTP_RESULTS.md`
- `docs/qa/V2134_G343_BB_OTP_RESULTS.md`
- `docs/qa/V2134_G343_SECURITY_REGRESSION.md`
- `docs/qa/V2134_G343_FINAL_HANDOFF.md`

G343 and this overnight report are local files. They were not pushed, so the healthy testing SHA stays `4badf6db677b`.
