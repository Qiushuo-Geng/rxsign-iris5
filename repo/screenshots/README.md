# Screenshots · RxSign demo

Headless-Chromium captures of the offline mock demo (`../index.html`). These are
submission-package evidence; they are not substitutes for the live demo or the
demo video required by the hackathon form.

| File | What it shows |
|---|---|
| `01-home.png` | Initial app view: patient side (camera placeholder, mock sign phrases, caption feed, confirmation buttons) and pharmacist side (dialogue prompt, incoming question cards, counseling card, export actions). |
| `02-counseling-loop.png` | A walked-through counseling loop: six recognized utterances arrive as question cards (topic tag, confidence, dialogue state); the pharmacist sends the preset counseling card; the patient confirms "Got it"; the structured counseling card and timestamped session log are populated. |
| `03-selftest.png` | The built-in browser self-test run headless: summary `Self-test: 12/12 passed`, with every assertion listed as ✔. |

## Regenerate

Requirements: Node.js >= 18 (no npm dependencies), Python 3, and the
preinstalled Chromium used by Playwright.

```bash
# from the repo root
python3 screenshots/take-screenshots.py
```

The script:

1. Opens `index.html` in headless Chromium (offline mock mode).
2. Captures the initial view, walks the counseling loop, and captures it.
3. Reloads, runs the self-test suite, and captures the results.

If a self-test reports a failure (`✘`), the script exits non-zero; fix the
application code before re-running. The screenshots themselves are regenerated
artifacts and are not hand-edited.

## Honest status

- These screenshots were captured in **mock mode** (scripted local recognition and placeholder avatar). They predate the live Sign-Speak bridge; real API evidence is in `../live_evidence/` and the live UI now renders a generated avatar video.
- No real person appears in the screenshots.
