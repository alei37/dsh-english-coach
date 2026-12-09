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
.ec-listening-line:hover { background: color-mix(in srgb, var(--dsw-alias-bg-layer-2, #f2f4f7) 72%, transparent); }
.ec-listening-line[data-active="true"] {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) 12%, transparent);
}
.ec-listening-line[data-active="true"] .ec-script-text {
  color: var(--dsw-alias-brand-primary, #5b6cff);
  font-weight: 560;
}
.ec-listening-line[data-active="true"] .ec-speaker { color: var(--dsw-alias-brand-primary, #5b6cff); }
.ec-listening-now {
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2, #f2f4f7);
  color: var(--dsw-alias-label-secondary, #5c6370);
  font-size: 12.5px;
  line-height: 1.6;
}
.ec-listening-translation {
  border-top: 1px dashed var(--dsw-alias-border-l1, #e5e8ec);
  margin-top: 10px;
  padding-top: 10px;
}
.ec-listening-explanation {
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2, #f2f4f7);
  color: var(--dsw-alias-label-secondary, #5c6370);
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
  border: 1px solid var(--dsw-alias-border-l1, #e5e8ec);
  background: var(--dsw-alias-bg-layer-1, #fff);
}
.ec-dictation-ok { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary, #2f9e63) 45%, transparent); }
.ec-dictation-bad { border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #c98a1b) 45%, transparent); }
.ec-dictation-text {
  margin-top: 4px;
  font-size: 13.5px;
  line-height: 1.7;
  color: var(--dsw-alias-label-primary, #23252b);
}
`);

CSS_CHUNKS.push(`
.ec-listening-paper-entry {
  border: 1px solid color-mix(in srgb, var(--ec-brand, #4e6bff) 20%, transparent);
  background: linear-gradient(135deg, color-mix(in srgb, var(--ec-brand, #4e6bff) 6%, transparent), transparent 62%);
}
.ec-listening-paper-head { position: sticky; top: 0; z-index: 6; }
.ec-listening-paper-q {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed var(--dsw-alias-border-l1, #e5e8ec);
}
.ec-listening-paper-review {
  padding: 10px 0;
  border-top: 1px dashed var(--dsw-alias-border-l1, #e5e8ec);
}
.ec-listening-paper-review:first-child { border-top: 0; }
`);

// ---------------------------------------------------------------------------
// Top-level helpers (Listening-prefixed so other view files cannot collide)
// ---------------------------------------------------------------------------

const ListeningKindMeta = {
  conversation: { zh: '长对话', en: 'Conversations' },
  passage: { zh: '听力篇章', en: 'Passages' },
  lecture: { zh: '讲座', en: 'Lectures' },
};

const ListeningKindOrder = ['conversation', 'passage', 'lecture'];

const ListeningRateOptions = [
  { value: 0.85, label: '0.85×' },
  { value: 1, label: '1×' },
  { value: 1.15, label: '1.15×' },
];

function ListeningKindLabel(kind) {
  const meta = ListeningKindMeta[kind];
  if (meta) return L(meta.zh, meta.en);
  return kind ? String(kind) : L('其它', 'Other');
}

/** Accept the CONTENT-SCHEMA shape, but stay tolerant of strings / missing lines. */
function ListeningNormalizeScript(script) {
  if (!Array.isArray(script)) return [];
  return script
    .map((line) => {
      if (!line) return null;
      if (typeof line === 'string') {
        const text = line.trim();
        return text ? { speaker: '', text } : null;
      }
      const text = line.text === undefined || line.text === null ? '' : String(line.text).trim();
      if (!text) return null;
      return { speaker: line.speaker ? String(line.speaker) : '', text };
    })
    .filter(Boolean);
}

/** Tolerant comparison for dictation answers: case/punctuation/spacing ignored. */
function ListeningNormalizeDictation(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** practice.listening[id] -> { best, total, attempts, lastAt } | null */
function ListeningHistoryOf(history, id) {
  if (!history || typeof history !== 'object' || !id) return null;
  const record = history[id];
  if (!record || typeof record !== 'object') return null;
  const total = Number(record.total) || 0;
  const best = Number(record.bestCorrect) || 0;
  const attempts = Number(record.attempts) || 0;
  if (total <= 0 && attempts <= 0) return null;
  return { best, total, attempts, lastAt: record.lastAt || '' };
}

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

/** Bank embedded into the client bundle by scripts/build-real-listening.mjs. */
function ListeningRealEmbeddedBank() {
  try {
    if (typeof REAL_LISTENING_BANK === 'object' && REAL_LISTENING_BANK !== null) return REAL_LISTENING_BANK;
  } catch {
    // fall through
  }
  return null;
}

/** Paper ids of a listening bank (skips metadata keys such as `_meta`). */
function ListeningRealBankPaperIds(bank) {
  if (!bank || typeof bank !== 'object') return [];
  if (Array.isArray(bank.papers)) return bank.papers.map((paper) => String(paper && paper.id ? paper.id : '')).filter(Boolean);
  return Object.keys(bank).filter((key) => key.charAt(0) !== '_');
}

function ListeningRealBankPaperCount(bank) {
  const source = bank || (typeof REAL_LISTENING_BANK === 'object' ? REAL_LISTENING_BANK : null);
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

/** Authoritative listening answers (Drhm1224/cet6-all-in-one), falling back to the bank. */
function ListeningRealAnswerMeta(paperId) {
  try {
    if (typeof REAL_LISTENING_ANSWER_MANIFEST === 'undefined' || !REAL_LISTENING_ANSWER_MANIFEST) return null;
    const papers = REAL_LISTENING_ANSWER_MANIFEST.papers || {};
    return papers[String(paperId)] || null;
  } catch {
    return null;
  }
}

function ListeningRealAnswerKey(paperId, paper) {
  // The merged manifest is authoritative: it prefers answer keys that come from the
  // very same bank as the shown options and records where the key came from.
  const entry = ListeningRealAnswerMeta(paperId);
  if (entry && entry.answers && Object.keys(entry.answers).length) return entry.answers;
  const overrides = typeof REAL_LISTENING_ANSWERS !== 'undefined' && REAL_LISTENING_ANSWERS && REAL_LISTENING_ANSWERS.answers
    ? REAL_LISTENING_ANSWERS.answers
    : null;
  const override = overrides && paperId ? overrides[String(paperId)] : null;
  if (override && typeof override === 'object' && Object.keys(override).length) return override;
  return (paper && paper.answers) || {};
}

/** One-line summary of how many papers have a verified / disputed answer key. */
function ListeningRealAnswerSummary() {
  let manifest = null;
  try {
    manifest = typeof REAL_LISTENING_ANSWER_MANIFEST !== 'undefined' ? REAL_LISTENING_ANSWER_MANIFEST : null;
  } catch {
    manifest = null;
  }
  if (!manifest || !manifest.papers) return null;
  const entries = Object.values(manifest.papers).filter(Boolean);
  const disputed = entries.filter((entry) => entry.confidence && entry.confidence !== 'ok').length;
  const verified = entries.length - disputed;
  return h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 6 } },
    L(`答案来源：${verified} 套已校验`, `${verified} papers verified`),
    disputed > 0
      ? h('span', { style: { color: 'var(--ec-warn, #b7791f)' } },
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
  .ec-listening-shadow-text { margin-top: 10px; padding: 10px 12px; border-radius: 10px; background: var(--dsw-alias-bg-layer-2, #f2f4f7); font-size: 13.5px; line-height: 1.75; }
  .ec-listening-lookup-results { margin-top: 10px; display: flex; flex-direction: column; gap: 8px; }
  .ec-listening-daily-done { display: inline-flex; align-items: center; gap: 6px; color: var(--ec-ok); font-size: 12.5px; }
`);

// ---------------------------------------------------------------------------
// ListeningView
// ---------------------------------------------------------------------------

function ListeningView(props) {
  const api = props.api;
  const settings = props.settings || {};
  const reload = props.reload || (() => {});

  const mountedRef = React.useRef(true);
  const sequenceRef = React.useRef(null);

  const [selectedId, setSelectedId] = React.useState(null);
  const selectedIdRef = React.useRef(null);
  selectedIdRef.current = selectedId;
  const submitSeqRef = React.useRef(0);
  const [kindFilter, setKindFilter] = React.useState('all');
  const [rate, setRate] = React.useState(() => {
    const saved = Number(readLocal('listening-rate', 1));
    return ListeningRateOptions.some((option) => option.value === saved) ? saved : 1;
  });
  const [answers, setAnswers] = React.useState({});
  const [result, setResult] = React.useState(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [playing, setPlaying] = React.useState(false);
  const [currentLine, setCurrentLine] = React.useState(0);
  const [showScript, setShowScript] = React.useState(false);
  const [showTranslation, setShowTranslation] = React.useState(() => Boolean(settings.showTranslation));
  const [dictation, setDictation] = React.useState(null);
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

  // ----- 整套听力（25 题，按四级/六级听力分值计分） -----
  const [paper, setPaper] = React.useState(null);
  const [paperBusy, setPaperBusy] = React.useState(false);
  const [paperConfirm, setPaperConfirm] = React.useState(false);
  const [paperPlayingSet, setPaperPlayingSet] = React.useState(null);
  const [paperLine, setPaperLine] = React.useState(0);
  const [paperScriptOpen, setPaperScriptOpen] = React.useState({});
  const paperSequenceRef = React.useRef(null);
  const paperAutoRef = React.useRef(false);
  const paperTimer = useTimer(0);

  // ----- 每日一听 / 真题听力 / 查生词 / 跟读 -----
  const [realSource, setRealSource] = React.useState(() => {
    try {
      return ListeningRealPaperSource(readLocal('real-paper-source', 'local')).id;
    } catch {
      return ListeningRealPaperSources[0].id;
    }
  });
  const [real, setReal] = React.useState(null);
  const [realConfirm, setRealConfirm] = React.useState(null);
  const realClock = useNow(1000, Boolean(real && real.status === 'running'));
  const [wordLookup, setWordLookup] = React.useState({ input: '', loading: false, results: null, error: null, adding: '' });
  const wordLookupSeqRef = React.useRef(0);
  const [shadow, setShadow] = React.useState({ line: 0, recording: false, busy: false, recordUrl: '' });
  const shadowRecorderRef = React.useRef(null);
  const shadowUrlRef = React.useRef('');

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (sequenceRef.current) {
        try {
          sequenceRef.current.cancel();
        } catch {
          // ignore cancellation races
        }
        sequenceRef.current = null;
      }
      if (paperSequenceRef.current) {
        try {
          paperSequenceRef.current.cancel();
        } catch {
          // ignore cancellation races
        }
        paperSequenceRef.current = null;
      }
      if (shadowRecorderRef.current) {
        try {
          shadowRecorderRef.current.cancel();
        } catch {
          // ignore recorder cancellation races
        }
        shadowRecorderRef.current = null;
      }
      if (shadowUrlRef.current) {
        try {
          URL.revokeObjectURL(shadowUrlRef.current);
        } catch {
          // ignore URL races
        }
        shadowUrlRef.current = '';
      }
      Speech.stopSpeaking();
    };
  }, []);

  const listRequest = useApi('/listening/list', []);
  const detailPath = selectedId ? `/listening/${encodeURIComponent(selectedId)}` : null;
  const detailRequest = useApi(detailPath, [selectedId]);
  const rawDetail = selectedId ? detailRequest.data : null;
  const detail = rawDetail && String(rawDetail.id) === String(selectedId) ? rawDetail : null;

  const script = React.useMemo(() => ListeningNormalizeScript(detail && detail.script), [detail]);
  const questions = React.useMemo(
    () => (detail && Array.isArray(detail.questions) ? detail.questions.filter((question) => question && question.id) : []),
    [detail],
  );
  const totalSeconds = detail ? Math.max(60, (Number(detail.minutes) || 5) * 60) : 0;
  const timer = useTimer(0);
  const answeredCount = questions.filter((question) => Boolean(answers[question.id])).length;
  const speechReady = Speech.supported();

  // 今日一听：当天固定一篇；优先未练过的套题，练完标记完成。
  const dailyPlan = React.useMemo(() => {
    const payload = listRequest.data || {};
    // 生成题已移除：听力页只展示真题（真题数据来自公开题库，不依赖宿主重启）。
    const allItems = [];
    const historyMap = payload.history || {};
    const practiced = {};
    Object.keys(historyMap).forEach((id) => {
      const record = historyMap[id];
      if (record && Number(record.attempts) > 0) practiced[id] = true;
    });
    const today = ymd(new Date());
    let saved = null;
    try {
      saved = readLocal('daily-listening', null);
    } catch {
      saved = null;
    }
    const pool = allItems.filter((item) => item && item.id && ListeningKindOrder.indexOf(item.kind) >= 0);
    let picked = null;
    if (saved && saved.date === today && saved.setId) {
      picked = pool.find((item) => String(item.id) === String(saved.setId)) || null;
    }
    if (!picked) {
      picked = pool.find((item) => !practiced[item.id]) || pool[0] || null;
      if (picked) {
        try {
          writeLocal('daily-listening', { date: today, setId: picked.id });
        } catch {
          // ignore storage errors
        }
      }
    }
    let doneToday = false;
    try {
      const done = readLocal('daily-done', null);
      doneToday = Boolean(done && done.date === today && picked && String(done.setId) === String(picked.id));
    } catch {
      doneToday = false;
    }
    return { item: picked, doneToday, date: today };
  }, [listRequest.data]);

  // Reset per-set interaction state when the selected set changes / detail closes.
  React.useEffect(() => {
    setAnswers({});
    setResult(null);
    setConfirmOpen(false);
    setCurrentLine(0);
    setPlaying(false);
    setDictation(null);
    if (sequenceRef.current) {
      try {
        sequenceRef.current.cancel();
      } catch {
        // ignore
      }
      sequenceRef.current = null;
    }
    Speech.stopSpeaking();
    return () => {
      if (sequenceRef.current) {
        try {
          sequenceRef.current.cancel();
        } catch {
          // ignore
        }
        sequenceRef.current = null;
      }
      Speech.stopSpeaking();
    };
  }, [selectedId]);

  // Start (or restart) the countdown once a set payload is available.
  React.useEffect(() => {
    if (!detail) return undefined;
    const total = Math.max(60, (Number(detail.minutes) || 5) * 60);
    timer.reset(total);
    timer.start(total);
    return () => timer.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail && detail.id]);

  const stopPlayback = React.useCallback(() => {
    if (sequenceRef.current) {
      try {
        sequenceRef.current.cancel();
      } catch {
        // ignore
      }
      sequenceRef.current = null;
    }
    setPlaying(false);
  }, []);

  const startPlayback = React.useCallback((fromIndex, rateOverride) => {
    if (!detail) return;
    const lines = ListeningNormalizeScript(detail.script);
    if (lines.length === 0) {
      toast(L('这组听力还没有原文内容。', 'This set has no script yet.'), 'warn');
      return;
    }
    if (!Speech.supported()) {
      toast(L('当前浏览器不支持朗读，可直接看原文作答。', 'Speech synthesis is unavailable; read the script instead.'), 'warn');
      return;
    }
    if (sequenceRef.current) {
      try {
        sequenceRef.current.cancel();
      } catch {
        // ignore
      }
      sequenceRef.current = null;
    }
    const useRate = Number(rateOverride || rate) || 1;
    const startAt = clampNumber(Number(fromIndex) || 0, 0, lines.length - 1);
    const stemLines = questions
      .filter((question) => question && question.stem)
      .map((question, index) => ({ speaker: '', text: `Question ${index + 1}. ${String(question.stem)}` }));
    const playLines = lines.slice(startAt).concat(stemLines);
    const mainVoice = Speech.pickVoice(settings.ttsVoice);
    const alternateVoice = Speech.pickAlternateVoice(mainVoice);
    const voiceMap = {};
    if (mainVoice) {
      voiceMap.M = mainVoice.name;
      voiceMap.W = (alternateVoice || mainVoice).name;
    }
    setCurrentLine(startAt);
    setPlaying(true);
    const sequence = Speech.speakSequence(playLines, {
      rate: useRate,
      pauseMs: 260,
      voiceName: (mainVoice && mainVoice.name) || '',
      voiceMap,
      onLine: (index) => {
        if (mountedRef.current) setCurrentLine(startAt + index);
      },
    });
    sequenceRef.current = sequence;
    sequence.done.then(() => {
      if (sequenceRef.current !== sequence) return;
      sequenceRef.current = null;
      if (mountedRef.current) setPlaying(false);
    });
  }, [detail, rate, settings.ttsVoice, questions]);

  const changeRate = React.useCallback((value) => {
    const nextRate = Number(value) || 1;
    setRate(nextRate);
    writeLocal('listening-rate', nextRate);
    if (playing) startPlayback(currentLine, nextRate);
  }, [playing, currentLine, startPlayback]);

  const openSet = React.useCallback((id) => {
    setSelectedId(id);
    setSubmitting(false);
    setShowScript(false);
    setShowTranslation(Boolean(settings.showTranslation));
  }, [settings.showTranslation]);

  const backToList = React.useCallback(() => {
    setSelectedId(null);
    setSubmitting(false);
  }, []);

  const submitAnswers = React.useCallback(async () => {
    if (!detail || submitting) return;
    const submitId = String(detail.id);
    const submitSeq = submitSeqRef.current + 1;
    submitSeqRef.current = submitSeq;
    setConfirmOpen(false);
    setSubmitting(true);
    timer.stop();
    const total = Math.max(60, (Number(detail.minutes) || 5) * 60);
    const seconds = clampNumber(total - timer.seconds, 0, total);
    try {
      const data = await api.post('/listening/submit', { id: submitId, answers, seconds });
      // 提交期间可能已返回列表/切换套题：丢弃旧回包，避免成绩串台。
      if (!mountedRef.current || String(selectedIdRef.current) !== submitId) return;
      setResult(data || {});
      toast(L('已提交，查看逐题解析。', 'Submitted. Review your answers.'), 'success');
      markDailyDoneIfNeeded(submitId);
      if (reload) reload();
      if (listRequest.reload) listRequest.reload();
    } catch (error) {
      if (mountedRef.current && String(selectedIdRef.current) === submitId) {
        toast(describeError(error), 'error');
        // 提交失败：恢复计时，避免倒计时永久冻结。
        if (timer.started) timer.start(timer.seconds);
      }
    } finally {
      // 只重置本次请求自己的 submitting，旧请求晚到不得清掉新请求的状态。
      if (mountedRef.current && submitSeqRef.current === submitSeq) setSubmitting(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail, submitting, answers, timer.seconds, api]);

  const attemptSubmit = React.useCallback(() => {
    if (!questions.length) {
      toast(L('这组听力还没有题目。', 'This set has no questions yet.'), 'warn');
      return;
    }
    const unanswered = questions.length - answeredCount;
    if (unanswered > 0) {
      setConfirmOpen(true);
      return;
    }
    submitAnswers();
  }, [questions.length, answeredCount, submitAnswers]);

  const redoSet = React.useCallback(() => {
    setAnswers({});
    setResult(null);
    setConfirmOpen(false);
    const total = detail ? Math.max(60, (Number(detail.minutes) || 5) * 60) : 0;
    timer.reset(total);
    timer.start(total);
    toast(L('已清空答案，重新计时。', 'Answers cleared. Timer restarted.'), 'info');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail]);

  // -------------------------------------------------------------------------
  // 整套听力（套题模式）
  // -------------------------------------------------------------------------

  const paperBestOf = () => {
    try {
      const saved = readLocal('listening-paper-best', null);
      return saved && typeof saved === 'object' ? saved : null;
    } catch {
      return null;
    }
  };

  const paperStopPlayback = React.useCallback(() => {
    if (paperSequenceRef.current) {
      try {
        paperSequenceRef.current.cancel();
      } catch {
        // ignore
      }
      paperSequenceRef.current = null;
    }
    setPaperPlayingSet(null);
    setPaperLine(0);
  }, []);

  const paperPlaySet = React.useCallback((set) => {
    if (!set) return;
    if (paperPlayingSet === set.id) {
      paperStopPlayback();
      return;
    }
    paperStopPlayback();
    if (!Speech.supported()) {
      toast(L('当前浏览器不支持朗读，可直接点「原文」作答。', 'Speech synthesis is unavailable; use the script instead.'), 'warn');
      return;
    }
    if (!Array.isArray(set.script) || set.script.length === 0) {
      toast(L('这组听力还没有原文内容。', 'This set has no script yet.'), 'warn');
      return;
    }
    const mainVoice = Speech.pickVoice(settings.ttsVoice);
    const alternateVoice = Speech.pickAlternateVoice(mainVoice);
    const voiceMap = {};
    if (mainVoice) {
      voiceMap.M = mainVoice.name;
      voiceMap.W = (alternateVoice || mainVoice).name;
    }
    const paperStemLines = (Array.isArray(set.questions) ? set.questions : [])
      .filter((question) => question && question.stem)
      .map((question, index) => ({ speaker: '', text: `Question ${index + 1}. ${String(question.stem)}` }));
    const paperPlayLines = set.script.concat(paperStemLines);
    setPaperPlayingSet(set.id);
    setPaperLine(0);
    const sequence = Speech.speakSequence(paperPlayLines, {
      rate: Number(rate) || 1,
      pauseMs: 240,
      voiceName: (mainVoice && mainVoice.name) || '',
      voiceMap,
      onLine: (index) => {
        if (mountedRef.current) setPaperLine(index);
      },
    });
    paperSequenceRef.current = sequence;
    sequence.done.then(() => {
      if (paperSequenceRef.current !== sequence) return;
      paperSequenceRef.current = null;
      if (mountedRef.current) setPaperPlayingSet(null);
    }).catch(() => {
      if (mountedRef.current) setPaperPlayingSet(null);
    });
  }, [paperPlayingSet, rate, settings.ttsVoice, paperStopPlayback]);

  const paperSetAnswer = React.useCallback((setId, questionId, value) => {
    setPaper((previous) => {
      if (!previous || previous.status !== 'answering') return previous;
      const setAnswers = Object.assign({}, previous.answers[setId] || {});
      setAnswers[questionId] = value;
      return Object.assign({}, previous, { answers: Object.assign({}, previous.answers, { [setId]: setAnswers }) });
    });
  }, []);

  const exitPaper = React.useCallback(() => {
    paperStopPlayback();
    paperTimer.reset(0);
    paperAutoRef.current = false;
    setPaper(null);
    setPaperBusy(false);
    setPaperConfirm(false);
  }, [paperStopPlayback]);

  const startPaper = React.useCallback(async () => {
    const payload = listRequest.data || {};
    const allItems = Array.isArray(payload.items) ? payload.items : [];
    const candidates = ListeningKindOrder.reduce((acc, kind) => acc.concat(allItems.filter((item) => item && item.id && item.kind === kind)), []);
    if (candidates.length === 0) {
      toast(L('听力内容还没准备好，稍后再试。', 'Listening content is not ready yet.'), 'warn');
      return;
    }
    if (paperBusy) return;
    paperStopPlayback();
    paperTimer.reset(0);
    setPaperBusy(true);
    setPaperConfirm(false);
    paperAutoRef.current = false;
    try {
      const sets = [];
      for (const item of candidates) {
        const detailPayload = await api.get(`/listening/${encodeURIComponent(item.id)}`);
        const setQuestions = detailPayload && Array.isArray(detailPayload.questions)
          ? detailPayload.questions.filter((question) => question && question.id)
          : [];
        sets.push({
          id: String(detailPayload.id || item.id),
          title: detailPayload.title || item.title || item.id,
          kind: detailPayload.kind || item.kind || 'conversation',
          minutes: Number(detailPayload.minutes) || Number(item.minutes) || 5,
          script: ListeningNormalizeScript(detailPayload.script),
          questions: setQuestions,
        });
      }
      const totalQuestions = sets.reduce((sum, set) => sum + set.questions.length, 0);
      const totalMinutes = sets.reduce((sum, set) => sum + (Number(set.minutes) || 5), 0);
      const totalSeconds = Math.max(600, totalMinutes * 60);
      const numbers = {};
      let cursor = 1;
      sets.forEach((set) => {
        numbers[set.id] = cursor;
        cursor += set.questions.length;
      });
      setPaper({
        status: 'answering',
        sets,
        numbers,
        answers: {},
        totalQuestions,
        totalSeconds,
        startedAt: Date.now(),
        result: null,
      });
      paperTimer.reset(totalSeconds);
      paperTimer.start(totalSeconds);
      toast(L(`整套听力开始：共 ${totalQuestions} 题，${Math.round(totalMinutes)} 分钟。`, `Paper started: ${totalQuestions} questions, ${Math.round(totalMinutes)} min.`), 'info');
    } catch (error) {
      toast(describeError(error), 'error');
    } finally {
      if (mountedRef.current) setPaperBusy(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listRequest.data, paperBusy, api, paperStopPlayback]);

  const submitPaper = React.useCallback(async (options) => {
    const current = paper;
    if (!current || current.status !== 'answering' || paperBusy) return;
    setPaperBusy(true);
    setPaperConfirm(false);
    paperStopPlayback();
    paperTimer.stop();
    const elapsed = clampNumber(Math.round((Date.now() - current.startedAt) / 1000), 0, current.totalSeconds);
    const totalMinutes = current.sets.reduce((sum, set) => sum + (Number(set.minutes) || 5), 0) || 1;
    const responses = {};
    const errors = [];
    for (const set of current.sets) {
      const setAnswers = current.answers[set.id] || {};
      const answered = Object.keys(setAnswers).filter((key) => Boolean(setAnswers[key])).length;
      if (answered === 0) continue;
      const seconds = Math.max(1, Math.round((elapsed * (Number(set.minutes) || 5)) / totalMinutes));
      try {
        responses[set.id] = await api.post('/listening/submit', { id: set.id, answers: setAnswers, seconds });
      } catch (error) {
        errors.push(error);
      }
    }
    const weightOf = (kind) => (kind === 'lecture' ? 14.2 : 7.1);
    let correct = 0;
    let totalQuestions = 0;
    let weighted = 0;
    let maxWeighted = 0;
    const setsWithRows = current.sets.map((set) => {
      const response = responses[set.id] || {};
      const details = response && Array.isArray(response.details) ? response.details : [];
      const detailsById = {};
      details.forEach((entry) => {
        if (entry && entry.qid !== undefined && entry.qid !== null) detailsById[String(entry.qid)] = entry;
      });
      const setAnswers = current.answers[set.id] || {};
      const rows = set.questions.map((question) => {
        const detail = detailsById[String(question.id)] || null;
        const chosen = setAnswers[question.id] || '';
        const isCorrect = detail ? Boolean(detail.correct) : false;
        correct += isCorrect ? 1 : 0;
        totalQuestions += 1;
        weighted += isCorrect ? weightOf(set.kind) : 0;
        maxWeighted += weightOf(set.kind);
        return { question, chosen, detail, correct: isCorrect };
      });
      return Object.assign({}, set, { rows, setCorrect: rows.filter((row) => row.correct).length });
    });
    const score = Math.round(weighted * 2) / 2;
    const maxScore = Math.round(maxWeighted * 2) / 2;
    const result = {
      correct,
      totalQuestions,
      score,
      maxScore,
      elapsedSeconds: elapsed,
      at: Date.now(),
      errors: errors.map((error) => describeError(error)),
    };
    try {
      const previousBest = readLocal('listening-paper-best', null);
      if (!previousBest || !(Number(previousBest.score) >= score)) {
        writeLocal('listening-paper-best', {
          score,
          correct,
          totalQuestions,
          at: result.at,
        });
      }
    } catch {
      // ignore quota / storage errors
    }
    setPaper((previous) => {
      if (!previous || previous.status !== 'answering') return previous;
      return Object.assign({}, previous, { status: 'submitted', sets: setsWithRows, result });
    });
    if (mountedRef.current) {
      setPaperBusy(false);
      if (options && options.auto) {
        toast(L('时间到，已自动交卷。', 'Time is up — paper submitted automatically.'), 'warn');
      } else {
        toast(L('已交卷，查看成绩与逐题解析。', 'Submitted. Review your score and answers.'), 'success');
      }
      if (reload) reload();
      if (listRequest.reload) listRequest.reload();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paper, paperBusy, api, paperStopPlayback, reload]);

  React.useEffect(() => {
    if (!paper || paper.status !== 'answering' || paperBusy) return;
    if (!paperTimer.started || paperTimer.seconds > 0) return;
    if (paperAutoRef.current) return;
    paperAutoRef.current = true;
    submitPaper({ auto: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paper, paperBusy, paperTimer.seconds, paperTimer.started]);

  const renderPaperResult = () => {
    const result = paper && paper.result;
    if (!result) {
      return h(Empty, {
        icon: 'info',
        title: L('没有成绩', 'No result'),
        desc: L('请返回列表重新开始整套听力。', 'Go back and start a new paper.'),
      });
    }
    const band = result.score >= 200
      ? { tone: 'ok', label: L('优秀', 'Excellent') }
      : result.score >= 170
        ? { tone: 'ok', label: L('良好', 'Good') }
        : result.score >= 149
          ? { tone: 'warn', label: L('合格', 'Pass') }
          : { tone: 'bad', label: L('还需努力', 'Keep going') };
    const best = paperBestOf();
    return h('div', null,
      h(Card, null,
        h('div', { className: 'ec-row-between', style: { gap: 12, flexWrap: 'wrap' } },
          h('div', null,
            h('div', { className: 'ec-listening-score ec-mono', style: { color: 'var(--ec-brand)' } },
              String(result.score)),
            h('div', { className: 'ec-small ec-muted' },
              L(`听力得分（满分 ${result.maxScore} 分）`, `Listening score (max ${result.maxScore})`)),
          ),
          h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
            h(Pill, { tone: band.tone }, band.label),
            h(Pill, { tone: 'brand' }, `${L('答对', 'Correct')} ${result.correct}/${result.totalQuestions}`),
            h('span', { className: 'ec-small ec-muted' }, `${L('用时', 'Time')} ${fmtClock(result.elapsedSeconds)}`),
          ),
        ),
        h(ProgressBar, {
          value: result.score,
          total: result.maxScore || 248.5,
          tone: result.score >= 149 ? 'ok' : 'warn',
          style: { marginTop: 12 },
        }),
        h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 8 } },
          best && Number(best.score) >= 0
            ? L(`历史最佳 ${best.score}/248.5 分`, `Personal best ${best.score}/248.5`)
            : L('按 248.5 分制折算：长对话/篇章每题 7.1，讲座每题 14.2。', 'Scaled to 248.5: 7.1 per conversation/passage question, 14.2 per lecture question.')),
        result.errors && result.errors.length > 0
          ? h('div', { className: 'ec-tiny', style: { marginTop: 6, color: 'var(--ec-warn)' } },
            L(`有 ${result.errors.length} 个分项提交失败，未计入得分：${result.errors[0]}`, `${result.errors.length} section(s) failed to submit: ${result.errors[0]}`))
          : null,
      ),
      h(Card, { title: L('分项正确率', 'Section breakdown') },
        ListeningKindOrder.map((kind) => {
          const setsOfKind = (paper.sets || []).filter((set) => set.kind === kind);
          const rows = setsOfKind.reduce((acc, set) => acc.concat(set.rows || []), []);
          if (rows.length === 0) return null;
          const correctCount = rows.filter((row) => row.correct).length;
          const weight = kind === 'lecture' ? 14.2 : 7.1;
          return h('div', { key: kind, className: 'ec-row-between', style: { padding: '6px 0' } },
            h('span', { className: 'ec-small' }, ListeningKindLabel(kind)),
            h('span', { className: 'ec-small ec-mono ec-muted' },
              `${correctCount}/${rows.length} · ${(correctCount * weight).toFixed(1)} ${L('分', 'pts')}`),
          );
        }),
      ),
      (paper.sets || []).map((set) => h(Card, {
        key: set.id,
        title: `${ListeningKindLabel(set.kind)} · ${set.title}`,
        subtitle: L(`答对 ${set.setCorrect}/${(set.rows || []).length}`, `${set.setCorrect}/${(set.rows || []).length} correct`),
      },
        (set.rows || []).map((row, index) => h('div', { key: row.question.id, className: 'ec-listening-paper-review' },
          h('div', { className: 'ec-small', style: { fontWeight: 560, marginBottom: 6, lineHeight: 1.65 } },
            `${(paper.numbers[set.id] || 1) + index}. ${String(row.question.stem || '')}`),
          h('div', { className: `ec-small ${row.correct ? '' : 'ec-muted'}` },
            `${L('你的答案', 'Your answer')}: ${row.chosen || '—'} · ${L('正确答案', 'Correct')}: ${row.detail && row.detail.answer ? row.detail.answer : '—'}`),
          row.detail && row.detail.explanation
            ? h('div', { className: 'ec-listening-explanation' }, String(row.detail.explanation))
            : null,
        )),
      )),
      h('div', { className: 'ec-row', style: { marginTop: 12, gap: 8 } },
        h(Btn, { variant: 'outline', icon: 'arrow-left', onClick: exitPaper }, L('返回听力列表', 'Back to list')),
        h(Btn, { variant: 'primary', icon: 'play', onClick: startPaper, disabled: paperBusy }, L('再做一套', 'Try another paper')),
      ),
    );
  };

  const renderPaper = () => {
    if (!paper) return null;
    if (paper.status === 'submitted') return renderPaperResult();
    const answeredTotal = paper.sets.reduce((sum, set) => sum + Object.keys(paper.answers[set.id] || {}).filter((key) => Boolean((paper.answers[set.id] || {})[key])).length, 0);
    const urgent = paperTimer.seconds <= 300;
    return h('div', { className: 'ec-listening-paper' },
      h(Card, { className: 'ec-listening-paper-head' },
        h('div', { className: 'ec-row-between', style: { gap: 12, flexWrap: 'wrap' } },
          h('div', { className: 'ec-row', style: { gap: 10, flexWrap: 'wrap' } },
            h(Pill, { tone: urgent ? 'bad' : 'brand' }, h(Icon, { name: 'timer', size: 12 }), fmtClock(paperTimer.seconds)),
            h(Pill, { tone: 'ok' }, `${answeredTotal}/${paper.totalQuestions} ${L('已答', 'answered')}`),
            h('span', { className: 'ec-small ec-muted' },
              L('共 7 段音频；交卷前可自由作答，00:00 自动交卷。', '7 audio sets; auto-submits at 00:00.')),
          ),
          h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
            h(Btn, {
              variant: 'ghost',
              size: 'sm',
              icon: showStems ? 'eye-off' : 'eye',
              onClick: toggleStems,
            }, showStems ? L('隐藏题干', 'Hide questions') : L('显示题干', 'Show questions')),
            h(Btn, { variant: 'ghost', size: 'sm', icon: 'x', onClick: exitPaper }, L('退出', 'Exit')),
            h(Btn, {
              variant: 'primary', size: 'sm', icon: 'check',
              disabled: paperBusy,
              onClick: () => setPaperConfirm(true),
            }, L('交卷', 'Submit')),
          ),
        ),
      ),
      paper.sets.map((set) => h(Card, {
        key: set.id,
        title: `${ListeningKindLabel(set.kind)} · ${set.title}`,
        subtitle: `${Number(set.minutes) || 0} ${L('分钟', 'min')} · ${set.questions.length} ${L('题', 'questions')}`,
        right: h('div', { className: 'ec-row', style: { gap: 6, flexWrap: 'wrap' } },
          h(Btn, {
            variant: paperPlayingSet === set.id ? 'primary' : 'outline',
            size: 'sm',
            icon: paperPlayingSet === set.id ? 'pause' : 'play',
            disabled: !speechReady || set.script.length === 0,
            onClick: () => paperPlaySet(set),
          }, paperPlayingSet === set.id ? L('停止', 'Stop') : L('播放', 'Play')),
          h(Btn, {
            variant: 'ghost', size: 'sm', icon: paperScriptOpen[set.id] ? 'eye-off' : 'eye',
            onClick: () => setPaperScriptOpen((previous) => Object.assign({}, previous, { [set.id]: !previous[set.id] })),
          }, paperScriptOpen[set.id] ? L('隐藏原文', 'Hide script') : L('原文', 'Script')),
        ),
      },
        paperPlayingSet === set.id && set.script[paperLine]
          ? h('div', { className: 'ec-listening-now' },
            `${set.script[paperLine].speaker ? `${set.script[paperLine].speaker}: ` : ''}${set.script[paperLine].text}`)
          : null,
        paperScriptOpen[set.id]
          ? h('div', {
            style: {
              marginTop: 8,
              padding: '8px 10px',
              borderRadius: 8,
              background: 'var(--dsw-alias-bg-layer-2, #f2f4f7)',
              fontSize: 12.5,
              lineHeight: 1.7,
              color: 'var(--dsw-alias-label-secondary, #5c6370)',
              maxHeight: 220,
              overflow: 'auto',
            },
          },
          set.script.map((line, index) => h('div', { key: index },
            `${line.speaker ? `${line.speaker}: ` : ''}${line.text}`)))
          : null,
        set.questions.map((question, index) => h('div', { key: question.id, className: 'ec-listening-paper-q' },
          h('div', { className: 'ec-small', style: { fontWeight: 560, marginBottom: 8, lineHeight: 1.65 } },
            `${(paper.numbers[set.id] || 1) + index}. ${showStems && question.stem ? String(question.stem) : L('（问题在音频中朗读）', '(Question read in the audio)')}`),
          h(QuestionOptions, {
            options: Array.isArray(question.options) ? question.options : [],
            value: (paper.answers[set.id] || {})[question.id],
            onChange: (key) => paperSetAnswer(set.id, question.id, key),
            disabled: paperBusy,
          }),
        )),
      )),
      paperConfirm
        ? h(Modal, {
          title: L('确认交卷？', 'Submit the paper?'),
          subtitle: L(`还有 ${paper.totalQuestions - answeredTotal} 题未答，未答按错误计分。`, `${paper.totalQuestions - answeredTotal} unanswered questions will be marked wrong.`),
          onClose: () => setPaperConfirm(false),
          footer: h('div', { className: 'ec-row', style: { gap: 8 } },
            h(Btn, { variant: 'outline', onClick: () => setPaperConfirm(false) }, L('继续做题', 'Keep working')),
            h(Btn, { variant: 'primary', icon: 'check', onClick: () => submitPaper({ auto: false }), disabled: paperBusy },
              paperBusy ? L('交卷中…', 'Submitting…') : L('确认交卷', 'Submit')),
          ),
        },
        h('div', { className: 'ec-small ec-muted', style: { lineHeight: 1.7 } },
          L('交卷后会统一出分，并展示每一题的正确答案与中文解析。', 'You will get a score and per-question review after submitting.')))
        : null,
    );
  };

  // -------------------------------------------------------------------------
  // 每日一听 / 真题听力 / 查生词 / 跟读模仿
  // -------------------------------------------------------------------------

  const markDailyDoneIfNeeded = (setId) => {
    try {
      const saved = readLocal('daily-listening', null);
      if (!saved || !saved.setId || !setId) return;
      if (String(saved.setId) !== String(setId)) return;
      writeLocal('daily-done', { date: saved.date, setId: saved.setId });
    } catch {
      // ignore storage errors
    }
  };

  const searchLookupWord = async () => {
    const query = String(wordLookup.input || '').trim();
    if (!query) return;
    const seq = wordLookupSeqRef.current + 1;
    wordLookupSeqRef.current = seq;
    setWordLookup((previous) => Object.assign({}, previous, { loading: true, error: null }));
    try {
      const data = await api.get('/words/search?q=' + encodeURIComponent(query) + '&limit=8');
      if (!mountedRef.current || wordLookupSeqRef.current !== seq) return;
      setWordLookup((previous) => Object.assign({}, previous, {
        loading: false,
        results: Array.isArray(data && data.results) ? data.results : [],
      }));
    } catch (error) {
      if (!mountedRef.current || wordLookupSeqRef.current !== seq) return;
      setWordLookup((previous) => Object.assign({}, previous, { loading: false, error: describeError(error) }));
    }
  };

  const addLookupWord = async (entry) => {
    const word = entry && entry.word ? String(entry.word) : '';
    if (!word) return;
    setWordLookup((previous) => Object.assign({}, previous, { adding: word }));
    try {
      await api.post('/words/add', { word, source: 'lookup' });
      if (!mountedRef.current) return;
      setWordLookup((previous) => Object.assign({}, previous, {
        adding: '',
        results: (previous.results || []).map((item) => (item && item.word === word ? Object.assign({}, item, { inBook: true }) : item)),
      }));
      toast(L('已加入生词本，去「词汇」复习。', 'Added to your word notebook.'), 'success');
      if (reload) reload();
    } catch (error) {
      if (!mountedRef.current) return;
      setWordLookup((previous) => Object.assign({}, previous, { adding: '' }));
      toast(describeError(error), 'error');
    }
  };

  const playShadowLine = () => {
    const line = script[clampNumber(shadow.line, 0, Math.max(0, script.length - 1))];
    if (!line) return;
    if (!speechReady) {
      toast(L('当前浏览器不支持朗读。', 'Speech synthesis is unavailable.'), 'warn');
      return;
    }
    Speech.stopSpeaking();
    const voice = Speech.pickVoice(settings.ttsVoice);
    Speech.speak(line.text, { rate: Number(rate) || 1, voiceName: (voice && voice.name) || '' }).catch(() => {});
  };

  const shadowNext = (delta) => {
    Speech.stopSpeaking();
    setShadow((previous) => Object.assign({}, previous, {
      line: clampNumber((Number(previous.line) || 0) + delta, 0, Math.max(0, script.length - 1)),
    }));
  };

  const startShadowRecord = async () => {
    if (shadow.recording || shadow.busy) return;
    if (!Speech.recordingSupported()) {
      toast(L('当前浏览器不支持录音，可以直接跟读。', 'Recording is unavailable; shadow along without recording.'), 'warn');
      return;
    }
    setShadow((previous) => Object.assign({}, previous, { busy: true }));
    try {
      Speech.stopSpeaking();
      const recorder = await Speech.startRecording();
      if (!mountedRef.current) return;
      if (!recorder) {
        setShadow((previous) => Object.assign({}, previous, { busy: false }));
        toast(L('无法开始录音，请检查浏览器麦克风权限。', 'Could not start recording. Check microphone permission.'), 'warn');
        return;
      }
      shadowRecorderRef.current = recorder;
      setShadow((previous) => Object.assign({}, previous, { busy: false, recording: true }));
    } catch (error) {
      if (!mountedRef.current) return;
      setShadow((previous) => Object.assign({}, previous, { busy: false, recording: false }));
      toast(describeError(error), 'error');
    }
  };

  const stopShadowRecord = async () => {
    const recorder = shadowRecorderRef.current;
    if (!recorder) return;
    shadowRecorderRef.current = null;
    setShadow((previous) => Object.assign({}, previous, { recording: false, busy: true }));
    try {
      const blob = await recorder.stop();
      if (!mountedRef.current) return;
      if (!blob) {
        setShadow((previous) => Object.assign({}, previous, { busy: false }));
        toast(L('没有录到声音。', 'Nothing was recorded.'), 'warn');
        return;
      }
      if (shadowUrlRef.current) {
        try {
          URL.revokeObjectURL(shadowUrlRef.current);
        } catch {
          // ignore URL races
        }
        shadowUrlRef.current = '';
      }
      const url = URL.createObjectURL(blob);
      shadowUrlRef.current = url;
      setShadow((previous) => Object.assign({}, previous, { busy: false, recordUrl: url }));
    } catch (error) {
      if (!mountedRef.current) return;
      setShadow((previous) => Object.assign({}, previous, { busy: false }));
      toast(describeError(error), 'error');
    }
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
    const embedded = ListeningRealEmbeddedBank();
    if (embedded) {
      if (!mountedRef.current) return;
      setReal({ status: 'list', line: realSource, bank: embedded, error: null });
      toast(L('已加载本地真题库（' + String(Object.keys(embedded).length) + ' 套，音频已下载到本地）。', 'Loaded the local paper bank.'), 'success');
      return;
    }
    setReal({ status: 'loading', line: realSource, bank: null, error: null });
    try {
      const response = await fetch(ListeningRealPaperSource(realSource).bank, { cache: 'force-cache' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const bank = await response.json();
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
    Object.keys(sections).forEach((sectionKey) => {
      ListeningRealPaperOrderedQuestions(sections[sectionKey]).forEach((question) => {
        const qid = String(question.q_num);
        const expected = String(answerKey[qid] || '').toUpperCase();
        const chosen = String(answers[qid] || '').toUpperCase();
        total += 1;
        if (chosen && chosen === expected) {
          correct += 1;
          weighted += ListeningRealPaperWeight(qid);
        }
      });
    });
    const score = Math.round(weighted * 2) / 2;
    const elapsed = Math.max(0, Math.round((Date.now() - (current.startedAt || Date.now())) / 1000));
    let history = {};
    try {
      history = readLocal('real-paper-history', {}) || {};
    } catch {
      history = {};
    }
    const previousBest = history[current.paperId] || {};
    const bestScore = Math.max(Number(previousBest.score) || 0, score);
    history[current.paperId] = {
      at: Date.now(),
      lastAt: Date.now(),
      score: bestScore,
      correct,
      total,
      lastScore: score,
      attempts: (Number(previousBest.attempts) || 0) + 1,
    };
    try {
      writeLocal('real-paper-history', history);
    } catch {
      // ignore storage errors
    }
    ListeningRealProgressClear(current.paperId);
    setRealConfirm(null);
    setReal(Object.assign({}, current, { status: 'result', score, correct, total, elapsed }));
    toast(L('已交卷：真题听力按 248.5 分制出分。', 'Submitted; graded on the 248.5 scale.'), 'success');
    if (reload) reload();
  };

  const renderLookupBox = () => {
    const lookup = wordLookup;
    const results = Array.isArray(lookup.results) ? lookup.results : [];
    return h(Card, {
      title: L('查生词', 'Word lookup'),
      subtitle: L('做题时遇到生词，查一下并加入生词本。', 'Look up unfamiliar words and add them to your notebook.'),
    },
      h('div', { className: 'ec-row', style: { gap: 8 } },
        h(Input, {
          value: lookup.input,
          placeholder: L('输入英文单词，如 abandon', 'Type a word, e.g. abandon'),
          onChange: (value) => setWordLookup((previous) => Object.assign({}, previous, { input: value })),
          onKeyDown: (event) => {
            if (event.key === 'Enter') searchLookupWord();
          },
        }),
        h(Btn, { variant: 'primary', size: 'sm', icon: 'search', disabled: lookup.loading, onClick: searchLookupWord },
          lookup.loading ? L('查询中…', 'Searching…') : L('查询', 'Search')),
      ),
      lookup.error ? h(ErrorNotice, { error: lookup.error, onRetry: searchLookupWord }) : null,
      results.length > 0
        ? h('div', { className: 'ec-listening-lookup-results' },
          results.slice(0, 5).map((entry) => {
            const inBook = Boolean(entry && (entry.inBook || entry.isInBook));
            return h('div', { key: String(entry.word || Math.random()), className: 'ec-list-item', style: { alignItems: 'flex-start' } },
              h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
                h('div', { className: 'ec-row', style: { gap: 8 } },
                  h('span', { className: 'ec-h3', style: { margin: 0 } }, String(entry.word || '')),
                  entry.phonetic ? h('span', { className: 'ec-small ec-muted ec-mono' }, String(entry.phonetic)) : null,
                ),
                h('div', { className: 'ec-small ec-muted', style: { marginTop: 4, lineHeight: 1.6 } },
                  String(entry.translation || entry.definition || '')),
              ),
              h(Btn, {
                variant: inBook ? 'ghost' : 'outline',
                size: 'sm',
                icon: inBook ? 'check' : 'plus',
                disabled: inBook || lookup.adding === entry.word,
                onClick: () => addLookupWord(entry),
              }, inBook
                ? L('已在生词本', 'In notebook')
                : lookup.adding === entry.word
                  ? L('加入中…', 'Adding…')
                  : L('加入生词本', 'Add')),
            );
          }))
        : null,
      lookup.results && results.length === 0
        ? h('div', { className: 'ec-small ec-muted', style: { marginTop: 8 } }, L('没有找到匹配单词。', 'No matching word.'))
        : null,
      h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 8 } },
        L('提示：也可以在文章/原文里双击或划词直接查询。', 'Tip: double-click or select a word in the article/script to look it up.')),
    );
  };

  const renderShadow = () => {
    if (!detail) return null;
    const lines = script;
    const currentLine = lines[clampNumber(shadow.line, 0, Math.max(0, lines.length - 1))] || null;
    return h(Card, {
      title: L('跟读模仿（影子练习）', 'Shadowing practice'),
      subtitle: L('听原句 → 录音跟读 → 回放对比语音语调。', 'Listen, record yourself, then compare with the original.'),
      right: h('span', { className: 'ec-small ec-muted ec-mono' },
        L('第 ', 'line ') + String(Math.min(shadow.line + 1, Math.max(1, lines.length))) + ' / ' + String(lines.length)),
    },
      currentLine
        ? h('div', { className: 'ec-listening-shadow-text' },
          currentLine.speaker ? h('span', { className: 'ec-mono ec-small ec-muted' }, currentLine.speaker + ': ') : null,
          currentLine.text)
        : h('div', { className: 'ec-small ec-muted' }, L('这组听力没有原文，无法跟读。', 'No script available for shadowing.')),
      h('div', { className: 'ec-row', style: { marginTop: 10, gap: 8, flexWrap: 'wrap' } },
        h(Btn, { variant: 'outline', size: 'sm', icon: 'volume', disabled: !speechReady, onClick: playShadowLine },
          L('播放原句', 'Play line')),
        shadow.recording
          ? h(Btn, { variant: 'danger', size: 'sm', icon: 'pause', disabled: shadow.busy, onClick: stopShadowRecord },
            L('停止录音', 'Stop'))
          : h(Btn, { variant: 'primary', size: 'sm', icon: 'mic', disabled: shadow.busy || !Speech.recordingSupported(), onClick: startShadowRecord },
            L('录音跟读', 'Record')),
        h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-left', onClick: () => shadowNext(-1) }, L('上一句', 'Prev')),
        h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-right', onClick: () => shadowNext(1) }, L('下一句', 'Next')),
      ),
      shadow.recordUrl
        ? h('div', { style: { marginTop: 10 } },
          h('div', { className: 'ec-small ec-muted', style: { marginBottom: 6 } }, L('我的跟读回放', 'My recording')),
          h('audio', { controls: true, src: shadow.recordUrl, style: { width: '100%' } }))
        : null,
      !Speech.recordingSupported() && !shadow.recordUrl
        ? h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 8 } },
          L('当前浏览器不支持录音；可以先逐句跟读（不录音）。', 'Recording is unavailable; shadow line by line without recording.'))
        : null,
    );
  };

  const renderDailyStatus = () => {
    if (!detail || !dailyPlan.item || String(dailyPlan.item.id) !== String(detail.id)) return null;
    return h(Card, {
      title: L('今日一听', "Today's listening"),
      subtitle: dailyPlan.doneToday
        ? L('今天这篇已经完成，明天再来一篇。', 'Done for today — one more tomorrow.')
        : L('流程：听音频 → 做题 → 核对答案 → 查生词 → 跟读模仿。', 'Listen → answer → check → look up words → shadow.'),
    },
      h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
        dailyPlan.doneToday
          ? h(Pill, { tone: 'ok' }, h(Icon, { name: 'check', size: 12 }), L('今日已完成', 'Done today'))
          : h(Pill, { tone: 'warn' }, L('今日任务', 'Today')),
        h('span', { className: 'ec-small ec-muted' }, L('提交本篇成绩后自动记为完成。', 'Submitting this set marks today as done.')),
      ));
  };

  const renderRealList = () => {
    const realBankCount = ListeningRealBankPaperCount((real && real.bank) || null);
    const store = real || {};
    const bank = store.bank || {};
    const ids = ListeningRealBankPaperIds(bank).sort().reverse();
    const source = ListeningRealPaperSource(store.line || realSource);
    let history = {};
    try {
      history = readLocal('real-paper-history', {}) || {};
    } catch {
      history = {};
    }
    const daily = ListeningRealDailyPaper(bank, history);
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
        ),
      ),
      h(SectionHead, {
        title: L('真题听力 · ' + String(ids.length) + ' 套', 'Past CET-6 listening papers'),
        desc: source.id === 'local'
          ? L('题库与音频已下载到插件本地（data/listening-audio），播放不再依赖网络。', 'Bank and audio are stored locally; playback no longer needs the network.')
          : L('当前用在线线路：音频会从 CDN / GitHub 流式加载（每套约 5MB）；本地线路无需联网。', 'Online source: audio streams from CDN / GitHub (~5MB per paper); local source needs no network.'),
      }),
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
        ids.map((paperId) => {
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
            h('span', { style: { flex: '0 0 auto', color: 'var(--dsw-alias-brand-primary, #5b6cff)' } },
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
            h(Icon, { name: 'chevron-right', size: 15, style: { color: 'var(--dsw-alias-label-tertiary, #8a8f98)' } }),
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
        h('div', { className: 'ec-row-between', style: { gap: 10, flexWrap: 'wrap' } },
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
          className: 'ec-listening-real-audio',
          controls: true,
          preload: 'none',
          src: audioUrl,
          onError: () => {
            if (audioSource.id === 'local') {
              toast(L('本地音频未找到，已自动切换在线线路。请先运行 node scripts/build-real-listening.mjs 下载音频。', 'Local audio missing — switched to the online source. Run the build script to download audio.'), 'warn');
              changeRealSource('jsdelivr', false);
            } else {
              toast(L('音频加载失败：可切换「本地音频」或另一条在线线路后重试。', 'Audio failed to load — switch source and retry.'), 'error');
            }
          },
        }),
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

  // -------------------------------------------------------------------------
  // 逐句听写（精听）
  // -------------------------------------------------------------------------

  const dictationLine = (index) => script[clampNumber(Number(index) || 0, 0, Math.max(0, script.length - 1))] || null;

  const playDictationLine = (index) => {
    const line = dictationLine(index);
    if (!line || !speechReady) return;
    Speech.stopSpeaking();
    const voice = Speech.pickVoice(settings.ttsVoice);
    Speech.speak(line.text, { rate: Number(rate) || 1, voiceName: (voice && voice.name) || '' }).catch(() => {});
  };

  const startDictation = () => {
    if (script.length === 0) {
      toast(L('这组听力还没有原文，暂时无法听写。', 'This set has no script for dictation yet.'), 'warn');
      return;
    }
    if (!speechReady) {
      toast(L('当前浏览器不支持朗读，无法进行听写。', 'Speech synthesis is unavailable; dictation needs TTS.'), 'warn');
      return;
    }
    stopPlayback();
    setShowScript(false);
    setDictation({ index: 0, input: '', checked: false, correct: false, revealed: false, results: [], done: false });
    playDictationLine(0);
  };

  const exitDictation = () => {
    Speech.stopSpeaking();
    setDictation(null);
  };

  const checkDictation = () => {
    const current = dictation;
    if (!current || current.checked || current.revealed) return;
    const line = dictationLine(current.index);
    if (!line) return;
    const expected = ListeningNormalizeDictation(line.text);
    const typed = ListeningNormalizeDictation(current.input);
    const correct = typed !== '' && typed === expected;
    setDictation(Object.assign({}, current, {
      checked: true,
      correct,
      results: current.results.concat({ index: current.index, text: line.text, typed: current.input, correct }),
    }));
    toast(correct
      ? L('这句写对了，继续。', 'Correct — keep going.')
      : L('没写对，看看原句再继续。', 'Not quite — check the line and continue.'), correct ? 'success' : 'warn');
  };

  const revealDictation = () => {
    const current = dictation;
    if (!current || current.revealed) return;
    setDictation(Object.assign({}, current, { revealed: true }));
  };

  const nextDictation = () => {
    const current = dictation;
    if (!current) return;
    if (!current.checked && !current.revealed) {
      toast(L('先检查或显示答案，再进入下一句。', 'Check your answer or reveal the line first.'), 'warn');
      return;
    }
    if (current.index >= script.length - 1) {
      Speech.stopSpeaking();
      setDictation(Object.assign({}, current, { done: true }));
      return;
    }
    const nextIndex = current.index + 1;
    setDictation(Object.assign({}, current, {
      index: nextIndex, input: '', checked: false, correct: false, revealed: false,
    }));
    playDictationLine(nextIndex);
  };

  const resetDictation = () => {
    stopPlayback();
    setDictation({ index: 0, input: '', checked: false, correct: false, revealed: false, results: [], done: false });
    playDictationLine(0);
  };

  // -------------------------------------------------------------------------
  // List / detail rendering
  // -------------------------------------------------------------------------

  const renderList = () => {
    // Only past papers are shown now, so the tab can render immediately instead of
    // waiting for the legacy /listening/list request (which always returns an empty set).
    const payload = listRequest.data || {};
    const allItems = Array.isArray(payload.items) ? payload.items : [];
    const history = payload.history || {};
    if (allItems.length === 0) {
      const realBankCount = ListeningRealBankPaperCount(null);
      let realDone = 0;
      try {
        realDone = Object.keys(readLocal('real-paper-history', {}) || {}).length;
      } catch {
        realDone = 0;
      }
      return h('div', null,
        h(SectionHead, {
          first: true,
          title: L('真题听力', 'Past CET-6 listening'),
          desc: L('练习内容只保留历年真题：真实考场音频 + 官方选项，25 题按 248.5 分计。', 'Only past papers: real exam audio + official options, 25 questions, 248.5 pts.'),
        }),
        h(Card, {
          className: 'ec-listening-real-entry',
          title: L(`真题听力 · 共 ${realBankCount} 套`, `Past CET-6 listening · ${realBankCount} papers`),
          subtitle: L('公开题库 astrbot_plugin_cet6：真实考场音频 + 官方选项；音频已下载到本地，无需联网。', 'Public astrbot_plugin_cet6 bank: real exam audio + official options; audio is stored locally.'),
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
            L('说明：题目全部来自历年真题；音频已下载到插件本地（data/listening-audio），默认走本地线路，离线也能听。若本地文件缺失会自动回退在线 CDN。', 'All items are past papers; audio is stored locally (data/listening-audio). Local source works offline; missing files fall back to the CDN.')),
          ListeningRealAnswerSummary()
        ),
      );
    }

    const visible = kindFilter === 'all' ? allItems : allItems.filter((item) => item.kind === kindFilter);
    const groups = ListeningKindOrder.map((kind) => ({
      kind,
      items: visible.filter((item) => item.kind === kind),
    }));
    const otherItems = visible.filter((item) => ListeningKindOrder.indexOf(item.kind) < 0);
    if (otherItems.length > 0) groups.push({ kind: '__other', items: otherItems });
    const nonEmptyGroups = groups.filter((group) => group.items.length > 0);

    const paperBest = paperBestOf();
    let realHistoryCount = 0;
    try {
      const savedReal = readLocal('real-paper-history', {}) || {};
      realHistoryCount = Object.keys(savedReal).length;
    } catch {
      realHistoryCount = 0;
    }
    const flatPaperCounts = ListeningKindOrder
      .map((kind) => {
        const count = allItems.filter((item) => item && item.kind === kind).reduce((sum, item) => sum + (Number(item.questionCount) || 0), 0);
        return { kind, count };
      })
      .map((entry) => `${ListeningKindLabel(entry.kind)} ${entry.count}`)
      .join(' + ') + ` · ${L('共', 'total')} ${allItems.filter((item) => item && ListeningKindOrder.indexOf(item.kind) >= 0).reduce((sum, item) => sum + (Number(item.questionCount) || 0), 0)} ${L('题', 'questions')} · ${L('按 248.5 分计', '248.5 pts')}`;

    return h('div', null,
      h(SectionHead, {
        first: true,
        title: L('听力训练', 'Listening practice'),
        desc: L('逐句播放原文，先听再作答，提交后看逐题解析。', 'Play line by line, answer, then review each question.'),
        right: h(Segmented, {
          options: [{ value: 'all', label: L('全部', 'All') }]
            .concat(ListeningKindOrder.map((kind) => ({ value: kind, label: ListeningKindLabel(kind) }))),
          value: kindFilter,
          onChange: setKindFilter,
          size: 'sm',
        }),
      }),
      h(Card, {
        className: 'ec-listening-paper-entry',
        title: L('整套听力 · 25 题（仿真卷）', 'Full listening paper · 25 questions'),
        subtitle: flatPaperCounts,
        right: h(Btn, {
          variant: 'primary',
          icon: 'play',
          disabled: listRequest.loading || paperBusy,
          onClick: startPaper,
        }, paperBusy ? L('准备中…', 'Preparing…') : L('开始整套听力', 'Start paper')),
      },
        h('div', { className: 'ec-small ec-muted', style: { lineHeight: 1.7 } },
          L('按真实考试节奏一次做完 7 段音频（长对话 8 + 篇章 7 + 讲座 10），每段点「播放」听音频再作答；交卷后统一出分并逐题解析。素材为原创仿真题，非历年真题。',
            'Work through all 7 audio sets in one timed run, then get one score with per-question review. Original mock material, not past papers.')),
        paperBest
          ? h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 6 } },
            L(`上次成绩：${paperBest.correct}/${paperBest.totalQuestions} 题 · ${paperBest.score}/248.5 分`,
              `Last paper: ${paperBest.correct}/${paperBest.totalQuestions} · ${paperBest.score}/248.5`))
          : null,
      ),
      h(Card, {
        className: 'ec-listening-daily',
        title: L('今日一听', "Today's listening"),
        subtitle: dailyPlan.item
          ? ListeningKindLabel(dailyPlan.item.kind) + ' · ' + String(Number(dailyPlan.item.minutes) || 0) + ' ' + L('分钟', 'min') + ' · ' + String(Number(dailyPlan.item.questionCount) || 0) + ' ' + L('题', 'questions')
          : L('每天一篇：听 → 做题 → 核对 → 查生词 → 跟读', 'One piece a day: listen → answer → check → look up → shadow.'),
        right: h(Btn, {
          variant: dailyPlan.doneToday ? 'outline' : 'primary',
          icon: dailyPlan.doneToday ? 'check' : 'headphones',
          disabled: !dailyPlan.item,
          onClick: () => dailyPlan.item && openSet(dailyPlan.item.id),
        }, dailyPlan.doneToday ? L('今日已完成 ✓', 'Done today ✓') : L('开始今日听力', "Start today's")),
      },
        h('div', { className: 'ec-small ec-muted', style: { lineHeight: 1.7 } },
          dailyPlan.item
            ? L('今天的任务：' + String(dailyPlan.item.title || dailyPlan.item.id) + '。做完题后可以查生词、再跟读模仿一遍。', 'Today: ' + String(dailyPlan.item.title || dailyPlan.item.id) + '. After answering, look up words and shadow the script.')
            : L('听力内容准备中…', 'Listening content is loading…')),
      ),
      h(Card, {
        className: 'ec-listening-real-entry',
        title: L(`真题听力 · 共 ${realBankCount} 套`, `Past CET-6 listening · ${realBankCount} papers`),
        subtitle: L('接入公开题库 astrbot_plugin_cet6：真实考场音频 + 官方选项，25 题按 248.5 分计。', 'Public astrbot_plugin_cet6 bank: real exam audio + options, 25 questions, 248.5 pts.'),
        right: h(Btn, {
          variant: 'outline',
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
          realHistoryCount > 0 ? h(Pill, { tone: 'ok' }, L('已做 ', 'Done ') + String(realHistoryCount) + ' ' + L('套', 'papers')) : null,
        ),
        real && real.error
          ? h('div', { className: 'ec-listening-real-error' }, L('加载失败：', 'Load failed: ') + String(real.error))
          : null,
        h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 6 } },
          L('说明：音频来自 GitHub 公开仓库（每套约 5MB）；若页面安全策略拦截外部资源，请切换线路或先用「整套听力（仿真卷）」。', 'Audio is hosted on GitHub (~5MB/paper); if the page blocks external media, switch source or use the mock paper.')),
      ),
      nonEmptyGroups.length === 0
        ? h(Empty, {
          icon: 'headphones',
          title: L('该分类暂无内容', 'Nothing in this category'),
          desc: L('内容包尚未生成，稍后刷新再试。', 'The content pack has not been generated yet. Refresh later.'),
        })
        : nonEmptyGroups.map((group) => h('div', { key: group.kind },
          h(DividerLabel, {
            label: group.kind === '__other' ? L('其它', 'Other') : ListeningKindLabel(group.kind),
            style: { margin: '14px 0 8px' },
          }),
          h('div', { className: 'ec-list' },
            group.items.map((item) => {
              const historyInfo = ListeningHistoryOf(history, item.id);
              const bestPercent = historyInfo && historyInfo.total > 0 ? percentOf(historyInfo.best, historyInfo.total) : 0;
              const meta = [
                `${Number(item.minutes) || 0} ${L('分钟', 'min')}`,
                `${Number(item.questionCount) || 0} ${L('题', 'questions')}`,
              ];
              if (historyInfo && historyInfo.attempts > 0) {
                meta.push(L(`练过 ${historyInfo.attempts} 次`, `${historyInfo.attempts} attempts`));
              }
              return h('button', {
                key: item.id,
                type: 'button',
                className: 'ec-list-item',
                onClick: () => openSet(item.id),
              },
                h('span', { style: { flex: '0 0 auto', color: 'var(--dsw-alias-brand-primary, #5b6cff)' } },
                  h(Icon, { name: 'headphones', size: 18 })),
                h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
                  h('div', { className: 'ec-h3', style: { margin: 0 } }, item.title || item.id),
                  h('div', { className: 'ec-tiny ec-muted' }, meta.join(' · ')),
                ),
                historyInfo && historyInfo.total > 0
                  ? h(Pill, { tone: bestPercent >= 60 ? 'ok' : 'warn' },
                    h(Icon, { name: 'target', size: 12 }),
                    `${L('最佳', 'Best')} ${historyInfo.best}/${historyInfo.total}`)
                  : null,
                h(Icon, { name: 'chevron-right', size: 15, style: { color: 'var(--dsw-alias-label-tertiary, #8a8f98)' } }),
              );
            }),
          ),
        )),
    );
  };

  const renderPlayer = () => {
    const current = script[currentLine] || null;
    return h(Card, {
      title: L('播放器', 'Player'),
      right: h(Segmented, { options: ListeningRateOptions, value: rate, onChange: changeRate, size: 'sm' }),
    },
      h('div', { className: 'ec-row' },
        playing
          ? h(Btn, { variant: 'primary', icon: 'pause', onClick: stopPlayback }, L('停止播放', 'Stop'))
          : h(Btn, {
            variant: 'primary',
            icon: 'play',
            disabled: !speechReady || script.length === 0,
            onClick: () => startPlayback(0),
          }, L('播放全文', 'Play all')),
        h('span', { className: 'ec-small ec-muted' },
          playing
            ? L(`正在播放第 ${currentLine + 1} / ${script.length} 句`, `Playing line ${currentLine + 1} / ${script.length}`)
            : L(`共 ${script.length} 句`, `${script.length} lines`)),
      ),
      !speechReady
        ? h('div', { style: { marginTop: 8 } },
          h(Pill, { tone: 'warn' },
            h(Icon, { name: 'volume-off', size: 12 }),
            L('浏览器不支持朗读，可直接看原文作答。', 'Speech synthesis is unavailable; read the script instead.')))
        : null,
      playing && current
        ? h('div', { className: 'ec-listening-now' }, `${current.speaker ? `${current.speaker}: ` : ''}${current.text}`)
        : null,
      h('div', { className: 'ec-row', style: { marginTop: 10, gap: 18 } },
        h('div', { className: 'ec-row', style: { gap: 6 } },
          h(Toggle, { checked: showScript, onChange: () => setShowScript(!showScript) }),
          h('button', { type: 'button', className: 'ec-linkish ec-small', onClick: () => setShowScript(!showScript) },
            L('显示原文', 'Show script')),
        ),
        detail && detail.translation
          ? h('div', { className: 'ec-row', style: { gap: 6 } },
            h(Toggle, { checked: showTranslation, onChange: () => setShowTranslation(!showTranslation) }),
            h('button', { type: 'button', className: 'ec-linkish ec-small', onClick: () => setShowTranslation(!showTranslation) },
              L('显示翻译', 'Show translation')),
          )
          : null,
      ),
    );
  };

  const renderScript = () => {
    if (!showScript && !showTranslation) return null;
    const translation = detail && detail.translation ? String(detail.translation) : '';
    const translationParagraphs = translation.split(/\n+/).map((line) => line.trim()).filter(Boolean);
    return h(Card, null,
      showScript
        ? h('div', null,
          h('div', { className: 'ec-h3' },
            L('听力原文', 'Script'),
            h('span', { className: 'ec-tiny ec-faint', style: { marginLeft: 8, fontWeight: 400 } },
              L('点击任意句可从该句开始播放', 'Click a line to play from there'))),
          h('div', { style: { marginTop: 6 } },
            script.map((line, index) => h('div', {
              key: index,
              className: 'ec-script-line ec-listening-line',
              'data-active': playing && index === currentLine ? 'true' : 'false',
              role: speechReady ? 'button' : undefined,
              tabIndex: speechReady ? 0 : undefined,
              onClick: speechReady ? () => startPlayback(index) : undefined,
              onKeyDown: speechReady ? (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  startPlayback(index);
                }
              } : undefined,
              title: speechReady ? L('从这里开始播放', 'Play from here') : undefined,
            },
              h('span', { className: 'ec-speaker' }, line.speaker || ''),
              h('div', { className: 'ec-script-text' }, line.text),
            )),
          ))
        : null,
      showTranslation && translationParagraphs.length > 0
        ? h('div', { className: showScript ? 'ec-listening-translation' : '' },
          h('div', { className: 'ec-h3', style: { marginBottom: 6 } }, L('参考译文', 'Translation')),
          translationParagraphs.map((paragraph, index) => h('p', {
            key: index,
            className: 'ec-small ec-muted',
            style: { margin: '0 0 6px', lineHeight: 1.7 },
          }, paragraph)))
        : null,
    );
  };

  const renderResultDetails = () => {
    const details = result && Array.isArray(result.details) ? result.details : [];
    if (details.length === 0) {
      return h(Empty, {
        icon: 'check',
        title: L('已提交', 'Submitted'),
        desc: L('没有返回逐题信息，可以点"重做"再练一次。', 'No per-question details were returned. Try the set again.'),
      });
    }
    return h('div', null,
      h('div', { className: 'ec-h2', style: { marginBottom: 10 } }, L('逐题解析', 'Question review')),
      details.map((item, index) => {
        const question = questions.find((candidate) => candidate.id === item.qid) || null;
        return h(Card, {
          key: item.qid || index,
          title: L(`第 ${index + 1} 题`, `Question ${index + 1}`),
          right: h(Pill, { tone: item.correct ? 'ok' : 'bad' },
            item.correct ? L('正确', 'Correct') : L('错误', 'Wrong')),
        },
          question && question.stem
            ? h('div', { className: 'ec-small', style: { fontWeight: 540, marginBottom: 8, lineHeight: 1.65 } },
              String(question.stem))
            : null,
          h(QuestionOptions, {
            options: question && Array.isArray(question.options) ? question.options : [],
            value: item.your,
            revealed: true,
            answer: item.answer,
            disabled: true,
          }),
          h('div', { className: 'ec-small', style: { marginTop: 8 } },
            h('span', { className: 'ec-muted' }, L('你的答案：', 'Your answer: ')),
            h('span', { className: 'ec-mono' }, item.your ? String(item.your) : '—'),
            h('span', { className: 'ec-faint', style: { margin: '0 6px' } }, '·'),
            h('span', { className: 'ec-muted' }, L('正确答案：', 'Answer: ')),
            h('span', { className: 'ec-mono' }, item.answer ? String(item.answer) : '—'),
          ),
          item.explanation
            ? h('div', { className: 'ec-listening-explanation' }, String(item.explanation))
            : null,
        );
      }),
    );
  };

  const renderDictation = () => {
    if (!dictation) {
      return h(Card, {
        title: L('逐句听写', 'Line dictation'),
        subtitle: L('精听训练：播一句、写一句，再核对原文。', 'Intensive listening: play one line, type it, then check the script.'),
        right: h(Btn, {
          variant: 'outline', size: 'sm', icon: 'pen',
          disabled: script.length === 0 || !speechReady,
          onClick: startDictation,
        }, L('开始听写', 'Start dictation')),
      },
        h('div', { className: 'ec-small ec-muted' },
          !speechReady
            ? L('当前浏览器不支持朗读，听写不可用。', 'TTS unavailable — dictation is disabled.')
            : L(`共 ${script.length} 句；写错会显示原句，可反复重听。`, `${script.length} lines; wrong answers reveal the script, replay anytime.`)),
      );
    }
    const totalLines = script.length;
    const correctCount = dictation.results.filter((item) => item.correct).length;
    if (dictation.done) {
      return h(Card, { title: L('听写完成', 'Dictation finished') },
        h('div', { className: 'ec-row', style: { gap: 14, alignItems: 'baseline' } },
          h('div', {
            className: 'ec-listening-score ec-mono',
            style: { color: correctCount >= totalLines * 0.6 ? 'var(--ec-ok)' : 'var(--ec-bad)' },
          }, `${correctCount}/${dictation.results.length}`),
          h('span', { className: 'ec-small ec-muted' }, L('句子写对数量', 'Lines correct')),
        ),
        h('div', { className: 'ec-row', style: { marginTop: 10 } },
          h(Btn, { variant: 'primary', size: 'sm', icon: 'rotate', onClick: resetDictation }, L('再听一遍', 'Restart')),
          h(Btn, { variant: 'outline', size: 'sm', onClick: exitDictation }, L('结束听写', 'Finish')),
        ),
      );
    }
    const line = dictationLine(dictation.index);
    const checked = dictation.checked || dictation.revealed;
    return h(Card, {
      title: L('逐句听写', 'Line dictation'),
      right: h('div', { className: 'ec-row', style: { gap: 8 } },
        h(Pill, { className: 'ec-mono' }, `${dictation.index + 1} / ${totalLines}`),
        h(Pill, { tone: 'ok' }, `${L('正确', 'Correct')} ${correctCount}`),
        h(Btn, { variant: 'ghost', size: 'sm', icon: 'x', title: L('退出听写', 'Exit dictation'), onClick: exitDictation }),
      ),
    },
      h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
        h(Btn, { variant: 'primary', size: 'sm', icon: 'volume', onClick: () => playDictationLine(dictation.index) }, L('播放本句', 'Play line')),
        h(Btn, { variant: 'outline', size: 'sm', icon: 'eye', onClick: revealDictation, disabled: dictation.revealed }, L('显示答案', 'Show answer')),
        h(Btn, {
          variant: 'outline', size: 'sm', icon: 'check',
          onClick: checkDictation,
          disabled: checked || dictation.input.trim() === '',
        }, L('检查', 'Check')),
        h(Btn, {
          variant: 'outline', size: 'sm', icon: 'arrow-right',
          onClick: nextDictation,
          disabled: !checked,
        }, dictation.index >= totalLines - 1 ? L('完成', 'Finish') : L('下一句', 'Next')),
      ),
      h(Textarea, {
        value: dictation.input,
        rows: 2,
        placeholder: L('写下你听到的英文…', 'Type the English you hear…'),
        disabled: checked,
        onChange: (value) => setDictation((current) => (current ? Object.assign({}, current, { input: value }) : current)),
        style: { marginTop: 10 },
      }),
      dictation.revealed && line
        ? h('div', { className: 'ec-dictation-answer' },
          h('div', { className: 'ec-small ec-muted' }, L('原句', 'Original line')),
          h('div', { className: 'ec-dictation-text' }, line.text))
        : null,
      dictation.checked && line
        ? h('div', { className: `ec-dictation-answer ${dictation.correct ? 'ec-dictation-ok' : 'ec-dictation-bad'}` },
          h('div', { className: 'ec-small ec-muted' }, dictation.correct ? L('写对了 ✓', 'Correct ✓') : L('参考原句', 'Original line')),
          h('div', { className: 'ec-dictation-text' }, line.text))
        : null,
    );
  };

  const renderQuestions = () => {
    if (result) return renderResultDetails();
    if (questions.length === 0) {
      return h(Empty, {
        icon: 'list',
        title: L('暂无题目', 'No questions'),
        desc: L('这组听力还没有配置题目。', 'This set has no questions yet.'),
      });
    }
    return h('div', null,
      h('div', { className: 'ec-row-between', style: { marginBottom: 10 } },
        h('div', { className: 'ec-h2' }, L('作答', 'Answer')),
        h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
          h('span', { className: 'ec-small ec-muted ec-mono' }, `${answeredCount}/${questions.length}`),
          h(Btn, {
            variant: 'ghost',
            size: 'sm',
            icon: showStems ? 'eye-off' : 'eye',
            onClick: toggleStems,
            title: L('考试模式默认隐藏题干；题干会在音频末尾朗读。', 'Exam mode hides question text; it is read aloud after the audio.'),
          }, showStems ? L('隐藏题干', 'Hide questions') : L('显示题干', 'Show questions')),
        ),
      ),
      !showStems
        ? h('div', { className: 'ec-tiny ec-muted', style: { marginBottom: 8 } },
          L('考试模式：题干不显示，会在音频末尾朗读（点「显示题干」可查看文本）。', 'Exam mode: question text is hidden and read aloud after the audio.'))
        : null,
      questions.map((question, index) => h(Card, {
        key: question.id || index,
        title: L(`第 ${index + 1} 题`, `Question ${index + 1}`),
      },
        h('div', { className: 'ec-small', style: { fontWeight: 540, marginBottom: 8, lineHeight: 1.65 } },
          showStems && question.stem
            ? String(question.stem)
            : L('（问题在音频中朗读）', '(Question read in the audio)')),
        h(QuestionOptions, {
          options: Array.isArray(question.options) ? question.options : [],
          value: answers[question.id],
          onChange: (key) => setAnswers((previous) => ({ ...previous, [question.id]: key })),
        }),
      )),
      h('div', { className: 'ec-row-between', style: { marginTop: 12 } },
        h('span', { className: 'ec-small ec-muted' },
          L(`还有 ${questions.length - answeredCount} 题未答`, `${questions.length - answeredCount} unanswered`)),
        h(Btn, { variant: 'primary', icon: 'check', onClick: attemptSubmit, disabled: submitting },
          submitting ? L('提交中…', 'Submitting…') : L('提交答案', 'Submit answers')),
      ),
    );
  };

  const renderScoreCard = () => {
    const correct = Number(result.correct) || 0;
    const total = Number(result.total) || questions.length || 0;
    const percent = Math.round(percentOf(correct, total));
    const good = percent >= 60;
    const elapsed = Math.max(0, totalSeconds - timer.seconds);
    return h(Card, null,
      h('div', { className: 'ec-row-between' },
        h('div', { className: 'ec-row', style: { gap: 14, alignItems: 'baseline' } },
          h('div', {
            className: 'ec-listening-score ec-mono',
            style: { color: good ? 'var(--ec-ok)' : 'var(--ec-bad)' },
          }, `${correct}/${total}`),
          h(Pill, { tone: good ? 'ok' : 'bad' },
            L(`正确率 ${percent}%`, `Accuracy ${percent}%`)),
          h('span', { className: 'ec-small ec-muted' }, `${L('用时', 'Time')} ${fmtClock(elapsed)}`),
        ),
        h('div', { className: 'ec-row' },
          h(Btn, {
            variant: 'outline',
            size: 'sm',
            icon: 'volume',
            disabled: !speechReady || script.length === 0,
            onClick: () => startPlayback(0),
          }, L('再听一遍', 'Listen again')),
          h(Btn, { variant: 'outline', size: 'sm', icon: 'rotate', onClick: redoSet }, L('重做', 'Redo')),
        ),
      ),
      h(ProgressBar, { value: correct, total: total > 0 ? total : 1, tone: good ? 'ok' : 'bad', style: { marginTop: 10 } }),
      h('div', { className: 'ec-row', style: { marginTop: 10, gap: 12 } },
        h('button', { type: 'button', className: 'ec-linkish ec-small', onClick: () => setShowScript(!showScript) },
          showScript ? L('隐藏原文', 'Hide script') : L('查看原文', 'Show script')),
        detail && detail.translation
          ? h('button', { type: 'button', className: 'ec-linkish ec-small', onClick: () => setShowTranslation(!showTranslation) },
            showTranslation ? L('隐藏译文', 'Hide translation') : L('查看译文', 'Show translation'))
          : null,
      ),
    );
  };

  const renderConfirmModal = () => h(Modal, {
    title: L('还有题目未作答', 'Unanswered questions'),
    onClose: () => setConfirmOpen(false),
    footer: [
      h(Btn, { key: 'cancel', variant: 'outline', onClick: () => setConfirmOpen(false) }, L('返回补答', 'Keep answering')),
      h(Btn, { key: 'ok', variant: 'primary', disabled: submitting, onClick: submitAnswers },
        L('仍然提交', 'Submit anyway')),
    ],
  },
    h('div', { className: 'ec-small', style: { lineHeight: 1.7 } },
      L(
        `还有 ${questions.length - answeredCount} 题未作答，未答题目将按错误计分。确定要提交吗？`,
        `${questions.length - answeredCount} question(s) are unanswered and will be marked wrong. Submit anyway?`,
      )),
  );

  const renderDetail = () => {
    const backRow = h('div', { className: 'ec-row', style: { marginBottom: 10 } },
      h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-left', onClick: backToList }, L('返回列表', 'Back')),
    );
    // 首帧 detail 尚未到达、loading 尚未置 true 时也显示加载中，避免闪一下「未找到」。
    const detailPending = selectedId && !detail && !detailRequest.error
      && String(rawDetail && rawDetail.id) !== String(selectedId);
    if ((!detail && detailRequest.loading) || detailPending) {
      return h('div', null, backRow, h(Loading, { label: L('正在加载听力材料…', 'Loading set…'), rows: 3 }));
    }
    if (detailRequest.error) {
      return h('div', null, backRow, h(ErrorNotice, { error: detailRequest.error, onRetry: detailRequest.reload }));
    }
    if (!detail) {
      return h('div', null, backRow, h(Empty, {
        icon: 'headphones',
        title: L('未找到这组听力', 'Set not found'),
        desc: L('它可能已被移除，返回列表重新选择。', 'It may have been removed. Go back and pick another set.'),
        action: h(Btn, { variant: 'outline', onClick: backToList }, L('返回列表', 'Back')),
      }));
    }

    const minutes = Number(detail.minutes) || 0;
    return h('div', null,
      h('div', { className: 'ec-row-between', style: { marginBottom: 8 } },
        h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-left', onClick: backToList }, L('返回列表', 'Back')),
        h('div', { className: 'ec-row', style: { gap: 8 } },
          h(Pill, {
            className: 'ec-mono',
            tone: detail && timer.seconds <= 60 ? 'bad' : undefined,
            title: L('剩余时间', 'Time left'),
          },
            h(Icon, { name: 'timer', size: 12 }),
            fmtClock(timer.seconds)),
          h(Pill, { tone: 'brand' }, ListeningKindLabel(detail.kind)),
          !speechReady
            ? h(Pill, { tone: 'warn' }, h(Icon, { name: 'volume-off', size: 12 }), L('不支持朗读', 'No TTS'))
            : null,
        ),
      ),
      h('div', { className: 'ec-h2', style: { margin: '0 0 2px', fontSize: 18 } }, detail.title || detail.id),
      h('div', { className: 'ec-small ec-muted', style: { marginBottom: 12 } },
        `${ListeningKindLabel(detail.kind)} · ${L('建议', 'Suggested')} ${minutes} ${L('分钟', 'min')} · ${questions.length} ${L('题', 'questions')}`),
      result ? renderScoreCard() : null,
      h('div', { className: 'ec-split ec-split-2', style: { marginTop: result ? 12 : 0 } },
        h('div', null, renderPlayer(), renderDailyStatus(), renderDictation(), renderShadow(), renderScript()),
        h('div', null, renderQuestions(), renderLookupBox()),
      ),
      confirmOpen ? renderConfirmModal() : null,
    );
  };

  if (real && real.status && real.status !== 'idle') return renderReal();
  if (paper) return renderPaper();
  return selectedId ? renderDetail() : renderList();
}
