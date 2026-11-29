# G347 Resend configuration

No DNS record was changed. No email was sent.

| Check | Result |
| --- | --- |
| Apex SPF | Still `v=spf1 include:_spf.mail.hostinger.com ~all` |
| `send.pronline.org` | Still CNAME `send.forge.rmta.net`. Left in place |
| Local worktree `.env.qa.local` | Absent |
| Key in the other local QA file | Present, and it is not in this repository |
| `GET /domains` with that key | HTTP 401 `restricted_api_key` |
| Domain verified in Resend | Not confirmed. A send-only key cannot read the dashboard |
| QA sender verified | Not confirmed |
| Approved recipient | None |
| OTP pepper on the testing host | Not set in this session |
| Return-path from Resend | Not supplied. None was invented |

A published DKIM name is not dashboard verification. The operator must open the Resend domain page and copy the exact return-path hostname, MX, and SPF. If that hostname is `send`, stop and choose another name in Resend before any DNS edit. Do not change the Hostinger apex SPF or MX.
