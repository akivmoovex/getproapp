# V2134 G342 hosted smoke results

HOSTED_DB_WRITES=NO  
OTP_QA_ACTIVATED=NO  
Verification used HTTP GET only. No login, booking, contact, or migration request was submitted.

## Health

Both hosts, read on 28 November 2026 after `origin/V13` reached `4f48cd73cb0e2fd65ef49fe23eae35b70628703a`:

| Field | ActiveClinic | BlessBoard |
| --- | --- | --- |
| HTTP | 200 | 200 |
| ok | true | true |
| environment | testing | testing |
| deploymentCode | moovex-platform-testing | moovex-platform-testing |
| gitSha | `4f48cd73cb0e` | `4f48cd73cb0e` |
| schemaCompatible | true | true |
| jobsEnabled | false | false |

`/__platform/runtime` on both hosts returned the same git SHA, testing identity, and `schemaCompatible=true`. It does not return a connection string.

## Pages

| Request | Result |
| --- | --- |
| `GET https://activeclinic.pronline.org/` | 200, title ActiveClinic |
| `GET https://blessboard.pronline.org/` | 200, title Home · BlessBoard |
| `GET https://activeclinic.pronline.org/login` | 200, password field, no `otp_code` field |
| `GET https://blessboard.pronline.org/login` | 200, password field, no `otp_code` field |
| `GET https://activeclinic.pronline.org/clinics/julflona-clinic` | 200 |
| `GET https://activeclinic.pronline.org/clinics/julflona-clinic/patient/login` | 200, password field, no `otp_code` field |
| `GET https://blessboard.pronline.org/c/demo-church/member/login` | 200, title Member Login · BlessBoard, password field, no `otp_code` field |
| `GET https://blessboard.pronline.org/member/login` | 403 on the apex host |
| `GET https://activeclinic.pronline.org/clinics/julflona-clinic/book` | 403, title Booking not available, copy "Online booking is not currently offered", no Continue button |
| `GET https://activeclinic.pronline.org/clinics/activeclinic-demo/book` | 403, same closed page |
| `GET https://activeclinic.pronline.org/clinics/g331-unknown-clinic/book` | 404, title Clinic not found, no wizard |

Password sign-in pages rendered while OTP flags are unset. That is the inactive path. It is not evidence that a mailbox received a code.

## Browser suites before the push

Each suite exited 0 twice. `ac-resend-staff` did not start on the first batch because port 4195 was already in use, then passed 8 tests on the second batch and on two further runs.

| Suite | Tests |
| --- | --- |
| ac | 36 |
| bb | 23 |
| ac-otp | 9 |
| ac-staff-otp | 8 |
| ac-patient-otp | 7 |
| ac-staff-closed | 1 |
| ac-patient-closed | 1 |
| bb-d161 | 10 |
| ac-resend-staff | 8 |
| ac-resend-patient | 7 |
| ac-resend-recovery | 9 |
| bb-resend | 10 |
| bb-resend-recovery | 5 |

Contract: 704 passed twice. OTP security: 15 passed twice. HTTP: 41 passed twice.
