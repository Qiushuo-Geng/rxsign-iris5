/* =========================================================================
 * Node-side static checks (no browser required)
 *  - required files present
 *  - source scripts pass `node --check`
 *  - mock phrase dictionary shape + confidence range
 *  - sample counseling JSON parses
 *  - package.json scripts present
 * Run: npm test  (or: node tests/selftest.mjs)
 * ========================================================================= */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

let failures = 0;
function check(cond, message) {
  if (cond) {
    console.log("✔ " + message);
  } else {
    console.error("✘ " + message);
    failures += 1;
  }
}

const requiredFiles = [
  "index.html",
  "package.json",
  "LICENSE",
  "README.md",
  "DEPENDENCIES.md",
  "src/config.js",
  "src/phrases.js",
  "src/signspeak-client.js",
  "src/dialogue.js",
  "src/counseling-card.js",
  "src/accessibility.js",
  "src/app.js",
  "src/selftest.js",
  "scripts/dev-server.mjs",
  "scripts/live-smoke.mjs",
  "tests/client-live.test.mjs",
  "data/sample-counseling.json",
  "prompts/integration.md",
  "tests/selftest-browser.html"
];

for (const rel of requiredFiles) {
  check(fs.existsSync(path.join(ROOT, rel)), "file exists: " + rel);
}

// Syntax check every source script.
const srcDir = path.join(ROOT, "src");
for (const file of fs.readdirSync(srcDir)) {
  if (!file.endsWith(".js")) continue;
  const res = spawnSync(process.execPath, ["--check", path.join(srcDir, file)]);
  check(res.status === 0, "syntax OK: src/" + file);
}

// Load phrases dictionary (the script attaches it to globalThis).
const phrasesCode = fs.readFileSync(path.join(ROOT, "src/phrases.js"), "utf-8");
const loader = new Function(phrasesCode + "; return globalThis.RX_PHRASES;");
const phrases = loader();

check(phrases && Object.keys(phrases).length >= 15, "dictionary has >= 15 phrases");
for (const [id, p] of Object.entries(phrases || {})) {
  const ok =
    typeof p.text === "string" && p.text.length &&
    typeof p.intent === "string" && p.intent.length &&
    typeof p.tag === "string" && p.tag.length &&
    typeof p.confidence === "number" && p.confidence >= 0 && p.confidence <= 1 &&
    Array.isArray(p.segments) && p.segments.length > 0;
  check(ok, "phrase shape: " + id);
}

// Sample counseling JSON.
const sample = JSON.parse(fs.readFileSync(path.join(ROOT, "data/sample-counseling.json"), "utf-8"));
check(sample.drug && sample.dose && sample.frequency, "sample counseling has drug/dose/frequency");

// package.json scripts.
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf-8"));
for (const script of ["start", "test", "check"]) {
  check(typeof pkg.scripts && typeof pkg.scripts[script] === "string", "package script: " + script);
}

// DOM controls and app reset exposure.
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf-8");
for (const id of ["btn-reset", "error-banner", "machine-prompt", "last-status", "avatar-video", "avatar-meta", "btn-upload-sign", "sign-video-input"]) {
  check(html.includes('id="' + id + '"'), "DOM control: #" + id);
}
const appSrc = fs.readFileSync(path.join(ROOT, "src/app.js"), "utf-8");
check(appSrc.includes("resetScenario"), "app exposes resetScenario");
check(appSrc.includes("friendlyMessage"), "app uses client.friendlyMessage");
check(appSrc.includes("1000"), "counseling message length guard present");

// Security: no innerHTML injection writes (only wipes via innerHTML = ""),
// no secret-key literal committed in source.
for (const file of fs.readdirSync(srcDir)) {
  if (!file.endsWith(".js")) continue;
  const code = fs.readFileSync(path.join(srcDir, file), "utf-8");
  const writes = code.match(/\.innerHTML\s*=\s*([^;\n]+)/g) || [];
  const badWrites = writes.filter((w) => w.split("=")[1].trim() !== '""');
  check(badWrites.length === 0, "no innerHTML injection write: src/" + file);
  check(!/s8k_sk_[A-Za-z0-9]{8,}/.test(code), "no service-secret literal: src/" + file);
}
for (const rel of ["scripts/dev-server.mjs", "scripts/live-smoke.mjs", "tests/client-live.test.mjs", "index.html", "README.md"]) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) continue;
  const code = fs.readFileSync(p, "utf-8");
  check(!/s8k_sk_[A-Za-z0-9]{8,}/.test(code), "no service-secret literal: " + rel);
}
const clientSrc = fs.readFileSync(path.join(ROOT, "src/signspeak-client.js"), "utf-8");
check(clientSrc.includes("/api/generate-avatar"), "live avatar path goes through backend seam");
check(clientSrc.includes("slg.3.md"), "avatar model is slg.3.md");
check(!clientSrc.includes("response_format: \"text\""), "invalid response_format: text removed");
const serverSrc = fs.readFileSync(path.join(ROOT, "scripts/dev-server.mjs"), "utf-8");
check(serverSrc.includes('form.append("purpose", "input")') && serverSrc.indexOf('form.append("purpose"') < serverSrc.indexOf('form.append("file"'), "upload sets purpose=input before file");
check(clientSrc.includes("output.url"), "client reads output.url from generation job");

// Accessibility static markers.
check(html.includes('aria-live="polite"'), "question/caption feeds announce politely");
check(html.includes('id="camera-status" role="status"'), "camera status is a status role");
check(html.includes('maxlength="1000"'), "custom counseling input capped at 1000 chars");

if (failures > 0) {
  console.error("\n" + failures + " check(s) failed.");
  process.exit(1);
}
console.log("\nAll Node-side checks passed.");
