# V2134 G340 — backup evidence

Date: 2026-11-28
Backup taken: no
Restore executed: no
Hosted SQL executed: no

A Supabase backup feature is not evidence that a recovery point exists.

## Testing project

Both public hosts, `https://activeclinic.pronline.org` and `https://blessboard.pronline.org`, reported the same runtime fingerprint:

| Field | Value |
| --- | --- |
| environment | `testing` |
| deploymentCode | `moovex-platform-testing` |
| gitSha | `a293f9453744` |
| database host | `aws-0-eu-central-1.pooler.supabase.com` |
| port | `5432` |
| database name | `postgres` |
| expected identity | `moovex-platform-v7` / `testing` |

The local testing credential login is Supabase project `xpcpvbtzqdzhwkwlyhtb`. The local production credential login is Supabase project `ubbdyfcyhtifuttmgmfy`. Both logins use the same pooler host, port `5432`, and database name `postgres`. The project references differ. Host, port, and database name do not identify the project.

One `BEGIN READ ONLY` transaction was opened on the testing login only. It returned one `platform.database_identity` row: `moovex-platform-v7`, `testing`, `current_database() = postgres`. The session role was `postgres`, which is the pooler mapping of the project login. The transaction was rolled back. The production login was not opened.

TESTING_PROJECT_VERIFIED=YES.  
PRODUCTION_ISOLATED=YES.

The database role owner is `postgres`. The Supabase account that owns project `xpcpvbtzqdzhwkwlyhtb` is the party that can create a provider snapshot. No person was named by the provider in this session. Hostinger deploys the Node app. It does not store this database.

The earlier operator note `.v13-isolated-pg/g327-operator-identity.md` records `backup_taken=NO` and does not contain a snapshot id.

## What was inspected

| Source | Result |
| --- | --- |
| Supabase CLI | Not installed. No project list and no backup list. |
| Provider dashboard | Not opened. |
| Database namespaces named backup or snapshot | None |
| Operator file | `backup_taken=NO`. No snapshot id, time, retention, or encryption note. |
| Scratch restore target | None was named, and none was created. |

BACKUP_ID=NONE.  
BACKUP_VERIFIED=NO.  
RESTORE_VERIFIED=NO.

There is no recorded recovery point that can be restored, so there is no proof that the current testing state can be recovered. A later snapshot has to be taken on project `xpcpvbtzqdzhwkwlyhtb` only, after another read of `moovex-platform-v7` / `testing`. Restore that snapshot only into a new empty target. Read the identity row there, then remove the scratch target. Do not restore onto the live testing database, onto project `ubbdyfcyhtifuttmgmfy`, or onto the disposable database at `127.0.0.1:55432`.
