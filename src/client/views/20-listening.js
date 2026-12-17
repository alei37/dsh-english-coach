// ===== ListeningView：听力训练（列表 → 播放 → 作答 → 逐题解析） =====
// 本文件会被 scripts/build-client.mjs 拼进 Client 的单一 factory 闭包：
// 禁止 import/export/JSX/require/第三方库/顶层 await；顶层只允许声明与
// CSS_CHUNKS.push；其它顶层标识符一律带 Listening 前缀，避免与别的视图撞名。
// 网络只走 props.api；语音只走 Speech.*；本地偏好只走 readLocal/writeLocal。

CSS_CHUNKS.push(`
.ec-listening-line {
  border-radius: 8px;
  padding: 4px 6px;
  margin: 0 -6px;
  cursor: pointer;
  transition: background .15s, color .15s;
}
.ec-listening-line:hover { background: color-mix(in srgb, var(--ec-surface-2) 72%, transparent); }
.ec-listening-line[data-active="true"] {
  background: color-mix(in srgb, var(--ec-brand) 12%, transparent);
}
.ec-listening-line[data-active="true"] .ec-script-text {
  color: var(--ec-brand);
  font-weight: 560;
}
.ec-listening-line[data-active="true"] .ec-speaker { color: var(--ec-brand); }
.ec-listening-now {
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--ec-surface-2);
  color: var(--ec-text-2);
  font-size: 12.5px;
  line-height: 1.6;
}
.ec-listening-translation {
  border-top: 1px dashed var(--ec-border);
  margin-top: 10px;
  padding-top: 10px;
}
.ec-listening-explanation {
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--ec-surface-2);
  color: var(--ec-text-2);
  font-size: 12.5px;
  line-height: 1.65;
}
.ec-listening-score {
  font-size: 30px;
  font-weight: 720;
  letter-spacing: -.6px;
  line-height: 1.1;
}
.ec-dictation-answer {
  margin-top: 10px;
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid var(--ec-border);
  background: var(--ec-surface);
}
.ec-dictation-ok { border-color: color-mix(in srgb, var(--ec-ok) 45%, transparent); }
.ec-dictation-bad { border-color: color-mix(in srgb, var(--ec-warn) 45%, transparent); }
.ec-dictation-text {
  margin-top: 4px;
  font-size: 13.5px;
  line-height: 1.7;
  color: var(--ec-text);
}
`);

CSS_CHUNKS.push(`
.ec-listening-paper-entry {
  border: 1px solid color-mix(in srgb, var(--ec-brand) 20%, transparent);
  background: linear-gradient(135deg, color-mix(in srgb, var(--ec-brand) 6%, transparent), transparent 62%);
}
.ec-listening-paper-head { position: sticky; top: 0; z-index: 6; }
.ec-listening-paper-q {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed var(--ec-border);
}
.ec-listening-paper-review {
  padding: 10px 0;
  border-top: 1px dashed var(--ec-border);
}
.ec-listening-paper-review:first-child { border-top: 0; }
`);

// ---------------------------------------------------------------------------
// 真题听力（公开题库：202704948-design/astrbot_plugin_cet6）
// ---------------------------------------------------------------------------

const ListeningRealMediaBase = '/english-coach/api/media/listening/';

const ListeningRealPaperSources = [
  {
    id: 'local',
    label: L('本地音频', 'Local'),
    bank: null,
    audioBase: ListeningRealMediaBase,
  },
  {
    id: 'jsdelivr',
    label: L('CDN 线路', 'CDN'),
    bank: 'https://cdn.jsdelivr.net/gh/202704948-design/astrbot_plugin_cet6@master/listening_questions_v3.json',
    audioBase: 'https://cdn.jsdelivr.net/gh/202704948-design/astrbot_plugin_cet6@master/CET-6%E5%90%AC%E5%8A%9B/',
  },
  {
    id: 'github',
    label: L('GitHub 直连', 'GitHub'),
    bank: 'https://raw.githubusercontent.com/202704948-design/astrbot_plugin_cet6/master/listening_questions_v3.json',
    audioBase: 'https://raw.githubusercontent.com/202704948-design/astrbot_plugin_cet6/master/CET-6%E5%90%AC%E5%8A%9B/',
  },
];

function ListeningRealPaperSource(id) {
  return ListeningRealPaperSources.find((source) => source.id === id) || ListeningRealPaperSources[0];
}

/** Bank loaded on demand from the Host (`/data/listening-bank`). */
function ListeningRealEmbeddedBank() {
  return RealDataGet('listening');
}

/** Paper ids of a listening bank (skips metadata keys such as `_meta`). */
function ListeningRealBankPaperIds(bank) {
  if (!bank || typeof bank !== 'object') return [];
  if (Array.isArray(bank.papers)) return bank.papers.map((paper) => String(paper && paper.id ? paper.id : '')).filter(Boolean);
  return Object.keys(bank).filter((key) => key.charAt(0) !== '_');
}

function ListeningRealBankPaperCount(bank) {
  const source = bank || RealDataGet('listening');
  return ListeningRealBankPaperIds(source).length;
}

function ListeningRealPaperTitle(paper) {
  const meta = paper && paper.meta ? paper.meta : {};
  const year = Number(meta.year) || 0;
  const month = Number(meta.month) || 0;
  const setNumber = Number(meta.set_num) || 0;
  if (year && month) return String(year) + ' 年 ' + String(month) + ' 月 · 第 ' + String(setNumber || 1) + ' 套';
  return L('CET-6 听力真题', 'CET-6 listening paper');
}

function ListeningRealPaperAudioUrl(sourceId, fileName) {
  const source = ListeningRealPaperSource(sourceId);
  const name = String(fileName || '').trim();
  if (!name) return '';
  return source.audioBase + encodeURIComponent(name);
}

function ListeningRealPaperWeight(questionNumber) {
  return Number(questionNumber) >= 16 ? 14.2 : 7.1;
}

function ListeningRealPaperOptions(question) {
  const raw = (question && question.options) || {};
  return ['A', 'B', 'C', 'D']
    .map((key) => ({ key, text: raw[key] === undefined || raw[key] === null ? '' : String(raw[key]) }))
    .filter((option) => option.text);
}

function ListeningRealPaperOrderedQuestions(section) {
  const questions = section && Array.isArray(section.questions) ? section.questions.slice() : [];
  return questions.sort((left, right) => (Number(left.q_num) || 0) - (Number(right.q_num) || 0));
}

const ListeningRealProgressPrefix = 'real-paper-progress:';
const ListeningRealProgressMaxAge = 24 * 60 * 60 * 1000;
const ListeningRealDailyKey = 'daily-real-listening';

function ListeningRealProgressRead(paperId) {
  try {
    const saved = readLocal(ListeningRealProgressPrefix + paperId, null);
    if (!saved || typeof saved !== 'object') return null;
    if (String(saved.paperId || '') !== String(paperId)) return null;
    if (Date.now() - (Number(saved.at) || 0) > ListeningRealProgressMaxAge) {
      ListeningRealProgressClear(paperId);
      return null;
    }
    return saved;
  } catch (error) {
    return null;
  }
}

function ListeningRealProgressWrite(paperId, answers, startedAt) {
  try {
    writeLocal(ListeningRealProgressPrefix + paperId, {
      paperId: String(paperId),
      answers: answers && typeof answers === 'object' ? answers : {},
      startedAt: Number(startedAt) || Date.now(),
      at: Date.now(),
    });
  } catch (error) {
    // ignore storage errors
  }
}

function ListeningRealProgressClear(paperId) {
  try {
    writeLocal(ListeningRealProgressPrefix + paperId, null);
  } catch (error) {
    // ignore storage errors
  }
}

/** Pick one paper per day (deterministic rotation) and report whether it is done today. */
function ListeningRealDailyPaper(bank, history) {
  const ids = Object.keys(bank || {}).sort().reverse();
  if (!ids.length) return null;
  const today = ymd(new Date());
  let saved = null;
  try {
    saved = readLocal(ListeningRealDailyKey, null);
  } catch (error) {
    saved = null;
  }
  let paperId = saved && saved.date === today && ids.indexOf(String(saved.paperId)) >= 0 ? String(saved.paperId) : '';
  if (!paperId) {
    const dayIndex = Math.floor(Date.now() / 86400000) % ids.length;
    paperId = ids[dayIndex];
    try {
      writeLocal(ListeningRealDailyKey, { date: today, paperId });
    } catch (error) {
      // ignore storage errors
    }
  }
  const record = history && history[paperId] ? history[paperId] : null;
  const done = Boolean(record && record.at && ymd(new Date(Number(record.at))) === today);
  return { paperId, done, title: ListeningRealPaperTitle(bank[paperId]) };
}

/** Past-paper history now lives in the Host state; the client only mirrors it. */
function ListeningRealHistoryRead() {
  return RealPracticeListeningHistory();
}

/** Authoritative listening answers (Drhm1224/cet6-all-in-one), falling back to the bank. */
function ListeningRealAnswerMeta(paperId) {
  const manifest = RealDataGet('answers');
  if (!manifest || !manifest.papers) return null;
  return manifest.papers[String(paperId)] || null;
}

function ListeningRealAnswerKey(paperId, paper) {
  // The merged manifest is authoritative: it prefers answer keys that come from the
  // very same bank as the shown options and records where the key came from.
  const entry = ListeningRealAnswerMeta(paperId);
  if (entry && entry.answers && Object.keys(entry.answers).length) return entry.answers;
  const overridePayload = RealDataGet('overrides');
  const overrides = overridePayload && overridePayload.answers ? overridePayload.answers : null;
  const override = overrides && paperId ? overrides[String(paperId)] : null;
  if (override && typeof override === 'object' && Object.keys(override).length) return override;
  return (paper && paper.answers) || {};
}

/** One-line summary of how many papers have a verified / disputed answer key. */
function ListeningRealAnswerSummary() {
  const manifest = RealDataGet('answers');
  if (!manifest || !manifest.papers) return null;
  const entries = Object.values(manifest.papers).filter(Boolean);
  const disputed = entries.filter((entry) => entry.confidence && entry.confidence !== 'ok').length;
  const verified = entries.length - disputed;
  return h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 6 } },
    L(`答案来源：${verified} 套已校验`, `${verified} papers verified`),
    disputed > 0
      ? h('span', { style: { color: 'var(--ec-warn)' } },
        L(` · ${disputed} 套答案存疑（两份公开答案库不一致，成绩仅作参考）`, ` · ${disputed} papers have disputed answers (score is indicative only)`))
      : null);
}

/** Small provenance badge so the learner knows how trustworthy the key is. */
function ListeningRealAnswerBadge(paperId) {
  const entry = ListeningRealAnswerMeta(paperId);
  if (!entry) return null;
  if (entry.confidence === 'ok') {
    return h(Pill, { tone: 'ok', title: L('答案与所展示选项同源，已校验', 'Answers verified against the shown options') }, L('答案已校验', 'Verified'));
  }
  if (entry.confidence === 'conflicting') {
    return h(Pill, { tone: 'warn', title: L('题库答案与另一份答案库存在差异，判分结果仅供参考', 'The two answer sources disagree; treat the score as indicative') }, L(`答案存疑 · ${entry.conflictCount} 题`, `Disputed · ${entry.conflictCount}`));
  }
  return h(Pill, { tone: 'warn', title: L('题库自带的答案字母损坏，已改用外部答案库', 'The bank answer key is corrupted; an external answer key is used') }, L('答案存疑 · 外部答案库', 'Disputed · external key'));
}

CSS_CHUNKS.push(`
  .ec-listening-daily-words { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .ec-listening-real-error { margin-top: 8px; color: var(--ec-bad); font-size: 12px; line-height: 1.6; }
  .ec-listening-real-audio { width: 100%; margin-top: 12px; }
  .ec-listening-drill { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 10px; }
  .ec-listening-shadow-text { margin-top: 10px; padding: 10px 12px; border-radius: 10px; background: var(--ec-surface-2); font-size: 13.5px; line-height: 1.75; }
  .ec-listening-lookup-results { margin-top: 10px; display: flex; flex-direction: column; gap: 8px; }
  .ec-listening-daily-done { display: inline-flex; align-items: center; gap: 6px; color: var(--ec-ok); font-size: 12.5px; }
`);

// 键盘提示条 + ≤720px 窄屏：只使用 --ec-* 主题变量。
CSS_CHUNKS.push(`
  .ec-listening-practice-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 10px; }
  .ec-listening-keys { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; margin-top: 8px; }
  .ec-listening-key { display: inline-flex; align-items: center; gap: 5px; min-width: 0; }
  .ec-listening-key .ec-kbd { font-size: 10.5px; line-height: 1.5; }
  .ec-listening-key-label { font-size: 11.5px; color: var(--ec-text-3); }
  @media (max-width: 720px) {
    .ec-listening-real-audio { width: 100%; max-width: 100%; }
    .ec-listening-drill { flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .ec-listening-practice-tools { gap: 6px; }
    .ec-listening-practice-head { flex-direction: column; align-items: stretch; gap: 8px; }
    .ec-listening-practice-head > div { width: 100%; min-width: 0; }
    .ec-listening-practice-head .ec-row { gap: 6px; }
    .ec-listening-paper-q { margin-top: 10px; padding-top: 8px; }
    .ec-listening-keys { gap: 4px 8px; margin-top: 6px; }
    .ec-listening-daily-words { gap: 4px; }
    .ec-listening-drill,
    .ec-listening-practice-tools,
    .ec-listening-keys,
    .ec-listening-paper-q { min-width: 0; max-width: 100%; overflow-wrap: anywhere; }
  }
`);

// ---------------------------------------------------------------------------
// ListeningView
// ---------------------------------------------------------------------------

function ListeningView(props) {
  const settings = props.settings || {};
  const reload = props.reload || (() => {});
  const realSummary = props.realSummary || {};
  const mountedRef = React.useRef(true);

  const [showStems, setShowStems] = React.useState(() => {
    try {
      return readLocal('listening-show-stems', false) === true;
    } catch (error) {
      return false;
    }
  });
  const toggleStems = React.useCallback(() => {
    setShowStems((previous) => {
      const next = !previous;
      writeLocal('listening-show-stems', next);
      return next;
    });
  }, []);

  const [realSource, setRealSource] = React.useState(() => {
    try {
      return ListeningRealPaperSource(readLocal('real-paper-source', 'local')).id;
    } catch {
      return ListeningRealPaperSources[0].id;
    }
  });
  const [real, setReal] = React.useState(null);
  const [realConfirm, setRealConfirm] = React.useState(null);
  const [hideConflicting, setHideConflicting] = React.useState(false);
  const RATE_STEPS = [0.75, 0.9, 1, 1.25];
  const [drill, setDrill] = React.useState({ rate: 1, a: null, b: null, looping: false });
  const [practiceRate, setPracticeRate] = React.useState(1);
  const drillAudioRef = React.useRef(null);
  const practiceAudioRef = React.useRef(null);
  const realClock = useNow(1000, Boolean(real && real.status === 'running'));

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const renderRealEntry = () => {
    const realBankCount = Number(realSummary.listeningPapers) || ListeningRealBankPaperCount(null);
    const realDone = Object.keys(ListeningRealHistoryRead()).length;
    return h('div', null,
      h(SectionHead, {
        first: true,
        title: L('真题听力', 'Past CET-6 listening'),
        desc: L('练习内容只保留历年真题：真实考场音频 + 官方选项，25 题按 248.5 分计。', 'Only past papers: real exam audio + official options, 25 questions, 248.5 pts.'),
      }),
      h(Card, {
        className: 'ec-listening-real-entry',
        title: L(`真题听力 · 共 ${realBankCount} 套`, `Past CET-6 listening · ${realBankCount} papers`),
        subtitle: L('公开题库 astrbot_plugin_cet6：真实考场音频 + 官方选项；题库按需从本地 Host 加载。', 'Public astrbot_plugin_cet6 bank: real exam audio + official options, loaded on demand from the local Host.'),
        right: h(Btn, {
          variant: 'primary',
          icon: 'external',
          disabled: Boolean(real && real.status === 'loading'),
          onClick: loadRealPapers,
        }, real && real.status === 'loading' ? L('加载中…', 'Loading…') : L('打开真题听力', 'Open past papers')),
      },
        h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
          h('span', { className: 'ec-small ec-muted' }, L('音频线路', 'Audio source')),
          h(Segmented, {
            options: ListeningRealPaperSources.map((source) => ({ value: source.id, label: source.label })),
            value: realSource,
            onChange: changeRealSource,
            size: 'sm',
          }),
          realDone > 0 ? h(Pill, { tone: 'ok' }, L('已做 ', 'Done ') + String(realDone) + ' ' + L('套', 'papers')) : null,
        ),
        real && real.error
          ? h('div', { className: 'ec-listening-real-error' }, L('加载失败：', 'Load failed: ') + String(real.error))
          : null,
        h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 6 } },
          L('说明：题目全部来自历年真题；音频需先运行 node scripts/build-real-listening.mjs 下载到 data/listening-audio（约 123MB），缺失时会回退在线 CDN。', 'All items are past papers; run scripts/build-real-listening.mjs once to store audio locally (~123MB). Missing files fall back to the CDN.')),
        h('div', { style: { marginTop: 6 } }, ListeningRealAnswerSummary()),
      ),
    );
  };

  const changeRealSource = (next, persist) => {
    const source = ListeningRealPaperSource(next);
    setRealSource(source.id);
    if (persist !== false) {
      try {
        writeLocal('real-paper-source', source.id);
      } catch {
        // ignore storage errors
      }
    }
    setReal((previous) => (previous && previous.bank ? Object.assign({}, previous, { line: source.id, error: null }) : previous));
  };

  const loadRealPapers = async () => {
    setReal({ status: 'loading', line: realSource, bank: null, error: null });
    try {
      let bank = null;
      if (realSource === 'local') {
        await Promise.all([RealDataLoad('listening'), RealDataLoad('answers'), RealDataLoad('overrides')]);
        bank = RealDataGet('listening');
      } else {
        const response = await fetch(ListeningRealPaperSource(realSource).bank, { cache: 'force-cache' });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        bank = await response.json();
      }
      if (!bank || typeof bank !== 'object' || Array.isArray(bank) || Object.keys(bank).length === 0) {
        throw new Error(L('题库返回为空', 'Empty paper bank'));
      }
      if (!mountedRef.current) return;
      setReal({ status: 'list', line: realSource, bank, error: null });
      toast(L('已加载 ' + Object.keys(bank).length + ' 套真题听力。', 'Loaded ' + Object.keys(bank).length + ' past papers.'), 'success');
    } catch (error) {
      if (!mountedRef.current) return;
      setReal({ status: 'idle', line: realSource, bank: null, error: describeError(error) });
      toast(L('真题库加载失败（网络或页面安全策略拦截）。可切换线路重试。', 'Failed to load papers (network or security policy). Try another source.'), 'error');
    }
  };

  const realExit = () => {
    const current = real;
    if (current && current.status === 'running') {
      ListeningRealProgressWrite(current.paperId, current.answers || {}, current.startedAt);
    }
    setRealConfirm(null);
    setReal(null);
  };

  const realStart = (paperId) => {
    const store = real;
    const bank = store && store.bank;
    const paper = bank && bank[paperId];
    if (!paper) return;
    const saved = ListeningRealProgressRead(paperId);
    const answers = saved && saved.answers && typeof saved.answers === 'object' ? saved.answers : {};
    const startedAt = saved && Number(saved.startedAt) ? Number(saved.startedAt) : Date.now();
    setRealConfirm(null);
    setReal({ status: 'running', line: store.line, bank, paperId, paper, answers, startedAt, resumed: Boolean(saved && Object.keys(answers).length) });
    setDrill((previous) => Object.assign({}, previous, { a: null, b: null, looping: false }));
    if (saved && Object.keys(answers).length) {
      toast(L('已恢复上次未交卷的作答。', 'Resumed your previous answers.'), 'info');
    }
  };

  const realAnswer = (questionNumber, letter) => {
    const current = real;
    if (!current || current.status !== 'running') return;
    const key = String(questionNumber);
    const answers = Object.assign({}, current.answers, { [key]: letter });
    setReal(Object.assign({}, current, { answers }));
    ListeningRealProgressWrite(current.paperId, answers, current.startedAt);
  };

  const drillAudio = () => drillAudioRef.current;
  const drillApplyRate = (rate) => {
    const el = drillAudio();
    if (el) {
      try { el.playbackRate = rate; } catch (error) { /* non-fatal */ }
    }
    setDrill((previous) => Object.assign({}, previous, { rate }));
  };
  const drillSkip = (delta) => {
    const el = drillAudio();
    if (!el) return;
    try {
      const max = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : Infinity;
      el.currentTime = Math.max(0, Math.min(max, (el.currentTime || 0) + delta));
    } catch (error) { /* non-fatal */ }
  };
  const drillMark = (edge, autoLoop) => {
    const el = drillAudio();
    if (!el) return;
    const time = Math.max(0, Math.round((el.currentTime || 0) * 10) / 10);
    setDrill((previous) => {
      const next = Object.assign({}, previous, edge === 'a' ? { a: time } : { b: time });
      // 键盘 `[`/`]` 标记出有效区间时顺手开启循环；按钮保持原有手动开启。
      if (autoLoop && next.a !== null && next.b !== null && next.b > next.a) next.looping = true;
      return next;
    });
  };
  const drillClear = () => setDrill((previous) => Object.assign({}, previous, { a: null, b: null, looping: false }));
  const drillToggleLoop = () => setDrill((previous) => Object.assign({}, previous, { looping: !previous.looping }));
  const drillTimeUpdate = () => {
    const el = drillAudio();
    if (!el) return;
    if (drill.looping && drill.a !== null && drill.b !== null && drill.b > drill.a && (el.currentTime || 0) >= drill.b) {
      try {
        el.currentTime = drill.a;
        const playing = el.play();
        if (playing && typeof playing.catch === 'function') playing.catch(() => {});
      } catch (error) { /* non-fatal */ }
    }
  };

  // ---- 倍速 / A-B 标记的共用逻辑（按钮、键盘走同一套） -------------------
  const practiceAudio = () => practiceAudioRef.current;
  const practiceApplyRate = (rate) => {
    const value = Math.max(0.5, Math.min(2, Number(rate) || 1));
    const el = practiceAudio();
    if (el) {
      try { el.playbackRate = value; } catch (error) { /* non-fatal */ }
    }
    setPracticeRate(value);
  };
  const rateOptions = RATE_STEPS.map((rate) => ({
    value: rate,
    label: Number(rate) === 1 ? '1.0x' : String(Number(rate)) + 'x',
  }));
  /** One step up/down inside RATE_STEPS; unknown values snap to 1x first. */
  const rateStep = (current, direction) => {
    const value = Number(current);
    let index = RATE_STEPS.findIndex((step) => Math.abs(step - value) < 0.001);
    if (index < 0) index = RATE_STEPS.indexOf(1);
    const next = Math.max(0, Math.min(RATE_STEPS.length - 1, index + direction));
    return RATE_STEPS[next];
  };
  /** 键盘 `[`/`]`：标记 A/B，并在区间有效时自动开启循环。 */
  const drillMarkEdge = (edge) => drillMark(edge, true);
  const listeningKeysHint = (rows) => h('div', { className: 'ec-listening-keys' },
    rows.map((row, index) => h('span', { key: 'listen-key-' + String(index), className: 'ec-listening-key' },
      h('kbd', { className: 'ec-kbd' }, row[0]),
      h('span', { className: 'ec-listening-key-label' }, row[1]),
    )));

  // ---- keyboard: Space / ← → / , . (练习、复盘)，[ ] / R (仅复盘) ---------
  // 只在听力页的作答（running）与复盘（result）状态挂 window keydown，
  // 其它页面/状态不监听，所以不会和词汇页的 Space 翻面冲突。
  const listeningPage = real
    ? (real.status === 'running' || real.status === 'doing' ? 'practice' : real.status === 'result' ? 'result' : '')
    : '';
  React.useEffect(function bindListeningKeys() {
    if (!listeningPage) return undefined;
    function isTypingTarget(target) {
      if (!target) return false;
      const tag = String(target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
      // 原生 <audio>/<video> 自带空格/方向键行为，交给浏览器，避免双重触发。
      if (tag === 'audio' || tag === 'video') return true;
      if (target.isContentEditable) return true;
      if (typeof target.closest === 'function' && target.closest('button, a, [role="tab"], .ec-tabbar')) return true;
      return false;
    }
    function seekAudio(element, delta) {
      if (!element) return;
      try {
        const max = Number.isFinite(element.duration) && element.duration > 0 ? element.duration : Infinity;
        element.currentTime = Math.max(0, Math.min(max, (element.currentTime || 0) + delta));
      } catch (error) { /* non-fatal */ }
    }
    function togglePlay(element) {
      if (!element) return;
      try {
        if (element.paused) {
          const playing = element.play();
          if (playing && typeof playing.catch === 'function') playing.catch(() => {});
        } else {
          element.pause();
        }
      } catch (error) { /* non-fatal */ }
    }
    function onKeyDown(event) {
      if (event.defaultPrevented) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.repeat) return;
      // 有弹窗（.ec-overlay）时让位给弹窗自己的键盘处理与 Esc。
      if (typeof document !== 'undefined' && document.querySelector('.ec-overlay')) return;
      if (isTypingTarget(event.target)) return;
      const key = String(event.key || '');
      const lower = key.toLowerCase();
      const element = listeningPage === 'practice' ? practiceAudio() : drillAudio();
      if (key === ' ' || key === 'Space' || key === 'Spacebar') {
        event.preventDefault();
        togglePlay(element);
        return;
      }
      if (key === 'ArrowLeft' || key === 'ArrowRight') {
        event.preventDefault();
        seekAudio(element, key === 'ArrowLeft' ? -5 : 5);
        return;
      }
      if (key === ',' || key === '.' || key === '<' || key === '>') {
        event.preventDefault();
        const direction = key === ',' || key === '<' ? -1 : 1;
        if (listeningPage === 'practice') {
          practiceApplyRate(rateStep(practiceRate, direction));
        } else {
          const currentRate = element && Number(element.playbackRate) ? Number(element.playbackRate) : drill.rate;
          drillApplyRate(rateStep(currentRate, direction));
        }
        return;
      }
      if (listeningPage !== 'result') return;
      if (key === '[' || key === '{') {
        event.preventDefault();
        drillMarkEdge('a');
        return;
      }
      if (key === ']' || key === '}') {
        event.preventDefault();
        drillMarkEdge('b');
        return;
      }
      if (lower === 'r') {
        event.preventDefault();
        drillClear();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return function unbindListeningKeys() {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [listeningPage, drill, practiceRate]);

  const requestRealSubmit = () => {
    const current = real;
    if (!current || current.status !== 'running') return;
    const paper = current.paper || {};
    const sections = paper.sections || {};
    let total = 0;
    let answered = 0;
    Object.keys(sections).forEach((sectionKey) => {
      ListeningRealPaperOrderedQuestions(sections[sectionKey]).forEach((question) => {
        total += 1;
        if (current.answers && current.answers[String(question.q_num)]) answered += 1;
      });
    });
    const unanswered = total - answered;
    if (unanswered > 0) {
      setRealConfirm({ total, answered, unanswered });
      return;
    }
    realSubmit();
  };

  const realSubmit = () => {
    const current = real;
    if (!current || current.status !== 'running') return;
    const paper = current.paper || {};
    const answerKey = ListeningRealAnswerKey(current.paperId, paper);
    const sections = paper.sections || {};
    const answers = current.answers || {};
    let correct = 0;
    let total = 0;
    let weighted = 0;
    const wrong = [];
    Object.keys(sections).forEach((sectionKey) => {
      ListeningRealPaperOrderedQuestions(sections[sectionKey]).forEach((question) => {
        const qid = String(question.q_num);
        const expected = String(answerKey[qid] || '').toUpperCase();
        const chosen = String(answers[qid] || '').toUpperCase();
        total += 1;
        if (chosen && chosen === expected) {
          correct += 1;
          weighted += ListeningRealPaperWeight(qid);
        } else if (expected) {
          wrong.push({ questionId: qid, sectionId: sectionKey, userAnswer: chosen, correctAnswer: expected });
        }
      });
    });
    const score = Math.round(weighted * 2) / 2;
    const elapsed = Math.max(0, Math.round((Date.now() - (current.startedAt || Date.now())) / 1000));
    const history = ListeningRealHistoryRead();
    const previousBest = history[current.paperId] || {};
    const bestScore = Math.max(Number(previousBest.score) || 0, score);
    RealPracticeMergeListening(current.paperId, {
      at: new Date().toISOString(),
      lastAt: new Date().toISOString(),
      score: bestScore,
      correct,
      total,
      lastScore: score,
      attempts: (Number(previousBest.attempts) || 0) + 1,
    });
    RealPracticeSaveListening({
      id: current.paperId,
      score,
      correct,
      total,
      seconds: elapsed,
      paperTitle: String(paper.title || ''),
      wrong,
    })
      .then(function listeningSaved() { if (reload) reload(); })
      .catch(function listeningSaveFailed(error) { toast(describeError(error), 'warn'); });
    ListeningRealProgressClear(current.paperId);
    setRealConfirm(null);
    setReal(Object.assign({}, current, { status: 'result', score, correct, total, elapsed }));
    toast(L('已交卷：真题听力按 248.5 分制出分。', 'Submitted; graded on the 248.5 scale.'), 'success');
  };

  const renderRealList = () => {
    const realBankCount = ListeningRealBankPaperCount((real && real.bank) || null);
    const store = real || {};
    const bank = store.bank || {};
    const ids = ListeningRealBankPaperIds(bank).sort().reverse();
    const source = ListeningRealPaperSource(store.line || realSource);
    const history = ListeningRealHistoryRead();
    const daily = ListeningRealDailyPaper(bank, history);
    const visibleIds = hideConflicting
      ? ids.filter((paperId) => {
        const meta = ListeningRealAnswerMeta(paperId);
        return !meta || meta.confidence === 'ok';
      })
      : ids;
    return h('div', null,
      h('div', { className: 'ec-row-between', style: { marginBottom: 8 } },
        h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-left', onClick: realExit }, L('返回听力', 'Back')),
        h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
          h('span', { className: 'ec-small ec-muted' }, L('音频线路', 'Audio source')),
          h(Segmented, {
            options: ListeningRealPaperSources.map((item) => ({ value: item.id, label: item.label })),
            value: source.id,
            onChange: changeRealSource,
            size: 'sm',
          }),
          h(Btn, {
            size: 'sm',
            variant: hideConflicting ? 'primary' : 'ghost',
            icon: hideConflicting ? 'eye' : 'eye-off',
            onClick: () => setHideConflicting((previous) => !previous),
          }, hideConflicting ? L('显示存疑套题', 'Show disputed') : L('隐藏答案存疑套题', 'Hide disputed')),
        ),
      ),
      h(SectionHead, {
        title: L('真题听力 · ' + String(visibleIds.length) + ' 套', 'Past CET-6 listening papers'),
        desc: source.id === 'local'
          ? L('题库与音频已下载到插件本地（data/listening-audio），播放不再依赖网络。', 'Bank and audio are stored locally; playback no longer needs the network.')
          : L('当前用在线线路：音频会从 CDN / GitHub 流式加载（每套约 5MB）；本地线路无需联网。', 'Online source: audio streams from CDN / GitHub (~5MB per paper); local source needs no network.'),
      }),
      hideConflicting && visibleIds.length !== ids.length
        ? h('div', { className: 'ec-tiny ec-muted', style: { marginBottom: 6 } },
          L(`已隐藏 ${ids.length - visibleIds.length} 套答案存疑的套题（判分仅参考）。`, `${ids.length - visibleIds.length} disputed papers hidden (scores are indicative).`))
        : null,
      daily
        ? h(Card, {
          className: 'ec-listening-daily',
          title: L('今日真题听力', "Today's past paper"),
          subtitle: daily.title + (daily.done ? L(' · 今天已完成', ' · done today') : L(' · 25 题，约 30 分钟', ' · 25 questions, ~30 min')),
          right: h(Btn, {
            variant: daily.done ? 'outline' : 'primary',
            icon: daily.done ? 'check' : 'headphones',
            onClick: () => realStart(daily.paperId),
          }, daily.done ? L('再听一遍', 'Listen again') : L('开始今日真题', "Start today's paper")),
        },
          h('div', { className: 'ec-small ec-muted', style: { lineHeight: 1.7 } },
            L('每天固定一套真题听力；交卷后自动记录成绩并标记今日完成。', 'One paper per day; scores are recorded and today is marked done after submitting.')),
        )
        : null,
      h('div', { className: 'ec-list' },
        visibleIds.map((paperId) => {
          const paper = bank[paperId] || {};
          const best = history[paperId];
          const progress = ListeningRealProgressRead(paperId);
          const progressCount = progress && progress.answers
            ? Object.keys(progress.answers).filter((key) => Boolean(progress.answers[key])).length
            : 0;
          return h('button', {
            key: paperId,
            type: 'button',
            className: 'ec-list-item',
            onClick: () => realStart(paperId),
          },
            h('span', { style: { flex: '0 0 auto', color: 'var(--ec-brand)' } },
              h(Icon, { name: 'headphones', size: 18 })),
            h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
              h('div', { className: 'ec-h3', style: { margin: 0 } }, ListeningRealPaperTitle(paper)),
              h('div', { className: 'ec-tiny ec-muted' },
                String(Number(paper.total) || 25) + ' ' + L('题', 'questions') + ' · ' + String((paper.meta && paper.meta.mp3_file) || '')),
              h('div', { style: { marginTop: 4 } }, ListeningRealAnswerBadge(paperId)),
            ),
            best
              ? h(Pill, { tone: 'ok' }, L('最佳', 'Best') + ' ' + String(best.score) + '/248.5')
              : progressCount > 0
                ? h(Pill, { tone: 'brand' }, L('继续 ', 'Resume ') + String(progressCount) + '/25')
                : h(Pill, {}, L('未做', 'New')),
            h(Icon, { name: 'chevron-right', size: 15, style: { color: 'var(--ec-text-3)' } }),
          );
        })),
    );
  };

  const renderRealRunning = () => {
    const store = real || {};
    const paper = store.paper || {};
    const sections = paper.sections || {};
    const sectionKeys = Object.keys(sections).sort();
    const total = Number(paper.total) || sectionKeys.reduce((sum, key) => sum + ListeningRealPaperOrderedQuestions(sections[key]).length, 0);
    const answers = store.answers || {};
    const answered = Object.keys(answers).filter((key) => Boolean(answers[key])).length;
    const audioSource = ListeningRealPaperSource(store.line);
    const audioUrl = ListeningRealPaperAudioUrl(store.line, paper.meta && paper.meta.mp3_file);
    const elapsed = store.startedAt && realClock ? Math.max(0, Math.round((new Date(realClock).getTime() - store.startedAt) / 1000)) : 0;
    return h('div', null,
      h(Card, null,
        h('div', { className: 'ec-row-between ec-listening-practice-head', style: { gap: 10, flexWrap: 'wrap' } },
          h('div', null,
            h('div', { className: 'ec-h2' }, ListeningRealPaperTitle(paper)),
            h('div', { className: 'ec-small ec-muted' },
              L('真实考场音频：问题在音频中朗读，卷面只有选项。', 'Real exam audio: questions are read aloud; only options are printed.')),
          ),
          h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
            h(Pill, { className: 'ec-mono' }, h(Icon, { name: 'timer', size: 12 }), fmtClock(elapsed)),
            h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-left', onClick: realExit }, L('返回真题库', 'Back')),
            h(Btn, { variant: 'primary', size: 'sm', icon: 'check', onClick: requestRealSubmit }, L('交卷', 'Submit')),
          ),
        ),
        h('audio', {
          ref: practiceAudioRef,
          className: 'ec-listening-real-audio',
          controls: true,
          preload: 'none',
          src: audioUrl,
          onLoadedMetadata: () => practiceApplyRate(practiceRate),
          onError: () => {
            if (audioSource.id === 'local') {
              toast(L('本地音频未找到，已自动切换在线线路。请先运行 node scripts/build-real-listening.mjs 下载音频。', 'Local audio missing — switched to the online source. Run the build script to download audio.'), 'warn');
              changeRealSource('jsdelivr', false);
            } else {
              toast(L('音频加载失败：可切换「本地音频」或另一条在线线路后重试。', 'Audio failed to load — switch source and retry.'), 'error');
            }
          },
        }),
        h('div', { className: 'ec-listening-practice-tools' },
          h('span', { className: 'ec-small', style: { fontWeight: 560 } }, L('练习倍速', 'Speed')),
          h(Segmented, {
            options: rateOptions,
            value: practiceRate,
            onChange: (next) => practiceApplyRate(Number(next) || 1),
            size: 'sm',
          }),
          h('span', { className: 'ec-tiny ec-muted' }, L('只改本机播放速度，考场音轨不变。', 'Playback speed only — the exam audio is unchanged.')),
        ),
        listeningKeysHint([
          ['Space', L('播放 / 暂停', 'Play / pause')],
          ['← →', L('后退 / 前进 5 秒', 'Back / forward 5s')],
          [', .', L('降低 / 提高倍速', 'Slower / faster')],
        ]),
        h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 6 } },
          L('已答 ' + answered + '/' + total + ' 题 · 音频加载失败时请切换线路后重进。', answered + '/' + total + ' answered · switch source if audio fails.')),
      ),
      sectionKeys.map((sectionKey) => {
        const section = sections[sectionKey] || {};
        const ordered = ListeningRealPaperOrderedQuestions(section);
        return h(Card, {
          key: sectionKey,
          title: 'Section ' + sectionKey + ' · ' + String(section.type || ''),
          subtitle: String(ordered.length) + ' ' + L('题', 'questions'),
        },
          ordered.map((question) => {
            const qid = String(question.q_num);
            const options = ListeningRealPaperOptions(question);
            return h('div', { key: qid, className: 'ec-listening-paper-q' },
              h('div', { className: 'ec-small', style: { fontWeight: 560, marginBottom: 8, lineHeight: 1.65 } },
                qid + '. ' + L('（问题在音频中朗读）', '(Question read in the audio)')),
              h(QuestionOptions, {
                options,
                value: answers[qid],
                onChange: (letter) => realAnswer(qid, letter),
              }),
            );
          }),
        );
      }),
      realConfirm
        ? h(Modal, {
          title: L('确认交卷', 'Submit paper'),
          subtitle: L('未答题将按错误计分', 'Unanswered questions count as wrong'),
          onClose: () => setRealConfirm(null),
          footer: [
            h(Btn, { key: 'cancel', variant: 'ghost', onClick: () => setRealConfirm(null) }, L('继续作答', 'Keep answering')),
            h(Btn, { key: 'submit', variant: 'primary', icon: 'check', onClick: () => { setRealConfirm(null); realSubmit(); } },
              L('确认交卷', 'Submit anyway')),
          ],
        },
          h('div', { className: 'ec-small', style: { lineHeight: 1.8 } },
            L('总题数 ' + String(realConfirm.total) + '，已答 ' + String(realConfirm.answered) + '，未答 ' + String(realConfirm.unanswered) + '。',
              String(realConfirm.answered) + ' of ' + String(realConfirm.total) + ' answered, ' + String(realConfirm.unanswered) + ' unanswered.')),
        )
        : null,
    );
  };

  const renderRealResult = () => {
    const store = real || {};
    const paper = store.paper || {};
    const sections = paper.sections || {};
    const answerKey = ListeningRealAnswerKey(store.paperId, paper);
    const answers = store.answers || {};
    const rows = [];
    Object.keys(sections).sort().forEach((sectionKey) => {
      ListeningRealPaperOrderedQuestions(sections[sectionKey]).forEach((question) => {
        const qid = String(question.q_num);
        rows.push({
          sectionKey,
          question,
          qid,
          chosen: String(answers[qid] || '').toUpperCase(),
          expected: String(answerKey[qid] || '').toUpperCase(),
        });
      });
    });
    const score = Number(store.score) || 0;
    const band = score >= 200
      ? { tone: 'ok', label: L('优秀', 'Excellent') }
      : score >= 170
        ? { tone: 'ok', label: L('良好', 'Good') }
        : score >= 149
          ? { tone: 'warn', label: L('合格', 'Pass') }
          : { tone: 'bad', label: L('继续努力', 'Keep going') };
    return h('div', null,
      h(Card, null,
        h('div', { className: 'ec-row-between', style: { gap: 12, flexWrap: 'wrap' } },
          h('div', null,
            h('div', { className: 'ec-small ec-muted' }, L('真题听力得分', 'Past-paper listening score')),
            h('div', { className: 'ec-row', style: { alignItems: 'baseline', gap: 6 } },
              h('span', { className: 'ec-listening-score ec-mono' }, String(score)),
              h('span', { className: 'ec-small ec-muted' }, '/ 248.5')),
          ),
          h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
            h(Pill, { tone: band.tone }, band.label),
            h(Pill, null, L('答对 ', '') + String(store.correct || 0) + '/' + String(store.total || rows.length)),
            h(Pill, { className: 'ec-mono' }, h(Icon, { name: 'timer', size: 12 }), fmtClock(Number(store.elapsed) || 0)),
          ),
        ),
        h(ProgressBar, { value: score, total: 248.5, tone: score >= 149 ? 'ok' : 'bad', style: { marginTop: 12 } }),
        h('div', { className: 'ec-row', style: { marginTop: 12, gap: 8 } },
          h(Btn, { variant: 'primary', size: 'sm', icon: 'rotate', onClick: () => realStart(store.paperId) }, L('再做一次', 'Retry')),
          h(Btn, { variant: 'outline', size: 'sm', icon: 'arrow-left', onClick: realExit }, L('返回真题库', 'Back')),
        ),
      ),
      h(Card, {
        title: L('精听工具栏', 'Intensive listening'),
        subtitle: L('复盘时反复听错题定位句：变速、前后跳 5 秒、A-B 区间循环', 'Slow it down, jump ±5s, and loop the sentence you missed'),
      },
      h('audio', {
        ref: drillAudioRef,
        className: 'ec-listening-real-audio',
        controls: true,
        preload: 'none',
        src: ListeningRealPaperAudioUrl(store.line, paper.meta && paper.meta.mp3_file),
        onTimeUpdate: drillTimeUpdate,
        onLoadedMetadata: () => drillApplyRate(drill.rate),
      }),
      h('div', { className: 'ec-listening-drill' },
        h('span', { className: 'ec-small', style: { fontWeight: 560 } }, L('倍速', 'Speed')),
        h(Segmented, {
          options: rateOptions,
          value: drill.rate,
          onChange: (next) => drillApplyRate(Number(next) || 1),
          size: 'sm',
        }),
        h(Btn, { size: 'sm', variant: 'ghost', icon: 'arrow-left', onClick: () => drillSkip(-5) }, L('后退 5 秒', '-5s')),
        h(Btn, { size: 'sm', variant: 'ghost', icon: 'arrow-right', onClick: () => drillSkip(5) }, L('前进 5 秒', '+5s')),
        h(Btn, { size: 'sm', variant: 'outline', icon: 'target', onClick: () => drillMark('a') }, L('标记 A', 'Mark A')),
        h(Btn, { size: 'sm', variant: 'outline', icon: 'target', onClick: () => drillMark('b') }, L('标记 B', 'Mark B')),
        h(Btn, {
          size: 'sm',
          variant: drill.looping ? 'primary' : 'ghost',
          icon: 'rotate',
          disabled: drill.a === null || drill.b === null || drill.b <= drill.a,
          onClick: drillToggleLoop,
        }, drill.looping ? L('循环中', 'Looping') : L('A-B 循环', 'Loop A-B')),
        h(Btn, { size: 'sm', variant: 'ghost', icon: 'x', disabled: drill.a === null && drill.b === null, onClick: drillClear }, L('清除', 'Clear')),
        h('span', { className: 'ec-tiny ec-muted' },
          L('A ', 'A ') + (drill.a === null ? '—' : fmtClock(drill.a)) + L(' · B ', ' · B ') + (drill.b === null ? '—' : fmtClock(drill.b))),
      ),
      listeningKeysHint([
        ['Space', L('播放 / 暂停', 'Play / pause')],
        ['← →', L('后退 / 前进 5 秒', 'Back / forward 5s')],
        ['[ ]', L('标记 A / B（自动循环）', 'Mark A / B (loops)')],
        ['R', L('取消区间循环', 'Clear the A-B loop')],
        [', .', L('降低 / 提高倍速', 'Slower / faster')],
      ]),
      ),
      Object.keys(sections).sort().map((sectionKey) => {
        const section = sections[sectionKey] || {};
        const sectionRows = rows.filter((row) => row.sectionKey === sectionKey);
        const sectionCorrect = sectionRows.filter((row) => row.chosen && row.chosen === row.expected).length;
        const sectionScore = sectionRows.reduce((sum, row) => sum + (row.chosen && row.chosen === row.expected ? ListeningRealPaperWeight(row.qid) : 0), 0);
        return h(Card, {
          key: sectionKey,
          title: 'Section ' + sectionKey + ' · ' + String(section.type || ''),
          subtitle: L('答对 ', 'Correct ') + String(sectionCorrect) + '/' + String(sectionRows.length) + ' · ' + String(Math.round(sectionScore * 2) / 2) + ' / ' + String(Math.round(sectionRows.reduce((sum, row) => sum + ListeningRealPaperWeight(row.qid), 0) * 2) / 2) + ' 分',
        },
          sectionRows.map((row) => h('div', { key: row.qid, className: 'ec-listening-paper-q' },
            h('div', { className: 'ec-small', style: { fontWeight: 560, marginBottom: 8, lineHeight: 1.65 } },
              row.qid + '. ' + (row.question.question ? String(row.question.question) : L('（问题在音频中）', '(Question played in audio)'))),
            h(QuestionOptions, {
              options: ListeningRealPaperOptions(row.question),
              value: row.chosen,
              revealed: true,
              answer: row.expected,
            }),
          )),
        );
      }),
    );
  };

  const renderReal = () => {
    if (!real) return null;
    if (real.status === 'loading') {
      return h('div', null,
        h(Loading, { label: L('正在从公开题库加载真题…', 'Loading past papers…'), rows: 4 }),
        h('div', { style: { marginTop: 12 } }, h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-left', onClick: realExit }, L('返回听力', 'Back'))),
      );
    }
    if (real.status === 'running') return renderRealRunning();
    if (real.status === 'result') return renderRealResult();
    return renderRealList();
  };

  return real ? renderReal() : renderRealEntry();
}
