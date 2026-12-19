# Round 3 改进记录 · RxSign（Sign-Speak IRIS 5 Hackathon）

> 日期：2026-12-19（北京）。本记录覆盖 Round 3 打磨：测试口径对齐、占位符集中、提示词与视频脚本复核、本地演示成片、对照评分标准补强弱项。
> 诚实状态：**未报名、未注册、未领取 \$100 额度、未提交作品；真实 API 未实测。** 本轮所有代码改动均在离线 mock 模式下验证。

## 1. 本轮改动清单

### 1.1 测试口径对齐（任务 A）

| 改动 | 文件 | 原因 / 对应踩分点 |
|---|---|---|
| 复跑三套测试并以实测值更新全部文档 | `repo/tests/selftest.mjs`、`repo/src/selftest.js`、各 `.md` | 评审核验要求文档口径与实际可复现结果一致 |
| 浏览器断言 11 → **12 项**：新增「超 1000 字符交代被拒绝并显示错误横幅」 | `repo/src/selftest.js` | 技术实现：输入边界与错误反馈可被测试覆盖 |
| Node 静态检查扩充：无 `innerHTML` 注入写入、无服务端密钥字面量、无障碍标记在位、输入上限存在 | `repo/tests/selftest.mjs` | 技术实现：安全与可维护性的静态证据 |

### 1.2 占位符清理（任务 B）

| 改动 | 文件 | 原因 |
|---|---|---|
| 新建 `待用户填写.md`，集中 15 项必须本人填写的字段（姓名、邮箱、国家、角色、团队、链接、API 易用度自评、密钥等），含编号/原因/填在哪/格式/必填 | `待用户填写.md` | 规范要求正文不留占位符；身份与账号信息不得由 AI 代填 |
| 清除正文全部 `【】`、`[fill]`、`[待填]`、`INSERT`、示例链接占位，改为指向 `待用户填写.md` #编号的指引 | `submission.md`、`提交字段表.md`、`SUBMIT_NOW.md`、`演示视频脚本.md`、`踩分点对照表.md`、`Round2_改进记录.md` | 避免提交时误把占位文案贴入表单 |
| 历史记录中的「待补」表述改为「尚未补齐」，不改变历史事实 | `Round2_改进记录.md`、`踩分点对照表.md` | 口径一致 |

### 1.3 提示词与视频脚本（任务 C）

| 改动 | 文件 | 原因 |
|---|---|---|
| 根目录新建 `prompts/`：`README.md`（声明本项目不调用 LLM、无推理提示词）、`integration.md`（与 `repo/prompts/integration.md` 同源）、`optional-llm.md`（可选增强提示词，明确标注未接入代码） | `prompts/` | 规范要求提示词落盘并与代码模板一致；不得虚构已接入 LLM |
| `演示视频脚本.md` 补统一逐镜头表（时间码｜画面/操作｜字幕｜旁白｜素材来源）、禁止出现内容清单、本地成片规格 | `演示视频脚本.md` | 评审「演示呈现」维度：叙事与操作可复现 |

### 1.4 本地演示成片（任务 D）

| 改动 | 文件 | 原因 |
|---|---|---|
| 无头 Chromium 驱动真实 `repo/index.html`，2 fps 采帧后 ffmpeg 合成 MP4 | `demo_video/record_demo.py`、`demo_video/rxsign_demo.mp4` | 演示维度：本地可看完整闭环；不上传 |
| 抽帧目检 3 张；写 `demo_video/README.md`（规格、复跑命令、逐镜头对照、诚实声明） | `demo_video/frames/`、`demo_video/README.md` | 规范要求成片可复现、可核验 |

### 1.5 弱项补强（任务 E）

对照 `评分标准深度调研.md` 与 `踩分点对照表.md`，本轮针对最弱两项在本地可完成的部分补强：

**技术实现（25%）**

| 补强 | 文件/位置 | 对应差距 |
|---|---|---|
| 自定义交代消息 1000 字符上限，超长拒绝并走错误横幅 | `repo/src/app.js` `sendCounseling()`；`repo/index.html` `maxlength="1000"` + 提示 | 输入边界、失败反馈 |
| 静态安全检查：渲染路径全部 `textContent`/`createTextNode`，Node 检查拦截 `innerHTML` 注入写入与密钥字面量 | `repo/src/app.js`；`repo/tests/selftest.mjs` | 评审对质量/安全/隐私的关注 |
| 错误码→友好文案映射（401/403/429/空转录/任务失败/超时/无 WebRTC 等） | `repo/src/signspeak-client.js` `friendlyMessage()` | 失败路径可理解、可演示 |

**无障碍 UX（15%）**

| 补强 | 文件/位置 | 对应差距 |
|---|---|---|
| 问题流/字幕流 `aria-live="polite"`；摄像头状态 `role="status"`；机器提示与确认状态 `role="status"`；错误横幅 `role="alert"` | `repo/index.html` | 读屏可感知新消息与错误 |
| 跳转链接、可见焦点样式、`aria-pressed` 开关状态、表单 label 关联、输入字数提示 | `repo/index.html` | 键盘与读屏可用性的静态基础 |
| 静态检查断言上述标记存在 | `repo/tests/selftest.mjs` | 防止后续改动回退 |

## 2. 验证结果（命令 + 实测）

| 检查 | 命令 | 结果 |
|---|---|---|
| Node 静态检查 | `cd repo && npm test` | 全部通过（17 项 check 规则；含 20 条词条形状、8 个源码文件语法、安全与无障碍标记） |
| 源码语法 | `npm run check` | 8 个 src 脚本 `node --check` 全部通过 |
| 浏览器自测（file://） | 无头 Chromium 打开 `repo/tests/selftest-browser.html` | **12/12 通过** |
| 成片核验 | `ffprobe demo_video/rxsign_demo.mp4` | h264，1280×720，68.0 s，约 0.95 MB，无音轨 |
| 抽帧目检 | `demo_video/frames/01.png`、`02.png`、`03.png` | 界面正常、字幕条与诚实横幅在位、结尾页标注 12/12 |

## 3. 仍未闭合的差距（需外部条件或本人完成）

1. **真实 API 联调**：需注册领额度、有效 `s8k_sk_`；WebRTC 实时链路、异步识别、Avatar 生成的线上字段/延迟/准确率未实测；后端未部署到评委可访问环境。
2. **共设计与真实用户测试**：尚未邀请聋人/听障用户走查；键盘全流程与屏幕阅读器实测、窄屏真机表现待审计。
3. **远端与提交物料**：仓库远端、线上 demo 链接、YouTube/Vimeo 视频链接、S14 易用度自评均待本人完成（见 `待用户填写.md` #9–#12）。
4. **资格复核**：排除名单存在魁北克口径冲突，注册页需再次核对。

## 4. 从零复现

```bash
cd repo
npm test        # Node 静态检查
npm run check   # 源码语法
npm start       # http://127.0.0.1:3199（端口被占时 PORT=3210）
# 浏览器打开页面 → "Run self-test"（12 项断言）

# 本地演示成片
python3 demo_video/record_demo.py
```
