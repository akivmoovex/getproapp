# V2134 G343 real email acceptance

FINAL=V2134_G343_REAL_EMAIL_OTP_ACCEPTANCE

Live email OTP was not started. One or more required gates are missing, so no hosted challenge was created and no mailbox was checked.

The healthy testing build stays `4badf6db677bbd3024a82f55b7dd2dfe059dedb8` on `origin/V13`. This gate did not push, did not change Hostinger, and did not apply schema.

## Deployment

Both `https://activeclinic.pronline.org/healthz` and `https://blessboard.pronline.org/healthz` returned:

| Field | Value |
| --- | --- |
| ok | true |
| environment | testing |
| deploymentCode | moovex-platform-testing |
| gitSha | `4badf6db677b` |
| schemaCompatible | true |
| jobsEnabled | false |

`schemaCompatible` is the existing V7 website checklist. It does not mean the OTP tables exist.

A read-only session on the testing database, identity `moovex-platform-v7` / `testing`, was rolled back. `platform.otp_challenges` and `platform.otp_rate_buckets` are absent. `platform.schema_migrations` has no `048_otp_challenges.sql` row. The ledger does contain `048_website_structured_drafts.sql` and `074_phone_otp_verifications.sql`. Those are different objects.

## Prerequisite gate

| Prerequisite | Result |
| --- | --- |
| Testing deployment `moovex-platform-testing` | Present |
| Resend domain verified | Missing. No domains read succeeded. `GETPRO_RESEND_VERIFIED_DOMAINS` is unset. |
| Sender verified | Missing. `qa-activeclinic@pronline.org` and `qa-blessboard@pronline.org` are catalog proposals. |
| API key on the hosted app | Missing. The V13 file `~/Development/getproapp-v13/.env.qa.local` is absent. A local key in another checkout does not configure Hostinger. |
| Approved QA recipient | Missing. `GETPRO_RESEND_QA_RECIPIENTS` is unset. |
| OTP pepper | Missing. `GETPRO_OTP_PEPPER` is unset. |
| Hosted OTP schema | Missing. Tables and migration `048_otp_challenges.sql` are absent. |
| QA OTP activation | Missing. `GETPRO_OTP_QA_EMAIL` and `GETPRO_OTP_ACTIVATION` are unset. |
| Production denial | Local tests keep a production identity blocked. No hosted send was attempted. |
| Hosted authentication writes, backup, and separate authorization | Missing. Backup and restore remain unverified. No hosted sign-in was submitted. |

Public mail was left as published: apex SPF includes `_spf.mail.hostinger.com`, MX is Hostinger, and `send.pronline.org` points at `send.forge.rmta.net`.

## Journeys

No hosted journey ran. API acceptance, mailbox receipt, and login were not observed because no message was sent.

| Journey | Email received | Code verified | Session created |
| --- | --- | --- | --- |
| ActiveClinic staff | Not executed | Not executed | Not executed |
| ActiveClinic patient | Not executed | Not executed | Not executed |
| ActiveClinic recovery | Not executed | Not executed | Not executed |
| BlessBoard member | Not executed | Not executed | Not executed |
| BlessBoard recovery | Not executed | Not executed | Not executed |

Local mocked regression is recorded in `V2134_G343_SECURITY_REGRESSION.md`. Those runs do not count as mailbox receipt or hosted login.
