"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { createMemoryOtpStore } = require("../../../src/platform/otp/otpChallengeStore");
const { createOtpService } = require("../../../src/platform/otp/otpService");
const { resolveOtpProvider } = require("../../../src/platform/otp/otpProviders");
const { resolveOtpActivation } = require("../../../src/platform/otp/otpActivation");
const { qaEmailOtpActive } = require("../../../src/platform/otp/qaEmailOtp");
const {
  staffLoginOtpActive,
  beginStaffLoginChallenge,
  completeStaffLoginChallenge,
} = require("../../../src/activeclinic/services/activeClinicStaffLoginOtp");
const {
  patientLoginOtpActive,
  beginPatientLoginChallenge,
  completePatientLoginChallenge,
} = require("../../../src/activeclinic/services/activeClinicPatientLoginOtp");
const {
  memberLoginOtpActive,
  beginMemberLoginChallenge,
  completeMemberLoginChallenge,
} = require("../../../src/blessboard/services/blessBoardMemberLoginOtp");
const {
  beginEligibleRecoveryOtp,
  completeEligibleRecoveryOtp,
} = require("../../../src/platform/otp/otpPasswordRecoveryBridge");

const PEPPER = "g339-pepper-value-that-is-at-least-32";
const ORG = "11111111-1111-4111-8111-111111111111";
const OTHER_ORG = "22222222-2222-4222-8222-222222222222";
const ACCOUNT = "33333333-3333-4333-8333-333333333333";
const CLINIC = "44444444-4444-4444-8444-444444444444";

function qaEnv(extra) {
  return {
    NODE_ENV: "test",
    DEPLOYMENT_ENV: "testing",
    DATABASE_IDENTITY_ENV: "testing",
    PLATFORM_DEPLOYMENT_CODE: "moovex-platform-testing",
    GETPRO_OTP_QA_EMAIL: "ACTIVE",
    GETPRO_OTP_ACTIVATION: "ACTIVE",
    GETPRO_OTP_EMAIL_DELIVERY: "owner-approved",
    GETPRO_RESEND_SENDER_PROFILE: "hosted-qa",
    GETPRO_RESEND_VERIFIED_DOMAINS: "pronline.org",
    GETPRO_OTP_SCHEMA_APPLIED: "048",
    GETPRO_OTP_PROVIDER: "resend",
    GETPRO_OTP_EMAIL_PROVIDER: "resend",
    GETPRO_OTP_PEPPER: PEPPER,
    SESSION_SECRET: "session-secret-different-from-pepper-32",
    RESEND_API_KEY: "re_test_key_not_a_secret",
    ...(extra || {}),
  };
}

function fetchMock(status, body) {
  const calls = [];
  return {
    calls,
    async fetchImpl(_url, init) {
      calls.push(init);
      return {
        ok: status >= 200 && status < 300,
        status,
        async text() {
          return JSON.stringify(body || { id: "email_mock" });
        },
      };
    },
  };
}

function codeFromCall(call) {
  const payload = JSON.parse(call.body);
  const match = String(payload.text || "").match(/(\d{6})/);
  if (!match) throw new Error("mock provider body did not include a code");
  return match[1];
}

function serviceFor(env, mock, clock) {
  return createOtpService({
    store: createMemoryOtpStore(),
    provider: resolveOtpProvider(env, { fetchImpl: mock.fetchImpl }),
    clock,
  });
}

describe("G339 Resend login binding", () => {
  it("stays inactive without the QA switch and on a production identity", () => {
    const inactive = qaEnv({ GETPRO_OTP_QA_EMAIL: "", GETPRO_OTP_ACTIVATION: "" });
    assert.equal(qaEmailOtpActive(inactive), false);
    assert.equal(staffLoginOtpActive(inactive), false);
    assert.equal(patientLoginOtpActive(inactive), false);
    assert.equal(memberLoginOtpActive(inactive), false);
    const production = qaEnv({
      NODE_ENV: "production",
      DEPLOYMENT_ENV: "production",
      DATABASE_IDENTITY_ENV: "production",
    });
    assert.equal(qaEmailOtpActive(production), false);
    assert.equal(staffLoginOtpActive(production), false);
    assert.equal(resolveOtpActivation(production).status, "BLOCKED");
  });

  it("accepts a mocked Resend delivery without treating it as mailbox receipt", async () => {
    const env = qaEnv();
    const now = Date.now();
    const mock = fetchMock(200, { id: "email_staff" });
    const service = serviceFor(env, mock, () => now);
    const started = await beginStaffLoginChallenge(
      {
        organizationId: ORG,
        accountId: ACCOUNT,
        destination: "staff.qa@pronline.org",
        healthcareOrganizationId: CLINIC,
      },
      env,
      service
    );
    assert.equal(staffLoginOtpActive(env), true);
    assert.equal(started.deliveryAccepted, true);
    assert.equal(started.sessionAllowed, false);
    assert.equal(started.reason, "resend");
    assert.equal(mock.calls.length, 1);
    const payload = JSON.parse(mock.calls[0].body);
    assert.equal(payload.to[0], "staff.qa@pronline.org");
    assert.equal(String(payload.text).includes("delivered"), false);
    const code = codeFromCall(mock.calls[0]);
    const verified = await completeStaffLoginChallenge(
      { organizationId: ORG, accountId: ACCOUNT, destination: "staff.qa@pronline.org", healthcareOrganizationId: CLINIC, attemptId: started.attemptId },
      code,
      env,
      service
    );
    assert.equal(verified.sessionComplete, true);
    const replay = await completeStaffLoginChallenge(
      { organizationId: ORG, accountId: ACCOUNT, destination: "staff.qa@pronline.org", healthcareOrganizationId: CLINIC, attemptId: started.attemptId },
      code,
      env,
      service
    );
    assert.equal(replay.sessionComplete, false);
  });

  it("withholds the session for a wrong code, expiry, another tenant, and a failed provider", async () => {
    const env = qaEnv();
    let now = Date.now();
    const mock = fetchMock(200, { id: "email_patient" });
    const service = serviceFor(env, mock, () => now);
    const patient = {
      organizationId: ORG,
      accountId: ACCOUNT,
      healthcareOrganizationId: CLINIC,
      clinicKey: "v13-d19-clinic-a",
      destination: "patient.qa@pronline.org",
    };
    const started = await beginPatientLoginChallenge(patient, env, service);
    assert.equal(patientLoginOtpActive(env), true);
    assert.equal(started.deliveryAccepted, true);
    assert.equal(started.sessionComplete, false);
    const code = codeFromCall(mock.calls[0]);
    const wrong = await completePatientLoginChallenge(patient, "000000", env, service);
    assert.equal(wrong.sessionComplete, false);
    const otherTenant = await completePatientLoginChallenge(
      { ...patient, organizationId: OTHER_ORG, attemptId: started.attemptId },
      code,
      env,
      service
    );
    assert.equal(otherTenant.sessionComplete, false);
    now += 6 * 60 * 1000;
    const expired = await completePatientLoginChallenge(
      { ...patient, attemptId: started.attemptId },
      code,
      env,
      service
    );
    assert.equal(expired.sessionComplete, false);

    const failed = fetchMock(503, { message: "unavailable" });
    const failedService = serviceFor(env, failed, () => Date.now());
    const denied = await beginMemberLoginChallenge(
      {
        organizationId: ORG,
        accountId: ACCOUNT,
        churchId: "church-a",
        memberId: "member-a",
        destination: "member.qa@pronline.org",
      },
      env,
      failedService
    );
    assert.equal(memberLoginOtpActive(env), true);
    assert.equal(denied.deliveryAccepted, false);
    assert.equal(denied.sessionAllowed, false);
    assert.equal(failed.calls.length > 0, true);

    const missing = qaEnv({ RESEND_API_KEY: "" });
    const missingService = serviceFor(missing, fetchMock(200, { id: "unused" }), () => Date.now());
    const missingSend = await beginStaffLoginChallenge(
      {
        organizationId: ORG,
        accountId: ACCOUNT,
        destination: "staff.qa@pronline.org",
        healthcareOrganizationId: CLINIC,
      },
      missing,
      missingService
    );
    assert.equal(staffLoginOtpActive(missing), true);
    assert.equal(missingSend.deliveryAccepted, false);
    assert.equal(missingSend.sessionComplete, false);
  });

  it("binds recovery for both products and lets only one concurrent verify win", async () => {
    const env = qaEnv();
    const now = Date.now();
    const mock = fetchMock(200, { id: "email_recovery" });
    const service = serviceFor(env, mock, () => now);
    const started = await beginEligibleRecoveryOtp(
      {
        workflow: "activeclinic.forgot_password",
        found: true,
        organizationId: ORG,
        accountId: ACCOUNT,
        identifier: "recover.qa@pronline.org",
        channel: "email",
        activation: "ACTIVE",
        service,
      },
      env
    );
    assert.equal(started.requireCode, true);
    assert.equal(started.reason, "resend");
    assert.equal(started.proceedWithLinkReset, false);
    const code = codeFromCall(mock.calls[0]);
    const [first, second] = await Promise.all([
      completeEligibleRecoveryOtp(
        {
          workflow: "activeclinic.forgot_password",
          organizationId: ORG,
          accountId: ACCOUNT,
          identifier: "recover.qa@pronline.org",
          channel: "email",
          attemptId: started.attemptId,
          code,
          activation: "ACTIVE",
          service,
        },
        env
      ),
      completeEligibleRecoveryOtp(
        {
          workflow: "blessboard.forgot_password",
          organizationId: ORG,
          accountId: ACCOUNT,
          identifier: "recover.qa@pronline.org",
          channel: "email",
          attemptId: started.attemptId,
          code,
          activation: "ACTIVE",
          service,
        },
        env
      ),
    ]);
    const wins = [first, second].filter((item) => item.gate && item.gate.sessionComplete === true);
    assert.equal(wins.length, 1);
    const member = await beginEligibleRecoveryOtp(
      {
        workflow: "blessboard.forgot_password",
        found: true,
        organizationId: ORG,
        accountId: ACCOUNT,
        identifier: "member.recover@pronline.org",
        channel: "email",
        activation: "ACTIVE",
        service,
      },
      env
    );
    assert.equal(member.reason, "resend");
    assert.equal(member.proceedWithLinkReset, false);
  });
});
