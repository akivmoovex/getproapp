# V2134 G340 final handoff

```
FINAL=V2134_G340_OTP_DATABASE_READINESS
TESTING_PROJECT_VERIFIED=YES
PRODUCTION_ISOLATED=YES
BACKUP_ID=NONE
BACKUP_VERIFIED=NO
RESTORE_VERIFIED=NO
MIGRATION_048_REVIEWED=YES
MIGRATION_048_APPLIED=NO
OTP_TABLE_READY=NO
HOSTED_DB_WRITES=NO
BLOCKERS=no testing snapshot; scratch restore not verified; hosted write not authorized
NEXT_ACTION=snapshot project xpcpvbtzqdzhwkwlyhtb, prove a scratch restore, then request a separate approval to apply only 048
```

The testing database is Supabase project `xpcpvbtzqdzhwkwlyhtb` on `aws-0-eu-central-1.pooler.supabase.com`, port `5432`, database `postgres`. A read-only transaction saw `platform.database_identity` as `moovex-platform-v7` / `testing` and was rolled back. The production project login is `ubbdyfcyhtifuttmgmfy`. That login was not opened. The two projects share a pooler host and the database name `postgres`, so a snapshot or restore must name the testing project reference.

No snapshot id, retention, or encryption record exists. No scratch restore was available or performed. Migration 048 was reviewed and was not applied. `platform.otp_challenges` and `platform.otp_rate_buckets` are absent on the testing database. The platform ledger stops at `047`. The full migrator was not run.

Startup code does not create the OTP tables. The apply and rollback steps are in `docs/qa/V2134_G340_MIGRATION_048_APPROVAL.md`. They stay unexecuted until the backup gate is met and the owner approves that specific write.

Evidence: `docs/qa/V2134_G340_BACKUP_EVIDENCE.md`.
