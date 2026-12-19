# RxSign — Pharmacy Counter Sign-Language Assistant

**Prototype for the Sign-Speak IRIS 5 Hackathon** · Online · Solo or team

RxSign is a two-way communication assistant for pharmacy pickup counters. A Deaf or hard-of-hearing patient signs questions; the Sign-Speak API recognizes them as English text cards for the pharmacist. The pharmacist's medication counseling is returned to the patient as text captions (and, in the live build, as an ASL avatar video), with a confirm-back loop, a structured counseling card, and a traceable session record.

- **Problem:** At outpatient and community pharmacy windows, Deaf/hard-of-hearing patients often rely on pen-and-paper, family members, or ad-hoc typing. Counseling can be missed, questions go unasked, and nothing is recorded.
- **Who it is for:** Deaf and hard-of-hearing patients, outpatient/community pharmacists, and pharmacy service teams.
- **What this demo ships:** an offline web prototype with a mock recognition engine, a multi-turn pharmacy dialogue state machine, a printable/exportable counseling card, accessibility toggles, a session log, and a clearly marked API adapter ready for live integration.

## Quickstart

### Option A — open the file directly (no install)

Open `index.html` in any modern browser. No build step, no network, no credentials required.

### Option B — local dev server (recommended for live integration)

Requirements: **Node.js >= 18**. No npm dependencies to install.

```bash
# from the repo root
npm start
# then open http://127.0.0.1:3199
```

Equivalent shell:

```bash
./scripts/start.sh
```

Run the checks:

```bash
npm test      # Node-side static checks (files, syntax, dictionary, sample JSON)
npm run check # syntax-check every source script
```

The browser self-test is also built into the page: click **Run self-test**
(top right), or open `tests/selftest-browser.html`.

## Project layout

```
repo/
├── index.html                  # App shell: layout, styles, script wiring
├── package.json                # Scripts: start / test / check (no deps)
├── LICENSE                     # MIT (project source only)
├── DEPENDENCIES.md             # Runtime/dev dependencies, browser APIs, env vars
├── README.md                   # This file
├── scripts/
│   ├── dev-server.mjs          # Static server + /api/client-secret proxy stub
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
    ├── selftest.mjs            # Node-side static checks
    └── selftest-browser.html   # Browser self-test harness
```

## How the loop works

```
Patient (camera + sign)
   │  ASL → English recognition
   ▼
Dialogue machine: drug → dose → frequency → counseling → confirmed
   │  Pharmacist sends counseling (preset or typed)
   ▼
Patient caption feed (ASL avatar output = placeholder in demo)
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

### Endpoints (base: `https://api.sign-speak.com/v1`)

| Direction | Capability | Endpoint |
|---|---|---|
| Patient sign → English text | Realtime recognition (WebRTC) | `POST /realtime/calls` |
| Patient sign → English text | Async recognition (video job) | `POST /files` → `POST /sign/translations` → poll `GET /sign/translations/{id}` |
| Counseling text → ASL avatar | Avatar video generation | `POST /sign/generations` |
| Speech → text | Speech-to-text | `POST /audio/transcriptions` |
| Text → speech | Text-to-speech (MP3) | `POST /audio/speech` |

### Auth model (important)

- Secret key `s8k_sk_` lives **only on your server**; never ship it to the browser or a mobile app.
- The browser obtains a short-lived client secret `s8k_cs_` minted by your backend. The dev server stub (`scripts/dev-server.mjs`) exposes `POST /api/client-secret`, which forwards to `POST /realtime/client_secrets` using the `SIGN_SPEAK_API_KEY` environment variable.
- Realtime events flow over the data channel `sign-speak-events`: `slr.start` → `slr.transcript.delta` → `slr.stop` → `slr.transcript.done` (`text`, `segments`, `confidence`; confidence is a relative score, not a calibrated probability).
- Default recognition model: `iris.5.glance` (realtime balance). Other Iris models: `iris.5.glimpse` (fastest), `iris.5.view`, `iris.5.gaze` (long-form most accurate).
- Preview features (continuous recognition, sign activity detection) require the `Sign-Speak-Beta` header; consult the docs before enabling.

### Config and environment

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3199` | Dev server port |
| `RX_SPEAK_MODE` | `mock` | `mock` = local engine; `live` = Sign-Speak API |
| `SIGN_SPEAK_API_KEY` | _(unset)_ | Server-side secret key for minting client secrets |

To go live: set `RX_SPEAK_MODE=live`, provide `SIGN_SPEAK_API_KEY` to the backend, and
complete the `recognizeVideoAsync` / `startRealtime` / `generateAvatar` paths already
scaffolded in `src/signspeak-client.js`.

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

### Node static checks

```bash
npm test
```

Verifies required files exist, every source script passes `node --check`, the
dictionary shape and confidence range hold, the sample counseling JSON parses,
package scripts are present, no `innerHTML` injection write or service-secret
literal is committed, and the accessibility static markers are in place.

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
confirmation states, session log, offline mock fallback, API adapter with live stubs,
large-text/high-contrast/speech-readout toggles.

**Out of scope (future work):** medical triage or diagnosis, prescription review,
integration with pharmacy/HIS inventory systems, Chinese sign language recognition,
and real document/image scanning.

## Honest limitations

- The Sign-Speak API documented here targets **ASL (American Sign Language)** recognition. This prototype demonstrates an ASL pharmacy scenario; it does not claim Chinese sign language capability. A mainland-China pharmacy deployment would need local sign-language models and data.
- The mock engine returns scripted phrases; accuracy, latency, and edge cases must be validated against the live API after registration.
- As of the first draft, the project has **not been registered** for the hackathon, no API credit has been claimed, and nothing has been submitted. Demo video, public/live link, and repository links are still open items.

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
