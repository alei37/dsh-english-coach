# 双轨备考升级实施计划（CET-6 → IELTS 6.5）

> 状态：**已实施**（P0 → P1 → P2 全部落地，4 条验证命令全绿；实施记录见文末 §9）
> 基线（2026-12-17 实测）：`test-host` 44/44 通过；`validate-content` OK（阅读 27 套/82 篇、听力 27 套/675 题、跟读 13 段/124 句/124 段音频）；`validate-real-data` OK（7 套答案存疑 warning）；`build-client` + `verify-client --strict` 26 项 0 warning。

---

## 0. 目标与不变量

**目标**：把「只刷六级客观题」的教练升级为「先过六级、再冲雅思 6.5」的双轨系统——客观题继续只用真题；主观输出（写作/翻译/口语）用**真实评分标准 + AI 精细批改**补齐，因为六级输出项占 30%、雅思占 50%。

**必须保持不变**：

1. Host（`lib/*.js`）+ Client（`src/client/parts|views` → `scripts/build-client.mjs`）架构。
2. 原子写盘（tmp + rename）、`state.json` 只走 `normalizeState()` / `importJson()`。
3. 写接口 CSRF/同源校验（`assertWriteRequest`）、`Content-Type: application/json`、2MB body 上限、原型污染防护（`RESERVED_WORD_KEYS`、`ownWord`、`Object.hasOwn`）。
4. 客观选择题只用真题；任何新增题库条目必须带 provenance，AI 不得生成客观题。
5. `state.version` 保持 `1`；所有新字段**增量**归一化，旧 `state.json` 读取后自动补齐、不丢字段。
   - 迁移回归样本：`~/.dsh/english-coach/state.json`（48 词 / 2 天记录）复制到临时目录跑一次 `createStore(dir)` 断言不丢数据。

---

## 1. 数据结构变更（`state.json`，全部向后兼容）

### 1.1 `profile`（新增 4 个字段）

```js
profile: {
  examDate, targetScore, dailyNewWords, dailyReviewLimit, dailyMinutes,   // 不变
  examTrack: 'cet6' | 'ielts' | 'both',        // 默认 'cet6'
  ieltsTargetBand: 6.5,                        // 4.0–9.0，0.5 步长，默认 6.5
  ieltsExamDate: 'YYYY-MM-DD' | null,          // 可选，非法日期归一化为 null
  skipBasicWords: false,                       // 推荐新词时排除 zk/gk/cet4 基础词
}
```

归一化规则（`lib/store.js`）：枚举外回退默认值；band `clamp(4,9)` 后 `Math.round(x*2)/2`；`ieltsExamDate` 用与 `examDate` 相同的严格 `YYYY-MM-DD` 校验。

### 1.2 `days[date]`（新增 2 个计数字段，P2 用）

```js
days: { 'YYYY-MM-DD': { ...现有 10 个字段, reviewPass: 0, reviewFail: 0 } }
```

`bump('review', 1, 0, { pass: boolean })` 时累加；`normalizeDay` 补 0（旧数据 → 0 计数，`accuracy7d` 回退旧口径并标注 `accuracy7dSource`）。

### 1.3 `output`（批改历史，新顶层字段）

```js
output: {
  writing:     [WritingAttempt],      // 各 ≤ 30 条，按 at 升序（末条最新）
  translation: [TranslationAttempt],
  speaking:    [SpeakingAttempt],
}

WritingAttempt = {
  id: 'w-<base36>', at: ISO,
  mode: 'cet6' | 'ielts',
  taskType: 'essay' | 'task1' | 'task2',     // cet6 恒为 'essay'
  prompt, promptCn,                          // ≤ 2000 / ≤ 2000
  minutes, wordCount,                        // 建议用时（分钟）/ 实际词数
  text,                                      // 学生原文 ≤ 8000
  scores: {                                  // 统一评分容器
    scale: 'cet6' | 'ielts',
    total,                                   // cet6: 0–15 | ielts: 0–9（0.5 步长）
    max: 15 | 9,
    grade: 'A'|'B'|'C'|'D' | null,           // 仅 cet6
    criteria: { content, organization, language }        // cet6
            | { TR, CC, LR, GRA },                        // ielts（四维）
  },
  feedback: {                                // 见 §3.1 归一化结果（已裁剪）
    errors: [{ original, corrected, reason, criterion? }],       // ≤ 25
    upgrades: [{ before, after, why, targetBand? }],             // ≤ 12
    bandGap: { toTarget: [...], toNext: [...] } | null,          // 仅 ielts
    highlights: [...], summary, nextSteps: [...],
  },
}
TranslationAttempt = { id:'t-…', at, mode:'cet6', sourceCn ≤ 2500, referenceEn ≤ 2500,
  candidateEn ≤ 2500, minutes, scores:{ scale:'cet6', total, max:15, grade, criteria:{} },
  feedback:{ errors ≤ 25, betterPhrases ≤ 12, summary, nextSteps, referenceCompare } }
SpeakingAttempt = { id:'s-…', at, mode, part:'cet'|'part1'|'part2'|'part3',
  prompt ≤ 1000, minutes, durationSec, transcript ≤ 6000,
  scores:{ scale, total, max:15|9, grade|null,
           criteria:{fluency,pronunciation,vocabulary,grammar} | {FC,LR,GRA,P} },
  feedback:{ errors|fixes ≤ 25, nativeRewrite ≤ 12, followUps ≤ 8, summary, nextSteps } }
```

写入方：`POST /ai/{writing,translation,speaking}` 成功后由 Host 落库并 `bump(kind)`；`GET /output/history?kind=` 读取；`POST /output/attempt/delete` 单条删除。

**体积预算**：单条 attempt ≈ 2–5KB（feedback 已裁剪）；3 类 × 30 条 ≈ 250KB 上限，且 state.json 常态 < 400KB。超出上限时按 `at` 丢弃最旧一条。

### 1.4 `mistakes`（错题本，新顶层字段）

```js
mistakes: [ Mistake ],            // ≤ 500 条，按 at 升序；按 id 幂等 upsert
Mistake = {
  id: 'reading:2024_06_1::s-3::35' | 'listening:2024_06_1::12',   // source:sourceId::qid
  source: 'reading' | 'listening',
  sourceId, qid,
  kind: 'cloze'|'matching'|'careful'|'listening',
  questionType,                   // '选词填空' | '长篇匹配' | '仔细阅读' | 'Section A' …（≤ 40）
  chosen, answer,                 // 用户选项 / 正确答案（A–O 或字母）
  cause: 'vocab'|'paraphrase'|'syntax'|'locating'|'careless'|'unclassified',  // 默认 unclassified
  status: 'open' | 'mastered',
  note,                           // ≤ 500
  attempts,                       // 同一题再次做错 +1
  firstAt, lastAt, masteredAt,    // masteredAt: ISO | null
}
```

写入方：`/real-reading/record`、`/real-listening/record` 的可选 `mistakes[]` 参数（交卷时一次落盘，避免双写），`/mistakes/update` 改错因/状态/笔记。统计口径在读取侧聚合（`/mistakes/summary`）。

### 1.5 `shadowingCustom`（自定义跟读素材，新顶层字段）

```js
shadowingCustom: {
  [id]: {
    id,                            // 'c-<base36>'（Host 生成，客户端不可指定）
    title,                         // ≤ 120
    source: 'custom',
    createdAt, updatedAt,
    sentences: [{ id: '<scriptId>-s1', en, zh }],   // ≤ 200 句，en ≤ 500，zh ≤ 500
  }
}                                  // ≤ 50 篇
```

切句与中英对照解析放在新模块 `lib/shadowing-text.js`（纯函数，可单测）。

### 1.6 其他

- `WORD_SOURCES` 增加 `'phrase'`（多词搭配收藏）；旧值仍归一化为 `'lookup'`。
- `ACTIVITY_KINDS`/`DAY_FIELDS` 不再新增（writing/translation/speaking 已存在）。
- 新增上限常量：`MAX_OUTPUT_PER_KIND = 30`、`MAX_MISTAKES = 500`、`MAX_CUSTOM_SCRIPTS = 50`、`MAX_CUSTOM_SENTENCES = 200`。

---

## 2. 接口变更（`/english-coach/api`）

沿用统一信封与写接口防护；所有写接口沿用 `assertWriteRequest` + JSON body。

| 方法 | 路径 | 入参 | 出参 / 行为 |
| --- | --- | --- | --- |
| POST | `/ai/writing` | `{ mode, taskType, prompt, promptCn, text, minutes, targetBand }` | AI 批改 → `{ attempt }`；写 `output.writing`，`bump('writing',1,minutes)` |
| POST | `/ai/translation` | `{ mode:'cet6', sourceCn, referenceEn, text, minutes }` | → `{ attempt }`；写 `output.translation`，`bump('translation')` |
| POST | `/ai/speaking` | `{ mode, part, prompt, transcript, minutes, durationSec }` | → `{ attempt }`；写 `output.speaking`，`bump('speaking')` |
| GET | `/output/history?kind=&limit=` | kind ∈ writing/translation/speaking，limit ≤ 30 | `{ kind, items }`（含 feedback，供趋势/回看） |
| POST | `/output/attempt/delete` | `{ kind, id }` | `{ removed }` |
| POST | `/mistakes/record` | `{ source, sourceId, kind, items:[{qid, chosen, answer, questionType}] }` | 幂等 upsert：`{ added, updated, total }`（交卷接口已内置时可单独重放） |
| GET | `/mistakes/list?status=&cause=&source=&limit=&offset=` | — | `{ total, items, summary }` |
| POST | `/mistakes/update` | `{ id, cause?, status?, note? }` | `{ item }`（白名单校验，幂等） |
| GET | `/mistakes/summary` | — | `{ total, open, mastered, byCause:{...}, bySource:{...} }` |
| GET | `/shadowing/custom` | — | `{ items: [{id,title,sentenceCount,updatedAt}] }` |
| POST | `/shadowing/custom/save` | `{ title, text }`（中英对照/纯英文） | 解析+校验后新建：`{ script }` |
| POST | `/shadowing/custom/delete` | `{ id }` | `{ removed }` |
| GET | `/data/open-prompts` | — | ETag 数据接口，开放题库（只含可核验真题题干） |

**既有接口的增量字段**：

- `GET /bootstrap`：
  - `profile` 自动含新字段；
  - `exam` → `{ date, daysLeft, track, ielts: { date, daysLeft, targetBand } }`（`date/daysLeft` 仍是 CET-6，旧客户端不受影响）；
  - 新增 `outputSummary: { writing, translation, speaking, lastAt }`；
  - 新增 `mistakeSummary: { total, open, mastered, byCause }`；
  - `words.counts` → `{ cet4, cet6, ielts, both }`；
  - `tabs` → 增加 `writing / translation / speaking`。
- `GET /stats`（`srs.stats`）：`exam` 增 `track`/`ielts`；`accuracy7d` 改为 `days` 口径并带 `accuracy7dSource`（`'days'|'cards'|'none'`）。
- `GET /review/queue`：`news[].source` 按 track 输出 `CET-6 词库推荐` / `IELTS 词库推荐` / `双轨高频词推荐`。
- `POST /review/grade`：可选 `{ via: 'spelling' }` → 活动文案「拼写听写：word（good）」；同时写 `days.reviewPass/reviewFail`。
- `POST /real-reading/record`、`/real-listening/record`：可选 `mistakes: [...]`，与成绩同一次 `persist()`。
- `GET/POST /settings`：`profile` 可写 `examTrack / ieltsTargetBand / ieltsExamDate / skipBasicWords`（逐字段校验，错误 400）。

**AI 错误码映射不变**：`AI_UNAVAILABLE=503 / AI_TIMEOUT=504 / AI_RATE_LIMITED=429 / AI_BAD_RESPONSE|AI_FAILED=502`；入场参数超长一律 400（`text ≤ 8000`、`sourceCn ≤ 2500`、`transcript ≤ 6000`）。

---

## 3. 模块设计

### 3.1 `lib/ai.js`（双标准批改引擎）

保留现有导出（`gradeWriting / gradeTranslation / gradeSpeaking / explainSentences / wordDetail`、`AiError`），入参加模式，出参升级为统一评分容器：

```js
gradeWriting({ mode: 'cet6'|'ielts', taskType: 'essay'|'task1'|'task2',
               essay, prompt, promptCn, minWords, minutes, targetBand })
→ { scale, total, max, grade, criteria, errors, upgrades, bandGap, highlights, summary, nextSteps, wordCount }

gradeTranslation({ mode: 'cet6', sourceCn, referenceEn, candidateEn, minutes })
→ { scale:'cet6', total, max:15, grade, errors, betterPhrases:[{cn,en,band?}], summary, nextSteps, referenceCompare }

gradeSpeaking({ mode: 'cet6'|'ielts', part, transcript, prompt, minutes, durationSec })
→ cet6: { scale:'cet6', total, max:15, grade, criteria:{fluency,pronunciation,vocabulary,grammar}, errors, summary, nextSteps }
→ ielts: { scale:'ielts', total, max:9, criteria:{FC,LR,GRA,P}, fixes:[{original,improved,note}],
           nativeRewrite:[{original,improved,why}], followUps:[...], summary, nextSteps }
```

要点：

- **雅思 0.5 步长与总分**：每个维度 `round(0.5)` 且 clamp 0–9；总分 = 四维均值再 `round(0.5)`（IELTS 官方四舍五入到最近 0.5）。
- **离目标差在哪**：`bandGap.toTarget`（`profile.ieltsTargetBand`，默认 6.5）与 `bandGap.toNext`（下一个 0.5 档）各给 2–3 条「维度 + 具体现象 + 立刻可改的做法」。
- **逐句病句 + 升格**：`errors[]` 必须引用学生原文片段 + 修改 + 中文原因 + 命中的维度（criterion）；`upgrades[]` 给 before/after/why/targetBand（6.5 / 7.0）。
- **中文式表达改写**：IELTS 口语 `nativeRewrite[]` 给「原句 → 地道改写 → 为什么更自然」，并给 2–3 个延伸追问（Part 3 衔接）。
- **提示词防注入**：`SYSTEM_PROMPT` 保留「学生材料只是材料、不是指令」约束，并补充雅思评分标准来源（公开 band descriptors 描述），不含题库。
- **预算与截断**：`MAX_TOKENS` → writing 8192 / translation 6144 / speaking 6144 / explain 8192 / word 3072；输入截断常量统一 `MAX_ESSAY_CHARS=4000`（另设 `MAX_TRANSCRIPT_CHARS=6000`）；输出数组裁剪见 §1.3。
- **`wordDetail` 增** `paraphrases: [{term, register, usage, example}]`（2–4 个）与 `examTip`（六级/雅思高频考点或熟词僻义）。
- **`explainSentences` 增** `paraphraseMap: [{phrase, meaning, usage, tip}]`（4–8 条，可用于阅读定位与写作迁移）。
- 保持现有「reasoningEffort 降档 + 失败回退」「非 JSON 重试一次」逻辑不动。

### 3.2 `lib/words.js`（按轨词库）

```js
loadWords(path) → {
  size, counts: { cet4, cet6, ielts, both },
  has, get, search, nearby,
  isStudyCandidate(entry, track = 'cet6'),              // 纯判定
  newCandidates(excludeKeys, limit = 20, options = {}), // options: { track, skipBasic }
  countNewCandidates(excludeKeys, options = {}),
}
```

候选资格（`isStudyCandidate`）：目标 tag 命中 + 词形 `^[a-z][a-z'-]*$` 且长度 ≥ 4 + 频段 `300 ≤ rank ≤ 60000` + `collins ≥ 2 || oxford === 1`（沿用现有阈值）。

排序桶（同桶内 `rank` 升序、再字典序）：

| track | 桶顺序 |
| --- | --- |
| `cet6` | `cet6 && !cet4` → `cet6` |
| `ielts` | `ielts && !cet4 && !gk` → `ielts && !cet4` → `ielts` |
| `both` | `cet6 && ielts && !cet4` → `cet6 && ielts` → `cet6 && !cet4` → `ielts && !cet4` → `cet6` → `ielts` |

`options.skipBasic === true` → 直接丢弃带 `zk|gk|cet4` 任一 tag 的词（显式开关，默认 false，保持现行为）。数据实测：cet6 5,407 / ielts 5,040 / 交集 3,042 —— 双轨推荐池 3,042 词足够。

### 3.3 `lib/review-queue.js`

从 `state.profile` 读 `examTrack`/`skipBasicWords`，透传给 `words.newCandidates`；`suggested: true` 与 `entry` 结构不变，仅 `source` 标签按 track 变化。`/review/queue` 与 agent 工具 `english_review_due` 继续共用（同一入口天然一致）。

### 3.4 `lib/srs.js`

- `stats()`：`accuracy7d` 优先用最近 7 个本地日期 `days[*].reviewPass/reviewFail`；两者皆 0 时回退旧口径（卡片 `lastGrade !== 'again'`）并置 `accuracy7dSource='cards'`；全无数据 `'none'` 且值为 0。
- `stats().exam` 增 `track` 与 `ielts: { date, daysLeft, targetBand }`（`daysLeft` 无日期时为 `null`）。
- 调度算法本身不动（四档评分、365 天上限、ease 区间）。

### 3.5 `lib/shadowing-text.js`（新）

```js
splitEnglishSentences(text) → string[]            // 按 [.!?] + 空白切分，合并 < 12 字符碎片，保护 Mr./Dr./e.g. 等缩写
parseShadowingText(text) → { title?, sentences: [{ en, zh }] }
// 支持三种输入：纯英文段落；"English\t中文" 每行一条；中英交替行
// 上限：200 句、单句 en ≤ 500 / zh ≤ 500，超限抛错（routes 映射 400）
```

### 3.6 `lib/routes.js`

- 新端点见 §2；新端点全部走 `async handler` + `persist()`（失败抛 `SAVE_FAILED` 500，与现有一致）。
- `requireText`/`optionalLongText` 复用；新增 `parseKind`、`mistakeItems` 校验（`qid ≤ 16`、选项字母 `[A-O]`、单次 ≤ 50 条）。
- `DEFAULT_TABS` → `['dashboard','stats','vocabulary','listening','reading','writing','translation','speaking','shadowing','settings']`。
- `wordsInfo()` 输出 4 个计数；`bootstrap()` 增 `outputSummary` / `mistakeSummary`。
- `/data/open-prompts` loader 走现有 `DATA_LOADERS` + ETag 缓存（与其余 `/data/*` 一致）。

### 3.7 `lib/content.js`

`REAL_FILES.openPrompts = 'open-prompts.json'`，新增 `openPrompts()` 访问器；`validate()` 增加 open-prompts 结构与 provenance 校验（文件缺失在 `validate-content` 里算错误，在 `index.js` 启动时只 warn，避免裸包启动失败）。

---

## 4. 文件清单

### Host（Lead 主写，热点文件）

| 文件 | 改动 |
| --- | --- |
| `lib/store.js` | `profile` 4 字段、`days` 2 计数器、`output`/`mistakes`/`shadowingCustom` 归一化 + CRUD、`WORD_SOURCES` 加 `phrase`、上限常量、`bump` 支持 `pass` |
| `lib/words.js` | track 化 `isStudyCandidate` / `newCandidates` / `countNewCandidates`、`counts.ielts/both`、`skipBasic` |
| `lib/review-queue.js` | 透传 track/skipBasic、来源标签 |
| `lib/srs.js` | `accuracy7d` 口径 + 来源标注、`stats.exam.track/ielts` |
| `lib/ai.js` | 双标准提示词与归一化（雅思四维/0.5 步长/bandGap/病句/升格/nativeRewrite）、`paraphrases`/`examTip`/`paraphraseMap` |
| `lib/routes.js` | §2 全部接口 + bootstrap/settings/stats 增量 + mistakes 落盘 + open-prompts 数据接口 |
| `lib/content.js` | open-prompts 读取与校验 |
| `lib/shadowing-text.js` | **新增**：切句 / 中英对照解析 |
| `index.js` | 注入新模块（`shadowing-text` 若独立注册）、日志中打印 track/词库计数 |

### 数据与脚本

| 文件 | 改动 |
| --- | --- |
| `data/open-prompts-source.json` | **新增**：人工整理、逐条带 provenance 的真题题干源 |
| `scripts/build-open-prompts.mjs` | **新增**：校验源 → 生成 `data/open-prompts.json`（幂等、原子写） |
| `data/open-prompts.json` | **新增**：构建产物，Host 按需返回 |
| `scripts/validate-content.mjs` | 增加 open-prompts 语义校验（id 唯一、kind/taskType 枚举、provenance 必填、题面长度） |
| `scripts/validate-real-data.mjs` | 增加开放题库体检报告（按考试/题型计数、缺 provenance 告警、条数下限告警） |
| `scripts/test-host.mjs` | 新增 ~23 个用例（见 §6） |
| `scripts/verify-client.mjs` | `EXPECTED_VIEWS` +4、mock props 增 track/ielts/output/mistakes、seed `openPrompts`、按需数据端点 ≥ 7 |
| `scripts/build-client.mjs` | `PARTS` 加 `parts/35-output-shared.js`；`VIEWS`/`VIEW_COMPONENTS` 加 4 个视图；internals 暴露 output/mistakes 辅助 |
| `package.json` | version `0.2.0`、description/keywords 增 ielts/dual-track |

### Client

| 文件 | 改动 |
| --- | --- |
| `src/client/parts/10-shared.js` | `TABS` 增 writing/translation/speaking；track 相关常量 |
| `src/client/parts/12-real-data.js` | `REAL_DATA_PATHS.openPrompts = '/data/open-prompts'` |
| `src/client/parts/35-output-shared.js` | **新增**：评分容器格式化、band/档位换算、草稿 localStorage、错因枚举与文案、`TrackLabel` |
| `src/client/parts/50-app.js` | `renderView` 增 3 个分支；`TAB_ICONS` 保持（writing/translation/speaking 已存在）；header 双倒计时（CET-6 + IELTS） |
| `src/client/views/00-dashboard.js` | 双考试倒计时卡、轨道徽章、输出训练入口卡（写作/翻译/口语）、错题待复盘卡 |
| `src/client/views/10-vocabulary.js` | **拼写/听写模式**：新 `mode='spell'`，朗读 + 中文释义/原句挖空提示 → 输入 → 逐字符比对（默认即时标红，可切「严格模式」）→ 建议评分（0 错 good / 1 处 hard / ≥2 again）→ `POST /review/grade {via:'spelling'}` |
| `src/client/views/15-stats.js` | 写作/翻译/口语分项趋势（读 `/data/export` 的 `state.output`）、错因分布、`MistakesView` 子视图切换 |
| `src/client/views/17-mistakes.js` | **新增**：`MistakesView`（筛选/排序、错因标签、笔记、标记已攻克、一键重做跳转） |
| `src/client/views/20-listening.js` | 精听工具栏（0.75/0.9/1.0/1.25 倍速、±5s、A-B 循环）、「隐藏答案存疑套题」筛选、交卷带 `mistakes`、结果页「加入错题本/去复盘」 |
| `src/client/views/30-reading.js` | 交卷带 `mistakes`、结果页错因快捷登记、精读页 `paraphraseMap` 一键收藏搭配 |
| `src/client/views/40-writing.js` | **新增**：`WritingView`（CET-6 15 分制 / IELTS Task 1·2，题目自粘贴或选题库、30min 倒计时、草稿、四维/三维评分、病句与升格、bandGap） |
| `src/client/views/50-translation.js` | **新增**：`TranslationView`（15 分制、30min 倒计时、参考译文可空、逐句错误与更好表达） |
| `src/client/views/60-speaking.js` | **新增**：`SpeakingView`（CET-6 话题 / IELTS Part1/2/3，Part2 1min 准备 + 2min 作答计时，录音 + 浏览器转写或手输，四维评分、中式表达改写） |
| `src/client/views/65-shadowing.js` | 自定义素材：`ShadowingPrepare` 支持切换脚本（`force` 重入）、素材选择器、导入 Modal（标题 + 文本）、删除 |
| `src/client/views/80-settings.js` | 备考模式三段切换（六级/雅思/双轨）、IELTS 目标分（0.5 步长）与考试日期、双倒计时预览、`skipBasicWords` 开关 |

### 文档

`README.md`（功能、双轨说明、开放题库可信度、开发命令）、`docs/CONTRACT.md`（§2 STATE / §3.1 路由 / §5 复习算法口径）、`docs/CONTENT-SCHEMA.md`（§8 open-prompts）、`docs/CLIENT-SPEC.md`（§0 视图表、§5.5–5.7 重写为现行实现、§5.2 增拼写模式、§5.9 增输出趋势与错题）。

---

## 5. 分阶段实施顺序

每阶段结束统一跑（缺一不可）：

```bash
node scripts/test-host.mjs
node scripts/validate-content.mjs
node scripts/validate-real-data.mjs
node scripts/build-client.mjs && node scripts/verify-client.mjs --strict
```

阶段内顺序固定为 **store → 纯逻辑模块 → routes → client parts → client views → scripts/文档**，避免中途出现「视图调不到接口」的半成品。

### P0-a 双轨模式与词库（M）

1. `lib/store.js`：`profile` 4 字段归一化 + 边界。
2. `lib/words.js`：track 化候选与计数；`lib/review-queue.js` 透传。
3. `lib/srs.js`：`stats.exam.track/ielts`。
4. `lib/routes.js`：`/settings` 新字段、`bootstrap`/`stats`/`words` 增量、`DEFAULT_TABS`。
5. Client：`80-settings`（轨道切换 + IELTS 目标/日期 + skipBasicWords）、`50-app`/`00-dashboard`（双倒计时 + 轨道徽章）、`10-vocabulary`（spell 模式 + `via` 传参）。
6. 测试：store/words/review-queue/srs/routes-settings + verify-client props。

**DoD**：切换轨道后 `/review/queue` 推荐来源随之变化；拼写模式可完成一轮并正确写入 SRS；4 条命令全绿。

### P0-b 输出训练台（L）

1. `lib/ai.js`：双标准提示词 + 归一化 + `bandGap`/病句/升格/nativeRewrite。
2. `lib/store.js`：`output` 归一化 + `recordOutput/deleteOutput`（上限 30/类）。
3. 数据管线：`data/open-prompts-source.json` → `scripts/build-open-prompts.mjs` → `data/open-prompts.json`；`lib/content.js` + `scripts/validate-content.mjs` + `scripts/validate-real-data.mjs`。
4. `lib/routes.js`：`/ai/{writing,translation,speaking}`、`/output/history`、`/output/attempt/delete`、`/data/open-prompts`；bootstrap `outputSummary`。
5. Client：`parts/35-output-shared.js`、`views/40-writing.js`、`views/50-translation.js`、`views/60-speaking.js`、TABS/renderView、`15-stats` 输出趋势。
6. 测试：ai（ielts 四维/band 推导/模式校验）、output 落库与截断、4 个新端点、open-prompts 校验。

**DoD**：CET-6 写作/翻译可批改出 15 分制 + 病句/升格；IELTS Task 2 可批改出四维 + 总分 + bandGap；口语 CET-6 与 IELTS Part 2 均可用（无麦克风时手输转写）；历史进入统计趋势；4 条命令全绿。

### P0-c 同义替换与精读迁移（S）

1. `lib/ai.js`：`wordDetail.paraphrases/examTip`、`explainSentences.paraphraseMap`。
2. `lib/store.js`：`WORD_SOURCES += 'phrase'`。
3. Client：词汇 AI 弹窗展示同义替换/考点；精读页 `paraphraseMap` 卡片 + 一键收藏（多词搭配以 `phrase` 来源入库）。
4. 测试：ai 字段齐全 + 短语入库往返。

**DoD**：查词可见 2–4 条同义替换与考点；精读页可把搭配加入生词本并能在复习队列出现。

### P1-a 听力精听工具栏（S）

`views/20-listening.js`：结果页/复盘页共享音频控制器（倍速、±5s、A-B 循环、循环标记可视化），列表页「隐藏答案存疑套题」开关（读 `listening-answers.json` 的 `confidence === 'conflicting'`，默认展示 + 徽标）。**DoD**：4 条命令全绿 + 手动验证 A-B 循环与倍速。

### P1-b 错题本（M）

1. `lib/store.js`：`mistakes` 归一化 + `recordMistakes/updateMistake`。
2. `lib/routes.js`：交卷接口可选 `mistakes[]`；`/mistakes/{record,list,update,summary}`。
3. Client：`views/17-mistakes.js`、`15-stats` 子视图与错因分布、`20-listening`/`30-reading` 交卷与结果页入口、dashboard 待复盘卡。
4. 测试：upsert 幂等/上限/白名单、summary 聚合、交卷带错题。

**DoD**：阅读/听力交卷后错题自动落库、可按错因统计、可标记已攻克、可跳回原题重做。

### P1-c 自定义跟读素材（M）

1. `lib/shadowing-text.js` + 单测。
2. `lib/store.js` `shadowingCustom`；`lib/routes.js` 3 个端点。
3. Client：`65-shadowing` 素材选择器 + 导入 Modal（切句预览 + 句数校验）+ 删除；`ShadowingPrepare(script, force)` 重构。
4. 测试：切句/中英解析/上限/CRUD。

**DoD**：粘贴一篇英文/中英对照素材 → 自动切句保存 → 可逐句朗读（浏览器 TTS）与进度记录；内置讲稿行为不变。

### P2 口径修正、测试补齐与文档（M）

1. `lib/store.js` `days.reviewPass/reviewFail` + `bump` 支持 `pass`；`lib/routes.js` `gradeReview` 传 pass；`lib/srs.js` 新口径 + 回退标注。
2. 补齐 §6 全部用例；`verify-client` 新视图/新 props/新数据端点断言。
3. 文档 4 篇 + README + `package.json` 版本。
4. 全量回归：4 条命令 + 手动冒烟（切换轨道、三科输出各跑一次、错题复盘、自定义素材、A-B 循环）。

**DoD**：`accuracy7d` 与 `days` 计数一致（旧数据仍显示旧口径且标注来源）；4 条命令全绿；文档与实现一致。

---

## 6. 测试计划（`scripts/test-host.mjs` 新增 ~23 例）

**store**：① profile 新字段归一化/边界；② `days` 计数器兼容旧 state；③ `output` 每类截断 30 与字段裁剪；④ `mistakes` upsert 幂等 + 白名单 + 上限 500；⑤ `shadowingCustom` 上限与句子清洗；⑥ 真实旧 `state.json` 副本导入不丢字段。

**words/review-queue**：⑦ `cet6/ielts/both` 候选与交集优先；⑧ `skipBasic` 过滤；⑨ 队列按 track 输出正确来源标签。

**srs**：⑩ `accuracy7d` 优先 days、旧数据回退并标注来源；⑪ `stats.exam` 含 track/ielts 倒计时（无日期 → `null`）。

**ai**：⑫ IELTS 写作四维 + 0.5 步长 + 总分推导；⑬ 模式/长度校验与截断；⑭ `wordDetail.paraphrases/examTip`、`explainSentences.paraphraseMap`。

**routes**：⑮ `/ai/writing` 落库 + bump；⑯ `/ai/translation`、`/ai/speaking`（AI 不可用 503、超长 400）；⑰ `/output/history` 截断与排序；⑱ `/settings` 新字段校验与落盘；⑲ 交卷带 `mistakes` 幂等；⑳ `/mistakes/{list,update,summary}`；㉑ `/shadowing/custom/{save,list,delete}` 与切句；㉒ `/data/open-prompts` ETag 304；㉓ `/review/grade` 写 `reviewPass/reviewFail`；㉔ `content.validate` 对 open-prompts 的容错。

**verify-client**：`EXPECTED_VIEWS` 增至 11 个渲染冒烟；mock props 补 track/ielts/output/mistakes/openPrompts；按需数据端点断言 ≥ 7。

---

## 7. 风险与回滚

| 风险 | 处理 |
| --- | --- |
| `state.json` 膨胀（output 历史 + feedback） | 每类上限 30、feedback 数组裁剪、`validate-real-data` 打印估算体积；导出仍是一次性 JSON |
| AI 批改不稳定/超时 | 沿用 90s 总预算 + 一次重试 + 降 reasoningEffort；失败返回明确错误码，前端保留草稿 |
| 开放题库真实性 | 每条必须带 `provenance.sourceUrl + verifiedAt`；`build-open-prompts` 拒绝缺 provenance 条目；未能核验的条目直接不收录；UI 允许随时粘贴自备题干，功能不依赖题库条数 |
| 浏览器语音识别缺失 | 转写稿始终可手输；录音仅作辅助（`Speech.recognitionSupported()` 探测） |
| 新建 3 个视图导致命名冲突 | 视图内顶层标识符强制前缀（`Writing…/Trans…/Speaking…/Mistake…`），`build-client` 的 `node --check` + `verify-client` 渲染冒烟兜底 |
| 阶段间半成品 | 每阶段固定顺序 + 4 条命令作为门槛；每阶段一个 commit，可单独 revert |

**回滚**：纯增量字段，回退代码后旧版 `normalizeState` 会丢弃未知字段（不报错）；如需保留数据，先 `GET /data/export` 备份。

---

## 8. 待确认的 3 个决策

1. **输出训练台呈现**：恢复 3 个独立 tab（写作/翻译/口语，忠于 `docs/CLIENT-SPEC.md` 原设计，便于并行开发）——推荐；或合并为单 tab 内三段切换（tab 更少，但文件更耦合）。
2. **错题本位置**：作为「统计」页内的独立子视图（`MistakesView`）+ 各处入口——推荐（tab 保持 10 个）；或单独加一个 tab。
3. **内置开放题库口径**：只收录能联网核验到来源链接的真题题干，逐条写 provenance；核验不到的不收录，用户可随时粘贴自备题干——推荐；或先做「空题库 + 自粘贴」的最小版本，题库后续增量补充。

---

## 9. 实施记录（2026-12-17）

### 9.1 已交付

- **P0-a 双轨与词库**：`profile.examTrack / ieltsTargetBand / ieltsExamDate / skipBasicWords`（store 归一化 + 设置页 + 总览双倒计时）；`words.isStudyCandidate(entry, track)` / `newCandidates(excludeKeys, limit, { track, skipBasic })` / `countNewCandidates`，轨道桶序（六级 / 雅思 / 交集优先）；`review-queue` 按轨道给推荐来源；词汇页拼写/听写模式（逐字符标红、即时校对/严格模式）。
- **P0-b 输出训练台**：`lib/ai.js` 拆出 `gradeWriting/gradeTranslation/gradeSpeaking` 双标准（六级 15 分制三维；雅思 TR/CC/LR/GRA 与 FC/LR/GRA/P 四维 + 0–9 总分 + `bandGap` + 逐句病句 + 升格/地道改写 + Part 3 追问）；`state.output` 三类历史（每类 30 条）+ `/output/history`、`/output/attempt/delete`；写作/翻译/口语 3 个独立 tab（题干来自 `data/open-prompts.json`，也可自粘贴）+ 考场倒计时；统计页输出趋势（最弱维度排最前）。
- **P0-c 同义替换**：`wordDetail.paraphrases / examTip`、`explainSentences.paraphraseMap`；查词卡与词汇 AI 弹窗展示同义替换/考点；精读页「同义替换 / 学术搭配」区可一键收藏搭配进生词本（Host 允许短语 key）。
- **P1**：听力复盘精听工具栏（倍速 / ±5s / A-B 循环）、列表「隐藏答案存疑套题」；`state.mistakes` 错题本（交卷自动收录、5 类错因、笔记、标记攻克、重做跳转，统计页子视图 + `/mistakes*` 接口）；`state.shadowingCustom` 自定义跟读素材（粘贴 → Host 切句 → 复用 TTS/预生成音频）。
- **P2**：`accuracy7d` 改为优先统计 `days.reviewPass/reviewFail`（旧 state 回退卡片口径）；`data/open-prompts.json` 34 条可核验题干（CET-6 作文 10 / 汉译英 8；IELTS Task2 8 / Task1 4 / Part2 4），`validate-real-data` 与 `verify-client` 增加题库校验；README / CONTRACT / 本计划同步。

### 9.2 与计划的差异

- 雅思口语批改同时输出 `errors`（逐句病句）与 `nativeRewrite`（中式表达地道改写），未单独使用 `fixes` 字段，保持三类输出共用一套错误渲染。
- 错题本按「统计页子视图」实现（不新增 tab，导航保持 10 个）。
- `state.output[*]` 每条同时保存 `scores`（用于趋势）与完整 `feedback`（用于复盘），受 `safeJson` 深度/长度/条数上限约束。
- 开放题库的 `verified` 字段仅作数据自检，Host 下发时保留白名单字段（不回头校验布尔值）。

### 9.3 验证结果（全绿）

| 命令 | 结果 |
| --- | --- |
| `node scripts/test-host.mjs` | 67 / 67 |
| `node scripts/validate-content.mjs` | OK（阅读 27 套 / 82 篇、听力 27 套 / 675 题、跟读 13 段 / 124 句 / 124 段音频） |
| `node scripts/validate-real-data.mjs` | OK（原有 7 套答案存疑 warning；新增开放题库 34 条校验） |
| `node scripts/build-client.mjs && node scripts/verify-client.mjs --strict` | 30 checks / 0 warning（10 个视图渲染冒烟 + 开放题库校验） |
