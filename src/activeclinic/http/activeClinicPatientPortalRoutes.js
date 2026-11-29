"use strict";

/**
 * ActiveClinic patient portal HTTP routes (AC-V6-P27).
 */

const rateLimit = require("express-rate-limit");
const crypto = require("crypto");
const { issueCsrfToken, setCsrfCookie, validateCsrf, CSRF_FIELD } = require("../../platform/http/v5Csrf");
const {
  issueAuthenticatedSessionCookie,
  logoutAuthenticatedBrowserSession,
} = require("../../platform/session/sharedSessionSecurity");
const {
  authenticatePatientIdentity,
  completeDeferredPatientLogin,
} = require("../services/activeClinicPatientPortalAuthService");
const {
  patientLoginOtpActive,
  resolveServerLoginBinding,
  readPendingLogin,
  writePendingCookie,
  clearPendingCookie,
  beginPatientLoginChallenge,
  completePatientLoginChallenge,
  verificationMessage,
  maskDestination,
} = require("../services/activeClinicPatientLoginOtp");
const {
  registerPatientWithGuestToken,
  registerPatientWithPhoneMatch,
  matchUnlinkedChart,
  linkGuestBookingToPatient,
} = require("../services/activeClinicPatientPortalRegistrationService");
const {
  listPatientBookings,
  getPatientBooking,
  requestPatientBookingCancellation,
  requestPatientBookingReschedule,
} = require("../services/activeClinicPatientPortalBookingService");
const {
  getPatientProfile,
  updatePatientProfile,
} = require("../services/activeClinicPatientPortalProfileService");
const {
  listPatientInvoices,
  listPatientReceipts,
} = require("../services/activeClinicPatientPortalBillingService");
const {
  registerVisitSummaryPatientRoutes,
  findReleaseLinkedToBooking,
} = require("./activeClinicVisitSummaryPatientRoutes");
const {
  registerPatientPortalMissingFunctionalityRoutes,
} = require("./activeClinicPatientPortalMissingRoutes");
const {
  requestPatientPasswordReset,
  resetPatientPassword,
  peekPatientForEmailRecovery,
} = require("../services/activeClinicPatientPortalPasswordService");
const { qaEmailOtpActive } = require("../../platform/otp/qaEmailOtp");
const {
  activationOtpActive,
  resolveActivationBinding,
  readPendingActivation,
  writePendingActivation,
  clearPendingActivation,
  beginActivationChallenge,
  completeActivationChallenge,
} = require("../services/activeClinicPatientActivationOtp");
const {
  verifyPlatformIdentityPassword,
} = require("../../platform/services/platformIdentityCredentialService");
const {
  setPlatformIdentityPassword,
} = require("../../platform/services/platformIdentityCredentialService");
const {
  extractPhoneFieldsFromBody,
} = require("../../platform/services/phoneNumberService");
const {
  renderPatientView,
  renderPatientClinicNotFound,
  BOOKING_STATUS_LABELS,
} = require("./renderActiveClinicPatient");
const {
  resolvePublishableClinicByKey,
} = require("../services/activeClinicPublicVisibilityService");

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

function sha256Hex(value) {
  return crypto.createHash("sha256").update(String(value)).digest("hex");
}

function issuePageCsrf(res, env, isProduction) {
  const token = issueCsrfToken(env);
  setCsrfCookie(res, token, { secure: isProduction, env });
  return token;
}

function sendPatientClinicNotFound(res, env, isProduction) {
  const csrfToken = issuePageCsrf(res, env, isProduction);
  return res
    .status(404)
    .type("html")
    .send(
      renderPatientClinicNotFound({
        csrfToken,
        csrfField: CSRF_FIELD,
        clinicKey: "",
      })
    );
}

function patientViewPayload(clinicCtx, csrfToken, extra) {
  return {
    csrfToken,
    csrfField: CSRF_FIELD,
    clinicKey: clinicCtx.clinicKey,
    clinic: clinicCtx.clinic,
    ...(extra || {}),
  };
}

/** Booking ownership for portal list/detail (patient and/or portal identity). */
function portalBookingOwner(auth) {
  return {
    patientId: (auth && auth.patient && auth.patient.id) || null,
    platformIdentityId:
      (auth && auth.platformIdentity && auth.platformIdentity.id) || null,
    organizationId: auth.organization.id,
    healthcareOrganizationId: auth.healthcareOrganization.id,
  };
}

/**
 * @param {import('express').Express} app
 * @param {{ getPool: Function, env: NodeJS.ProcessEnv, isProduction: boolean }} deps
 */
function registerActiveClinicPatientPortalRoutes(app, deps) {
  const getPool = deps.getPool;
  const env = deps.env;
  const isProduction = deps.isProduction;
  const deploymentCode = String(env.PLATFORM_DEPLOYMENT_CODE || "").trim().toLowerCase();

  const {
    createLoadActiveClinicPatientAuth,
    createRequireActiveClinicPatientAuth,
  } = require("./loadActiveClinicPatientAuth");

  const loadPatientAuth = createLoadActiveClinicPatientAuth({ getPool, env });
  const requirePatientAuth = createRequireActiveClinicPatientAuth({
    env,
    isProduction,
  });

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: String(env.NODE_ENV || "") === "test" ? 1000 : 10,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) =>
      sha256Hex(
        `patient-login|${req.params.clinicKey}|${
          (req.body && req.body.identifier) || ""
        }|${clientIp(req)}`
      ),
    handler: (req, res) => {
      const csrfToken = issuePageCsrf(res, env, isProduction);
      return res
        .status(429)
        .type("html")
        .send(
          renderPatientView("patient/login", {
            csrfToken,
            csrfField: CSRF_FIELD,
            clinicKey: req.params.clinicKey,
            error: "Too many login attempts. Please try again later.",
          })
        );
    },
  });

  const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: String(env.NODE_ENV || "") === "test" ? 1000 : 5,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
      const fields = extractPhoneFieldsFromBody(req.body);
      const phoneKey = fields.phoneNational || "";
      return sha256Hex(
        `patient-register|${req.params.clinicKey}|${phoneKey}|${clientIp(req)}`
      );
    },
    handler: (req, res) => {
      const csrfToken = issuePageCsrf(res, env, isProduction);
      return res
        .status(429)
        .type("html")
        .send(
          renderPatientView("patient/register", {
            csrfToken,
            csrfField: CSRF_FIELD,
            clinicKey: req.params.clinicKey,
            error: "Too many registration attempts. Please try again later.",
          })
        );
    },
  });

  const linkBookingLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: String(env.NODE_ENV || "") === "test" ? 1000 : 10,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) =>
      sha256Hex(
        `patient-link-booking|${req.params.clinicKey}|${
          (req.activeClinicPatientAuth &&
            req.activeClinicPatientAuth.platformIdentity &&
            req.activeClinicPatientAuth.platformIdentity.id) ||
          (req.activeClinicPatientAuth &&
            req.activeClinicPatientAuth.patient &&
            req.activeClinicPatientAuth.patient.id) ||
          ""
        }|${clientIp(req)}`
      ),
    handler: (req, res) => {
      const csrfToken = issuePageCsrf(res, env, isProduction);
      return res
        .status(429)
        .type("html")
        .send(
          renderPatientView("patient/link-guest-booking", {
            csrfToken,
            csrfField: CSRF_FIELD,
            clinicKey: req.params.clinicKey,
            patientAuth: req.activeClinicPatientAuth || { authenticated: false },
            activeNav: "link",
            error: "Too many link attempts. Please try again later.",
          })
        );
    },
  });

  const passwordResetLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: String(env.NODE_ENV || "") === "test" ? 1000 : 3,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) =>
      sha256Hex(
        `patient-reset|${req.params.clinicKey}|${
          (req.body && req.body.identifier) || ""
        }|${clientIp(req)}`
      ),
    handler: (req, res) => {
      const csrfToken = issuePageCsrf(res, env, isProduction);
      return res
        .status(429)
        .type("html")
        .send(
          renderPatientView("patient/forgot-password", {
            csrfToken,
            csrfField: CSRF_FIELD,
            clinicKey: req.params.clinicKey,
            error: "Too many password reset attempts. Please try again later.",
          })
        );
    },
  });

  async function resolveClinicContext(clinicKey) {
    const resolved = await resolvePublishableClinicByKey(getPool(), { clinicKey });
    if (!resolved.ok || !resolved.clinic) {
      return null;
    }
    return {
      organizationId: resolved.clinic.organizationId,
      healthcareOrganizationId: resolved.clinic.healthcareOrganizationId,
      clinicKey: resolved.clinic.clinicKey,
      publicName: resolved.clinic.publicName,
      primaryFacilityId: resolved.clinic.primaryFacilityId,
      clinic: {
        clinicKey: resolved.clinic.clinicKey,
        publicName: resolved.clinic.publicName,
        publicBookingEnabled: resolved.clinic.publicBookingEnabled === true,
      },
    };
  }

  // ========== Patient Portal Routes ==========

  app.get("/clinics/:clinicKey/patient/login", async (req, res, next) => {
    try {
      const clinic = await resolveClinicContext(req.params.clinicKey);
      if (!clinic) {
        return sendPatientClinicNotFound(res, env, isProduction);
      }

      const csrfToken = issuePageCsrf(res, env, isProduction);
      return res
        .status(200)
        .type("html")
        .send(
          renderPatientView("patient/login", patientViewPayload(clinic, csrfToken))
        );
    } catch (err) {
      return next(err);
    }
  });

  app.post(
    "/clinics/:clinicKey/patient/login",
    loginLimiter,
    async (req, res, next) => {
      try {
        const clinicKey = req.params.clinicKey;
        const clinic = await resolveClinicContext(clinicKey);
        if (!clinic) {
          return sendPatientClinicNotFound(res, env, isProduction);
        }

        const csrfValid = validateCsrf(req, req.body && req.body[CSRF_FIELD], env);
        if (!csrfValid) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res
            .status(403)
            .type("html")
            .send(
              renderPatientView("patient/login", {
                csrfToken,
                csrfField: CSRF_FIELD,
                clinicKey,
                error: "Invalid security token. Please try again.",
              })
            );
        }

        const identifier = String((req.body && req.body.identifier) || "").trim();
        const password = String((req.body && req.body.password) || "");

        if (!identifier || !password) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res
            .status(403)
            .type("html")
            .send(
              renderPatientView("patient/login", {
                csrfToken,
                csrfField: CSRF_FIELD,
                clinicKey,
                error: "Please provide phone/email and password.",
              })
            );
        }

        const otpActive = patientLoginOtpActive(env);
        const auth = await authenticatePatientIdentity(getPool(), {
          identifier,
          password,
          deploymentCode,
          clinicKey,
          organizationId: clinic.organizationId,
          healthcareOrganizationId: clinic.healthcareOrganizationId,
          country: String((req.body && req.body.phone_country) || "ZM").trim().toUpperCase() || "ZM",
          ip: clientIp(req),
          userAgent: req.headers["user-agent"] || null,
          establishSession: otpActive ? false : undefined,
        });

        if (!auth.ok) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res
            .status(401)
            .type("html")
            .send(
              renderPatientView("patient/login", {
                csrfToken,
                csrfField: CSRF_FIELD,
                clinicKey,
                error: "Invalid credentials or access unavailable.",
              })
            );
        }

        if (otpActive && auth.sessionDeferred) {
          const binding = resolveServerLoginBinding({
            accountId: auth.platformIdentityId,
            organizationId: auth.organizationId,
            healthcareOrganizationId: auth.healthcareOrganizationId,
            clinicKey: auth.clinicKey,
            patientId: auth.patientId,
            verifiedEmail: auth.verifiedEmail,
          });
          const started = binding.ok ? await beginPatientLoginChallenge(binding, env) : null;
          if (!binding.ok || !started.deliveryAccepted || !started.attemptId || !writePendingCookie(res, { ...binding, attemptId: started.attemptId, deliveryAccepted: true }, env)) {
            const csrfToken = issuePageCsrf(res, env, isProduction);
            return res.status(503).type("html").send(
              renderPatientView("patient/login", {
                csrfToken,
                csrfField: CSRF_FIELD,
                clinicKey,
                error: "Sign-in is temporarily unavailable.",
              })
            );
          }
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res.status(200).type("html").send(
            renderPatientView("patient/login-otp", {
              csrfToken,
              csrfField: CSRF_FIELD,
              clinicKey,
              clinic: clinic.clinic,
              maskedDestination: maskDestination(binding.destination),
              otpAttemptId: started.attemptId,
              error: null,
            })
          );
        }

        await issueAuthenticatedSessionCookie(req, res, {
          rawToken: auth.rawToken,
          env,
          isProduction,
          getPool,
          otpWorkflow: "activeclinic.patient_login",
        });
        return res.redirect(303, `/clinics/${clinicKey}/patient`);
      } catch (err) {
        return next(err);
      }
    }
  );

  app.post("/clinics/:clinicKey/patient/login/otp", async (req, res, next) => {
    try {
      const clinicKey = String(req.params.clinicKey || "");
      const clinic = await resolveClinicContext(clinicKey);
      if (!clinic) return sendPatientClinicNotFound(res, env, isProduction);
      if (!validateCsrf(req, req.body && req.body[CSRF_FIELD], env) || !patientLoginOtpActive(env)) {
        clearPendingCookie(res);
        return res.redirect(303, `/clinics/${clinicKey}/patient/login`);
      }
      const pending = readPendingLogin(req, env);
      if (!pending || pending.clinicKey !== clinicKey || pending.organizationId !== clinic.organizationId) {
        clearPendingCookie(res);
        return res.status(401).type("html").send(
          renderPatientView("patient/login", {
            csrfToken: issuePageCsrf(res, env, isProduction),
            csrfField: CSRF_FIELD,
            clinicKey,
            error: "Sign in again to request a new code.",
          })
        );
      }
      const verified = await completePatientLoginChallenge(pending, req.body && req.body.otp_code, env);
      if (!verified.sessionComplete) {
        if (verified.reason === "expired" || verified.reason === "exhausted" || verified.reason === "replay") {
          clearPendingCookie(res);
        }
        return res.status(401).type("html").send(
          renderPatientView("patient/login-otp", {
            csrfToken: issuePageCsrf(res, env, isProduction),
            csrfField: CSRF_FIELD,
            clinicKey,
            clinic: clinic.clinic,
            maskedDestination: maskDestination(pending.destination),
            otpAttemptId: pending.attemptId,
            otpReason: verified.reason,
            error: verificationMessage(verified.reason),
          })
        );
      }
      const session = await completeDeferredPatientLogin(getPool(), {
        deploymentCode,
        platformIdentityId: pending.accountId,
        organizationId: pending.organizationId,
        healthcareOrganizationId: pending.healthcareOrganizationId,
        clinicKey: pending.clinicKey,
        patientId: pending.patientId,
        ip: clientIp(req),
        userAgent: req.headers["user-agent"] || null,
      });
      if (!session.ok || !session.rawToken) {
        clearPendingCookie(res);
        return res.status(403).type("html").send(
          renderPatientView("patient/login", {
            csrfToken: issuePageCsrf(res, env, isProduction),
            csrfField: CSRF_FIELD,
            clinicKey,
            error: "Invalid credentials or access unavailable.",
          })
        );
      }
      const issued = await issueAuthenticatedSessionCookie(req, res, {
        rawToken: session.rawToken,
        env,
        isProduction,
        getPool,
        otpWorkflow: "activeclinic.patient_login",
        protectedActionCompleted: true,
      });
      if (!issued.ok) {
        clearPendingCookie(res);
        return res.status(503).type("html").send(
          renderPatientView("patient/login", {
            csrfToken: issuePageCsrf(res, env, isProduction),
            csrfField: CSRF_FIELD,
            clinicKey,
            error: "Sign-in is temporarily unavailable.",
          })
        );
      }
      clearPendingCookie(res);
      return res.redirect(303, `/clinics/${clinicKey}/patient`);
    } catch (err) {
      return next(err);
    }
  });

  app.post("/clinics/:clinicKey/patient/logout", loadPatientAuth, async (req, res, next) => {
    try {
      const clinicKey = req.params.clinicKey;
      const clinic = await resolveClinicContext(clinicKey);
      if (!clinic) {
        return sendPatientClinicNotFound(res, env, isProduction);
      }

      const csrfValid = validateCsrf(req, req.body && req.body[CSRF_FIELD], env);
      if (!csrfValid) {
        return res.status(403).json({ ok: false, code: "csrf_invalid" });
      }

      await logoutAuthenticatedBrowserSession(req, res, {
        env,
        isProduction,
        getPool,
      });

      if (req.activeClinicPatientAuth && req.activeClinicPatientAuth.authenticated) {
        const patientId =
          req.activeClinicPatientAuth.patient && req.activeClinicPatientAuth.patient.id;
        const identityId =
          req.activeClinicPatientAuth.platformIdentity &&
          req.activeClinicPatientAuth.platformIdentity.id;
        if (patientId && identityId) {
          await getPool().query(
            `INSERT INTO activeclinic.patient_portal_link_events
              (organization_id, healthcare_organization_id, patient_id, platform_identity_id, event_type, metadata_json)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [
              clinic.organizationId,
              clinic.healthcareOrganizationId,
              patientId,
              identityId,
              "logout",
              JSON.stringify({ clinic_key: clinicKey }),
            ]
          );
        }
      }

      return res.redirect(303, `/clinics/${clinicKey}/patient/login`);
    } catch (err) {
      return next(err);
    }
  });

  app.get("/clinics/:clinicKey/patient/register", async (req, res, next) => {
    try {
      const clinic = await resolveClinicContext(req.params.clinicKey);
      if (!clinic) {
        return sendPatientClinicNotFound(res, env, isProduction);
      }

      const guestTokenPrefill = String((req.query && req.query.guestToken) || "").trim().slice(0, 200);
      const csrfToken = issuePageCsrf(res, env, isProduction);
      return res
        .status(200)
        .type("html")
        .send(
          renderPatientView("patient/register", patientViewPayload(clinic, csrfToken, {
            guestToken: guestTokenPrefill,
          }))
        );
    } catch (err) {
      return next(err);
    }
  });

  app.post(
    "/clinics/:clinicKey/patient/register",
    registerLimiter,
    async (req, res, next) => {
      try {
        const clinicKey = req.params.clinicKey;
        const clinic = await resolveClinicContext(clinicKey);
        if (!clinic) {
          return sendPatientClinicNotFound(res, env, isProduction);
        }

        const csrfValid = validateCsrf(req, req.body && req.body[CSRF_FIELD], env);
        if (!csrfValid) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res
            .status(403)
            .type("html")
            .send(
              renderPatientView("patient/register", patientViewPayload(clinic, csrfToken, {
                error: "Invalid security token. Please try again.",
              }))
            );
        }

        const guestToken = String((req.body && req.body.guestToken) || "").trim();
        const phoneFields = extractPhoneFieldsFromBody(req.body);
        const phoneCountry = String(
          phoneFields.phoneCountry || (req.body && req.body.phone_country) || "ZM"
        )
          .trim()
          .toUpperCase() || "ZM";
        // V7 patient portal register uses phone_country + phone_national only.
        const phone = String(phoneFields.phoneNational || "").trim();
        const email = String((req.body && req.body.email) || "").trim();
        const firstName = String((req.body && req.body.firstName) || "").trim();
        const lastName = String((req.body && req.body.lastName) || "").trim();
        const password = String((req.body && req.body.password) || "");

        let registered = null;

        if (!guestToken && activationOtpActive(env)) {
          const pending = readPendingActivation(req, env);
          const code = String((req.body && req.body.otp_code) || "").trim();
          if (code) {
            const samePerson = pending
              && pending.clinicKey === clinicKey
              && pending.organizationId === clinic.organizationId
              && pending.firstName.toLowerCase() === firstName.toLowerCase()
              && pending.lastName.toLowerCase() === lastName.toLowerCase();
            if (!samePerson) {
              clearPendingActivation(res);
              const csrfToken = issuePageCsrf(res, env, isProduction);
              return res.status(401).type("html").send(
                renderPatientView("patient/register", patientViewPayload(clinic, csrfToken, {
                  error: "Start again to request a new code.",
                }))
              );
            }
            const verified = await completeActivationChallenge(pending, code, env);
            if (!verified.sessionComplete) {
              const csrfToken = issuePageCsrf(res, env, isProduction);
              return res.status(401).type("html").send(
                renderPatientView("patient/activation-otp", {
                  csrfToken,
                  csrfField: CSRF_FIELD,
                  clinicKey,
                  clinic: clinic.clinic,
                  maskedDestination: maskDestination(pending.destination),
                  phoneCountry,
                  phoneNational: phone,
                  firstName,
                  lastName,
                  error: "That code was not accepted.",
                })
              );
            }
            registered = await registerPatientWithPhoneMatch(getPool(), {
              phone,
              phoneNational: phone,
              password,
              email: pending.destination,
              firstName,
              lastName,
              deploymentCode,
              organizationId: clinic.organizationId,
              healthcareOrganizationId: clinic.healthcareOrganizationId,
              country: phoneCountry,
              clinicDefaultCountry: phoneCountry,
            });
            clearPendingActivation(res);
          } else {
            const matched = await matchUnlinkedChart(getPool(), {
              phone,
              phoneNational: phone,
              firstName,
              lastName,
              organizationId: clinic.organizationId,
              healthcareOrganizationId: clinic.healthcareOrganizationId,
              country: phoneCountry,
              clinicDefaultCountry: phoneCountry,
            });
            if (!matched.ok) {
              registered = matched;
            } else if (!matched.chartEmail) {
              const csrfToken = issuePageCsrf(res, env, isProduction);
              return res.status(400).type("html").send(
                renderPatientView("patient/register", patientViewPayload(clinic, csrfToken, {
                  error: "This clinic record has no email on file. The clinic must record one before portal access can be created.",
                }))
              );
            } else {
              const binding = resolveActivationBinding({
                organizationId: clinic.organizationId,
                healthcareOrganizationId: clinic.healthcareOrganizationId,
                clinicKey,
                patientId: matched.patientId,
                chartEmail: matched.chartEmail,
                phoneNormalized: matched.phoneNormalized,
                firstName,
                lastName,
              });
              const started = binding.ok ? await beginActivationChallenge(binding, env) : null;
              if (!binding.ok || !started.deliveryAccepted || !writePendingActivation(res, { ...binding, attemptId: started.attemptId }, env)) {
                const csrfToken = issuePageCsrf(res, env, isProduction);
                return res.status(503).type("html").send(
                  renderPatientView("patient/register", patientViewPayload(clinic, csrfToken, {
                    error: "Portal activation is temporarily unavailable.",
                  }))
                );
              }
              const csrfToken = issuePageCsrf(res, env, isProduction);
              return res.status(200).type("html").send(
                renderPatientView("patient/activation-otp", {
                  csrfToken,
                  csrfField: CSRF_FIELD,
                  clinicKey,
                  clinic: clinic.clinic,
                  maskedDestination: maskDestination(binding.destination),
                  phoneCountry,
                  phoneNational: phone,
                  firstName,
                  lastName,
                  error: null,
                })
              );
            }
          }
        } else if (guestToken) {
          registered = await registerPatientWithGuestToken(getPool(), {
            guestToken,
            password,
            phone,
            email: email || null,
            deploymentCode,
            country: phoneCountry,
            organizationId: clinic.organizationId,
            healthcareOrganizationId: clinic.healthcareOrganizationId,
          });
        } else {
          if (!firstName || !lastName) {
            const csrfToken = issuePageCsrf(res, env, isProduction);
            return res
              .status(400)
              .type("html")
              .send(
                renderPatientView("patient/register", patientViewPayload(clinic, csrfToken, {
                  error: "First and last name are required without a guest token.",
                }))
              );
          }

          registered = await registerPatientWithPhoneMatch(getPool(), {
            phone,
            phoneNational: phone,
            password,
            email: email || null,
            firstName,
            lastName,
            deploymentCode,
            organizationId: clinic.organizationId,
            healthcareOrganizationId: clinic.healthcareOrganizationId,
            country: phoneCountry,
            clinicDefaultCountry: phoneCountry,
          });
        }

        if (!registered.ok) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          let errorMsg = "Registration failed. Please check your details.";
          if (registered.code === "identity_already_exists") {
            errorMsg = "An account with this phone number already exists.";
          } else if (registered.code === "patient_already_linked") {
            errorMsg = "This patient is already linked to an account.";
          } else if (registered.code === "no_patient_match") {
            errorMsg =
              "No matching patient record found. Patients are registered by clinic staff. If you already have a record, use the phone number and name on file. This form does not create a new patient record.";
          } else if (registered.code === "ambiguous_patient_match") {
            errorMsg =
              "Multiple patient records found. Please contact the clinic to resolve.";
          }

          return res
            .status(400)
            .type("html")
            .send(
              renderPatientView("patient/register", patientViewPayload(clinic, csrfToken, {
                error: errorMsg,
              }))
            );
        }

        return res.redirect(303, `/clinics/${clinicKey}/patient/login`);
      } catch (err) {
        return next(err);
      }
    }
  );

  app.get("/clinics/:clinicKey/patient/forgot-password", async (req, res, next) => {
    try {
      const clinic = await resolveClinicContext(req.params.clinicKey);
      if (!clinic) {
        return sendPatientClinicNotFound(res, env, isProduction);
      }

      const csrfToken = issuePageCsrf(res, env, isProduction);
      return res
        .status(200)
        .type("html")
        .send(
          renderPatientView("patient/forgot-password", {
            csrfToken,
            csrfField: CSRF_FIELD,
            clinicKey: req.params.clinicKey,
          })
        );
    } catch (err) {
      return next(err);
    }
  });

  app.post(
    "/clinics/:clinicKey/patient/forgot-password",
    passwordResetLimiter,
    async (req, res, next) => {
      try {
        const clinicKey = req.params.clinicKey;
        const clinic = await resolveClinicContext(clinicKey);
        if (!clinic) {
          return sendPatientClinicNotFound(res, env, isProduction);
        }

        const csrfValid = validateCsrf(req, req.body && req.body[CSRF_FIELD], env);
        if (!csrfValid) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res
            .status(403)
            .type("html")
            .send(
              renderPatientView("patient/forgot-password", {
                csrfToken,
                csrfField: CSRF_FIELD,
                clinicKey,
                error: "Invalid security token. Please try again.",
              })
            );
        }

        const identifier = String((req.body && req.body.identifier) || "").trim();
        if (qaEmailOtpActive(env)) {
          const peek = await peekPatientForEmailRecovery(getPool(), {
            identifier,
            organizationId: clinic.organizationId,
          });
          const { beginEligibleRecoveryOtp } = require("../../platform/otp/otpPasswordRecoveryBridge");
          const otpGate = await beginEligibleRecoveryOtp(
            {
              workflow: "activeclinic.patient_forgot_password",
              env,
              found: peek.found,
              organizationId: clinic.organizationId,
              accountId: peek.accountId,
              identifier: peek.email || identifier,
              channel: "email",
              activation: "ACTIVE",
            },
            env
          );
          const csrfToken = issuePageCsrf(res, env, isProduction);
          if (peek.found && otpGate.reason !== "resend") {
            return res.status(503).type("html").send(
              renderPatientView("patient/forgot-password", {
                csrfToken,
                csrfField: CSRF_FIELD,
                clinicKey,
                error: "A verification code could not be sent. Try again shortly.",
              })
            );
          }
          if (otpGate.requireCode && otpGate.reason === "resend") {
            return res.status(401).type("html").send(
              renderPatientView("patient/forgot-password", {
                csrfToken,
                csrfField: CSRF_FIELD,
                clinicKey,
                error: "Enter the verification code sent to your email.",
                identifier,
                otpRequired: true,
                otpAttemptId: otpGate.attemptId || null,
                otpReason: "resend",
                otpAccountId: peek.accountId,
                otpOrganizationId: clinic.organizationId,
              })
            );
          }
          return res.status(200).type("html").send(
            renderPatientView("patient/forgot-password", {
              csrfToken,
              csrfField: CSRF_FIELD,
              clinicKey,
              success: "If your account exists, a verification code will be sent.",
            })
          );
        }
        const {
          holdPasswordRecoveryIfOtpRequired,
        } = require("../../platform/otp/otpPasswordRecoveryBridge");
        const otpHold = await holdPasswordRecoveryIfOtpRequired({
          workflow: "activeclinic.patient_forgot_password",
          env,
          identifier,
          channel: "email",
        });
        if (otpHold) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res.status(401).type("html").send(
            renderPatientView("patient/forgot-password", {
              csrfToken,
              csrfField: CSRF_FIELD,
              clinicKey,
              error: "Additional verification is required.",
              otpRequired: true,
              otpAttemptId: otpHold.attemptId || null,
              otpReason: otpHold.reason || "otp_required",
            })
          );
        }

        if (!identifier) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res
            .status(400)
            .type("html")
            .send(
              renderPatientView("patient/forgot-password", {
                csrfToken,
                csrfField: CSRF_FIELD,
                clinicKey,
                error: "Please provide your phone or email.",
              })
            );
        }

        const reset = await requestPatientPasswordReset(getPool(), {
          identifier,
          deploymentCode,
          organizationId: clinic.organizationId,
          country: String((req.body && req.body.phone_country) || "ZM").trim().toUpperCase() || "ZM",
          ip: clientIp(req),
        });

        const csrfToken = issuePageCsrf(res, env, isProduction);

        let successMsg =
          "If your account exists, you will receive password reset instructions. Note: Email/SMS delivery is currently unavailable - please contact the clinic directly.";

        if (reset.testToken && String(env.NODE_ENV || "") === "test") {
          successMsg += ` TEST TOKEN: ${reset.testToken}`;
        }

        return res
          .status(200)
          .type("html")
          .send(
            renderPatientView("patient/forgot-password", {
              csrfToken,
              csrfField: CSRF_FIELD,
              clinicKey,
              success: successMsg,
            })
          );
      } catch (err) {
        return next(err);
      }
    }
  );

  app.post(
    "/clinics/:clinicKey/patient/forgot-password/otp-verify",
    passwordResetLimiter,
    async (req, res, next) => {
      try {
        const clinicKey = req.params.clinicKey;
        const clinic = await resolveClinicContext(clinicKey);
        if (!clinic) return sendPatientClinicNotFound(res, env, isProduction);
        if (!qaEmailOtpActive(env) || !validateCsrf(req, req.body && req.body[CSRF_FIELD], env)) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res.status(403).type("html").send(
            renderPatientView("patient/forgot-password", {
              csrfToken,
              csrfField: CSRF_FIELD,
              clinicKey,
              error: "Verification failed. Request a new code.",
            })
          );
        }
        if (String((req.body && req.body.otp_organization_id) || "") !== String(clinic.organizationId)) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res.status(401).type("html").send(
            renderPatientView("patient/forgot-password", {
              csrfToken,
              csrfField: CSRF_FIELD,
              clinicKey,
              error: "Verification failed. Request a new code.",
            })
          );
        }
        const { completeEligibleRecoveryOtp } = require("../../platform/otp/otpPasswordRecoveryBridge");
        const completed = await completeEligibleRecoveryOtp(
          {
            workflow: "activeclinic.patient_forgot_password",
            env,
            organizationId: clinic.organizationId,
            accountId: req.body && req.body.otp_account_id,
            identifier: req.body && req.body.identifier,
            channel: "email",
            attemptId: req.body && req.body.otp_attempt_id,
            code: req.body && req.body.otp_code,
            activation: "ACTIVE",
          },
          env
        );
        if (!completed.proceedWithLinkReset || completed.gate.sessionComplete !== true) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res.status(401).type("html").send(
            renderPatientView("patient/forgot-password", {
              csrfToken,
              csrfField: CSRF_FIELD,
              clinicKey,
              error: "Verification failed. Request a new code.",
              identifier: req.body && req.body.identifier,
              otpRequired: true,
              otpAttemptId: req.body && req.body.otp_attempt_id,
              otpAccountId: req.body && req.body.otp_account_id,
              otpOrganizationId: clinic.organizationId,
            })
          );
        }
        await requestPatientPasswordReset(getPool(), {
          identifier: req.body && req.body.identifier,
          deploymentCode,
          organizationId: clinic.organizationId,
          ip: clientIp(req),
        });
        const csrfToken = issuePageCsrf(res, env, isProduction);
        return res.status(200).type("html").send(
          renderPatientView("patient/forgot-password", {
            csrfToken,
            csrfField: CSRF_FIELD,
            clinicKey,
            success: "If your account exists, password reset instructions will follow.",
          })
        );
      } catch (err) {
        return next(err);
      }
    }
  );

  app.get("/clinics/:clinicKey/patient/reset-password", async (req, res, next) => {
    try {
      const clinic = await resolveClinicContext(req.params.clinicKey);
      if (!clinic) {
        return sendPatientClinicNotFound(res, env, isProduction);
      }

      const token = String((req.query && req.query.token) || "").trim();
      if (!token) {
        const csrfToken = issuePageCsrf(res, env, isProduction);
        return res
          .status(400)
          .type("html")
          .send(
            renderPatientView("patient/recovery-verification", {
              ...patientViewPayload(clinic, csrfToken),
              error: "Invalid or missing reset token.",
            })
          );
      }

      const csrfToken = issuePageCsrf(res, env, isProduction);
      return res
        .status(200)
        .type("html")
        .send(
          renderPatientView("patient/reset-password", {
            csrfToken,
            csrfField: CSRF_FIELD,
            clinicKey: req.params.clinicKey,
            token,
          })
        );
    } catch (err) {
      return next(err);
    }
  });

  app.post(
    "/clinics/:clinicKey/patient/reset-password",
    async (req, res, next) => {
      try {
        const clinicKey = req.params.clinicKey;
        const clinic = await resolveClinicContext(clinicKey);
        if (!clinic) {
          return sendPatientClinicNotFound(res, env, isProduction);
        }

        const csrfValid = validateCsrf(req, req.body && req.body[CSRF_FIELD], env);
        if (!csrfValid) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res
            .status(403)
            .type("html")
            .send(
              renderPatientView("patient/reset-password", {
                csrfToken,
                csrfField: CSRF_FIELD,
                clinicKey,
                token: req.body && req.body.token,
                error: "Invalid security token. Please try again.",
              })
            );
        }

        const token = String((req.body && req.body.token) || "").trim();
        const newPassword = String((req.body && req.body.newPassword) || "");

        if (!token || !newPassword) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res
            .status(400)
            .type("html")
            .send(
              renderPatientView("patient/reset-password", {
                csrfToken,
                csrfField: CSRF_FIELD,
                clinicKey,
                token,
                error: "Please provide a new password.",
              })
            );
        }

        const reset = await resetPatientPassword(getPool(), {
          token,
          newPassword,
          organizationId: clinic.organizationId,
        });

        if (!reset.ok) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          let errorMsg = "Password reset failed. Please try again.";
          if (reset.code === "token_expired") {
            errorMsg = "Reset token has expired. Please request a new one.";
          } else if (reset.code === "token_already_used") {
            errorMsg = "This reset token has already been used.";
          }

          return res
            .status(400)
            .type("html")
            .send(
              renderPatientView("patient/reset-password", {
                csrfToken,
                csrfField: CSRF_FIELD,
                clinicKey,
                token,
                error: errorMsg,
              })
            );
        }

        const csrfToken = issuePageCsrf(res, env, isProduction);
        return res
          .status(200)
          .type("html")
          .send(
            renderPatientView("patient/password-updated", {
              csrfToken,
              csrfField: CSRF_FIELD,
              clinicKey,
            })
          );
      } catch (err) {
        return next(err);
      }
    }
  );

  app.get(
    "/clinics/:clinicKey/patient",
    loadPatientAuth,
    requirePatientAuth,
    async (req, res, next) => {
      try {
        const auth = req.activeClinicPatientAuth;
        const listed = await listPatientBookings(getPool(), portalBookingOwner(auth));
        const bookings = listed.ok ? listed.bookings : [];
        const pendingStatuses = new Set([
          "submitted_pending_confirmation",
          "cancellation_requested",
          "reschedule_requested",
          "clinic_follow_up",
        ]);
        const pastStatuses = new Set([
          "cancelled",
          "completed",
          "no_show",
          "declined",
          "expired",
        ]);
        const pending = bookings.filter((b) => pendingStatuses.has(b.status));
        const past = bookings.filter((b) => pastStatuses.has(b.status));
        const upcoming = bookings.filter(
          (b) => !pendingStatuses.has(b.status) && !pastStatuses.has(b.status)
        );

        const clinicCtx = await resolveClinicContext(req.params.clinicKey);
        const csrfToken = issuePageCsrf(res, env, isProduction);
        const dashboardView =
          bookings.length === 0 ? "patient/dashboard-empty" : "patient/dashboard";
        return res
          .status(200)
          .type("html")
          .send(
            renderPatientView(
              dashboardView,
              patientViewPayload(clinicCtx || { clinicKey: req.params.clinicKey, clinic: null }, csrfToken, {
                patientAuth: req.activeClinicPatientAuth,
                activeNav: "dashboard",
                bookings,
                upcoming,
                pending,
                past,
              })
            )
          );
      } catch (err) {
        return next(err);
      }
    }
  );

  app.get(
    "/clinics/:clinicKey/patient/bookings",
    loadPatientAuth,
    requirePatientAuth,
    async (req, res, next) => {
      try {
        const auth = req.activeClinicPatientAuth;
        const clinicCtx = await resolveClinicContext(req.params.clinicKey);
        const listed = await listPatientBookings(getPool(), portalBookingOwner(auth));
        let bookings = listed.ok ? listed.bookings : [];
        const statusFilter = String((req.query && req.query.status) || "").trim();
        if (statusFilter && Object.prototype.hasOwnProperty.call(BOOKING_STATUS_LABELS, statusFilter)) {
          bookings = bookings.filter((b) => b.status === statusFilter);
        } else if (statusFilter) {
          bookings = [];
        }

        const csrfToken = issuePageCsrf(res, env, isProduction);

        if (
          auth.patient &&
          auth.patient.id &&
          auth.organization &&
          auth.organization.id &&
          bookings.length
        ) {
          for (const b of bookings) {
            const linked = await findReleaseLinkedToBooking(getPool(), {
              organizationId: auth.organization.id,
              patientId: auth.patient.id,
              preferredStartsAt: b.preferredStartsAt,
            });
            b.visitSummaryLink =
              linked.ok && linked.release
                ? `/clinics/${req.params.clinicKey}/patient/visit-summaries/${encodeURIComponent(
                    linked.release.id
                  )}`
                : null;
          }
        }

        return res
          .status(200)
          .type("html")
          .send(
            renderPatientView(
              "patient/bookings",
              patientViewPayload(clinicCtx || { clinicKey: req.params.clinicKey, clinic: null }, csrfToken, {
                patientAuth: auth,
                activeNav: "bookings",
                bookings,
                statusFilter: Object.prototype.hasOwnProperty.call(BOOKING_STATUS_LABELS, statusFilter)
                  ? statusFilter
                  : "",
              })
            )
          );
      } catch (err) {
        return next(err);
      }
    }
  );

  // AC-P06 — patient invoices & receipts (read-only; no staff billing EJS / no pay)
  app.get(
    "/clinics/:clinicKey/patient/invoices",
    loadPatientAuth,
    requirePatientAuth,
    async (req, res, next) => {
      try {
        const auth = req.activeClinicPatientAuth;
        const clinicCtx = await resolveClinicContext(req.params.clinicKey);
        const csrfToken = issuePageCsrf(res, env, isProduction);

        if (!auth.patient || !auth.patient.id) {
          return res
            .status(200)
            .type("html")
            .send(
              renderPatientView(
                "patient/invoices",
                patientViewPayload(clinicCtx || { clinicKey: req.params.clinicKey, clinic: null }, csrfToken, {
                  patientAuth: auth,
                  activeNav: "invoices",
                  invoices: [],
                  receipts: [],
                  summary: {
                    outstandingFormatted: "ZMW 0.00",
                    outstandingCount: 0,
                    invoiceCount: 0,
                  },
                  statusFilter: "",
                  error: "Link a patient record to view invoices.",
                })
              )
            );
        }

        const statusFilter = String((req.query && req.query.status) || "").trim();
        const listed = await listPatientInvoices(getPool(), {
          organizationId: auth.organization.id,
          patientId: auth.patient.id,
          statusFilter,
        });
        const receiptsListed = await listPatientReceipts(getPool(), {
          organizationId: auth.organization.id,
          patientId: auth.patient.id,
        });

        return res
          .status(200)
          .type("html")
          .send(
            renderPatientView(
              "patient/invoices",
              patientViewPayload(clinicCtx || { clinicKey: req.params.clinicKey, clinic: null }, csrfToken, {
                patientAuth: auth,
                activeNav: "invoices",
                invoices: listed.ok ? listed.invoices : [],
                receipts: receiptsListed.ok ? receiptsListed.receipts : [],
                summary: (listed.ok && listed.summary) || {
                  outstandingFormatted: "ZMW 0.00",
                  outstandingCount: 0,
                  invoiceCount: 0,
                },
                statusFilter:
                  statusFilter === "outstanding" || statusFilter === "paid" ? statusFilter : "",
              })
            )
          );
      } catch (err) {
        return next(err);
      }
    }
  );

  registerVisitSummaryPatientRoutes(app, {
    getPool,
    env,
    isProduction,
    loadPatientAuth,
    requirePatientAuth,
    resolveClinicContext,
    issuePageCsrf,
    renderPatientView,
    patientViewPayload,
  });

  registerPatientPortalMissingFunctionalityRoutes(app, {
    getPool,
    env,
    isProduction,
    loadPatientAuth,
    requirePatientAuth,
    resolveClinicContext,
    issuePageCsrf,
    renderPatientView,
    patientViewPayload,
  });

  app.get(
    "/clinics/:clinicKey/patient/bookings/:reference",
    loadPatientAuth,
    requirePatientAuth,
    async (req, res, next) => {
      try {
        const auth = req.activeClinicPatientAuth;
        const reference = req.params.reference;

        const booking = await getPatientBooking(getPool(), {
          bookingId: reference,
          ...portalBookingOwner(auth),
        });

        if (!booking.ok) {
          const clinicCtx = await resolveClinicContext(req.params.clinicKey);
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res
            .status(404)
            .type("html")
            .send(
              renderPatientView(
                "patient/not-found",
                patientViewPayload(clinicCtx || { clinicKey: req.params.clinicKey, clinic: null }, csrfToken, {
                  patientAuth: auth,
                  activeNav: "bookings",
                  notFoundKind: "booking",
                })
              )
            );
        }

        const clinicCtx = await resolveClinicContext(req.params.clinicKey);
        const csrfToken = issuePageCsrf(res, env, isProduction);

        let visitSummaryLink = null;
        if (
          auth.patient &&
          auth.patient.id &&
          auth.organization &&
          auth.organization.id &&
          booking.booking
        ) {
          const linked = await findReleaseLinkedToBooking(getPool(), {
            organizationId: auth.organization.id,
            patientId: auth.patient.id,
            preferredStartsAt: booking.booking.preferredStartsAt,
          });
          if (linked.ok && linked.release) {
            visitSummaryLink = `/clinics/${req.params.clinicKey}/patient/visit-summaries/${encodeURIComponent(
              linked.release.id
            )}`;
          }
        }

        return res
          .status(200)
          .type("html")
          .send(
            renderPatientView(
              "patient/booking-detail",
              patientViewPayload(clinicCtx || { clinicKey: req.params.clinicKey, clinic: null }, csrfToken, {
                patientAuth: auth,
                activeNav: "bookings",
                booking: booking.booking,
                visitSummaryLink,
              })
            )
          );
      } catch (err) {
        return next(err);
      }
    }
  );

  app.post(
    "/clinics/:clinicKey/patient/bookings/:reference/cancel",
    loadPatientAuth,
    requirePatientAuth,
    async (req, res, next) => {
      try {
        const csrfValid = validateCsrf(req, req.body && req.body[CSRF_FIELD], env);
        if (!csrfValid) {
          return res.status(403).json({ ok: false, code: "csrf_invalid" });
        }

        const auth = req.activeClinicPatientAuth;
        const reference = req.params.reference;

        const result = await requestPatientBookingCancellation(getPool(), {
          bookingId: reference,
          ...portalBookingOwner(auth),
          reason: req.body && req.body.reason,
        });

        if (!result.ok) {
          return res.status(403).json({ ok: false, code: result.code });
        }

        return res.redirect(
          303,
          `/clinics/${req.params.clinicKey}/patient/bookings/${reference}`
        );
      } catch (err) {
        return next(err);
      }
    }
  );

  app.post(
    "/clinics/:clinicKey/patient/bookings/:reference/reschedule",
    loadPatientAuth,
    requirePatientAuth,
    async (req, res, next) => {
      try {
        const csrfValid = validateCsrf(req, req.body && req.body[CSRF_FIELD], env);
        if (!csrfValid) {
          return res.status(403).json({ ok: false, code: "csrf_invalid" });
        }

        const auth = req.activeClinicPatientAuth;
        const reference = req.params.reference;

        const result = await requestPatientBookingReschedule(getPool(), {
          bookingId: reference,
          ...portalBookingOwner(auth),
          reason: req.body && req.body.reason,
          preferredStartsAt: req.body && req.body.preferredStartsAt,
        });

        if (!result.ok) {
          return res.status(403).json({ ok: false, code: result.code });
        }

        return res.redirect(
          303,
          `/clinics/${req.params.clinicKey}/patient/bookings/${reference}`
        );
      } catch (err) {
        return next(err);
      }
    }
  );

  app.get(
    "/clinics/:clinicKey/patient/profile",
    loadPatientAuth,
    requirePatientAuth,
    async (req, res, next) => {
      try {
        const auth = req.activeClinicPatientAuth;
        if (!auth.patient || !auth.patient.id) {
          const clinicCtx = await resolveClinicContext(req.params.clinicKey);
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res
            .status(200)
            .type("html")
            .send(
              renderPatientView(
                "patient/dashboard",
                patientViewPayload(
                  clinicCtx || { clinicKey: req.params.clinicKey, clinic: null },
                  csrfToken,
                  {
                    patientAuth: auth,
                    activeNav: "profile",
                    upcoming: [],
                    pending: [],
                    past: [],
                    notice:
                      "Your portal account is linked to bookings only. A clinic patient record has not been verified yet.",
                  }
                )
              )
            );
        }
        const profile = await getPatientProfile(getPool(), {
          patientId: auth.patient.id,
          organizationId: auth.organization.id,
        });

        const {
          splitE164ForForm,
          buildPhoneFieldLocals,
        } = require("../services/activeClinicPhoneFieldLocals");
        const profileRow = profile.profile || auth.patient;
        const phoneParts = splitE164ForForm(
          profileRow.phoneNormalized || profileRow.phoneDisplay,
          (auth.clinic && auth.clinic.countryCode) || "ZM"
        );
        const phoneLocals = buildPhoneFieldLocals({
          clinicDefaultCountry:
            (auth.clinic && auth.clinic.countryCode) ||
            (req.activeClinicContext &&
              req.activeClinicContext.healthcareOrganization &&
              req.activeClinicContext.healthcareOrganization.countryCode) ||
            null,
          selectedCountry: phoneParts.country,
        });

        const csrfToken = issuePageCsrf(res, env, isProduction);
        return res
          .status(200)
          .type("html")
          .send(
            renderPatientView("patient/profile", {
              csrfToken,
              csrfField: CSRF_FIELD,
              clinicKey: req.params.clinicKey,
              patientAuth: auth,
              profile: profileRow,
              phoneCountry: phoneParts.country,
              phoneNational: phoneParts.national,
              ...phoneLocals,
            })
          );
      } catch (err) {
        return next(err);
      }
    }
  );

  app.post(
    "/clinics/:clinicKey/patient/profile",
    loadPatientAuth,
    requirePatientAuth,
    async (req, res, next) => {
      try {
        const csrfValid = validateCsrf(req, req.body && req.body[CSRF_FIELD], env);
        if (!csrfValid) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res
            .status(403)
            .type("html")
            .send(
              renderPatientView("patient/profile", {
                csrfToken,
                csrfField: CSRF_FIELD,
                clinicKey: req.params.clinicKey,
                patientAuth: req.activeClinicPatientAuth,
                error: "Invalid security token. Please try again.",
              })
            );
        }

        const auth = req.activeClinicPatientAuth;

        const updated = await updatePatientProfile(getPool(), {
          patientId: auth.patient.id,
          organizationId: auth.organization.id,
          preferredName: req.body.preferredName,
          phone: req.body.phone,
          phoneCountry: req.body.phone_country,
          phoneNational: req.body.phone_national,
          email: req.body.email,
          addressLine1: req.body.addressLine1,
          addressLine2: req.body.addressLine2,
          addressCity: req.body.addressCity,
          addressProvince: req.body.addressProvince,
          addressPostalCode: req.body.addressPostalCode,
          addressCountryCode: req.body.addressCountryCode,
          preferredContactMethod: req.body.preferredContactMethod,
          country: String((req.body && req.body.phone_country) || "ZM").trim().toUpperCase() || "ZM",
        });

        const csrfToken = issuePageCsrf(res, env, isProduction);

        if (!updated.ok) {
          const profile = await getPatientProfile(getPool(), {
            patientId: auth.patient.id,
            organizationId: auth.organization.id,
          });

          return res
            .status(400)
            .type("html")
            .send(
              renderPatientView("patient/profile", {
                csrfToken,
                csrfField: CSRF_FIELD,
                clinicKey: req.params.clinicKey,
                patientAuth: auth,
                profile: profile.profile || auth.patient,
                error: "Profile update failed. Please check your details.",
              })
            );
        }

        const profile = await getPatientProfile(getPool(), {
          patientId: auth.patient.id,
          organizationId: auth.organization.id,
        });

        return res
          .status(200)
          .type("html")
          .send(
            renderPatientView("patient/profile", {
              csrfToken,
              csrfField: CSRF_FIELD,
              clinicKey: req.params.clinicKey,
              patientAuth: auth,
              profile: profile.profile || auth.patient,
              success: "Profile updated successfully.",
            })
          );
      } catch (err) {
        return next(err);
      }
    }
  );

  app.get(
    "/clinics/:clinicKey/patient/security",
    loadPatientAuth,
    requirePatientAuth,
    async (req, res, next) => {
      try {
        const csrfToken = issuePageCsrf(res, env, isProduction);
        return res
          .status(200)
          .type("html")
          .send(
            renderPatientView("patient/security", {
              csrfToken,
              csrfField: CSRF_FIELD,
              clinicKey: req.params.clinicKey,
              patientAuth: req.activeClinicPatientAuth,
            })
          );
      } catch (err) {
        return next(err);
      }
    }
  );

  app.get(
    "/clinics/:clinicKey/patient/data-boundaries",
    loadPatientAuth,
    requirePatientAuth,
    async (req, res, next) => {
      try {
        const csrfToken = issuePageCsrf(res, env, isProduction);
        return res
          .status(200)
          .type("html")
          .send(
            renderPatientView("patient/data-boundaries", {
              csrfToken,
              csrfField: CSRF_FIELD,
              clinicKey: req.params.clinicKey,
              patientAuth: req.activeClinicPatientAuth,
              pageTitle: "Patient data boundaries",
            })
          );
      } catch (err) {
        return next(err);
      }
    }
  );

  app.post(
    "/clinics/:clinicKey/patient/security",
    loadPatientAuth,
    requirePatientAuth,
    async (req, res, next) => {
      try {
        const csrfValid = validateCsrf(req, req.body && req.body[CSRF_FIELD], env);
        if (!csrfValid) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res
            .status(403)
            .type("html")
            .send(
              renderPatientView("patient/security", {
                csrfToken,
                csrfField: CSRF_FIELD,
                clinicKey: req.params.clinicKey,
                patientAuth: req.activeClinicPatientAuth,
                error: "Invalid security token. Please try again.",
              })
            );
        }

        const auth = req.activeClinicPatientAuth;
        const currentPassword = String((req.body && req.body.currentPassword) || "");
        const newPassword = String((req.body && req.body.newPassword) || "");

        if (!currentPassword || !newPassword) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res
            .status(400)
            .type("html")
            .send(
              renderPatientView("patient/security", {
                csrfToken,
                csrfField: CSRF_FIELD,
                clinicKey: req.params.clinicKey,
                patientAuth: auth,
                error: "Please provide current and new password.",
              })
            );
        }

        if (newPassword.length < 8) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res
            .status(400)
            .type("html")
            .send(
              renderPatientView("patient/security", {
                csrfToken,
                csrfField: CSRF_FIELD,
                clinicKey: req.params.clinicKey,
                patientAuth: auth,
                error: "New password must be at least 8 characters.",
              })
            );
        }

        const verified = await verifyPlatformIdentityPassword(getPool(), {
          identityId: auth.platformIdentity.id,
          password: currentPassword,
          recordFailure: true,
        });

        if (!verified.ok) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res
            .status(401)
            .type("html")
            .send(
              renderPatientView("patient/security", {
                csrfToken,
                csrfField: CSRF_FIELD,
                clinicKey: req.params.clinicKey,
                patientAuth: auth,
                error: "Current password is incorrect.",
              })
            );
        }

        const updated = await setPlatformIdentityPassword(getPool(), {
          identityId: auth.platformIdentity.id,
          password: newPassword,
          clearMustChangePassword: true,
        });

        if (!updated.ok) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res
            .status(400)
            .type("html")
            .send(
              renderPatientView("patient/security", {
                csrfToken,
                csrfField: CSRF_FIELD,
                clinicKey: req.params.clinicKey,
                patientAuth: auth,
                error: "Password change failed. Please try again.",
              })
            );
        }

        const csrfToken = issuePageCsrf(res, env, isProduction);
        return res
          .status(200)
          .type("html")
          .send(
            renderPatientView("patient/security", {
              csrfToken,
              csrfField: CSRF_FIELD,
              clinicKey: req.params.clinicKey,
              patientAuth: auth,
              success: "Password changed successfully.",
            })
          );
      } catch (err) {
        return next(err);
      }
    }
  );

  app.get("/clinics/:clinicKey/patient/verify-phone", async (req, res, next) => {
    try {
      const clinic = await resolveClinicContext(req.params.clinicKey);
      if (!clinic) {
        return sendPatientClinicNotFound(res, env, isProduction);
      }
      const csrfToken = issuePageCsrf(res, env, isProduction);
      return res
        .status(200)
        .type("html")
        .send(
          renderPatientView("patient/verify-phone", patientViewPayload(clinic, csrfToken))
        );
    } catch (err) {
      return next(err);
    }
  });

  app.post("/clinics/:clinicKey/patient/verify-phone", async (req, res, next) => {
    try {
      const clinicKey = req.params.clinicKey;
      const clinic = await resolveClinicContext(clinicKey);
      if (!clinic) {
        return sendPatientClinicNotFound(res, env, isProduction);
      }

      const csrfValid = validateCsrf(req, req.body && req.body[CSRF_FIELD], env);
      if (!csrfValid) {
        const csrfToken = issuePageCsrf(res, env, isProduction);
        return res
          .status(403)
          .type("html")
          .send(
            renderPatientView("patient/verify-phone", {
              ...patientViewPayload(clinic, csrfToken),
              error: "Invalid security token. Please try again.",
            })
          );
      }

      // Canonicalize reference phone for any future OTP / audit target.
      // SMS delivery is still disabled; do not weaken OTP controls when enabled.
      const {
        normalizePhoneNumber,
      } = require("../../platform/services/phoneNumberService");
      const phoneRaw =
        (req.body && req.body.phone_national) || "";
      if (String(phoneRaw).trim()) {
        const normalized = normalizePhoneNumber({
          phone: phoneRaw,
          phoneCountry: req.body.phone_country,
          phoneNational: req.body.phone_national,
          clinicDefaultCountry: clinic.countryCode || "ZM",
          required: true,
        });
        if (!normalized.ok) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res
            .status(400)
            .type("html")
            .send(
              renderPatientView("patient/verify-phone", {
                ...patientViewPayload(clinic, csrfToken),
                error: normalized.error || "Enter a valid phone number.",
                phoneCountry: req.body.phone_country,
              })
            );
        }
        // Canonical E.164 would be the OTP target when SMS is enabled:
        // normalized.e164
        void normalized.e164;
      }

      return res.redirect(303, `/clinics/${clinicKey}/patient/verification-success`);
    } catch (err) {
      return next(err);
    }
  });

  app.get("/clinics/:clinicKey/patient/verification-success", async (req, res, next) => {
    try {
      const clinic = await resolveClinicContext(req.params.clinicKey);
      if (!clinic) {
        return sendPatientClinicNotFound(res, env, isProduction);
      }
      const csrfToken = issuePageCsrf(res, env, isProduction);
      return res
        .status(200)
        .type("html")
        .send(
          renderPatientView(
            "patient/verification-success",
            patientViewPayload(clinic, csrfToken, {
              message:
                "No SMS was sent. Please contact the clinic if you need to verify your phone number.",
            })
          )
        );
    } catch (err) {
      return next(err);
    }
  });

  app.get("/clinics/:clinicKey/patient/recovery-verification", async (req, res, next) => {
    try {
      const clinic = await resolveClinicContext(req.params.clinicKey);
      if (!clinic) {
        return sendPatientClinicNotFound(res, env, isProduction);
      }
      const csrfToken = issuePageCsrf(res, env, isProduction);
      return res
        .status(200)
        .type("html")
        .send(
          renderPatientView(
            "patient/recovery-verification",
            patientViewPayload(clinic, csrfToken)
          )
        );
    } catch (err) {
      return next(err);
    }
  });

  app.get("/clinics/:clinicKey/patient/offline", async (req, res, next) => {
    try {
      const clinic = await resolveClinicContext(req.params.clinicKey);
      const csrfToken = issuePageCsrf(res, env, isProduction);
      return res
        .status(503)
        .type("html")
        .send(
          renderPatientView(
            "patient/offline",
            patientViewPayload(
              clinic || { clinicKey: req.params.clinicKey, clinic: null },
              csrfToken
            )
          )
        );
    } catch (err) {
      return next(err);
    }
  });

  app.get(
    "/clinics/:clinicKey/patient/link-guest-booking",
    loadPatientAuth,
    async (req, res, next) => {
      try {
        const clinic = await resolveClinicContext(req.params.clinicKey);
        if (!clinic) {
          return sendPatientClinicNotFound(res, env, isProduction);
        }
        const csrfToken = issuePageCsrf(res, env, isProduction);
        return res
          .status(200)
          .type("html")
          .send(
            renderPatientView(
              "patient/link-guest-booking",
              patientViewPayload(clinic, csrfToken, {
                patientAuth: req.activeClinicPatientAuth || { authenticated: false },
                activeNav: "link",
              })
            )
          );
      } catch (err) {
        return next(err);
      }
    }
  );

  app.post(
    "/clinics/:clinicKey/patient/link-guest-booking",
    loadPatientAuth,
    requirePatientAuth,
    linkBookingLimiter,
    async (req, res, next) => {
      try {
        const clinicKey = req.params.clinicKey;
        const clinic = await resolveClinicContext(clinicKey);
        if (!clinic) {
          return sendPatientClinicNotFound(res, env, isProduction);
        }

        const csrfValid = validateCsrf(req, req.body && req.body[CSRF_FIELD], env);
        if (!csrfValid) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res
            .status(403)
            .type("html")
            .send(
              renderPatientView("patient/link-guest-booking", {
                ...patientViewPayload(clinic, csrfToken, {
                  patientAuth: req.activeClinicPatientAuth,
                  activeNav: "link",
                  error: "Invalid security token. Please try again.",
                }),
              })
            );
        }

        const auth = req.activeClinicPatientAuth;
        const guestToken = String((req.body && req.body.guestToken) || "").trim();
        if (!guestToken) {
          const csrfToken = issuePageCsrf(res, env, isProduction);
          return res
            .status(400)
            .type("html")
            .send(
              renderPatientView("patient/link-guest-booking", {
                ...patientViewPayload(clinic, csrfToken, {
                  patientAuth: auth,
                  activeNav: "link",
                  error: "Please enter your guest booking token.",
                }),
              })
            );
        }

        const linked = await linkGuestBookingToPatient(getPool(), {
          guestToken,
          patientId: (auth.patient && auth.patient.id) || null,
          platformIdentityId: auth.platformIdentity.id,
          organizationId: auth.organization.id,
          healthcareOrganizationId: auth.healthcareOrganization.id,
        });

        const csrfToken = issuePageCsrf(res, env, isProduction);

        if (!linked.ok) {
          let errorMsg = "Could not link this booking. Please check your token.";
          if (linked.code === "link_conflict") {
            errorMsg = "This booking belongs to another patient. Please contact the clinic.";
          } else if (linked.code === "invalid_guest_token") {
            errorMsg = "Invalid or expired guest token.";
          }

          return res
            .status(400)
            .type("html")
            .send(
              renderPatientView("patient/link-guest-booking", {
                ...patientViewPayload(clinic, csrfToken, {
                  patientAuth: auth,
                  activeNav: "link",
                  error: errorMsg,
                }),
              })
            );
        }

        return res
          .status(200)
          .type("html")
          .send(
            renderPatientView("patient/link-guest-booking", {
              ...patientViewPayload(clinic, csrfToken, {
                patientAuth: auth,
                activeNav: "link",
                success: `Booking ${linked.requestNumber} has been linked to your account.`,
              }),
            })
          );
      } catch (err) {
        return next(err);
      }
    }
  );
}

module.exports = {
  registerActiveClinicPatientPortalRoutes,
};
