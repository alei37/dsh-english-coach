# dsh-english-coach — Client 视图实现规范（v1）

> **2026-12 变更**：写作 / 翻译 / 口语已以「真题题干 + 双标准 AI 批改」回归；当前主 Tab 为 dashboard / stats / vocabulary / listening / reading / writing / translation / speaking / shadowing（9 个），设置由顶栏齿轮进入（保留 `goto('settings')`）。外观为三态「跟随系统 / 浅色 / 深色」（默认跟随系统），见 `docs/THEME-POLISH.md`。

本文件是 **Client 半视图作者** 的施工图。先读 `docs/CONTRACT.md`（Host API 形状）与 `docs/CONTENT-SCHEMA.md`（content JSON 形状）。

## 0. 你负责的文件

| 视图 | 文件 | 组件名（必须精确） |
| --- | --- | --- |
| 总览 | `src/client/views/00-dashboard.js` | `DashboardView` |
| 词汇 | `src/client/views/10-vocabulary.js` | `VocabularyView` |
| 听力 | `src/client/views/20-listening.js` | `ListeningView` |
| 阅读 | `src/client/views/30-reading.js` | `ReadingView` |
| 写作 | `src/client/views/40-writing.js` | `WritingView` |
| 翻译 | `src/client/views/50-translation.js` | `TranslationView` |
| 口语 | `src/client/views/60-speaking.js` | `SpeakingView` |
| 模考 | `src/client/views/70-exam.js` | `ExamView` |
| 设置 | `src/client/views/80-settings.js` | `SettingsView` |

**只写你被分配到的文件。** 不要改 `src/client/parts/**`、`scripts/**`、`index.js`、`package.json`、`data/**`、`docs/**`。多个视图会由不同人并行写，改动共享文件必然冲突。

## 1. 构建模型（先读懂再动手）

`client.js` 是单文件：`window.__ModuleLoader__.load({ id, factory(require) { ... } })`。`scripts/build-client.mjs` 把
`src/client/parts/{10-shared,20-api,30-hooks,40-ui,45-speech,50-app}.js` 和
`src/client/views/{00-dashboard,…,80-settings}.js` **按顺序拼接**成同一个 factory 闭包。

因为都在同一个闭包作用域里：

- **禁止** `import` / `export` / `require(...)`（`React`、`h` 已由外层提供）。
- **禁止** 顶层 `await`；顶层只允许 `const/let/function` 声明和 `CSS_CHUNKS.push(...)`。
- **禁止** 依赖任何第三方库；只能用 `React` 的内置 API（`React.useState`、`useEffect`、`useMemo`、`useCallback`、`useRef`、`useReducer` 等）。
- **禁止** 顶层副作用：不能一加载就 fetch、注册监听、改 DOM。副作用一律放进 `React.useEffect`。
- 组件必须通过 `h(...)` 创建元素（不要 JSX、不要 JSX runtime）。
- 每个视图文件**必须**定义且只定义 `function <Name>View(props) { ... }`；其它顶层标识符一律加视图前缀（如 `VocabRow`、`ReadingPassage`），避免与别的视图撞名。事件处理/辅助函数定义在视图函数内部最安全。
- **不要**使用 `document`/`window` 做布局或弹窗（用 `Modal`）；`window.localStorage` 只通过 `readLocal/writeLocal`；语音只用 `Speech.*`；网络只用 `api.get/post`。
- 文件里不要出现 `</script` 字符序列（会破坏客户端 bundler；写提示文案时注意）。

**自检**：`node --check src/client/views/<file>.js`。完整构建 `node scripts/build-client.mjs`（允许缺其它视图；最终构建由 Lead 负责）。

## 2. 视图 props（App 传给每个视图）

```js
{
  api,              // { get(path, opts?), post(path, body) } —— 见下
  bootstrap,        // GET /bootstrap 的 data（见 CONTRACT §6）
  stats,            // bootstrap.stats（srs.stats 结果，见 CONTRACT §3）
  profile,          // { examDate, targetScore, dailyNewWords, dailyReviewLimit, dailyMinutes }
  settings,         // { ttsRate, ttsVoice, autoPlay, showTranslation, soundEffects }
  contentSummary,   // { reading, listening, writing, translation, speaking, exam } 计数
  wordsInfo,        // { total, counts: { cet4, cet6 } }
  ai,               // { available: boolean, model: string }（AI 不可用时相关按钮要藏/禁用）
  today,            // 'YYYY-MM-DD'
  examInfo,         // { date: 'YYYY-MM-DD', daysLeft: number }
  reload,           // () => void：重新拉 /bootstrap（提交练习、背词后调用，更新头部/统计）
  go,               // (tabId) => void：切换 tab（'dashboard'|'stats'|'vocabulary'|'listening'|'reading'|'writing'|'translation'|'speaking'|'shadowing'|'settings'）
  toast,            // toast(message, kind?) kind: 'success'|'error'|'warn'|'info'
  L,                // L(zh, en) 按当前界面语言取值
  locale,           // Client locale 服务（一般不用直接碰）
}
```

`api.get/post` 自动解 JSON 信封：成功 resolve `data`，失败抛 `ApiError{ code, message, status }`（用 `describeError(err)` 转文案）。路径写相对前缀的：`api.get('/stats')`、`api.post('/words/add', {...})`。

## 3. 可用共享基础设施（全部在同一闭包，直接调用）

### 常量 / 语言 / 格式

```js
TABS                        // [{id, zh, en}] 9 个主 tab：总览/统计/词汇/听力/阅读/写作/翻译/口语/跟读（设置走顶栏齿轮）
PANEL_ID                    // 'english-coach'
NS                          // 'dsh-english-coach'
API_BASE                    // '/english-coach/api'
L(zh, en)                   // 当前语言取值
useLocaleRevision(locale)   // 已由 App 处理；视图一般不用
pad2/ymd(date)/fmtDate(iso, withYear?)/fmtDateTime(iso)
daysBetween(fromIso, toIso) // 整数天
fmtClock(seconds)           // mm:ss / h:mm:ss
fmtDuration(seconds)        // '1 小时 20 分'
clampNumber(v, min, max) / roundHalf(v) / percentOf(v, total)
st(...styleObjects)         // 合并 style 对象，忽略 null
readLocal(key, fallback) / writeLocal(key, value)   // localStorage，key 自动加前缀
```

### 网络

```js
api.get(path) / api.post(path, body)
ApiError, describeError(error)   // describeError 返回可直接展示的中文/英文文案
```

### Hooks

```js
useAsync(loaderFn, deps, options)  // => { data, error, loading, reload, setData }
  // options: { immediate?: true }  默认加载；loading 仅在无 data 时为 true
useApi(path, deps, options)        // GET path 的 useAsync 简写
useNow(intervalMs = 30000, active = true) // 定时触发重渲染（计时/倒计时）
useTimer(initialSeconds)           // => { seconds, running, started, start, stop, reset, setSeconds }
toast(message, kind)               // 全局 toast（App 已渲染 ToastHost）
runAction(asyncFn, successMessage) // await asyncFn()，成功 toast(successMessage)，失败 toast(错误, 'error')，返回结果或 undefined
useToasts()                        // App 内部用，视图不需要
```

### UI 组件（`h(Card, {...})`）

```js
Card({title?, subtitle?, right?, children, className?, style?})
SectionHead({title, desc?, right?, first?})
Btn({variant?: 'default'|'primary'|'outline'|'ghost'|'danger', size?: 'sm', block?,
     icon?: iconName, title?, disabled?, onClick, children})
Pill({tone?: 'brand'|'ok'|'warn'|'bad', children, title?})
ProgressBar({value, total?, tone?: 'ok'|'warn'|'bad', style?})
Ring({value, total?, size?, stroke?, label?, sub?, tone?})
Stat({label, value, hint?, tone?: 'ok'|'warn'|'bad'})
ScoreBar({label, value, max?, display?})          // 用于 0-15 分维度展示
Empty({icon?, title?, desc?, action?, style?})
Loading({label?, rows?, style?})
ErrorNotice({error?, message?, title?, onRetry?})
Segmented({options: [{value,label}] | string[], value, onChange, size?: 'sm'})
Field({label?, hint?, children, style?, inline?})
Input({value, onChange, placeholder?, type?, style?, onKeyDown?, disabled?, inputMode?, min?, max?})
Textarea({value, onChange, placeholder?, rows?, style?, disabled?})
Toggle({checked, onChange})
QuestionOptions({options: [{key,text}], value, onChange, revealed?, answer?, disabled?})
RichText({text, className?})     // 按 \n\n 分段渲染（文章/译文）
Bullets({items: string[] | node[]})
DividerLabel({label?, children})
Modal({title, subtitle?, onClose, children, footer?, width?})
ToastHost({items})               // App 已用，视图不用
AIBadge({ai})
StreakPill({current})
Icon({name, size?, style?, className?}) // 图标：grid book headphones reading pen languages mic timer settings search plus x check play pause refresh trash volume volume-off star flame clock download upload sparkles arrow-right arrow-left chevron-right chevron-down eye eye-off copy external info alert list target translate bolt rotate
PanelGlyph({size})               // 仅侧栏图标，视图不用
```

### 主题 token（唯一允许的颜色来源，必须带 fallback）

CSS 只允许这些变量：`--dsw-alias-bg-base`、`--dsw-alias-bg-layer-1`、`--dsw-alias-bg-layer-2`、`--dsw-alias-bg-overlay`、`--dsw-alias-border-l1`、`--dsw-alias-border-l2`、`--dsw-alias-brand-primary`、`--dsw-alias-label-primary`、`--dsw-alias-label-secondary`、`--dsw-alias-label-tertiary`、`--dsw-alias-state-error-primary`、`--dsw-alias-state-idle-primary`、`--dsw-alias-state-success-primary`、`--dsw-alias-state-warn-primary`。
写法统一：`var(--dsw-alias-border-l1, #e5e8ec)`。另有派生变量 `--ec-brand`/`--ec-ok`/`--ec-bad`/`--ec-warn`（10-shared 已定义）。

主题与布局类：`ec-appearance` `ec-appearance-btn` `ec-tabbar-wrap` `ec-tab-sep` `ec-out-workbench` `ec-out-col-source` `ec-out-col-main` `ec-out-review` `ec-out-attempt-text` `ec-reading-split` `ec-reading-split-article` `ec-reading-split-side` `ec-draft-note` `ec-listening-keys` `ec-listening-key` `ec-out-diag*`。`--ec-*` 语义变量见 `docs/THEME-POLISH.md`（浅/深两套，禁止写死颜色）。

每日 4 步学习流（2026-12，纯前端）：
- `50-app.js` 导出 `DailyFlowBuild` / `DailyFlowCta`：按 `today` 日号奇偶与 `profile.examTrack` 生成 4 步（词汇热身 / 核心输入：单日阅读·双日听力 / 主动输出：六单单双译写、雅思单写双口、双轨按 `day % 3` 轮写译口 / 轻量收尾：跟读 5 句或错题复盘）。
- 数据来源：`bootstrap.stats`（dueNow / today.newWords）+ `bootstrap.realPractice`（阅读、听力、精读当日记录）+ `bootstrap.outputSummary.lastAt`；当日各技能计数与错题状态来自 `/data/export` 快照（既有接口，不改契约），由 App 读取后经 `viewProps.daySnapshot` 下发。
- 总览页 `.ec-dash-flow*` 渲染 4 步卡（`data-done` / `data-current`），顶栏 `ec-header-cta` 文案与目标 tab 跟随 `DailyFlowCta`，4 步全完成显示「今日已达标」。

刷题手感约定（2026-12）：
- 阅读真题做题/精读：≥980px `.ec-reading-split` 左文右题（左栏 `.ec-reading-split-article` sticky、`max-height: calc(100vh - 150px)`），<980px 单栏；选词填空点击空格加 `data-focus` 高亮，长篇匹配段落锚点 `id="ec-rp-<sectionId>-<key>"`，点字母先作答再滚动定位。
- 输出训练草稿：localStorage `dsh-english-coach:draft:<kind>:<mode>[:<part>]:<promptId>`，另存 `draft:last:<kind>:<mode>` 指向最近槽位（含 prompt/bankId/taskType/part），刷新后先还原题目再恢复正文与剩余计时；`text` 为空不写，批改成功或「清空草稿」才删除。
- 听力键盘：Space 播放/暂停、←/→ ±5s、[ ] 标 A/B、R 取消循环、, . 倍速；焦点在 input/textarea/select/contentEditable、按钮/链接/tab、`<audio>` 或弹窗内时不拦截。
- 统计：`.ec-out-diag-*` 输出能力诊断，雅思目标线取 `profile.ieltsTargetBand || 6.5`，低于目标标 `data-short`。

本包**已有**的 class（直接用，别重复造）：`ec-root` `ec-header` `ec-header-main` `ec-header-meta` `ec-brand` `ec-title` `ec-subtitle` `ec-countdown` `ec-countdown-num` `ec-countdown-unit` `ec-tabbar` `ec-tab` `ec-body` `ec-card` `ec-h2` `ec-h3` `ec-grid` `ec-grid-2/3/4` `ec-row` `ec-row-between` `ec-hr` `ec-list` `ec-list-item` `ec-scroll-x` `ec-empty` `ec-empty-title` `ec-btn`（+primary/outline/ghost/danger/sm/block）`ec-input` `ec-textarea` `ec-select` `ec-pill`（+brand/ok/warn/bad）`ec-progress` `ec-option` `ec-option-key` `ec-split` `ec-split-2` `ec-split-side` `ec-overlay` `ec-modal` `ec-toast-wrap` `ec-toast` `ec-kbd` `ec-badge-ai` `ec-ring-label` `ec-ring-sub` `ec-article` `ec-blank` `ec-script-line` `ec-speaker` `ec-script-text` `ec-mark` `ec-flame` `ec-stat-value` `ec-stat-label` `ec-divider-label` `ec-linkish` `ec-sr-only` `ec-spinner` `ec-skeleton` `ec-flip-card` `ec-flip-inner` `ec-flip-face` `ec-flip-back` `ec-heat` `ec-heat-cell` `ec-timer` `ec-small` `ec-tiny` `ec-muted` `ec-faint` `ec-mono`。

需要新样式时：文件顶部（顶层）加一次

```js
CSS_CHUNKS.push(`
.ec-vocab-word { font-size: 20px; font-weight: 700; }
.ec-vocab-word[data-muted="true"] { color: var(--dsw-alias-label-secondary, #5c6370); }
`);
```

约定：新 class 一律 `ec-<view>-*` 前缀（如 `ec-read-*`），选择器不要命中别人的 class。优先用组件 + 内联 style（`style: { marginTop: 8 }`），CSS 只放 hover/动画/伪元素等内联做不了的。

### 语音（`Speech`，全部特性探测、永不抛错）

```js
Speech.supported()                 // 浏览器有 speechSynthesis
Speech.speak(text, { rate, voiceName, onStart?, onEnd?, onBoundary? }) // => Promise<{ok,reason?}>
Speech.speakSequence(lines, { rate, pauseMs, voiceName, voiceMap: {M:'voice',W:'voice'},
                              onLine(index) })  // lines: [{speaker?, text}] => { cancel(), done: Promise }
Speech.stopSpeaking()
Speech.voices()                    // 英文 voice 数组
Speech.recognitionSupported()      // Chromium 的 SpeechRecognition
Speech.startRecognition({ lang:'en-US', interim:true, continuous:false,
                          onTranscript({final, interim}), onDone, onError }) // => {stop,abort}|null
Speech.recordingSupported(); Speech.startRecording() // => Promise<{stop():Promise<Blob|null>, cancel()}|null>
```

语音不可用/麦克风被拒时要显示提示并让练习继续可用（至少能读原文、看解析）。

## 4. Host API 速查（完整形状见 `docs/CONTRACT.md` §6）

```
GET  /bootstrap              -> { profile, stats, settings, contentSummary, words:{total,counts}, ai:{available,model}, today, exam:{date,daysLeft} }
GET  /stats                  -> stats（CONTRACT §3：dueNow/dueToday/today/streak/heatmap/exam/accuracy7d/...）
GET  /activity?limit=8       -> { items:[{at,kind,label,detail,score}] }

GET  /words/search?q=&limit= -> { query, results:[entry & {inBook}] }
GET  /words/list?query=&limit=&offset=&tag= -> { total, items:[{ word, entry, srs }] }
POST /words/add              { word, context?, contextTranslation?, source? } -> { word, entry, created }
POST /words/remove           { word } -> { removed }
POST /words/reset-srs        { word } -> { word, srs }
GET  /review/queue           -> { reviews:[Card], news:[Card], stats }   Card={word,entry,srs}
POST /review/grade           { word, grade:'again'|'hard'|'good'|'easy' } -> { word, srs, due }

GET  /reading/list           -> { items:[{id,title,kind:'careful'|'cloze'|'matching',difficulty,wordCount,minutes,questionCount}], history }
GET  /reading/:id            -> 完整 passage（含 questions[].answer/explanation、sampleTranslation）
POST /reading/submit         { id, answers: { <qid>: <答案值> }, seconds }
     -> { correct, total, score, details:[{qid,correct,your,answer,explanation}], record }
     <qid>：仔细阅读=题目 id（如 'rc-01-q1'）；选词填空=String(空号) '1'..'10'；长篇匹配=String(句号) '1'..'10'
     <答案值>：仔细阅读='A'..'D'；选词填空=wordBank key 'A'..'O'；长篇匹配=段落 id 'A'..'J'

GET  /listening/list         -> { items:[{id,title,kind:'conversation'|'passage'|'lecture',minutes,questionCount}], history }
GET  /listening/:id          -> { id,title,script:[{speaker,text}], translation, questions:[{id,stem,options,answer,explanation}] }
POST /listening/submit       { id, answers:{qid:'A'}, seconds } -> 同 reading/submit

GET  /writing/list           -> { items:[{id,title,type,minutes,minWords,targetBand}] , history }
GET  /writing/:id            -> { id,title,promptEn,promptCn,minutes,minWords,targetBand,outline,chunks,sampleEssay,sampleScore,analysis,usefulPhrases }
POST /writing/submit         { id, text, seconds }
     -> { record, feedback: WritingFeedback|null, ai: boolean, local?: { words, chars, sentences, paragraphs } }
     WritingFeedback 见 CONTRACT §5（score,band,dimensions,errors,upgrades,highlights,summary,nextSteps）

GET  /translation/list       -> { items:[{id,title,difficulty,minutes}], history }
GET  /translation/:id        -> { id,title,passageCn,referenceEn,segments:[{cn,en,notes}],keyPoints,sampleScore,minutes }
POST /translation/submit     { id, text, seconds } -> { record, feedback: TranslationFeedback|null, ai, local? }

GET  /speaking/list          -> { items:[{id,kind:'read-aloud'|'topic'|'dialogue',title,minutes}], history }
GET  /speaking/:id           -> { id,kind,title,promptEn,promptCn,text?,keywords?,sampleAnswer,tips,minutes }
POST /speaking/submit        { id, transcript?, notes?, seconds } -> { record, feedback?: SpeakingFeedback|null }

POST /ai/explain             { text, context?, question? } -> { translation, points:[{sentence,analysis,grammar[]}], keyWords:[{word,note}] }
POST /ai/word                { word, context? } -> { meaning, usage, examples:[{en,cn}], collocations[], mnemonic }  // 无 AI -> 503
POST /ai/grade               { kind:'writing'|'translation'|'speaking', id?, text? } -> 对应 feedback

GET  /exam/list              -> { items:[{id,title,minutes}], history }
POST /exam/start             { paperId? } -> 卷面 { id,title,minutes, sections:{ writing:{...}, listening:{sets:[...]}, reading:{careful:[...],cloze:[...],matching:[...]}, translation:{...} } }
POST /exam/submit            { paperId, answers:{ writingText?, translationText?, listening:{qid:'A'}, reading:{qid:'A'} }, seconds }
     -> { total, sections, scaled, details, historyItem }
GET  /exam/history           -> { items: exam.history }

GET  /settings               -> { settings, profile }
POST /settings               { settings?, profile? } -> { settings, profile }
GET  /data/export            -> 完整 state 对象
POST /data/import            { state } -> { imported:true, words:n }
POST /data/reset             { keepProfile?: true } -> { reset:true }
```

AI 不可用（`ai.available === false`）时：不要调用 `/ai/*`；把 AI 批改按钮禁用并说明"在 DSH 设置里配置默认模型后可用"；写作/翻译/口语仍要能提交，展示本地统计/参考范文/参考译文。

## 5. 各视图功能要求（验收标准）

通用：加载中 `Loading`、失败 `ErrorNotice onRetry`、空数据 `Empty` + 引导；所有异步按钮处理 disabled/loading；提交成功后 `reload()` 更新头部与统计；移动端单列可用（宽屏可用 `ec-split-2`）。

### 5.1 `DashboardView`（总览）
- 顶部 4 个统计卡（`ec-grid-4`）：今日复习（`stats.today.reviews` / `profile.dailyReviewLimit`）、今日新词（`stats.today.newWords`/`dailyNewWords`）、连续打卡（`stats.streak.current`，附 best）、考试倒计时（`stats.exam.daysLeft` 天 + 目标分）。
- 今日进度卡：`Ring`（今日 reviews+newWords 相对目标）+ 三个小 `ProgressBar`（复习/新词/学习分钟 vs dailyMinutes）。
- "开始学习"操作区：待复习 `stats.dueNow` → 按钮 `go('vocabulary')`（调用前 `writeLocal('vocab-focus','review')`）；新词 → 同上 `writeLocal('vocab-focus','new')`；其它四个技能卡 → `go('listening'|'reading'|'writing'|'translation')`。
- 词汇库概览：`wordsInfo.total`、cet4/cet6 数量、`stats.masteredCount`/`releasedCount` 等（`Pill`/`Stat`）。
- 近 14 天热力图：`stats.heatmap`（`ec-heat`/`ec-heat-cell`，title 提示 `MM/DD · n 次`）。
- 最近活动：`GET /activity?limit=8`，按 kind 用 `Icon`（word/review→book，reading→reading，listening→headphones，writing→pen，translation→languages，speaking→mic，exam→timer），显示 label/detail/相对时间。
- 今日建议卡：根据 stats 给 2-3 条行动建议（dueNow>0 → 先复习；newWords<dailyNewWords → 背新词；minutes<dailyMinutes/2 → 再练一个技能）。纯前端规则，不要调 AI。

### 5.2 `VocabularyView`（词汇）
- 顶部 `Segmented` 模式：**复习 / 查词 / 生词本**（默认：若 `readLocal('vocab-focus')` 为 'review'|'new' 则进复习并清掉 key；否则看 `stats.dueNow`，有到期就复习，否则查词）。
- 复习模式：`GET /review/queue` → `reviews`（到期）+ `news`（新词，最多 dailyNewWords）；合并队列，先 reviews 后 news。卡片（可用 `ec-flip-card`）：正面 `word` + phonetic + 出现语境（context，若有）+ "点击/空格翻面"；背面：中文释义（`translation` 按 `\n` 分行）、英文释义、pos/collins（星）、contextTranslation、来源。四个评分按钮：忘记(again)/模糊(hard)/认识(good)/简单(easy) → `POST /review/grade`，成功后下一张；顶部显示 `x / 总数` 和本次正确率；键盘 1-4 评分、空格翻面；队列清空显示完成卡（今日复习数、正确率、剩余 due）+ "再练一组"（重新拉队列）/ "去查词"。
- 查词模式：搜索框（输入 300ms 防抖）→ `GET /words/search?q=`；结果行显示 word/phonetic/translation 首行/CET 标签/COLLINS；操作：加入生词本（可选语境输入 → `POST /words/add`，已存在 toast "已在生词本"）、朗读（`Speech.speak`）、AI 详解（`ai.available` 时 `POST /ai/word`，Modal 展示 meaning/usage/examples/collocations/mnemonic；失败 toast 错误）。搜索空时展示随机/推荐：`stats`（待复习数）+ 最近生词（`GET /words/list?limit=8`）。
- 生词本模式：`GET /words/list?query=&tag=&limit=50&offset=`；筛选（全部/CET4/CET6 + 状态：全部/新词/学习中/待复习/已掌握，前端按 `srs.state`/`due` 过滤）；行：word、首行释义、`Pill`（新词/到期/学习中）、due 日期；操作：朗读、AI 详解、重置 SRS（`POST /words/reset-srs`）、删除（`POST /words/remove`，需确认 Modal）；底部分页（上一页/下一页）。

### 5.3 `ListeningView`（听力）
- 列表 `GET /listening/list`：按 kind 分组（长对话/听力篇章/讲座），卡片显示 title、时长、题数、历史最佳（`history[id].bestCorrect/total`）。点击进入详情（也可用 `Segmented` 切换，细节自定）。
- 详情 `GET /listening/:id`：播放器条（`Card` 内）：播放/停止（`Speech.speakSequence`，`onLine` 高亮当前句；播放时改按钮为停止）、语速 `Segmented`（0.85/1/1.15，作用于 rate）、"显示原文"/"显示翻译" Toggle；`Speech.supported()` false 时显示 `Pill warn` 提示"浏览器不支持朗读，可直接看原文"。
- 做题：题目逐一（`Card` + `QuestionOptions`），未答可提交但弹确认（列出未答数量）；计时用 `useTimer(minutes*60)`，显示 `fmtClock`。
- 提交 `POST /listening/submit` → 结果区：大分数（correct/total、百分比）、`Pill ok/bad`；逐题结果（正确/你的答案/正确答案/中文解析），参考译文（原文 script + translation，可折叠）；"再听一遍"/"重做"（清空答案）。
- **听力考试模式（2026-11 增补）**：题干默认隐藏（题目卡只显示「第 N 题」+`QuestionOptions` 选项），`startPlayback` / `paperPlaySet` 在 script 行后追加 `Question N. stem` 的 TTS 朗读行；题目区 header 提供 ghost Btn「显示题干/隐藏题干」（`showStems` state，持久化 `readLocal("listening-show-stems", false)`）；`renderPaper` 同样套用并有独立切换按钮；真题听力 `renderRealRunning` 运行中只显示题号 +「问题在音频中朗读」，`renderRealResult` 复习时仍展示题干与逐题解析。
- 注意：`script` 常见 6-12 行，不要一次 `speak` 全文（会被截断/断句差），必须用 `speakSequence`。列表/详情接口都在 content 尚未生成时应优雅显示空状态（`Empty` + "内容包尚未生成"）。

### 5.4 `ReadingView`（阅读）
- 三种题型 `Segmented`：仔细阅读 / 选词填空 / 长篇匹配；列表 `GET /reading/list` 按 `kind` 过滤，卡片显示 title、词数、建议用时、题数、历史最佳。
- 详情 `GET /reading/:id`；布局：宽屏用 `ec-split-2`（左文章、右题目），窄屏单列；文章 `RichText`，可折叠"参考译文"（`sampleTranslation`）。
- 仔细阅读：每题 `Card`（题干 + `QuestionOptions`），题目 id 为 qid。
- 选词填空：正文渲染要把 `(1)____` 这类空替换成可交互 `ec-blank`（显示已选词的 word，未选显示 "1"…）；下方词库 `ec-grid-3` 词卡（A-O，已用过的置灰/标记）；点击某个空使其"激活"，再点词卡填入；重复点击可清除。`answers` = `{'1':'A',...}`。提供"清空"按钮。
- 长篇匹配：段落列表 A-J（每段前显示字母 `Pill`），右侧/下方 10 个句子，每句一个 `select`（A-J）或点击"选段"模式；`answers` = `{'1':'D',...}`。
- 提交前确认未答数量；`POST /reading/submit` → 顶部结果卡（correct/total、百分比、用时）、逐题解析列表、"查看参考译文"、重做。
- 计时：`useTimer(minutes*60)` 展示在标题右侧；超时只提示不强制提交。
- `kind` 不在三种内时兜底当 careful。
- **真题阅读（client-only）**：数据由 Host 的 `/english-coach/api/data/real-reading` 按需返回（`useRealData`/`RealDataGet`，27 套 / 82 篇 Section）。`ReadingRealSections()` 展开 `{section, paper}`；列表页顶部 `renderRealEntry()` 入口卡；`renderRealList/renderRealRunning/renderRealCloze/renderRealBlank/renderRealMatching/renderRealCareful/renderRealResult` 负责列表与作答；本地判分（cloze 10×3.55、matching 10×7.1、careful 5×14.2），历史经 `RealPracticeSaveReading` 写入 Host 的 `state.json.realPractice.reading`；**2026-11 增补：进入真题阅读后 wall-clock 自动计时**（`renderRealRunning` 右上角 `fmtClock(realElapsedSeconds)` + 建议用时，超时 `data-urgent` 变红；建议时限 cloze 480s / matching 600s / careful 540s；未交卷草稿 24h 内恢复时沿用 `startedAt` 接着计时、超过 6 小时则重置起算点），交卷时把秒数写回 result 与历史（`lastSeconds/bestSeconds`），结果页与列表显示本次/最快用时；不改 host、不联网。真题听力判分优先使用 Host 的 `/data/listening-answers` 合并清单（来源 alei37/dsh-cet6-tutor 的 Drhm1224 权威答案）。

**每日精读流程（2026-11 增补）**：真题阅读列表顶部「今日阅读计划」Card（仔细阅读每天 1 篇、长篇匹配每 2 天 1 篇，按 `real-reading-history` 的 lastAt 计算；「本周精读」读 `real-reading-read`）→ 交卷后结果页「核对完成 · 精读全文」→ `renderRealStudy()` 精读页：左侧 `RichText`（`onWordAdded` 回调）逐句精读、右侧「本文生词」列表；`RichText` 通过 `richTextSentenceAt(selection)` 从选区所在段落截取原句，先写入查词卡 `lookup.context`，`POST /words/add` 时作为 `context`，并回调 `onWordAdded(word, context)`；精读词按 section 存 `real-reading-words:<sectionId>`，完成精读写 `real-reading-read[sectionId]=ts`；阅读页顶部「真题阅读」入口卡也显示今日任务并可直接开始。

### 5.5 `WritingView`（写作）
- 列表 `GET /writing/list`；选中 `GET /writing/:id`。顶部展示 promptEn、promptCn、建议用时/字数、目标档位；`outline` 与 `chunks` 可折叠（`Bullets` + 词块 en/cn 行）；计时 `useTimer(minutes*60)` + 实时词数（`countEnglishWords`：用 `/[\p{L}\p{N}'-]+/gu` 匹配计数，写在视图内）。
- 编辑区 `Textarea`（rows 14，spellCheck true），草稿自动保存到 `writeLocal('writing-draft:'+id, {text, seconds, at})`（`useEffect` 防抖 500ms），进入时若有草稿提示"恢复上次草稿"。原文字数/目标提示（>=minWords 绿色，<minWords 黄色）。
- 提交 `POST /writing/submit`：成功后显示 AI 反馈（若有）：大分 `score/15` + `band` `Pill`；三个维度 `ScoreBar`（content/organization/language，max 15）；`errors` 列表（original → corrected，reason）；`upgrades`（before → after，why）；highlights；summary；nextSteps。`feedback === null` 时显示 `Pill warn` "AI 未配置" + 本地统计（`local.words/chars/sentences/paragraphs`，若 Host 返回）+ 范文与解析（`sampleEssay`/`sampleScore`/`analysis`/`usefulPhrases`）。"重新批改"按钮仅 `ai.available` 时显示（`POST /ai/grade {kind:'writing', id, text}`）。
- "查看范文/解析"在批改后与无 AI 时均可展开（`sampleEssay` 默认折叠）。"清空草稿"需确认。

### 5.6 `TranslationView`（翻译）
- 列表 `GET /translation/list`；详情 `GET /translation/:id`。展示题目 passageCn、建议用时，计时 + 目标词数提示（参考译文 140-180 词）；提交后展示参考译文/对照/要点。
- 编辑区 + 草稿 `writeLocal('translation-draft:'+id, ...)` 同上。提交 `POST /translation/submit`。
- 结果：AI 反馈（score/band/errors/betterPhrases/referenceCompare/summary/nextSteps）或 AI 不可用时 `Pill warn` + "先对照参考译文自评"；始终显示参考译文 `referenceEn`（可一键"对照参考"）、逐句对照 `segments`（cn/en/notes，表格或列表，notes 用 `ec-mark` 高亮难点）、`keyPoints`。重新批改按钮同上。
- "先自评"：无 AI 时提供 4 个自评档位按钮（差/较差/中/好）→ 只 toast 提示，不入库。
- 结果：提交后始终显示参考译文 `referenceEn`、逐句对照 `segments`、`keyPoints`（`keyPoints` 允许在动笔前作为提示展示）。

### 5.7 `SpeakingView`（口语）
- 列表 `GET /speaking/list`，按 kind 分组（朗读/话题/对话）。详情 `GET /speaking/:id`。
- 内容：promptEn/promptCn；`read-aloud` 显示 `text`（`RichText`），`topic`/`dialogue` 显示 `keywords` 词卡与场景提示；`tips` 列表。`sampleAnswer` 默认折叠（"看示范"）。
- 示范朗读：`Speech.speak(text || sampleAnswer, {rate: settings.ttsRate})`；"播放/停止"按钮。
- 录自己的声音：`Speech.recordingSupported()` 时显示"录音"按钮（`Speech.startRecording`），停止后生成 `URL.createObjectURL(blob)` 的 `<audio controls>`（组件卸载时 revoke）——React 里用 `h('audio', {src, controls:true})`。
- 识别转写：`Speech.recognitionSupported()` 时"开始识别"（`Speech.startRecognition`，显示 interim 实时文本），结束把 final 填进可编辑 `Textarea`（用户可修正）；不支持时该 Textarea 手写/粘贴。
- 提交 `POST /speaking/submit {id, transcript, notes, seconds}`；成功显示记录 + `feedback`（若有：score/band、fluency/pronunciation/vocabulary/grammar 四个 `ScoreBar`、errors、summary、nextSteps）；无 AI 时展示 `sampleAnswer` + tips 对照自评（checkbox 自评可选，仅前端）。"重来"清空。
- 麦克风/识别被拒：`toast('浏览器不支持语音识别/麦克风不可用','warn')`，流程继续（可手写转写）。

### 5.8 `SettingsView`（设置）
- 学习设置卡：`ttsRate`（`Segmented` 0.8/0.95/1.1）、`ttsVoice`（`select`，选项 `Speech.voices()`，默认"自动"）、`autoPlay`/`showTranslation`/`soundEffects`（3 个 `Toggle`）。
- 备考设置卡：`examDate`（`Input type="date"`）、`targetScore`（number 425-710）、`dailyNewWords`（5-60）、`dailyReviewLimit`（20-500）、`dailyMinutes`（10-180）。保存按钮 `POST /settings`，成功 toast + `reload()`（注意：settings 与 profile 分开提交字段）。
- 数据卡：导出（`api.get('/data/export')` → `Blob` JSON 下载 `english-coach-data-YYYY-MM-DD.json`，用 `document.createElement('a')` + click，可以，这是唯一允许创建 DOM 元素的地方，记得 `URL.revokeObjectURL`）；导入（`input type=file` 读 `.text()` → JSON.parse → 确认 Modal → `POST /data/import`）；重置（确认 Modal，勾选"保留备考设置" → `POST /data/reset {keepProfile}`）。
- 关于卡：版本 0.1.0、词库 ECDICT（MIT）、内容为原创 CET-6 风格仿真材料（非历年真题）、AI 状态与模型、`contentSummary` 各内容数量、数据存放目录说明（`${DSH_HOME:-~/.dsh}/english-coach/state.json`，纯文本）。
- 所有危险操作要 `Modal` 二次确认。

### 5.9 `StatsView`（统计，`views/15-stats.js`）
- 数据源：`useAsync(() => Promise.allSettled([api.get('/data/export'), api.get('/exam/history')]))`；`/data/export` 失败必须抛错显示 `ErrorNotice`（不要 `catch(()=>null)` 吞掉）；`/exam/history` 失败可降级为无模考曲线。
- 区块：学习总览 6 KPI（学习天数/累计分钟/累计复习/累计新词/近 7 天正确率/模考最高分）、学习趋势（7/30/90 切换 + 复习/新词堆叠柱状 + 图例 + 汇总）、词汇掌握（new/learning/reviewing 三段分布）+ 技能练习（5 行 attempts/最佳成绩）双栏、模考成绩折线（425 合格线，y 轴 300-710）、12 周热力图（84 天）、最近 14 天明细表。
- 无数据时 `Empty` + 引导去「词汇」；刷新按钮同时 `request.reload()` 与 `props.reload()`。
- 已知口径：`accuracy7d` 为「每张卡近 7 天最后一次评分非 again 的比例」，文案写「近 7 天正确率」即可。

## 6. 交互/视觉统一要求
- 全部中文为主、英文材料保留英文；每处固定文案都走 `L(zh, en)`，不要硬编码中文到 JSX 之外的常量（material 里的英文正文除外）。
- 数字用 `ec-mono`（计时/分数/词数）。
- 图表/进度条状态色：达成/正确 → ok；未达成/错误 → bad；提醒 → warn；主操作 → brand。
- 禁用状态用 `Btn disabled`，异步中显示 `Loading` 或 `Btn disabled + '处理中…'`。
- 不要用 emoji 当图标（用 `Icon`）。
- 键盘可达：按钮都是真实 `<button>`（组件已保证）；输入框可 Tab。

## 7. 交付前自检
1. `node --check src/client/views/<your file>.js` 通过。
2. 文件没有 `import`/`export`/`</script`；顶层只有声明 + `CSS_CHUNKS.push`。
3. 所有顶层辅助标识符有视图前缀（`VocabRow`、`ReadingQuestionCard`…），组件名精确。
4. 目录里只有你负责的文件被修改（`git status` 不属于本仓库，可 `ls -la src/client/views`）。
5. 在给你的任务卡里汇报：文件、实现的交互、已知限制（如"内容 JSON 尚未生成时只显示空状态，未做真机视觉验证"）。
6. **不要**尝试安装插件、不要改 `client.js`（Lead 负责最终构建/安装）。

### 真题听力本地音频（2026-11 增补）

听力题库由 Host 的 `/english-coach/api/data/listening-bank` 按需返回（`useRealData` 缓存）；音频默认走本地 Host 路由 `/english-coach/api/media/listening/<file>`（HTTP Range），本地文件缺失时自动回退 jsDelivr。线路 Segmented：`本地音频 / CDN 线路 / GitHub 直连`。
