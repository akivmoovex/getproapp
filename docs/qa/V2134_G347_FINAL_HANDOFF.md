# G347 final handoff

```
FINAL=V2134_G347_EMAIL_OTP_COMPLETION
AC_STAFF_OTP=BOUND_NOT_ACTIVE
AC_PATIENT_OTP=BOUND_NOT_ACTIVE
AC_RECOVERY_OTP=BOUND_NOT_ACTIVE
AC_ACTIVATION_OTP=BOUND_NOT_ACTIVE
BB_MEMBER_OTP=BOUND_NOT_ACTIVE
BB_RECOVERY_OTP=BOUND_NOT_ACTIVE
REAL_PROVIDER_BINDING=YES
PROVIDER_TESTS=26 passed, 0 failed, twice
OTP_SECURITY_TESTS=included in the 26; the otp-security files passed both times
AC_OTP_BROWSER=NOT_RERUN
BB_OTP_BROWSER=NOT_RERUN
RESEND_DOMAIN_VERIFIED=NO
QA_SENDER_VERIFIED=NO
API_KEY_PRESENT=LOCAL_SEND_ONLY_KEY
PEPPER_PRESENT=NO
QA_RECIPIENT_APPROVED=NO
HOSTED_SCHEMA_READY=NO
REAL_EMAIL_RECEIVED=NO
REAL_CODE_VERIFIED=NO
SOURCE_READY=YES
HOSTED_ACTIVATED=NO
EXTERNAL_BLOCKERS=domain unread; sender unverified; send-only key; no pepper; no recipient; hosted OTP tables absent; no backup approval
NEXT_REQUIRED_OPERATOR_ACTION=Open Resend with a domains-capable key, approve one recipient, then approve the hosted migration separately
```

The application can start a real Resend challenge for the six flows when every QA flag is present. Those flags are not present on the testing host, so hosted OTP is not active. A local send-only key returned HTTP 401 `restricted_api_key` for `GET /domains` and was not used to send mail.

Migration 048 was applied only to `getpro_v13_e2e_g78d2301` on `127.0.0.1:55432`. The hosted database was not modified.

`main` was not changed.
