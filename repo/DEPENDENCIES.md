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
| `fetch` | API calls and client-secret request | Mock engine |
| `URL.createObjectURL` | Local blob URLs for exports | Download via data URL |

## Node.js (for dev server and Node-side tests)

- Version: **Node.js >= 18** (uses native `fetch`, `node:http`, `node:fs`, `node:path`).
- No `node_modules` is required; `dependencies` and `devDependencies` in `package.json` are empty.

## Environment variables (dev server only)

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3199` | Dev server listen port |
| `RX_SPEAK_MODE` | `mock` | `mock` = local engine; `live` = call Sign-Speak API |
| `SIGN_SPEAK_API_KEY` | _(unset)_ | Secret key (`s8k_sk_`) used **server-side** to mint client secrets. Never ship to the browser. |

## Third-party material

- No fonts, images, audio, or video are bundled. Icons in the UI are Unicode glyphs.
- If any third-party code, data, or media is added later, record its license here and use it under its terms (hackathon rules §4).

## Test tooling

- Browser self-test: `tests/selftest-browser.html` (12 assertions, runs in the page).
- Node static checks: `tests/selftest.mjs` (files, syntax, dictionary shape, sample JSON, package scripts).
- Optional: headless Chromium for CI-style verification.
