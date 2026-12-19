/* =========================================================================
 * RxSign dev server — static prototype + server-side Sign-Speak bridge
 * -------------------------------------------------------------------------
 * The browser never holds a Sign-Speak secret key (s8k_sk_). This local
 * server keeps SIGN_SPEAK_API_KEY in process memory and exposes narrow
 * same-origin endpoints:
 *
 *  GET  /api/config                  runtime config injected as window.__RX_CONFIG__
 *  POST /api/client-secret           mint a short-lived s8k_cs_ for WebRTC
 *  POST /api/recognize-video         raw video upload → Sign-Speak /files →
 *                                    /sign/translations → poll → transcript
 *  POST /api/generate-avatar         text → /sign/generations (slg.3.md)
 *  GET  /api/avatar-jobs/:id         poll a sign-generation job
 *  POST /api/speak                   text → /audio/speech → MP3 bytes
 *
 * Environment:
 *   PORT                  listen port (default 3199)
 *   RX_SPEAK_MODE         "mock" (default) | "live"
 *   SIGN_SPEAK_API_KEY    secret key for server-side Sign-Speak calls (live only)
 *
 * Real API used in verification (2026-12-19): slg.3.md generated a 5.075 s
 * avatar clip; iris.5.glance translated it back with confidence 0.9934;
 * tts.1 returned a valid 23 KB MP3. See ../live_evidence/summary.json.
 * ========================================================================= */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.PORT || 3199);
const API_BASE = process.env.SIGN_SPEAK_API_BASE || "https://api.sign-speak.com/v1";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".mp4": "video/mp4",
  ".mp3": "audio/mpeg"
};

const config = {
  mode: process.env.RX_SPEAK_MODE === "live" ? "live" : "mock",
  apiBase: API_BASE,
  model: process.env.RX_SLR_MODEL || "iris.5.glance",
  slgModel: process.env.RX_SLG_MODEL || "slg.3.md",
  ttsModel: process.env.RX_TTS_MODEL || "tts.1",
  avatar: process.env.RX_AVATAR || "default-female",
  clientSecretEndpoint: "/api/client-secret",
  recognizeEndpoint: "/api/recognize-video",
  avatarEndpoint: "/api/generate-avatar",
  avatarJobEndpoint: "/api/avatar-jobs",
  speakEndpoint: "/api/speak"
};

function sendJSON(res, status, body) {
  if (res.writableEnded) return;
  const payload = JSON.stringify(body);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(payload);
}

function sendError(res, status, code, message) {
  sendJSON(res, status, { error: { code, message } });
}

function requireLive() {
  if (config.mode !== "live") {
    const err = new Error("server is in mock mode; set RX_SPEAK_MODE=live");
    err.status = 501; err.code = "mock_mode";
    throw err;
  }
  if (!process.env.SIGN_SPEAK_API_KEY) {
    const err = new Error("SIGN_SPEAK_API_KEY is not set on the server");
    err.status = 501; err.code = "live_unavailable";
    throw err;
  }
}

function readBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        const err = new Error("request body too large");
        err.status = 413; err.code = "payload_too_large";
        req.destroy();
        reject(err);
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function readJSON(req, maxBytes = 2 * 1024 * 1024) {
  const buf = await readBody(req, maxBytes);
  if (!buf.length) return {};
  try {
    return JSON.parse(buf.toString("utf-8"));
  } catch (_) {
    const err = new Error("invalid JSON body");
    err.status = 400; err.code = "invalid_json";
    throw err;
  }
}

async function signSpeakFetch(endpoint, options = {}) {
  requireLive();
  const { timeoutMs = 60000, headers = {}, maxAttempts = 4, ...init } = options;
  let lastErr;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(API_BASE + endpoint, Object.assign({}, init, {
        headers: Object.assign({ Authorization: "Bearer " + process.env.SIGN_SPEAK_API_KEY }, headers),
        signal: AbortSignal.timeout(timeoutMs)
      }));
      if ([429, 502, 503, 504].includes(res.status) && attempt < maxAttempts) {
        const retryAfter = Number(res.headers.get("retry-after") || 0);
        await res.arrayBuffer().catch(() => {});
        const waitMs = retryAfter ? retryAfter * 1000 : 1500 * attempt;
        console.warn(`[rxsign] ${endpoint} HTTP ${res.status}; retry ${attempt + 1}/${maxAttempts} in ${waitMs} ms`);
        await sleep(waitMs);
        continue;
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (attempt >= maxAttempts) break;
      const waitMs = 1500 * attempt;
      console.warn(`[rxsign] ${endpoint} network error; retry ${attempt + 1}/${maxAttempts} in ${waitMs} ms`);
      await sleep(waitMs);
    }
  }
  throw lastErr || new Error("upstream request failed");
}

async function readUpstreamJSON(res) {
  const text = await res.text();
  try { return JSON.parse(text); } catch (_) { return { raw: text.slice(0, 2000) }; }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* -------------------------- route handlers -------------------------- */

async function handleClientSecret(req, res) {
  const body = await readJSON(req);
  const upstream = await signSpeakFetch("/realtime/client_secrets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body.session ? body : {
      session: { modalities: ["slr"], slr: { model: config.model } }
    })
  });
  const data = await readUpstreamJSON(upstream);
  sendJSON(res, upstream.status, data);
}

async function handleGenerateAvatar(req, res) {
  const body = await readJSON(req);
  const text = String(body.text || "").trim();
  if (!text || text.length > 1000) {
    return sendError(res, 400, "bad_input", "text must be 1–1000 characters");
  }
  const upstream = await signSpeakFetch("/sign/generations", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": req.headers["idempotency-key"] || crypto.randomUUID()
    },
    body: JSON.stringify({
      model: config.slgModel,
      avatar: body.avatar || config.avatar,
      size: "720p",
      input: { text },
      metadata: { project: "rxsign" }
    })
  });
  const data = await readUpstreamJSON(upstream);
  sendJSON(res, upstream.status, data);
}

async function handleAvatarJob(req, res, id) {
  if (!/^[A-Za-z0-9_-]+$/.test(id)) return sendError(res, 400, "bad_id", "invalid job id");
  const upstream = await signSpeakFetch("/sign/generations/" + id, { method: "GET" });
  const data = await readUpstreamJSON(upstream);
  sendJSON(res, upstream.status, data);
}

async function handleSpeak(req, res) {
  const body = await readJSON(req);
  const text = String(body.text || "").trim();
  if (!text || text.length > 4096) {
    return sendError(res, 400, "bad_input", "text must be 1–4096 characters");
  }
  const upstream = await signSpeakFetch("/audio/speech", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: config.ttsModel,
      input: text,
      voice: body.voice || config.avatar,
      language: body.language || "en"
    }),
    timeoutMs: 90000
  });
  const ab = await upstream.arrayBuffer();
  if (!upstream.ok) {
    const textBody = Buffer.from(ab).toString("utf-8");
    res.writeHead(upstream.status, { "Content-Type": "application/json; charset=utf-8" });
    res.end(textBody);
    return;
  }
  res.writeHead(200, {
    "Content-Type": upstream.headers.get("content-type") || "audio/mpeg",
    "Content-Length": ab.byteLength,
    "Cache-Control": "no-store"
  });
  res.end(Buffer.from(ab));
}

async function handleRecognizeVideo(req, res) {
  const contentType = String(req.headers["content-type"] || "video/mp4").split(";")[0].trim() || "video/mp4";
  const rawName = String(req.headers["x-file-name"] || "input.mp4");
  const filename = rawName.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 120) || "input.mp4";
  const video = await readBody(req, 80 * 1024 * 1024);
  if (!video.length) return sendError(res, 400, "bad_input", "empty video body");

  // 1. Upload to Sign-Speak. `purpose` MUST precede `file`.
  // Rebuild the FormData on each retry (a consumed FormData is not reusable).
  let uploadRes;
  let file;
  for (let attempt = 1; attempt <= 4; attempt++) {
    const form = new FormData();
    form.append("purpose", "input");
    form.append("file", new Blob([video], { type: contentType }), filename);
    uploadRes = await signSpeakFetch("/files", { method: "POST", body: form, timeoutMs: 180000, maxAttempts: 1 });
    file = await readUpstreamJSON(uploadRes);
    if (uploadRes.ok) break;
    if ([429, 502, 503, 504].includes(uploadRes.status) && attempt < 4) {
      console.warn(`[rxsign] /files HTTP ${uploadRes.status}; retry ${attempt + 1}/4`);
      await sleep(1500 * attempt);
      continue;
    }
    return sendJSON(res, uploadRes.status, file);
  }
  if (!uploadRes || !uploadRes.ok) return sendJSON(res, uploadRes ? uploadRes.status : 502, file || {});

  // 2. Wait for the file to become ready.
  for (let i = 0; i < 30 && file.status === "processing"; i++) {
    await sleep(1500);
    const pollRes = await signSpeakFetch("/files/" + encodeURIComponent(file.id), { method: "GET" });
    file = await readUpstreamJSON(pollRes);
    if (!pollRes.ok) return sendJSON(res, pollRes.status, file);
  }
  if (file.status !== "ready") {
    return sendError(res, 422, "media_rejected", "file not ready: " + (file.status || "unknown"));
  }

  // 3. Create a translation job.
  const txRes = await signSpeakFetch("/sign/translations", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": req.headers["idempotency-key"] || crypto.randomUUID()
    },
    body: JSON.stringify({
      model: config.model,
      input: { file_id: file.id },
      response_format: "json",
      metadata: { project: "rxsign" }
    })
  });
  let job = await readUpstreamJSON(txRes);
  if (!txRes.ok) return sendJSON(res, txRes.status, job);

  // 4. Poll until completed (up to 180 s).
  for (let i = 0; i < 90 && job.status !== "completed" && job.status !== "failed" && job.status !== "canceled"; i++) {
    await sleep(2000);
    const pollRes = await signSpeakFetch("/sign/translations/" + encodeURIComponent(job.id), { method: "GET" });
    job = await readUpstreamJSON(pollRes);
    if (!pollRes.ok) return sendJSON(res, pollRes.status, job);
  }
  if (job.status !== "completed") {
    return sendError(res, 504, "job_failed", "translation ended " + job.status);
  }
  sendJSON(res, 200, {
    text: (job.text || "").trim(),
    segments: job.segments || [],
    confidence: job.confidence ?? null,
    jobId: job.id,
    fileId: file.id,
    usage: job.usage || null
  });
}

async function routeApi(req, res, url) {
  const p = url.pathname;
  if (p === "/api/config" && req.method === "GET") return sendJSON(res, 200, config);
  if (p === "/api/client-secret" && req.method === "POST") return handleClientSecret(req, res);
  if (p === "/api/generate-avatar" && req.method === "POST") return handleGenerateAvatar(req, res);
  if (p === "/api/speak" && req.method === "POST") return handleSpeak(req, res);
  if (p === "/api/recognize-video" && req.method === "POST") return handleRecognizeVideo(req, res);
  if (p.startsWith("/api/avatar-jobs/") && req.method === "GET") {
    return handleAvatarJob(req, res, decodeURIComponent(p.slice("/api/avatar-jobs/".length)));
  }
  return sendError(res, 404, "not_found", "unknown API route");
}

/* ----------------------------- static ------------------------------- */

function serveStatic(req, res, url) {
  let urlPath = decodeURIComponent(url.pathname);
  if (urlPath === "/") urlPath = "/index.html";
  const filePath = path.resolve(ROOT, "." + urlPath);
  if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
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
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(body);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  try {
    if (url.pathname.startsWith("/api/")) return await routeApi(req, res, url);
    return serveStatic(req, res, url);
  } catch (err) {
    if (res.writableEnded) return;
    const status = err.status || 502;
    const code = err.code || (status === 502 ? "upstream_unreachable" : "server_error");
    sendError(res, status, code, err.message || "server error");
  }
});

server.listen(PORT, () => {
  console.log(`RxSign dev server: http://127.0.0.1:${PORT} (mode: ${config.mode}; key configured: ${Boolean(process.env.SIGN_SPEAK_API_KEY)})`);
});