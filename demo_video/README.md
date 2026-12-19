# Demo Video · RxSign

## 当前提交用成片（Live 模式，2026-12-19 录制，已上传 YouTube Unlisted）

| 项 | 值 |
|---|---|
| 路径 | `demo_video/rxsign_live_demo.mp4` |
| YouTube 链接 | https://youtu.be/ErxlfN99ZLk |
| 时长 | 59.48 s（≤ 180 s） |
| 分辨率 / 编码 | 1280 × 720，H.264 yuv420p，25 fps，无音轨（屏幕录制 + 字幕条） |
| 大小 | 640,145 B（约 626 KB） |
| 录制方式 | Playwright 无头 Chromium 驱动 `repo` 的 **live 模式**（`scripts/dev-server.mjs` 在 Node 服务端持有 secret key，浏览器只访问 `/api/*`），2 fps 采帧后 ffmpeg 合成 |
| 真实调用 | `POST /api/generate-avatar` → `slg.3.md` 生成 5.075 s 720p ASL avatar MP4；`POST /api/recognize-video` → `iris.5.glance` 识别生成 clip；`tts.1` 输出 MP3 |
| 诚实声明 | 片中的 avatar 是 Sign-Speak 生成的虚拟形象，不含真人；仅一句短测试用药交代，不是临床验证；WebRTC 路径已实现但未端到端实跑 |

### 复跑 live 录制

```bash
cd 19_iris5
export SIGN_SPEAK_API_KEY="$(cat ../报名提交攻坚/.secrets/signspeak_key.txt)"  # 服务端环境变量，不写入仓库
RX_SPEAK_MODE=live PORT=3202 node repo/scripts/dev-server.mjs > live_demo_server.log 2>&1 &
RX_LIVE_URL=http://127.0.0.1:3202/ python3 demo_video/record_live_demo.py
# 输出 demo_video/rxsign_live_demo.mp4；中间帧 _live_frames/ 已忽略
```

### 视频内容时间线

| 时间（约） | 内容 |
|---|---|
| 0–4 s | RxSign live 模式界面（顶部横幅：Live Sign-Speak API · secret key stays server-side） |
| 4–8 s | 输入短测试用药交代并点击 Send to patient |
| 8–约 28 s | POST `/api/generate-avatar` → `slg.3.md` 轮询任务；患者侧显示真实 720p ASL avatar 视频 |
| 约 28–50 s | 上传生成的 ASL clip → `/api/recognize-video` → `iris.5.glance`；患者侧 transcript 卡片显示 “Take one capsule three times a day after meals, until the full course is finished.”，置信度约 98% |
| 50–59 s | 收尾卡：真实 API 结果、用量与检查数（92 Node checks + 6 adapter tests）；诚实声明 |

> 说明：上方「旧本地离线 mock 成片」保留作为离线回退演示，不用于本次提交。正式提交视频为 `rxsign_live_demo.mp4`。

---

## 旧版本 · 本地离线 mock 成片（未上传；仅留档）

## 成片信息

| 项 | 值 |
|---|---|
| 路径 | `demo_video/rxsign_demo.mp4` |
| 时长 | 68.0 s（目标 60–180 s） |
| 分辨率 | 1280 × 720 |
| 编码 | H.264（libx264），像素格式 yuv420p，25 fps，无音轨 |
| 大小 | 约 0.97 MB |
| 录制日期 | 2026-12-19 |
| 录制方式 | Playwright 无头 Chromium 驱动真实 `repo/index.html`，2 fps 采帧后 ffmpeg 合成 |

## 复跑命令

```bash
cd 19_iris5
python3 demo_video/record_demo.py
# 产物：demo_video/rxsign_demo.mp4；抽帧：demo_video/frames/01.png … 03.png
# 中间帧序列：demo_video/_frames/（已在 .gitignore 排除，可重新生成）
```

依赖：Python 3 + Playwright（已装）；ffmpeg / ffprobe（系统已装，libx264 可用）；Node 不参与录制。

## 逐镜头对应脚本

| 视频时间（约） | 步骤 | 对应 `演示视频脚本.md` | 仓库实现 |
|---|---|---|---|
| 0:00–0:05 | 开场：项目名、mock 标识、诚实横幅 | 概览 A/B | `repo/index.html` |
| 0:05–0:11 | 问候 + 报药名 | C1 | `src/phrases.js` greeting / drug-amoxicillin；`src/dialogue.js` |
| 0:11–0:17 | 剂量 + 频次 | C2 | `src/dialogue.js`；`src/counseling-card.js` |
| 0:17–0:23 | 食物/副作用追问 | C3 前半 | `src/phrases.js` food / headache |
| 0:23–0:29 | 药师预设交代回传 | C3 后半 | `src/app.js` `PRESET_COUNSELING` |
| 0:29–0:35 | 确认：Got it / Say it again | C4 | `src/app.js` `handleConfirmation()` |
| 0:35–0:41 | 交代卡导出 TXT / JSON | C5 | `src/counseling-card.js` |
| 0:41–0:47 | 无障碍开关：大字 / 高对比 / 朗读 | E | `src/accessibility.js` |
| 0:47–0:52 | 重置场景 | C6 | `src/app.js` `resetScenario()` |
| 0:52–1:00 | 内置自测 12/12 通过 | 演示收尾 | `src/selftest.js` |
| 1:00–1:08 | 结尾覆盖：项目名、一句话、诚实标注 | F | 脚本注入的结尾页 |

## 抽帧目检

- `frames/01.png`（约 5 s）：界面全貌、诚实横幅、字幕条在位；
- `frames/02.png`（约 35 s）：交代卡、确认按钮、导出按钮可见；
- `frames/03.png`（约 65 s）：结尾覆盖页，标注 "Local offline mock demo · Not connected to the live Sign-Speak API · Self-test 12/12 passed."

## 诚实声明

- 本视频为**本地离线 mock 演示**：识别走本地词典与脚本化词条，**未连接 Sign-Speak 真实 API**，不包含真实摄像头手语画面、真实准确率或延迟数据；
- 视频**未上传**任何平台，未提交参赛；
- 无第三方版权音乐、影视素材；画面内无可识别人脸；
- 正式提交前：需按 `演示视频脚本.md` 补录真实 API 链路（若联调成功）、上传 YouTube/Vimeo 并把链接填入 `待用户填写.md` #10。
