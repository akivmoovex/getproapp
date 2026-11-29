# G349 final handoff

```
FINAL=V2134_G349_FULL_QA_HARDENING
QA_TOTAL=64
QA_SUPPORTED=60
QA_LOCAL_PASS=the contract, HTTP, OTP security, repaired ActiveClinic browser, and BlessBoard browser suites passed
QA_LOCAL_FAIL=0 after the laboratory disclosure repair
QA_HOSTED_PASS=0
QA_HOSTED_NOT_RUN=64
QA_POLICY_DISABLED=2
QA_PROVIDER_BLOCKED=1
BUGS_FIXED=BUG-04 through BUG-15 remain locally covered; G224 was repaired and rerun
BUGS_OPEN=0 code defects after that repair
BUGS_NEED_HOSTED_RETEST=BUG-01 and BUG-04 through BUG-15
UNIT_TESTS=710/710 twice
HTTP_TESTS=41/41 twice
AC_BROWSER=36/36 twice after the fix; the first run was 35/36
BB_BROWSER=23/23 twice
AC_OTP=NOT_RUN
BB_OTP=NOT_RUN
SECURITY=15/15 twice
RESPONSIVE=website cases inside the ActiveClinic browser; the dedicated responsive file was NOT_RUN
TEST_RUN_1=contract 710, OTP 15, HTTP 41, ActiveClinic 35 then repaired, BlessBoard 23
TEST_RUN_2=contract 710, OTP 15, HTTP 41, ActiveClinic 36, BlessBoard 23
COVERAGE_GAPS=OTP browsers not rerun; hosted rows not run; most RT rows are not their own scripts; booking-200 assertions were left untouched
FLAKY_TESTS=none observed
SOURCE_DEFECTS_OPEN=0
NEXT_ACTION=Rerun the OTP browser suites, then retest the hosted rows after mailbox and schema approval
```

QA is not complete. Every hosted scenario is NOT_RUN. The OTP browser suites were not started. SMS and public booking stay policy-disabled. Email OTP stays provider-blocked until a mailbox receives a code.

The 64-row sheet is `docs/qa/V2134_G349_64_SCENARIO_COVERAGE.xlsx`. A local suite pass is not Christine's hosted acceptance.
