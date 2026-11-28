# V2134 G343 security regression

Hosted security journeys were not executed. No incorrect, expired, replayed, rate-limited, or cross-tenant code was submitted to the testing app, because no live challenge existed.

Local mocked runs did execute. They use the disposable database and a loopback provider. They do not prove mailbox receipt.

## Local results, each run twice

| Suite | Result |
| --- | --- |
| `npm run test:v13:contract` | 705 passed, 0 failed |
| `npm run test:v13:otp-security` | 15 passed, 0 failed |
| Isolated HTTP `.v13-isolated-pg/g79-run.cjs` | 41 passed, 0 failed |
| Browser `ac` | 36 passed |
| Browser `bb` | 23 passed |
| Browser `ac-otp` | 9 passed |
| Browser `ac-staff-otp` | 8 passed |
| Browser `ac-patient-otp` | 7 passed |
| Browser `ac-staff-closed` | 1 passed |
| Browser `ac-patient-closed` | 1 passed |
| Browser `bb-d161` | 10 passed |
| Browser `ac-resend-staff` | 8 passed |
| Browser `ac-resend-patient` | 7 passed |
| Browser `ac-resend-recovery` | 9 passed |
| Browser `bb-resend` | 10 passed |
| Browser `bb-resend-recovery` | 5 passed |

Every browser suite exited 0 on both passes. The Resend browser suites talk to the local mock on `127.0.0.1`. They do not spend Resend delivery quota.

## Controls

| Control | Hosted live journey | Local mocked evidence |
| --- | --- | --- |
| Incorrect OTP | Not executed | Covered by the OTP security and Resend browser suites |
| Expired OTP | Not executed | Covered by the OTP security and Resend browser suites |
| Replayed OTP | Not executed | Covered by the OTP security and Resend browser suites |
| Rate limit | Not executed | Covered locally. No hosted send was repeated. |
| Resend cooldown | Not executed | Covered locally against the mock |
| Missing provider | Not executed | Provider-failure tests keep the session closed |
| Tenant isolation | Not executed | Local cross-tenant cases passed |
| CSRF | Not executed | Local HTTP and browser suites passed |
| Production denial | Not executed as a hosted send | A production identity stays blocked in the OTP security and binding tests |

OTP_REPLAY_DENIED=NOT_EXECUTED  
OTP_CROSS_TENANT_DENIED=NOT_EXECUTED  
OTP_RATE_LIMITS=NOT_EXECUTED

Those three flags refer to the hosted journeys. The local rows above are the only security evidence from this gate.
