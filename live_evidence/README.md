# live_evidence · 真实 API 联调证据归档（离线复核说明）

> 本目录是 2026-12-19（北京时间）对 Sign-Speak API 真实调用留下的本地证据存档，供复核与复现。
> 提交已完成，本目录**不再重新提交、不再对外补充承诺**；下列说明只做口径对齐，不改变已对外文案。

## 1. 证据清单与核对结果

| 文件 | 记录内容 | 离线复核核对结果 |
|---|---|---|
| `summary.json` | 直连 smoke 汇总：22 个模型；avatar job `slggen_09d96df31daf46d38e0ff4b31e3661ad`；翻译 job `slrtx_fea3303af4284b778d418fb332283429`；TTS 23,184 B | 与 `live_evidence_run.log` 逐行一致（models 22、generation 为 resume、translation 多次 in_progress 后 completed） |
| `generation.json` | avatar 生成任务：模型 `slg.3.md`，`default-female`，720p，completed，5.075 s | 与 `avatar_counseling.mp4` 磁盘实测一致 |
| `translation.json` | 直连识别：`iris.5.glance`，文本 "Take one capsule three times a day after meals."，confidence 0.993447291820417，5.1 input seconds | 与 `recognize_via_server.json` 的 0.7048 桥接口径分列，未混用 |
| `avatar_counseling.mp4` | 720p ASL avatar MP4 | 11,073,685 B；sha256 `34d299e5e54419ce02c645f6dcab64d1bb7e74b9aa163a8da78fbac9fa8a268e`；ffprobe 5.075 s —— 与 `generation.json` 记录一致 |
| `tts_counseling.mp3` | TTS 输出（直连） | 23,184 B；sha256 `a543ef8cca0f0cb7964e00d714c9a745c79ca07aac8c124554785b40f2035b5a`；ffprobe 3.864 s —— 与 `summary.json` 记录一致 |
| `recognize_via_server.json` | 经 RxSign 服务端桥接识别：job `slrtx_cc20c076a368400cba393cfadca24332`，confidence 0.7047862412889517，两段（"Take one capsule three times a day after meals." / "Complete the full course."），5.1 s | 与 `server_bridge_test.json` 内嵌记录一致 |
| `avatar_via_server_queue.json` | 桥接 avatar 任务排队快照：job `slggen_5db7be03a1d6484089d6a5df34824814`，queued | 与 job 记录衔接 |
| `avatar_via_server_job.json` | 桥接 avatar 任务 completed：`slg.3.md`，5.075 s，file_id `file_6c54bf4b7971478e849a1d2455d5a79e` | 其中 S3 预签名 URL 为**临时下载票**，已过期，不可复刻、不可长期引用；桥接 avatar MP4 未在本地留存 |
| `tts_via_server.mp3` | 经桥接 TTS 输出 | 23,184 B；sha256 `2e059ec1d7e73b8753712f4771f98c902fd88d86fdef09f46a1000fc21c1130a`；ffprobe 3.864 s —— 与 `server_bridge_test.json` 一致 |
| `server_bridge_test.json` | 服务端桥接核验汇总：`/api/config` 无密钥泄露；桥接 TTS / avatar / 识别三项结果；内嵌 `usage_final` 快照 | 与各分项 JSON 一致 |
| `usage_before.json` / `usage_after.json` / `usage_after_demo.json` / `usage_final.json` | 用量快照（rolling 30 天窗口，见 §2） | 数字与对应 JSON 一致；口径见 §2，避免误读 |

## 2. 用量快照口径（四幅快照，同一日窗口，时点不同）

四幅快照的计费窗口均为 `2026-12-19 00:00 → 2026-12-20 00:00 UTC`（rolling 30 天，配额 36,000 秒）。按当日实际采集先后排列：

| 快照文件 | 采集时点（北京时间） | requests | input seconds | credits | 对应阶段 |
|---|---|---:|---:|---:|---|
| `usage_before.json` | 23:38 | 3 | 18.947 | 0.154 | 直连 smoke 之前 |
| `usage_after.json` | 23:39 | 5 | 27.911 | 0.205 | 直连 smoke 之后 |
| `usage_final.json` | 23:44 | 8 | 41.950 | 0.391 | 服务端桥接核验之后（**文件名虽为 final，但它是桥接核验时点快照，不是当日最后一幅**） |
| `usage_after_demo.json` | 23:53 | 13 | 77.700 | 1.158 | live 演示视频录制之后，当日最后一幅 |

口径对齐说明：

- 根 `README.md`、`repo/README.md`「Honest limitations」、`提交字段表.md` §4 S12 / S15 引用的 **13 requests / 77.70 input seconds / 1.158 credits**，对应 `usage_after_demo.json`。
- `repo/README.md`「Real Sign-Speak verification」一节引用的 **8 requests / 41.95 input seconds / 0.391 credits**，对应 `usage_final.json`（桥接核验时点快照）。
- 快照是**时点读数**，彼此不可累加；credits 是计费单位，不等于请求条数。用量接口按滚动窗口统计，跨日数值会随窗口滚动变化。

## 3. 边界与存档说明

- 本目录与仓库代码中**不保存服务端密钥**；证据 JSON 内仅出现模型名、job id、file id 与临时签名 URL。
- 桥接 avatar 任务（`slggen_5db7be...`）的 MP4 未留存本地；`avatar_via_server_job.json` 中的 S3 链接为过期临时票据，复核时不要复用。
- `npm run live:smoke` / 桥接核验需要服务端环境变量 `SIGN_SPEAK_API_KEY`；本轮离线复核**未使用真实密钥、未发起任何线上调用**。
- 已对外文案中的能力边界（ASL 非中文手语、WebRTC 未端到端实跑、未经聋/听障用户测试、单句短测试非临床验证）维持不变，本目录不新增任何承诺。
