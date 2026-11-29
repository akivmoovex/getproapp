"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  activationOtpActive,
  resolveActivationBinding,
  WORKFLOW,
} = require("../../../src/activeclinic/services/activeClinicPatientActivationOtp");
const { qaEmailOtpActive } = require("../../../src/platform/otp/qaEmailOtp");

const approved = {
  GETPRO_OTP_QA_EMAIL: "ACTIVE",
  GETPRO_OTP_ACTIVATION: "ACTIVE",
  DEPLOYMENT_ENV: "testing",
  DATABASE_IDENTITY_ENV: "testing",
  PLATFORM_DEPLOYMENT_CODE: "moovex-platform-testing",
  GETPRO_OTP_EMAIL_DELIVERY: "owner-approved",
  GETPRO_RESEND_SENDER_PROFILE: "hosted-qa",
  GETPRO_RESEND_VERIFIED_DOMAINS: "pronline.org",
  GETPRO_OTP_SCHEMA_APPLIED: "048",
  GETPRO_OTP_PEPPER: "g347-local-pepper-not-a-session-secret-32",
  SESSION_SECRET: "g347-session-secret-not-the-pepper-32",
  GETPRO_OTP_PROVIDER: "resend",
};

describe("G347 chart-first activation OTP", () => {
  it("stays off until the shared QA email contract is complete", () => {
    assert.equal(activationOtpActive({}), false);
    assert.equal(activationOtpActive({ ...approved, GETPRO_OTP_QA_EMAIL: "" }), false);
    assert.equal(qaEmailOtpActive({ ...approved, PLATFORM_DEPLOYMENT_CODE: "moovex-platform-production" }), false);
    assert.equal(activationOtpActive(approved), true);
  });

  it("binds the code to the chart email and refuses a missing chart email", () => {
    const bound = resolveActivationBinding({
      organizationId: "11111111-1111-4111-8111-111111111111",
      healthcareOrganizationId: "22222222-2222-4222-8222-222222222222",
      patientId: "33333333-3333-4333-8333-333333333333",
      clinicKey: "g347-clinic",
      chartEmail: "chart@example.invalid",
      phoneNormalized: "+260970000347",
      firstName: "G347",
      lastName: "Synthetic",
    });
    assert.equal(bound.ok, true);
    assert.equal(bound.workflow, WORKFLOW);
    assert.equal(bound.accountId, bound.patientId);
    assert.equal(bound.destination, "chart@example.invalid");
    assert.equal(resolveActivationBinding({ ...bound, chartEmail: "" }).ok, false);
  });
});
