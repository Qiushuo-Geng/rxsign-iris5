# Demo Video · RxSign（本地离线成片，未上传）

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
