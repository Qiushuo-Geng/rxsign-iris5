# RxSign — Pharmacy Counter Sign-Language Assistant

**Prototype for the Sign-Speak IRIS 5 Hackathon** · Online · Solo or team

RxSign is a two-way communication assistant for pharmacy pickup counters. A Deaf or hard-of-hearing patient signs questions; the Sign-Speak API recognizes them as English text cards for the pharmacist. The pharmacist's medication counseling is returned to the patient as text captions (and, in the live build, as an ASL avatar video), with a confirm-back loop, a structured counseling card, and a traceable session record.

- **Problem:** At outpatient and community pharmacy windows, Deaf/hard-of-hearing patients often rely on pen-and-paper, family members, or ad-hoc typing. Counseling can be missed, questions go unasked, and nothing is recorded.
- **Who it is for:** Deaf and hard-of-hearing patients, outpatient/community pharmacists, and pharmacy service teams.
- **What this demo ships:** an offline mock experience plus a live Sign-Speak path that holds the secret key server-side. The verified live loop is: `slg.3.md` generates a 720p ASL avatar MP4 → `iris.5.glance` translates a signing clip to English text → `tts.1` returns an MP3. Also included: a multi-turn pharmacy dialogue state machine, printable/exportable counseling card, accessibility toggles, and traceable session log.

## Quickstart

### Option A — open the file directly (no install)

Open `index.html` in any modern browser. No build step, no network, no credentials required.

### Option B — local dev server (recommended for live integration)

Requirements: **Node.js >= 18**. No npm dependencies to install.

```bash
# mock mode — no network, no credentials (default)
npm start
# open http://127.0.0.1:3199

# live mode — key stays in the server process, never in the browser
export SIGN_SPEAK_API_KEY="s8k_sk_..."   # use your own server-side key; never commit it
RX_SPEAK_MODE=live npm start
# open http://127.0.0.1:3199, then click "Send preset counseling to patient"
```

Equivalent shell wrappers: `./scripts/start.sh` (mock) and the commands above for live.

Run the checks:

```bash
npm test       # 92 Node-side checks + 6 mocked-fetch live-adapter tests
npm run check  # syntax-check every source and script
```

After live verification, the page shows a real 720p ASL avatar video in the
patient panel. The live-only "Upload recorded ASL clip" button sends a short
signing clip through `POST /api/recognize-video` → `/files` →
`/sign/translations` and displays the returned transcript card.

The browser self-test is built into the page: click **Run self-test** (top
right) in **mock mode**, or open `tests/selftest-browser.html`.

## Project layout

```
repo/
├── index.html                  # App shell: layout, styles, script wiring
├── package.json                # Scripts: start / test / check (no deps)
├── LICENSE                     # MIT (project source only)
├── DEPENDENCIES.md             # Runtime/dev dependencies, browser APIs, env vars
├── README.md                   # This file
├── scripts/
│   ├── dev-server.mjs          # Static server + server-side Sign-Speak bridge (/api/*)
│   ├── live-smoke.mjs          # Real API round-trip script (avatar → translation → TTS)
│   └── start.sh                 # Shell wrapper
├── src/
│   ├── config.js                # Runtime config (window.__RX_CONFIG__ injection)
│   ├── phrases.js               # Mock sign phrase dictionary (offline data)
│   ├── signspeak-client.js      # SignSpeakClient: WebRTC realtime, async REST, avatar, speech
│   ├── dialogue.js              # Multi-turn pharmacy dialogue state machine
│   ├── counseling-card.js        # Card assembly, TXT/JSON export, print
│   ├── accessibility.js         # Large text, high contrast, speech readout
│   ├── app.js                   # UI wiring and orchestration (exposed as App)
│   └── selftest.js              # Browser self-test suite
├── data/
│   └── sample-counseling.json  # Sample structured counseling record
├── prompts/
│   └── integration.md           # Reusable build/review/submission prompts
├── assets/
│   └── README.md               # Note: no binary assets are bundled
└── tests/
    ├── selftest.mjs            # Node-side static/security checks
    ├── client-live.test.mjs    # Node unit tests for the live browser adapter
    └── selftest-browser.html   # Browser self-test harness
../live_evidence/               # Real API evidence outside the repo (not committed video)
```

## How the loop works

```
Patient (mock phrase buttons, or recorded clip / WebRTC in live mode)
   │  ASL → English recognition (iris.5.glance)
   ▼
Dialogue machine: drug → dose → frequency → counseling → confirmed
   │  Pharmacist sends counseling (preset or typed)
   ▼
Patient receives text caption + live ASL avatar video (slg.3.md, 720p)
   │  Patient confirms: Got it / Say it again / I have a question
   ▼
Counseling card (print / .txt / .json) + timestamped session log
```

## User needs → RxSign features

| Real need at the counter | RxSign response | Code location |
|---|---|---|
| A Deaf patient cannot ask a question by voice | Patient-side sign buttons drive recognition; the transcript becomes a question card for the pharmacist | `src/app.js` → `handleSign()` / `renderQuestion()` |
| Counseling must be confirmed, not assumed | Confirm-back loop: Got it / Say it again / I have a question, recorded in the session log | `src/app.js` → `handleConfirmation()`; `src/dialogue.js` |
| The exchange leaves no trace | Structured counseling card + timestamped session log; card exportable as `.txt` / `.json` / printable | `src/counseling-card.js`; `src/app.js` → `pushLog()` |
| Dose/frequency questions can be missed | Multi-turn state machine walks drug → dose → frequency → counseling → confirmed | `src/dialogue.js` |
| Reading difficulty for patients with low vision | Large-text and high-contrast toggles; captions-first layout; optional speech readout | `src/accessibility.js`; `index.html` |
| Network or service failure must not leave the patient stuck | Friendly error banner maps API failure codes to plain-language messages; mock fallback works offline | `src/signspeak-client.js` → `friendlyMessage()`; `src/app.js` → `showError()` |
| A fresh walkthrough is needed for demos | Restart-scenario control clears feeds, records, and state | `src/app.js` → `resetScenario()` |

## State machine

`src/dialogue.js` routes each recognized utterance by intent:

`idle → drug_name → dose → frequency → counseling → confirmed`

- `drug` records the medication; `dose` records the dose; `frequency` records the schedule.
- `food` and `side-effect` attach details and return to counseling.
- `repeat` returns to counseling; `confirm` reaches `confirmed`; `thanks` closes politely.
- The machine owns no DOM; it returns `{ state, prompt, records, events }` to the app layer.

## API integration

The UI talks only to the `SignSpeakClient` adapter, never to `fetch()` directly.

### Browser → RxSign backend seam → Sign-Speak

The browser never sends the secret key. `scripts/dev-server.mjs` performs every
secret-bearing call with `SIGN_SPEAK_API_KEY` from the server environment:

| Capability | Browser calls RxSign | RxSign backend calls Sign-Speak | Verified? |
|---|---|---|---|
| Counseling text → ASL avatar MP4 | `POST /api/generate-avatar`, then `GET /api/avatar-jobs/{id}` | `POST /v1/sign/generations` (`slg.3.md`, `default-female`, `720p`), poll `GET /v1/sign/generations/{id}` → `output.url` | ✅ real job completed in 5.075 s (11 MB MP4) |
| Recorded ASL clip → English text | `POST /api/recognize-video` (raw video body) | `POST /v1/files` (`purpose=input` before `file`) → poll `/v1/files/{id}` → `POST /v1/sign/translations` (`iris.5.glance`, `response_format=json`) → poll | ✅ via server bridge: 27.2 s round trip, 2 segments, conf 0.705 |
| Text → speech MP3 | `POST /api/speak` | `POST /v1/audio/speech` (`tts.1`, `default-female`) | ✅ 23,184-byte MP3, 3.864 s |
| Realtime ASL recognition | client secret → browser WebRTC `POST /v1/realtime/calls` | `POST /api/client-secret` → `POST /v1/realtime/client_secrets` | wired; not end-to-end exercised in this test run |

### Auth model (important)

- Secret key `s8k_sk_` lives **only in the server process**; never ship it to the browser or a mobile app. The browser config returned by `/api/config` contains no key.
- For WebRTC, the browser receives only a short-lived client secret `s8k_cs_` minted server-side by `POST /api/client-secret` → `POST /v1/realtime/client_secrets`.
- Realtime events flow over the data channel `sign-speak-events`: `slr.start` → `slr.transcript.delta` → `slr.stop` → `slr.transcript.done` (`text`, `segments`, `confidence`; confidence is a relative score, not a calibrated probability).
- Default recognition model: `iris.5.glance`; avatar signing model: `slg.3.md`; TTS model: `tts.1`. These are the models exercised in live verification.
- The backend retries transient `429/502/503/504` responses with backoff; `/files` is rebuilt per retry because a `FormData` cannot be reused.

### Config and environment

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3199` | Dev server port |
| `RX_SPEAK_MODE` | `mock` | `mock` = local engine; `live` = real Sign-Speak path |
| `SIGN_SPEAK_API_KEY` | _(unset)_ | Server-side secret key; never exposed to the browser |
| `RX_SLR_MODEL` | `iris.5.glance` | Recognition model |
| `RX_SLG_MODEL` | `slg.3.md` | ASL avatar generation model |
| `RX_TTS_MODEL` | `tts.1` | Text-to-speech model |

To go live: set `RX_SPEAK_MODE=live` and provide `SIGN_SPEAK_API_KEY` to the server process.
Run `npm run live:smoke` (with the same env var) to repeat the real API round-trip and write artifacts to `../live_evidence/`.

Reference docs: <https://docs.sign-speak.com/> · Realtime: <https://docs.sign-speak.com/guides/realtime> · Auth: <https://docs.sign-speak.com/authentication>

## Testing

### Browser self-test (12 assertions)

Open the app and click **Run self-test**, or open `tests/selftest-browser.html`. Coverage:

1. Dictionary integrity: every phrase has text/intent/tag/confidence/segments; confidence 0–1.
2. Mock engine returns the expected transcript; unknown phrases throw.
3. Dialogue machine walks greeting → drug → dose → frequency → counseling → confirmed.
4. Repeat utterance returns the machine to counseling.
5. Counseling card fields populate; text export contains the drug; JSON parses.
6. Accessibility toggles update state and root classes.
7. Sending counseling appends a caption; confirmation records status.
8. Config defaults to offline mock mode; no secret key in browser config.
9. Error mapper returns a friendly message for known codes (401/429/unknown phrase) and falls back otherwise.
10. Unknown intent does not crash the machine (graceful fallback prompt).
11. Reset scenario clears feeds, records, machine state, and hides the error banner.
12. A counseling message over the 1000-character limit is rejected and the error banner is shown.

### Node checks and live-adapter unit tests

```bash
npm test
```

`tests/selftest.mjs` verifies required files exist, every source script passes
`node --check`, the dictionary shape and confidence range hold, the sample
counseling JSON parses, package scripts are present, no `innerHTML` injection
write or service-secret literal is committed, and the accessibility/DOM markers
are in place.

`tests/client-live.test.mjs` runs 6 mocked-fetch tests: mock placeholder path,
avatar job via `/api/generate-avatar` → `/api/avatar-jobs/{id}` with
`output.url` + duration, video recognition via `/api/recognize-video`, TTS via
`/api/speak`, backend JSON error mapping, and a regression test that binds native `fetch` to `globalThis` (fixing the browser-only `Illegal invocation` error). All 6 passed on 2026-12-19.

### Real Sign-Speak verification (2026-12-19, credits used)

- **Direct API round trip** (`npm run live:smoke`): generated a 5.075 s 720p avatar
  (`slggen_09d96df31daf46d38e0ff4b31e3661ad`, 11,073,685 B MP4), then uploaded it and
  translated it with `iris.5.glance` (`slrtx_fea3303af4284b778d418fb332283429`):
  `"Take one capsule three times a day after meals."`, confidence **0.9934**.
  TTS returned a 23,184 B MP3.
- **Through the RxSign server bridge**: `/api/generate-avatar` queued
  `slggen_5db7be03a1d6484089d6a5df34824814` and completed 5.075 s at `slg.3.md`;
  `/api/recognize-video` returned 2 segments (`"Take one capsule three times a day
  after meals. Complete the full course."`) in 27.2 s, confidence **0.7048**;
  `/api/speak` returned a valid 3.864 s MP3. `/api/config` contains no secret key.
- **Usage report after tests**: 41.95 input seconds over 8 requests, 0.391 credits
  in the rolling usage report; quota meter `used_seconds: 41.95 / 36000`.
- Evidence files live in `../live_evidence/`: `summary.json`,
  `server_bridge_test.json`, `avatar_counseling.mp4`, `tts_counseling.mp3`,
  `generation.json`, `translation.json`, `recognize_via_server.json`, and usage snapshots.
  No secret key is stored in the repo or evidence JSON.

## Co-design review checklist (not yet completed)

This prototype has **not** been tested with Deaf or hard-of-hearing reviewers yet. Before the final submission, have a reviewer walk through the app and check:

- [ ] They can complete the pickup-counter flow (sign a question → see counseling → confirm) with no assisted hand-over.
- [ ] Captions are readable at 200% zoom; no critical information is conveyed by color alone.
- [ ] Keyboard-only operation works: Tab/Enter/Esc through phrases, confirmation, counseling, export.
- [ ] A screen reader announces incoming captions, the machine prompt, and the last confirmation.
- [ ] The counseling card wording matches how patients actually talk at the counter; high-risk drug questions are routed to the pharmacist in person.
- [ ] Any recorded video or photo was collected with the person's consent.

## Scope and boundaries

**In the MVP:** pharmacy-window counseling loop, multi-turn state machine,
preset/typed counseling, counseling card with print/TXT/JSON export,
confirmation states, session log, offline mock fallback, server-side live bridge
for text→ASL avatar (verified), clip→text recognition (verified via server), and
TTS (verified), WebRTC client-secret seam, large-text/high-contrast/speech-readout toggles.

**Out of scope (future work):** medical triage or diagnosis, prescription review,
integration with pharmacy/HIS inventory systems, Chinese sign language recognition,
and real document/image scanning.

## Honest limitations

- The Sign-Speak API documented here targets **ASL (American Sign Language)** recognition. This prototype demonstrates an ASL pharmacy scenario; it does not claim Chinese sign language capability. A mainland-China pharmacy deployment would need local sign-language models and data.
- The mock engine returns scripted phrases. The live path was verified on one short generated counseling clip; the two recognition runs returned confidence 0.9934 and 0.7048, and the second omitted/changed some wording. Accuracy, latency, and edge cases still need validation on real consented signers and more diverse pharmacy sentences.
- The 720p avatar clip is 5.075 s for the 12-word test sentence and 11 MB; longer counseling messages may take longer or need segmentation. Generated media URLs are short-lived signed URLs; the app displays them in the session but does not persist them server-side.
- The WebRTC realtime recognition path is implemented and documented but was **not** end-to-end exercised in this run (no camera/signing participant). The verified live recognition path is recorded-clip upload.
- Project registered for the Sign-Speak IRIS 5 Hackathon; API credit claimed and used for the verification above.
- **Public repository:** <https://github.com/Qiushuo-Geng/rxsign-iris5>
- **Live-mode demo video (60 s, unlisted):** <https://youtu.be/ErxlfN99ZLk>
- **Live evidence:** `../live_evidence/` plus usage snapshot after demo runs: 13 requests, 77.7 input seconds, 1.158 credits of the $100 credit (rolling 30-day quota 77.7 / 36,000 seconds).

## Privacy and ethics

- Camera video is not persisted locally in this demo.
- Any ASL footage or personal data used in the real build must be collected with the person's consent (required by the hackathon rules); follow Sign-Speak's data retention practices: <https://www.sign-speak.com/legal/customer>.
- The prototype is not a substitute for pharmacist or interpreter communication; high-risk medication questions should still be confirmed in person.

## License and ownership

Entrants keep ownership of their projects under the hackathon official rules.
The RxSign prototype source is licensed under MIT (see `LICENSE`). Sign-Speak
retains all rights in its APIs, models, documentation, and infrastructure.

## Links (official sources)

- Hackathon page: <https://www.sign-speak.com/hackathon>
- Official rules: <https://www.sign-speak.com/hackathon/rules>
- API portal: <https://client.sign-speak.com/>
- API docs: <https://docs.sign-speak.com/>
