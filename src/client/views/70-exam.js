/**
 * ExamView — CET-6 全真模考（听/读/写/译 四部分 + 130 分钟计时 + 出分）。
 *
 * Host API（见 docs/CONTRACT.md）：
 *   GET  /exam/list                      → { items, history }
 *   POST /exam/start   { paperId }       → 卷面 { id, title, minutes, sections }
 *   POST /exam/submit  { paperId, answers, seconds } → 出分 + details + historyItem
 *   GET  /exam/history                   → { items }
 *
 * answers 结构：
 *   { writingText, translationText,
 *     listening: { [qid]: 'A' },
 *     reading: { [qid]: 'A', [`${passageId}:${n}`]: 'A' } }
 */

CSS_CHUNKS.push(`
.ec-exam-bar {
  position: sticky; top: 0; z-index: 3; display: flex; align-items: center; gap: 12px;
  flex-wrap: wrap; padding: 10px 12px; margin-bottom: 12px; border-radius: 12px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1, #fff) 92%, transparent);
  border: 1px solid color-mix(in srgb, var(--dsw-alias-border-l1, #d8dce2) 70%, transparent);
  backdrop-filter: blur(8px);
}
.ec-exam-bar .ec-exam-clock { font-size: 20px; font-weight: 700; font-variant-numeric: tabular-nums; }
.ec-exam-bar[data-urgent="true"] .ec-exam-clock { color: var(--dsw-alias-state-error-primary, #e5484d); }
.ec-exam-script-line { padding: 2px 8px; border-radius: 6px; line-height: 1.55; }
.ec-exam-script-line[data-active="true"] { background: color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) 16%, transparent); }
.ec-exam-script-line .ec-exam-speaker { display: inline-block; min-width: 26px; font-weight: 600; color: var(--dsw-alias-label-secondary, #5f6672); }
.ec-exam-blank {
  display: inline-flex; align-items: center; justify-content: center; min-width: 42px; height: 26px;
  margin: 0 2px; padding: 0 6px; border-radius: 7px; cursor: pointer; font: inherit; font-size: 13px;
  border: 1px dashed var(--dsw-alias-border-l2, #c5cad2); background: var(--dsw-alias-bg-layer-2, #f2f4f7);
  color: var(--dsw-alias-label-primary, #1d2129); vertical-align: baseline;
}
.ec-exam-blank[data-filled="true"] { border-style: solid; border-color: var(--dsw-alias-brand-primary, #5b6cff); }
.ec-exam-blank[data-active="true"] { outline: 2px solid color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) 55%, transparent); }
.ec-exam-bank-word {
  display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 8px; cursor: pointer;
  border: 1px solid var(--dsw-alias-border-l1, #d8dce2); background: var(--dsw-alias-bg-base, #fff);
  color: var(--dsw-alias-label-primary, #1d2129); font-size: 13px;
}
.ec-exam-bank-word[data-used="true"] { opacity: .42; text-decoration: line-through; }
.ec-exam-bank-word .ec-exam-bank-key { font-weight: 700; color: var(--dsw-alias-brand-primary, #5b6cff); }
.ec-exam-question { padding: 10px 0; border-top: 1px solid color-mix(in srgb, var(--dsw-alias-border-l1, #d8dce2) 50%, transparent); }
.ec-exam-question:first-child { border-top: 0; }
.ec-exam-statement { display: flex; gap: 10px; align-items: flex-start; padding: 7px 0; }
.ec-exam-statement select {
  flex: 0 0 auto; min-width: 64px; padding: 4px 6px; border-radius: 7px;
  border: 1px solid var(--dsw-alias-border-l1, #d8dce2); background: var(--dsw-alias-bg-base, #fff);
  color: var(--dsw-alias-label-primary, #1d2129); font: inherit; font-size: 13px;
}
.ec-exam-paper { display: flex; flex-direction: column; gap: 10px; }
.ec-exam-history-row { display: flex; gap: 12px; align-items: center; justify-content: space-between; padding: 8px 0; border-top: 1px solid color-mix(in srgb, var(--dsw-alias-border-l1, #d8dce2) 45%, transparent); flex-wrap: wrap; }
.ec-exam-history-row:first-child { border-top: 0; }
.ec-exam-total { font-size: 40px; font-weight: 800; line-height: 1; font-variant-numeric: tabular-nums; }
.ec-exam-detail-row { display: flex; gap: 10px; align-items: flex-start; padding: 8px 0; border-top: 1px solid color-mix(in srgb, var(--dsw-alias-border-l1, #d8dce2) 45%, transparent); }
.ec-exam-detail-row:first-child { border-top: 0; }
.ec-exam-band { display: inline-flex; align-items: center; font-weight: 700; }
`);

const EXAM_SECTIONS = [
  { id: 'writing', zh: '写作', en: 'Writing', icon: 'pen' },
  { id: 'listening', zh: '听力', en: 'Listening', icon: 'headphones' },
  { id: 'reading', zh: '阅读', en: 'Reading', icon: 'reading' },
  { id: 'translation', zh: '翻译', en: 'Translation', icon: 'languages' },
];

const EXAM_SECTION_IDS = ['writing', 'listening', 'reading', 'translation'];

function examEmptyAnswers() {
  return {
    writingText: '',
    translationText: '',
    listening: {},
    reading: {},
  };
}

function examCountWords(text) {
  const matches = String(text || '').match(/[\p{L}\p{N}'-]+/gu);
  return matches ? matches.length : 0;
}

function examAnsweredCount(map) {
  if (!map) return 0;
  return Object.keys(map).filter((key) => map[key] !== undefined && map[key] !== '').length;
}

function examDraftKey(paperId) {
  return `exam-draft:${paperId}`;
}

/** Counts non-empty answers in a saved exam draft (used to reject empty drafts). */
function examDraftAnswerCount(answers) {
  if (!answers || typeof answers !== 'object') return 0;
  let count = String(answers.writingText || '').trim() ? 1 : 0;
  count += String(answers.translationText || '').trim() ? 1 : 0;
  count += examAnsweredCount(answers.listening);
  count += examAnsweredCount(answers.reading);
  return count;
}

/** Flatten paper sections into qid → { stem, answer, section, passage } lookups. */
function examBuildQuestionMap(paper) {
  const map = { listening: {}, reading: {} };
  const sections = (paper && paper.sections) || {};
  const listeningSets = (sections.listening && sections.listening.sets) || [];
  for (const set of listeningSets) {
    for (const question of set.questions || []) {
      map.listening[question.id] = {
        stem: question.stem,
        answer: question.answer,
        label: set.title || set.id,
      };
    }
  }
  const reading = sections.reading || {};
  for (const passage of reading.careful || []) {
    for (const question of passage.questions || []) {
      map.reading[question.id] = {
        stem: question.stem,
        answer: question.answer,
        label: passage.title || passage.id,
      };
    }
  }
  for (const passage of reading.cloze || []) {
    for (const blank of passage.blanks || []) {
      map.reading[`${passage.id}:${blank.n}`] = {
        stem: `${passage.title || passage.id} · ${L('第', 'Blank ')}${blank.n}${L(' 空', '')}`,
        answer: blank.answer,
        label: passage.title || passage.id,
      };
    }
  }
  for (const passage of reading.matching || []) {
    for (const statement of passage.statements || []) {
      map.reading[`${passage.id}:${statement.n}`] = {
        stem: statement.text,
        answer: statement.answer,
        label: passage.title || passage.id,
      };
    }
  }
  return map;
}

function examClozeSegments(text) {
  return String(text || '').split(/(\(\s*\d+\s*\)\s*_+)/g);
}

/** Count all questions in a paper (for progress display). */
function examCountQuestions(paper) {
  const sections = (paper && paper.sections) || {};
  let total = 0;
  for (const set of (sections.listening && sections.listening.sets) || []) total += (set.questions || []).length;
  const reading = sections.reading || {};
  for (const passage of reading.careful || []) total += (passage.questions || []).length;
  for (const passage of reading.cloze || []) total += (passage.blanks || []).length;
  for (const passage of reading.matching || []) total += (passage.statements || []).length;
  return total;
}

function ExamView(props) {
  const { api, toast, reload, L, locale, go } = props;
  const gotoPractice = (tab) => { if (typeof go === 'function') go(tab); };
  useLocaleRevision(locale);

  const listState = useApi('/exam/list', []);
  const [mode, setMode] = React.useState('list');
  const [paper, setPaper] = React.useState(null);
  const [answers, setAnswers] = React.useState(examEmptyAnswers);
  const [startedAt, setStartedAt] = React.useState(0);
  const [startingId, setStartingId] = React.useState(null);
  const [section, setSection] = React.useState('writing');
  const [submitting, setSubmitting] = React.useState(false);
  const [confirmSubmit, setConfirmSubmit] = React.useState(false);
  const [result, setResult] = React.useState(null);
  const [playingSet, setPlayingSet] = React.useState(null);
  const [playingLine, setPlayingLine] = React.useState(-1);
  const [showScript, setShowScript] = React.useState({});
  const [showTranslation, setShowTranslation] = React.useState({});
  const [showOutline, setShowOutline] = React.useState(false);
  const [showChunks, setShowChunks] = React.useState(false);
  const [activeBlank, setActiveBlank] = React.useState(null);
  const [showSample, setShowSample] = React.useState({});
  const [activeStep, setActiveStep] = React.useState('listening');
  const [detailOpen, setDetailOpen] = React.useState(false);

  const sequenceRef = React.useRef(null);
  const submittedRef = React.useRef(false);
  const autoSubmitFailedRef = React.useRef(false);
  const now = useNow(1000, mode === 'running');
  const elapsed = mode === 'running' && startedAt
    ? Math.max(0, Math.floor((now.getTime() - startedAt) / 1000))
    : 0;
  const totalSeconds = paper ? Math.max(60, Number(paper.minutes) * 60 || 7800) : 7800;
  const remaining = Math.max(0, totalSeconds - elapsed);
  const urgent = mode === 'running' && remaining <= 300;
  const questionMap = React.useMemo(() => examBuildQuestionMap(paper), [paper]);
  const questionTotal = React.useMemo(() => examCountQuestions(paper), [paper]);
  const answeredTotal = examAnsweredCount(answers.listening) + examAnsweredCount(answers.reading);

  const examInfo = props.examInfo || (props.stats && props.stats.exam) || {};
  const daysLeft = examInfo.daysLeft;
  const targetScore = examInfo.targetScore || (props.profile && props.profile.targetScore) || 500;
  const settings = props.settings || {};
  const ttsRate = Number(settings.ttsRate) || 1;

  React.useEffect(() => () => {
    if (sequenceRef.current) {
      try { sequenceRef.current.cancel(); } catch { /* ignore */ }
      sequenceRef.current = null;
    }
    Speech.stopSpeaking();
  }, []);

  // Auto-save exam progress so a refresh does not lose a 130-minute attempt.
  React.useEffect(() => {
    if (mode !== 'running' || !paper) return undefined;
    const timer = setTimeout(() => {
      try {
        writeLocal(examDraftKey(paper.id), { answers, startedAt, savedAt: Date.now() });
      } catch { /* storage may be unavailable */ }
    }, 600);
    return () => clearTimeout(timer);
  }, [answers, paper, mode, startedAt]);

  // 切到别的 tab 会卸载本视图：卸载前把 600ms 内的最后作答落盘。
  const examFlushRef = React.useRef(null);
  examFlushRef.current = mode === 'running' && paper
    ? { paperId: paper.id, answers: answers, startedAt: startedAt }
    : null;
  React.useEffect(function flushExamDraftOnUnmount() {
    return function onUnmount() {
      const pending = examFlushRef.current;
      if (!pending || !pending.paperId || !pending.startedAt) return;
      try {
        writeLocal(examDraftKey(pending.paperId), { answers: pending.answers, startedAt: pending.startedAt, savedAt: Date.now() });
      } catch { /* ignore */ }
    };
  }, []);

  React.useEffect(() => {
    if (mode !== 'running' || !paper || remaining > 0 || submittedRef.current) return undefined;
    if (submitting || autoSubmitFailedRef.current) return undefined;
    // 只自动交卷一次：失败后由用户手动点「交卷」，避免 effect 重入反复请求。
    autoSubmitFailedRef.current = true;
    toast(L('考试时间到，正在自动交卷', 'Time is up — submitting automatically'), 'warn');
    submitNow();
    return undefined;
  }, [mode, paper, remaining, submitting]);

  function setAnswer(kind, key, value) {
    setAnswers((previous) => {
      const next = Object.assign({}, previous);
      next[kind] = Object.assign({}, previous[kind]);
      if (value === undefined || value === '') delete next[kind][key];
      else next[kind][key] = value;
      return next;
    });
  }

  function stopPlayback() {
    if (sequenceRef.current) {
      try { sequenceRef.current.cancel(); } catch { /* ignore */ }
      sequenceRef.current = null;
    }
    Speech.stopSpeaking();
    setPlayingSet(null);
    setPlayingLine(-1);
  }

  function togglePlayback(set) {
    if (playingSet === set.id) {
      stopPlayback();
      return;
    }
    stopPlayback();
    if (!Speech.supported()) {
      toast(L('当前浏览器不支持语音朗读，可直接阅读原文', 'This browser cannot speak; read the script instead'), 'warn');
      return;
    }
    setPlayingSet(set.id);
    setPlayingLine(-1);
    const handle = Speech.speakSequence(set.script || [], {
      rate: ttsRate,
      pauseMs: 300,
      voiceMap: { M: 'male', W: 'female' },
      onLine: (index) => setPlayingLine(index),
    });
    sequenceRef.current = handle;
    handle.done.then(() => {
      if (sequenceRef.current === handle) {
        sequenceRef.current = null;
        setPlayingSet(null);
        setPlayingLine(-1);
      }
    }).catch(() => {
      if (sequenceRef.current === handle) {
        sequenceRef.current = null;
        setPlayingSet(null);
        setPlayingLine(-1);
        toast(L('播放失败，请检查浏览器语音设置。', 'Playback failed; check your browser speech settings.'), 'warn');
      }
    });
  }

  async function startPaper(item) {
    const paperId = item && (item.id || item.paperId);
    if (!paperId || startingId) return;
    setStartingId(paperId);
    try {
      const data = await api.post('/exam/start', { paperId });
      if (!data || !data.sections) throw new Error(L('模考卷面数据不完整', 'Incomplete exam paper payload'));
      let draft = null;
      try {
        draft = readLocal(examDraftKey(paperId));
      } catch { /* ignore */ }
      let nextAnswers = examEmptyAnswers();
      let nextStartedAt = Date.now();
      let restoredDraft = false;
      if (draft && draft.answers && typeof draft.answers === 'object') {
        const savedAt = Number(draft.startedAt) || 0;
        const totalMs = Math.max(1, Number(data.minutes) || 130) * 60 * 1000;
        const ageMs = Date.now() - savedAt;
        const draftIsUsable = savedAt > 0 && ageMs >= 0 && ageMs < totalMs && examDraftAnswerCount(draft.answers) > 0;
        if (draftIsUsable) {
          nextAnswers = Object.assign(examEmptyAnswers(), draft.answers);
          nextStartedAt = savedAt;
          restoredDraft = true;
        }
      }
      if (restoredDraft) {
        toast(L('已恢复上次未提交的作答', 'Resumed your last saved attempt'), 'info');
      } else if (draft && draft.answers) {
        // Stale (expired) or empty drafts must not silently turn a fresh start
        // into an immediate auto-submit. Drop them and start clean.
        try { writeLocal(examDraftKey(paperId), {}); } catch { /* ignore */ }
      }
      setPaper(data);
      setAnswers(nextAnswers);
      setStartedAt(nextStartedAt);
      setResult(null);
      setSection('writing');
      setActiveBlank(null);
      setShowScript({});
      setShowTranslation({});
      setShowSample({});
      setShowOutline(false);
      setShowChunks(false);
      setPlayingSet(null);
      submittedRef.current = false;
      autoSubmitFailedRef.current = false;
      setMode('running');
    } catch (error) {
      toast(describeError(error), 'error');
    } finally {
      setStartingId(null);
    }
  }

  async function submitNow() {
    if (!paper || submittedRef.current) return;
    submittedRef.current = true;
    const seconds = Math.max(1, Math.floor((Date.now() - startedAt) / 1000));
    setSubmitting(true);
    stopPlayback();
    try {
      const data = await api.post('/exam/submit', {
        paperId: paper.id,
        answers,
        seconds,
      });
      try {
        writeLocal(examDraftKey(paper.id), {});
      } catch { /* ignore */ }
      setResult(Object.assign({ seconds }, data || {}));
      setMode('result');
      setDetailOpen(false);
      setActiveStep('listening');
      if (listState && listState.reload) listState.reload();
      if (reload) reload();
      toast(L('交卷成功', 'Submitted'), 'success');
    } catch (error) {
      submittedRef.current = false;
      toast(describeError(error), 'error');
    } finally {
      setSubmitting(false);
      setConfirmSubmit(false);
    }
  }

  function backToList() {
    stopPlayback();
    if (paper && paper.id) {
      try { writeLocal(examDraftKey(paper.id), {}); } catch { /* ignore */ }
    }
    setMode('list');
    setPaper(null);
    setResult(null);
    setAnswers(examEmptyAnswers());
    setStartedAt(0);
    submittedRef.current = false;
  }

  // ------------------------------------------------------------------ list
  function renderPaperCard(item) {
    const itemId = item.id || item.paperId;
    const coverage = [];
    if (item.listeningCount || item.listening) coverage.push(`${L('听力', 'Listening')} ${item.listeningCount || item.listening}`);
    if (item.readingCount || item.reading) coverage.push(`${L('阅读', 'Reading')} ${item.readingCount || item.reading}`);
    return h(Card, {
      key: itemId,
      className: 'ec-exam-paper',
      title: item.title || itemId,
      subtitle: `${L('建议用时', 'Duration')} ${item.minutes || 130} ${L('分钟', 'min')}`,
      right: h(Btn, {
        variant: 'primary',
        size: 'sm',
        icon: 'play',
        disabled: Boolean(startingId),
        onClick: () => startPaper(item),
      }, startingId === itemId ? L('准备中…', 'Preparing…') : L('开始模考', 'Start')),
    },
      h('div', { className: 'ec-row', style: { gap: 6, flexWrap: 'wrap' } },
        h(Pill, null, L('写作 + 听力 + 阅读 + 翻译', 'Writing + Listening + Reading + Translation')),
        coverage.map((text) => h(Pill, { key: text, tone: 'brand' }, text)),
      ),
      h('div', { className: 'ec-small ec-muted' },
        L('按六级真实流程计分：写作/翻译 15 分档 ×7.1，听力/阅读按正确率折算，总分 710。',
          'Scored like the real CET-6: writing/translation bands ×7.1, listening/reading by accuracy, total 710.')),
    );
  }

  function renderHistory() {
    const history = (listState.data && listState.data.history) || [];
    return h(Card, {
      title: L('模考记录', 'Exam history'),
      subtitle: history.length ? L('最近成绩', 'Recent results') : L('还没有交卷记录', 'No submissions yet'),
    },
      history.length === 0
        ? h(Empty, {
          icon: 'timer',
          title: L('完成一次模考后，这里会出现成绩单', 'Your score reports will appear here'),
        })
        : history.slice(0, 8).map((entry, index) => {
          const scaled = entry.scaled || {};
          const sections = entry.sections || {};
          const total = entry.total !== undefined ? entry.total : scaled.total;
          return h('div', { key: entry.id || entry.paperId || index, className: 'ec-exam-history-row' },
            h('div', { style: { minWidth: 0 } },
              h('div', { className: 'ec-small', style: { fontWeight: 600 } }, entry.title || entry.paperId || L('模考', 'Exam')),
              h('div', { className: 'ec-tiny ec-faint' }, entry.submittedAt || entry.at ? fmtDateTime(entry.submittedAt || entry.at) : ''),
            ),
            h('div', { className: 'ec-row', style: { gap: 10, flexWrap: 'wrap' } },
              h('span', { className: 'ec-mono ec-h3' }, total !== undefined ? `${roundHalf(total)}` : '—'),
              h(Pill, { tone: Number(total) >= 425 ? 'ok' : 'warn' }, L('总分', 'Total')),
              h('span', { className: 'ec-tiny ec-faint ec-mono' },
                `${L('写', 'W')} ${roundHalf(sections.writing || 0)} · ${L('听', 'L')} ${sections.listening || 0} · ${L('读', 'R')} ${sections.reading || 0} · ${L('译', 'T')} ${roundHalf(sections.translation || 0)}`),
            ),
          );
        }),
    );
  }

  function renderList() {
    const items = (listState.data && listState.data.items) || [];
    if (listState.loading) return h(Loading, { rows: 3, label: L('加载模考列表…', 'Loading exams…') });
    if (listState.error) return h(ErrorNotice, { error: listState.error, onRetry: listState.reload });
    if (items.length === 0) {
      return h(Empty, {
        icon: 'timer',
        title: L('模考内容包尚未生成', 'No exam papers available'),
        desc: L('请先运行 scripts/validate-content.mjs 检查内容包。', 'Check the content package with scripts/validate-content.mjs.'),
        action: h(Btn, { variant: 'outline', icon: 'refresh', onClick: listState.reload }, L('重新加载', 'Reload')),
      });
    }
    return h('div', { className: 'ec-list' },
      h('div', { className: 'ec-grid-3' },
        h(Stat, { value: daysLeft === undefined ? '—' : `${daysLeft}`, label: L('距考试天数', 'Days to exam'), tone: daysLeft !== undefined && daysLeft < 14 ? 'warn' : undefined }),
        h(Stat, { value: targetScore, label: L('目标分', 'Target score') }),
        h(Stat, { value: items.length, label: L('可用模考卷', 'Mock papers') }),
      ),
      items.map(renderPaperCard),
      renderHistory(),
    );
  }

  // --------------------------------------------------------------- running
  function renderWriting() {
    const writing = (paper.sections && paper.sections.writing) || {};
    const words = examCountWords(answers.writingText);
    const minWords = Number(writing.minWords) || 150;
    return h(Card, { title: L('Part I 写作', 'Part I — Writing'), subtitle: `${L('建议', 'Suggested')} ${writing.minutes || 30} ${L('分钟', 'min')}` },
      writing.promptEn ? h(RichText, { text: writing.promptEn }) : null,
      writing.promptCn ? h('div', { className: 'ec-small ec-muted', style: { marginTop: 6 } }, writing.promptCn) : null,
      writing.outline && writing.outline.length
        ? h('div', { style: { marginTop: 10 } },
          h(Btn, { variant: 'ghost', size: 'sm', icon: showOutline ? 'chevron-down' : 'chevron-right', onClick: () => setShowOutline(!showOutline) }, L('提纲提示', 'Outline hints')),
          showOutline
            ? h('div', { style: { marginTop: 6 } },
              writing.outline.map((point, index) => h('div', { key: index, className: 'ec-small', style: { marginBottom: 4 } },
                h('span', { style: { fontWeight: 600 } }, `${index + 1}. ${point.point || ''}`),
                point.cn ? h('span', { className: 'ec-muted' }, ` — ${point.cn}`) : null,
              )),
            )
            : null,
        )
        : null,
      writing.chunks && writing.chunks.length
        ? h('div', { style: { marginTop: 6 } },
          h(Btn, { variant: 'ghost', size: 'sm', icon: showChunks ? 'chevron-down' : 'chevron-right', onClick: () => setShowChunks(!showChunks) }, L('可复用词块', 'Useful chunks')),
          showChunks
            ? h('div', { style: { marginTop: 6 } },
              writing.chunks.map((chunk, index) => h('div', { key: index, className: 'ec-small', style: { marginBottom: 4 } },
                h('span', { style: { fontWeight: 600 } }, chunk.en || ''),
                chunk.cn ? h('span', { className: 'ec-muted' }, ` — ${chunk.cn}`) : null,
              )),
            )
            : null,
        )
        : null,
      h('div', { style: { marginTop: 12 } },
        h(Textarea, {
          value: answers.writingText,
          rows: 14,
          spellCheck: true,
          placeholder: L('在这里写作文（英文），至少 150 词…', 'Write your essay here (English), 150+ words…'),
          onChange: (value) => setAnswers((previous) => Object.assign({}, previous, { writingText: value })),
        }),
      ),
      h('div', { className: 'ec-row-between', style: { marginTop: 6 } },
        h('span', {
          className: 'ec-small ec-mono',
          style: { color: words >= minWords ? 'var(--ec-ok)' : 'var(--ec-warn)' },
        }, `${words} ${L('词', 'words')} / ${L('至少', 'min')} ${minWords}`),
        h('span', { className: 'ec-tiny ec-faint' }, L('考试时建议 30 分钟完成', 'Aim for 30 minutes')),
      ),
    );
  }

  function renderListeningSet(set, index) {
    const playing = playingSet === set.id;
    const showingScript = Boolean(showScript[set.id]);
    const showingTranslation = Boolean(showTranslation[set.id]);
    return h(Card, {
      key: set.id,
      title: set.title || `${L('听力', 'Listening')} ${index + 1}`,
      subtitle: set.kind === 'lecture' ? L('讲座', 'Lecture') : set.kind === 'passage' ? L('听力篇章', 'Passage') : L('长对话', 'Conversation'),
      right: h(Btn, {
        variant: playing ? 'danger' : 'primary',
        size: 'sm',
        icon: playing ? 'pause' : 'play',
        onClick: () => togglePlayback(set),
      }, playing ? L('停止', 'Stop') : L('播放', 'Play')),
    },
      h('div', { className: 'ec-row', style: { gap: 14, flexWrap: 'wrap', marginBottom: 6 } },
        h('label', { className: 'ec-row', style: { gap: 6 } },
          h(Toggle, { checked: showingScript, onChange: (value) => setShowScript(Object.assign({}, showScript, { [set.id]: value })) }),
          h('span', { className: 'ec-small' }, L('显示原文', 'Show script')),
        ),
        h('label', { className: 'ec-row', style: { gap: 6 } },
          h(Toggle, { checked: showingTranslation, onChange: (value) => setShowTranslation(Object.assign({}, showTranslation, { [set.id]: value })) }),
          h('span', { className: 'ec-small' }, L('显示翻译', 'Show translation')),
        ),
      ),
      showingScript
        ? h('div', { className: 'ec-exam-script' },
          (set.script || []).map((line, lineIndex) => h('div', {
            key: lineIndex,
            className: 'ec-exam-script-line',
            'data-active': playing && playingLine === lineIndex ? 'true' : 'false',
          },
            line.speaker ? h('span', { className: 'ec-exam-speaker' }, `${line.speaker}: `) : null,
            h('span', null, line.text),
          )),
        )
        : null,
      showingTranslation && set.translation
        ? h('div', { style: { marginTop: 8, paddingTop: 8, borderTop: '1px dashed color-mix(in srgb, var(--dsw-alias-border-l1, #d8dce2) 60%, transparent)' } },
          h(RichText, { text: set.translation, className: 'ec-small ec-muted' }))
        : null,
      h('div', { style: { marginTop: 8 } },
        (set.questions || []).map((question, questionIndex) => h('div', { key: question.id, className: 'ec-exam-question' },
          h('div', { className: 'ec-small', style: { fontWeight: 600, marginBottom: 6 } }, `${questionIndex + 1}. ${question.stem}`),
          h(QuestionOptions, {
            options: question.options,
            value: answers.listening[question.id],
            onChange: (key) => setAnswer('listening', question.id, key),
          }),
        )),
      ),
    );
  }

  function renderListening() {
    const sets = (paper.sections && paper.sections.listening && paper.sections.listening.sets) || [];
    if (sets.length === 0) return h(Empty, { icon: 'headphones', title: L('本套卷暂无听力内容', 'No listening material in this paper') });
    return h('div', { className: 'ec-list' }, sets.map((set, index) => renderListeningSet(set, index)));
  }

  function renderCarefulPassage(passage) {
    const translation = Boolean(showSample[passage.id]);
    return h(Card, {
      key: passage.id,
      title: passage.title || passage.id,
      subtitle: `${L('仔细阅读', 'Careful reading')} · ${passage.wordCount || ''} ${L('词', 'words')}`,
      right: passage.sampleTranslation
        ? h(Btn, { variant: 'ghost', size: 'sm', icon: translation ? 'eye-off' : 'eye', onClick: () => setShowSample(Object.assign({}, showSample, { [passage.id]: !translation })) }, L('参考译文', 'Translation'))
        : null,
    },
      h(RichText, { text: passage.text }),
      translation && passage.sampleTranslation
        ? h('div', { style: { marginTop: 10, paddingTop: 8, borderTop: '1px dashed color-mix(in srgb, var(--dsw-alias-border-l1, #d8dce2) 60%, transparent)' } },
          h(RichText, { text: passage.sampleTranslation, className: 'ec-small ec-muted' }))
        : null,
      h('div', { style: { marginTop: 10 } },
        (passage.questions || []).map((question, index) => h('div', { key: question.id, className: 'ec-exam-question' },
          h('div', { className: 'ec-small', style: { fontWeight: 600, marginBottom: 6 } }, `${index + 1}. ${question.stem}`),
          h(QuestionOptions, {
            options: question.options,
            value: answers.reading[question.id],
            onChange: (key) => setAnswer('reading', question.id, key),
          }),
        )),
      ),
    );
  }

  function renderClozePassage(passage) {
    const paragraphs = String(passage.text || '').split(/\n{2,}/).filter((part) => part.trim());
    const chosenFor = (n) => {
      const key = answers.reading[`${passage.id}:${n}`];
      if (!key) return '';
      const found = (passage.wordBank || []).find((item) => item.key === key);
      return found ? found.word : key;
    };
    const usedKeys = new Set(Object.keys(answers.reading)
      .filter((key) => key.startsWith(`${passage.id}:`))
      .map((key) => answers.reading[key]));
    return h(Card, {
      key: passage.id,
      title: passage.title || passage.id,
      subtitle: `${L('选词填空', 'Banked cloze')} · ${L('选出 10 个词填入', 'fill 10 blanks')}`,
      right: h(Btn, {
        variant: 'ghost', size: 'sm', icon: 'rotate',
        onClick: () => {
          setAnswers((previous) => {
            const next = Object.assign({}, previous);
            const reading = Object.assign({}, previous.reading);
            for (const key of Object.keys(reading)) {
              if (key.startsWith(`${passage.id}:`)) delete reading[key];
            }
            next.reading = reading;
            return next;
          });
          setActiveBlank(null);
        },
      }, L('清空', 'Clear')),
    },
      h('div', { className: 'ec-article' },
        paragraphs.map((paragraph, paragraphIndex) => {
          const segments = examClozeSegments(paragraph);
          return h('p', { key: paragraphIndex },
            segments.map((segment, segmentIndex) => {
              const match = /^\(\s*(\d+)\s*\)\s*_+$/.exec(segment);
              if (!match) return h('span', { key: segmentIndex }, segment);
              const n = Number(match[1]);
              const filled = Boolean(answers.reading[`${passage.id}:${n}`]);
              return h('button', {
                key: segmentIndex,
                type: 'button',
                className: 'ec-exam-blank',
                'data-filled': filled ? 'true' : 'false',
                'data-active': activeBlank === n ? 'true' : 'false',
                onClick: () => setActiveBlank(activeBlank === n ? null : n),
              }, filled ? chosenFor(n) : String(n));
            }),
          );
        }),
      ),
      h('div', { className: 'ec-small ec-muted', style: { margin: '10px 0 6px' } },
        activeBlank ? L(`已选中第 ${activeBlank} 空，点下面单词填入`, `Blank ${activeBlank} selected — tap a word`) : L('先点空格，再点单词填入', 'Tap a blank, then a word')),
      h('div', { className: 'ec-grid-3', style: { gap: 8 } },
        (passage.wordBank || []).map((item) => h('button', {
          key: item.key,
          type: 'button',
          className: 'ec-exam-bank-word',
          'data-used': usedKeys.has(item.key) ? 'true' : 'false',
          onClick: () => {
            if (activeBlank === null) {
              toast(L('请先选择一个空格', 'Select a blank first'), 'warn');
              return;
            }
            const targetKey = `${passage.id}:${activeBlank}`;
            const previousKey = Object.keys(answers.reading).find((key) => key.startsWith(`${passage.id}:`) && answers.reading[key] === item.key);
            if (previousKey === targetKey) {
              // 再点一次已填入当前空的词 = 取消填入。
              setAnswer('reading', targetKey, '');
              setActiveBlank(null);
              return;
            }
            if (previousKey) setAnswer('reading', previousKey, '');
            setAnswer('reading', targetKey, item.key);
            setActiveBlank(null);
          },
        },
          h('span', { className: 'ec-exam-bank-key' }, item.key),
          h('span', null, item.word),
        )),
      ),
    );
  }

  function renderMatchingPassage(passage) {
    return h(Card, {
      key: passage.id,
      title: passage.title || passage.id,
      subtitle: `${L('长篇阅读匹配', 'Matching')} · 10 ${L('段 / 10 句', 'paragraphs / 10 statements')}`,
    },
      h('div', { className: 'ec-list', style: { marginBottom: 10 } },
        (passage.paragraphs || []).map((paragraph, index) => h('div', { key: paragraph.id, style: { padding: '6px 0', borderTop: index ? '1px dashed color-mix(in srgb, var(--dsw-alias-border-l1, #d8dce2) 45%, transparent)' : 0 } },
          h('div', { className: 'ec-row', style: { gap: 8, alignItems: 'flex-start' } },
            h(Pill, { tone: 'brand' }, paragraph.id),
            h('div', { className: 'ec-small' }, paragraph.text),
          ),
        )),
      ),
      h('div', { style: { marginTop: 8 } },
        (passage.statements || []).map((statement, index) => {
          const key = `${passage.id}:${statement.n}`;
          const value = answers.reading[key] || '';
          return h('div', { key, className: 'ec-exam-statement' },
            h('span', { className: 'ec-small ec-mono', style: { minWidth: 22, color: 'var(--dsw-alias-label-secondary, #5f6672)' } }, `${statement.n}.`),
            h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
              h('div', { className: 'ec-small' }, statement.text),
            ),
            h('select', {
              value,
              onChange: (event) => setAnswer('reading', key, event.target.value),
            },
              h('option', { value: '' }, L('选段', 'Pick')),
              (passage.paragraphs || []).map((paragraph) => h('option', { key: paragraph.id, value: paragraph.id }, paragraph.id)),
            ),
          );
        }),
      ),
    );
  }

  function renderReading() {
    const reading = (paper.sections && paper.sections.reading) || {};
    const cards = [];
    for (const passage of reading.careful || []) cards.push(renderCarefulPassage(passage));
    for (const passage of reading.cloze || []) cards.push(renderClozePassage(passage));
    for (const passage of reading.matching || []) cards.push(renderMatchingPassage(passage));
    if (cards.length === 0) return h(Empty, { icon: 'reading', title: L('本套卷暂无阅读内容', 'No reading material in this paper') });
    return h('div', { className: 'ec-list' }, cards);
  }

  function renderTranslation() {
    const translation = (paper.sections && paper.sections.translation) || {};
    const chars = String(answers.translationText || '').replace(/\s+/g, '').length;
    return h(Card, { title: L('Part IV 翻译', 'Part IV — Translation'), subtitle: `${L('建议', 'Suggested')} ${translation.minutes || 25} ${L('分钟', 'min')}` },
      translation.promptEn ? h(RichText, { text: translation.promptEn }) : null,
      h(RichText, { text: translation.passageCn || '', className: 'ec-article' }),
      h('div', { style: { marginTop: 12 } },
        h(Textarea, {
          value: answers.translationText,
          rows: 10,
          spellCheck: true,
          placeholder: L('在这里写出英文译文…', 'Write your English translation here…'),
          onChange: (value) => setAnswers((previous) => Object.assign({}, previous, { translationText: value })),
        }),
      ),
      h('div', { className: 'ec-row-between', style: { marginTop: 6 } },
        h('span', { className: 'ec-small ec-mono' }, `${chars} ${L('字符', 'chars')}`),
        h('span', { className: 'ec-tiny ec-faint' }, L('参考译文约 140–180 词', 'Reference translation: 140–180 words')),
      ),
    );
  }

  function renderRunning() {
    const sectionKeys = EXAM_SECTION_IDS;
    const sectionOptions = sectionKeys.map((key) => {
      const meta = EXAM_SECTIONS.find((item) => item.id === key);
      return { value: key, label: L(meta.zh, meta.en) };
    });
    return h('div', null,
      h('div', { className: 'ec-exam-bar', 'data-urgent': urgent ? 'true' : 'false' },
        h('div', { className: 'ec-row', style: { gap: 10, flexWrap: 'wrap' } },
          h(Icon, { name: 'timer', size: 18, style: { color: urgent ? 'var(--ec-bad)' : 'var(--ec-brand)' } }),
          h('span', { className: 'ec-exam-clock' }, fmtClock(remaining)),
          h('span', { className: 'ec-small ec-muted' }, L('剩余时间', 'Time left')),
        ),
        h('div', { className: 'ec-row', style: { gap: 10, flexWrap: 'wrap' } },
          h('span', { className: 'ec-small ec-mono' }, `${L('已答', 'Answered')} ${answeredTotal} / ${questionTotal}`),
          h(Pill, { tone: 'brand' }, paper.title || L('模考', 'Exam')),
        ),
        h('div', { style: { marginLeft: 'auto' } },
          h(Btn, { variant: 'danger', size: 'sm', icon: 'check', disabled: submitting, onClick: () => setConfirmSubmit(true) },
            L('交卷', 'Submit')),
        ),
      ),
      h(Segmented, { options: sectionOptions, value: section, onChange: (next) => { stopPlayback(); setSection(next); }, style: { marginBottom: 12 } }),
      section === 'writing' ? renderWriting()
        : section === 'listening' ? renderListening()
          : section === 'reading' ? renderReading()
            : renderTranslation(),
      confirmSubmit
        ? h(Modal, {
          title: L('确认交卷？', 'Submit this exam?'),
          subtitle: `${L('未作答', 'Unanswered')} ${Math.max(0, questionTotal - answeredTotal)} ${L('题', 'items')}`,
          onClose: () => setConfirmSubmit(false),
          footer: [
            h(Btn, { key: 'cancel', variant: 'ghost', onClick: () => setConfirmSubmit(false) }, L('继续作答', 'Keep working')),
            h(Btn, { key: 'ok', variant: 'primary', icon: 'check', disabled: submitting, onClick: () => submitNow() }, submitting ? L('交卷中…', 'Submitting…') : L('确认交卷', 'Submit now')),
          ],
        },
          h('div', { className: 'ec-small ec-muted' },
            L('交卷后将按六级规则即时出分，并写入模考记录。', 'Your answers will be scored immediately and saved to exam history.')),
          Math.max(0, questionTotal - answeredTotal) > 0
            ? h('div', { style: { marginTop: 8 } },
              h(Pill, { tone: 'warn' }, L('还有题目未作答，未答按错误计分', 'Unanswered items score zero')))
            : null,
        )
        : null,
    );
  }

  // ---------------------------------------------------------------- result
  function renderDetails() {
    const details = (result && result.details) || {};
    const map = questionMap[activeStep] || {};
    const rows = details[activeStep] || [];
    if (rows.length === 0) return h(Empty, { title: L('暂无逐题解析', 'No per-question details') });
    return h('div', null,
      rows.map((row, index) => {
        const question = map[row.qid] || {};
        return h('div', { key: row.qid || index, className: 'ec-exam-detail-row' },
          h('span', { style: { flex: '0 0 auto', marginTop: 2 } },
            h(Icon, { name: row.correct ? 'check' : 'x', size: 15, style: { color: row.correct ? 'var(--ec-ok)' : 'var(--ec-bad)' } })),
          h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
            h('div', { className: 'ec-small', style: { fontWeight: 600 } }, question.stem || row.qid),
            h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 2 } },
              `${L('你的答案', 'Your answer')}: ${row.your || '—'} · ${L('正确答案', 'Correct')}: ${row.answer || question.answer || '—'}`,
            ),
            row.explanation ? h('div', { className: 'ec-small ec-muted', style: { marginTop: 3 } }, row.explanation) : null,
          ),
        );
      }),
    );
  }

  function renderResult() {
    const total = Number(result.total) || 0;
    const scaled = result.scaled || {};
    const sections = result.sections || {};
    const bandTone = total >= 550 ? 'ok' : total >= 425 ? 'brand' : total >= 350 ? 'warn' : 'bad';
    const scaledTotal = scaled.total !== undefined ? roundHalf(scaled.total) : total;
    const detailKeys = detailsAvailable();
    const listeningTotal = (questionMap.listening && Object.keys(questionMap.listening).length) || 25;
    const readingTotal = (questionMap.reading && Object.keys(questionMap.reading).length) || 30;
    return h('div', { className: 'ec-list' },
      h(Card, { title: L('模考成绩单', 'Score report'), subtitle: paper.title || '' },
        h('div', { className: 'ec-row', style: { gap: 20, flexWrap: 'wrap', alignItems: 'flex-end' } },
          h('div', null,
            h('div', { className: 'ec-exam-total' }, String(roundHalf(total))),
            h('div', { className: 'ec-small ec-muted' }, `/ 710 ${L('总分', 'total')}`),
          ),
          h(Pill, { tone: bandTone }, total >= 425 ? L('达到 425 常模线', 'Above 425') : L('低于 425', 'Below 425')),
          h('span', { className: 'ec-small ec-muted' }, `${L('用时', 'Time')} ${fmtClock(result.seconds || 0)}`),
          h('span', { className: 'ec-small ec-muted' }, `${L('折算分', 'Scaled')} ${scaledTotal}`),
        ),
      ),
      h('div', { className: 'ec-grid-2' },
        h(Card, { title: L('写作', 'Writing') },
          h(Stat, { value: `${roundHalf(sections.writing || 0)} / 15`, label: L('原始档位', 'Band') }),
          h('div', { className: 'ec-small ec-muted' }, `${L('折算', 'Scaled')} ${roundHalf(scaled.writing || 0)} / 106.5`),
        ),
        h(Card, { title: L('翻译', 'Translation') },
          h(Stat, { value: `${roundHalf(sections.translation || 0)} / 15`, label: L('原始档位', 'Band') }),
          h('div', { className: 'ec-small ec-muted' }, `${L('折算', 'Scaled')} ${roundHalf(scaled.translation || 0)} / 106.5`),
        ),
        h(Card, { title: L('听力', 'Listening') },
          h(Stat, { value: `${sections.listening || 0} / ${listeningTotal}`, label: L('正确题数', 'Correct') }),
          h('div', { className: 'ec-small ec-muted' }, `${L('折算', 'Scaled')} ${roundHalf(scaled.listening || 0)} / 248.5`),
        ),
        h(Card, { title: L('阅读', 'Reading') },
          h(Stat, { value: `${sections.reading || 0} / ${readingTotal}`, label: L('正确题数', 'Correct') }),
          h('div', { className: 'ec-small ec-muted' }, `${L('折算', 'Scaled')} ${roundHalf(scaled.reading || 0)} / 248.5`),
        ),
      ),
      detailKeys.length
        ? h(Card, {
          title: L('逐题解析', 'Per-question review'),
          right: h(Btn, {
            variant: 'ghost', size: 'sm', icon: detailOpen ? 'chevron-down' : 'chevron-right',
            onClick: () => setDetailOpen(!detailOpen),
          }, detailOpen ? L('收起', 'Hide') : L('展开', 'Show')),
        },
          detailOpen
            ? h('div', null,
              h(Segmented, {
                options: detailKeys.map((key) => ({ value: key, label: key === 'listening' ? L('听力', 'Listening') : L('阅读', 'Reading') })),
                value: activeStep,
                onChange: setActiveStep,
                style: { marginBottom: 10 },
              }),
              renderDetails(),
            )
            : h('div', { className: 'ec-small ec-muted' }, L('展开查看每道题的对错与中文解析', 'Expand to review every item')),
        )
        : null,
      h(Card, { title: L('针对薄弱项继续练', 'Practice your weak sections') },
        h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
          h(Btn, { variant: 'outline', size: 'sm', icon: 'headphones', onClick: () => gotoPractice('listening') }, L('去练听力', 'Practice listening')),
          h(Btn, { variant: 'outline', size: 'sm', icon: 'reading', onClick: () => gotoPractice('reading') }, L('去练阅读', 'Practice reading')),
          h(Btn, { variant: 'outline', size: 'sm', icon: 'pen', onClick: () => gotoPractice('writing') }, L('去练写作', 'Practice writing')),
          h(Btn, { variant: 'outline', size: 'sm', icon: 'languages', onClick: () => gotoPractice('translation') }, L('去练翻译', 'Practice translation')),
        ),
        h('div', { className: 'ec-small ec-muted', style: { marginTop: 8 } },
          L('按分数最低的题型优先补强，或回到对应训练页继续练习。', 'Start with the section that scored lowest, or jump to the matching training tab.')),
      ),
      h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
        h(Btn, { variant: 'primary', icon: 'refresh', onClick: () => startPaper({ id: paper.id }) }, L('再考一次', 'Retake')),
        h(Btn, { variant: 'outline', icon: 'arrow-left', onClick: backToList }, L('返回模考列表', 'Back to list')),
      ),
    );
  }

  function detailsAvailable() {
    const details = (result && result.details) || {};
    return ['listening', 'reading'].filter((key) => Array.isArray(details[key]) && details[key].length > 0);
  }

  // ------------------------------------------------------------------ root
  if (mode === 'running' && paper) return renderRunning();
  if (mode === 'result' && result && paper) return renderResult();
  return h('div', null,
    h(SectionHead, {
      first: true,
      title: L('六级模考', 'CET-6 mock exam'),
      desc: L('130 分钟完整流程：写作 → 听力 → 阅读 → 翻译，交卷即出分。', 'Full 130-minute flow: writing → listening → reading → translation, scored on submit.'),
      right: h('div', { className: 'ec-row', style: { gap: 6 } },
        h(Pill, { tone: 'brand' }, `${L('目标', 'Target')} ${targetScore}`),
        daysLeft !== undefined ? h(Pill, { tone: daysLeft < 14 ? 'warn' : 'ok' }, `${daysLeft} ${L('天', 'days')}`) : null,
      ),
    }),
    listState.loading ? h(Loading, { rows: 3 })
      : listState.error ? h(ErrorNotice, { error: listState.error, onRetry: listState.reload })
        : listState.data ? renderList()
          : h(Loading, { rows: 2 }),
  );
}
