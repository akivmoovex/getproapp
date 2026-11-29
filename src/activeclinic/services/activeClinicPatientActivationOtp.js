"use strict";

/**
 * Chart-first portal activation.
 * The account is created only after the code for the chart email is consumed.
 * The switch stays off unless the shared QA email contract is active.
 */

const crypto = require("crypto");
const { OTP_POLICY } = require("../../platform/otp/otpPolicy");
const { resolveOtpActivation } = require("../../platform/otp/otpActivation");
const { evaluateOtpSessionGate } = require("../../platform/otp/otpSessionGate");
const { qaEmailOtpActive, resendProviderAccepted } = require("../../platform/otp/qaEmailOtp");

const WORKFLOW = "activeclinic.patient_portal_activation";
const COOKIE = "ac_patient_activation_otp";
const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function activationOtpActive(env) {
  return qaEmailOtpActive(env);
}

function resolveActivationBinding(account) {
  const source = account || {};
  const organizationId = String(source.organizationId || "").trim();
  const patientId = String(source.patientId || "").trim();
  const healthcareOrganizationId = String(source.healthcareOrganizationId || "").trim();
  const clinicKey = String(source.clinicKey || "").trim();
  const destination = String(source.chartEmail || source.verifiedEmail || "").trim().toLowerCase();
  const phoneNormalized = String(source.phoneNormalized || "").trim();
  const firstName = String(source.firstName || "").trim();
  const lastName = String(source.lastName || "").trim();
  if (!UUID_RE.test(organizationId) || !UUID_RE.test(patientId) || !UUID_RE.test(healthcareOrganizationId)) {
    return { ok: false, reason: "binding" };
  }
  if (!/^[a-z0-9-]{2,80}$/.test(clinicKey) || !phoneNormalized || !firstName || !lastName) {
    return { ok: false, reason: "binding" };
  }
  if (!EMAIL_RE.test(destination)) return { ok: false, reason: "missing_verified_email" };
  return {
    ok: true,
    workflow: WORKFLOW,
    organizationId,
    accountId: patientId,
    patientId,
    healthcareOrganizationId,
    clinicKey,
    destination,
    phoneNormalized,
    firstName,
    lastName,
  };
}

function signingSecret(env) {
  const secret = String((env && env.SESSION_SECRET) || "").trim();
  return secret.length >= 32 ? secret : "";
}

function seal(payload, env) {
  const secret = signingSecret(env);
  if (!secret) return null;
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const mac = crypto.createHmac("sha256", secret).update(`ac-patient-activation-otp.${body}`).digest("base64url");
  return `${body}.${mac}`;
}

function openSeal(token, env) {
  const secret = signingSecret(env);
  const raw = String(token || "");
  const dot = raw.lastIndexOf(".");
  if (!secret || dot <= 0) return null;
  const body = raw.slice(0, dot);
  const mac = raw.slice(dot + 1);
  const expected = crypto.createHmac("sha256", secret).update(`ac-patient-activation-otp.${body}`).digest("base64url");
  const left = Buffer.from(mac);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !crypto.timingSafeEqual(left, right)) return null;
  let parsed;
  try {
    parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!parsed || parsed.workflow !== WORKFLOW || !parsed.attemptId) return null;
  if (!Number.isFinite(parsed.exp) || Date.now() > parsed.exp) return null;
  const binding = resolveActivationBinding(parsed);
  if (!binding.ok) return null;
  return { ...binding, attemptId: String(parsed.attemptId) };
}

function readCookie(header, name) {
  const parts = String(header || "").split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(`${name}=`)) return decodeURIComponent(trimmed.slice(name.length + 1));
  }
  return "";
}

function readPendingActivation(req, env) {
  return openSeal(readCookie(req && req.headers && req.headers.cookie, COOKIE), env);
}

function writePendingActivation(res, pending, env) {
  const token = seal(
    {
      workflow: WORKFLOW,
      attemptId: pending.attemptId,
      organizationId: pending.organizationId,
      patientId: pending.patientId,
      healthcareOrganizationId: pending.healthcareOrganizationId,
      clinicKey: pending.clinicKey,
      chartEmail: pending.destination,
      phoneNormalized: pending.phoneNormalized,
      firstName: pending.firstName,
      lastName: pending.lastName,
      exp: Date.now() + OTP_POLICY.ttlSeconds * 1000,
    },
    env
  );
  if (!token) return false;
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: String((env && env.NODE_ENV) || "") === "production",
    path: "/",
    maxAge: OTP_POLICY.ttlSeconds * 1000,
  });
  return true;
}

function clearPendingActivation(res) {
  res.clearCookie(COOKIE, { path: "/" });
}

function gateActivation(env) {
  if (activationOtpActive(env) && resolveOtpActivation(env, "ACTIVE").status === "ACTIVE") return "ACTIVE";
  return undefined;
}

function deliveryWasAccepted(started, env) {
  return Boolean(started && started.attemptId && resendProviderAccepted(started.reason) && qaEmailOtpActive(env));
}

async function beginActivationChallenge(binding, env, service) {
  const activation = gateActivation(env);
  if (!activation) {
    return { sessionAllowed: false, attemptId: null, reason: "delivery_not_activated", deliveryAccepted: false };
  }
  const gate = await evaluateOtpSessionGate(
    {
      workflow: WORKFLOW,
      organizationId: binding.organizationId,
      accountId: binding.accountId,
      identifier: binding.destination,
      channel: "email",
      accountResolved: true,
      context: WORKFLOW,
      ...(service ? { service } : {}),
      activation,
    },
    env
  );
  return { ...gate, deliveryAccepted: deliveryWasAccepted(gate, env) };
}

async function completeActivationChallenge(pending, code, env, service) {
  const activation = gateActivation(env);
  if (!activation) return { sessionComplete: false, reason: "delivery_not_activated" };
  return evaluateOtpSessionGate(
    {
      workflow: WORKFLOW,
      organizationId: pending.organizationId,
      accountId: pending.accountId,
      identifier: pending.destination,
      channel: "email",
      accountResolved: true,
      context: WORKFLOW,
      activation,
      ...(service ? { service } : {}),
      verification: {
        purpose: "account_activation",
        attemptId: pending.attemptId,
        code,
      },
    },
    env
  );
}

module.exports = {
  WORKFLOW,
  activationOtpActive,
  resolveActivationBinding,
  readPendingActivation,
  writePendingActivation,
  clearPendingActivation,
  beginActivationChallenge,
  completeActivationChallenge,
};
