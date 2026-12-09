# dsh-english-coach — Host 实现契约（v1）

本文件是 Host 半的**实现契约**。所有模块位于包根 `lib/` 下，纯 ESM、**零外部依赖**（只用 node: 内建）。
`index.js` 由 Lead 编写并装配；本契约规定它如何调用你们实现的模块，以及模块必须导出什么。

包根：仓库根目录 `dsh-english-coach/`
数据目录：`${DSH_HOME:-$HOME/.dsh}/english-coach/`（`state.json` + `logs/`，可配置）

---

## 生成内容已移除（2026-11）

练习题目只保留历年真题：`data/listening*.json`、`reading-*.json`、`writing.json`、`translation.json`、`speaking.json`、`exam.json` 均为空集合（接口继续返回空数组以保持兼容）；真题数据由 `scripts/build-real-reading.mjs` 生成并内联进 client bundle。`DEFAULT_TABS` 与客户端 tab 均为 6 个：dashboard/stats/vocabulary/listening/reading/settings；`contentSummary` 各计数为 0 属预期。

## 0. 模块与分工

| 文件 | 负责人 | 职责 |
| --- | --- | --- |
| `lib/words.js` | Lead | ECDICT 词库加载（**已实现，勿改**） |
| `lib/store.js` | host-api | 状态持久化、日统计、打卡、活动流 |
| `lib/srs.js` | host-api | FSRS-lite 复习调度、队列、统计 |
| `lib/content.js` | host-api | `data/*.json` 练习内容加载、索引、校验 |
| `lib/ai.js` | host-api | `ctx.llm` 封装：作文批改 / 翻译点评 / 句子精讲 / 单词详解 |
| `lib/routes.js` | host-api | 全部 HTTP API（前缀 `/english-coach/api`） |
| `lib/tools.js` | host-api | Agent 工具注册（5 个 tool） |
| `index.js` | Lead | 装配、Config、生命周期 |

约定：每个模块导出工厂函数（`createXxx(...)`），由 `index.js` 调用；无顶层副作用。
模块内部辅助函数按需导出，但**契约列出的导出必须存在且签名一致**。

---

## 1. `lib/words.js`（Lead 已实现）

```js
export function loadWords(wordsJsonPath) // path: <pkg>/data/words.json
// 返回 { size, counts: {cet4, cet6}, has(word): boolean,
//        get(word): entry | null,          // 大小写不敏感
//        search(query, limit=20): entry[] } // 前缀优先，其次子串；大小写不敏感
//        nearby(word, limit=6): entry[] }   // 同首字母/近词频，用于"相关词"
```

`entry` 结构：`{ word, phonetic, translation, definition, pos, collins:0-5, oxford:0|1, tags:string[], bnc:number, frq:number, exchange?: { p?, d?, i?, 3?, s?, ... } }`
`translation` 是中文释义（`\n` 分隔多义项，形如 `v. 放弃；抛弃\nn. 放任`），`definition` 是英文释义。词库共约 14942 条（cet4 3849 / cet6 5407），文件 5,405,856 B，`loadWords` 同步读入并建 Map（一次即可）。

---

## 2. `lib/store.js`

```js
export function createStore(dataDir) // dataDir 已确保存在（index.js 会 mkdir）
// 返回：
store.state          // 可变对象，见下方 STATE 结构
store.load()         // 同步读 state.json；损坏/缺失时用默认值并备份坏文件为 state.corrupt-<ts>.json
store.save()         // 立即原子写（tmp + rename）；返回 Promise
store.scheduleSave() // 防抖 400ms 的 save()，高频写用
store.today()        // 'YYYY-MM-DD'（本地时区）
store.bump(kind, count=1, minutes=0) // 更新 state.days[today] 对应计数 + 活动流 + streak + updatedAt，然后 scheduleSave()
store.pushActivity({ kind, label, detail, score }) // 只在内存/落盘保留最近 200 条，at=ISO
store.exportJson()   // 返回序列化对象（用于 /data/export）
store.importJson(obj) // 校验 version 后整体替换 state（用于 /data/import），返回 void
store.reset()        // 恢复默认状态（保留 profile.examDate/settings 可选）
```

### STATE 结构（必须是这个形状，UI 与 routes 都依赖）

```jsonc
{
  "version": 1,
  "createdAt": "ISO",
  "updatedAt": "ISO",
  "profile": {
    "examDate": "2026-12-19",     // 默认：如果今天 > 当年 12-19，则顺延到明年 12-19
    "targetScore": 500,
    "dailyNewWords": 20,
    "dailyReviewLimit": 200,
    "dailyMinutes": 45
  },
  "words": {
    "<lowercase>": {
      "word": "abandon",
      "addedAt": "ISO",
      "source": "lookup|practice|tool",
      "context": "",                 // 遇见时的原句，可为空
      "contextTranslation": "",
      "collins": 4, "frq": 1234,    // 从词库带过来，便于排序
      "srs": {
        "state": "new|learning|review",
        "due": "ISO",
        "interval": 0,               // 天（learning 态可为 0）
        "ease": 2.5,
        "reps": 0,
        "lapses": 0,
        "lastGrade": "again|hard|good|easy|null",
        "lastReviewedAt": "ISO|null",
        "introducedAt": "ISO|null"  // 第一次进入复习的日期
      }
    }
  },
  "days": {
    "2026-11-16": { "reviews": 0, "newWords": 0, "listening": 0, "reading": 0,
                    "writing": 0, "translation": 0, "speaking": 0, "minutes": 0 }
  },
  "streak": { "current": 0, "best": 0, "lastActiveDate": "" },
  "activity": [ { "at": "ISO", "kind": "word|review|reading|listening|writing|translation|speaking|exam",
                  "label": "背了 12 个单词", "detail": "abandon, abstract…", "score": null } ],
  "practice": {
    "reading":     { "<passageId>": { "attempts": 1, "bestCorrect": 8, "total": 10, "lastAt": "ISO", "lastSeconds": 600 } },
    "listening":   { "<setId>":     { "attempts": 1, "bestCorrect": 6, "total": 7, "lastAt": "ISO" } },
    "writing":     { "<promptId>":  { "attempts": 1, "lastAt": "ISO", "lastScore": 9.5, "band": "B", "lastText": "...", "lastFeedback": {} } },
    "translation": { "<itemId>":    { "attempts": 1, "lastAt": "ISO", "lastScore": 8.5, "band": "B", "lastText": "...", "lastFeedback": {} } },
    "speaking":    { "<topicId>":   { "attempts": 1, "lastAt": "ISO", "lastNotes": "...", "lastTranscript": "..." } }
  },
  "exam": {
    "history": [ { "id": "exam-...", "at": "ISO", "title": "CET-6 全真模考", "total": 512,
                   "sections": { "writing": 9.5, "listening": 180, "reading": 190, "translation": 9.5 },
                   "scaled": { "writing": 67.5, "listening": 180, "reading": 190, "translation": 67.5 },
                   "durationSec": 7800 } ]
  },
  "settings": { "ttsRate": 0.95, "ttsVoice": "", "autoPlay": false,
                "showTranslation": true, "soundEffects": true }
}
```

`store.bump` 规则：`kind ∈ {review, newWords, listening, reading, writing, translation, speaking}`；
当日 `days[today][kind] += count`、`days[today].minutes += minutes`；`reviews` 额外累加；
若 `days[today]` 首次出现且有任一计数 > 0 → 更新 streak：`lastActiveDate === 昨天 ? current+1 : 1`，`best = max`，
且 `lastActiveDate = today`；同时 `pushActivity`。`bump('exam', ...)` 不计入 days。

---

## 3. `lib/srs.js`

```js
export function createSrs()
// 返回：
srs.newCard(now = new Date())                  // 新卡 SRS 字段
srs.grade(card, grade, now = new Date())       // 纯函数：返回更新后的新对象（不改入参）
                                               // grade: 'again'|'hard'|'good'|'easy'
srs.buildQueue(state, now = new Date())        // 返回 { reviews: Card[], news: Card[] }
srs.stats(state, now = new Date())             // 见下
srs.isMastered(card)                           // boolean
```

### 评分算法（FSRS-lite，确定性、可测试）

- `again`：`lapses += 1`，`state='learning'`，`interval=0`，`due = now + 10 分钟`，`ease = max(1.3, ease - 0.2)`，`reps+=1`
- `hard`：`interval = max(1, round(interval * 1.2))`，`state='review'`，`ease = max(1.3, ease - 0.05)`，`due = now + interval 天`
- `good`：`interval = interval === 0 ? 1 : max(1, round(interval * ease))`，`state='review'`，`due = now + interval 天`，`ease = min(2.8, ease + 0.02)`
- `easy`：`interval = interval === 0 ? 3 : max(2, round(interval * ease * 1.35))`，`state='review'`，`due = now + interval 天`，`ease = min(3.0, ease + 0.08)`
- 所有情况：`reps += 1`、`lastGrade = grade`、`lastReviewedAt = now`、`introducedAt ??= now`；`interval` 封顶 365 天。
- `isMastered(card)`：`card.reps >= 5 && card.interval >= 21`。

### 队列

`buildQueue(state, now)`：
- `reviews` = 词库中 `srs.state !== 'new'` 且 `due <= now` 的卡，按 `due` 升序，最多 `profile.dailyReviewLimit` 条；
- `news` = `srs.state === 'new'` 的卡，按 `addedAt` 升序，最多 `profile.dailyNewWords` 条；
- 每项返回 `{ word, entry?, card, srs, due, isNew }`，其中 `entry` 可留空（routes 用 words.get 补）。

### 统计

`srs.stats(state, now)` 返回：

```js
{
  totalWords, newCount, learningCount, reviewingCount, releasedCount, masteredCount,
  dueNow, dueToday,                  // due <= now / due <= 今日 24:00
  today: { reviews, newWords, minutes },   // 从 state.days 取
  streak: { current, best },
  exam: { date, daysLeft, targetScore },
  accuracy7d: 0.0,                   // 近 7 天每张卡最后一次评分中非 again 的比例（近似值，无数据 0）
  heatmap: [{ date, count }]         // 最近 14 天 reviews+newWords
}
```

---

## 4. `lib/content.js`

读取包内 `data/` 下 JSON（**Lead/内容团队生成，schema 见 `docs/CONTENT-SCHEMA.md`**）：

`data/reading-careful.json`、`data/reading-cloze.json`、`data/reading-matching.json`、
`data/listening.json`、`data/writing.json`、`data/translation.json`、`data/speaking.json`。

```js
export function createContent(dataDir) // dataDir = <pkg>/data
// 返回：
content.summary()                 // { reading: n, listening: n, writing: n, translation: n, speaking: n, exam: n }
content.reading.list()            // [{ id, title, kind:'careful'|'cloze'|'matching', difficulty, wordCount, minutes, questionCount }]
content.reading.get(id)           // 完整题目对象 | null
content.listening.list() / .get(id)
content.writing.list() / .get(id)
content.translation.list() / .get(id)
content.speaking.list() / .get(id)
content.exam.list() / .get(id)    // 见 CONTENT-SCHEMA 的 exam 定义；get 返回可直接作答的卷面
content.random(kind, n)           // kind ∈ reading/listening/writing/translation/speaking；确定性随机（不用 Math.random 之外的状态）
content.validate()                // 返回 { ok, errors: string[], counts }（不必抛出）
```

加载策略：首次访问时懒加载并缓存；文件缺失/JSON 坏时记录 warning 并当作空集合，**不得让整个插件激活失败**。`get` 时把题目答案字段保留（交给 routes 决定是否下发）。

---

## 5. `lib/ai.js`

```js
export function createAi({ llm, agentDefaultModel, logger }) // 任一服务缺失时 ai.available() === false
// 返回：
ai.available()                                  // boolean（有默认模型且 llm 可用）
ai.modelLabel()                                 // 'deepseek/deepseek-chat' 之类；不可用返回 ''
ai.gradeWriting(input)    // Promise<WritingFeedback>
ai.gradeTranslation(input)// Promise<TranslationFeedback>
ai.gradeSpeaking(input)   // Promise<SpeakingFeedback>
ai.explainSentences(input)// Promise<{ translation, points:[{sentence, analysis, grammar[]}], keyWords:[{word, note}] }>
ai.wordDetail(input)      // Promise<{ meaning, usage, examples:[{en, cn}], collocations:[], mnemonic }>
```

输入结构：

```ts
WritingFeedback = { score: number(0-15 半分档), band: 'A'|'B'|'C'|'D',   // 六级写作档
  dimensions: { content: 0-15, organization: 0-15, language: 0-15 },     // 各维度原始分（客户端换算百分比）
  errors: [{ original, corrected, reason }],        // 语法/搭配/拼写错误
  upgrades: [{ before, after, why }],               // 升格表达
  highlights: string[],                             // 写得好的地方
  summary: string,                                  // 中文总评
  nextSteps: string[] }                             // 2-3 条改进建议
gradeWriting({ prompt, promptCn, essay, minWords, targetBand })
TranslationFeedback = { score: 0-15, band, errors:[{original, suggested, reason}],
  betterPhrases: [{ cn, en }], summary, nextSteps: string[], referenceCompare: string } // 中文说明与参考译文差异
gradeTranslation({ sourceCn, referenceEn, candidateEn, minutes })
SpeakingFeedback = { score: 0-15, band, fluency: number(0-15), pronunciation: number(0-15),
  vocabulary: number(0-15), grammar: number(0-15), transcript: string,
  errors: [{original, corrected, reason}], summary, nextSteps: string[] }
```

实现要求（重要）：

1. 用 `agentDefaultModel.currentSelection()` 取 `{ provider, model, reasoningEffort? }`；再用 `llm.stream(...)` 流式取文本。
2. 消息对象自行构造即可：`{ role:'user', id: <randomUUID()>, content: [{ type:'text', text }], source: { kind:'user' } }`，system 走 `system` 字段；**不要 import 任何 @deepseek-ai/* 包**（插件零依赖）。
3. 温度 0.3、`maxTokens` 按任务给（批改 ≥ 2048），`signal: AbortSignal.timeout(90_000)`；累计 `{type:'text-delta'}` 的 text，遇 `{type:'finish'}` 结束。
4. 提示词要求模型**只输出 JSON**（给出严格字段示例），返回后用稳健解析：去掉 ```json 围栏、取第一个 `{` 到最后一个 `}`、`JSON.parse`；解析失败时再让模型"只输出 JSON"重试一次（总预算 90s），仍失败则抛 `AiError('AI_BAD_RESPONSE', ...)`。
5. 输出必须 clamp/补齐默认值，确保 routes 下发的字段齐全（阈值/档位见上）。`band` 由 `score` 推导：≥13→A，≥10→B，≥7→C，否则 D。
6. 任何失败抛 `AiError`（`error.code` 为 `AI_UNAVAILABLE` / `AI_TIMEOUT` / `AI_BAD_RESPONSE` / `AI_FAILED`），由 routes 转成 503/504/502。
7. 中文提示词 + 允许英文术语；批改要引用原文片段。单次批改文本截断：作文 ≤4000 字符，翻译 ≤2500。

---

## 6. `lib/routes.js`

```js
export function registerRoutes({ webServer, store, words, content, srs, ai, dataDir, logger })
// dataDir = 运行时数据目录（state.json 所在），ai 是 getter 函数 () => aiModule|null
// 返回 () => void 清理函数
```

只注册**一条**前缀路由：`{ kind:'prefix', path:'/english-coach/api' }`。
handler 用 `new URL(req.url, 'http://local')` 解析 pathname，去掉前缀后按 `method + 子路径` 分发；
统一 JSON 信封与错误：

```json
{ "ok": true, "data": ... }
{ "ok": false, "error": { "code": "BAD_REQUEST", "message": "..." } }
```

- 未知子路径 → 404 `NOT_FOUND`；方法不符 → 405 `METHOD_NOT_ALLOWED`（字面量路由优先于 `:param` 路由，故 `GET /reading/submit` 返回 405 而不是被当作 id="submit"）；
- 请求体 JSON 解析失败 → 400 `BAD_JSON`；体积上限 2 MB，超限 → 413 `PAYLOAD_TOO_LARGE`；
- 所有写接口（POST/PUT/PATCH/DELETE）做同源/CSRF 防护：有 Origin/Referer 时必须与 Host 同源，`Sec-Fetch-Site` 必须为 `same-origin`/`none`，且 `Content-Type` 必须为 `application/json`；否则 403/415（宿主 webserver 不做全局鉴权）；
- 内部异常 → 500 `INTERNAL`，并 `console.error('[dsh-english-coach]', err)`（勿泄露堆栈给前端）；
- AI 错误按 `error.code`：`AI_UNAVAILABLE`→503，`AI_TIMEOUT`→504，`AI_BAD_RESPONSE`→502，其他→502；
- 响应头：`content-type: application/json; charset=utf-8`、`cache-control: no-store`、`content-length`；
- 所有写操作后调用 `store.save()`（或 `scheduleSave`）。

### 端点清单（全部 JSON；除 GET 外均 `POST`）

| 方法/路径 | 请求 | 成功 data |
| --- | --- | --- |
| GET `/bootstrap` | – | `{ profile, stats, settings, contentSummary, words: {total, counts}, ai: {available, model}, today, tabs, exam: {date, daysLeft} }`（`tabs` 可省略时前端自带） |
| GET `/health` | – | `{ ok: true, version, uptimeSec, wordsLoaded, aiAvailable }` |
| GET `/word-audio/:word` | – | 本地词音 mp3（GET/HEAD；200 `audio/mpeg` + `cache-control: public, max-age=604800`；单词非法 400 `BAD_REQUEST`；抓取失败/缺失 404 `WORD_AUDIO_UNAVAILABLE`，客户端回退 TTS） |
| POST `/words/audio-prefetch` | `{ words: string[], limit? }` | `{ requested, cached, failed, available }`（批量预热词音缓存；非关键路径，失败可忽略） |
| GET `/words/search?q=&limit=` | – | `{ query, results: entry[] }`（附 `inBook: boolean`） |
| GET `/words/list?query=&limit=&offset=&tag=` | – | `{ total, items: [card with word/entry/srs...] }` |
| POST `/words/add` | `{ word, context?, contextTranslation?, source? }` | `{ word, entry, created: boolean }`（已有则 created=false） |
| POST `/words/remove` | `{ word }` | `{ removed: boolean }` |
| POST `/words/reset-srs` | `{ word }` | `{ word, srs }` |
| GET `/review/queue` | – | `{ reviews: Card[], news: Card[], stats }`，Card=`{ word, entry, srs, context?, contextTranslation?, source?, addedAt?, isNew, suggested }`；`news` 由「生词本 new 卡」+「CET-6 词库推荐（suggested:true）」补满 `dailyNewWords`，`stats.availableNew` 为剩余可推荐数 |
| POST `/review/grade` | `{ word, grade }` | `{ word, srs, due }`（并 `store.bump('review', 1)`，若首次学习再 `newWords`；推荐词首次评分会自动加入生词本） |
| GET `/stats` | – | `srs.stats(...)` 结果（含 `availableNew`） |
| GET `/activity?limit=` | – | `{ items: activity[] }` |
| GET `/reading/list` | – | `{ items: content.reading.list(), history: practice.reading }` |
| GET `/reading/:id` | – | 完整题目（**含 answer/explanation**，前端本地判分） |
| POST `/reading/submit` | `{ id, answers: {qid: 'A'}, seconds }` | `{ correct, total, score, details: [{ qid, correct, your, answer, explanation }], record }` |
| GET `/listening/list` + `/listening/:id` | 同上 | 同 reading（含 script 与题目） |
| POST `/listening/submit` | `{ id, answers, seconds }` | 同上 |
| GET `/writing/list` + `/writing/:id` | – | 题目（含 outline/chunks/sampleEssay） |
| POST `/writing/submit` | `{ id, text, seconds }` | `{ record, feedback, ai, local?, aiError? }`（无 AI 时 feedback=null 且 `ai:false`；`local` 含 words/chars/sentences/paragraphs/avgSentenceLength/longWordRatio；AI 失败时 200 + feedback=null + aiError{code,message}，记录保留） |
| GET `/translation/list` + `/translation/:id` | – | 题目（含 referenceEn/segments） |
| POST `/translation/submit` | `{ id, text, seconds }` | `{ record, feedback, ai, local?, aiError? }`（同上） |
| GET `/speaking/list` + `/speaking/:id` | – | 题目 |
| POST `/speaking/submit` | `{ id, transcript?, notes?, seconds }` | `{ record, feedback, ai, aiError? }`（record 含 lastTranscript/lastNotes） |
| POST `/ai/explain` | `{ text, context?, question? }` | `ai.explainSentences` 结果 |
| POST `/ai/word` | `{ word, context? }` | `ai.wordDetail` 结果（无 AI 时 503） |
| POST `/ai/grade` | `{ kind:'writing'|'translation'|'speaking', id?, text? }` | 对应 feedback（重新批改）；speaking 无 text 时只用已保存的 `lastTranscript`，不回退 notes |
| GET `/exam/list` | – | `{ items: content.exam.list(), history }` |
| POST `/exam/start` | `{ paperId? }` | 卷面（**已剥离 answers/explanation/sampleEssay/referenceEn，保留 listening translation 与 careful sampleTranslation**）：`{ id, title, minutes, sections: { writing:{...}, listening:{sets:[...]}, reading:{careful,cloze,matching}, translation:{...} } }` |
| POST `/exam/submit` | `{ paperId, answers: { writingText?, translationText?, listening:{qid:opt}, reading:{qid:opt} }, seconds }` | 出分：`{ total, sections:{...}, scaled:{...}, details:{listening:[...], reading:[...]}, historyItem }`；`answers.reading` 的 key：careful=题目 id，cloze/matching=`${passageId}:${n}`（值分别为词库 A-O / 段落 A-J）；写作/翻译文本上限 20000 字符 |
| GET `/exam/history` | – | `{ items: exam.history }` |
| GET `/settings` | – | `{ settings, profile }` |
| POST `/settings` | 部分字段 `{ settings?, profile? }` | `{ settings, profile }` |
| GET `/data/export` | – | 完整 state（`content-disposition` 可省略，前端自己下载） |
| POST `/data/import` | `{ state }` | `{ imported: true, words: n }` |
| POST `/data/reset` | `{ keepProfile?: true }` | `{ reset: true }` |

出分规则（必须严格按六级）：写作 `score(0-15) × 7.1`、翻译 `score(0-15) × 7.1`、听力 `正确数/总题数 × 248.5`、阅读 `正确数/总题数 × 248.5`，四舍五入到 0.5 或整数（总分整数）。总分为四项之和。模考历史里 `sections` 存原始分（写作/翻译 0-15，听力/阅读正确数），`scaled` 存折算分。

`/review/queue` 的 `Card.entry` 必须来自 `words.get(word)`（词库没有的生词则 `entry: null`；推荐卡用词库 entry）。
`/words/search?q=` 的 q 上限 64 字符；`/exam/start` 的 `paperId` 若提供必须是字符串，否则 400。
`/words/list` 排序：due 升序 → 新词 addedAt 升序 → 字母序。

---

## 7. `lib/tools.js`

```js
export function registerTools({ tools, store, words, content, srs, ai })
// 返回 () => void 清理（内部用 tools.register 返回的 disposer 汇总）
```

注册 5 个工具（`name` 全局唯一，前缀 `english_`；description 中文、写清何时用）：

1. `english_lookup` — `{ word: string, context?: string }`：返回词条 + 是否在生词本 + 例句建议（AI 可用时附 `ai.wordDetail`，失败降级为本地数据）。`output.render` 用文本块拼 Markdown 风格。
2. `english_vocab_add` — `{ word, context?, translation? }`：加入生词本（幂等），返回 `{ word, created, due, totalWords }`。
3. `english_review_due` — `{ limit?: number }`：返回今日待复习队列（单词 + 释义 + 到期天数），文本渲染。
4. `english_progress` — `{}`：连续打卡、今日完成、生词总数、待复习数、考试倒计时、最近 5 条活动。
5. `english_practice` — `{ kind: 'reading'|'listening'|'writing'|'translation'|'speaking', id?: string }`：返回一道练习（不返回答案），用于"陪练"；`output.schema` 描述返回结构。

工具 `parameters` 是 JSON Schema（`type:'object', properties, required`）；`output.schema` 是 JSON Schema 描述返回值；`output.render(args, value)` 返回 `ContentBlock[]`，即 `[{ type:'text', text:'...' }]`（可多块）。
`execute(args, exec)` 必须对未知参数宽容（缺失用默认值），错误抛 `new Error('...')`（框架会转成工具错误）。
**不要**在工具里直接改 React/UI；工具只操作同一份 store（与 routes 共享，注意 store.save）。

---

## 8. 测试要求

在包根写 `scripts/test-host.mjs`（node 直接跑，零依赖），至少覆盖：

1. `createStore` 于临时目录：默认状态、bump 日统计/streak、save/load 往返、import/export、损坏文件恢复；
2. `srs`：newCard → grade 四档的 interval/ease/due 变化、buildQueue 的 dailyNewWords/dailyReviewLimit 截断、stats 字段齐全；
3. `content.validate()` 对真实 `data/*.json` 返回 `ok:true`（如内容尚未齐备，跳过缺失文件的 warning 并打印）；
4. `routes`：用假 `webServer.register` 捕获 handler，构造 mock `req/res` 跑 `/bootstrap`、`/words/search`、`/words/add`、`/review/queue`、`/review/grade`、`/reading/:id`、`/data/export`、404/405/BAD_JSON，断言状态码与信封；
5. `tools`：假 `tools.register` 捕获定义，校验 5 个 tool 的 schema 可被 `JSON.stringify`、`render` 返回非空文本、`execute` 在最小 fixture 下可跑。

`node scripts/test-host.mjs` 必须全绿后再汇报。**不要**在包根运行 `pnpm`/`npm install`，不要改 `package.json`，不要碰 `data/*.json`（由内容团队写）、`src/client/**`（由前端队友写）、`index.js`（Lead 写）。

---

## 9. 风格

- 全部 ESM，`node:` 前缀只用内建；Node ≥ 22.12（本机 v26）。
- 注释用中文或英文均可，但公共函数要有 JSDoc 简述。
- 不要 `console.log` 刷屏；错误用 `console.error('[dsh-english-coach]', ...)`。
- 时间统一本地时区（`new Date()`，用 `toLocaleDateString`/自定义 `ymd()` 生成 `YYYY-MM-DD`；不要引第三方日期库）。
- 数字/评分四舍五入到 0.5：`Math.round(x * 2) / 2`。
- 所有对外 JSON 字段名用 camelCase，与本文档一致。
