# G350 final handoff

```
FINAL=V2134_G350_CONTROLLED_QA_RELEASE
BASE_SHA=4eaa896724e7ce6976cdabf566221f11a8e64b53
LOCAL_SHA=b8777e72fda09fcc74d47fd69ffabd3a47dd21b3
REMOTE_SHA=b8777e72fda09fcc74d47fd69ffabd3a47dd21b3
HOSTED_SHA_AC=b8777e72fda0
HOSTED_SHA_BB=b8777e72fda0
COMMITS=fe705560,96b79181,b8777e72
PUSHES=1 fast-forward, 4eaa8967..b8777e72
AC_HEALTH=ok environment=testing deploymentCode=moovex-platform-testing schemaCompatible=true
BB_HEALTH=ok environment=testing deploymentCode=moovex-platform-testing schemaCompatible=true
PUBLIC_BOOKING_DENIED=YES on the clinic book URL, GET and POST 403
OTP_ACTIVE=NO
OTP_SCHEMA_READY=NO
VISUAL_FIXES_DEPLOYED=YES
QA_FIXES_DEPLOYED=YES
LOCAL_TESTS=contract 710/710 twice, HTTP 41/41 twice
BROWSER_TESTS=ActiveClinic 36/36 twice, BlessBoard 23/23 twice
SECURITY_TESTS=15/15 twice
HOSTED_SMOKE=health, home, directory, clinic book denial, password login
PRODUCTION_CHANGED=NO
MAIN_UNCHANGED=YES
UNAPPROVED_HOSTED_DB_WRITES=NO
UNAPPROVED_MIGRATIONS=NO
BLOCKERS=hosted 64-scenario retest not run; mailbox and migration 048 still unapproved
NEXT_REQUIRED_ACTION=Retest the hosted journeys on b8777e72. Do not activate OTP until the schema and one mailbox are approved.
RELEASE_GO_NO_GO=NO-GO
```

The testing deploy is healthy. Full QA acceptance is not. `main` is still `44eafec486a18aeef2777bbcc9683e43f68ebe0d`.
