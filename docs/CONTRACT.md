# 接口与数据契约（dsh-english-coach）

本文件描述 Host 半、Client 半与 DSH 宿主之间的稳定契约。修改前请先跑
`node scripts/test-host.mjs` 与 `node scripts/verify-client.mjs --strict`。

## 1. 包结构

| 文件 | 侧 | 职责 |
| --- | --- | --- |
| `index.js` | host | Cordis 插件入口：配置解析、store/words/srs/content/word-audio、路由与工具注册、AI 注入与卸载清理 |
| `lib/store.js` | host | `state.json` 读写、日统计/streak/activity、导入导出与向后兼容归一化 |
| `lib/routes.js` | host | `/english-coach/api/*` 路由、HTTP 信封、媒体与按需数据 |
| `lib/tools.js` | host | 5 个 `english_*` Agent 工具 |
| `lib/content.js` | host | 真实真题/跟读 JSON 读取与校验 |
| `lib/review-queue.js` | host | `/review/queue` 与 `english_review_due` 共用的队列构建 |
| `lib/srs.js` | host | 类 SM-2（FSRS-lite）复习调度 |
| `lib/words.js` / `lib/word-audio.js` | host | ECDICT 词库与发音缓存（TTL 负缓存 + 有界预热） |
| `lib/ai.js` | host | DSH 默认模型封装（查词/长难句/阅读讲解） |
| `client.js` | client | 由 `src/client/parts/*` + `views/*` 拼接的单一 factory bundle |
| `data/*.json` | data | 构建产物；除 `words.json` 外均由 Host 按需返回 |

## 2. 存储 `state.json`（version 1）

默认位置 `<DSH_HOME>/english-coach/state.json`（默认 `~/.dsh`）。旧版 v1 文件缺少
`realPractice` 时由 `normalizeState()` 补默认值，**不丢字段、不升版本**。

```js
{
  version: 1,
  profile: { examDate, targetScore, dailyNewWords, dailyReviewLimit },
  settings: { showTranslation, autoPlay, ttsVoice },
  words: { [word]: { word, translation, tags, addedAt, srs: { interval, ease, due, reps, lapses, lastGrade, lastReviewedAt } } },
  days: { 'YYYY-MM-DD': { reviews, newWords, listening, reading, writing, translation, speaking, shadowing, intensiveRead, minutes } },
  streak: { current, best, lastActiveDate },
  activity: [{ at, kind, count, minutes, label, detail }],
  practice: { reading, listening, writing, translation, speaking }, // 旧版模拟练习记录，仅保留读取兼容
  realPractice: {
    reading:      { [sectionId]: { kind, attempts, best, lastScore, maxScore, total, lastAt, lastSeconds, bestSeconds } },
    listening:    { [paperId]:   { attempts, best, lastScore, correct, total, at, lastAt } },
    shadowing:    { [scriptId]:  { done: [sentenceId], completed, startedAt, updatedAt } },
    intensiveRead:{ [sectionId]: { readAt, updatedAt, seconds, words: { [word]: { at, context } } } },
    migratedAt:   'ISO' | null
  },
  exam: { history: [] }, // 旧版模考记录，仅保留读取兼容
  meta: { createdAt, updatedAt }
}
```

学习记录以 Host 为唯一真源：浏览器只保存 UI 偏好（外观、最近 tab、滚动位置、
未交卷草稿）与 AI 结果缓存。旧版 localStorage 真题记录会在首次启动时一次性
迁移到 `realPractice` 并打上 `migratedAt` / 本地 `real-practice-migrated-v1` 标记。

## 3. HTTP

- 前缀：`/english-coach/api`
- 信封：成功 `{ "ok": true, "data": ... }`；失败 `{ "ok": false, "error": { "code", "message" } }`
- 写请求要求 `content-type: application/json`（无 body 的 POST 也接受空对象）
- 缓存：普通 API `cache-control: no-store`；`/data/*` 支持 `ETag` + `304`

### 3.1 路由

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/bootstrap` | `{ profile, stats, settings, words, ai, today, tabs, realPractice, realSummary }` |
| GET | `/health` | 版本/状态 |
| GET | `/words/search?q=` / `/words/list` | 词库查询（含 inBook） |
| POST | `/words/add` / `/words/remove` / `/words/reset-srs` | 生词本与 SRS 重置 |
| POST | `/words/audio-prefetch` | 批量预热发音（并发 4、预算 15s，返回 `{requested,cached,failed,skipped}`） |
| GET | `/review/queue` | 到期复习 + 每日新词推荐 |
| POST | `/review/grade` | 四档评分并写入 SRS |
| GET | `/stats` / `/activity` | 统计与活动流 |
| POST | `/real-reading/record` | `{ id, kind, score, maxScore, correct, total, seconds }` → 合并最佳成绩并 `bump('reading')` |
| POST | `/real-reading/intensive` | `{ id, words: string[], seconds }` → 精读记录并 `bump('intensiveRead')` |
| POST | `/real-listening/record` | `{ id, score, correct, total, seconds }` → 合并最佳成绩并 `bump('listening')` |
| POST | `/shadowing/progress` | `{ scriptId, add: string[], seconds }` → 幂等合并已完成句并 `bump('shadowing')` |
| POST | `/real-practice/migrate` | 一次性迁移旧 localStorage 记录，幂等 |
| POST | `/ai/word` / `/ai/explain` | AI 查词 / 长难句与文章讲解 |
| GET/POST | `/settings` | 读写 profile/settings |
| GET | `/data/export` / POST `/data/import` / POST `/data/reset` | 整库导出/导入/重置 |

### 3.2 按需数据（ETag）

| 路径 | 内容 |
| --- | --- |
| GET `/data/real-reading` | `data/real-reading.json`（27 套 / 82 篇） |
| GET `/data/listening-bank` | `data/listening-bank.json`（27 套 / 675 题） |
| GET `/data/listening-answers` | `data/listening-answers.json`（合并答案清单） |
| GET `/data/listening-overrides` | `data/real-listening-answers.json`（覆盖答案） |
| GET `/data/shadowing` | `data/shadowing.json`（13 段 / 124 句） |
| GET `/data/shadowing-audio` | `data/shadowing-audio.json`（预生成发音清单） |

首次请求序列化并计算 SHA-1 短 ETag，进程内缓存；`If-None-Match` 命中返回
`304` 空 body。客户端 `parts/12-real-data.js` 按需加载并在页面生命周期内缓存。

### 3.3 媒体

- `GET/HEAD /english-coach/api/media/listening/<file>`：本地音频，支持 Range。
- `GET/HEAD /english-coach/api/word-audio/<word>`：单词发音缓存。
- 两个前缀都做路径分隔符边界校验，防止 `/mediafoo` 误匹配。
- 目录穿越、非法字符一律 JSON 4xx 信封。

## 4. Agent 工具

| 工具 | 说明 |
| --- | --- |
| `english_lookup` | 查词（ECDICT + 可选 AI 详解） |
| `english_vocab_add` | 幂等加入生词本 |
| `english_review_due` | 与 `/review/queue` 同源的到期复习 + CET-6 新词推荐 |
| `english_progress` | 连续打卡、今日完成、正确率、考试倒计时 |
| `english_practice` | `kind ∈ reading/listening/shadowing`；读真实数据、隐藏答案；`subtype` 可选 cloze/matching/careful；旧 `writing/translation/speaking` 返回迁移提示 |

## 5. 复习算法

`lib/srs.js` 为**类 SM-2（FSRS-lite）**：四档评分映射到 ease 调整与 interval 递推，
间隔上限 365 天、ease 限制在 `[1.3, 2.8]`；队列按到期时间升序并受
`dailyReviewLimit` 截断。它不是标准 FSRS，不建模难度/稳定性/可提取性。

## 6. 校验

```bash
node scripts/test-host.mjs          # Host 单测（store/SRS/content/routes/tools）
node scripts/build-client.mjs       # 拼接 + 语法检查
node scripts/verify-client.mjs --strict
node scripts/validate-content.mjs   # 真实 JSON 语义校验
node scripts/validate-real-data.mjs # 元数据体检；--require-audio 强校验音频
```
