# dsh-english-coach

DSH Web UI 的 CET-6 英语教练插件：左侧栏「英语教练」入口 + 主面板训练台。

## 安装

本插件是 DSH 的 cordis bundle，用 Host 的 `plugin_manager` 安装：

1. 克隆仓库（约 11MB，题库与词库已内置，开箱可用）：

   ```bash
   git clone https://github.com/alei37/dsh-english-coach.git
   ```

2. 在 DSH 会话里调用 `plugin_manager` 的 `install_bundle`，target 填上一步目录的绝对路径；或在 profile 的 cordis 配置里 `insert` 一项 `dsh-english-coach`。
3. 重启 `dsh web`，左侧栏出现「英语教练」。

### 可选：下载本地音频

仓库不包含约 127MB 的考场音频与预生成发音（体积与版权原因），听力页在本地文件缺失时会自动回退在线 CDN。想完全离线：

```bash
node scripts/build-real-listening.mjs   # 27 套真题听力音频 + 题库（约 123MB）
node scripts/build-shadowing-audio.mjs  # 124 句跟读标准发音（约 3.2MB）
```

词库 `data/words.json` 已随仓库提供；需要从 ECDICT 重新生成时运行 `node scripts/build-words.mjs`。

## 功能

> **只保留真题**：练习题目全部来自历年 CET-6 真题（听力 27 套、阅读 27 套 / 82 篇）；早期内置的仿真练习（听力/阅读/写作/翻译/口语/模考）已移除。

- **总览**：六级 + 雅思双倒计时、备考模式徽章（可一键跳设置）、今日任务、连续打卡、能力雷达、最近活动。
- **统计**：学习总览（天数 / 分钟 / 复习量 / 新词量 / 近 7 天真实正确率）、7/30/90 天学习趋势柱状图、词汇掌握分布、技能练习进度、真题训练汇总（真题阅读 / 真题听力）、**输出训练趋势（写作/翻译/口语分项均值，最弱维度排最前）**、**错题复盘（按错因统计、标记攻克、写笔记、跳回重做）**、12 周学习热力图、最近 14 天每日明细。
- **词汇**：ECDICT 离线词库查词（音标 / 释义 / 词频 / 词形变化 / 例句），一键加入生词本；类 SM-2（FSRS-lite）间隔复习队列，四档评分；**拼写/听写模式**（听发音 → 看中文/原句挖空 → 键盘拼写 → 逐字符标红，专攻雅思听力填空与写作拼写）；**背新词时按备考轨道（六级 / 雅思 / 双轨）推荐候选词**，双轨优先六级∩雅思交集高频词，可排除 zk/gk/cet4 基础词。
- **听力**：**真题听力**（公开题库 2019–2025，27 套真实考场音频 + 官方选项），按真实节奏整段播放、25 题按 248.5 分制本地判分、逐题核对与历史最佳；**考试模式**（题干默认不显示，问题在音频中朗读，卷面只留 A–D 选项，可一键显示题干）；交卷复盘带**精听工具栏**（0.75x / 0.9x / 1.0x / 1.25x 倍速、后退/前进 5 秒、A-B 区间循环）；列表可**隐藏「答案存疑」套题**（7 套存在答案差异，默认高亮但可过滤）；CDN / GitHub 双线路加载。
- **阅读**：**真题阅读**（2018–2025 年六级真题，内置 27 套 / 82 篇选词填空、长篇匹配、仔细阅读，离线可用、逐篇判分与历史最佳，成绩存本机）；**每日精读流程**（今日阅读计划：每天 1 篇仔细阅读、每 2 天 1 篇长篇匹配 → 交卷核对 → 一键「精读全文」划词查词，生词连同所在原句进入生词本，复习卡按句背词）；选中任意句子可请求 **AI 长难句精讲**（翻译 + 结构拆解 + 语法点 + **同义替换/学术搭配表，可一键收藏搭配到生词本**）；交卷后的错题自动进入错题本。
- **写作**：双标准批改台。六级作文 15 分制（30 分钟倒计时、内容/结构/语言三维、逐句病句与升格表达）；雅思 Task 1 / Task 2 按 **TR/CC/LR/GRA** 四维 0–9 分（0.5 步长）+ 总分 + **「离 6.5 / 7.0 差在哪」** + 逐句病句 + 6.5→7.0 同义替换/句式升格；题干从**可核验真题题库**选择，也可粘贴任意真题题干。
- **翻译**：六级汉译英 15 分制（30 分钟倒计时），逐句引用译文给出 `suggested` 译法与中文原因、4–8 条更好表达，可与参考译文对比。
- **口语**：六级口语 15 分制（流利/发音/词汇/语法）或雅思 Part 1/2/3（**FC/LR/GRA/P** 四维 + 0–9 总分）；Part 2 带 1 分钟准备 + 2 分钟作答计时；支持浏览器**语音转写**或手输转写稿；批改给中式表达地道改写与 Part 3 追问。批改历史与分项趋势写入本地统计。
- **跟读（影子练习）**：把中英对照演讲稿按句拆开，逐句「听标准发音 → 录音跟读 → 回放自己的录音 → 对比 → 重新录制」，支持 0.8x 慢速、自动标记完成、本地保存进度；**124 句标准发音已提前生成并缓存到本地（约 3.2MB），点开就播、不再等浏览器 TTS**；**支持导入自定义素材**（粘贴英文或 `English || 中文`，一行一句，Host 自动切分，跟读时回退 TTS 朗读）。浏览器支持语音识别时还会给出词级「识别相似度」，不支持也不影响录音。
- **设置**：双轨备考（六级 / 雅思 / 双轨，雅思目标分 0.5 步长 + 雅思考试日期）、六级考试日期、每日目标、推荐时跳过基础词、TTS 语速/音色、数据导出导入与重置。
- **导航**：总览、统计、词汇、听力、阅读、写作、翻译、口语、跟读（9 个主 tab，分三组），设置从顶栏齿轮进入。

## 交互细节

- **划词 / 选句**：在阅读文章、听力原文、范文、翻译原文里选中单词 → 查词卡（音标、释义、加入生词本、AI 详解）；选中整句 → AI 长难句精讲。查词卡可按住标题栏拖动，Esc 关闭。
- **键盘**：Tab 栏支持 ←/→/Home/End 循环切换；词汇复习时空格翻面、1–4 评分、P 朗读当前单词；所有弹窗 Esc 关闭。
- **每日任务提醒**：词汇 tab 上的数字徽章 = 今日待复习 + 可背新词；听力 / 阅读 tab 上的小圆点 = 今天还没练；头部「ⓘ」按钮随时查看快捷键与操作提示；主按钮文案会随今日任务变化（复习 N / 背新词 / 开始学习）。
- **背新词**：复习队列会自动补入词库推荐词（卡片上有「词库推荐」标签），评分后自动进入生词本；一组练完可直接「再背一批新词」，剩余可推荐数量在按钮上可见。
- **AI 等待反馈**：AI 查词 / 长难句精讲请求时显示「已等待 N 秒」，长文本会提示预计耗时。词汇卡的「AI 详解」点击后立即弹出窗口（不再空等），窗口可按住标题栏拖动、可先关闭稍后再看；生成结果按词缓存在本机 30 天，重复打开秒出，也可在窗口里点「重新生成」。
- **输出训练**：写作 / 翻译 / 口语三个 tab 共用一套流程 —— 选题（内置可核验真题题干，或粘贴自选题干）→ 计时作答 → 交卷后 AI 批改 → 历史列表可回看/删除。写作与口语的批改按轨道自动切换六级 15 分制 / 雅思 9 分制；雅思写作会明确列出「离目标分 / 离下一档还差什么」。
- **错题本**：阅读、听力交卷时把错题（题源、题型、你的作答、正确答案）自动写入 `state.mistakes`；统计页「错题复盘」可按 5 类错因（词汇障碍 / 同义替换未识别 / 长难句误解 / 定位偏差 / 粗心）筛选与统计，逐题写笔记、标记已攻克或一键跳回对应题库重做。
- **精听**：听力交卷后出现精听工具栏，变速播放、前后跳 5 秒、标记 A/B 点做区间循环，专攻没听清的定位句。
- **拼写模式**：词汇页「拼写」模式播放发音 + 显示首行释义/原句挖空，键盘输入后逐字符标红；默认即时校对，可切严格模式（判定后才显示对错）。
- **自定义跟读**：跟读页顶部可粘贴素材（一行一句，`English || 中文` 提供中文），Host 负责切分并保存；跟读时标准音优先用预生成 mp3，没有则回退浏览器 TTS。
- **听力考试模式**：听力题默认隐藏题干（卷面只留题号与 A–D 选项），播放音频时在末尾用 TTS 朗读题干，模拟六级考场；题目卡右上「显示题干」按钮可切换并会记住选择。整套听力同样生效（每段音频播完朗读该段题干）；真题听力运行中只显示选项与「问题在音频中朗读」提示，交卷后的解析里可复习题干。
- **真题听力**：听力页「真题听力 · 共 N 套」默认使用**已下载到本地**的题库与音频（`data/listening-audio/`，27 套约 123MB，播放不联网、支持拖动进度），本地文件缺失时可一键切回 CDN / GitHub 线路；真实考场音频（问题在音频中朗读、卷面只有选项），交卷后本地按 248.5 分制判分并逐题核对。
- **真题阅读**：阅读页顶部「真题阅读 · N 篇」进入，可按套浏览、按题型筛选；选词填空先点原文空格再点词、长篇匹配点段落字母、仔细阅读按题选项作答；**进入后自动计时**（右上角实时显示已用时与建议用时：选词填空 8 分钟、长篇匹配 10 分钟、仔细阅读 9 分钟，超时数字变红），交卷后记录本次用时并显示本机最快用时；交卷后本地判分、逐题显示「你的答案 / 正确答案」，最佳成绩存本机（不联网）；**精读页可「召唤 AI 讲解」**——由宿主默认模型返回整体中文翻译、逐句结构/语法解析与关键词，长文章自动分段（每段约 2200 字符）并发调用、结果缓存在本机，可随时重新生成（一篇通常 30–90 秒）。
- **每日阅读计划**：阅读页顶部「真题阅读」卡片直接显示今日任务（仔细阅读每天 1 篇 / 长篇匹配每 2 天 1 篇），一键开始；交卷核对后点「核对完成 · 精读全文」进入精读页，左侧文章逐句阅读、右侧实时汇总「本文生词」；划词/双击单词加入生词本时自动记录**所在原句**，复习时在卡片上带语境出现（完成精读计入「本周精读」）。
- **跟读（鹦鹉学舌）**：跟读页上方是逐句练习卡（当前句英文用大字号显示，可划词查词；【动作提示】会单独标黄，中文可隐藏），下方「全部段落」可折叠展开、点句子跳转。快捷键：←/→ 上一句/下一句、A 播放标准发音、R 开始/停止录音、P 回放我的录音、M 标记完成、Esc 停止。「听标准发音」优先播放预生成在插件本地的 MP3（秒开、0.8x 用播放倍速实现），本地文件缺失时才回退系统朗读；真机需先运行一次 `node scripts/build-shadowing-audio.mjs`。录音只保留在当前页面会话，离开或刷新会丢失；完成进度自动保存。
- **切 tab 记忆**：每个 tab 独立记住滚动位置；最近使用的 tab 在刷新后保留。

## 视觉设计

- **默认跟随系统，可固定浅色 / 深色**：三态「跟随系统 / 浅色 / 深色」在顶栏右侧分段按钮与设置页「外观主题」同步，点击立即生效并写入本机 localStorage；默认 `system`，旧版本手动选过的 light/dark 会保留。面板输出 `<div class="ec-root" data-appearance="light|dark">`（解析后的主题），`system` 会实时跟随 `prefers-color-scheme` 与宿主的 `data-ds-dark-theme` / `data-theme="dark"` / `.dark` 变化，无需刷新。
- **两套主题统一收口到 `--ec-*` 语义变量**：浅色为蓝白调（卡片描边 `#e3e8f1`、正文 `#182033`）；深色为四层暗面（底面 `#0c1017` → 卡片 `#141923` → 输入框 `#1b2230` → 浮层 `#202838`），1px `rgba(255,255,255,.08)` 描边与 `rgba(0,0,0,.45)` 投影，品牌/状态色提亮到 `#7c93ff / #34d399 / #fbbf24 / #f87171`。完整对照表与收口规则见 [`docs/THEME-POLISH.md`](docs/THEME-POLISH.md)。
- **深色细节**：Segmented / Toggle / 输入框 / 下拉框 / 滚动条 / 原生 `<audio>`（`color-scheme: dark`）/ Modal / 查词浮层 / 跟读动作提示 / 阅读生词高亮都随主题适配；激活 Tab 徽章与主按钮渐变不再混 `#000`/`#fff`。
- **顶栏双轨与导航**：按 `profile.examTrack` 显示「六级备考 · 听说读写」「雅思 6.5 备考 · 听说读写」或「六级 + 雅思 6.5 双轨备考」，倒计时取最近一场考试；设置从主 Tab 栏移到顶栏齿轮（主栏 9 个 Tab，分「概览 / 词汇·听力·阅读 / 写作·翻译·口语·跟读」三组，带左右溢出渐变并支持滚轮横滚）。
- **宽屏工作台**：写作 / 翻译 / 口语在 ≥980px 时左栏固定题干（sticky）、右栏作答与批改对照，窄屏回落单栏；词汇复习卡限制 680px 居中，拼写逐字符对错高亮在深浅主题下都清晰。
- **共享层升级**：面板外壳（玻璃质感 header、渐变品牌徽标、倒计时徽章、胶囊 tab、内容居中最大 1200px）、卡片 / 按钮 / 输入 / 标签 / 进度条 / 选项 / 弹窗 / Toast / 划词卡都在 `src/client/parts/40-ui.js` 的视觉刷新 CSS 中统一升级，全部 tab 同步生效。
- **总览 Hero**：问候 + 今日计划 + 4 个今日指标 + 主 CTA + 今日完成度圆环，打开面板先看到「今天该干什么」。

## 数据与隐私

- 学习数据只写入本机 `${DSH_HOME:-~/.dsh}/english-coach/state.json`，不上传；「统计」页读取的是同一份本地学习记录（`/data/export`），不额外收集数据。
- 只有你主动点击 AI 功能（精读讲解、查词详情、批改等）时，相关文本才会发送给 DSH 已配置的默认 AI 模型服务；插件不在后台调用 AI。
- AI 批改调用 DSH 宿主当前默认模型（`ctx.llm`），仅在点击「AI 批改」时发送对应文本。
- 批改请求会自动适配模型能力：优先用最低推理档位；若某个 provider 不接受 `reasoningEffort`（部分组合/免费模型），自动退化为「不传推理档位」重试一次，并记住该模型，后续请求不再多打一轮。
- 词库来自开源 [ECDICT](https://github.com/skywind3000/ECDICT)（MIT），构建脚本 `scripts/build-words.mjs` 生成 `data/words.json`。
- 练习题目只保留历年真题；生成类仿真材料已从插件中移除（相关数据文件保留为空集合，接口兼容）。
- 「真题听力」题库与音频在构建期用 `scripts/build-real-listening.mjs` 从公开 GitHub 仓库 [astrbot_plugin_cet6](https://github.com/202704948-design/astrbot_plugin_cet6)（AGPL-3.0，用户本人参与贡献）下载到插件本地（`data/listening-audio/`，约 130MB），由 Host 本地路由提供，播放不依赖外网。题目与音频版权归原权利人，本项目仅作个人学习与研究使用，仓库不随附这些音频；本地文件缺失时会自动回退在线线路。
- 「真题阅读」题库在构建期解析为 `data/real-reading.json`，由 Host 按需提供（`/english-coach/api/data/real-reading`，带 ETag），不进 client bundle；练习成绩写入 Host 的 `state.json.realPractice`。
- 「写作 / 翻译 / 口语」的题干来自 `data/open-prompts.json`：只收录能联网核验的历年真题题干（每条带 `source` 链接与 `verified: true`），逐条人工/联网核对后加入；**不收录无法核验或 AI 编造的题目**，题库不可用时界面允许直接粘贴自选题干。批改历史写入 `state.json.output`（每类保留最近 30 条），错题写入 `state.mistakes`，自定义跟读素材写入 `state.shadowingCustom`，都只在本机。
- 「跟读」稿件来自本机 `data/shadowing-source.md`（用户提供的演讲稿），构建期解析为 `data/shadowing.json`，由 Host 按需提供；**标准发音在构建期用 Google Translate TTS 逐句预生成一次**，mp3 存 `data/listening-audio/sh-*.mp3`（124 句约 3.2MB），由插件本地媒体路由提供，不依赖浏览器 TTS、也不联网。这些 mp3 不进仓库，可用 `node scripts/build-shadowing-audio.mjs` 重新生成。录音只在浏览器当前页面会话中，不上传、不落盘；完成进度写入 Host 的 `state.json.realPractice.shadowing`。
- 「单词发音」首次朗读时由 Host 抓取一段短 mp3（有道/Google TTS 公开接口，仅取发音、不发送学习数据）并缓存在本机 `${DSH_HOME:-~/.dsh}/english-coach/word-audio/<word>.mp3`；之后离线秒开（队列内前 6 个词会提前预热）。抓取失败时自动回退浏览器朗读。只缓存实际复习/查过的词。

## 开发

```bash
node scripts/build-words.mjs      # 下载 ECDICT 并生成 data/words.json（一次性）
node scripts/build-real-listening.mjs # 下载真题听力题库 + 27 个音频到 data/listening-audio/（一次性，音频约 123MB）
node scripts/build-shadowing.mjs    # 从 data/shadowing-source.md 解析跟读逐句数据（生成 data/shadowing.json）
node scripts/build-shadowing-audio.mjs # 为跟读每句预生成标准发音 mp3（data/listening-audio/sh-*.mp3 + data/shadowing-audio.json）
node scripts/build-client.mjs     # 由 src/client/parts/*.js + views/*.js 拼装 client.js
node scripts/validate-content.mjs # 校验 data/*.json 练习题结构
node scripts/test-host.mjs        # Host 半（store/srs/content/ai/routes/tools）离线单测
node scripts/verify-client.mjs    # 离线校验 client.js 的 slot/locale/主题/渲染（--strict 严格模式；主题契约见 docs/THEME-POLISH.md）
node scripts/smoke.mjs            # 对「已安装且正在运行」的插件跑 HTTP API 冒烟
                                  #   --no-ai 跳过 AI 调用；--write 额外跑写操作（会写入学习数据）
```

安装：用 DSH `plugin_manager` 的 `install_bundle`，target 为本目录绝对路径。

### 真题开放题库 `data/open-prompts.json`

输出训练台的题干来源。结构：`{ version, updatedAt, note, items: [...] }`，每条
`{ id, exam:'cet6'|'ielts', kind:'writing'|'translation'|'speaking', subtype, year, month, set, title, titleEn, prompt, promptCn, sourceCn, referenceEn, minutes, minWords, maxWords, targetBand, parts, source, verified }`。
Host 读取时只放行合法 `exam/kind`、非空 `prompt`、去重后的 `id`（见
`lib/routes.js` 的 `normalizeOpenPrompts`）；前端通过
`GET /english-coach/api/data/open-prompts?exam=&kind=` 读取。新增题目前请先核对来源并填 `source`，无法核验的不要写入。

### 背新词的数据来源

- 新版宿主：`/review/queue` 会从 ECDICT 按词频补满每日新词配额（纯 CET-6 优先），评分后自动加入生词本。
- 旧版宿主 / 宿主尚未重启时：前端用内置 CET-6 兜底词表（48 个高频词，可换一批）先开始背，评分同样入本；重启 dsh web 后自动切换为服务端推荐。

### 听力答案的来源与可信度

真题听力有两个互相独立的答案来源：题库自带的答案，以及另一份公开答案库（`Drhm1224/cet6-all-in-one`，经 `dsh-cet6-tutor` 的整理）。插件在构建期把两者合并成一份清单（`data/listening-answers.json`）：

- 优先使用**与卷面选项同源**的题库答案（唯一能保证「你选的字母」和「正确答案」出自同一份数据）；
- 题库自带的答案字母损坏时（上游已知 3 套共 30 个 E–O 垃圾字母）改用另一份答案库；
- 两份不一致的套次在列表里标「答案存疑」，成绩仅作参考。

27 套中有 7 套存在答案差异（共 101 题），其余 20 套（2019–2022 等）只有题库自带的答案可用。

### 数据元数据审计

四份真题/跟读数据的完整性审计结果、修复方式与已知限制见 [`docs/DATA-AUDIT.md`](docs/DATA-AUDIT.md)；体检脚本：`node scripts/validate-real-data.mjs`、`node scripts/validate-content.mjs`。

### 真题听力数据源

- 题库：`listening_questions_v3.json`（27 套，2019–2025，含 25 题答案与选项）；音频：`CET-6听力/*.mp3`（每套约 4.5–5MB）。
- **本地优先**：运行一次 `node scripts/build-real-listening.mjs` 会把题库与 27 个音频文件下载到 `data/listening-bank.json` 与 `data/listening-audio/`（音频约 123MB）；题库由 Host 按需返回（不内联进 `client.js`），音频由 Host 通过 `/english-coach/api/media/listening/<file>` 以 HTTP Range 提供 ⇒ 播放不再依赖外网，且可拖进度。
- 在线兜底：若本地音频缺失（未下载/被删），播放器会提示并自动回退到 jsDelivr CDN；听力页仍可手动切换 `本地音频 / CDN 线路 / GitHub 直连`。
- 判分：本地按六级听力权重计算 —— 第 1–15 题每题 7.1 分、第 16–25 题每题 14.2 分，满分 248.5；成绩与最佳记录写入 Host 的 `state.json.realPractice.listening`。
- 真题没有逐句稿，因此听力模式为「整段听 + 做题 + 查单词（在交卷后的解析/阅读精读里查）+ 逐题核对」。

### 真题阅读数据源
- 数据：`CET6_Perfect_Verified.json`（23 套 / 96 篇 Section 内容）与 `CET6_Answer.json`（44 套答案），构建期由 `scripts/build-real-reading.mjs` 解析为 `data/real-reading.json`，由 Host 按需返回（`ETag` + 内存缓存），不进 client bundle。
- 覆盖：27 套 / **82 篇**（选词填空 20、长篇匹配 18、仔细阅读 44）；因原始 docx 抽取缺节，个别套题只含部分题型；`2023_03` 套无答案已跳过。
- 判分：选词填空 10×3.55（满分 35.5）、长篇匹配 10×7.1（71）、仔细阅读 5×14.2（71），按六级阅读 248.5 分制折算；最佳成绩写入 Host 的 `state.json.realPractice.reading`。
- 听力答案校正：构建脚本从 [dsh-cet6-tutor](https://github.com/alei37/dsh-cet6-tutor) 的 `src/host.js` 提取 Drhm1224 权威答案（14 套 2023_06–2025_12），真题听力判分优先使用。
- 重新生成：`node scripts/build-real-reading.mjs`（加 `--force` 忽略缓存）。

### 安全与代码评审

- 所有写接口（POST）做同源 / CSRF 校验（Origin / Sec-Fetch-Site / Content-Type），避免任意网页触发清空、导入或 AI 调用。
- 词条 key 拒绝 `__proto__` / `constructor` / `prototype`，防止原型污染；状态写盘为 tmp + rename 原子写。
- 最近一次 5 路只读代码评审（Host 静态、Host live/契约、Client A/B、包清单/脚本/文档）的结论、修复清单与已知限制见 [`docs/CODE-REVIEW.md`](docs/CODE-REVIEW.md)。

## 许可

- 本仓库代码以 [GNU AGPL-3.0](LICENSE) 发布。
- 真题题库、阅读数据整理自 [astrbot_plugin_cet6](https://github.com/202704948-design/astrbot_plugin_cet6)（AGPL-3.0），听力答案校正参考 [dsh-cet6-tutor](https://github.com/alei37/dsh-cet6-tutor)（AGPL-3.0）。题目与考场音频的版权归原权利人（CET-6 考试机构等），本项目不主张对其拥有权利，仅用于个人学习与研究；若权利人认为分发不当，请开 issue 联系删除。
- 词库来自 [ECDICT](https://github.com/skywind3000/ECDICT)（MIT）。
