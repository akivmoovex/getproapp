# G347 real email activation runbook

This runbook does not activate email. Stop at the first missing proof.

1. Confirm a testing backup and a restore of that backup to a separate target.
2. Compare hosted `platform.otp_challenges` and `platform.otp_rate_buckets` with `db/migrations/platform/048_otp_challenges.sql`. Apply only that file, and only after a separate approval. Do not run the full migrator.
3. In Resend, record domain status, the DKIM hostname and value, and the return-path hostname, MX, priority, and SPF. Do not treat public DNS as that record.
4. If the return-path name is `send`, pick a different empty name in Resend. Leave `send.pronline.org` and the apex Hostinger SPF and MX unchanged.
5. Approve one recipient. Set `GETPRO_RESEND_QA_RECIPIENTS` to that single address.
6. On `moovex-platform-testing` only, set `RESEND_API_KEY`, `GETPRO_OTP_PEPPER` (at least 32 characters and different from `SESSION_SECRET`), `GETPRO_RESEND_SENDER_PROFILE=hosted-qa`, `GETPRO_RESEND_VERIFIED_DOMAINS=pronline.org`, `GETPRO_OTP_EMAIL_DELIVERY=owner-approved`, `GETPRO_OTP_SCHEMA_APPLIED=048`, `GETPRO_OTP_PROVIDER=resend`, `GETPRO_OTP_ACTIVATION=ACTIVE`, and `GETPRO_OTP_QA_EMAIL=ACTIVE`.
7. Deploy the reviewed V13 build. Confirm both `/healthz` responses stay `environment=testing` and `deploymentCode=moovex-platform-testing`.
8. Send one ActiveClinic code and one BlessBoard code to the approved mailbox. Record the provider id. Enter each code once and confirm the second use is refused. Do not record the code in git.

Rollback is unsetting those flags and restarting the testing workers. Do not restore a database unless that restore is separately approved.

Until steps 1 through 8 have mailbox evidence, the service is not active.
