# G347 OTP schema and security

`db/migrations/platform/048_otp_challenges.sql` creates `platform.otp_challenges` and `platform.otp_rate_buckets`. Challenges store hashes only. Product is constrained to `blessboard` or `activeclinic`. Channel is `email` or `sms`. Status is `pending`, `verified`, `expired`, `cancelled`, or `exhausted`. Attempts are capped at 5. A verified row must have `verified_at`, and any other status must not. `attempt_id` is unique. The pending index includes product, organization, account, purpose, channel, status, and expiry.

The file was applied to `getpro_v13_e2e_g78d2301` on `127.0.0.1:55432` after the connection identity was checked. Both tables and the attempt unique index were present after the statement. The hosted database was not changed. Startup does not run this file.

Security properties that stay in the shared service:

- Password or eligible-account check before a login or recovery challenge
- No session cookie before the code is consumed
- Account, organization, product, purpose, and clinic or member binding
- Atomic consumption and replay rejection
- Expiry, attempt cap, and resend cooldown
- Cross-tenant rejection
- CSRF on the browser posts
- Provider failure returns no session
- Unknown recovery accounts stay on the neutral response
- Production identity cannot turn the QA switch on

Chart-first activation uses the same service with workflow `activeclinic.patient_portal_activation` and the patient id as the account binding. It does not create a session.
