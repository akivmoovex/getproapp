"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { financialPostingEnabled } = require("../../../src/activeclinic/communityBenefits/flags");

const ROOT = path.join(__dirname, "../../..");

describe("community benefits contracts", () => {
  it("keeps the schema unapplied, posting disabled, and the test actor off the clinic server", () => {
    const otpMigration = fs.readFileSync(path.join(ROOT, "db/migrations/platform/048_otp_challenges.sql"), "utf8");
    assert.match(otpMigration, /CREATE TABLE IF NOT EXISTS platform\.otp_challenges/);
    assert.doesNotMatch(otpMigration, /\b(DROP|DELETE|TRUNCATE)\b/i);
    assert.equal(fs.existsSync(path.join(ROOT, "db/migrations/activeclinic/049_community_benefits.sql")), false);
    const sql = fs.readFileSync(path.join(ROOT, "docs/qa/community-benefits/V2132_COMMUNITY_BENEFITS_SCHEMA.sql"), "utf8");
    const statements = sql.split("\n").filter((line) => !line.trim().startsWith("--")).join("\n");
    assert.match(sql, /NOT APPLIED/);
    assert.match(sql, /community_memberships/);
    assert.match(sql, /clinic_acquisitions/);
    assert.match(statements, /CREATE TABLE IF NOT EXISTS/);
    assert.match(statements, /DEFAULT 'INACTIVE'/);
    assert.match(statements, /legal_approval/);
    assert.doesNotMatch(statements, /DROP TABLE|DELETE FROM|TRUNCATE/i);
    assert.equal(financialPostingEnabled(), false);
    const server = fs.readFileSync(path.join(ROOT, "src/activeclinic/http/activeClinicFoundationServer.js"), "utf8");
    assert.match(server, /allowTestActor: false/);
    const nav = fs.readFileSync(path.join(ROOT, "src/activeclinic/services/activeClinicNavigation.js"), "utf8");
    const frozen = nav.slice(nav.indexOf("const NAV_ITEMS"), nav.indexOf("]);", nav.indexOf("const NAV_ITEMS")));
    assert.match(nav, /communityBenefitsEnabled/);
    assert.equal(frozen.includes("community_check_in"), false);
  });
});
