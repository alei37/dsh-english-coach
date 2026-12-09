# dsh-english-coach 稳定性评审报告（第二轮）

- 日期：2026-11-25
- 触发：用户 `你再进行一个code review，让各个功能都可以稳定运行`
- 方式：6 路并行只读审查（Host 运行时 / 总览统计词汇 / 听力阅读 / 跟读设置 / 共享层与脚本 / Live 端到端）+ Lead 修复与全量复验
- 已收到报告：task-21（Host）、task-22（总览/统计/词汇）、task-24（跟读/设置）、task-25（共享层/脚本）；task-23、task-26 的审查进程异常退出未产出报告，其范围已由 Lead 自查覆盖。

## 1. 本轮修复的 P0（会导致数据丢失或功能永久卡死）

| 位置 | 问题 | 修法 |
| --- | --- | --- |
| `src/client/views/65-shadowing.js` 跟读录音 | 麦克风授权被拒/取消后 `recordingUnitRef` 卡死，界面永远显示「正在录音」，之后点录音直接 return，直到切 tab 才恢复 | 引入 `recordSeqRef` 代次令牌；授权失败/放弃时无条件清 ref + 复位提示；Esc/切句/再点均视为取消 pending |
| `src/client/views/80-settings.js` 数据导入 | 导入任意 JSON（`{}`）经宿主 normalizeState 后清空全部学习数据，仍提示「导入成功」 | 导入前校验 state 至少含 words/days/profile/settings 之一且 version=1；空备份用 danger 文案额外确认；文件 >2MB 拒绝 |

## 2. 本轮修复的 P1

| 位置 | 问题 | 修法 |
| --- | --- | --- |
| `src/client/parts/45-speech.js` | 60ms 延迟 start 不被 stop 清理、start 不校验 token → 点停止后仍开口；watchdog 卡 speaking=true 时 Promise 不结束 | 模块级 `pendingStartTimer`，stop 时清除；speak 用 `myToken` 全程校验；watchdog 改绝对计时无条件结算 |
| `lib/store.js` | state.json 读失败（EACCES/EIO）直接落默认状态且不备份，后续 persist 覆盖真实数据 | 读失败先 backupCorrupt 并置 readOnly，save() 抛错拒绝写入 |
| `lib/ai.js` | 429 限流（failure.code=RATE_LIMIT）被当 AI_FAILED 立即重试翻倍请求、写 10 分钟 effort 负缓存、只映射 502 | 新增 `AI_RATE_LIMITED`（HTTP 429），限流不重试、不污染负缓存；错误文案提示稍后重试/换模型 |
| `65-shadowing.js` 播放链 | 标准音/回放链无 generation token，连点会本地音+TTS 同时朗读、切句后旧句朗读 | `playSeqRef` 代次令牌，onended/onerror/catch 全校验；录音时禁用播放按钮 |
| `80-settings.js` 草稿 | 导入/重置后未保存草稿 clobber 服务器新设置 | 成功后清 touchedRef 并用新 props 重置草稿；导入本机快照先清空再恢复 |
| `10-vocabulary.js` AI 弹窗 | 关闭后迟到的 API 回包重新打开弹窗并锁住键盘 | `aiRequestSeqRef` + 卸载守卫；onClose 递增令牌丢弃迟到响应 |
| `00-dashboard.js` 能力雷达 | `useMemo(...,[])` 只在挂载读 localStorage，刷新后不更新 | 加 `radarNonce`，刷新按钮同时触发重算 |
| `lib/routes.js` / 测试 | 新增跟读 tab 后宿主 DEFAULT_TABS 仍 6 个，smoke/verify 断言 6 tab | DEFAULT_TABS 补 shadowing（7 个）；smoke/verify 断言同步为 7 |
| `package.json` | files 未含 `data/listening-audio`，打包安装后标准音/听力 404 | files 增 `data/listening-audio` |

## 3. 已知限制（未修，A/B 取舍）

- 构建脚本多产物直接写盘，理论上存在半写状态（数据新、client part 旧）；实际均由同一维护者串行执行，未接入 atomic rename。
- Host 侧 P2：writeAtomic 无 fsync、无多实例锁、cleanup 未 await flush、词音 accept-ranges 但无 Range、媒体 416 未带 Content-Range；均为失败路径/极端场景，不影响正常运行。
- 生词本状态筛选只过滤当前 server page；日明细真题次数按篇累加而非按 attempt 加权。
- AI 批改受上游免费模型 429 限流时，客户端会显示明确「AI 调用被限流」提示，建议更换默认模型或稍后重试。

## 4. 复验结果（全部通过）

- `node scripts/test-host.mjs` → **51/51**
- `node scripts/build-client.mjs` → client.js 1236.9 KiB（11 parts + 7 views），node --check ok
- `node scripts/verify-client.mjs --strict` → **24 checks / 0 warning(s)**
- `node scripts/validate-content.mjs` → ✅ realPapers:27 realSections:82 shadowingSentences:124 等
- 所有改动文件 node --check 通过。

> 宿主侧本次改动（store/ai/routes）需重启一次 dsh web 生效；客户端改动强刷页面即可（设置→关于可查看「前端构建」时间确认版本）。
