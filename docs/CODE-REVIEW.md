# dsh-english-coach 代码评审报告

- 日期：2026-11-17
- 范围：`index.js`、`lib/*.js`、`client.js` / `src/client/**`、`scripts/*`、`package.json`、`docs/*`
- 方式：5 路只读并行审查（Host 静态、Host live/契约/数据完整性、Client A、Client B、包清单/脚本/文档）+ Lead 修复与复验
- 结论：**无 P0 未修；P1 全部已修**；P2 修了用户可见/低风险项，其余列为可接受风险。

## 1. 严重度统计（审查发现）

| 级别 | 数量 | 处理 |
| --- | --- | --- |
| P0 | 1 | 已修（写接口 CSRF/同源防护） |
| P1 | 5 | 全部已修 |
| P2 | ~40 | 修复 25+；其余记录为已知限制 |

## 2. P0 / P1（全部已修复）

| 级别 | 位置 | 问题 | 修法 |
| --- | --- | --- | --- |
| P0 | `lib/routes.js` handler | 写接口无 Origin/Sec-Fetch-Site/Content-Type 校验，任意网页可 no-cors POST `/data/reset` 清空数据 | 新增 `assertWriteRequest()`：同源 Origin/Referer + `Sec-Fetch-Site: same-origin/none` + 强制 `Content-Type: application/json`；403/415 |
| P1 | `lib/ai.js` `resolveModelInfo()` | 契约是 async 但未 `await`：声明 effort 检测成死代码；reject 会 unhandledRejection 并可能被 `installFailLoud` 打崩宿主 | helper 改 async + 调用点 `await` |
| P1 | `lib/store.js` + `lib/routes.js` | `__proto__`/`constructor` 词键原型污染（review/grade、reset-srs 会写 `Object.prototype`） | `RESERVED_WORD_KEYS` 拒绝 + `Object.hasOwn` + 入口 400；`normalizeState` 过滤保留键 |
| P1 | `scripts/build-client.mjs` | 视图错误只 warn 仍产出坏 bundle；先写 `client.js` 再 `node --check`，失败时坏产物已覆盖旧版 | 失败 fail-fast（仅 `--allow-missing-views` 降级）；`client.js.tmp-<pid>.js` → check → `rename` |
| P1 | `views/70-exam.js` | 过期/空草稿被恢复 → 剩余 0 自动交卷出分、误 toast | `examDraftAnswerCount()` + `savedAt`/时长/非空校验，否则丢弃草稿 |

## 3. P2 已修（按类别）

**Host / 数据正确性**
- `matchSegments` 的 `decodeURIComponent` 包 try/catch → 400 JSON 信封（原裸 400 空 body）。
- 路由匹配改两遍（字面量优先）：`GET /reading/submit` → 405，不再被 `:id` 当 404。
- `examDate` 严格日历往返校验（拒绝 2026-02-31）。
- `persist()` 保存失败 → 500 `SAVE_FAILED`（原 200 假成功）。
- cleanup 改用 `store.flush()`，防抖窗口内最后一次写不丢。
- `settings.autoPlay/showTranslation/soundEffects` 非布尔 → 400（原静默 false）。
- `examSubmit` 写作/翻译文本上限 20000 字符；`/exam/start` 非字符串 `paperId` → 400。
- `/words/search?q` 截断 64 字符；`/review/grade` 推荐词自动加入生词本并持久化。
- `speaking` 记录新增 `lastTranscript`；`/ai/grade` 不再拿 notes 当转写。
- AI：负缓存改 10 分钟 TTL；超时判定收窄（仅 AbortError/timed out）；批改 prompt 增加「忽略正文指令」防注入。
- `index.js`：`loadWords` 包 try/catch；`dataDir` 创建失败回退逻辑保留但记录 warning。
- `store.normalizeState` 的 `exam.history` 截断为 50。
- `DEFAULT_TABS` 与客户端 10 tab 对齐。

**Client**
- 阅读/听力提交：`submitSeqRef` 身份校验，旧响应不再清掉新请求的 submitting。
- 写作/翻译：提交成功无条件清草稿；flush 跳过已提交内容；提交/批改中返回列表禁用。
- 口语：`topicTokenRef` 处理切题时录音/停止的竞态；`submittedKeyRef` 防已提交草稿回写；`result.aiError` 正确显示「AI 批改失败」。
- 统计：`/data/export` 失败不再被吞（显示 ErrorNotice），`/exam/history` 失败降级；刷新同时 reload bootstrap。
- 头部倒计时：无 examDate/非法 daysLeft 不显示；dashboard hero/建议文案不再出现「0 天」。
- settings：保存期间的新编辑不会被响应覆盖（edit-seq 校验）；AI 详解 busy 时有 toast 提示。
- a11y：听力原文行可键盘播放（role/tabIndex/Enter/Space）；Modal 增加初始焦点、Tab 焦点陷阱、恢复焦点、`aria-labelledby`、拖选不误关；Segmented 加 `aria-pressed`；toast 定时器卸载清理。
- 外观：浅/深面板补 `--dsw-alias-label-tertiary`，不再受宿主单色品牌影响。

## 4. 已知限制 / 可接受风险（未修）

1. `writeAtomic` 无 fsync / 跨进程锁：断电极端场景可能丢最后一次写；多实例共用一个 dataDir 为「最后写赢」。单用户单机场景可接受。
2. `accuracy7d` 是「每卡最后一次评分」近似值（`CONTRACT.md` 已按实现口径记录），不是全量 grade 比例。
3. store 加载失败仍会用默认状态并可能在下次写入覆盖损坏文件（有自动备份逻辑；无权限时备份也可能失败）。
4. `dataDir` 创建失败仍回退临时目录（仅 warning，未在 UI 暴露）。
5. 考试草稿 `seconds >= total` 时仍显示 00:00（不阻断提交）。
6. 深色主题只做了 CSS token 自查与截图比对，未在真实 GUI 中逐 tab 点验。

## 5. 复验结果（修复后）

- `node --check`：`index.js` + `lib/*.js` 全部通过。
- `node scripts/test-host.mjs`：**46 / 46**。
- `node scripts/validate-content.mjs`：全绿（careful:4 cloze:3 matching:2 listening:4 lectures:3 writing:8 translation:8 speaking:10 exam:3）。
- `node scripts/build-client.mjs` → `client.js` **525.6 KiB**（6 parts + 10 views）；`node --check` OK。
- `node scripts/verify-client.mjs --strict`：**24 checks / 0 warnings**。
- live `node scripts/smoke.mjs --no-ai`：**23 / 23**（运行中宿主仍是重启前旧代码，见下）。

## 6. 上线注意

- **Host 改动需重启一次 dsh web 才会加载**（本会话内无法热重载 profile 外的软链插件代码）。
- 前端改动需**刷新页面**加载新 `client.js`。
- 重启后建议重跑：`node scripts/smoke.mjs`（含 AI）确认 AI 批改与新词推荐队列。
