"use strict";

/**
 * Reads the gitignored local QA credential file.
 * The key stays in memory. Callers must not log it, write it, or send mail with it.
 * This helper is for tests. Application startup does not load this file.
 */

const fs = require("fs");
const path = require("path");

const FILE_NAME = ".env.qa.local";

function parseEnv(text) {
  const env = {};
  for (const line of String(text || "").split(/\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 1) continue;
    const name = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith("\"") && value.endsWith("\"")) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[name] = value;
  }
  return env;
}

function loadQaResendCredential(root) {
  const file = path.join(root, FILE_NAME);
  if (!fs.existsSync(file)) {
    return { available: false, reason: "file_missing", key: "", names: [] };
  }
  let text = "";
  try {
    text = fs.readFileSync(file, "utf8");
  } catch {
    return { available: false, reason: "file_unreadable", key: "", names: [] };
  }
  const env = parseEnv(text);
  const key = String(env.RESEND_API_KEY || "").trim();
  if (!key) {
    return { available: false, reason: "missing_name", key: "", names: Object.keys(env) };
  }
  if (!key.startsWith("re_")) {
    return { available: false, reason: "unexpected_prefix", key: "", names: Object.keys(env) };
  }
  return { available: true, reason: "ready", key, names: Object.keys(env) };
}

async function probeResendDomains(apiKey, fetchImpl) {
  const impl = fetchImpl || fetch;
  const response = await impl("https://api.resend.com/domains", {
    method: "GET",
    redirect: "manual",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/json",
    },
  });
  const body = await response.text();
  let domains = [];
  let errorName = "";
  if (body) {
    try {
      const parsed = JSON.parse(body);
      const name = String((parsed && parsed.name) || "");
      if (name && !name.includes("re_") && name.length <= 80) errorName = name;
      if (response.status === 200) {
        const rows = Array.isArray(parsed && parsed.data) ? parsed.data : [];
        domains = rows.map((row) => ({
          name: String((row && row.name) || ""),
          status: String((row && row.status) || ""),
        }));
      }
    } catch {
      return { status: response.status, domains: [], errorName: "", parseOk: false };
    }
  }
  return {
    status: response.status,
    domains,
    errorName,
    parseOk: response.status === 200,
  };
}

module.exports = {
  FILE_NAME,
  loadQaResendCredential,
  probeResendDomains,
};
