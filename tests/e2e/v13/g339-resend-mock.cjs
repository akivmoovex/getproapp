"use strict";

const http = require("http");

const codes = new Map();
let server = null;

function startResendMock() {
  if (process.env.GETPRO_OTP_QA_EMAIL !== "ACTIVE") return Promise.resolve();
  if (server) return Promise.resolve();
  server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    if (req.method === "GET") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ code: codes.get(url.searchParams.get("attemptId")) || "" }));
      return;
    }
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      let text = "";
      try {
        text = JSON.parse(Buffer.concat(chunks).toString("utf8")).text || "";
      } catch {
        text = "";
      }
      const match = String(text).match(/\b(\d{6})\b/);
      const key = String(req.headers["idempotency-key"] || "");
      if (key && match) codes.set(key, match[1]);
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ id: "email_g339" }));
    });
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(4401, "127.0.0.1", resolve);
  });
}

async function readResendCode(attemptId) {
  const response = await fetch(
    `http://127.0.0.1:4401/codes?attemptId=${encodeURIComponent(attemptId)}`
  );
  const body = await response.json();
  return String(body.code || "");
}

module.exports = {
  startResendMock,
  readResendCode,
};
