const path = require("path");
const { defineConfig, devices } = require("@playwright/test");
const {
  assertV13BrowserHarness,
  buildLocalServerEnv,
  LOCAL_HOST_RESOLVER_ARG,
} = require("./tests/v13/helpers/v13BrowserIsolation");

/**
 * ActiveClinic browser config.
 * E2E_DATABASE_URL is required for V13 ActiveClinic browser tests and must be a disposable CI database.
 * The base URL is http://127.0.0.1 on port 4187, or another port in 4100-4999.
 * No web server is registered unless the local disposable-database guard accepts the environment.
 * This file does not start the server while it is being loaded without authorization.
 */

const harness = assertV13BrowserHarness(process.env, { fallbackPort: "4187" });
const port = harness.port;
const baseURL = harness.baseURL;
const runId = process.env.BLESSBOARD_E2E_RUN_ID || process.env.GETPRO_V13_CI_RUN_ID;
const recoverySelected = process.env.GETPRO_AC_RECOVERY_OTP_OBSERVER === "1";
const staffSelected = process.env.GETPRO_AC_STAFF_LOGIN_OTP_OBSERVER === "1";
const patientSelected = process.env.GETPRO_AC_PATIENT_LOGIN_OTP_OBSERVER === "1";
const cmsSelected = process.env.GETPRO_AC_CMS_RESPONSIVE === "1";
const resendSelected = process.env.GETPRO_OTP_QA_EMAIL === "ACTIVE";
const observerProvider = process.env.GETPRO_OTP_PROVIDER === "qa-observer";
const serverEnv = buildLocalServerEnv(process.env, harness);
delete serverEnv.GETPRO_OTP_ALLOW_FIXED_CODE;
delete serverEnv.GETPRO_OTP_QA_LIVE_DELIVERY;
delete serverEnv.RESEND_API_KEY;
delete serverEnv.GETPRO_OTP_ACTIVATION;
delete serverEnv.GETPRO_BB_LOGIN_OTP_OBSERVER;
delete serverEnv.GETPRO_AC_RECOVERY_OTP_OBSERVER;
delete serverEnv.GETPRO_AC_STAFF_LOGIN_OTP_OBSERVER;
delete serverEnv.GETPRO_AC_PATIENT_LOGIN_OTP_OBSERVER;
delete serverEnv.GETPRO_OTP_PROVIDER;
delete serverEnv.GETPRO_AC_CMS_RESPONSIVE;
if (recoverySelected) {
  serverEnv.GETPRO_OTP_PROVIDER = "qa-observer";
  serverEnv.GETPRO_AC_RECOVERY_OTP_OBSERVER = "1";
} else if (staffSelected) {
  serverEnv.GETPRO_AC_STAFF_LOGIN_OTP_OBSERVER = "1";
  if (observerProvider) serverEnv.GETPRO_OTP_PROVIDER = "qa-observer";
} else if (patientSelected) {
  serverEnv.GETPRO_AC_PATIENT_LOGIN_OTP_OBSERVER = "1";
  if (observerProvider) serverEnv.GETPRO_OTP_PROVIDER = "qa-observer";
} else if (cmsSelected) {
  serverEnv.GETPRO_AC_CMS_RESPONSIVE = "1";
} else if (resendSelected) {
  serverEnv.GETPRO_OTP_QA_EMAIL = "ACTIVE";
  serverEnv.GETPRO_OTP_ACTIVATION = "ACTIVE";
  serverEnv.GETPRO_OTP_PROVIDER = "resend";
  serverEnv.GETPRO_OTP_EMAIL_PROVIDER = "resend";
  serverEnv.GETPRO_OTP_EMAIL_DELIVERY = "owner-approved";
  serverEnv.GETPRO_RESEND_SENDER_PROFILE = "hosted-qa";
  serverEnv.GETPRO_RESEND_VERIFIED_DOMAINS = "pronline.org";
  serverEnv.GETPRO_OTP_SCHEMA_APPLIED = "048";
  serverEnv.GETPRO_OTP_PEPPER = "g339-pepper-value-that-is-at-least-32";
  serverEnv.RESEND_API_KEY = "re_test_key_not_a_secret";
  serverEnv.GETPRO_RESEND_API_BASE = "http://127.0.0.1:4401/emails";
}

function selectedSpec() {
  if (cmsSelected) return /v13-ac-cms-responsive\.spec\.js/;
  if (resendSelected && process.env.GETPRO_G339_FLOW === "patient") return /v13-ac-patient-login-otp\.spec\.js/;
  if (resendSelected && process.env.GETPRO_G339_FLOW === "recovery") return /v13-ac-email-otp\.spec\.js/;
  if (resendSelected) return /v13-ac-staff-login-otp\.spec\.js/;
  if (staffSelected && !observerProvider) return /v13-ac-staff-login-otp-closed\.spec\.js/;
  if (staffSelected) return /v13-ac-staff-login-otp\.spec\.js/;
  if (patientSelected && !observerProvider) return /v13-ac-patient-login-otp-closed\.spec\.js/;
  if (patientSelected) return /v13-ac-patient-login-otp\.spec\.js/;
  if (recoverySelected) return /v13-ac-email-otp\.spec\.js/;
  return /v13-ac-platform-qa\.spec\.js/;
}

module.exports = defineConfig({
  testDir: "./tests/e2e/v13",
  testMatch: selectedSpec(),
  outputDir: path.join(__dirname, "test-results", "v13-ac-platform"),
  timeout: patientSelected || cmsSelected || resendSelected ? 300_000 : recoverySelected || staffSelected ? 180_000 : 90_000,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: true,
  reporter: [["list"]],
  use: {
    baseURL,
    storageState: { cookies: [], origins: [] },
    ...devices["Desktop Chrome"],
    launchOptions: {
      args: [LOCAL_HOST_RESOLVER_ARG],
    },
    trace: "retain-on-failure",
    video: "off",
  },
  webServer: {
    command: "node scripts/ci/observe-v13-local-server.cjs",
    url: `${baseURL}/healthz`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      ...serverEnv,
      SESSION_SECRET: process.env.E2E_SESSION_SECRET || `v13-ac-qa-${runId}`,
      BLESSBOARD_E2E_RUN_ID: runId,
      GETPRO_REQUIRE_PLATFORM_CSRF: "1",
    },
  },
});
