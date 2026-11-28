"use strict";

/**
 * OTP email transport over the shared Resend adapter.
 * This sends a message. It does not store, expire, or verify a challenge.
 */

const { createResendAdapter } = require("./resendEmailAdapter");
const { resolveProductSender, senderProfile } = require("./resendSenderCatalog");
const { verificationTemplate } = require("./transactionalTemplates");
const { isProductionSignal } = require("../otp/otpEnvironment");
const { qaEmailOtpActive, loopbackResendUrl } = require("../otp/qaEmailOtp");
const { resolveOtpActivation } = require("../otp/otpActivation");
const {
  QA_SENDER_EMAIL,
  QA_HTTP_ATTEMPT_LIMIT,
  isLiveAttemptBudget,
  classifyQaRecipientAllowlist,
  qaRecipientAllowlist,
  assertQaRecipientMembership,
  evaluateQaLiveDelivery,
  evaluateQaLiveDeliveryConfiguration,
} = require("../otp/otpQaLiveDelivery");

const PRODUCT_LABEL = Object.freeze({
  blessboard: "BlessBoard",
  activeclinic: "ActiveClinic",
  pronline: "PROnline",
});

const CATALOG_PURPOSES = new Set(["login", "password_recovery"]);

function catalogEmailBlocker(source, input) {
  const env = source || {};
  const payload = input || {};
  if (String(env.NODE_ENV || "").trim().toLowerCase() === "production") {
    return testingHostProductionNodeBlocker(env, payload);
  }
  if (isProductionSignal(env)) return "production_environment";
  if (String(env.GETPRO_OTP_EMAIL_DELIVERY || "").trim() !== "owner-approved") {
    return "email_delivery_not_approved";
  }
  if (resolveOtpActivation(env).status !== "ACTIVE") return "otp_activation_blocked";
  const purpose = String(payload.purpose || "").trim().toLowerCase();
  if (!CATALOG_PURPOSES.has(purpose)) return "unauthorized_purpose";
  const pepper = String(env.GETPRO_OTP_PEPPER || "").trim();
  const sessionSecret = String(env.SESSION_SECRET || "").trim();
  if (pepper.length < 32 || (sessionSecret && pepper === sessionSecret)) return "otp_pepper_rejected";
  return null;
}

/**
 * Hostinger testing runs NODE_ENV=production. A send is allowed only for the
 * exact testing deployment, with every owner flag, the pronline.org QA sender,
 * one allowlisted recipient, and an operator attestation that migration 048
 * is already applied. A production deployment identity is refused.
 * This does not turn login OTP on by itself.
 */
function testingHostProductionNodeBlocker(env, input) {
  const deployment = String(env.DEPLOYMENT_ENV || "").trim().toLowerCase();
  const database = String(env.DATABASE_IDENTITY_ENV || "").trim().toLowerCase();
  const code = String(env.PLATFORM_DEPLOYMENT_CODE || "").trim().toLowerCase();
  if (deployment === "production" || database === "production") return "production_environment";
  if (deployment !== "testing" || database !== "testing") return "testing_environment_required";
  if (code !== "moovex-platform-testing") return "deployment_not_approved";
  if (String(env.GETPRO_RESEND_SENDER_PROFILE || "").trim().toLowerCase() !== "hosted-qa") {
    return "sender_profile_not_approved";
  }
  const domains = String(env.GETPRO_RESEND_VERIFIED_DOMAINS || "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  if (domains.length !== 1 || domains[0] !== "pronline.org") return "verified_domain_not_exact";
  if (String(env.GETPRO_OTP_EMAIL_DELIVERY || "").trim() !== "owner-approved") {
    return "email_delivery_not_approved";
  }
  if (String(env.GETPRO_OTP_ACTIVATION || "").trim().toUpperCase() !== "ACTIVE") {
    return "otp_activation_blocked";
  }
  if (String(env.GETPRO_OTP_SCHEMA_APPLIED || "").trim() !== "048") return "otp_schema_not_applied";
  const purpose = String((input && input.purpose) || "").trim().toLowerCase();
  if (!CATALOG_PURPOSES.has(purpose)) return "unauthorized_purpose";
  const membership = assertQaRecipientMembership(env, input && input.destination);
  if (!membership.ok) return membership.reason;
  const pepper = String(env.GETPRO_OTP_PEPPER || "").trim();
  const sessionSecret = String(env.SESSION_SECRET || "").trim();
  if (
    pepper.length < 32 ||
    pepper === "g187-published-test-pepper-not-secret" ||
    (sessionSecret && pepper === sessionSecret)
  ) {
    return "otp_pepper_rejected";
  }
  if (!String(env.RESEND_API_KEY || "").trim()) return "missing_api_key";
  return null;
}

async function sendCatalogEmail(source, options, input, key, routed) {
  const blocker = catalogEmailBlocker(source, input);
  if (blocker) return { ok: false, reason: blocker, retryable: false };
  const impl = options.fetchImpl || globalThis.fetch;
  if (typeof impl !== "function") {
    return { ok: false, reason: "provider_unavailable", retryable: false };
  }
  const label = PRODUCT_LABEL[routed.product] || "GetPro";
  const branded = verificationTemplate(label, input.text);
  const adapter = createResendAdapter({
    id: `otp_resend_${routed.product}`,
    apiKey: String(source.RESEND_API_KEY || "").trim(),
    from: routed.fromHeader,
    fetchImpl: impl,
    maxAttempts: 1,
    enforceApprovedSender: true,
    verifiedDomains: [routed.sender.domain],
    emailsUrl: loopbackResendUrl(source),
    log: options.log,
  });
  let result;
  try {
    result = await adapter.send({
      recipient: input.destination,
      subject: branded.subject,
      text: branded.text,
      html: branded.html,
      templateKey: branded.templateKey,
      idempotencyKey: key,
    });
  } catch (err) {
    const timeout = err && (err.name === "TimeoutError" || err.name === "AbortError" || err.code === "timeout");
    return { ok: false, reason: timeout ? "timeout" : "provider_unavailable", retryable: true };
  }
  if (result && result.accepted === true && key) {
    return {
      ok: true,
      reason: result.duplicate === true ? "duplicate_suppressed" : "resend",
      retryable: false,
      acceptedByProvider: true,
      delivered: false,
      attempts: result.attempts,
    };
  }
  const code = (result && result.providerCode) || "delivery_failed";
  const retryable = code === "rate_limited" || code === "timeout" || code === "provider_unavailable";
  return {
    ok: false,
    reason: code,
    retryable,
    delivered: false,
    attempts: result && result.attempts,
  };
}

function assertQaRecipientAllowed(env, destination) {
  const profile = senderProfile(env);
  if (profile !== "hosted-qa") return { ok: true, reason: "production_profile" };
  if (qaEmailOtpActive(env) && String((env || {}).NODE_ENV || "").trim().toLowerCase() !== "production") {
    return { ok: true, reason: "qa_email_bound_identity" };
  }
  return assertQaRecipientMembership(env, destination);
}

/**
 * Fail-closed Resend OTP preflight. Does not call the network and does not
 * invent dashboard verification — only reports configured allowlist state.
 */
function diagnoseResendOtpTransport(env, productCode, deps) {
  const source = env || {};
  const options = deps || {};
  const routed = resolveProductSender(productCode, source);
  const apiKeyConfigured = Boolean(String(source.RESEND_API_KEY || "").trim());
  const profile = senderProfile(source);
  const recipients = classifyQaRecipientAllowlist(source);
  const qaAllowlistConfigured = recipients.ok === true;
  const blockers = [];
  if (!routed.ok) blockers.push(routed.reason || "sender_not_ready");
  if (!apiKeyConfigured) blockers.push("missing_api_key");
  const localQaEmail =
    qaEmailOtpActive(source) && String(source.NODE_ENV || "").trim().toLowerCase() !== "production";
  if (profile === "hosted-qa" && !recipients.ok && !localQaEmail) blockers.push(recipients.reason);
  const live = evaluateQaLiveDeliveryConfiguration(source, {
    productCode,
    destination: options.destination,
    databaseIdentity: options.databaseIdentity,
    providerRequestsUsed: options.providerRequestsUsed,
  });
  return Object.freeze({
    ok: blockers.length === 0,
    productCode: routed.product || String(productCode || "").trim().toLowerCase() || "missing",
    apiKeyConfigured,
    senderOk: routed.ok === true,
    senderReason: routed.reason || "unknown",
    senderProfile: routed.profile || profile,
    senderDomain: routed.sender ? routed.sender.domain : null,
    qaRecipientAllowlistConfigured: qaAllowlistConfigured,
    blockers: Object.freeze(blockers),
    liveSendAuthorized: live.authorized === true,
  });
}

function createResendOtpEmailTransport(env, deps) {
  const source = env || {};
  const options = deps || {};
  const sent = new Set();
  return async function sendResendOtp(payload) {
    const input = payload || {};
    const key = input.idempotencyKey ? String(input.idempotencyKey).slice(0, 256) : "";
    if (key && sent.has(key)) {
      return { ok: true, reason: "duplicate_suppressed", retryable: false };
    }
    const preflight = diagnoseResendOtpTransport(source, input.productCode);
    if (!preflight.ok) {
      return {
        ok: false,
        reason: preflight.blockers[0] || "resend_preflight_failed",
        retryable: false,
        diagnostic: {
          apiKeyConfigured: preflight.apiKeyConfigured,
          senderReason: preflight.senderReason,
          senderDomain: preflight.senderDomain,
        },
      };
    }
    const routed = resolveProductSender(input.productCode, source);
    if (!routed.ok) {
      return { ok: false, reason: routed.reason, retryable: false };
    }
    const apiKey = String(source.RESEND_API_KEY || "").trim();
    if (!apiKey) return { ok: false, reason: "missing_api_key", retryable: false };
    const recipientGate = assertQaRecipientAllowed(source, input.destination);
    if (!recipientGate.ok) {
      return { ok: false, reason: recipientGate.reason, retryable: false };
    }
    const ownerApproved = String(source.GETPRO_OTP_EMAIL_DELIVERY || "").trim() === "owner-approved";
    const productionNode = String(source.NODE_ENV || "").trim().toLowerCase() === "production";
    if (ownerApproved && (senderProfile(source) !== "hosted-qa" || productionNode || qaEmailOtpActive(source))) {
      const catalog = await sendCatalogEmail(source, options, input, key, routed);
      if (catalog.ok === true && key) sent.add(key);
      return catalog;
    }
    const decision = await evaluateQaLiveDelivery(source, {
      productCode: input.productCode,
      destination: input.destination,
      purpose: input.purpose,
      databaseIdentityProbe: options.databaseIdentityProbe,
      attemptBudgetStore: options.attemptBudgetStore,
    });
    if (decision.authorized !== true) {
      return {
        ok: false,
        reason: decision.reasons[0] || "qa_live_delivery_not_authorized",
        retryable: false,
      };
    }
    if (!routed.sender || routed.sender.email !== QA_SENDER_EMAIL) {
      return { ok: false, reason: "sender_not_approved", retryable: false };
    }
    const store = options.attemptBudgetStore;
    if (!store || typeof store.tryReserve !== "function") {
      return { ok: false, reason: "provider_budget_missing", retryable: false };
    }
    if (!isLiveAttemptBudget(store)) {
      let reason = "provider_budget_not_durable";
      if (store.backend === "exclusive-slot-file" && typeof store.snapshot === "function") {
        try {
          const snap = store.snapshot();
          if (snap && snap.reason) reason = snap.reason;
        } catch {
          reason = "budget_storage_unavailable";
        }
      }
      return { ok: false, reason, retryable: false };
    }
    if (typeof store.snapshot === "function") {
      let snap = null;
      try {
        snap = store.snapshot();
      } catch {
        snap = { reason: "budget_storage_unavailable" };
      }
      if (!snap || snap.reason || Number(snap.used) >= QA_HTTP_ATTEMPT_LIMIT) {
        return {
          ok: false,
          reason: (snap && snap.reason) || "provider_budget_exhausted",
          retryable: false,
        };
      }
    }
    const impl = options.fetchImpl || globalThis.fetch;
    const fetchImpl = async (url, init) => {
      let reserved = null;
      try {
        reserved = store.tryReserve();
      } catch {
        reserved = { ok: false, reason: "budget_storage_unavailable" };
      }
      if (!reserved || reserved.ok !== true || reserved.confirmed === false) {
        const error = new Error((reserved && reserved.reason) || "provider_budget_exhausted");
        error.code = "provider_budget_exhausted";
        throw error;
      }
      if (typeof impl !== "function") {
        const error = new Error("provider_unavailable");
        error.code = "provider_unavailable";
        throw error;
      }
      return impl(url, init);
    };
    const maxAttempts = QA_HTTP_ATTEMPT_LIMIT;
    const label = PRODUCT_LABEL[routed.product] || "GetPro";
    const branded = verificationTemplate(label, input.text);
    const adapter = createResendAdapter({
      id: `otp_resend_${routed.product}`,
      apiKey,
      from: routed.fromHeader,
      fetchImpl,
      maxAttempts,
      enforceApprovedSender: true,
      verifiedDomains: [routed.sender.domain],
      log: options.log,
    });
    const result = await adapter.send({
      recipient: input.destination,
      subject: branded.subject,
      text: branded.text,
      html: branded.html,
      templateKey: branded.templateKey,
      idempotencyKey: key,
    });
    if (result && result.accepted === true && key) sent.add(key);
    const retryable =
      result &&
      (result.providerCode === "rate_limited" ||
        result.providerCode === "timeout" ||
        result.providerCode === "provider_unavailable");
    return {
      ok: Boolean(result && result.accepted === true),
      reason: (result && result.providerCode) || "delivery_failed",
      retryable: Boolean(retryable) && result.providerCode !== "retry_exhausted",
      attempts: result && result.attempts,
    };
  };
}

module.exports = {
  createResendOtpEmailTransport,
  diagnoseResendOtpTransport,
  assertQaRecipientAllowed,
  qaRecipientAllowlist,
};
