# G349 security hardening

No security gate was relaxed.

OTP security passed 15/15 twice. Production identity still cannot turn the QA email switch on. A missing provider does not create a session. Replay, expiry, the wrong purpose, and cross-tenant use stay rejected in those unit tests. Hosted OTP challenges were not executed.

Financial posting stays false in the contract that calls `financialPostingEnabled()`. Public booking stays denied. SMS stays off. Chart-first registration still refuses an unmatched person.

The isolated HTTP preflight refused any database other than `getpro_v13_e2e_g78d2301` on port 55432 and refused a run if public booking was enabled.

Hosted sign-in, hosted OTP, and hosted cross-tenant checks were not run.
