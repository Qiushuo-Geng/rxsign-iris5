/* =========================================================================
 * RxSign dev server
 * -------------------------------------------------------------------------
 * Serves the static prototype and exposes a small backend seam:
 *  - GET  /api/config          runtime config injected as window.__RX_CONFIG__
 *  - POST /api/client-secret  mints a short-lived Sign-Speak client secret
 *                              (s8k_cs_) server-side. The secret key
 *                              (s8k_sk_) NEVER leaves this process.
 *
 * Environment:
 *   PORT                  listen port (default 3199)
 *   RX_SPEAK_MODE         "mock" (default) | "live"
 *   SIGN_SPEAK_API_KEY    secret key for minting client secrets (live only)
 * ========================================================================= */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.PORT || 3199);
const API_BASE = "https://api.sign-speak.com/v1";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8"
};

const config = {
  mode: process.env.RX_SPEAK_MODE === "live" ? "live" : "mock",
  apiBase: API_BASE,
  model: "iris.5.glance",
  clientSecretEndpoint: "/api/client-secret"
};

function sendJSON(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(payload);
}

async function handleClientSecret(req, res) {
  if (config.mode !== "live") {
    return sendJSON(res, 501, { error: "server is in mock mode; set RX_SPEAK_MODE=live" });
  }
  const secretKey = process.env.SIGN_SPEAK_API_KEY;
  if (!secretKey) {
    return sendJSON(res, 501, { error: "SIGN_SPEAK_API_KEY is not set on the server" });
  }
  let body = "";
  req.on("data", (chunk) => { body += chunk; });
  req.on("end", async () => {
    try {
      const upstream = await fetch(`${API_BASE}/realtime/client_secrets`, {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + secretKey,
          "Content-Type": "application/json"
        },
        body: body || JSON.stringify({ session: { modalities: ["slr"], slr: { model: config.model } } })
      });
      const text = await upstream.text();
      res.writeHead(upstream.status, { "Content-Type": "application/json; charset=utf-8" });
      res.end(text);
    } catch (err) {
      sendJSON(res, 502, { error: "upstream unreachable: " + err.message });
    }
  });
}

function serveStatic(req, res) {
  let urlPath = decodeURIComponent(req.url.split("?")[0]);
  if (urlPath === "/") urlPath = "/index.html";
  const filePath = path.join(ROOT, urlPath);
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403); res.end("Forbidden"); return;
  }
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); res.end("Not found"); return; }
    const ext = path.extname(filePath);
    let body = data;
    if (ext === ".html") {
      const inject = `<script>window.__RX_CONFIG__=${JSON.stringify(config)};</script>`;
      body = Buffer.from(data.toString("utf-8").replace("</head>", inject + "\n</head>"));
    }
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    res.end(body);
  });
}

const server = http.createServer((req, res) => {
  if (req.url === "/api/config") return sendJSON(res, 200, config);
  if (req.url === "/api/client-secret" && req.method === "POST") return handleClientSecret(req, res);
  return serveStatic(req, res);
});

server.listen(PORT, () => {
  console.log(`RxSign dev server: http://127.0.0.1:${PORT} (mode: ${config.mode})`);
});
