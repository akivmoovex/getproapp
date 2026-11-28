# V2134 G336 — OTP migration 048 review

Date: 2026-11-28
File: `db/migrations/platform/048_otp_challenges.sql`
Hosted apply: no
Ledger insert: no

## Why the file exists

`platform.otp_challenges` and `platform.otp_rate_buckets` already exist on the disposable database `getpro_v13_e2e_g78d2301` at `127.0.0.1:55432`. They were not recorded in `platform.schema_migrations`. The service reads and writes those tables. The reviewed source file was still absent, so a new database could not create the same contract.

The file is idempotent. It uses `CREATE TABLE IF NOT EXISTS` and `CREATE INDEX IF NOT EXISTS`. It contains no `DROP`, `DELETE`, or `TRUNCATE`.

## Contract

`platform.otp_challenges`

- Primary key `id uuid`
- Tenant binding: `organization_id uuid NOT NULL` references `platform.organizations(id)`
- Product check: `blessboard` or `activeclinic`
- Channel check: `email` or `sms`
- Status check: `pending`, `verified`, `expired`, `cancelled`, `exhausted`
- Attempt check: `attempt_count` between 0 and 5, and `max_attempts = 5`
- Expiry check: `expires_at > created_at`
- Hash check: `code_hash`, `identifier_hash`, and `context_hash` are 64 characters
- Verified check: `verified` requires `verified_at`; every other status requires `verified_at` to be null
- Unique index on `attempt_id`
- Lookup index on product, organization, account, purpose, channel, status, and expiry
- No plaintext code, email, or phone column

`platform.otp_rate_buckets`

- Primary key `bucket_key`
- `attempt_count >= 0`

One-time consumption and replay protection stay in the service. `compareAndVerify` updates one pending, unconsumed, unexpired row. `consumeVerified` marks that row consumed. The migration does not add a second writer.

## Disposable execution

The HTTP suite applies this SQL on the disposable database and asserts:

- challenge row count is unchanged
- rate-bucket row count is unchanged
- `platform.schema_migrations` still has no `platform` / `048` row

Application startup does not run the file. Health `schemaCompatible=true` is the existing V7 checklist. It does not include `platform.otp_challenges`.

## Hosted plan

Do not apply this on the hosted database in this gate.

1. Take a verified backup of the testing database and record the backup id.
2. Review this SQL against the live hosted columns. If the tables already exist, confirm the columns and constraints match before running.
3. Owner approval is required for the hosted write.
4. Run only `db/migrations/platform/048_otp_challenges.sql` in a transaction.
5. Verify both tables, the unique `attempt_id` index, the organization foreign key, and the checks above. Count rows before and after. Insert the ledger row only after that verification.
6. Recovery: if the transaction is still open, roll it back. If it committed and the new tables are empty and unused, the owner can drop only those new objects in a separate approved change. If rows already existed, do not drop the tables. Unset the email activation flags instead.

`GETPRO_OTP_SCHEMA_APPLIED=048` is an operator attestation used by the send gate. Setting it does not create the tables and does not turn login OTP on.
