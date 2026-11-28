# V2134 G342 deployment report

FINAL=V2134_G342_EMAIL_OTP_DEPLOYMENT

The testing hosts are running the email OTP code. The email service is not activated. Hosted login stays password-only.

## Commits

Local `V13` advanced from `a293f945374460acaa01f490d1a1b83977df1303` in four commits:

| SHA | Subject |
| --- | --- |
| `d3732b0cfbc3be8743f735f5fdeade827e5b48d9` | feat(v13): connect shared Resend OTP without activating hosted login |
| `d14e104745e9d3443c7e072e3a1bb0421e44b8ec` | feat(v13): bind ActiveClinic and BlessBoard email OTP behind the QA switch |
| `b84b9ff93bc1013a9a187af3f5aca78d3f02320e` | test(v13): cover mocked Resend OTP and repeatable HTTP fixtures |
| `4f48cd73cb0e2fd65ef49fe23eae35b70628703a` | docs(v13): record G336 through G341 OTP readiness without activation |

One fast-forward push: `origin/V13` `a293f945..4f48cd73`. `main` stayed `44eafec486a18aeef2777bbcc9683e43f68ebe0d`. `origin/main` was not updated.

Unrelated files stayed unstaged: `bb-lifecycle.log`, `docs/qa/V2131_GAP_G08_FINAL_REPORT.md`, and the ActiveClinic Stitch G338, G344, and G345 notes.

## Pre-push review

- Branch was `V13`.
- `.env.qa.local` is gitignored and was absent from this worktree. The staged diff contains the fixture string `re_test_key_not_a_secret` and synthetic test passwords. No provider key, database URL, or patient record was staged.
- Public booking, SMS delivery, and Community Benefits source files were not in the diff. `financialPostingEnabled()` still returns false.
- `npm start` is `node index.js`. Startup does not call `db/scripts/migrate.js`. Migration `048_otp_challenges.sql` is in the tree and is not applied by process start.
- OTP table reads on login and recovery run only when the QA email switch or a local observer flag is on. Hosted process environment does not set those flags. The expire routes return 404 before SQL unless the caller is loopback and a QA flag is on.
- Schema 048 is not on the hosted database. The deployed code stays inactive on the password-login path and does not require `platform.otp_challenges` for current QA sign-in.

## Tests before the push

| Suite | Result |
| --- | --- |
| `npm run test:v13:contract` | 704 passed, 0 failed, twice |
| `npm run test:v13:otp-security` | 15 passed, 0 failed, twice |
| `.v13-isolated-pg/g79-run.cjs` | 41 passed, 0 failed, twice, after HTTP clinic display names included a unique token |
| Browser suites | Each suite passed twice. Counts are in `V2134_G342_HOSTED_SMOKE_RESULTS.md` |

The contract and security runs completed before the one-line HTTP fixture change. That helper is used by the HTTP runner. The HTTP pair and the browser pair ran after the change.

## Hosted result

Read after the push, before this report file was added:

| Host | ok | environment | deploymentCode | gitSha | schemaCompatible |
| --- | --- | --- | --- | --- | --- |
| activeclinic.pronline.org | true | testing | moovex-platform-testing | `4f48cd73cb0e` | true |
| blessboard.pronline.org | true | testing | moovex-platform-testing | `4f48cd73cb0e` | true |

Both workers started at 2026-11-28T20:55:47Z and 2026-11-28T20:55:48Z. `jobsEnabled` is false. The branch label on `/healthz` remains `V11` because `GETPRO_GIT_BRANCH` is set on the host. That label is not the git branch.

Runtime identity on both hosts: `NODE_ENV=production`, `deploymentEnv=testing`, `databaseIdentityEnv=testing`, database `postgres` on the testing pooler. No OTP activation variable is present in the public runtime fingerprint.

OTP_CODE_DEPLOYED=YES  
OTP_QA_ACTIVATED=NO  
HOSTED_DB_WRITES=NO  
SCHEMA_COMPATIBLE=YES  
PUBLIC_BOOKING_DENIED=YES

## Rollback

Do not reset the database and do not force-push. The previous testing SHA is `a293f945374460acaa01f490d1a1b83977df1303`. Restoring it requires an owner decision to redeploy that commit. This gate did not change hosted schema.
