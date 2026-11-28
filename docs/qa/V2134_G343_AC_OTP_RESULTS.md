# V2134 G343 ActiveClinic OTP results

HOSTED_QA_RESULT=BLOCKED

No ActiveClinic live OTP challenge was started. The testing app is `moovex-platform-testing` at git SHA `4badf6db677b`. The OTP tables are absent, the QA switch is unset, no recipient is approved, and no pepper is set.

## Staff

Not executed.

1. No approved synthetic staff account was signed in on the hosted app.
2. No password step initiated an email challenge.
3. Session withholding was not observed on a hosted challenge.
4. The provider accepted no staff send.
5. No staff message was received.
6. No staff code was verified.
7. No staff workspace was opened by OTP.
8. Replay was not attempted on a hosted staff challenge.

AC_STAFF_EMAIL_RECEIVED=NOT_EXECUTED  
AC_STAFF_OTP_VERIFIED=NOT_EXECUTED  
AC_STAFF_SESSION_CREATED=NOT_EXECUTED

## Patient

Not executed.

No chart-linked patient sign-in was submitted. No patient email was sent. Cross-patient and cross-clinic access were not exercised on the hosted app.

AC_PATIENT_EMAIL_RECEIVED=NOT_EXECUTED  
AC_PATIENT_OTP_VERIFIED=NOT_EXECUTED

## Recovery

Not executed.

No hosted password-recovery email was sent for an ActiveClinic account.

AC_RECOVERY_EMAIL_RECEIVED=NOT_EXECUTED

## What remains before this product can be retested

Confirm `pronline.org` in Resend, approve one recipient, store a pepper and the API key on `moovex-platform-testing` only, back up the testing database, apply only `048_otp_challenges.sql`, then enable the QA switch. Hosted sign-in writes need a separate authorization after that backup.
