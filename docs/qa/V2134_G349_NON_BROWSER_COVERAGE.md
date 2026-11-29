# G349 non-browser coverage

| Suite | Run 1 | Run 2 |
| --- | --- | --- |
| `npm run test:v13:contract` | 710 passed, 0 failed | 710 passed, 0 failed |
| `npm run test:v13:otp-security` | 15 passed, 0 failed | 15 passed, 0 failed |
| Isolated HTTP `.v13-isolated-pg/g79-run.cjs` | 41 passed, 0 failed | 41 passed, 0 failed |

The contract run includes tenant, CSRF, OTP, booking-denial, financial-posting, laboratory, and radiology contracts, plus the G348 visual assertions. A passing contract file is not proof that every RT row executed its original script.

The older public-website file still expects a booking page to return 200. The product returns 403. That file was not edited and was not used as the acceptance suite. AC-PUB-01 remains the denial test.

Persistence, overlap, and role tests that open PostgreSQL are in the HTTP runner, which is limited to `127.0.0.1:55432` / `getpro_v13_e2e_g78d2301`.
