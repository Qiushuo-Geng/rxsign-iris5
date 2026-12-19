# Prompts — RxSign (Sign-Speak IRIS 5 Hackathon)

Reusable prompts used to build and review the prototype. Copy/adapt as needed;
do not paste any secret key into a prompt or client-side file.

## 1. Backend integration prompt (for the dev/backend layer)

```
Build a small Node backend for the RxSign pharmacy demo.
Requirements:
- Serve the static web prototype from the repo root.
- Expose POST /api/client-secret that mints a short-lived Sign-Speak client
  secret (s8k_cs_) by forwarding to https://api.sign-speak.com/v1/realtime/client_secrets
  with the secret key (s8k_sk_) read from the SIGN_SPEAK_API_KEY environment
  variable. Never return the secret key to the browser.
- If the server runs in mock mode, the endpoint returns 501 with a clear message.
- Expose GET /api/config returning { mode, apiBase, model, clientSecretEndpoint }.
- Keep zero runtime npm dependencies; use node:http, node:fs, node:path, fetch.
- Document environment variables: PORT, RX_SPEAK_MODE, SIGN_SPEAK_API_KEY.
```

## 2. Live client checklist (before recording the demo)

```
Verify against https://docs.sign-speak.com/:
- [ ] Realtime: client secret → POST /realtime/calls → slr.start →
      slr.transcript.done ({ text, segments, confidence }) → slr.stop → DELETE call.
- [ ] Async fallback: POST /files (purpose=input) → POST /sign/translations →
      poll GET /sign/translations/{id} until status=completed.
- [ ] Avatar: POST /sign/generations with counseling text; poll for the video URL.
- [ ] Speech: POST /audio/speech (MP3); POST /audio/transcriptions (speech → text).
- [ ] Auth: s8k_sk_ server-only; browser uses s8k_cs_; handle 401/403/429.
- [ ] Model: default iris.5.glance; note glimpse/view/gaze trade-offs.
- [ ] Privacy: no footage without consent; follow the API data retention terms.
```

## 3. Demo video narration prompt

```
Produce a 2–3 minute demo video script for RxSign, a pharmacy counter
sign-language assistant. Structure:
1. Pain point at the pickup window (Deaf/hard-of-hearing patients, missed counseling, no record).
2. Solution and target users.
3. Screen walkthrough: patient signs → question card → counseling card →
   patient confirmation → traceable session log; show card export (print/TXT/JSON).
4. How the Sign-Speak API is wired (realtime WebRTC, async translations, avatar generation).
5. Accessibility choices (large text, high contrast, captions, speech readout) and honest limits (ASL-focused, prototype, not medical advice).
Keep claims truthful; do not quote unmeasured accuracy numbers.
```

## 4. Submission description draft prompt

```
Write the hackathon submission description for RxSign, covering: what was
built, the problem it solves, who it is for, how the Sign-Speak API is used,
which parts are new, accessibility choices, and limitations. Tone: clear,
first-person, factual. Keep it under 600 words. Remember: the project must
make meaningful use of the Sign-Speak API; judges score only the new parts.
```

## 5. Accessibility review prompt

```
Review the RxSign prototype for accessibility for Deaf/hard-of-hearing users:
- captions are text-first and do not rely on hearing;
- color is not the only information carrier;
- controls have labels and visible focus;
- large-text and high-contrast modes work;
- speech readout is optional and interruptible;
- counseling language is plain and structured (drug, dose, frequency, warnings).
List any gaps a Deaf user researcher should validate.
```
