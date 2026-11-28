"use strict";

/**
 * Public forgot-password / reset-password routes for BlessBoard V5.
 *
 * Reset token may be supplied as:
 *   - /reset-password?token=...
 *   - /reset-password/:token
 * Email delivery is only required for forgot-password outbound mail;
 * GET/POST reset consume a token without needing the email adapter.
 */

const express = require("express");
const {
  CSRF_FIELD,
  validateCsrf,
  issueCsrfToken,
  setCsrfCookie,
} = require("../../platform/http/v5Csrf");
const { getApexOrigin } = require("./tenantLoginHelpers");
const { renderV5Ejs } = require("./v5EjsTemplateCache");
const {
  requestPasswordReset,
  completePasswordReset,
  inspectPasswordResetToken,
  STATUS,
  NEUTRAL_MESSAGE,
} = require("../services/passwordResetService");
const { getPlatformDeploymentCode } = require("../../platform/config/platformDeploymentCode");
const {
  resolveBlessBoardFormPhone,
  blessBoardPhoneFieldLocals,
} = require("../services/resolveBlessBoardFormPhone");
const authRepo = require("../repositories/blessBoardAuthRepository");
const { qaEmailOtpActive, resendProviderAccepted } = require("../../platform/otp/qaEmailOtp");

function recoveryActivation(env) {
  return qaEmailOtpActive(env) ? "ACTIVE" : undefined;
}

function recoveryAccepted(reason, env) {
  if (reason === "qa_observer_accepted" || reason === "fake_accepted") return true;
  return resendProviderAccepted(reason) && qaEmailOtpActive(env);
}

function clientIp(req) {
  const xf = req && req.headers && req.headers["x-forwarded-for"];
  if (xf) return String(xf).split(",")[0].trim();
  return (req && req.ip) || "";
}

function createPasswordResetRouter(opts) {
  const getPool = opts.getPool;
  const env = opts.env || process.env;
  const isApexHost = opts.isApexHost;
  const isProduction = String(env.NODE_ENV || "").toLowerCase() === "production";
  const router = express.Router();

  function requireApex(req, res, next) {
    if (typeof isApexHost === "function" && !isApexHost(req)) {
      return res.status(404).type("text").send("Not found");
    }
    return next();
  }

  function issueCsrf(req, res) {
    const csrfToken = issueCsrfToken(env);
    setCsrfCookie(res, csrfToken, { secure: isProduction, env, req });
    return csrfToken;
  }

  function forgotLocals(req, res, extra) {
    const phoneLocals = blessBoardPhoneFieldLocals({
      env,
      selectedCountry: extra && extra.phoneCountryValue,
      nationalValue: extra && extra.phoneNationalValue,
    });
    return {
      csrfToken: issueCsrf(req, res),
      message: null,
      error: null,
      emailValue: "",
      phoneCountryValue: "",
      phoneNationalValue: "",
      loginHref: "/login",
      ...phoneLocals,
      defaultPhoneCountry: phoneLocals.defaultCountry || "ZM",
      ...(extra || {}),
    };
  }

  function resolveResetToken(req) {
    const fromBody = req.body && req.body.token != null ? String(req.body.token).trim() : "";
    if (fromBody) return fromBody;
    const fromQuery = req.query && req.query.token != null ? String(req.query.token).trim() : "";
    if (fromQuery) return fromQuery;
    const fromParams = req.params && req.params.token != null ? String(req.params.token).trim() : "";
    return fromParams;
  }

  async function renderResetGet(req, res, token) {
    const csrfToken = issueCsrf(req, res);
    const inspection = await inspectPasswordResetToken(getPool(), token);
    const html = renderV5Ejs("apex/reset-password.ejs", {
      csrfToken,
      token: inspection.ok ? token : "",
      tokenValid: Boolean(inspection.ok),
      tokenStatus: inspection.status,
      error: null,
      message: null,
      loginHref: "/login",
      forgotHref: "/forgot-password",
    });
    return res.status(inspection.ok ? 200 : 400).type("html").send(html);
  }

  async function handleResetPost(req, res) {
    const submitted = req.body && req.body[CSRF_FIELD];
    const token = resolveResetToken(req);
    if (!validateCsrf(req, submitted, env)) {
      const csrfToken = issueCsrf(req, res);
      const html = renderV5Ejs("apex/reset-password.ejs", {
        csrfToken,
        token,
        tokenValid: true,
        tokenStatus: STATUS.OK,
        error: "Your session expired. Please try again.",
        message: null,
        loginHref: "/login",
        forgotHref: "/forgot-password",
      });
      return res.status(403).type("html").send(html);
    }

    const result = await completePasswordReset(getPool(), {
      token,
      password: req.body && req.body.password,
      passwordConfirm: req.body && req.body.password_confirm,
      env,
      deploymentCode: (getPlatformDeploymentCode(env).ok
        ? getPlatformDeploymentCode(env).code
        : null),
    });

    if (result.ok) {
      return res.redirect(303, "/login?reset=1");
    }

    let error = "Unable to reset password. Request a new link.";
    if (result.status === STATUS.WEAK_PASSWORD) {
      error = "Password must be between 10 and 200 characters.";
    } else if (result.status === STATUS.MISMATCH) {
      error = "Password confirmation does not match.";
    } else if (result.status === STATUS.EXPIRED) {
      error = "This reset link has expired. Request a new link.";
    } else if (result.status === STATUS.CONSUMED) {
      error = "This reset link was already used. Request a new link.";
    }

    const csrfToken = issueCsrf(req, res);
    const tokenStillValid = !(
      result.status === STATUS.INVALID_TOKEN ||
      result.status === STATUS.CONSUMED ||
      result.status === STATUS.EXPIRED
    );
    const html = renderV5Ejs("apex/reset-password.ejs", {
      csrfToken,
      token: tokenStillValid ? token : "",
      tokenValid: tokenStillValid,
      tokenStatus: result.status,
      error,
      message: null,
      loginHref: "/login",
      forgotHref: "/forgot-password",
    });
    return res.status(400).type("html").send(html);
  }

  router.get("/forgot-password", requireApex, (req, res) => {
    const html = renderV5Ejs("apex/forgot-password.ejs", forgotLocals(req, res, {}));
    res.status(200).type("html").send(html);
  });

  router.post("/forgot-password", requireApex, async (req, res) => {
    const submitted = req.body && req.body[CSRF_FIELD];
    const phoneResolved = resolveBlessBoardFormPhone(req.body, {
      required: false,
      env,
      allowLegacyPhone: false,
    });
    const emailRaw = String((req.body && req.body.email) || "").trim();
    if (!validateCsrf(req, submitted, env)) {
      const html = renderV5Ejs(
        "apex/forgot-password.ejs",
        forgotLocals(req, res, {
          error: "Your session expired. Please try again.",
          emailValue: emailRaw,
          phoneCountryValue: phoneResolved.fields.phoneCountry,
          phoneNationalValue: phoneResolved.fields.phoneNational,
        })
      );
      return res.status(403).type("html").send(html);
    }

    let emailForReset = emailRaw;
    let resolvedUser = null;
    // Phone-first: resolve account by phone, then deliver reset via email when present.
    // Apex staff recovery does not send SMS for OTP; email channel is used when present.
    if (!emailForReset && phoneResolved.e164) {
      try {
        const byPhone = await authRepo.findUserByPhone(
          getPool(),
          phoneResolved.e164
        );
        if (byPhone && (byPhone.email_normalized || byPhone.email_display)) {
          emailForReset = byPhone.email_normalized || byPhone.email_display;
          resolvedUser = byPhone;
        }
      } catch (_err) {
        /* enumeration-safe: fall through to neutral message */
      }
    } else if (emailForReset) {
      try {
        resolvedUser = await authRepo.findUserByEmail(
          getPool(),
          String(emailForReset).trim().toLowerCase()
        );
      } catch (_err) {
        resolvedUser = null;
      }
    }

    const {
      beginEligibleRecoveryOtp,
    } = require("../../platform/otp/otpPasswordRecoveryBridge");
    let organizationId = null;
    if (resolvedUser && resolvedUser.id) {
      try {
        organizationId = await authRepo.findAuditOrganizationIdForUser(
          getPool(),
          resolvedUser.id
        );
      } catch (_err) {
        organizationId = null;
      }
    }
    const otpGate = await beginEligibleRecoveryOtp(
      {
        workflow: "blessboard.forgot_password",
        env,
        found: Boolean(resolvedUser && resolvedUser.id && organizationId && emailForReset),
        organizationId,
        accountId: resolvedUser && resolvedUser.id,
        identifier: emailForReset || emailRaw || phoneResolved.e164 || null,
        channel: "email",
        activation: recoveryActivation(env),
      },
      env
    );
    if (otpGate.requireCode && !recoveryAccepted(otpGate.reason, env)) {
      const html = renderV5Ejs(
        "apex/forgot-password.ejs",
        forgotLocals(req, res, {
          error: "A verification code could not be sent. Try again shortly.",
          emailValue: emailForReset || emailRaw,
        })
      );
      return res.status(503).type("html").send(html);
    }
    if (otpGate.requireCode) {
      const html = renderV5Ejs(
        "apex/forgot-password.ejs",
        forgotLocals(req, res, {
          error: "Enter the verification code sent to your email.",
          emailValue: emailForReset || emailRaw,
          otpRequired: true,
          otpAttemptId: otpGate.attemptId || null,
          otpReason: otpGate.reason || "otp_required",
          otpAccountId: resolvedUser && resolvedUser.id,
          otpOrganizationId: organizationId,
        })
      );
      return res.status(401).type("html").send(html);
    }

    if (emailForReset) {
      await requestPasswordReset(getPool(), {
        email: emailForReset,
        requestIp: clientIp(req),
        env,
        publicBaseUrl: getApexOrigin(env, req.hostname),
        source: "public_forgot_password",
      });
    }

    const html = renderV5Ejs(
      "apex/forgot-password.ejs",
      forgotLocals(req, res, {
        message: NEUTRAL_MESSAGE,
        emailValue: "",
        phoneCountryValue: "",
        phoneNationalValue: "",
      })
    );
    return res.status(200).type("html").send(html);
  });

  router.post("/forgot-password/otp-verify", requireApex, async (req, res) => {
    const submitted = req.body && req.body[CSRF_FIELD];
    if (!validateCsrf(req, submitted, env)) {
      const html = renderV5Ejs(
        "apex/forgot-password.ejs",
        forgotLocals(req, res, {
          error: "Your session expired. Please try again.",
          otpRequired: true,
          otpAttemptId: req.body && req.body.otp_attempt_id,
        })
      );
      return res.status(403).type("html").send(html);
    }
    const {
      completeEligibleRecoveryOtp,
    } = require("../../platform/otp/otpPasswordRecoveryBridge");
    const emailForReset = String((req.body && req.body.email) || "").trim();
    const completed = await completeEligibleRecoveryOtp(
      {
        workflow: "blessboard.forgot_password",
        env,
        organizationId: req.body && req.body.otp_organization_id,
        accountId: req.body && req.body.otp_account_id,
        identifier: emailForReset,
        channel: "email",
        attemptId: req.body && req.body.otp_attempt_id,
        code: req.body && req.body.otp_code,
        activation: recoveryActivation(env),
      },
      env
    );
    if (!completed.proceedWithLinkReset || completed.gate.sessionComplete !== true) {
      const html = renderV5Ejs(
        "apex/forgot-password.ejs",
        forgotLocals(req, res, {
          error: "Verification failed. Request a new code.",
          emailValue: emailForReset,
          otpRequired: true,
          otpAttemptId: req.body && req.body.otp_attempt_id,
          otpAccountId: req.body && req.body.otp_account_id,
          otpOrganizationId: req.body && req.body.otp_organization_id,
        })
      );
      return res.status(401).type("html").send(html);
    }
    if (emailForReset) {
      await requestPasswordReset(getPool(), {
        email: emailForReset,
        requestIp: clientIp(req),
        env,
        publicBaseUrl: getApexOrigin(env, req.hostname),
        source: "public_forgot_password_otp",
      });
    }
    const html = renderV5Ejs(
      "apex/forgot-password.ejs",
      forgotLocals(req, res, {
        message: NEUTRAL_MESSAGE,
        emailValue: "",
      })
    );
    return res.status(200).type("html").send(html);
  });

  router.get("/reset-password", requireApex, async (req, res) => {
    const token = resolveResetToken(req);
    return renderResetGet(req, res, token);
  });

  router.get("/reset-password/:token", requireApex, async (req, res) => {
    const token = resolveResetToken(req);
    return renderResetGet(req, res, token);
  });

  router.post("/reset-password", requireApex, handleResetPost);
  router.post("/reset-password/:token", requireApex, handleResetPost);

  return router;
}

module.exports = {
  createPasswordResetRouter,
};
