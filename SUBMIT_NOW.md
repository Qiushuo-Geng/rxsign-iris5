# SUBMIT_NOW · RxSign 提交攻坚操作手册（IRIS 5 Hackathon）

> 面向：报名提交攻坚队（agent `o_000bWadyQja`）。
> 配套字段对照表与逐字段粘贴文案：[`提交字段表.md`](./提交字段表.md)（字段名、必填、字数上限、官网提示均以该表为准）。
> **最新状态（2026-12-20 00:08 北京）：✅ 已通过官方提交表单正式提交。页面显示 `CHEERS! PROJECT SHIPPED.`；提交后表单移除。提交回执见 [`提交回执.md`](./提交回执.md)。**
> 提交前材料状态：已注册并领取 $100 credit；真实密钥完成 live API 联调（avatar / 识别 / TTS）；live 演示视频已上传 YouTube（Unlisted）；公开仓库已推送 GitHub；官方表单提交已完成。
> 原始材料准备阶段的状态记录保留在下文，最新终稿以 `提交字段表.md` §4 与 §8 为准。

## 0. 关键时间（官方规则 §1，美东时间 ET）

- **提交截止：2026-12-31 23:59 ET = 2027-01-01 12:59 北京时间（UTC+8）。**
- 注册同期截止；API 访问已于 2026-12-16 08:00 ET 开放。
- 评审期 2027-01-01 → 2027-01-05：**评委入口与视频链接必须保持可用到此日。**
- 公布获奖约 2027-01-06（CES 2027）；无需到场，主办方不报销差旅。
- **提交即定稿，不可再编辑**；仅链接失效或移除机密/侵权/不当内容时主办方可能允许改动，且不得改变作品实质。

## 1. Stage 0 · 资格自查（先于一切注册动作）

逐条确认（细则见 `提交字段表.md` §6）：

- [ ] 年满 18 周岁且达到居住地法定成年年龄；
- [ ] 居住地**不在**排除名单：巴西、克里米亚、古巴、伊朗、朝鲜、俄罗斯；
- [ ] 非 Sign-Speak 员工/高管/董事及其直系亲属或同住家庭成员，非评委或活动设计运营人员；
- [ ] 每人/每队仅 1 个作品，本人只加入 1 支队伍；
- [ ] 已确认雇主政策允许参赛及领取奖金；
- [ ] 作品为原创，第三方代码/数据/素材许可齐全；视频与影像中出现的个人已取得同意；
- [ ] 作品不含违法、诽谤、仇恨或色情露骨内容。

> 资格存疑先邮件确认：management@sign-speak.com（或 ryan@sign-speak.com）。

## 2. Stage 1 · 注册（本人操作，约 5 分钟）

入口：https://www.sign-speak.com/hackathon （页面顶部 "Join the Hackathon"）。

| 字段 | 填写要点 | 文案来源 |
|---|---|---|
| Full name * | 本人真实姓名 | 本人填写，见 `待用户填写.md` #1 |
| Email address * | 常用邮箱；**API $100 额度按此邮箱首次登录门户到账**，务必记录 | 本人填写，见 `待用户填写.md` #2 |
| Country of residence * | 下拉选择居住地 | 本人选择，见 `待用户填写.md` #3 |
| Company, organization, or university | 可选；无组织留空 | 本人填写，见 `待用户填写.md` #4 |
| Role | 单选：Independent developer / Industry professional participating individually / Student / Founder or entrepreneur / Community member or designer / Other | 本人选择，见 `待用户填写.md` #5 |
| Team mode | 单选：Individually / As a team / Still deciding；单人参赛选 Individually | 本人选择，见 `待用户填写.md` #6 |
| What are you interested in building? | 可选一句话概述 | 字段表 §4 R7（可直接粘贴） |
| Agree to Official Rules + Privacy Policy * | **必须勾选**才能提交注册 | 本人确认 |
| Product updates | 可选营销订阅，不影响参赛 | 按需勾选 |

注册完成后：记录注册邮箱与时间；**注册不等于开通 API 访问**，进入 Stage 2。

## 3. Stage 2 · 激活 API 访问、确认 $100 额度（本人操作）

入口：https://client.sign-speak.com/

1. 用 Stage 1 的注册邮箱登录；
2. 接受 Sign-Speak API 条款；
3. 确认免费额度到账：官方口径为 **$100 API credit**（到账后 12 个月有效；未用完保留在账户；不可转让/折现；额度用尽不会自动扣费）。
   - ⚠️ 第三方 promo 站写的「100 免费 API 分钟」**与官方不一致，以官方 $100 额度为准**；
4. 创建并保管密钥：
   - `s8k_sk_` 服务端密钥：**只能放在自己的服务器/后端，严禁下发到浏览器或移动端**；
   - `s8k_cs_` 客户端密钥：浏览器专用，由后端 `POST /v1/realtime/client_secrets` 临时签发（默认 60 秒，可设 10–600 秒）；
   - 密钥完整值仅创建时显示一次；丢失只能新建并吊销旧钥；
5. 禁止行为（违反可被取消资格/扣发奖金，规则 §11、§14）：逆向工程/反编译/模型抽取蒸馏、用 API 输出训练竞争模型、扫描探测漏洞、绕过速率限制、分享出售转让凭证、骚扰他人。

## 4. Stage 3 · 提交前必须备好的三个入口（阻塞项）

打开提交表单前，下列三项必须就位；当前状态见 §7 完备度表。

| # | 入口 | 官方要求 | 当前状态 |
|---|---|---|---|
| L1 | **Working prototype**（S9） | 免费可用，保持到 2027-01-05；须使用 Sign-Speak API；live link / test build / install steps 均可 | ✅ **已就绪**：公开仓库含完整 live 启动步骤（Node ≥18、零 npm 依赖；`RX_SPEAK_MODE=live npm start`，secret 仅在服务端）。本地 live 服务端 bridge 已用真实 key 验证；如需要纯公网点击入口仍需另行部署。 |
| L2 | **演示视频**（S10） | ≤3 分钟，YouTube 或 Vimeo，公开或 unlisted；无未授权版权素材；英语或 ASL；真人面部须已同意 | ✅ **已完成**：https://youtu.be/ErxlfN99ZLk（Unlisted，59.48 s，1280×720，live 模式实拍；生成 avatar 非真人；无版权音乐）。本地文件 `demo_video/rxsign_live_demo.mp4`。 |
| L3 | **代码仓库链接**（S12/S13） | 公开仓库、私有共享、技术走查、托管演示或可核查构建说明，任选其一 | ✅ **已完成**：https://github.com/Qiushuo-Geng/rxsign-iris5（Public，MIT） |

> 技术核验：`npm test` → 92 Node-side checks + 6 mocked-fetch live-adapter tests 通过；`npm run check` 通过；mock 模式浏览器自测 12/12。真实联调证据在 `live_evidence/`：`slg.3.md` 生成 5.075 s/720p/11.07 MB MP4；`iris.5.glance` 转写 confidence 0.9934（direct）/0.7048（server bridge）；`tts.1` 3.864 s MP3；用量 13 requests / 77.7 input seconds / 1.158 credits。

## 5. Stage 4 · 填写提交表单（本人操作）

入口：https://www.sign-speak.com/hackathon#submit

按页面顺序填写；**所有英文粘贴文案已在 `提交字段表.md` §4 备好**（S7/S8/S11/S12 已按 1000 字符上限核过字数）。下表为逐字段动作与状态：

| 字段 | 动作 | 文案 / 占位 | 状态 |
|---|---|---|---|
| S1 Your name * | Qiushuo Geng（耿秋硕） | 同注册姓名 | ✅ 已知 |
| S2 Email * | qiushuogeng@gmail.com | 同注册邮箱 | ✅ 已知 |
| S3 Team name | 单人留空，或按用户口径 qgeng1465 | — | 待填 |
| S4 Collaborators | 队友姓名+邮箱，每行一位；无需队友注册 | 无队友留空 | 待填 |
| S5 Project name * | 粘贴项目名 | **RxSign — Pharmacy Counter Sign-Language Assistant** | ✅ 已备 |
| S6 Short description * | 粘贴一句话简介 | 字段表 §4 S6 | ✅ 已备 |
| S7 What problem does it solve, and who is it for? * | 粘贴问题/人群/做法/边界（≤1000） | 字段表 §4 S7 | ✅ 已备 |
| S8 Which parts are new? * | 粘贴新增部分说明（≤1000）；本项目为全新开发，需在文案中说明 | 字段表 §4 S8 | ✅ 已备 |
| S9 Working prototype * | 填公开仓库 + live 启动步骤 + 可跑的离线回退 | 字段表 §4 S9 终稿 | ✅ 已备 |
| S10 Demo video * | 粘贴 https://youtu.be/ErxlfN99ZLk | 字段表 §4 S10 | ✅ 已上传 |
| S11 How is Sign-Speak's technology integrated? * | 粘贴真实用到的端点/模型/鉴权说明（≤1000） | 字段表 §4 S11 终稿（991 字符） | ✅ 已更新 |
| S12 Technical verification * | 粘贴核验方式与仓库链接（≤1000） | 字段表 §4 S12 终稿（958 字符） | ✅ 已更新 |
| S13 Code repository link | 粘贴仓库链接（可选，但有助核验） | https://github.com/Qiushuo-Geng/rxsign-iris5 | ✅ 已推送 |
| S14 How easy was the Sign-Speak API to use? * | 下拉：1 Very hard … 5 Very easy；据真实联调体验选 **4 - Easy** | 字段表 §4 说明 / S16 说明小坑 | ✅ 已定 |
| S15 What worked well? | 可选反馈 | 字段表 §4 S15 | 可选 |
| S16 What should we improve? | 可选反馈 | 字段表 §4 S16 | 可选 |

页脚提交承诺：勾选即表示同意 Official Rules、同意被 Sign-Speak 联系、接受 Privacy Policy；每人/每队一个作品，提交后不可重提或编辑。

## 6. Stage 5 · 提交前最终复核（逐项打勾再提交）

- [x] L1 公开仓库与 live 启动步骤已就绪（`repo/`）；本地 live 服务端 bridge 已用真实 key 验证；如需要纯公网点击入口仍可部署；
- [x] L2 视频 59.48 s，YouTube Unlisted：https://youtu.be/ErxlfN99ZLk；无版权音乐；合成的虚拟 avatar，无真人面部；
- [x] L3 公开仓库：https://github.com/Qiushuo-Geng/rxsign-iris5；live_evidence 随仓库提交；
- [x] S7 997 / S8 823 / S11 991 / S12 958 字符，均 ≤1000；口径与 README/视频一致，已如实写明真实联调单句测试；
- [x] S14 = 4 - Easy（基于真实联调；S16 列出小坑）；
- [ ] 提交前建议再于隐身窗口复测 GitHub 与 YouTube 链接（当前均已可访问）；
- [ ] 在 **2026-12-31 23:59 ET（2027-01-01 12:59 北京时间）** 前提交，预留缓冲，不要卡点；
- [ ] 提交后立即截图存档：提交时间、表单确认信息、全部链接。

## 7. 完备度评估（2026-12-19 23:55 更新）

| 类别 | 状态 | 说明 |
|---|:--:|---|
| 官方规则与字段核实 | ✅ 完成 | 活动页 + 规则页 + 两个表单源码逐项解析；截止时间、资格、权重、禁止行为已核对 |
| 提交文案 | ✅ 完成 | 字段表 §4 终稿；S7 997 / S8 823 / S11 991 / S12 958 字符，均 ≤1000 |
| 工程复现材料 | ✅ 完成 | `repo/README.md`、`DEPENDENCIES.md`、`LICENSE`（MIT）、零运行时依赖；`npm run check` 通过 |
| 自动化测试 | ✅ 完成 | 92 Node-side checks + 6 mocked-fetch live-adapter tests 通过；mock 浏览器自测 12/12；新增 native fetch 绑定回归测试 |
| 真实 API 联调 | ✅ 完成 | 真实 key 仅存服务端；`slg.3.md` 生成 5.075 s 720p MP4（11.07 MB）；`iris.5.glance` 识别 0.9934/0.7048；`tts.1` 3.864 s MP3；13 req / 77.7 s / 1.158 credits |
| 线上评委入口 L1 | ✅ 就绪（按 install steps） | 公开仓库 + 本地 live 启动步骤；若需纯浏览器公网 URL 仍可部署 |
| 演示视频 L2 | ✅ 完成 | https://youtu.be/ErxlfN99ZLk（Unlisted，59.48 s，live 模式实拍）；`demo_video/rxsign_live_demo.mp4` |
| 远端仓库 L3 | ✅ 完成 | https://github.com/Qiushuo-Geng/rxsign-iris5（Public，MIT） |
| 无障碍与真实用户验证 | ⚠️ 部分 | 大字体/高对比/语音朗读开关已落地；键盘导航、屏幕阅读器审计、聋人/听障用户测试未做（材料已如实说明） |

**结论：提交材料、真实 API 联调、视频、仓库均已就绪；可提交性从 35% 提升到「可提交」。唯一未完成的是官方表单提交动作；L1 是「可复现 build」，不是常驻公网 demo URL（S9 官方允许 live link / test build / install steps 三者任一）。**

## 8. 风险与注意事项

1. **真实 API 已实测（单句短测试）**：`slg.3.md`、`iris.5.glance`、`tts.1` 与 `/api/*` 服务端 bridge 已用真实 key 验证；仍只覆盖一句短生成 clip，多样真实手语者与更多药房句子尚未验证，不得夸大为临床级准确率。
2. **ASL 范围限制**：API 文档能力以 ASL 为主；原型**不具备中文手语识别能力**，提交材料已保留该诚实说明，不得夸大覆盖范围。
3. **提交后不可改**：评委按提交版本评分；提交后仍可继续开发，但不更新到参赛版本。
4. **评审期可用性**：入口/视频/仓库任一失效都会影响对应维度评分；需在 2027-01-05 前保持链接有效。
5. **奖金税务**：奖金美元支付，税费、银行手续费、汇兑成本由获奖者承担；可能需填 W-9 / W-8BEN；团队奖金支付给代表。

## 9. 官方链接与联系

| 内容 | 地址 |
|---|---|
| 活动主页 / 注册 / 提交 | https://www.sign-speak.com/hackathon |
| 官方规则 | https://www.sign-speak.com/hackathon/rules |
| API 门户 | https://client.sign-speak.com/ |
| API 文档 | https://docs.sign-speak.com/ |
| 实时识别指南 | https://docs.sign-speak.com/guides/realtime |
| 认证与密钥 | https://docs.sign-speak.com/authentication |
| 数据留存说明 | https://www.sign-speak.com/legal/customer |
| 联系邮箱 | management@sign-speak.com · ryan@sign-speak.com |

## 10. 最新边界（2026-12-19 23:55）

- 官方账号已注册，$100 credit 已到账并实际使用 1.158 credits（限额 36,000 input seconds，已用 77.7 s）；真实 key 仅在服务端与私有 `.secrets`，未写入仓库/视频/文档。
- 已用真实 API 完成 avatar → 识别 → TTS 闭环；live 视频已上传 YouTube Unlisted；公开仓库已推送 GitHub。
- **尚未执行官方提交表单的最终提交动作**。
