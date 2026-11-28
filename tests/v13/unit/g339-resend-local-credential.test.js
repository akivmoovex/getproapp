"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("child_process");
const path = require("path");
const { qaEmailOtpActive } = require("../../../src/platform/otp/qaEmailOtp");
const { diagnoseResendOtpTransport } = require("../../../src/platform/email/resendOtpTransport");
const { createResendAdapter, RESEND_EMAILS_URL } = require("../../../src/platform/email/resendEmailAdapter");
const {
  FILE_NAME,
  loadQaResendCredential,
  probeResendDomains,
} = require("../helpers/qaResendLocalCredential.cjs");

const ROOT = path.resolve(__dirname, "../../..");

describe("local Resend QA credential", () => {
  it("is gitignored and a key alone does not activate OTP", () => {
    const ignored = execFileSync("git", ["check-ignore", "-q", FILE_NAME], {
      cwd: ROOT,
      encoding: "utf8",
    });
    assert.equal(ignored, "");
    assert.equal(qaEmailOtpActive({ RESEND_API_KEY: "re_local_file_not_activation" }), false);
    assert.equal(qaEmailOtpActive({}), false);
  });

  it("uses the local key only for a read-only provider check", async () => {
    const loaded = loadQaResendCredential(ROOT);
    assert.equal(qaEmailOtpActive({ RESEND_API_KEY: loaded.key }), false);
    if (!loaded.available) {
      assert.equal(loaded.reason, "file_missing");
      assert.equal(loaded.key, "");
      return;
    }
    assert.equal(loaded.reason, "ready");
    assert.ok(loaded.key.startsWith("re_"), "local credential prefix was not accepted");

    const calls = [];
    const adapter = createResendAdapter({
      apiKey: loaded.key,
      from: "BlessBoard QA <qa-blessboard@pronline.org>",
      maxAttempts: 1,
      fetchImpl: async (url, init) => {
        calls.push({ url, authorization: init.headers.Authorization });
        return { ok: true, status: 200, async text() { return JSON.stringify({ id: "email_local_probe" }); } };
      },
    });
    const sent = await adapter.send({
      recipient: "qa-recipient@pronline.org",
      subject: "local credential binding",
      text: "binding check",
      html: "<p>binding check</p>",
      idempotencyKey: "g339-local-credential-binding",
    });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, RESEND_EMAILS_URL);
    assert.ok(
      calls[0].authorization === `Bearer ${loaded.key}`,
      "shared adapter did not attach the local credential"
    );
    assert.equal(sent.accepted, true);
    assert.equal(sent.delivered, false);

    for (const product of ["activeclinic", "blessboard"]) {
      const diagnosis = diagnoseResendOtpTransport(
        { RESEND_API_KEY: loaded.key },
        product
      );
      assert.equal(diagnosis.apiKeyConfigured, true);
      assert.equal(diagnosis.liveSendAuthorized, false);
    }

    const probe = await probeResendDomains(loaded.key);
    const sendOnly = probe.status === 401 && probe.errorName === "restricted_api_key";
    const readable = probe.status === 200 && probe.parseOk === true;
    assert.ok(sendOnly || readable, `domains probe status ${probe.status}`);
    assert.ok(Array.isArray(probe.domains));
    if (sendOnly) assert.equal(probe.domains.length, 0);
  });

  it("classifies a send-only domains response without a live email", async () => {
    const probe = await probeResendDomains("re_test_key_not_a_secret", async () => ({
      status: 401,
      async text() {
        return JSON.stringify({
          name: "restricted_api_key",
          message: "This API key is restricted to only send emails",
        });
      },
    }));
    assert.equal(probe.status, 401);
    assert.equal(probe.errorName, "restricted_api_key");
    assert.equal(probe.parseOk, false);
    assert.deepEqual(probe.domains, []);
    assert.equal(qaEmailOtpActive({ RESEND_API_KEY: "re_test_key_not_a_secret" }), false);
  });
});
