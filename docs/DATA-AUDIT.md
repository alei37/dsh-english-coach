# 真题数据元数据审计（2026-11-24）

本文件记录对插件内四份真题/跟读数据源的完整性审计、发现的问题与修复方式。
数据源均为公开仓库，仅供个人学习使用。

| 数据源 | 文件 | 来源 | 许可 |
|---|---|---|---|
| 真题听力题库 | `data/listening-bank.json`（内联 `src/client/parts/16-listening-data.js`） | `202704948-design/astrbot_plugin_cet6` | AGPL-3.0 |
| 真题听力音频 | `data/listening-audio/cet6_*.mp3`（27 套 / 123.0 MB） | 同上 | AGPL-3.0 |
| 真题听力答案（合并清单） | `data/listening-answers.json`（内联 `src/client/parts/19-listening-answers.js`） | 题库内联答案 + `Drhm1224/cet6-all-in-one`（经 `alei37/dsh-cet6-tutor` 的 `LISTENING_ANSWER_OVERRIDES`） | AGPL-3.0 |
| 真题阅读 | `data/real-reading.json`（内联 `src/client/parts/15-real-data.js`） | `202704948-design/astrbot_plugin_cet6` | AGPL-3.0 |
| 跟读讲稿 | `data/shadowing.json`（内联 `src/client/parts/17-shadowing-data.js`） | 用户自己的讲稿 `data/shadowing-source.md` | 自有 |
| 跟读标准音 | `data/listening-audio/sh-*.mp3`（124 段 / 3.2 MB）+ `data/shadowing-audio.json` | Google Translate TTS，构建期生成一次 | 仅个人学习 |

## 审计方法

- 4 路只读审计（听力 metadata / 阅读 metadata / 跟读与音频 / 客户端字段一致性）。
- 两个可重复执行的体检脚本：
  - `node scripts/validate-real-data.mjs [--json] [--strict]` —— 逐文件体检，错误时 exit 1。
  - `node scripts/validate-content.mjs` —— 内容闸门，已扩展到覆盖全部真实数据源。
- 构建期断言：`node scripts/verify-client.mjs --strict`（客户端离线渲染 + 数据完整性）。

## 听力题库发现的问题

| 级别 | 问题 | 影响 | 处理 |
|---|---|---|---|
| P1 | 27 套中只有 10 套有第二份答案来源覆盖；重叠部分 170/250 题（68%）两套答案不一致 | 判分可能与官方答案不同 | 新增 `scripts/build-listening-answers.mjs` 合并两源：优先「与所展示选项同源」的题库答案，题库答案损坏时才回退外部答案；冲突套标记 `conflicting` 并在列表显示「答案存疑」徽标 |
| P1 | 8 个选项文本混入后续 section / 阅读原文（如 “Section B Directions…”、“Part I Reading Comprehension…”），其中 3 个是正确答案所在选项 | 选项不可读 | 构建期按标记截断、超过 300 字符的选项丢弃 |
| P1 | 2022_09_1 / 2020_09_1 共 73 处把字母 `t` 替换成了大写 `A`（debAe、stAes、progrAming…） | 单词拼写错误 | 构建期把词内大写 `A` 还原为 `t` |
| P1 | 客户端入口卡用 `REAL_LISTENING_BANK.papers` 计数，而 bank 是 id→paper 对象 | 听力页显示「共 0 套」，真题入口不可见 | 改为 `ListeningRealBankPaperIds()` / `ListeningRealBankPaperCount()`，跳过 `_meta` 键 |
| P2 | 3 套共 30 题答案字母超出 A–D（上游已知垃圾字母） | 判分崩坏 | 由合并清单在构建期改用外部答案，并标记 `unverified` |
| P2 | `2023_03_1` 的 `total` 为 24，实际 25 题 | 进度显示与判分不一致 | 构建期按 sections 重算 |
| P2 | 296 题的 `question` 字段是占位串「[听力原题]」 | 结果页显示占位文案 | 构建期清空，UI 回退显示「（问题在音频中）」 |
| P2 | 114 题的 options 键序不是 A,B,C,D | 其他消费者按 `Object.keys` 迭代会错位 | 构建期重排 |
| P2 | `has_mp3` 恒为 true、2 套 meta 由 id 推导 | 元数据不能自证 | 构建期用 `existsSync` 回填，并标注 `derived` |
| P2 | 4 个外部答案 key（2023_12_3、2024_12_3、2025_12_1、2025_12_2）在题库中不存在 | 永不命中 | 体检脚本报告为 warning；题库补齐后自动生效 |
| P2 | 音频实为 AAC/M4A 容器却用 `.mp3` 后缀 | CDN 回退时依赖浏览器嗅探 | Host 媒体路由已嗅探 `ftyp` 返回 `audio/mp4`；文档注明容器格式 |

## 阅读题库发现的问题

| 级别 | 问题 | 处理 |
|---|---|---|
| P1 | 部分选词填空正文残留「候选词汇池」标记与词库行 | 解析阶段剥离，正文只保留文章与空位 |
| P1 | 解析失败的篇目没有落盘，用户无法知道哪些真题缺失 | 顶层新增 `skipped: [{paperId, type, reason}]` |
| P2 | `validate-real-data` 对仔细阅读的答案计数误报（答案在 `questions[].answer`） | 已修：仔细阅读按 `questions[].answer` 计数，cloze/matching 仍按 `section.answers` |
| P2 | `validate-real-data` 把顶层 `_meta` 当成一套题、把两源答案冲突当错误 | 已修：`_meta` 跳过；冲突降为警告（客户端已标「答案存疑」） |
| P2 | 顶层缺来源/许可元数据 | 新增 `_meta`（source / license / generatedAt / schemaVersion） |

解析层面的既有容错（沿用旧插件 `dsh-cet6-tutor` 的修复经验）：Section C 类型归一（`C1/C2`）、套号与月份从文件名回填、答案串只保留 A–Z、词库容错（`0)`、全/半角括号、两列布局、`ID)` 错位）、段落标记兼容 `【A】` 与 `[A]`、缺题号时按选项块推断。

## 跟读讲稿与标准音发现的问题

| 级别 | 问题 | 处理 |
|---|---|---|
| P1 | 中英句数不一致时按比例映射，导致 132 句中 20 句译文重复/错位 | 改为 DP 对齐（长度合理性 + 数字一致 + 词表命中），1 句中文可覆盖 1–4 句英文；结果 13 段 / 124 句，0 句缺译文 |
| P1 | 音频缓存只按文件大小判断，改稿后复用旧音且 `generatedAt` 被刷新 | 清单新增 `textHash`（sha1 前 16 位），文本变化即重下 |
| P1 | 下载失败或 `--only/--limit` 仍写正式清单并 exit 0 | 失败 exit 非 0；`--only/--limit` 默认只写 `.partial` 文件（需 `--allow-partial` 才覆盖正式清单） |
| P1 | `validate-content.mjs` 对跟读/听力新数据源零覆盖 | 已扩展（见下） |
| P2 | cue 错挂、【必留】【可砍】混入 cues | 切句后再逐句摘 cue，【必留】【可砍】进入独立 `notes` 字段并在卡片上以提示药丸显示 |
| P2 | 语速按 100 wpm 估算，源稿声明 110–115 | 统一 `WPM = 112`，写入 `meta.wpm`，客户端只读 |
| P2 | 缺少构建后 sanity 闸门 / 非原子写 | 构建前校验段数、句数、无译文比例，超阈值拒绝写入 |
| P2 | 旧稿音频文件残留 | 构建后清理未被清单引用的孤儿 `sh-*.mp3` |

当前状态：124 句 ↔ 124 条清单 ↔ 124 个音频文件，无孤儿、无缺失，`charsTotal` 与正文长度全部一致。

## 持续执行的校验

```bash
node scripts/build-shadowing.mjs        # 解析讲稿 → data/shadowing.json + part 17
node scripts/build-shadowing-audio.mjs  # 生成标准音 → data/shadowing-audio.json + part 18
node scripts/build-real-listening.mjs   # 题库 + 音频 → data/listening-bank.json + part 16
node scripts/build-real-reading.mjs     # 阅读真题 → data/real-reading.json + part 15
node scripts/build-listening-answers.mjs# 合并听力答案 → data/listening-answers.json + part 19
node scripts/validate-content.mjs       # 内容闸门（全部真实数据源）
node scripts/validate-real-data.mjs     # 逐文件体检
node scripts/build-client.mjs && node scripts/verify-client.mjs --strict
```

## 已知限制

- 听力答案存在两个独立来源，10 套两者不一致（170 题），离线无法判定谁对；这些套次在界面上标记「答案存疑」，成绩仅作参考。
- 17 套真题（2019–2022 等）没有第二份答案来源，只能使用题库自带答案。
- 部分真题篇目因上游 docx 抽取丢号/缺节而无法解析，已在 `skipped` 中记录。
- 跟读标准音由 Google Translate TTS 生成，语调偏平，不等同于真人录音。
