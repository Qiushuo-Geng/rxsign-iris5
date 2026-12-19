# Optional LLM Enhancement Prompts（未接入代码 · 赛后设想）

> 状态：以下提示词**尚未接入 RxSign 代码**，仅为赛后增强方向；提交时不得声称已使用。
> 用途：若未来引入 LLM，可用于药房话术生成或识别结果复核；输出须经药师与聋人共设计评审。

## 1. 药房高频问题话术生成（可选）

```
You are writing plain-language pharmacy counseling phrases for an
English-speaking ASL Deaf patient at a pickup counter.

Input: medication name, dose, frequency, food relation, common side effects.
Rules:
- One short sentence per item; plain vocabulary, no jargon.
- Keep warnings explicit: finish the full course; seek care for rash,
  swelling, or severe diarrhea; keep out of reach of children.
- Do not diagnose, do not adjust dose, do not promise outcomes.
- Mark anything that must be confirmed by the pharmacist in person.
Return a structured card: drug, dose, frequency, foodRelation,
sideEffects[], warnings[], confirmationPending.
```

## 2. 识别结果复核（可选，替代人工抽检）

```
Given one Sign-Speak transcript utterance and the current pharmacy dialogue
state, check:
- Is the transcript clinically coherent for this medication/dose/frequency?
- Is any requested clarification already recorded in the card?
- Should the patient be routed to the pharmacist in person?
Output: { coherent: bool, missing: string[], routeToPharmacist: bool, note }.
Do not invent symptoms the patient did not sign.
```

## 3. 提交描述润色（可选，已由人工完成）

```
Polish this hackathon submission description: factual, first-person,
under 1000 characters, covering what was built, the problem, the target
users, how the Sign-Speak API is used, which parts are new, and honest
limitations. Do not claim unmeasured accuracy or a live API integration.
```
