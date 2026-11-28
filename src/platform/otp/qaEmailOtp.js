"use strict";

/**
 * Explicit QA email OTP switch.
 * Inactive deployments keep password sign-in.
 * A production deployment identity cannot turn the switch on.
 * Provider acceptance is reason "resend". It is not mailbox receipt.
 */

const { resolveDeploymentProfileOrError } = require("../config/deploymentProfiles");
const { PUBLISHED_TESTING_PEPPER } = require("./otpEnvironment");

function text(value) {
  return String(value || "").trim();
}

function qaEmailOtpActive(env) {
  const source = env || {};
  if (text(source.GETPRO_OTP_QA_EMAIL).toUpperCase() !== "ACTIVE") return false;
  if (text(source.GETPRO_OTP_ACTIVATION).toUpperCase() !== "ACTIVE") return false;
  if (text(source.DEPLOYMENT_ENV).toLowerCase() !== "testing") return false;
  if (text(source.DATABASE_IDENTITY_ENV).toLowerCase() !== "testing") return false;
  if (text(source.PLATFORM_DEPLOYMENT_CODE).toLowerCase() !== "moovex-platform-testing") return false;
  const resolved = resolveDeploymentProfileOrError(source);
  if (resolved.ok && resolved.profile) {
    if (resolved.profile.deploymentEnvironment === "production") return false;
    if (resolved.profile.expectedDatabaseEnvironment === "production") return false;
  }
  if (text(source.GETPRO_OTP_EMAIL_DELIVERY) !== "owner-approved") return false;
  if (text(source.GETPRO_RESEND_SENDER_PROFILE).toLowerCase() !== "hosted-qa") return false;
  const domains = text(source.GETPRO_RESEND_VERIFIED_DOMAINS)
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  if (domains.length !== 1 || domains[0] !== "pronline.org") return false;
  if (text(source.GETPRO_OTP_SCHEMA_APPLIED) !== "048") return false;
  const pepper = text(source.GETPRO_OTP_PEPPER);
  const sessionSecret = text(source.SESSION_SECRET);
  if (pepper.length < 32 || pepper === PUBLISHED_TESTING_PEPPER) return false;
  if (sessionSecret && pepper === sessionSecret) return false;
  const provider = text(source.GETPRO_OTP_PROVIDER).toLowerCase();
  const emailProvider = text(source.GETPRO_OTP_EMAIL_PROVIDER).toLowerCase();
  if (provider !== "resend" && emailProvider !== "resend") return false;
  return true;
}

function resendProviderAccepted(reason) {
  return text(reason) === "resend";
}

function loopbackResendUrl(env) {
  if (!qaEmailOtpActive(env)) return "";
  const raw = text((env || {}).GETPRO_RESEND_API_BASE);
  if (!raw) return "";
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    return "";
  }
  if (parsed.protocol !== "http:") return "";
  if (parsed.hostname !== "127.0.0.1" && parsed.hostname !== "localhost") return "";
  return parsed.toString();
}

module.exports = {
  qaEmailOtpActive,
  resendProviderAccepted,
  loopbackResendUrl,
};
