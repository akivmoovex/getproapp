"use strict";

/**
 * ActiveClinic public account lifecycle routes: activate, forgot/reset password.
 * Views: AC-V6-S01 shared auth layout (lifecycle screens are STITCH_GAP).
 */

const rateLimit = require("express-rate-limit");
const crypto = require("crypto");

const {
  issueCsrfToken,
  setCsrfCookie,
  validateCsrf,
  CSRF_FIELD,
} = require("../../platform/http/v5Csrf");
const { getPlatformDeploymentCode } = require("../../platform/config/platformDeploymentCode");
const {
  previewActivationToken,
  activateActiveClinicStaff,
  RESULT: ACT_RESULT,
} = require("../services/activateActiveClinicStaff");
const {
  requestActiveClinicPasswordReset,
  previewResetToken,
  completeActiveClinicPasswordReset,
  peekEligibleActiveClinicPasswordReset,
  RESULT: RESET_RESULT,
  NEUTRAL_MESSAGE,
} = require("../services/activeClinicPasswordRecoveryService");
const {
  acRecoveryOtpObserverAuthorized,
} = require("../../platform/otp/otpQaLoginObserver");
const { qaEmailOtpActive, resendProviderAccepted } = require("../../platform/otp/qaEmailOtp");

function recoveryActivation(env) {
  return acRecoveryOtpObserverAuthorized(env) || qaEmailOtpActive(env) ? "ACTIVE" : undefined;
}

function recoveryAccepted(reason, env) {
  if (reason === "qa_observer_accepted" || reason === "fake_accepted") return true;
  return resendProviderAccepted(reason) && qaEmailOtpActive(env);
}
const { PASSWORD_MIN } = require("../../platform/services/platformIdentityCredentialService");
const {
  renderActivatePage,
  renderForgotPage,
  renderForgotCheckPage,
  renderResetPage,
  renderResetSuccessPage,
} = require("./renderActiveClinicAuth");

function sha256Hex(value) {
  return crypto.createHash("sha256").update(String(value)).digest("hex");
}

function clientIp(req) {
  return String(
    (req.headers && req.headers["x-forwarded-for"]) ||
      req.ip ||
      (req.socket && req.socket.remoteAddress) ||
      ""
  )
    .split(",")[0]
    .trim();
}

function tokenStateMessage(code) {
  if (code === ACT_RESULT.EXPIRED || code === RESET_RESULT.EXPIRED) {
    return "This link has expired. Ask your administrator for a new link.";
  }
  if (code === ACT_RESULT.REVOKED || code === RESET_RESULT.REVOKED) {
    return "This link has been revoked. Ask your administrator for a new link.";
  }
  if (code === ACT_RESULT.CONSUMED || code === RESET_RESULT.CONSUMED) {
    return "This link has already been used.";
  }
  return "This link is not valid.";
}

function registerActiveClinicLifecycleRoutes(app, deps) {
  const getPool = deps.getPool;
  const env = deps.env;
  const isProduction = deps.isProduction;

  function issuePageCsrf(res) {
    const token = issueCsrfToken(env);
    setCsrfCookie(res, token, { secure: isProduction, env });
    return token;
  }

  const forgotLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: String(env.NODE_ENV || "") === "test" ? 1000 : 20,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => sha256Hex(`${clientIp(req)}`),
    handler: (req, res) => {
      return res.redirect(303, "/forgot-password/check");
    },
  });

  app.get("/activate/:token", async (req, res, next) => {
    try {
      const deployment = getPlatformDeploymentCode(env);
      const csrfToken = issuePageCsrf(res);
      const preview = await previewActivationToken(getPool(), {
        rawToken: req.params.token,
        deploymentCode: deployment.ok ? deployment.code : null,
      });
      if (!preview.ok) {
        return res
          .status(400)
          .type("html")
          .send(
            renderActivatePage({
              csrfToken,
              token: req.params.token,
              preview: null,
              stateCode: preview.code,
              error: tokenStateMessage(preview.code),
            })
          );
      }
      return res.status(200).type("html").send(
        renderActivatePage({
          csrfToken,
          token: req.params.token,
          preview: preview.preview,
          error: null,
        })
      );
    } catch (err) {
      return next(err);
    }
  });

  app.post("/activate/:token", async (req, res, next) => {
    try {
      const csrfToken = issuePageCsrf(res);
      if (!validateCsrf(req, req.body && req.body[CSRF_FIELD], env)) {
        return res.status(403).type("html").send(
          renderActivatePage({
            csrfToken,
            token: req.params.token,
            preview: null,
            error: "Your session expired. Please try again.",
          })
        );
      }
      const deployment = getPlatformDeploymentCode(env);
      if (!deployment.ok) {
        return res.status(503).type("html").send("Deployment unavailable");
      }
      const result = await activateActiveClinicStaff(getPool(), {
        rawToken: req.params.token,
        password: req.body && req.body.password,
        passwordConfirm: req.body && req.body.password_confirm,
        deploymentCode: deployment.code,
      });
      if (!result.ok) {
        const preview = await previewActivationToken(getPool(), {
          rawToken: req.params.token,
          deploymentCode: deployment.code,
        });
        const error =
          result.code === ACT_RESULT.WEAK_PASSWORD
            ? `Password must be at least ${PASSWORD_MIN} characters.`
            : result.code === ACT_RESULT.MISMATCH
              ? "Password and confirmation do not match."
              : tokenStateMessage(result.code);
        return res.status(400).type("html").send(
          renderActivatePage({
            csrfToken,
            token: req.params.token,
            preview: preview.ok ? preview.preview : null,
            error,
          })
        );
      }
      return res.redirect(303, result.redirectTo || "/login?activated=1");
    } catch (err) {
      return next(err);
    }
  });

  app.get("/forgot-password", (req, res) => {
    const csrfToken = issuePageCsrf(res);
    return res.status(200).type("html").send(
      renderForgotPage({ csrfToken, message: null, error: null })
    );
  });

  app.get("/forgot-password/check", (_req, res) => {
    return res.status(200).type("html").send(
      renderForgotCheckPage({ message: NEUTRAL_MESSAGE })
    );
  });

  app.post("/forgot-password", forgotLimiter, async (req, res, next) => {
    try {
      const csrfToken = issuePageCsrf(res);
      if (!validateCsrf(req, req.body && req.body[CSRF_FIELD], env)) {
        return res.status(403).type("html").send(
          renderForgotPage({
            csrfToken,
            message: null,
            error: "Your session expired. Please try again.",
            identifier: req.body && req.body.identifier,
            phoneCountry: req.body && req.body.phone_country,
          })
        );
      }
      const {
        beginEligibleRecoveryOtp,
      } = require("../../platform/otp/otpPasswordRecoveryBridge");
      const identifier = req.body && req.body.identifier;
      const peek = await peekEligibleActiveClinicPasswordReset(getPool(), {
        identifier,
        country: req.body && req.body.phone_country,
      });
      const otpGate = await beginEligibleRecoveryOtp(
        {
          workflow: "activeclinic.forgot_password",
          env,
          found: Boolean(peek && peek.found),
          organizationId: peek && peek.organizationId,
          accountId: peek && peek.accountId,
          identifier: (peek && peek.normalized) || identifier,
          channel: peek && peek.kind === "phone" ? "sms" : "email",
          activation: recoveryActivation(env),
        },
        env
      );
      if (otpGate.requireCode && !recoveryAccepted(otpGate.reason, env)) {
        return res.status(503).type("html").send(
          renderForgotPage({
            csrfToken,
            message: null,
            error: "A verification code could not be sent. Try again shortly.",
            identifier,
            phoneCountry: req.body && req.body.phone_country,
          })
        );
      }
      if (otpGate.requireCode) {
        return res.status(401).type("html").send(
          renderForgotPage({
            csrfToken,
            message: null,
            error: "Enter the verification code sent to your email.",
            identifier,
            phoneCountry: req.body && req.body.phone_country,
            otpRequired: true,
            otpAttemptId: otpGate.attemptId || null,
            otpReason: otpGate.reason || "otp_required",
            otpAccountId: peek && peek.accountId,
            otpOrganizationId: peek && peek.organizationId,
          })
        );
      }
      const deployment = getPlatformDeploymentCode(env);
      await requestActiveClinicPasswordReset(getPool(), {
        identifier,
        country: req.body && req.body.phone_country,
        deploymentCode: deployment.ok ? deployment.code : CODE_FALLBACK(),
        requestIp: clientIp(req),
        requestId: req.requestId || req.id || null,
        env,
      });
      return res.redirect(303, "/forgot-password/check");
    } catch (err) {
      return next(err);
    }
  });

  app.post("/forgot-password/otp-verify", forgotLimiter, async (req, res, next) => {
    try {
      const csrfToken = issuePageCsrf(res);
      if (!validateCsrf(req, req.body && req.body[CSRF_FIELD], env)) {
        return res.status(403).type("html").send(
          renderForgotPage({
            csrfToken,
            message: null,
            error: "Your session expired. Please try again.",
            otpRequired: true,
            otpAttemptId: req.body && req.body.otp_attempt_id,
          })
        );
      }
      const {
        completeEligibleRecoveryOtp,
      } = require("../../platform/otp/otpPasswordRecoveryBridge");
      const completed = await completeEligibleRecoveryOtp(
        {
          workflow: "activeclinic.forgot_password",
          env,
          organizationId: req.body && req.body.otp_organization_id,
          accountId: req.body && req.body.otp_account_id,
          identifier: req.body && req.body.identifier,
          channel: "email",
          attemptId: req.body && req.body.otp_attempt_id,
          code: req.body && req.body.otp_code,
          activation: recoveryActivation(env),
        },
        env
      );
      if (!completed.proceedWithLinkReset || completed.gate.sessionComplete !== true) {
        return res.status(401).type("html").send(
          renderForgotPage({
            csrfToken,
            message: null,
            error: "Verification failed. Request a new code.",
            identifier: req.body && req.body.identifier,
            otpRequired: true,
            otpAttemptId: req.body && req.body.otp_attempt_id,
            otpReason: (completed.gate && completed.gate.reason) || "otp_failed",
            otpAccountId: req.body && req.body.otp_account_id,
            otpOrganizationId: req.body && req.body.otp_organization_id,
          })
        );
      }
      const deployment = getPlatformDeploymentCode(env);
      await requestActiveClinicPasswordReset(getPool(), {
        identifier: req.body && req.body.identifier,
        deploymentCode: deployment.ok ? deployment.code : CODE_FALLBACK(),
        requestIp: clientIp(req),
        requestId: req.requestId || req.id || null,
        env,
      });
      return res.redirect(303, "/forgot-password/check");
    } catch (err) {
      return next(err);
    }
  });

  function CODE_FALLBACK() {
    return "activeclinic-org-v6";
  }

  app.get("/reset-password/success", (_req, res) => {
    return res.status(200).type("html").send(renderResetSuccessPage());
  });

  app.get("/reset-password/:token", async (req, res, next) => {
    try {
      const deployment = getPlatformDeploymentCode(env);
      const csrfToken = issuePageCsrf(res);
      const preview = await previewResetToken(getPool(), {
        rawToken: req.params.token,
        deploymentCode: deployment.ok ? deployment.code : null,
      });
      if (!preview.ok) {
        return res.status(400).type("html").send(
          renderResetPage({
            csrfToken,
            token: req.params.token,
            valid: false,
            stateCode: preview.code,
            error: tokenStateMessage(preview.code),
          })
        );
      }
      return res.status(200).type("html").send(
        renderResetPage({
          csrfToken,
          token: req.params.token,
          valid: true,
          error: null,
        })
      );
    } catch (err) {
      return next(err);
    }
  });

  app.post("/reset-password/:token", async (req, res, next) => {
    try {
      const csrfToken = issuePageCsrf(res);
      if (!validateCsrf(req, req.body && req.body[CSRF_FIELD], env)) {
        return res.status(403).type("html").send(
          renderResetPage({
            csrfToken,
            token: req.params.token,
            valid: false,
            error: "Your session expired. Please try again.",
          })
        );
      }
      const deployment = getPlatformDeploymentCode(env);
      if (!deployment.ok) {
        return res.status(503).type("html").send("Deployment unavailable");
      }
      const result = await completeActiveClinicPasswordReset(getPool(), {
        rawToken: req.params.token,
        password: req.body && req.body.password,
        passwordConfirm: req.body && req.body.password_confirm,
        deploymentCode: deployment.code,
      });
      if (!result.ok) {
        const preview = await previewResetToken(getPool(), {
          rawToken: req.params.token,
          deploymentCode: deployment.code,
        });
        const error =
          result.code === RESET_RESULT.WEAK_PASSWORD
            ? `Password must be at least ${PASSWORD_MIN} characters.`
            : result.code === RESET_RESULT.MISMATCH
              ? "Password and confirmation do not match."
              : tokenStateMessage(result.code);
        return res.status(400).type("html").send(
          renderResetPage({
            csrfToken,
            token: req.params.token,
            valid: preview.ok,
            error,
          })
        );
      }
      return res.redirect(303, result.redirectTo || "/reset-password/success");
    } catch (err) {
      return next(err);
    }
  });
}

module.exports = {
  registerActiveClinicLifecycleRoutes,
  renderActivatePage,
  renderForgotPage,
  renderForgotCheckPage,
  renderResetPage,
  renderResetSuccessPage,
};
