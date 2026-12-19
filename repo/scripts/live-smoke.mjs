#!/usr/bin/env node
/* =========================================================================
 * RxSign live smoke — real Sign-Speak API round trip
 * -------------------------------------------------------------------------
 * Uses a server-side SIGN_SPEAK_API_KEY from the environment. Never pass the
 * key as a CLI argument and never commit it.
 *
 * What it does (each step saves evidence JSON and the downloaded artifact):
 *   1. GET /models and GET /usage?start_time=... (real key validation)
 *   2. POST /sign/generations (slg.3.md, default-female) → signing avatar MP4
 *   3. POST /files → POST /sign/translations (iris.5.glance) → transcript JSON
 *   4. POST /audio/speech (tts.1) → MP3
 *   5. GET /usage again → record actual credits / input seconds consumed
 *
 * Usage:
 *   SIGN_SPEAK_API_KEY=s8k_sk_... node scripts/live-smoke.mjs ../live_evidence
 * ========================================================================= */
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const API_BASE = process.env.SIGN_SPEAK_API_BASE || "https://api.sign-speak.com/v1";
const KEY = process.env.SIGN_SPEAK_API_KEY;
const OUT_DIR = path.resolve(process.argv[2] || "../live_evidence");
const COUNSELING_TEXT = "Take one capsule three times daily after meals. Finish the full course.";
const SLG_MODEL = process.env.RX_SLG_MODEL || "slg.3.md";
const SLR_MODEL = process.env.RX_SLR_MODEL || "iris.5.glance";
const AVATAR = process.env.RX_AVATAR || "default-female";

if (!KEY) {
  console.error("Missing SIGN_SPEAK_API_KEY environment variable.");
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");

function log(...args) { console.log(new Date().toISOString(), ...args); }

async function apiFetch(endpoint, opts = {}, attempt = 1) {
  const url = endpoint.startsWith("http") ? endpoint : API_BASE + endpoint;
  const headers = Object.assign({ Authorization: "Bearer " + KEY }, opts.headers || {});
  let res;
  try {
    res = await fetch(url, Object.assign({}, opts, {
      headers,
      signal: AbortSignal.timeout(opts.timeoutMs || 45000)
    }));
  } catch (err) {
    if (attempt < 4) {
      log("network retry", attempt, endpoint, err.message);
      await sleep(1500 * attempt);
      return apiFetch(endpoint, opts, attempt + 1);
    }
    throw err;
  }
  if (res.status === 429 && attempt < 4) {
    const wait = Number(res.headers.get("retry-after") || 5);
    log("rate limited; waiting", wait, "s");
    await sleep(wait * 1000);
    return apiFetch(endpoint, opts, attempt + 1);
  }
  return res;
}

async function readJSON(res, label) {
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = { raw: text.slice(0, 1000) }; }
  if (!res.ok) {
    throw new Error(`${label} failed: HTTP ${res.status} ${JSON.stringify(body).slice(0, 800)}`);
  }
  return body;
}

async function poll(pathname, id, label, timeoutMs = 240000) {
  const start = Date.now();
  let last = null;
  for (;;) {
    const res = await apiFetch(`${pathname}/${id}`);
    const body = await readJSON(res, `${label} poll`);
    last = body;
    log(label, id, body.status, body.error ? JSON.stringify(body.error) : "");
    if (body.status === "completed") return body;
    if (body.status === "failed" || body.status === "canceled") {
      throw new Error(`${label} ended ${body.status}: ${JSON.stringify(body.error || {})}`);
    }
    if (Date.now() - start > timeoutMs) {
      throw new Error(`${label} polling timed out after ${timeoutMs} ms; last=${JSON.stringify(last).slice(0, 300)}`);
    }
    await sleep(3000);
  }
}

async function getUsage() {
  const start = Math.floor(Date.now() / 1000) - 7 * 86400;
  const res = await apiFetch(`/usage?start_time=${start}&bucket=day`);
  return readJSON(res, "usage");
}

async function download(url, filename) {
  let lastErr;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(120000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      const outPath = path.join(OUT_DIR, filename);
      await fs.writeFile(outPath, buf);
      return { path: outPath, bytes: buf.length, sha256: sha256(buf) };
    } catch (err) {
      lastErr = err;
      log("download retry", attempt, err.message);
      await sleep(2000 * attempt);
    }
  }
  throw new Error("download failed after retries: " + (lastErr && lastErr.message));
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const summary = { started_at: new Date().toISOString(), api_base: API_BASE, steps: {} };

  // 1. Auth check + models
  const modelsRes = await apiFetch("/models");
  const models = await readJSON(modelsRes, "models");
  summary.steps.models = {
    count: models.data.length,
    selected: models.data.filter((m) => m.status === "active").map((m) => m.id)
  };
  log("models ok:", models.data.length);

  const usageBefore = await getUsage();
  await fs.writeFile(path.join(OUT_DIR, "usage_before.json"), JSON.stringify(usageBefore, null, 2));

  // 2. Text → ASL avatar MP4
  let gen;
  if (process.env.RX_GENERATION_ID) {
    log("resuming existing generation:", process.env.RX_GENERATION_ID);
    gen = await poll("/sign/generations", process.env.RX_GENERATION_ID, "generation");
  } else {
    log("requesting sign generation:", COUNSELING_TEXT);
    const genRes = await apiFetch("/sign/generations", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
      body: JSON.stringify({
        model: SLG_MODEL,
        avatar: AVATAR,
        size: "720p",
        input: { text: COUNSELING_TEXT },
        metadata: { project: "rxsign", step: "live-smoke" }
      })
    });
    const genQueued = await readJSON(genRes, "sign generation");
    log("generation queued:", genQueued.id, genQueued.status);
    gen = await poll("/sign/generations", genQueued.id, "generation");
  }
  if (!gen.output || !gen.output.url) throw new Error("generation completed without output.url");
  const video = await download(gen.output.url, "avatar_counseling.mp4");
  summary.steps.generation = {
    id: gen.id, model: gen.model, avatar: gen.avatar, size: gen.size,
    status: gen.status, created_at: gen.created_at, completed_at: gen.completed_at,
    usage: gen.usage || null,
    segments: (gen.segments || []).map((s) => ({ start: s.start, end: s.end, text: s.text })),
    output: { file_id: gen.output.file_id, mime_type: gen.output.mime_type, duration_sec: gen.output.duration_sec, local_path: video.path, bytes: video.bytes, sha256: video.sha256 }
  };
  await fs.writeFile(path.join(OUT_DIR, "generation.json"), JSON.stringify(summary.steps.generation, null, 2));
  log("generation downloaded:", video.bytes, "bytes", video.sha256.slice(0, 16));

  // 3. Upload generated MP4 → sign translation
  log("uploading avatar video for translation...");
  const fileBuf = await fs.readFile(video.path);
  const form = new FormData();
  form.append("purpose", "input");
  form.append("file", new Blob([fileBuf], { type: "video/mp4" }), "avatar_counseling.mp4");
  const uploadRes = await apiFetch("/files", { method: "POST", body: form, timeoutMs: 180000 });
  const upload = await readJSON(uploadRes, "file upload");
  log("file uploaded:", upload.id, upload.status);
  let readyFile = upload;
  for (let i = 0; i < 40 && readyFile.status === "processing"; i++) {
    await sleep(2000);
    readyFile = await readJSON(await apiFetch(`/files/${upload.id}`), "file poll");
    log("file", readyFile.id, readyFile.status);
  }
  if (readyFile.status !== "ready") throw new Error(`file not ready: ${readyFile.status} ${JSON.stringify(readyFile.reason || "")}`);

  const txRes = await apiFetch("/sign/translations", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify({
      model: SLR_MODEL,
      input: { file_id: readyFile.id },
      response_format: "json",
      metadata: { project: "rxsign", step: "live-smoke-roundtrip" }
    })
  });
  const txQueued = await readJSON(txRes, "translation create");
  log("translation queued:", txQueued.id, txQueued.status);
  const tx = await poll("/sign/translations", txQueued.id, "translation");
  summary.steps.translation = {
    id: tx.id, model: tx.model, status: tx.status, text: tx.text || "",
    confidence: tx.confidence ?? null, usage: tx.usage || null,
    segments: (tx.segments || []).map((s) => ({ start: s.start, end: s.end, text: s.text })),
    input_file_id: readyFile.id
  };
  await fs.writeFile(path.join(OUT_DIR, "translation.json"), JSON.stringify(summary.steps.translation, null, 2));
  log("translation completed:", JSON.stringify(tx.text || "").slice(0, 200));

  // 4. Text → speech MP3
  log("requesting TTS...");
  const ttsRes = await apiFetch("/audio/speech", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: "tts.1", input: COUNSELING_TEXT, voice: "default-female", language: "en" }),
    timeoutMs: 90000
  });
  if (!ttsRes.ok) throw new Error(`tts failed: HTTP ${ttsRes.status} ${(await ttsRes.text()).slice(0, 500)}`);
  const ttsBuf = Buffer.from(await ttsRes.arrayBuffer());
  const ttsPath = path.join(OUT_DIR, "tts_counseling.mp3");
  await fs.writeFile(ttsPath, ttsBuf);
  summary.steps.tts = { model: "tts.1", voice: "default-female", bytes: ttsBuf.length, sha256: sha256(ttsBuf), local_path: ttsPath };
  log("tts saved:", ttsBuf.length, "bytes");

  // 5. Usage delta
  const usageAfter = await getUsage();
  await fs.writeFile(path.join(OUT_DIR, "usage_after.json"), JSON.stringify(usageAfter, null, 2));
  summary.ended_at = new Date().toISOString();
  await fs.writeFile(path.join(OUT_DIR, "summary.json"), JSON.stringify(summary, null, 2));
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error("LIVE SMOKE FAILED:", err.stack || err.message || err);
  process.exit(1);
});