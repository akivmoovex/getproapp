# G350 release manifest

```
BASE_SHA=4eaa896724e7ce6976cdabf566221f11a8e64b53
LOCAL_SHA=b8777e72fda09fcc74d47fd69ffabd3a47dd21b3
REMOTE_SHA=b8777e72fda09fcc74d47fd69ffabd3a47dd21b3
HOSTED_SHA_AC=b8777e72fda0
HOSTED_SHA_BB=b8777e72fda0
```

The three commits pushed before this manifest are:

| SHA | Subject |
| --- | --- |
| `fe705560` | Align the homepage and laboratory form with the opened Stitch frames |
| `96b79181` | Cover the homepage headline and the laboratory disclosure |
| `b8777e72` | Record the G348 scores and the G349 regression |

OTP wiring from `4eaa8967` was already on `origin/V13`. It stays inactive unless every QA flag is set. Migration `048_otp_challenges.sql` is not applied by process startup, and it was not applied to the hosted database.

`bb-lifecycle.log` and `docs/qa/V2131_GAP_G08_FINAL_REPORT.md` stayed untracked. No credential, password, or OTP code was staged.

## Tests before the push

| Suite | Run 1 | Run 2 |
| --- | --- | --- |
| Contract | 710 passed | 710 passed |
| OTP security | 15 passed | 15 passed |
| Isolated HTTP | 41 passed | 41 passed |
| ActiveClinic browser | 36 passed | 36 passed |
| BlessBoard browser | 23 passed | 23 passed |

## What this deploy does not accept

Hosted Christine scenarios were not retested. Real email was not sent. OTP tables were not confirmed on the hosted database. `schemaCompatible=true` is the existing application check. It is not proof that `platform.otp_challenges` exists.
