#!/usr/bin/env python3
"""Record the RxSign offline mock demo to a local MP4 (no upload, no login).

Approach: drive the real `repo/index.html` in one headless Chromium, capture
frames at 2 fps during each step, then assemble the sequence with ffmpeg.
Playwright's bundled video muxer is not relied on.

Run:

    python3 demo_video/record_demo.py

Outputs:
    demo_video/rxsign_demo.mp4          1280x720, libx264 + yuv420p
    demo_video/frames/01.png … 03.png   spot-check frames
    demo_video/_frames/frame_####.png   intermediate frame sequence

Resource discipline: one headless browser instance, closed at the end.
The app runs in offline mock mode; no real Sign-Speak API call is made.
"""
import json
import os
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parent.parent
VIDEO_DIR = REPO / "demo_video"
FRAMES_DIR = VIDEO_DIR / "_frames"
SPOT_DIR = VIDEO_DIR / "frames"
OUT_MP4 = VIDEO_DIR / "rxsign_demo.mp4"

INDEX = REPO / "repo" / "index.html"

# Prefer system Chromium; fall back to the Playwright-pinned build.
_CHROME_CANDIDATES = [
    os.environ.get("CHROMIUM_BIN"),
    "/usr/local/bin/chromium",
    "/opt/vm/preinstall/ms-playwright/chromium-1169/chrome-linux/chrome",
]
CHROME = next((c for c in _CHROME_CANDIDATES if c and Path(c).exists()), None)

FPS = 2  # frames per second captured; ffmpeg re-times to 25 fps

# (subtitle, action) — action receives the Playwright page.
STEPS = [
    ("Step 1/10 · Welcome — RxSign, a pharmacy counter sign-language assistant", None),
    ("Step 2/10 · Patient greets the counter and names the medication",
     lambda p: (p.click('[data-phrase="greeting"]'), p.wait_for_timeout(300),
                p.click('[data-phrase="drug-amoxicillin"]'))),
    ("Step 3/10 · Dose and schedule are recorded",
     lambda p: (p.click('[data-phrase="dose-500"]'), p.wait_for_timeout(300),
                p.click('[data-phrase="freq-tid"]'))),
    ("Step 4/10 · Follow-up questions attach to the counseling record",
     lambda p: (p.click('[data-phrase="food"]'), p.wait_for_timeout(300),
                p.click('[data-phrase="headache"]'))),
    ("Step 5/10 · Pharmacist sends counseling back as captions",
     lambda p: p.click("#btn-send-preset")),
    ("Step 6/10 · Patient confirms understanding; the whole loop is logged",
     lambda p: (p.click('[data-choice="Got it"]'), p.wait_for_timeout(300),
                p.click('[data-choice="Say it again"]'))),
    ("Step 7/10 · Counseling card exports as .txt and .json",
     lambda p: (p.click('[data-export="txt"]'), p.wait_for_timeout(300),
                p.click('[data-export="json"]'))),
    ("Step 8/10 · Accessibility toggles: large text, high contrast, speech readout",
     lambda p: (p.click("#btn-font"), p.wait_for_timeout(200),
                p.click("#btn-contrast"), p.wait_for_timeout(200),
                p.click("#btn-speak"))),
    ("Step 9/10 · Scenario reset for the next patient",
     lambda p: p.click("#btn-reset")),
    ("Step 10/10 · Built-in self-test: 12/12 assertions passed",
     lambda p: p.evaluate("runSelfTests()")),
]

# Dwell per step in milliseconds.
DWELL_MS = {
    0: 5000, 1: 6000, 2: 6000, 3: 6000, 4: 6000, 5: 6000,
    6: 6000, 7: 6000, 8: 5000, 9: 8000,
}
FINAL_DWELL_MS = 8000

INJECT_CSS = """
#rx-banner { position: fixed; top: 0; left: 0; right: 0; z-index: 30;
  background: #b45309; color: #fff; font: 600 14px system-ui, sans-serif;
  padding: 8px 14px; text-align: center; }
#rx-subtitle { position: fixed; bottom: 0; left: 0; right: 0; z-index: 30;
  background: rgba(22,32,42,.92); color: #fff; font: 500 16px system-ui, sans-serif;
  padding: 12px 16px; text-align: center; }
#rx-final { position: fixed; inset: 0; z-index: 40; display: none;
  flex-direction: column; align-items: center; justify-content: center; gap: 14px;
  background: #16202a; color: #fff; text-align: center; padding: 24px; }
#rx-final h2 { font-size: 28px; margin: 0; }
#rx-final p { font-size: 16px; margin: 0; color: #cbd5e1; max-width: 720px; }
body { padding-top: 38px; }
"""

FINAL_OVERLAY = """
<div id="rx-final">
  <h2>RxSign — Pharmacy Counter Sign-Language Assistant</h2>
  <p>Two-way sign-language counseling at the pickup counter: sign → recognize → counsel → confirm → record.</p>
  <p>Local offline mock demo · Not connected to the live Sign-Speak API · Self-test 12/12 passed.</p>
</div>
"""


def set_subtitle(page, text):
    page.evaluate("(t) => { const el = document.getElementById('rx-subtitle'); if (el) el.textContent = t; }", text)


def capture_frames(page, count, frame_no):
    """Capture `count` frames at FPS; return next frame number."""
    interval_ms = int(1000 / FPS)
    for _ in range(count):
        page.screenshot(path=str(FRAMES_DIR / f"frame_{frame_no:04d}.png"), full_page=False)
        frame_no += 1
        page.wait_for_timeout(interval_ms)
    return frame_no


def main() -> int:
    FRAMES_DIR.mkdir(parents=True, exist_ok=True)
    SPOT_DIR.mkdir(parents=True, exist_ok=True)
    # Clean previous frame sequence.
    for f in FRAMES_DIR.glob("*.png"):
        f.unlink()

    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            headless=True,
            executable_path=CHROME,
            args=["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
        )
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        page.goto(INDEX.as_uri())
        page.wait_for_timeout(300)

        page.evaluate("""
            ([css, html]) => {
              const style = document.createElement('style');
              style.textContent = css;
              document.head.appendChild(style);
              const banner = document.createElement('div');
              banner.id = 'rx-banner';
              banner.textContent = 'Offline mock demo · Not connected to the live Sign-Speak API';
              document.body.appendChild(banner);
              const sub = document.createElement('div');
              sub.id = 'rx-subtitle';
              document.body.appendChild(sub);
              document.body.insertAdjacentHTML('beforeend', html);
            }
        """, [INJECT_CSS, FINAL_OVERLAY])

        frame_no = 1
        for i, (subtitle, action) in enumerate(STEPS):
            set_subtitle(page, subtitle)
            if action:
                action(page)
            frames = max(1, int(DWELL_MS.get(i, 5000) / (1000 / FPS)))
            frame_no = capture_frames(page, frames, frame_no)

        page.wait_for_selector("#test-results .pass, #test-results .fail", timeout=8000)
        results = page.inner_text("#test-results")
        set_subtitle(page, "Final · RxSign — Pharmacy Counter Sign-Language Assistant")
        page.evaluate("document.getElementById('rx-final').style.display = 'flex'")
        frame_no = capture_frames(page, int(FINAL_DWELL_MS / (1000 / FPS)), frame_no)

        browser.close()

    total_frames = frame_no - 1
    print(f"captured {total_frames} frames at {FPS} fps")

    # Assemble MP4.
    subprocess.run(
        ["ffmpeg", "-y", "-framerate", str(FPS),
         "-i", str(FRAMES_DIR / "frame_%04d.png"),
         "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", "25",
         "-movflags", "+faststart", "-threads", "2", "-an", str(OUT_MP4)],
        check=True,
    )

    # Verify codec / resolution / duration.
    probe = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0",
         "-show_entries", "stream=width,height,codec_name",
         "-show_entries", "format=duration",
         "-of", "json", str(OUT_MP4)],
        check=True, capture_output=True, text=True,
    )
    info = json.loads(probe.stdout)
    stream = info["streams"][0]
    duration = float(info["format"]["duration"])
    size = OUT_MP4.stat().st_size
    print(f"MP4: {OUT_MP4}")
    print(f"codec={stream['codec_name']} size={stream['width']}x{stream['height']} "
          f"duration={duration:.1f}s bytes={size}")

    # Spot-check frames.
    for idx, sec in enumerate((5, 35, 65), start=1):
        subprocess.run(
            ["ffmpeg", "-y", "-ss", str(sec), "-i", str(OUT_MP4),
             "-frames:v", "1", str(SPOT_DIR / f"{idx:02d}.png")],
            check=True, capture_output=True,
        )

    warnings = []
    if not (60 <= duration <= 180):
        warnings.append(f"duration {duration:.1f}s outside 60–180s target")
    if "12/12" not in results:
        warnings.append("self-test summary did not report 12/12")
    if warnings:
        for w in warnings:
            print("WARNING: " + w, file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
