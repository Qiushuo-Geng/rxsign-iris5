#!/usr/bin/env python3
"""Capture headless-Chromium screenshots of the RxSign offline demo.

New helper script for the submission package; does not modify application code.
Run from the repo root:

    python3 screenshots/take-screenshots.py

Outputs:
    screenshots/01-home.png              # initial app view
    screenshots/02-counseling-loop.png   # walked-through counseling loop
    screenshots/03-selftest.png          # browser self-test results
"""
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parent.parent
INDEX = REPO / "index.html"
OUT = REPO / "screenshots"

# Prefer the system Chromium; fall back to the Playwright-pinned build.
_CANDIDATES = [
    os.environ.get("CHROMIUM_BIN"),
    "/usr/local/bin/chromium",
    "/opt/vm/preinstall/ms-playwright/chromium-1169/chrome-linux/chrome",
]
CHROME = next((c for c in _CANDIDATES if c and os.path.exists(c)), None)


def main() -> int:
    if not INDEX.exists():
        print(f"index.html not found: {INDEX}", file=sys.stderr)
        return 1

    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            headless=True,
            executable_path=CHROME,
            args=["--disable-dev-shm-usage", "--no-sandbox", "--disable-gpu"],
        )
        page = browser.new_page(viewport={"width": 1280, "height": 1400},
                                device_scale_factor=2)
        page.goto(INDEX.as_uri())
        page.wait_for_timeout(300)

        # 1) Initial state
        page.screenshot(path=str(OUT / "01-home.png"), full_page=True)

        # 2) Walk the counseling loop: greeting -> drug -> dose -> frequency
        #    -> follow-up questions -> pharmacist sends preset -> patient confirms.
        phrases = [
            "greeting",
            "drug-amoxicillin",
            "dose-500",
            "freq-tid",
            "food",
            "headache",
        ]
        for phrase in phrases:
            page.click(f'[data-phrase="{phrase}"]')
            page.wait_for_timeout(180)
        page.click("#btn-send-preset")
        page.wait_for_timeout(200)
        page.click('[data-choice="Got it"]')
        page.wait_for_timeout(200)
        page.screenshot(path=str(OUT / "02-counseling-loop.png"), full_page=True)

        # 3) Run the built-in browser self-test and capture the results.
        page.reload()
        page.wait_for_timeout(300)
        page.evaluate("runSelfTests()")
        page.wait_for_selector("#test-results .pass, #test-results .fail")
        page.wait_for_timeout(150)
        results = page.inner_text("#test-results")
        print("--- self-test results ---")
        print(results.strip())
        page.screenshot(path=str(OUT / "03-selftest.png"), full_page=True)

        browser.close()

    # Basic sanity: self-test must report no failures.
    if "✘" in results:
        print("Self-test reported failures; see screenshot.", file=sys.stderr)
        return 2

    print(f"Screenshots written to {OUT}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
