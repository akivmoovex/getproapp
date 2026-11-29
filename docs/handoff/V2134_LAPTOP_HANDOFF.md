# V2134 laptop handoff

Captured 29 November 2026 on the Mac mini. This file is a status record. It does not change application behavior.

```
FINAL=V2134_LAPTOP_HANDOFF
BRANCH=V13
LOCAL_SHA=7db0e4213a7af9106a6fa0b7f4f39e75c87651ea
REMOTE_SHA=7db0e4213a7af9106a6fa0b7f4f39e75c87651ea
MAIN_SHA=44eafec486a18aeef2777bbcc9683e43f68ebe0d
WORKTREE=clean no
HOSTED_SHA=7db0e4213a7a
RELEASE=NO-GO
```

`origin/V13` was fetched immediately before this record and matched local HEAD. `main` was not changed. The hosted branch label still says V11 because `GETPRO_GIT_BRANCH` is V11. That label is not the git branch.

## What GitHub already has

HEAD `7db0e421` is the notes commit after the visual release. The behavioral commits already on GitHub are:

- `4eaa8967` chart-first portal activation sends a code only when the QA email switch is fully on
- `fe705560` homepage headline “Connected Healthcare for Zambia” and the first named laboratory fields
- `96b79181` tests for that headline and the laboratory JSON disclosure
- `b8777e72` G348 scores and G349 regression notes
- `7db0e421` testing-deploy notes

Both `https://activeclinic.pronline.org/healthz` and `https://blessboard.pronline.org/healthz` returned ok, environment testing, deploymentCode `moovex-platform-testing`, gitSha `7db0e4213a7a`, schemaCompatible true. `schemaCompatible=true` does not mean `platform.otp_challenges` exists.

## Work that is only on this Mac mini

Do not reset the worktree. These paths are not in GitHub:

Source, modified and unstaged:

- `public/activeclinic/ac-app.css`
- `src/activeclinic/http/activeClinicClinicalRoutes.js`
- `src/activeclinic/http/activeClinicDiagnosticsRoutes.js`
- `tests/v13/contract/g348-visual-fidelity.test.js`
- `views/activeclinic/app/diagnostics-enter-laboratory-result-content.ejs`
- `views/activeclinic/app/diagnostics-laboratory-worklist-content.ejs`

Source, untracked:

- `src/activeclinic/services/laboratoryResultEntryForm.js`
- `tests/v13/unit/g352-laboratory-result-form.test.js`

Reports, untracked, and not included in the handoff commit:

- `docs/qa/V2134_G351_FINAL_ACCEPTANCE.md`
- `docs/qa/V2134_G351_TESTER_HANDOFF.md`
- `docs/qa/V2134_G351_REMAINING_BLOCKERS.md`
- `docs/qa/V2134_G352_CLINICAL_UI_REGRESSION.md`
- `docs/qa/V2134_G352_FINAL_HANDOFF.md`
- `docs/activeclinic/stitch/V2134_G352_IMPLEMENTATION_MATRIX.md`
- `docs/activeclinic/stitch/V2134_G352_DESKTOP_MOBILE_PARITY.xlsx`
- `docs/activeclinic/stitch/V2134_G352_VISUAL_BEFORE_AFTER.md`
- `docs/activeclinic/stitch/V2134_G352_RESPONSIVE_REGRESSION.md`
- `docs/activeclinic/stitch/evidence/g352/README.md`

Leave untracked:

- `bb-lifecycle.log`
- `docs/qa/V2131_GAP_G08_FINAL_REPORT.md`

GitHub cannot transfer the gitignored directory `.v13-isolated-pg/`. That directory holds the disposable PostgreSQL cluster, the role password file, `g346-fixtures.json`, `g79-run.cjs`, and `g80-playwright.cjs`. A fresh clone has none of those files and none of the synthetic clinical rows. The other checkout at `CursorProjects/getpro` has `.env.qa.local` with a key named `RESEND_API_KEY`. The v13 worktree does not have that file. Do not copy the key into git.

## G352 source that must be copied before continuing it

The uncommitted laboratory form maps hemoglobin, white cells, red cells, and platelets into the existing component payload. Optional reference limits are stored only when entered. A non-empty components JSON array still wins. `GET /app/clinical/encounter/:id/consultation` redirects to that encounter’s subjective note. The laboratory worklist links to the existing queue statuses. Reception was left as the clinic queue and marked DESIGN_DECISION. No new visual score was assigned.

Latest local results on that uncommitted tree: contract 714/714 twice, isolated HTTP 41/41 twice, OTP security 15/15 twice, G224 laboratory browser passed twice. The full ActiveClinic and BlessBoard browser suites were not rerun for G352.

## OTP, Resend, and migration 048

ActiveClinic staff, patient, recovery, and chart-first activation, and BlessBoard member login and recovery, are implemented behind one QA switch. The switch is off. Hosted email OTP is not active for either product. No mailbox receipt exists. LIVE_EMAIL_PASS is no.

Resend domain `pronline.org` is not verified. The proposed senders are not verified. A local send-only key, present only in the other checkout, returned HTTP 401 `restricted_api_key` on domain read and was not used to send mail. No pepper is set on the testing host. No recipient is approved. Apex SPF stays on Hostinger. `send.pronline.org` already points at `send.forge.rmta.net` and must not be overwritten.

`db/migrations/platform/048_otp_challenges.sql` is in git. It was applied only to `getpro_v13_e2e_g78d2301` on `127.0.0.1:55432`. It was not applied to the hosted database. Startup does not apply it. G340 recorded backup taken no, restore executed no, and no hosted SQL write. Hosted backup and restore remain unauthorized.

## Stitch

Inventory is 570 screens: 343 desktop and 227 mobile. Twelve unique screens have an opened Stitch image and an opened application image. 558 are unmeasured. Desktop average of the 11 scored desktop screens is 59. Mobile average of the 6 scored mobile screens is 52. None are 90 or above. G348 rescored the public homepage desktop from 63 to 75 and the laboratory result from desktop 47 / mobile 46 to desktop 66 / mobile 62. G352 did not rescore them.

Last measured scores:

| Screen | Desktop | Mobile |
| --- | ---: | ---: |
| Public home | 75 | 51 |
| Clinic home | 63 | |
| Patient login | 75 | |
| Staff login | 53 | |
| Reception | 42 | 43 |
| Laboratory worklist | 58 | 53 |
| Laboratory result | 66 | 62 |
| Vitals | 54 | |
| Triage | 51 | |
| Consultation | 49 | 48 |
| Radiology | 58 | 54 |

Spreadsheets and matrices:

- `docs/activeclinic/stitch/V2134_G338_COMPLETE_SCREEN_INVENTORY.csv`
- `docs/activeclinic/stitch/V2134_G338_DESKTOP_MOBILE_PARITY.xlsx`
- `docs/activeclinic/stitch/V2134_G338_DESKTOP_MOBILE_PARITY.csv`
- `docs/activeclinic/stitch/V2134_G344_MEASURED_VISUAL_PARITY.xlsx`
- `docs/activeclinic/stitch/V2134_G344_SCREEN_COMPARISONS.csv`
- `docs/activeclinic/stitch/V2134_G345_DESKTOP_MOBILE_PARITY.xlsx`
- `docs/activeclinic/stitch/V2134_G345_VISUAL_COMPARISONS.csv`
- `docs/activeclinic/stitch/V2134_G346_MEASURED_VISUAL_PARITY.xlsx`
- `docs/activeclinic/stitch/V2134_G346_SCREEN_COMPARISONS.csv`
- `docs/activeclinic/stitch/V2134_G348_VISUAL_PARITY.xlsx`
- `docs/activeclinic/stitch/V2134_G348_SCREEN_MATRIX.csv`
- `docs/activeclinic/stitch/V2134_G352_DESKTOP_MOBILE_PARITY.xlsx` (local only)

Galleries already in git:

- `docs/activeclinic/stitch/evidence/g338/index.html`
- `docs/activeclinic/stitch/evidence/g344/index.html`
- `docs/activeclinic/stitch/evidence/g345/index.html`
- `docs/activeclinic/stitch/evidence/g346/index.html`
- `docs/activeclinic/stitch/evidence/g348/index.html`

G352 evidence on disk is only `docs/activeclinic/stitch/evidence/g352/README.md`. It says no new screenshot was captured. The compared images can be reconstructed from the tracked g338–g348 trees. The synthetic clinical rows cannot.

Stitch projects: public `17813606734422395399`, internal `12272131183982732110`, auth and CMS `10611909237747031838`. Do not use BlessBoard Stitch projects for ActiveClinic.

## Christine QA

`docs/qa/V2134_G349_64_SCENARIO_COVERAGE.xlsx` and `docs/qa/V2134_G349_15_BUG_CLOSURE.md` are in git.

QA_TOTAL=64. QA_LOCAL_PASS=60 supported scenarios. QA_HOSTED_PASS=0. QA_HOSTED_NOT_RUN=64. QA_POLICY_DISABLED=2 (RT-03 booking, RT-08 SMS). QA_PROVIDER_BLOCKED=1 (RT-07 email). RT-31 is a chart-first product decision, not a pass.

G349 local suites, after the laboratory disclosure repair: contract 710/710 twice, HTTP 41/41 twice, OTP security 15/15 twice, ActiveClinic browser 36/36 twice, BlessBoard browser 23/23 twice. The first ActiveClinic run that day was 35/36. OTP browser suites were not started. G352 later ran contract at 714/714 because of the new local tests. That 714 run is not on GitHub until the G352 test file is copied.

BUG-02 and BUG-03 stay policy. BUG-01 stays provider-blocked. BUG-05 stays a product decision. BUG-04 and BUG-06 through BUG-15 were covered locally and still need a hosted retest.

## Local startup

Use the v13 worktree only. Do not start `node index.js`. Without `PLATFORM_DEPLOYMENT_CODE`, startup loads the legacy server and queries `public.tenants`, which this isolated database correctly does not have.

Approved database: `127.0.0.1:55432`, database `getpro_v13_e2e_g78d2301`, role `v13_regression_213101`, cluster `v13-regression-213101`. Do not open port 5432. Do not open `getpro_v13_e2e_regression213101`. The password is `PGPASSWORD` from `.v13-isolated-pg/role.pw`. Do not print it. Leave `GETPRO_DATABASE_URL` unset. Leave `RESEND_API_KEY` unset.

Required flags:

- `GETPRO_V13_ISOLATED_INSTANCE_AUTHORIZED=1`
- `GETPRO_V13_ALLOW_DB_WRITES=1`
- `GETPRO_V13_DB_STAGES_AUTHORIZED=1`
- `GETPRO_V13_BROWSER_AUTHORIZED=1` for browser runs
- `GETPRO_V13_HTTP_AUTHORIZED=1` and `GETPRO_V13_HTTP_DATABASE_NAME=getpro_v13_e2e_g78d2301` for the HTTP suite
- `PLATFORM_DEPLOYMENT_CODE=moovex-platform-testing`
- `DATABASE_IDENTITY_EXPECTED=moovex-platform-v7`
- `DATABASE_IDENTITY_ENV=testing`
- `DEPLOYMENT_ENV=testing`
- `NODE_ENV=test`
- `GETPRO_TEST_DB=1`
- `HOST=127.0.0.1`
- a port in 4100–4999

Do not set `GETPRO_OTP_ACTIVATION`, `GETPRO_OTP_QA_EMAIL`, `GETPRO_OTP_QA_LIVE_DELIVERY`, `GETPRO_OTP_ALLOW_FIXED_CODE`, or `BLESSBOARD_OTP_EXPOSE_TEST_CODE` on a browser server. Public booking, SMS, and Community Benefits posting stay off.

Tracked commands:

- `npm run test:v13:contract`
- `npm run test:v13:otp-security`
- Playwright config `playwright.v13-ac-platform.config.cjs`, server `scripts/ci/observe-v13-local-server.cjs`

The gitignored helpers `.v13-isolated-pg/g79-run.cjs` and `.v13-isolated-pg/g80-playwright.cjs` exist only on this mini. Copy them with the data directory if the laptop must repeat the isolated HTTP or browser runs. They will not appear after `git pull`.

For a profiled manual server, run `node server.js` with the flags above. Chromium cannot set a Host header. Map `activeclinic.pronline.org` to `127.0.0.1` and browse `http://activeclinic.pronline.org:PORT`.

## Pending work

G347 is source-ready and hosted-inactive. G348 and G349 are committed. G350 is pushed and the testing hosts are on `7db0e4213a7a`. G351 reports and the G352 implementation are local only.

Next exact task: copy the uncommitted G352 source and reports onto the laptop, then capture the laboratory result form and the encounter note against the opened Stitch images and browser-test the consultation redirect, including back, forward, refresh, and unauthorized access. Do not claim a higher visual score until those image pairs exist. Do not commit the G352 source until that check is done, and do not push it onto the testing host in the same step as a visual experiment.

Do not apply hosted migration 048, send email, enable booking or SMS, or change `main`.
