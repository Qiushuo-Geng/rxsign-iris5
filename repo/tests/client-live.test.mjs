/* Node 22 unit checks for the live-mode browser adapter (no real network). */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const code = fs.readFileSync(path.join(ROOT, "src/signspeak-client.js"), "utf-8");
new Function(code)();
const SignSpeakClient = globalThis.SignSpeakClient;

const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status,
  headers: { "Content-Type": "application/json" }
});

const baseConfig = {
  mode: "live",
  apiBase: "https://api.sign-speak.com/v1",
  model: "iris.5.glance",
  slgModel: "slg.3.md",
  ttsModel: "tts.1",
  avatar: "default-female",
  clientSecretEndpoint: "/api/client-secret",
  recognizeEndpoint: "/api/recognize-video",
  avatarEndpoint: "/api/generate-avatar",
  avatarJobEndpoint: "/api/avatar-jobs",
  speakEndpoint: "/api/speak"
};

let passed = 0;
async function test(name, fn) {
  await fn();
  passed += 1;
  console.log("✔ " + name);
}

await test("mock mode returns placeholder avatar and never calls fetch", async () => {
  const c = new SignSpeakClient({ mode: "mock" }, { fetch: () => { throw new Error("should not fetch"); } });
  c._delay = async () => {};
  const a = await c.generateAvatar("hello");
  assert.equal(a.avatarUrl, null);
  assert.match(a.note, /placeholder/i);
});

await test("live avatar uses backend seam, slg.3.md, output.url and duration", async () => {
  const calls = [];
  const fakeFetch = async (url, opts) => {
    calls.push({ url, opts });
    if (url === "/api/generate-avatar") return json({ id: "slggen_test", status: "queued", model: "slg.3.md" }, 202);
    if (url === "/api/avatar-jobs/slggen_test") {
      return json({ id: "slggen_test", status: "completed", model: "slg.3.md", output: { file_id: "file_x", url: "https://cdn.example/avatar.mp4", duration_sec: 5.075, mime_type: "video/mp4" }, segments: [{ text: "hello" }], usage: { input_seconds: 5.075 } });
    }
    throw new Error("unexpected URL " + url);
  };
  const c = new SignSpeakClient(baseConfig, { fetch: fakeFetch });
  c._delay = async () => {};
  const a = await c.generateAvatar("Take one capsule.");
  assert.equal(a.jobId, "slggen_test");
  assert.equal(a.avatarUrl, "https://cdn.example/avatar.mp4");
  assert.equal(a.durationSec, 5.075);
  assert.equal(a.model, "slg.3.md");
  assert.equal(calls[0].url, "/api/generate-avatar");
  assert.deepEqual(JSON.parse(calls[0].opts.body), { text: "Take one capsule." });
  assert.equal(calls[1].url, "/api/avatar-jobs/slggen_test");
  assert.ok(calls.every((x) => !/sign-speak\.com/.test(x.url)), "browser must not call secret-key API directly");
});

await test("live video recognition goes to backend with video body and maps transcript", async () => {
  const calls = [];
  const fakeFetch = async (url, opts) => {
    calls.push({ url, opts });
    return json({ text: " Take one capsule three times a day after meals. ", confidence: 0.9934, segments: [{ start: 0.3, end: 3.867, text: "Take one capsule three times a day after meals." }], jobId: "slrtx_test", fileId: "file_test", usage: { input_seconds: 5.1 } });
  };
  const c = new SignSpeakClient(baseConfig, { fetch: fakeFetch });
  const blob = { type: "video/mp4", name: "clip.mp4" };
  const r = await c.recognizeVideoAsync(blob);
  assert.equal(r.text, "Take one capsule three times a day after meals.");
  assert.equal(r.confidence, 0.9934);
  assert.equal(calls[0].url, "/api/recognize-video");
  assert.equal(calls[0].opts.method, "POST");
  assert.equal(calls[0].opts.headers["Content-Type"], "video/mp4");
  assert.equal(calls[0].opts.headers["X-File-Name"], "clip.mp4");
  assert.equal(calls[0].opts.body, blob);
});

await test("live TTS calls /api/speak and creates an audio object URL", async () => {
  let call;
  const fakeFetch = async (url, opts) => {
    call = { url, opts };
    return new Response(new Uint8Array([0x49, 0x44, 0x33, 1, 2, 3]), { status: 200, headers: { "Content-Type": "audio/mpeg" } });
  };
  const c = new SignSpeakClient(baseConfig, { fetch: fakeFetch });
  const r = await c.speak("Take one capsule.");
  assert.equal(call.url, "/api/speak");
  assert.deepEqual(JSON.parse(call.opts.body), { text: "Take one capsule." });
  assert.match(r.note, /tts\.1/);
  assert.ok(r.audioUrl === null || r.audioUrl.startsWith("blob:"));
});

await test("backend JSON error maps to friendly code", async () => {
  const fakeFetch = async () => json({ error: { code: "mock_mode", message: "server is in mock mode; set RX_SPEAK_MODE=live" } }, 501);
  const c = new SignSpeakClient(baseConfig, { fetch: fakeFetch });
  await assert.rejects(() => c.generateAvatar("x"), (err) => {
    assert.equal(err.code, "mock_mode");
    assert.match(c.friendlyMessage(err), /live mode/i);
    return true;
  });
});

await test("default native fetch is bound to globalThis (browser Illegal invocation regression)", async () => {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = function (url) {
    if (this !== globalThis) throw new TypeError("Illegal invocation");
    calls.push(url);
    return Promise.resolve(json({ mode: "live" }));
  };
  try {
    const c = new SignSpeakClient(baseConfig);
    await c.fetch("/api/config");
    assert.deepEqual(calls, ["/api/config"]);
  } finally {
    globalThis.fetch = original;
  }
});

console.log(`\n${passed} live-adapter tests passed.`);