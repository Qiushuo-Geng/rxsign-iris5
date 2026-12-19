# Dependencies

## Runtime dependencies

**None.** The prototype is plain HTML/CSS/JavaScript with no npm packages,
no CDN assets, and no build step. It runs offline in a modern browser.

## Browser APIs used (provided by the browser, not bundled)

| API | Purpose | Fallback when unavailable |
|---|---|---|
| `navigator.mediaDevices.getUserMedia` | Camera capture (live mode) | Camera placeholder; mock phrases still demo the loop |
| `RTCPeerConnection` / WebRTC | Realtime Sign-Speak session | Async `/sign/translations` job path |
| `speechSynthesis` | Optional spoken readout | Text captions remain primary |
| `fetch` | Same-origin `/api/*` bridge, WebRTC call, optional TTS/avatar media | Mock engine |
| `URL.createObjectURL` | Local blob URLs for exports and TTS audio | Download via data URL |

## Node.js (for dev server and Node-side tests)

- Version: **Node.js >= 18** (uses native `fetch`, `node:http`, `node:fs`, `node:path`).
- No `node_modules` is required; `dependencies` and `devDependencies` in `package.json` are empty.

## Environment variables (dev server only)

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3199` | Dev server listen port |
| `RX_SPEAK_MODE` | `mock` | `mock` = local engine; `live` = call Sign-Speak API |
| `SIGN_SPEAK_API_KEY` | _(unset)_ | Secret key (`s8k_sk_`) used **server-side** for client-secret minting, avatar generation, video translation, and TTS proxy. Never ship to the browser. |
| `RX_SLR_MODEL` | `iris.5.glance` | Recognition model |
| `RX_SLG_MODEL` | `slg.3.md` | Avatar generation model |
| `RX_TTS_MODEL` | `tts.1` | Text-to-speech model |

## Third-party material

- No fonts, images, audio, or video are bundled. Icons in the UI are Unicode glyphs.
- Live verification artifacts (signing avatar MP4, TTS MP3, result JSON) are stored outside the repo in `../live_evidence/` and are not part of the source bundle.

## Test tooling

- Browser self-test: `tests/selftest-browser.html` (12 assertions, runs in the page in mock mode).
- Node static/security checks: `tests/selftest.mjs`.
- Node live-adapter unit tests (mocked fetch): `tests/client-live.test.mjs` (5 tests).
- Real API smoke: `scripts/live-smoke.mjs` (requires `SIGN_SPEAK_API_KEY`).
- Optional: headless Chromium for CI-style verification.
