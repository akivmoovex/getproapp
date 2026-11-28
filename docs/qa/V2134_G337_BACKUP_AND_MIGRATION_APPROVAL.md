# V2134 G337 — backup and migration approval

Date: 2026-11-28
Backup executed: no
Restore executed: no
Hosted SQL executed: no
Hosted database opened: no

## Who controls the backup

The approved testing database is the Supabase project used by `moovex-platform-testing`. G327 identified it read-only: identity `moovex-platform-v7`, environment `testing`, database name `postgres`, host `aws-0-eu-central-1.pooler.supabase.com`, port `5432`.

The production credential uses the same host, port, and database name with a different project login. A snapshot of one project does not protect the other. A restore aimed at the wrong project would.

Hostinger deploys the Node app and holds the DNS zone. Hostinger does not store this database. The Supabase project owner creates the snapshot and the scratch restore.

The local database `getpro_v13_e2e_g78d2301` on `127.0.0.1:55432` is the disposable test database. It is not the approved testing backup target.

The gitignored G327 operator file is present and does not mention a snapshot id. The Supabase backup screen was not opened in this phase.

BACKUP_VERIFIED=NO.  
RESTORE_VERIFIED=NO.

## Evidence required before migration 048

Record all of this outside git. Do not record a connection string, password, or project secret.

| Evidence | Required value |
| --- | --- |
| Project | The testing project, not the production project that shares the pooler |
| Identity read | `moovex-platform-v7` / `testing` / `current_database() = postgres` |
| Snapshot or PITR id | Present |
| Time | UTC timestamp |
| Retention | Days the snapshot will be kept |
| Encryption or plan backup status | What the Supabase page shows |
| Scratch restore | A new empty target, not the live testing database and not production |
| Scratch proof | The same identity row can be read there |
| Scratch disposal | The scratch target is removed after the read |

A written plan is not this evidence.

## Migration 048 review

File: `db/migrations/platform/048_otp_challenges.sql`.

Compared read-only with the disposable database. The live columns, checks, organization foreign key, unique `attempt_id` index, and pending lookup index match the file. There is no `code`, `otp`, `email`, or `phone` column. `platform.schema_migrations` has no platform `048` row.

The SQL uses `CREATE TABLE IF NOT EXISTS` and `CREATE INDEX IF NOT EXISTS`. It has no `DROP`, `DELETE`, or `TRUNCATE`. It does not update unrelated tables.

Replay protection is not in the migration. It is in the store:

- `compareAndVerify` updates one row that is pending, unconsumed, unexpired, and still under `max_attempts`
- `consumeVerified` sets `consumed` only after `verified`
- `attempt_id` is unique
- a verified row cannot have a null `verified_at`, and any other status must have a null `verified_at`

G336 applied this file twice on the disposable database. Counts around each statement stayed equal. This phase did not apply it again and did not read the hosted tables.

The hosted ledger was last read in G327: platform through `047`, ActiveClinic missing `043` and `044`, BlessBoard missing `123` through `130`. `db/scripts/lib/migrator.js` applies every missing file and inserts a ledger row. Do not run it. It would apply those unrelated files.

## Approved apply, after the evidence above

1. Open a read-only transaction on the testing project. Compare columns, constraints, and indexes with this file. Roll it back. If the hosted tables exist and differ, stop.
2. In one transaction, run only `db/migrations/platform/048_otp_challenges.sql`.
3. Count rows before and after. Both counts stay equal.
4. Confirm the unique `attempt_id` index, the organization foreign key, and the checks in the file.
5. Insert one `platform.schema_migrations` row for module `platform`, version `048`, filename `048_otp_challenges.sql`, and the file checksum. Do this only after step 4.
6. Commit. If any check fails, roll back and leave the ledger unchanged.

`GETPRO_OTP_SCHEMA_APPLIED=048` is an attestation. Set it only after step 6. It does not create tables and it does not turn login OTP on.

## Recovery

- Transaction still open: `ROLLBACK`.
- Committed, tables new and empty, no challenge rows: a separate approval may drop only `platform.otp_challenges` and `platform.otp_rate_buckets` and delete the `048` ledger row.
- Rows already present: do not drop the tables. Unset the email flags instead.
- Bad data after commit: restore the recorded testing snapshot only with a new owner approval. Do not restore it onto production, onto port `5432`, or onto the disposable database.
