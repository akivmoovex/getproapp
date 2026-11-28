"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "../../..");

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

describe("G272 email OTP contracts", () => {
  it("ships an idempotent migration 048 and keeps deliveryActivated false in providers", () => {
    const migration = read("db/migrations/platform/048_otp_challenges.sql");
    assert.match(migration, /CREATE TABLE IF NOT EXISTS platform\.otp_challenges/);
    assert.match(migration, /CREATE UNIQUE INDEX IF NOT EXISTS otp_challenges_attempt_uidx/);
    assert.doesNotMatch(migration, /\b(DROP|DELETE|TRUNCATE)\b/i);
    const providers = read("src/platform/otp/otpProviders.js");
    assert.match(providers, /deliveryActivated: false/);
    assert.doesNotMatch(providers, /deliveryActivated:\s*true/);
    const service = read("src/platform/otp/otpService.js");
    assert.match(service, /otp_delivery_activation_forbidden/);
  });

  it("wires AC and BB password recovery through the OTP recovery bridge", () => {
    const ac = read("src/activeclinic/http/activeClinicLifecycleRoutes.js");
    const bb = read("src/blessboard/http/passwordResetRoutes.js");
    const patient = read("src/activeclinic/http/activeClinicPatientPortalRoutes.js");
    assert.match(ac, /beginEligibleRecoveryOtp|holdPasswordRecoveryIfOtpRequired/);
    assert.match(bb, /beginEligibleRecoveryOtp|holdPasswordRecoveryIfOtpRequired/);
    assert.match(patient, /holdPasswordRecoveryIfOtpRequired|beginEligibleRecoveryOtp/);
    assert.match(ac, /forgot-password\/otp-verify/);
    assert.match(bb, /forgot-password\/otp-verify/);
    assert.match(ac, /activeclinic\.forgot_password/);
    assert.match(bb, /blessboard\.forgot_password/);
  });

  it("exposes readiness diagnostics without writing secrets into the module", () => {
    const diagnostics = read("src/platform/otp/otpReadinessDiagnostics.js");
    assert.match(diagnostics, /diagnoseOtpReadiness/);
    assert.match(diagnostics, /emailOtpQaGoNoGo/);
    assert.doesNotMatch(diagnostics, /\bre_[A-Za-z0-9]{10,}/);
    assert.doesNotMatch(diagnostics, /RESEND_API_KEY\s*=\s*["'][^"']+/);
  });
});
