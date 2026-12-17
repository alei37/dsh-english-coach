# 前端主题 / 顶栏导航 / 工作台布局打磨（改动清单）

> 状态：**已实施**（主题 / 顶栏 / 布局；验收见 §5）。后端 `lib/*.js` 与 API 契约不改动；只改 `src/client/parts/*`、`src/client/views/*`、`client.js`（构建产物）与文档。
> 验收：每次改动后跑 `node scripts/build-client.mjs`、`node scripts/verify-client.mjs --strict`、`node scripts/test-host.mjs`，全绿才算完成。

## 1. 改动清单

| 范围 | 文件 | 改动 |
| --- | --- | --- |
| 主题令牌 | `parts/10-shared.js` | 把 `--ec-*` 语义变量收口为唯一来源；新增浅色 / 深色两套变量（含四层暗面、状态色、阴影、滚动条、输入框、浮层、遮罩、高亮）；基础规则（tab/card/btn/option/modal/toast/progress）全部改走 `--ec-*`，去掉 `#fff`/`#f2f4f7` 等硬编码 |
| 组件适配 | `parts/40-ui.js` | 删除与 10-shared 重复的令牌块与 `[data-appearance]` 调色板（收口到 10-shared）；修 Segmented / Toggle / 输入框 / 下拉框 / 原生 audio / 滚动条 / Modal / 查词浮层 / Tab 徽章 / 主按钮与进度条渐变；深色下不再混 `#000`/`#fff` |
| 外壳 | `parts/50-app.js` | 外观默认 `system`（已有手动选择保留）；`isHostDark()` 同时看 `matchMedia` + `html/body` 的 `data-ds-dark-theme` / `data-theme=dark` / `.dark`，并监听变化实时切换；顶栏按 `examTrack` 显示六级/雅思/双轨文案与目标分、最近考试倒计时；设置齿轮移入顶栏；三态按钮带明确 tooltip；Tab 栏缩为 9 个并分组、左右溢出渐变、滚轮横滚 |
| 设置页 | `views/80-settings.js` | 新增「外观主题」分段选择器（跟随系统 / 浅色 / 深色），与顶栏共享状态、即时生效并写 localStorage |
| 输出工作台 | `parts/47-output.js`、`views/40-writing.js`、`views/50-translation.js`、`views/60-speaking.js` | ≥980px 双栏：左栏固定题干/要点（sticky），右栏作答；批改后左栏原文、右栏四维评分 + 逐句修改 + 同义升格对照；<980px 回落单栏 |
| 词汇聚焦 | `views/10-vocabulary.js` | 复习卡 `max-width: 680px` 居中，正反面字号层级更清晰；拼写逐字符对错高亮走主题变量，深浅色均可读 |
| 总览聚焦 | `views/00-dashboard.js` | 首屏聚焦「今日待办 + 双轨进度」，次要卡片下移/收紧，减少卡片堆砌 |

## 2. 浅色 / 深色 CSS 变量对照表

所有变量挂在 `.ec-root` 上；`[data-appearance="light"]` / `[data-appearance="dark"]` 覆盖。`system` 由 JS 解析成 light/dark 后写 `data-appearance`，CSS 不感知三态。

### 2.1 基础色（背景四层 + 描边）

| 变量 | 浅色 | 深色 | 用途 |
| --- | --- | --- | --- |
| `--ec-bg` | `#f5f7fb` | `#0c1017` | 面板底面 |
| `--ec-surface` | `#ffffff` | `#141923` | 卡片 / 一级容器 |
| `--ec-surface-2` | `#eef2f8` | `#1b2230` | 二级容器 / 输入框底 / Segmented 槽 |
| `--ec-surface-3` | `#f7f9fd` | `#202838` | 浮层内部的次级块 |
| `--ec-overlay` | `#ffffff` | `#202838` | Modal / 查词卡 / Toast 浮层 |
| `--ec-border` | `#e3e8f1` | `rgba(255,255,255,.08)` | 卡片描边 |
| `--ec-border-strong` | `#cfd7e4` | `rgba(255,255,255,.16)` | 输入框 / 描边强调 |
| `--ec-input-bg` | `#ffffff` | `#1b2230` | input / textarea / select |
| `--ec-mask` | `rgba(9,13,20,.42)` | `rgba(0,0,0,.55)` | Modal 遮罩 |

### 2.2 文字与品牌 / 状态色

| 变量 | 浅色 | 深色 | 说明 |
| --- | --- | --- | --- |
| `--ec-text` | `#182033` | `#e8ecf5` | 主文字 |
| `--ec-text-2` | `#5a6475` | `#a7b1c4` | 次文字 |
| `--ec-text-3` | `#6f7a8c` | `#8b95a8` | 弱文字 / 占位符（≥4.5:1） |
| `--ec-brand` | `#3f5ae8` | `#7c93ff` | 主色（文字/描边/图标） |
| `--ec-brand-contrast` | `#ffffff` | `#0b1020` | 主色填充上的文字 |
| `--ec-brand-soft` | `rgba(63,90,232,.10)` | `rgba(124,147,255,.14)` | 主色淡底 |
| `--ec-brand-strong` | `color-mix(brand 78%, #101528)` | `color-mix(brand 86%, #ffffff)` | 渐变深端 |
| `--ec-ok` / `--ec-ok-contrast` | `#0b7f55` / `#ffffff` | `#34d399` / `#0b1020` | 成功 |
| `--ec-warn` / `--ec-warn-contrast` | `#92600a` / `#ffffff` | `#fbbf24` / `#0b1020` | 警示 |
| `--ec-bad` / `--ec-bad-contrast` | `#d92d36` / `#ffffff` | `#f87171` / `#0b1020` | 错误 |
| `--ec-idle` | `#8a90a0` | `#7c8598` | 未开始 / 中性 |

### 2.3 阴影、渐变与细节

| 变量 | 浅色 | 深色 |
| --- | --- | --- |
| `--ec-shadow-xs` | `0 1px 2px rgba(16,24,40,.05)` | `0 1px 2px rgba(0,0,0,.45)` |
| `--ec-shadow-sm` | `0 1px 2px rgba(16,24,40,.04), 0 10px 28px -20px rgba(16,24,40,.22)` | `0 1px 3px rgba(0,0,0,.45), 0 12px 30px -18px rgba(0,0,0,.55)` |
| `--ec-shadow-md` | `0 2px 6px rgba(16,24,40,.05), 0 20px 46px -24px rgba(16,24,40,.30)` | `0 2px 8px rgba(0,0,0,.45), 0 22px 50px -22px rgba(0,0,0,.60)` |
| `--ec-shadow-lg` | `0 2px 8px rgba(16,24,40,.06), 0 36px 84px -34px rgba(16,24,40,.38)` | `0 4px 14px rgba(0,0,0,.45), 0 40px 90px -30px rgba(0,0,0,.65)` |
| `--ec-scrollbar` | `rgba(24,32,51,.26)` | `rgba(255,255,255,.22)` |
| `--ec-brand-grad` | `linear-gradient(140deg,#6b80ff,var(--ec-brand) 52%,#4a3cff)` | `linear-gradient(140deg,#8ea2ff,var(--ec-brand) 55%,#5a6ee0)` |
| `--ec-logo-grad` | `linear-gradient(140deg,#7b8cff,var(--ec-brand) 52%,#6a4dff)` | `linear-gradient(140deg,#8ea2ff,#667aea 55%,#4d5fc8)` |
| `--ec-progress-grad` | `linear-gradient(90deg,color-mix(brand 55%,#fff),var(--ec-brand))` | `linear-gradient(90deg,#9aacff,var(--ec-brand))` |
| `--ec-inset-highlight` | `rgba(255,255,255,.28)` | `rgba(255,255,255,.10)` |
| `--ec-hl-bg` / `--ec-hl-border` | `rgba(250,204,21,.32)` / `rgba(217,119,6,.45)` | `rgba(251,191,36,.20)` / `rgba(251,191,36,.45)` |
| `--ec-tab-badge-bg` / `--ec-tab-badge-text` | `var(--ec-brand)` / `var(--ec-brand-contrast)` | `var(--ec-brand)` / `var(--ec-brand-contrast)` |

### 2.4 深色关键判定（验收口径）

- 四层暗面阶梯：`#0c1017` → `#141923` → `#1b2230` → `#202838`。
- 卡片 `1px solid rgba(255,255,255,.08)` + 深色投影 `rgba(0,0,0,.45)`。
- 品牌/状态色 `#7c93ff / #34d399 / #fbbf24 / #f87171`，正文与状态文字对底色 ≥ 4.5:1。
- 禁止：Tab 徽章 `color-mix(..., #000)`；主按钮 / 进度条 `color-mix(..., #fff)`；深色下 `<audio>` 仍是浅色控件（`color-scheme: dark`）。

## 3. 实施顺序

1. `10-shared.js` 令牌收口（两套变量 + 基础规则去硬编码）→ `build-client` + `verify-client`。
2. `40-ui.js` 组件与浮层适配（含 audio/scrollbar/Segmented/Toggle/徽章/渐变）→ 同上。
3. `50-app.js` 三态机制 + 顶栏双轨文案 + 设置齿轮 + Tab 分组/溢出/滚轮 → 同上。
4. `80-settings.js` 外观主题分段器（与顶栏共享状态）。
5. 输出工作台双栏（47-output + 三个视图）、词汇聚焦、总览聚焦。
6. 全量：`build-client` + `verify-client --strict` + `test-host`；更新 README / CONTRACT 中主题相关说明。

## 5. 实施结果

- `10-shared.js`：`--ec-*` 两套调色板（浅/深）+ `--dsw-alias-*` 映射；基础组件规则去 `#fff`/`#f2f4f7`/`--dsw-*`。
- `40-ui.js`：删除重复令牌块与旧 `[data-appearance]` 调色板；Segmented / Toggle / 输入框 / 滚动条 / Modal / Toast / 查词浮层 / 主按钮 / 进度条 / 徽章改走令牌；原生 `audio` 跟随 `color-scheme`。
- `50-app.js`：默认 `system` + 实时 `isHostDark`（matchMedia + html/body 的 `data-ds-dark-theme` / `data-theme` / `.dark`）；顶栏三态分段按钮 + 设置齿轮；轨道文案与最近考试倒计时；9 个 Tab 分三组、左右溢出渐变、滚轮横滚。
- `80-settings.js`：「外观主题」分段器，与顶栏共享状态并写 localStorage。
- 其余 views/parts：184 处 `--dsw-alias-*` 统一替换为 `--ec-*`；阅读生词项、跟读提示、拼写高亮等改走主题变量。
- `verify-client.mjs`：新增 13 项主题契约检查（两套调色板、深色四层暗面与品牌/状态色、徽章与主按钮禁止黑/白混合、audio 暗色），共 36 checks。
- 布局：输出三视图 ≥980px 双栏（Lead 定规，subagent 实现）；词汇复习卡 680px 居中；总览首屏聚焦今日待办（subagent 实现）。

## 4. 兼容性

- 已有用户手动选择 `appearance=light|dark` 时保持；无记录时默认 `system`。
- `goto('settings')` 保留：`settings` 从主 Tab 栏移除，但路由 / `renderView` / 键盘导航仍可通过顶栏齿轮到达；刷新后最近 tab 为 settings 也能恢复。
- `data-appearance` 仍只输出 `light|dark`（视图 CSS 不处理 `system`）。