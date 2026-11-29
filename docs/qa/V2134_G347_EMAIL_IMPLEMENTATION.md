# G347 email implementation

Chart-first portal activation now uses the shared OTP service when the QA email switch is on. Staff login, patient login, both recovery flows, and BlessBoard member login were already bound to that switch. No second authentication system was added.

When the switch is off, patient registration still links a matching chart and redirects to login. When the switch is on, a matching chart with an email on file starts `activeclinic.patient_portal_activation`. The portal account is created only after that code is consumed. The code is addressed to the chart email, not an address typed into the form. A chart with no email does not get an account. A failed send returns HTTP 503 and does not create the account. The activation cookie is httpOnly and does not hold the password.

The switch is `qaEmailOtpActive` in `src/platform/otp/qaEmailOtp.js`. It requires the testing deployment, the testing database identity, `moovex-platform-testing`, owner-approved delivery, the hosted-qa sender profile, only `pronline.org`, schema marker `048`, a pepper of at least 32 characters that is not the session secret and not the published test pepper, and provider `resend`. `NODE_ENV=production` does not by itself turn the switch on. A production deployment profile or production database identity keeps it off.

Provider acceptance remains reason `resend` with `delivered: false`. That is not mailbox receipt.

Login and recovery still check the password or the eligible account before a challenge, and they still withhold the session until the code is consumed.
