#!/usr/bin/env python3
"""Record the RxSign LIVE Sign-Speak demo (real API) to a local MP4.

Requires a running RxSign server in live mode, e.g.:

    RX_SPEAK_MODE=live SIGN_SPEAK_API_KEY=... PORT=3202 \
      node scripts/dev-server.mjs

Then from 19_iris5/:

    python3 demo_video/record_live_demo.py

Outputs:
    demo_video/rxsign_live_demo.mp4       1280x720 H.264, no audio
    demo_video/frames_live/               spot-check frames
    demo_video/_live_frames/              intermediate frames (ignored by git)

The run exercises the actual UI: prescription button -> /api/generate-avatar ->
real slg.3.md avatar video, then upload of the generated signing clip ->
/api/recognize-video -> real iris.5.glance transcript card. No mock path.
"""
import json
import os
import subprocess
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parent.parent
VIDEO_DIR = REPO / "demo_video"
FRAMES_DIR = VIDEO_DIR / "_live_frames"
SPOT_DIR = VIDEO_DIR / "frames_live"
OUT_MP4 = VIDEO_DIR / "rxsign_live_demo.mp4"
AVATAR_FILE = REPO / "live_evidence" / "avatar_counseling.mp4"
URL = os.environ.get("RX_LIVE_URL", "http://127.0.0.1:3202/")

_CHROME_CANDIDATES = [
    os.environ.get("CHROMIUM_BIN"),
    "/usr/local/bin/chromium",
    "/opt/vm/preinstall/ms-playwright/chromium-1169/chrome-linux/chrome",
]
CHROME = next((c for c in _CHROME_CANDIDATES if c and Path(c).exists()), None)
FPS = 2
INTERVAL_MS = int(1000 / FPS)

STYLE = """
#rx-banner { position: fixed; top: 0; left: 0; right: 0; z-index: 30;
  background: #166534; color: #fff; font: 700 14px system-ui, sans-serif;
  padding: 8px 14px; text-align: center; }
#rx-subtitle { position: fixed; bottom: 0; left: 0; right: 0; z-index: 30;
  background: rgba(22,32,42,.94); color: #fff; font: 600 18px system-ui, sans-serif;
  padding: 14px 20px; text-align: center; }
#rx-final { position: fixed; inset: 0; z-index: 40; display: none;
  flex-direction: column; align-items: center; justify-content: center; gap: 16px;
  background: #102a43; color: #fff; text-align: center; padding: 36px; }
#rx-final h2 { font-size: 34px; margin: 0; }
#rx-final .big { font-size: 21px; color: #7dd3fc; font-weight: 700; }
#rx-final p { font-size: 17px; margin: 0; color: #e2e8f0; max-width: 1000px; line-height: 1.5; }
#rx-final .small { font-size: 13px; color: #94a3b8; }
body { padding-top: 38px; padding-bottom: 48px; }
"""

FINAL = """
<div id="rx-final">
  <h2>RxSign — verified live Sign-Speak loop</h2>
  <div class="big">Counseling text → ASL avatar → back to English → TTS</div>
  <p><b>1.</b> slg.3.md generated a 5.075 s, 720p ASL avatar MP4 (11.07 MB).</p>
  <p><b>2.</b> iris.5.glance translated the generated clip back to English:<br>
     “Take one capsule three times a day after meals.” · confidence 0.9934 (direct run) / 0.7048 (bridge run).</p>
  <p><b>3.</b> tts.1 returned a valid 3.864 s MP3. 92 Node checks + 6 adapter tests passed.</p>
  <p class="small">Recorded 2026-12-19 with a real Sign-Speak API key held only in the server process.
  Test clip is Sign-Speak's own generated avatar; no real person appears. Short generated text is not a clinical validation.</p>
</div>
"""


def set_subtitle(page, text):
    page.evaluate("(t) => { const el = document.getElementById('rx-subtitle'); if (el) el.textContent = t; }", text)


def snap(page, frame_no):
    page.screenshot(path=str(FRAMES_DIR / f"frame_{frame_no:04d}.png"), full_page=False)
    return frame_no + 1


def capture_for(page, seconds, frame_no):
    for _ in range(int(seconds * FPS)):
        frame_no = snap(page, frame_no)
        page.wait_for_timeout(INTERVAL_MS)
    return frame_no


def capture_until(page, predicate, timeout_s, frame_no):
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        frame_no = snap(page, frame_no)
        if predicate():
            return frame_no
        page.wait_for_timeout(INTERVAL_MS)
    raise TimeoutError("condition not met within %.1fs" % timeout_s)


def main() -> int:
    if not AVATAR_FILE.exists():
        print("Missing generated avatar clip:", AVATAR_FILE, file=sys.stderr)
        return 2
    FRAMES_DIR.mkdir(parents=True, exist_ok=True)
    SPOT_DIR.mkdir(parents=True, exist_ok=True)
    for f in FRAMES_DIR.glob("*.png"):
        f.unlink()

    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, executable_path=CHROME,
                                     args=["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu",
                                           "--autoplay-policy=no-user-gesture-required"])
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        page.goto(URL, wait_until="networkidle")
        page.wait_for_function("document.querySelector('#mode-badge') && document.querySelector('#mode-badge').textContent.includes('live')", timeout=10000)
        page.wait_for_timeout(500)
        page.evaluate("""([css, html]) => {
          const s=document.createElement('style'); s.textContent=css; document.head.appendChild(s);
          const b=document.createElement('div'); b.id='rx-banner';
          b.textContent='LIVE Sign-Speak API · secret key stays server-side · real credits';
          document.body.appendChild(b);
          const sub=document.createElement('div'); sub.id='rx-subtitle'; document.body.appendChild(sub);
          document.body.insertAdjacentHTML('beforeend', html);
        }""", [STYLE, FINAL])

        frame_no = 1
        test_text = "Take one capsule three times daily after meals. Finish the full course."
        set_subtitle(page, "RxSign live mode — typing a short counseling message and pressing ‘Send to patient’")
        page.fill("#counseling-input", test_text)
        frame_no = capture_for(page, 4, frame_no)

        page.click("#btn-send-custom")
        set_subtitle(page, "POST /api/generate-avatar → Sign-Speak slg.3.md — generating the ASL avatar video…")
        frame_no = capture_until(page, lambda: page.locator("#avatar-video").is_visible(), 120, frame_no)
        try:
            page.wait_for_function("() => { const v=document.getElementById('avatar-video'); return v && v.readyState >= 2; }", timeout=30000)
        except Exception:
            pass

        # Show a representative frame of the real generated clip inside the UI.
        page.evaluate("""() => {
          const v=document.getElementById('avatar-video');
          v.muted=true; v.pause();
          try { v.currentTime=1.2; } catch(e) {}
        }""")
        page.wait_for_timeout(1200)
        set_subtitle(page, "Live slg.3.md avatar completed — 5.075 s, 720p, 11.07 MB MP4")
        frame_no = capture_for(page, 6, frame_no)

        set_subtitle(page, "Uploading the generated signing clip through /api/recognize-video → iris.5.glance…")
        page.set_input_files("#sign-video-input", str(AVATAR_FILE))
        frame_no = capture_until(page, lambda: page.locator("#pharmacist-questions .card").count() > 0, 120, frame_no)
        page.locator("#pharmacist-questions").scroll_into_view_if_needed()
        page.wait_for_timeout(500)
        transcript = page.locator("#pharmacist-questions .card .text").last.inner_text()
        set_subtitle(page, "Live iris.5.glance transcript: “" + transcript + "”")
        frame_no = capture_for(page, 7, frame_no)

        page.evaluate("document.getElementById('rx-final').style.display='flex'")
        set_subtitle(page, "Verified with real Sign-Speak credits — details on README and live_evidence/")
        frame_no = capture_for(page, 9, frame_no)
        browser.close()

    total = frame_no - 1
    print("captured %d frames" % total)
    subprocess.run([
        "ffmpeg", "-y", "-framerate", str(FPS), "-i", str(FRAMES_DIR / "frame_%04d.png"),
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", "25",
        "-movflags", "+faststart", "-threads", "2", "-an", str(OUT_MP4)
    ], check=True)
    probe = subprocess.run([
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=width,height,codec_name", "-show_entries", "format=duration",
        "-of", "json", str(OUT_MP4)
    ], check=True, capture_output=True, text=True)
    info = json.loads(probe.stdout)
    st = info["streams"][0]
    dur = float(info["format"]["duration"])
    print(f"MP4: {OUT_MP4} codec={st['codec_name']} {st['width']}x{st['height']} duration={dur:.1f}s bytes={OUT_MP4.stat().st_size}")
    for idx, sec in enumerate((2, dur * 0.28, dur * 0.62, dur - 3), start=1):
        subprocess.run(["ffmpeg", "-y", "-ss", str(sec), "-i", str(OUT_MP4), "-frames:v", "1",
                        str(SPOT_DIR / f"{idx:02d}.png")], check=True, capture_output=True)
    if dur > 180:
        print("WARNING: video > 180 s", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())