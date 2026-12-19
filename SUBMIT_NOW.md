# SUBMIT_NOW · RxSign 提交攻坚操作手册（IRIS 5 Hackathon）

> 面向：报名提交攻坚队（agent `o_000bWadyQja`）。
> 配套字段对照表与逐字段粘贴文案：[`提交字段表.md`](./提交字段表.md)（字段名、必填、字数上限、官网提示均以该表为准）。
> **本提交单元（Submission Cell）只做材料准备与文档，未登录、未注册、未领取额度、未提交作品。** 下列注册/激活/提交动作均由攻坚队本人或授权账号执行。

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
| L1 | **线上评委体验入口**（S9 Working prototype） | 免费可用，保持到 2027-01-05；须使用 Sign-Speak API；可给 live link / test build / install steps | ⚠️ 未部署；当前仅有本地/offline mock 入口（`repo/index.html`，零依赖，`npm start` → http://127.0.0.1:3199） |
| L2 | **演示视频**（S10 Demo video） | ≤3 分钟，YouTube 或 Vimeo，公开或不公开（unlisted）均可；无未授权第三方版权素材；英语或 ASL；出现真人面部须已同意 | ⚠️ 成片未录制；分镜脚本见 `演示视频脚本.md`（建议 2:30–2:50） |
| L3 | **代码仓库链接**（S12 技术核验 / S13 Code repository link） | 公开仓库、私有仓库共享给评委、技术走查、托管演示，或可对照 API 使用记录核查的构建说明，任选其一；源码不要求公开 | ⚠️ 本地 git 已初始化并完成首次提交（见 `repo/`），**尚未推送到远端** |

> 技术核验可补充：`npm test` Node 静态检查；浏览器自测 **12/12 断言通过**（截图 `repo/screenshots/03-selftest.png`）；复现步骤见 `repo/README.md`。

## 5. Stage 4 · 填写提交表单（本人操作）

入口：https://www.sign-speak.com/hackathon#submit

按页面顺序填写；**所有英文粘贴文案已在 `提交字段表.md` §4 备好**（S7/S8/S11/S12 已按 1000 字符上限核过字数）。下表为逐字段动作与状态：

| 字段 | 动作 | 文案 / 占位 | 状态 |
|---|---|---|---|
| S1 Your name * | 填提交人（团队代表） | 同注册姓名 | 待填 |
| S2 Email * | 填联系邮箱 | 同注册邮箱 | 待填 |
| S3 Team name | 单人留空；团队填队伍名 | — | 待填 |
| S4 Collaborators | 队友姓名+邮箱，每行一位；无需队友注册 | 无队友留空 | 待填 |
| S5 Project name * | 粘贴项目名 | **RxSign — Pharmacy Counter Sign-Language Assistant** | ✅ 已备 |
| S6 Short description * | 粘贴一句话简介 | 字段表 §4 S6 | ✅ 已备 |
| S7 What problem does it solve, and who is it for? * | 粘贴问题/人群/做法/边界（≤1000） | 字段表 §4 S7 | ✅ 已备 |
| S8 Which parts are new? * | 粘贴新增部分说明（≤1000）；本项目为全新开发，需在文案中说明 | 字段表 §4 S8 | ✅ 已备 |
| S9 Working prototype * | 填线上入口链接；离线/本地复现步骤一并写入 | 字段表 §4 S9；**L1 链接待部署** | ⚠️ 阻塞 |
| S10 Demo video * | 粘贴 YouTube/Vimeo 链接（占位 `youtube.com/watch?v=...`） | **L2 链接待上传** | ⚠️ 阻塞 |
| S11 How is Sign-Speak's technology integrated? * | 粘贴端点/模型/鉴权说明（≤1000） | 字段表 §4 S11 | ✅ 已备 |
| S12 Technical verification * | 粘贴核验方式与仓库链接（≤1000） | 字段表 §4 S12；**L3 链接待推送** | ⚠️ 阻塞 |
| S13 Code repository link | 粘贴仓库链接（可选，但有助核验） | 字段表 §4 S13 | ⚠️ 阻塞 |
| S14 How easy was the Sign-Speak API to use? * | 下拉：1 Very hard … 5 Very easy；**真实联调后据实选择** | 字段表 §4 说明 | ⚠️ 待联调 |
| S15 What worked well? | 可选反馈 | 字段表 §4 S15 | 可选 |
| S16 What should we improve? | 可选反馈 | 字段表 §4 S16 | 可选 |

页脚提交承诺：勾选即表示同意 Official Rules、同意被 Sign-Speak 联系、接受 Privacy Policy；每人/每队一个作品，提交后不可重提或编辑。

## 6. Stage 5 · 提交前最终复核（逐项打勾再提交）

- [ ] L1 线上入口可匿名免费打开，流程可走通；链接有效期覆盖到 **2027-01-05**；
- [ ] L2 视频时长 **≤3:00**（建议 2:30–2:50），平台 YouTube/Vimeo，公开或 unlisted；无未授权版权音乐/影视素材；无未同意的真人面部；
- [ ] L3 仓库/核验材料可被评委访问（公开链接，或私有仓库已共享评委）；
- [ ] S7/S8/S11/S12 文案未超 1000 字符；口径与 README、视频一致，**不声称已接入真实 API、不虚构准确率**；
- [ ] S14 易用度评分基于真实联调体验，未拍脑袋打分；
- [ ] 所有链接在隐身窗口复测可访问；
- [ ] 在 **2026-12-31 23:59 ET（2027-01-01 12:59 北京时间）** 前提交，预留缓冲，不要卡点；
- [ ] 提交后立即截图存档：提交时间、表单确认信息、全部链接。

## 7. 完备度评估（本单元交付时）

| 类别 | 状态 | 说明 |
|---|:--:|---|
| 官方规则与字段核实 | ✅ 完成 | 活动页 + 规则页 + 两个表单源码逐项解析；截止时间、资格、权重、禁止行为已核对 |
| 提交文案（项目名/简介/问题人群/新增部分/API 集成/核验说明） | ✅ 完成 | 字段表 §4；四个 1000 字符字段已核字数 |
| 工程复现材料 | ✅ 完成 | `repo/README.md` 复现步骤、`DEPENDENCIES.md`、`LICENSE`（MIT）、零运行时依赖；`npm test` 与语法检查通过 |
| 截图证据 | ✅ 完成 | 无头 Chromium 三图：初始态 / 闭环态 / 自测 12/12；脚本 `repo/screenshots/take-screenshots.py` 可复跑 |
| 版本管理 | ✅ 完成 | `repo/` 已 `git init` 并完成首次提交；工作区干净 |
| 线上评委入口 L1 | ⛔ 未完成 | 需部署免费后端/静态站，保证评审期可用；当前仅本地 mock |
| 演示视频 L2 | ⛔ 未完成 | 需按脚本录制 ≤3 分钟成片并上传 YouTube/Vimeo |
| 远端仓库 L3 | ⛔ 未完成 | 需推送公开/私有仓库并把链接填入 S12/S13 |
| 真实 API 联调 | ⛔ 未完成 | 有效密钥下实测 WebRTC 实时 / 异步轮询 / Avatar 任务；校准响应字段；S14 据实评分 |
| 无障碍与真实用户验证 | ⚠️ 部分 | 大字体/高对比/语音朗读开关已落地；键盘导航、屏幕阅读器审计、聋人/听障用户测试未做 |

**完备度估算：材料与工程侧约 70%；可提交性（评委可试用 + 视频 + 仓库链接）当前约 35%**——阻塞项集中在 L1/L2/L3 与真实联调，均需攻坚队在截止前完成。

## 8. 风险与注意事项

1. **真实 API 未实测**：适配器骨架、错误分类、mock 回退齐备；线上响应字段、延迟、典型误识别需联调校准。技术实现占 25%，纯 mock 演示会受限。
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

## 10. 本单元未做的事（边界确认）

- 未登录任何官方站点；未注册账号；未领取 $100 额度；
- 未填写或提交任何参赛表单；
- 未改动开发组正在修改的仓库源码（本单元仅新增 `screenshots/` 与提交文档；`LICENSE`/`README`/复现步骤为既有文件，已核验齐备）。
