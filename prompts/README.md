# Prompts · RxSign（Sign-Speak IRIS 5 Hackathon）

## 本项目是否调用 LLM

**不调用。** RxSign 是确定性规则引擎：识别结果由本地 mock 词典（`repo/src/phrases.js`）或 Sign-Speak API 转录结果提供，对话流转由状态机（`repo/src/dialogue.js`）路由，交代卡由装配函数（`repo/src/counseling-card.js`）生成。仓库中**没有**任何调用大模型推理的提示词串，也未接入 LLM 服务。

## 本目录内容

| 文件 | 对应代码 / 用途 | 状态 |
|---|---|---|
| `integration.md` | 后端集成提示词、真实 API 联调清单、视频旁白提纲、提交描述提纲、无障碍评审提纲；与 `repo/prompts/integration.md` 同一份（源文件） | 已用于材料准备 |
| `optional-llm.md` | 可选的 LLM 增强提示词（药房话术生成、识别结果复核），**仅为赛后设想，未接入代码**；不得在提交材料中声称已使用 | 未接入 |

## 与代码模板的对应关系

- 词条模板：`repo/src/phrases.js`（`text / intent / tag / confidence / segments`，结构化字段 `drug / dose / frequency`）；
- 状态机意图：`repo/src/dialogue.js`（greeting / drug / dose / dose-question / frequency / frequency-question / food / side-effect / repeat / confirm / thanks / status-question）；
- 交代卡字段：`repo/src/counseling-card.js`（drug、dose、frequency、foodRelation、sideEffects、warnings、confirmation、sourceNote）；
- 旁白与字幕文案：`演示视频脚本.md` 逐镜头表。

## 纪律

- 任何 `s8k_sk_` 密钥、账号信息不得粘贴进提示词或提交文案；
- 可选 LLM 提示词产出的话术，上线前需经药师/聋人共设计评审；
- 提交材料口径：本地离线 mock 演示，未实测真实 API。
