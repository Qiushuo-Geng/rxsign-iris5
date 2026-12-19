# Submission Draft · RxSign（Sign-Speak IRIS 5 Hackathon）

> **最新状态（2026-12-19 23:55 北京，覆盖下文旧状态）**：已注册并领取 $100 credit；已真实联调 `slg.3.md`（avatar，5.075 s/720p/11.07 MB）、`iris.5.glance`（识别 confidence 0.9934 direct / 0.7048 bridge）、`tts.1`（3.864 s MP3）；live 视频 https://youtu.be/ErxlfN99ZLk（Unlisted，59.48 s）；公开仓库 https://github.com/Qiushuo-Geng/rxsign-iris5；用量 13 requests / 77.7 input seconds / 1.158 credits。当前只差官方提交表单动作。最新逐字段终稿见 `提交字段表.md` §4。


> 用途：对照官方提交表单逐项填写。需本人提供的姓名、邮箱、链接、自评等集中在 `待用户填写.md`（见编号 #1–#15）。
> **诚实状态：截至本稿写入，尚未报名、未领取 \$100 API 额度、未提交作品。** 本文件不代表已完成注册或提交；提交前请按 `提交清单.md` 走完本人步骤。
> 规则依据：`规则核实.md`（官方规则 §4 提交要求、§6 评审标准）。

## 表单字段对照填写

### 1. Project name（项目名称）

**RxSign — Pharmacy Counter Sign-Language Assistant**

### 2. One-line pitch（一句话简介）

A two-way sign-language assistant for pharmacy pickup counters: Deaf and hard-of-hearing patients sign questions, Sign-Speak recognizes them for the pharmacist, and medication counseling is sent back as captions (and an ASL avatar), with a confirm-back loop and a traceable record.

### 3. Description（项目描述：做了什么 / 解决什么问题 / 面向谁）

**What we built**
RxSign is a web prototype that closes the communication loop at an outpatient/community pharmacy window. A multi-turn dialogue machine walks the exchange through drug → dose → frequency → counseling → confirmation. The patient side captures sign language; the Sign-Speak API recognizes ASL into English, which appears as a question card for the pharmacist (topic tag, confidence, timed segments). The pharmacist sends counseling — a preset medication card or a typed message — back to the patient as captions; in the live build the counseling text also drives an ASL avatar video. A structured medication counseling card can be printed or exported as `.txt` / `.json`. The patient confirms with "Got it / Say it again / I have a question", and every step is written to a timestamped session log. Accessibility toggles provide large text, high contrast, and an optional speech readout.

**Problem**
At pharmacy windows, Deaf and hard-of-hearing patients often rely on pen-and-paper, family members, or ad-hoc typing. Medication counseling can be missed, questions go unasked, and the exchange leaves no record. Miscommunication here can lead to missed doses, incorrect dosing, or overlooked side effects.

**Who it is for**
- Deaf and hard-of-hearing patients picking up prescriptions;
- outpatient and community pharmacists giving medication counseling;
- pharmacy/hospital service teams that need traceable counseling records.

**Scope (MVP)**
Pharmacy-window counseling loop, multi-turn dialogue state machine, preset/typed counseling, counseling card with print/TXT/JSON export, confirmation states, session log, offline mock fallback, API adapter with live stubs, and large-text/high-contrast/speech-readout toggles. Out of scope: triage or diagnosis, prescription review, pharmacy/HIS system integration, and Chinese sign language recognition.

### 4. How the project uses the Sign-Speak API（API 使用说明）

- **ASL recognition (patient → pharmacist):** patient camera video is recognized to English text.
  - Realtime path (primary): browser WebRTC session to `POST /v1/realtime/calls`; the server mints a client secret (`s8k_cs_`) via `POST /v1/realtime/client_secrets` using the secret key (`s8k_sk_`, kept server-side). Events on the `sign-speak-events` channel: `slr.start` → `slr.transcript.delta` → `slr.stop` → `slr.transcript.done` (`text`, `segments`, `confidence`).
  - Async fallback: upload video via `POST /v1/files` (`purpose=input`) → start `POST /v1/sign/translations` → poll `GET /v1/sign/translations/{id}` until `status === "completed"`.
  - Default model: `iris.5.glance` (realtime balance of speed and accuracy).
- **ASL avatar generation (pharmacist → patient):** counseling text is sent to `POST /v1/sign/generations` to produce an avatar signing video; alternatively `slg.render` over the realtime channel.
- **Optional speech support:** pharmacist speech can be transcribed with `POST /v1/audio/transcriptions`; captions can be spoken with `POST /v1/audio/speech`.
- **Security:** the secret key never leaves the server; the browser only receives a short-lived client secret. No reverse engineering, model distillation, or training a competing model on API outputs (per official rules §11).

### 5. What is new（本次新增部分）

> 规则要求：必须说明哪些部分是新的，评委只对新部分打分。若基于旧项目改造，请逐项列明；本原型为全新开发。

- New: the pharmacy-window two-way counseling loop built on the Sign-Speak recognition and avatar-generation APIs;
- New: multi-turn pharmacy dialogue state machine (drug → dose → frequency → counseling → confirmed) with intent routing;
- New: structured medication counseling card (drug, dose, frequency, food relation, side effects, warnings) with print / `.txt` / `.json` export;
- New: patient-side confirmation states and a traceable session log;
- New: accessibility layer — large text, high contrast, captions-first layout, optional speech readout;
- New: API adapter layer separating the UI from provider calls, with mock fallback for offline demonstration; browser self-test (12 assertions) and Node static checks.

### 6. Demo video（演示视频）

- Requirement: ≤ 3 minutes, public or unlisted on YouTube or Vimeo; no unlicensed third-party copyrighted material; English or ASL acceptable.
- Link: 视频链接由本人上传后填入（见 `待用户填写.md` #10）。
- Script: 见 `演示视频脚本.md`（2–3 分钟分镜与旁白）。

### 7. Way to try the project（评委体验入口）

- Requirement: live link / test build / install steps; free for judges; available through the judging period (**2027-01-05**).
- 线上入口链接由本人部署后填入（见 `待用户填写.md` #9）；离线 fallback 与本地运行步骤如下。
- Offline fallback: open `repo/index.html` in a modern browser; no build step or network required (mock mode).
- Local run: Node.js >= 18, no dependencies — `npm start` serves `http://127.0.0.1:3199`; `npm test` runs Node static checks; the page's **Run self-test** button runs the browser suite.
- Install steps: dependencies, startup command, and environment variables `PORT` / `RX_SPEAK_MODE` / `SIGN_SPEAK_API_KEY` are documented in `repo/README.md`「Config and environment」; the server-side key itself is entered by the entrant (见 `待用户填写.md` #15).

### 8. Technical verification（技术核验方式，至少一种）

- [ ] Public repository: 仓库链接由本人推送后填入（见 `待用户填写.md` #11）。
- [ ] Private repository shared with judges: 共享方式与账号由本人填写（见 `待用户填写.md` #11）。
- [ ] Live or recorded technical walkthrough: 走查链接由本人补充。
- [ ] Hosted demonstration: 托管演示链接由本人补充。
- [ ] Build explanation checkable against API usage records: 构建说明见 `repo/README.md`，可对照 API 使用记录核查。

> 规则说明：源码不要求公开；可任选一种可核验方式。

### 9. Submission language（提交语言）

English（视频旁白与表单文案均为英语；如用 ASL 演示亦可，规则允许）。

### 10. Eligibility declarations（资格与承诺，提交前逐条确认）

- [ ] 本人年满 18 周岁，且达到居住地法定成年年龄；
- [ ] 居住地不在排除名单（巴西、克里米亚、古巴、伊朗、朝鲜、俄罗斯）；
- [ ] 非 Sign-Speak 员工/高管/董事及其直系亲属或同住家庭成员，非评委或活动设计运营人员；
- [ ] 每人/每队仅提交 1 个作品，本人仅加入 1 支队伍；
- [ ] 作品为原创，第三方代码/数据/素材均符合许可；
- [ ] 视频及作品中出现的个人/影像均已取得当事人同意；
- [ ] 作品不含违法、诽谤、仇恨或色情露骨内容；
- [ ] 已确认雇主政策允许参赛及领取奖金；
- [ ] 理解提交后作品定稿、不可再编辑，评委按提交版本评分。

## 提交前复核清单

- [ ] 视频 ≤ 3 分钟，YouTube/Vimeo 公开或不公开，无未授权版权素材；
- [ ] 评委入口免费可用，且保持到 2027-01-05；
- [ ] API 使用说明与真实调用端点一致；
- [ ] 仓库/核验链接可访问；
- [ ] 在 **2026-12-31 23:59 ET（= 2027-01-01 12:59 北京时间）** 前通过表单提交；
- [ ] 提交后截图存档，记录提交时间与表单确认信息。

## 参考来源（官方）

- 活动页：https://www.sign-speak.com/hackathon
- 官方规则：https://www.sign-speak.com/hackathon/rules
- API 门户：https://client.sign-speak.com/
- API 文档：https://docs.sign-speak.com/
