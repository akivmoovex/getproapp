# G349 full regression

Database for the HTTP and browser runs: `127.0.0.1:55432` / `getpro_v13_e2e_g78d2301`. The runners refused any other database. No hosted database was written. No email was sent.

| Suite | Run 1 | Run 2 |
| --- | --- | --- |
| Contract and unit | 710 passed, 0 failed | 710 passed, 0 failed |
| OTP security | 15 passed, 0 failed | 15 passed, 0 failed |
| Isolated HTTP | 41 passed, 0 failed | 41 passed, 0 failed |
| ActiveClinic browser | 35 passed, 1 failed, then the laboratory disclosure was fixed | 36 passed, 0 failed, and a second 36 passed |
| BlessBoard browser | 23 passed, 0 failed | 23 passed, 0 failed |
| ActiveClinic OTP browsers | NOT_RUN | NOT_RUN |
| BlessBoard OTP browsers | NOT_RUN | NOT_RUN |
| Dedicated responsive file | NOT_RUN | NOT_RUN |

The failed laboratory test was a real interaction break from hiding the JSON field. It was not reclassified as a pass. The repaired test still checks collection, receipt, verification, and clinician read-back.

The older public-website file that expects booking HTTP 200 was not run and was not edited. Booking denial is AC-PUB-01, which passed.

No test was marked skipped in order to hide a result.
