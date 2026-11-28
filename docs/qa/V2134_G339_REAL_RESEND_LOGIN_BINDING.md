# V2134 G339 — Real Resend login binding

Local isolated work only. No hosted database write, no live Resend call, no commit, and no push.

The shared switch is `GETPRO_OTP_QA_EMAIL=ACTIVE` together with the testing contract in `src/platform/otp/qaEmailOtp.js`: testing deployment and database identity, platform code `moovex-platform-testing`, owner-approved hosted-qa delivery on `pronline.org` only, schema marker `048`, a pepper of at least 32 characters that is not the session secret and not the published test pepper, and provider `resend`. A production deployment profile or production database identity keeps the switch off. The API key is not part of the switch. A missing key still requires the code and does not create a session.

While the switch is off, staff, patient, and member sign-in stay password-only. While it is on, a correct password does not create a session. The session is created only after the matching code is consumed. Provider acceptance is the reason `resend` with `delivered: false`. The pages say a code was sent or could not be sent. They do not say the mailbox received it.

## Bindings

| Flow | Binding | Session |
| --- | --- | --- |
| ActiveClinic staff login | Password, then `activeclinic.staff_login` email challenge bound to account, organization, and clinic | Withheld until the code |
| ActiveClinic patient login | Password, then `activeclinic.patient_login` email challenge bound to the patient identity and clinic | Withheld until the code |
| ActiveClinic staff recovery | Eligible account, then `activeclinic.forgot_password`. The reset link is issued only after the code | No session from the code |
| ActiveClinic patient recovery | Eligible patient, then `activeclinic.patient_forgot_password`. Unknown accounts get a neutral response and no token | No session from the code |
| BlessBoard member login | Password, then `blessboard.member_login` email challenge bound to the member and church | Withheld until the code |
| BlessBoard member recovery | Verified `email_verified_at` only, workflow `blessboard.forgot_password`. Unverified email does not fall through to phone while the switch is on | Password update revokes sessions and does not sign the member in |

Staff activation stays the existing password-set link. This gate does not add an activation email. The following staff login uses the code when the switch is on.

Challenges keep the shared policy: 6 digits, 300 second lifetime, 5 attempts, 60 second resend cooldown, and hourly account, identifier, context, and provider caps. Consumption is a conditional update. A second use of the same code is rejected. A challenge presented for another account, clinic, organization, product, or church is rejected. A provider or transport failure returns no session.

Loopback delivery is allowed only while the switch is on and `GETPRO_RESEND_API_BASE` is `http://127.0.0.1` or `http://localhost`. Every other base stays `https://api.resend.com/emails`. The browser suites point that base at `http://127.0.0.1:4401/emails`. The mock stores the code under the attempt id and does not log it.

## Executed checks

Mocked provider and binding unit file `tests/v13/unit/g339-resend-login-binding.test.js`: 4 passed, 0 failed, twice. It covers an inactive password-only path, production denial, staff acceptance without a delivery claim, replay, patient wrong code, cross-tenant rejection, expiry, a member provider failure with no session, a missing API key with the switch still on and no session, and one-winner concurrent recovery for ActiveClinic and BlessBoard.

Existing provider mock file `tests/v13/unit/g334-resend-provider-mock.test.js`: included in the same 13-test unit run (g339 4, g334 5, d16 security 4), 13 passed, 0 failed, twice.

OTP security command `npm run test:v13:otp-security`: 15 passed, 0 failed, twice.

Browser suites on the isolated database, loopback mock only:

| Suite | Pass 1 | Pass 2 |
| --- | --- | --- |
| ActiveClinic staff | 8/8 | 8/8 |
| ActiveClinic patient, including patient recovery | 7/7 | 7/7 |
| ActiveClinic staff recovery | 9/9 | 9/9 |
| BlessBoard member | 10/10 | 10/10 |
| BlessBoard recovery | 5/5 | 5/5 |

Each browser flow checks a withheld session. Staff, patient, staff recovery, and member login also check a wrong code, expiry, replay, concurrent completion, and a cross-tenant or cross-account rejection. BlessBoard recovery checks a wrong code, expiry, one-time use, and a church mismatch. A missing provider is the unit case: the switch stays on and the session stays closed. The code-peek routes stay 404 while the switch is on, so the browser cannot read a code from the application.

Hosted testing was not changed. Migration 048 was not applied on a hosted database. No message was sent to Resend.
