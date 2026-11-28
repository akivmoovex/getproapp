# V2134 G336 — full regression

Date: 2026-11-28
Database: disposable `getpro_v13_e2e_g78d2301` on `127.0.0.1:55432`
Hosted email sent: no
Hosted database writes: no
Hosted migration applied: no

## Suites

| Suite | Run 1 | Run 2 |
| --- | --- | --- |
| Contract and unit, after the migration count was updated to 224 | 698/698 | 698/698 |
| OTP security | 15/15 | 15/15 |
| HTTP, including idempotent migration 048 | 41/41 | 41/41 |
| ActiveClinic browser | 36/36 | 36/36 |
| BlessBoard browser | 23/23 | 23/23 |
| ActiveClinic recovery OTP | 9/9 | 9/9 |
| ActiveClinic staff login OTP | 8/8 | 8/8 |
| ActiveClinic staff login, provider missing | 1/1 | 1/1 |
| ActiveClinic patient login OTP | 7/7 | 7/7 |
| ActiveClinic patient login, provider missing | 1/1 | 1/1 |
| BlessBoard member login OTP | 10/10 | 10/10 |
| ActiveClinic website editor at 390, 768, and 1440 | 1/1 | 1/1 |
| Resend provider mock, inside the contract suite | 5/5 | 5/5 |

The first contract pair ran before the discovered-migration count was updated from 223 to 224. Each of those runs was 697 pass and 1 fail, and the only failure was that count. The count assertion now requires the idempotent `048_otp_challenges.sql`. The two runs in the table are the corrected pair.

## OTP behavior covered

Staff login OTP, patient login OTP, patient recovery, BlessBoard member login OTP, mock provider delivery, missing-provider denial, wrong code, expired code, replay denial, cross-tenant denial, rate limiting, and session withholding are covered by the suites above. BlessBoard recovery replay remains in the OTP security unit matrix. Chart-first registration remains in the ActiveClinic browser suite.

## Migration 048 on the disposable database

Both HTTP runs executed `048_otp_challenges.sql`. Each run compared row counts immediately before and after that statement and required them to be equal. The statement does not remove rows. `platform.schema_migrations` has no platform `048` row. After the HTTP suites, the disposable database held 107 challenge rows and 1228 rate-bucket rows. The increase from the earlier 105 and 1211 rows comes from the OTP tests that insert rows, not from the migration.

## Public booking

Hosted `GET /clinics/julflona-clinic/book` and `GET /clinics/activeclinic-demo/book` both returned 403 with the title "Booking not available". The HTTP preflight also refuses to run when any clinic has public booking enabled.
