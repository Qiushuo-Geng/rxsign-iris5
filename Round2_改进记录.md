# Round 2 · 改进记录（RxSign / Sign-Speak IRIS 5）

> 记录日期：2026-12-19。本文件说明本轮相对 Round 1 做了哪些实质升级、验证结果与遗留项。
> **诚实状态：尚未报名、未领取 \$100 API 额度、未提交作品；本记录不代表已完成注册或提交。**

## 1. 本轮目标

在 Round 1 单文件离线 Demo 基础上，按评审踩分点加固：真实 API 接入骨架、多轮药房对话、可导出交代卡、无障碍能力，并补齐可从零复现的工程规范（源码/脚本/测试/样例数据/提示词/许可）。

## 2. 实质升级（共 6 项）

### 2.1 真实 Sign-Speak API 客户端（WebRTC 实时 + 异步任务 + Avatar + 语音）

- 新增 `repo/src/signspeak-client.js`，`SignSpeakClient` 统一封装：
  - **实时识别**：后端签发客户端密钥 → `POST /v1/realtime/calls` WebRTC 会话 → 数据通道 `sign-speak-events` 收发 `slr.start/stop`、`slr.transcript.delta/done`；
  - **异步识别**：`POST /v1/files` 上传 → `POST /v1/sign/translations` 建任务 → 轮询 `GET /v1/sign/translations/{id}` 至 completed；
  - **Avatar 生成**：`POST /v1/sign/generations` 任务化生成手语视频；
  - **语音**：`POST /v1/audio/speech`（文字→MP3）、`POST /v1/audio/transcriptions`（语音→文字）；
  - 错误分类：401/403/429、媒体拒绝、任务失败、轮询超时、密钥缺失；
  - **mock 回退**：未配置 live 时走本地词条引擎，离线可演示。
- 鉴权合规：`s8k_sk_` 密钥只留在服务端；浏览器经后端 `/api/client-secret` 取短期 `s8k_cs_`。
- 对应评审维度：技术实现（25%）。

### 2.2 多轮药房对话状态机

- 新增 `repo/src/dialogue.js`，状态流：`idle → drug_name → dose → frequency → counseling → confirmed`。
- 意图路由：问候、药品名、剂量疑问、剂量确认、频次疑问、频次确认、饮食、不良反应、确认、复述、致谢；
- 复述回到交代环节；饮食/不良反应补充记录；确认后进入留痕；
- 状态机不碰 DOM，返回 `{ state, prompt, records, events }`，便于测试与替换。
- 对应评审维度：群体影响（30%）、技术实现（25%）。

### 2.3 可打印 / 可导出的用药交代卡

- 新增 `repo/src/counseling-card.js`：由对话记录装配结构化卡片（药品、剂量、频次、饮食关系、不良反应、警示项、确认状态、时间戳、免责说明）；
- 支持 **打印**（独立打印窗口）、**导出 `.txt`**、**导出 `.json`**；页面内实时预览。
- 对应评审维度：群体影响（30%）、无障碍 UX（15%）。

### 2.4 无障碍能力升级

- 新增 `repo/src/accessibility.js`：大字体、高对比、可选语音朗读（可打断）三档开关；
- 页面补 ARIA 标签、可见焦点、`aria-pressed` 状态、`aria-live` 字幕区；颜色不作为唯一信息载体；
- 患者侧以字幕为主，不依赖听力。
- 对应评审维度：无障碍与用户体验（15%）。

### 2.5 Mock 词条词典扩充

- `repo/src/phrases.js` 从 4 条扩到 **15 条**，覆盖问候、两种药品、剂量/频次问答、饮食、两类不良反应、确认、复述、致谢；
- 每条含文本、意图、标签、置信度、时间轴片段；结构化字段（drug/dose/frequency）供状态机使用。
- 对应评审维度：演示与呈现（10%）、群体影响（30%）。

### 2.6 自测体系扩充与工程规范补齐

- 浏览器自测扩到 **8 项断言**（词典完整性、mock 引擎、状态机全流程、复述回退、交代卡导出、无障碍开关、字幕/确认流、配置安全）：`repo/src/selftest.js`；
- 新增 Node 静态检查 `repo/tests/selftest.mjs`：文件齐全性、`node --check` 语法、词条形状与置信度区间、样例 JSON、package 脚本；
- 新增开发服务器 `repo/scripts/dev-server.mjs`：静态托管 + 配置注入 + 客户端密钥代理桩；`repo/scripts/start.sh` 包装启动；
- 样例数据 `repo/data/sample-counseling.json`；提示词库 `repo/prompts/integration.md`；依赖说明 `repo/DEPENDENCIES.md`；素材说明 `repo/assets/README.md`；`LICENSE`（MIT）；`package.json`（start/test/check，零依赖）。
- 对应评审维度：技术实现（25%）、演示与呈现（10%）。

## 3. 文件清单（本轮新增/变更）

```
19_iris5/
├── Round2_评审对标.md            # 五维自评 + 最弱两项（新增）
├── Round2_改进记录.md            # 本文件（新增）
├── 规则核实.md                   # Round 1 保留
├── 选题与理由.md                 # Round 1 保留
├── submission.md                 # 已按 Round 2 功能更新
├── 演示视频脚本.md               # 已按状态机/卡片导出/无障碍更新
├── 提交清单.md                   # Round 1 保留
└── repo/
    ├── index.html                # 重构：加载模块化源码，新 UI 与开关
    ├── package.json              # 新增：脚本与元数据，零依赖
    ├── LICENSE                    # 新增：MIT
    ├── README.md                  # 重写：从零复现、架构、API、测试
    ├── DEPENDENCIES.md           # 新增：运行/开发依赖、浏览器 API、环境变量
    ├── scripts/
    │   ├── dev-server.mjs         # 新增：静态服务 + 密钥代理桩
    │   └── start.sh               # 新增：启动包装
    ├── src/
    │   ├── config.js              # 新增：运行配置与注入兜底
    │   ├── phrases.js             # 新增：mock 词条词典（15 条）
    │   ├── signspeak-client.js     # 新增：真实 API 客户端 + mock 回退
    │   ├── dialogue.js            # 新增：多轮对话状态机
    │   ├── counseling-card.js      # 新增：交代卡装配/导出/打印
    │   ├── accessibility.js       # 新增：无障碍开关
    │   ├── app.js                 # 新增：UI 编排与公开方法
    │   └── selftest.js            # 新增：浏览器自测套件（8 项）
    ├── data/
    │   └── sample-counseling.json # 新增：样例结构化交代记录
    ├── prompts/
    │   └── integration.md         # 新增：构建/评审/提交复用提示词
    ├── assets/
    │   └── README.md              # 新增：无二进制素材说明
    └── tests/
        ├── selftest.mjs           # 新增：Node 静态检查
        └── selftest-browser.html  # 新增：浏览器自测 harness
```

## 4. 验证结果（本轮实跑）

| 检查 | 命令 / 方式 | 结果 |
|---|---|---|
| 浏览器自测（8 断言） | 无头 Chromium 打开 `tests/selftest-browser.html` | **8/8 通过** |
| 离线 file:// 自测 | 无头 Chromium 直接打开 `index.html` | **8/8 通过** |
| Node 静态检查 | `node tests/selftest.mjs` | **全部通过**（文件、语法、词典、样例 JSON、脚本） |
| 开发服务器冒烟 | `PORT=3198 node scripts/dev-server.mjs` | `/api/config` 正常；`/` 返回 200；mock 模式下 `/api/client-secret` 返回 501 明确提示 |
| 语法检查 | `node --check` 逐个 src 脚本 | 8 个脚本全部通过 |

## 5. 相对 Round 1 的主要变化

- 从单文件内联脚本 → 模块化源码（配置/词典/客户端/状态机/卡片/无障碍/应用/自测分层）；
- API 适配器从「TODO 占位」→ 完整方法骨架、错误处理与 mock 回退；
- 从单轮问答 → 多轮状态机驱动的药房交代流程；
- 新增交代卡打印/TXT/JSON 导出与会话留痕；
- 新增无障碍三档开关与 ARIA/焦点处理；
- 补齐可复现工程规范：脚本、测试、样例数据、提示词、依赖清单、许可。

## 6. 遗留项与风险（诚实记录）

1. **真实 API 未实测**：未注册、无有效密钥；WebRTC/异步/Avatar 链路的线上响应字段尚未校准，后端未部署。
2. **无障碍未做读屏/键盘审计**：焦点顺序、aria-live 播报、窄屏真机表现待验；无聋人用户测试。
3. **演示成片未录制**：视频链接、线上 demo 链接、仓库链接均为待办。
4. **ASL 范围限制**：API 文档能力以 ASL 为主；原型不具备中文手语识别能力，提交材料需保留该说明。
5. 第三方 promo 站「100 分钟」口径与官方「\$100 额度」不一致，已在 `规则核实.md` 纠正，以官方为准。

## 7. 复现步骤（从零）

```bash
# 1. 进入仓库
cd repo

# 2. 无需安装依赖（Node >= 18）
npm test        # Node 静态检查
npm run check   # 源码语法检查
npm start       # 启动 http://127.0.0.1:3199

# 3. 浏览器打开页面，点 "Run self-test" 跑 12 项断言
#    或直接打开 tests/selftest-browser.html
```

Live 接入预留：设置 `RX_SPEAK_MODE=live` 与服务端 `SIGN_SPEAK_API_KEY`，按 `repo/README.md`「API integration」一节完成客户端方法联调。

---

# Round 3 · 深度调研对照与补缺记录（2026-12-19）

> 触发：新增必做项——深度调研 IRIS 5 评分标准/踩分点/往届偏好，产出调研文档与对照表，并当场补齐能补的差距。
> **诚实状态不变：尚未报名、未领额度、未提交；真实 API 未实测。**

## 1. 调研产出

- `评分标准深度调研.md`：官方五维 rubric、主办方价值取向、同类无障碍赛事评审偏好（Pitt / Microsoft AI4A / Google-Aktion Mensch / Digital Bridge / UbiComp）、未查到项（往届获奖名单、评委名单与点评、Devpost 镜像页均「未查到」）、口径冲突（魁北克排除项；\$100 额度 vs「100 分钟」）。
- `踩分点对照表.md`：逐评分点列出权重、偏好证据、我方仓库证据（文件/函数）、差距、本轮已补改动、剩余待办；最弱两项为技术实现（25%）与无障碍 UX（15%）。

## 2. 本轮包内补齐的改动（可复现）

| 差距 | 改动 | 位置 |
|---|---|---|
| 识别/网络失败只写日志，无可见反馈 | 新增错误横幅（`role="alert"`），错误码映射为友好文案；空转录单独报错；空输入给出提示 | `src/signspeak-client.js` `friendlyMessage()`；`src/app.js` `showError()` / `sendCounseling()` |
| 演示中途无法重置场景 | 新增「Restart scenario」按钮：清空问题/字幕/确认记录与卡片预览，机器复位到 idle，隐藏错误横幅 | `src/app.js` `resetScenario()`；`index.html` `#btn-reset` |
| Mock 词条覆盖偏窄 | 词典 15 → **20 条**：处方就绪、续方、剂量偏小、过敏、恶心等意图；状态机补 `status-question` 路由 | `src/phrases.js`；`src/dialogue.js` |
| 无障碍语义标注不足 | 跳转链接、`role="status"`（机器提示/确认状态）、可见焦点与 `aria-pressed` 保留；错误横幅 `role="alert"` | `index.html`；`src/accessibility.js` |
| 自测覆盖不全 | 浏览器断言 8 → **12 项**：错误映射、未知意图不崩溃、重置清空、超长交代拒绝；Node 静态检查补 DOM 控件、方法暴露、安全（无 innerHTML 注入/无密钥字面量）与无障碍标记校验 | `src/selftest.js`；`tests/selftest.mjs` |
| 材料与现状不同步 | README 补「用户需求→功能」对照、共设计评审清单（标注尚未完成）；提交清单/视频脚本/提交描述同步断言数、重置与错误反馈；规则核实补魁北克口径冲突 | `repo/README.md`、`提交清单.md`、`演示视频脚本.md`、`submission.md`、`规则核实.md` |

## 3. 验证结果（本轮实跑）

| 检查 | 命令 / 方式 | 结果 |
|---|---|---|
| Node 静态检查 | `node tests/selftest.mjs` | 全部通过（文件、语法、20 条词典形状、样例 JSON、脚本、DOM 控件、方法暴露） |
| 浏览器自测（HTTP） | 无头 Chromium 打开 `tests/selftest-browser.html`（dev server 端口 3210） | **12/12 通过** |
| 浏览器自测（离线 file://） | 无头 Chromium 直接打开 harness | **12/12 通过** |
| 开发服务器冒烟 | `PORT=3210 node scripts/dev-server.mjs` | `/` 200；`/api/config` 200；mock 模式 `/api/client-secret` 501 明确提示 |

## 4. 仍未补、需外部条件或用户本人完成

1. **真实 API 联调**：需注册领额度、有效 `s8k_sk_`；WebRTC/异步/Avatar 线上字段与延迟未校准；后端未部署到评委可访问环境。
2. **共设计/用户测试**：尚未邀请聋人或听障评审走查；键盘全流程、读屏播报、窄屏真机表现待审计。
3. **演示成片**：脚本就绪，视频未录制、未上传；线上 demo 链接与仓库链接尚未补齐（见 `待用户填写.md` #9–#11）。
4. **资格复核**：魁北克排除项口径冲突需在注册页再次核对；本人资格承诺由本人逐条勾选。

## 5. 从零复现

```bash
cd repo
npm test        # Node 静态检查
npm run check   # 源码语法检查
npm start       # http://127.0.0.1:3199（端口被占时用 PORT=3210）
# 浏览器打开页面 → "Run self-test"（12 项断言）
```
