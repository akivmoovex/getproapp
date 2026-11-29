# G345 rendering verification

Server: `node server.js` on `127.0.0.1:4195`.

Database: `getpro_v13_e2e_g78d2301` on `127.0.0.1:55432`, role `v13_regression_213101`. Identity key `moovex-platform-v7`, environment `testing`.

Browser host: `activeclinic.pronline.org:4195` mapped to `127.0.0.1` with Chromium `--host-resolver-rules`. No hosted database connection was opened.

## Checks

| Check | Result |
| --- | --- |
| Health | `GET /healthz` 200, mode `moovex-platform-runtime` |
| Staff login page | `Sign in · ActiveClinic` at desktop 1440, tablet 768, and mobile 390 |
| Synthetic staff login | Reached `/app` as the local clinic administrator |
| Patient login page | `Sign in · Patient Portal` for the synthetic clinic key |
| Reception | `Reception queue · ActiveClinic` 200 |
| Laboratory worklist | `Laboratory worklist · ActiveClinic` 200, empty state |
| Radiology queue | `Radiology request queue · ActiveClinic` 200 |
| Website editor | `Sections · ActiveClinic` 200, draft homepage sections |
| Public homepage | Hero image loaded (`naturalWidth` 512) from the testing media URL, which itself returns HTTP 200 |
| Public booking | `GET /book` returned 302 to `/clinics`. No booking form was opened |
| Email | No send was attempted. Resend was not configured on this process |

A local password was set on one existing `@example.invalid` staff identity in the disposable database so the workspace could be opened. The password is not recorded here.

Screens that need an existing encounter, specimen, or study were not opened. The synthetic clinic queue and laboratory worklist are empty, so triage, vitals correction, consultation, result entry, and radiology reporting had no record to render. Those routes are not marked missing.

OTP verification and patient activation were not submitted. No message was sent.
