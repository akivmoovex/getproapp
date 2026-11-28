"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { runGated } = require("./v13AuthorizedScenarios");
const { runSharedOtpPersistence } = require("./g185SharedOtpPersistence");

describe("G185 shared OTP persistence", () => {
  it("persists challenges across two workers when the reviewed disposable schema is present", async (t) => {
    await runGated(t, "G185", async (pool, connectionString) => {
      const relation = await pool.query(`SELECT to_regclass('platform.otp_challenges') AS rel`);
      const buckets = await pool.query(`SELECT to_regclass('platform.otp_rate_buckets') AS rel`);
      if (!relation.rows[0].rel || !buckets.rows[0].rel) {
        const error = new Error(
          "BLOCKED_BY_SCHEMA: platform.otp_challenges is not present. Refusing to create it."
        );
        error.code = "BLOCKED_BY_SCHEMA";
        throw error;
      }
      const migration = fs.readFileSync(
        path.join(__dirname, "../../../db/migrations/platform/048_otp_challenges.sql"),
        "utf8"
      );
      assert.match(migration, /CREATE TABLE IF NOT EXISTS platform\.otp_challenges/);
      assert.doesNotMatch(migration, /\b(DROP|DELETE|TRUNCATE)\b/i);
      const before = await pool.query(`SELECT count(*)::int AS n FROM platform.otp_challenges`);
      const beforeBuckets = await pool.query(`SELECT count(*)::int AS n FROM platform.otp_rate_buckets`);
      await pool.query(migration);
      const after = await pool.query(`SELECT count(*)::int AS n FROM platform.otp_challenges`);
      const afterBuckets = await pool.query(`SELECT count(*)::int AS n FROM platform.otp_rate_buckets`);
      assert.equal(after.rows[0].n, before.rows[0].n);
      assert.equal(afterBuckets.rows[0].n, beforeBuckets.rows[0].n);
      const ledger = await pool.query(
        `SELECT count(*)::int AS n FROM platform.schema_migrations WHERE module = 'platform' AND version = '048'`
      );
      assert.equal(ledger.rows[0].n, 0);
      await runSharedOtpPersistence(pool, connectionString);
    });
  });
});
