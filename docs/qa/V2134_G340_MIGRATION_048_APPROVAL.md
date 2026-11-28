# V2134 G340 — migration 048 approval

Date: 2026-11-28
File: `db/migrations/platform/048_otp_challenges.sql`
SHA-256: `7df15e7882f033300937966de219af8d682bb82f8dc9f63559b4baa802b0fc9e`
Hosted apply: no

## Hosted schema, read only

The testing project `xpcpvbtzqdzhwkwlyhtb` was read inside the rolled-back transaction from `docs/qa/V2134_G340_BACKUP_EVIDENCE.md`.

| Check | Result |
| --- | --- |
| `platform.otp_challenges` | absent |
| `platform.otp_rate_buckets` | absent |
| `platform` / `048` ledger row | absent |
| Latest platform migration | `047_approval_request_foundation.sql` |
| ActiveClinic ledger | 42 rows, maximum `042` |
| BlessBoard ledger | 122 rows, maximum `122` |

`schemaCompatible=true` on `/healthz` is the existing V7 checklist. It does not look for these OTP tables.

Application startup does not run this file. The OTP store writes the tables only after they exist. The full migrator in `db/scripts/lib/migrator.js` applies every missing file. It must not be run. It would also apply ActiveClinic `043` and `044` and BlessBoard `123` through `130`.

## SQL review

The file creates two tables with `CREATE TABLE IF NOT EXISTS` and two indexes with `CREATE INDEX IF NOT EXISTS`. It has no `DROP`, `DELETE`, `TRUNCATE`, or `UPDATE`. Re-running it keeps existing rows. `CREATE TABLE IF NOT EXISTS` does not change a table that already exists with a different shape, so the post-apply column check below is required.

`platform.otp_challenges` binds each row to `organization_id`, with a foreign key to `platform.organizations`. Product is limited to `blessboard` or `activeclinic`. The file does not add row-level security. Tenant checks stay in the service predicates.

The checks fix channel, status, a maximum of five attempts, `expires_at > created_at`, 64-character hashes, and `verified_at` only when status is `verified`. There is no plaintext code, email, or phone column.

`otp_challenges_attempt_uidx` is unique on `attempt_id`. `otp_challenges_pending_idx` covers product, organization, account, purpose, channel, status, and expiry. `platform.otp_rate_buckets` uses `bucket_key` as its primary key and requires `attempt_count >= 0`.

One-time consumption is in `src/platform/otp/otpPostgresStore.js`, not in a second writer inside the migration. `compareAndVerify` updates one row that is pending, unconsumed, unexpired, and still under `max_attempts`. `consumeVerified` sets `consumed` only when that row is already `verified` and unconsumed. A second update matches no row.

MIGRATION_048_REVIEWED=YES.

## Why it was not applied

This prompt authorizes preparation and isolated testing. It does not authorize an unverified hosted write. The strict gate also requires a suitable backup and a verified scratch restore. Both are absent. The hosted write stops here.

MIGRATION_048_APPLIED=NO.  
OTP_TABLE_READY=NO.  
HOSTED_DB_WRITES=NO.

## Apply procedure, not executed

Use this only after a new owner approval names project `xpcpvbtzqdzhwkwlyhtb`, and after the backup evidence in `docs/qa/V2134_G340_BACKUP_EVIDENCE.md` is actually recorded.

1. Open the testing login. Read `platform.database_identity`. Continue only when the single row is `moovex-platform-v7` / `testing` and `current_database()` is `postgres`. If it is anything else, roll back and stop.
2. In that read-only transaction, confirm both OTP relations are still absent, or, if they exist, that their columns, checks, foreign key, and indexes match this file. Roll the read back.
3. In one new transaction, run only `db/migrations/platform/048_otp_challenges.sql`. Do not run the migrator.
4. Count `platform.otp_challenges` and `platform.otp_rate_buckets` before and after the statements. Both counts stay equal. On a first create, both are zero.
5. Confirm `otp_challenges_attempt_uidx`, `otp_challenges_pending_idx`, the organization foreign key, and the checks named in the file.
6. Insert one `platform.schema_migrations` row for module `platform`, version `048`, filename `048_otp_challenges.sql`, and SHA-256 `7df15e7882f033300937966de219af8d682bb82f8dc9f63559b4baa802b0fc9e`. Do this only after step 5.
7. Commit. If any check fails, roll back and leave the ledger unchanged.

`GETPRO_OTP_SCHEMA_APPLIED=048` is an attestation. Set it only after step 7. It does not create tables and it does not turn login OTP on.

## Recovery

- Transaction still open: `ROLLBACK`.
- Committed, both tables empty, no challenge rows: a separate approval may drop only `platform.otp_challenges` and `platform.otp_rate_buckets` and delete the `048` ledger row.
- Rows already present: do not drop the tables. Unset the email flags instead.
- Bad data after commit: restore the recorded snapshot of project `xpcpvbtzqdzhwkwlyhtb` only, with a new owner approval. Do not restore it onto project `ubbdyfcyhtifuttmgmfy`.
