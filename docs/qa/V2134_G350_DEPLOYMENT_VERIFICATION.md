# G350 deployment verification

Both testing applications moved from `4eaa896724e7` to `b8777e72fda0` after the push. No further push was made while either host was unhealthy.

| Check | ActiveClinic | BlessBoard |
| --- | --- | --- |
| `/healthz` | 200 | 200 |
| ok | true | true |
| environment | testing | testing |
| deploymentCode | moovex-platform-testing | moovex-platform-testing |
| schemaCompatible | true | true |
| gitSha | `b8777e72fda0` | `b8777e72fda0` |

The ActiveClinic homepage returned 200 and contains “Connected Healthcare”. It does not contain “Healthcare Precision”. The clinic directory returned 200. The BlessBoard origin returned 200.

`GET /clinics/ac-hqa-v8-muq9wn7a9a3d/book` returned 403 and the body says booking is not currently offered. `POST` to that URL returned 403. The apex `/book` URL returned 200 and is not the clinic booking form.

`GET /login` returned 200, includes a password field, and does not include a verification-code step. Hosted login OTP was not activated.

No hosted clinical write was performed. No email was sent. No migration was run on the hosted database.
