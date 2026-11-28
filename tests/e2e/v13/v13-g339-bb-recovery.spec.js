"use strict";

const crypto = require("crypto");
const { test, expect } = require("@playwright/test");
const { Client } = require("pg");
const bcrypt = require("bcryptjs");
const { startResendMock, readResendCode } = require("./g339-resend-mock.cjs");

const PASSWORD = "V13-G339-reset-9!";
const EMAIL_SUFFIX = "@g339bb.v13d19.example";

function hold(testInfo, name) {
  if (
    process.env.GETPRO_V13_BROWSER_AUTHORIZED !== "1" ||
    process.env.GETPRO_OTP_QA_EMAIL !== "ACTIVE" ||
    process.env.GETPRO_OTP_PROVIDER !== "resend"
  ) {
    testInfo.annotations.push({ type: "v13-result", description: "NOT_RUN" });
    throw new Error(`NOT_RUN: ${name} waits for the mocked Resend QA switch`);
  }
}

async function withIsolatedDb(work) {
  const client = new Client({
    host: "127.0.0.1",
    port: 55432,
    user: "v13_regression_213101",
    database: "getpro_v13_e2e_g78d2301",
    password: String(process.env.PGPASSWORD || ""),
    ssl: false,
  });
  await client.connect();
  try {
    return await work(client);
  } finally {
    await client.end();
  }
}

async function provision(client, home, stamp, label) {
  const church = await client.query(
    `SELECT id FROM blessboard.churches WHERE church_key = 'v13d19-church-a'`
  );
  const email = `${label}${stamp}${EMAIL_SUFFIX}`;
  const passwordHash = await bcrypt.hash("V13-G339-old-9!", 8);
  const user = await client.query(
    `INSERT INTO blessboard.users
       (email_normalized, email_display, password_hash, status, display_name,
        email_verified_at, password_changed_at, password_change_required)
     VALUES ($1, $1, $2, 'active', 'G339 Recover', now(), now(), false)
     RETURNING id`,
    [email, passwordHash]
  );
  const row = await client.query(
    `INSERT INTO blessboard.members
       (church_id, user_id, first_name, last_name, email_normalized, email_display,
        member_number, status, portal_access_status, phone_verification_required)
     VALUES ($1, $2, 'G339', 'Recover', $3, $3, $4, 'active', 'active', false)
     RETURNING member_number`,
    [church.rows[0].id, user.rows[0].id, email, `G339${label}${stamp}`.slice(0, 24)]
  );
  const branch = await client.query(
    `SELECT id FROM blessboard.branches WHERE church_id = $1 AND status = 'active' ORDER BY created_at ASC LIMIT 1`,
    [church.rows[0].id]
  );
  await client.query(
    `INSERT INTO blessboard.member_branch_memberships
       (member_id, branch_id, membership_status, is_primary)
     SELECT id, $2, 'active', true FROM blessboard.members WHERE user_id = $1`,
    [user.rows[0].id, branch.rows[0].id]
  );
  return { home, number: row.rows[0].member_number, email };
}

test.describe("V13 BB member recovery Resend OTP", () => {
  const members = {};

  test.beforeAll(async () => {
    await startResendMock();
    const contextHash = crypto.createHash("sha256").update("otp-ctx:blessboard.forgot_password").digest("hex");
    await withIsolatedDb((client) => client.query(
      `DELETE FROM platform.otp_rate_buckets WHERE bucket_key = ANY($1::text[])`,
      [[`context:${contextHash}:password_recovery`, "provider:interface:email"]]
    ));
    const home = String(process.env.E2E_BB_PUBLIC_HOME_PATH || "");
    const stamp = Date.now();
    await withIsolatedDb(async (client) => {
      members.success = await provision(client, home, stamp, "ok");
      members.wrong = await provision(client, home, stamp, "bad");
      members.expired = await provision(client, home, stamp, "exp");
      members.replay = await provision(client, home, stamp, "rep");
      members.cross = await provision(client, home, stamp, "x");
    });
  });

  test.afterAll(async () => {
    await withIsolatedDb(async (client) => {
      const members = await client.query(
        `SELECT id, user_id FROM blessboard.members WHERE email_normalized LIKE $1`,
        [`%${EMAIL_SUFFIX}`]
      );
      const memberIds = members.rows.map((row) => row.id);
      const userIds = members.rows.map((row) => row.user_id);
      if (memberIds.length) {
        await client.query(`DELETE FROM blessboard.member_branch_memberships WHERE member_id = ANY($1::uuid[])`, [memberIds]);
        await client.query(`DELETE FROM blessboard.members WHERE id = ANY($1::uuid[])`, [memberIds]);
      }
      if (userIds.length) {
        await client.query(`DELETE FROM platform.otp_challenges WHERE account_id = ANY($1::uuid[])`, [userIds]);
        await client.query(`DELETE FROM blessboard.users WHERE id = ANY($1::uuid[])`, [userIds]);
      }
    });
  });

  test("a wrong code ends recovery without a session", async ({ page }, testInfo) => {
    hold(testInfo, "BB-RECOVERY-WRONG");
    const member = members.wrong;
    await page.goto(`${member.home}/member/forgot-password`);
    await page.locator("input[name='member_number']").fill(member.number);
    await page.locator("form").filter({ has: page.locator("input[name='member_number']") }).locator("button[type='submit']").click();
    await expect(page.locator("input[name='code']")).toBeVisible();
    await page.locator("input[name='code']").fill("000000");
    await page.locator("input[name='password']").fill(PASSWORD);
    await page.locator("input[name='password_confirm']").fill(PASSWORD);
    await page.locator("button[type='submit']").click();
    await expect(page.locator("body")).toContainText("Verification failed");
    const cookies = await page.context().cookies();
    expect(cookies.some((cookie) => /sid/.test(cookie.name) && cookie.value)).toBe(false);
  });

  test("a provider-accepted code resets the password without a session", async ({ page }, testInfo) => {
    hold(testInfo, "BB-RECOVERY-RESEND");
    const member = members.success;
    await page.goto(`${member.home}/member/forgot-password`);
    await page.locator("input[name='member_number']").fill(member.number);
    await page.locator("form").filter({ has: page.locator("input[name='member_number']") }).locator("button[type='submit']").click();
    await expect(page.locator("input[name='code']")).toBeVisible();
    const attemptId = await page.locator("input[name='verification_id']").inputValue();
    const code = await readResendCode(attemptId);
    expect(code).toMatch(/^\d{6}$/);
    await expect(page.locator("body")).not.toContainText(code);
    await page.locator("input[name='code']").fill(code);
    await page.locator("input[name='password']").fill(PASSWORD);
    await page.locator("input[name='password_confirm']").fill(PASSWORD);
    await page.locator("button[type='submit']").click();
    await expect(page.locator("body")).toContainText("Password updated");
    const cookies = await page.context().cookies();
    expect(cookies.some((cookie) => /sid/.test(cookie.name) && cookie.value)).toBe(false);
  });

  test("an expired code does not reset the password", async ({ page }, testInfo) => {
    hold(testInfo, "BB-RECOVERY-EXPIRED");
    const member = members.expired;
    await page.goto(`${member.home}/member/forgot-password`);
    await page.locator("input[name='member_number']").fill(member.number);
    await page.locator("form").filter({ has: page.locator("input[name='member_number']") }).locator("button[type='submit']").click();
    const attemptId = await page.locator("input[name='verification_id']").inputValue();
    await withIsolatedDb((client) => client.query(
      `UPDATE platform.otp_challenges
          SET expires_at = created_at + ((clock_timestamp() - created_at) / 2)
        WHERE attempt_id = $1 AND created_at < clock_timestamp()`,
      [attemptId]
    ));
    const code = await readResendCode(attemptId);
    await page.locator("input[name='code']").fill(code);
    await page.locator("input[name='password']").fill(PASSWORD);
    await page.locator("input[name='password_confirm']").fill(PASSWORD);
    await page.locator("button[type='submit']").click();
    await expect(page.locator("body")).toContainText("Verification failed");
    const cookies = await page.context().cookies();
    expect(cookies.some((cookie) => /sid/.test(cookie.name) && cookie.value)).toBe(false);
  });

  test("one code resets the password once", async ({ page }, testInfo) => {
    hold(testInfo, "BB-RECOVERY-REPLAY");
    const member = members.replay;
    await page.goto(`${member.home}/member/forgot-password`);
    await page.locator("input[name='member_number']").fill(member.number);
    await page.locator("form").filter({ has: page.locator("input[name='member_number']") }).locator("button[type='submit']").click();
    const attemptId = await page.locator("input[name='verification_id']").inputValue();
    const code = await readResendCode(attemptId);
    const csrf = await page.locator("input[name='_csrf']").inputValue();
    const draft = await page.locator("input[name='draft_token']").inputValue();
    const form = {
      _csrf: csrf,
      draft_token: draft,
      verification_id: attemptId,
      code,
      password: PASSWORD,
      password_confirm: PASSWORD,
    };
    const first = await page.request.post(`${member.home}/member/forgot-password/verify`, { form, maxRedirects: 0 });
    expect(first.status()).toBeLessThan(400);
    const second = await page.request.post(`${member.home}/member/forgot-password/verify`, { form, maxRedirects: 0 });
    expect(second.status()).toBeGreaterThanOrEqual(400);
    const cookies = await page.context().cookies();
    expect(cookies.some((cookie) => /sid/.test(cookie.name) && cookie.value)).toBe(false);
  });

  test("a code from one church is rejected on another church", async ({ page }, testInfo) => {
    hold(testInfo, "BB-RECOVERY-CROSS");
    const member = members.cross;
    await page.goto(`${member.home}/member/forgot-password`);
    await page.locator("input[name='member_number']").fill(member.number);
    await page.locator("form").filter({ has: page.locator("input[name='member_number']") }).locator("button[type='submit']").click();
    const attemptId = await page.locator("input[name='verification_id']").inputValue();
    const code = await readResendCode(attemptId);
    const otherHome = member.home.replace("church-a", "church-b");
    const crossed = await page.request.post(`${otherHome}/member/forgot-password/verify`, {
      form: {
        _csrf: await page.locator("input[name='_csrf']").inputValue(),
        draft_token: await page.locator("input[name='draft_token']").inputValue(),
        verification_id: attemptId,
        code,
        password: PASSWORD,
        password_confirm: PASSWORD,
      },
      maxRedirects: 0,
    });
    expect(crossed.status()).toBeGreaterThanOrEqual(400);
    expect(await crossed.text()).toMatch(/Verification failed|Recovery session expired|Recovery unsuccessful/i);
    const cookies = await page.context().cookies();
    expect(cookies.some((cookie) => /sid/.test(cookie.name) && cookie.value)).toBe(false);
  });
});
