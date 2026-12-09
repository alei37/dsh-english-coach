// ===== 50-translation.js — 翻译训练视图（题材列表 → 中文原文 → 计时翻译 → AI 批改） =====
// 本文件由 scripts/build-client.mjs 拼进 Client 的单一 factory 闭包：
// 禁止 import/export/JSX/require/第三方库/顶层副作用；顶层只允许常量/函数声明与
// CSS_CHUNKS.push；其它顶层标识符一律带 Translation 前缀，避免与别的视图撞名。
// 网络只走 props.api；草稿只走 readLocal/writeLocal。

CSS_CHUNKS.push(`
.ec-translation-passage {
  font-size: 14.5px;
  line-height: 1.9;
  color: var(--dsw-alias-label-primary, #1f2329);
}
.ec-translation-editor textarea {
  min-height: 260px;
  font-size: 14px;
  line-height: 1.75;
}
.ec-translation-counter {
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-secondary, #5c6370);
}
.ec-translation-counter[data-warn='true'] {
  color: var(--dsw-alias-state-warn-primary, #d98a00);
  font-weight: 600;
}
.ec-translation-fold {
  margin-top: 10px;
}
.ec-translation-fold-btn {
  display: flex;
  align-items: center;
  gap: 5px;
  border: 0;
  background: transparent;
  padding: 0;
  cursor: pointer;
  font-size: 12.5px;
  color: var(--dsw-alias-brand-primary, #5b6cff);
}
.ec-translation-fold-hint {
  color: var(--dsw-alias-label-tertiary, #8a8f98);
  font-size: 11.5px;
}
.ec-translation-fold-body {
  margin-top: 6px;
}
.ec-translation-segment {
  padding: 10px 0;
  border-top: 1px dashed var(--dsw-alias-border-l1, #e5e8ec);
}
.ec-translation-segment:first-child {
  border-top: 0;
  padding-top: 0;
}
.ec-translation-segment-cn {
  font-size: 13px;
  line-height: 1.75;
  font-weight: 560;
  color: var(--dsw-alias-label-primary, #1f2329);
}
.ec-translation-segment-en {
  margin-top: 4px;
  font-size: 12.5px;
  line-height: 1.75;
  color: var(--dsw-alias-label-secondary, #5c6370);
}
.ec-translation-note {
  margin-top: 6px;
  padding: 6px 9px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) 9%, transparent);
  color: var(--dsw-alias-label-secondary, #5c6370);
  font-size: 12px;
  line-height: 1.7;
}
.ec-translation-feedback-row {
  margin-bottom: 8px;
  line-height: 1.65;
}
.ec-translation-feedback-reason {
  margin-top: 2px;
  color: var(--dsw-alias-label-tertiary, #8a8f98);
  font-size: 11.5px;
}
.ec-translation-last-text {
  margin-top: 6px;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2, #f2f4f7);
  color: var(--dsw-alias-label-secondary, #5c6370);
  font-size: 12.5px;
  line-height: 1.7;
  white-space: pre-wrap;
}
.ec-translation-score {
  font-size: 32px;
  line-height: 1.05;
  letter-spacing: -0.5px;
}
`);

// ---------------------------------------------------------------- 顶层辅助
const TranslationDifficultyOrder = ['cet6', 'cet4', 'ielts', 'toefl'];

const TranslationDifficultyMeta = {
  cet6: { zh: '六级', en: 'CET-6' },
  cet4: { zh: '四级', en: 'CET-4' },
  ielts: { zh: '雅思', en: 'IELTS' },
  toefl: { zh: '托福', en: 'TOEFL' },
};

const TranslationBandToneMap = { A: 'ok', B: 'brand', C: 'warn', D: 'bad' };

function TranslationDifficultyLabel(difficulty) {
  const meta = TranslationDifficultyMeta[String(difficulty || '')];
  return meta ? L(meta.zh, meta.en) : String(difficulty || L('未标注', 'Unknown'));
}

function TranslationBandTone(band) {
  return TranslationBandToneMap[String(band || '').toUpperCase()] || 'brand';
}

function TranslationToneFromScore(score) {
  const value = Number(score);
  if (!Number.isFinite(value)) return 'brand';
  if (value >= 13) return 'ok';
  if (value >= 10) return 'brand';
  if (value >= 7) return 'warn';
  return 'bad';
}

function TranslationCountWords(text) {
  const source = String(text || '');
  if (source.trim() === '') return 0;
  const matched = source.match(/[\p{L}\p{N}'-]+/gu);
  return matched ? matched.length : 0;
}

function TranslationElapsed(timerSeconds, totalSeconds) {
  const total = Math.max(0, Number(totalSeconds) || 0);
  return clampNumber(total - (Number(timerSeconds) || 0), 0, total);
}

function TranslationDraftKey(id) {
  return 'translation-draft:' + String(id || '');
}

function TranslationDraftLoad(id) {
  const saved = readLocal(TranslationDraftKey(id), null);
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return null;
  const text = typeof saved.text === 'string' ? saved.text : '';
  if (text.trim() === '') return null;
  return {
    text: text,
    seconds: clampNumber(saved.seconds, 0, 24 * 3600),
    at: saved.at || null,
  };
}

function TranslationDraftSave(id, text, seconds) {
  if (!id) return;
  writeLocal(TranslationDraftKey(id), {
    text: String(text || ''),
    seconds: Math.round(Number(seconds) || 0),
    at: Date.now(),
  });
}

function TranslationDraftClear(id) {
  if (!id) return;
  writeLocal(TranslationDraftKey(id), null);
}

// 列表 history 的记录形状有 {attempts, lastAt, lastScore?, bestScore?}，容错读取。
function TranslationHistoryOf(history, id) {
  if (!history || typeof history !== 'object' || !id) return null;
  const record = history[id] || history[String(id)];
  if (!record || typeof record !== 'object') return null;
  const attempts = Number(record.attempts) || 0;
  if (attempts <= 0) return null;
  const toNumber = function (value) {
    if (value === null || value === undefined || value === '') return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  };
  const lastScore = toNumber(record.lastScore);
  const bestScore = toNumber(record.bestScore);
  return {
    attempts: attempts,
    lastAt: record.lastAt || '',
    lastScore: lastScore,
    bestScore: bestScore,
    band: record.band ? String(record.band) : '',
    score: bestScore !== null ? bestScore : lastScore,
  };
}

// 无 AI 时 submit 只回本地统计（words/chars…），按字段是否存在动态生成统计行。
function TranslationLocalStatRows(local) {
  if (!local || typeof local !== 'object') return [];
  const rows = [];
  const push = function (key, label, value) {
    if (value === null || value === undefined || value === '') return;
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return;
    rows.push({ key: key, label: label, value: Math.round(parsed * 10) / 10 });
  };
  push('words', L('总词数', 'Words'), local.words);
  push('chars', L('字符数', 'Characters'), local.chars);
  push('sentences', L('句子数', 'Sentences'), local.sentences);
  push('paragraphs', L('段落数', 'Paragraphs'), local.paragraphs);
  push('avgSentenceLength', L('平均句长', 'Avg. sentence'), local.avgSentenceLength);
  if (local.longWordRatio !== null && local.longWordRatio !== undefined && local.longWordRatio !== '') {
    const ratio = Number(local.longWordRatio);
    if (Number.isFinite(ratio)) {
      const percent = ratio <= 1 ? ratio * 100 : ratio;
      rows.push({ key: 'longWordRatio', label: L('长词占比', 'Long words'), value: Math.round(percent * 10) / 10 + '%' });
    }
  }
  return rows;
}

function TranslationSelfScoreOptions() {
  return [
    { value: '0', label: L('较差', 'Weak') },
    { value: '1', label: L('一般', 'Fair') },
    { value: '2', label: L('良好', 'Good') },
    { value: '3', label: L('优秀', 'Great') },
  ];
}

function TranslationSelfScoreLabel(value) {
  const options = TranslationSelfScoreOptions();
  const matched = options.find(function (option) { return option.value === String(value); });
  return matched ? matched.label : '';
}

function TranslationFold(props) {
  return h('div', { className: 'ec-translation-fold' },
    h('button', {
      type: 'button',
      className: 'ec-translation-fold-btn',
      onClick: () => props.onToggle(!props.open),
    },
      h(Icon, { name: props.open ? 'chevron-down' : 'chevron-right', size: 14 }),
      h('span', null, props.label),
      props.hint ? h('span', { className: 'ec-translation-fold-hint' }, props.hint) : null,
    ),
    props.open ? h('div', { className: 'ec-translation-fold-body' }, props.children) : null,
  );
}

// ---------------------------------------------------------------- 视图
function TranslationView(props) {
  const api = props.api;
  const aiAvailable = Boolean(props.ai && props.ai.available);
  const reload = typeof props.reload === 'function' ? props.reload : function () {};

  const listRequest = useApi('/translation/list', []);
  const [selectedId, setSelectedId] = React.useState(null);
  const detailPath = selectedId ? '/translation/' + encodeURIComponent(selectedId) : null;
  const detailRequest = useApi(detailPath, [selectedId]);
  const rawDetail = detailRequest.data;
  const detail = rawDetail && selectedId && String(rawDetail.id) === String(selectedId) ? rawDetail : null;

  const [text, setText] = React.useState('');
  const [result, setResult] = React.useState(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [grading, setGrading] = React.useState(false);
  const [draftInfo, setDraftInfo] = React.useState(null);
  const [selfScore, setSelfScore] = React.useState('');
  const [showReference, setShowReference] = React.useState(true);
  const [showSegments, setShowSegments] = React.useState(true);
  const [showKeyPoints, setShowKeyPoints] = React.useState(true);
  const [showLastText, setShowLastText] = React.useState(false);
  const [submittedText, setSubmittedText] = React.useState('');
  const submittedTextRef = React.useRef('');
  submittedTextRef.current = submittedText;

  const detailId = detail ? String(detail.id) : '';
  const minutes = detail ? Math.max(1, Number(detail.minutes) || 25) : 25;
  const totalSeconds = Math.max(60, minutes * 60);
  const referenceWords = detail ? TranslationCountWords(String(detail.referenceEn || '')) : 0;
  const sampleScoreText = detail && detail.sampleScore !== null && detail.sampleScore !== undefined && Number.isFinite(Number(detail.sampleScore))
    ? roundHalf(Number(detail.sampleScore)) + ' / 15'
    : '—';
  const words = TranslationCountWords(text);
  const chars = String(text || '').length;
  const timer = useTimer(0);
  const secondsRef = React.useRef(0);
  secondsRef.current = timer.seconds;
  const textRef = React.useRef(text);
  textRef.current = text;
  const detailIdRef = React.useRef('');
  detailIdRef.current = detailId;

  // 切换题目时重置编辑器状态并按草稿恢复计时。
  React.useEffect(() => {
    setText('');
    setResult(null);
    setDraftInfo(null);
    setSelfScore('');
    setShowReference(true);
    setShowSegments(true);
    setShowKeyPoints(true);
    setShowLastText(false);
    setSubmittedText('');
    if (!detailId) return undefined;
    const saved = TranslationDraftLoad(detailId);
    if (saved !== null) {
      setText(saved.text);
      setDraftInfo({ at: saved.at, seconds: saved.seconds });
      timer.start(Math.max(0, totalSeconds - clampNumber(saved.seconds, 0, totalSeconds)));
    } else {
      timer.reset(totalSeconds);
      timer.start(totalSeconds);
    }
    return function () { timer.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detailId]);

  // 草稿自动保存：500ms 防抖；空文本直接清除草稿。
  React.useEffect(() => {
    if (!detailId) return undefined;
    const handle = setTimeout(function () {
      const elapsedNow = TranslationElapsed(secondsRef.current, totalSeconds);
      if (text.trim() === '') TranslationDraftClear(detailId);
      else TranslationDraftSave(detailId, text, elapsedNow);
    }, 500);
    return function () { clearTimeout(handle); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detailId, text]);

  // 切 tab 会直接卸载视图：卸载时同步保存最后一次输入，避免丢字。
  React.useEffect(function saveDraftOnUnmount() {
    return function flushOnUnmount() {
      const currentDetail = detailIdRef.current;
      if (!currentDetail) return;
      const currentText = textRef.current;
      if (submittedTextRef.current && currentText.trim() === submittedTextRef.current.trim()) return;
      if (currentText.trim() === '') TranslationDraftClear(currentDetail);
      else TranslationDraftSave(currentDetail, currentText, TranslationElapsed(secondsRef.current, totalSeconds));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function flushDraft() {
    if (!detailId) return;
    if (submittedText && text.trim() === submittedText.trim()) return;
    const elapsedNow = timer.started ? TranslationElapsed(timer.seconds, totalSeconds) : 0;
    if (text.trim() === '') TranslationDraftClear(detailId);
    else TranslationDraftSave(detailId, text, elapsedNow);
  }

  function openPrompt(id) {
    if (!id) return;
    if (detailId && detailId !== String(id)) flushDraft();
    setSelectedId(String(id));
  }

  function backToList() {
    flushDraft();
    setSelectedId(null);
  }

  function clearDraft() {
    if (detailId) TranslationDraftClear(detailId);
    setText('');
    setResult(null);
    setSubmittedText('');
    setDraftInfo(null);
    setSelfScore('');
    timer.reset(totalSeconds);
    timer.start(totalSeconds);
    toast(L('草稿已清除，计时重新开始。', 'Draft cleared and timer restarted.'), 'info');
  }

  function redo() {
    if (detailId) TranslationDraftClear(detailId);
    setText('');
    setResult(null);
    setSubmittedText('');
    setDraftInfo(null);
    setSelfScore('');
    setShowLastText(false);
    timer.reset(totalSeconds);
    timer.start(totalSeconds);
    toast(L('已清空本次译文，计时重新开始。', 'Cleared this attempt and restarted the timer.'), 'info');
  }

  function handleSelfScore(value) {
    setSelfScore(String(value));
    const label = TranslationSelfScoreLabel(value);
    toast(label
      ? L('已记录自评：' + label + '（仅本页展示，不写入记录）', 'Self-rating recorded: ' + label + ' (page only; not saved).')
      : L('已记录自评（仅本页展示，不写入记录）。', 'Self-rating recorded (page only; not saved).'), 'info');
  }

  async function submitNow() {
    if (!detail || submitting) return;
    setSubmitting(true);
    const elapsedNow = timer.started ? TranslationElapsed(timer.seconds, totalSeconds) : 0;
    timer.stop();
    if (text.trim() !== '') TranslationDraftSave(detail.id, text, elapsedNow);
    try {
      const data = await api.post('/translation/submit', { id: detail.id, text: text, seconds: elapsedNow });
      const response = data && typeof data === 'object' ? data : {};
      setResult(response);
      setSubmittedText(text);
      setShowReference(true);
      setShowSegments(true);
      const hasFeedback = Boolean(response.feedback);
      if (hasFeedback) {
        TranslationDraftClear(detail.id);
        setDraftInfo(null);
      }
      toast(hasFeedback
        ? L('提交成功，AI 批改已完成。', 'Submitted and graded by AI.')
        : L('提交成功；AI 反馈不可用，先对照参考译文自评。', 'Submitted. AI feedback unavailable; compare with the reference translation.'), hasFeedback ? 'success' : 'info');
      reload();
      if (listRequest.reload) listRequest.reload();
    } catch (error) {
      toast(describeError(error), 'error');
      // 提交失败时把计时器恢复到暂停前的剩余时间。
      if (timer.started) timer.start(timer.seconds);
    } finally {
      setSubmitting(false);
    }
  }

  function attemptSubmit() {
    if (!detail || submitting) return;
    if (text.trim() === '') {
      toast(L('先写一些译文再提交。', 'Write your translation before submitting.'), 'warn');
      return;
    }
    submitNow();
  }

  async function regradeNow() {
    if (!detail || grading || !aiAvailable) return;
    if (text.trim() === '') {
      toast(L('先写一些译文再重新批改。', 'Write your translation before re-grading.'), 'warn');
      return;
    }
    setGrading(true);
    try {
      const feedback = await api.post('/ai/grade', { kind: 'translation', id: detail.id, text: text });
      if (feedback && typeof feedback === 'object') {
        setResult(function (previous) {
          return Object.assign({}, previous || {}, { feedback: feedback, ai: true, aiError: null });
        });
        toast(L('已重新批改，看看新的反馈。', 'Re-graded. Check the new feedback.'), 'success');
      } else {
        toast(L('AI 没有返回有效反馈，稍后再试。', 'The AI returned no feedback. Try again later.'), 'warn');
      }
    } catch (error) {
      toast(describeError(error), 'error');
    } finally {
      setGrading(false);
    }
  }

  // ------------------------------------------------------------ 列表
  function renderPromptRow(item, history) {
    const info = TranslationHistoryOf(history, item.id);
    const itemMinutes = Number(item.minutes) || 25;
    const meta = [
      TranslationDifficultyLabel(item.difficulty),
      L(itemMinutes + ' 分钟', itemMinutes + ' min'),
    ].join(' · ');
    const tone = info ? (info.band ? TranslationBandTone(info.band) : (info.score === null ? 'brand' : TranslationToneFromScore(info.score))) : 'warn';
    return h('button', {
      key: String(item.id),
      type: 'button',
      className: 'ec-list-item',
      onClick: () => openPrompt(item.id),
    },
      h('span', { style: { flex: '0 0 auto', color: 'var(--dsw-alias-brand-primary, #5b6cff)' } }, h(Icon, { name: 'translate', size: 18 })),
      h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
        h('div', { className: 'ec-h3', style: { margin: 0 } }, String(item.title || item.id)),
        h('div', { className: 'ec-tiny ec-muted' }, meta),
      ),
      info
        ? h(Pill, { tone: tone }, h(Icon, { name: 'target', size: 12 }), info.score === null ? L('已练习', 'Attempted') : roundHalf(info.score) + ' / 15')
        : h(Pill, { tone: 'warn' }, L('未练习', 'New')),
      h(Icon, { name: 'chevron-right', size: 15, style: { color: 'var(--dsw-alias-label-tertiary, #8a8f98)' } }),
    );
  }

  function renderRecent(recent) {
    return h(Card, {
      title: L('最近提交', 'Recent submissions'),
      subtitle: L('点一行即可回到该题目继续练习。', 'Click a row to reopen that prompt.'),
      style: { marginTop: 18 },
    },
      h('div', { className: 'ec-list' }, recent.map(function (entry) {
        const record = entry.info;
        const title = entry.item && entry.item.title ? String(entry.item.title) : entry.id;
        const tone = record.band ? TranslationBandTone(record.band) : (record.score === null ? 'brand' : TranslationToneFromScore(record.score));
        return h('button', {
          key: entry.id,
          type: 'button',
          className: 'ec-list-item',
          onClick: () => openPrompt(entry.id),
        },
          h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
            h('div', { className: 'ec-small', style: { fontWeight: 560 } }, title),
            h('div', { className: 'ec-tiny ec-muted' },
              (record.lastAt ? fmtDateTime(record.lastAt) : L('时间未知', 'Unknown time')) + ' · ' + L('第 ' + record.attempts + ' 次', 'attempt ' + record.attempts),
            ),
          ),
          record.score === null
            ? h(Pill, { tone: 'warn' }, L('未评分', 'Not graded'))
            : h(Pill, { tone: tone }, roundHalf(record.score) + ' / 15'),
          h(Icon, { name: 'chevron-right', size: 15, style: { color: 'var(--dsw-alias-label-tertiary, #8a8f98)' } }),
        );
      })),
    );
  }

  function renderList() {
    if (listRequest.loading && !listRequest.data) {
      return h(Loading, { label: L('正在加载翻译题目…', 'Loading translation passages…'), rows: 4 });
    }
    if (listRequest.error) {
      return h(ErrorNotice, { error: listRequest.error, onRetry: listRequest.reload });
    }
    const payload = listRequest.data || {};
    const items = Array.isArray(payload.items) ? payload.items : [];
    const history = payload.history && typeof payload.history === 'object' ? payload.history : {};
    if (items.length === 0) {
      return h(Empty, {
        icon: 'translate',
        title: L('还没有翻译题', 'No translation passages yet'),
        desc: L('内容包没有加载到翻译题，请稍后刷新。', 'The content pack has no translation passages. Try refreshing.'),
        action: h(Btn, { variant: 'outline', size: 'sm', icon: 'refresh', onClick: listRequest.reload }, L('刷新', 'Refresh')),
      });
    }
    const buckets = [];
    TranslationDifficultyOrder.forEach(function (difficulty) {
      const groupItems = items.filter(function (item) { return String(item.difficulty || '') === difficulty; });
      if (groupItems.length > 0) buckets.push({ difficulty: difficulty, items: groupItems });
    });
    const otherItems = items.filter(function (item) { return TranslationDifficultyOrder.indexOf(String(item.difficulty || '')) === -1; });
    if (otherItems.length > 0) buckets.push({ difficulty: '', items: otherItems });

    const recent = Object.keys(history).map(function (id) {
      const info = TranslationHistoryOf(history, id);
      if (!info) return null;
      const item = items.find(function (entry) { return String(entry.id) === String(id); });
      return { id: id, info: info, item: item || null };
    }).filter(Boolean).sort(function (left, right) {
      return String(right.info.lastAt || '').localeCompare(String(left.info.lastAt || ''));
    }).slice(0, 5);

    return h('div', null,
      h(SectionHead, {
        first: true,
        title: L('翻译训练', 'Translation practice'),
        desc: L('六级翻译按难度分组；打开即自动计时，边译边存草稿，提交后 AI 批改。', 'CET-6 translation grouped by level. The timer starts on open, drafts autosave, and AI grades your submission.'),
        right: h(Btn, { variant: 'ghost', size: 'sm', icon: 'refresh', title: L('刷新题目列表', 'Refresh passage list'), onClick: listRequest.reload }, L('刷新', 'Refresh')),
      }),
      buckets.map(function (bucket) {
        return h('div', { key: bucket.difficulty || 'other' },
          h(DividerLabel, {
            label: TranslationDifficultyLabel(bucket.difficulty) + ' · ' + bucket.items.length + L(' 题', ' passages'),
            style: { margin: '14px 0 8px' },
          }),
          h('div', { className: 'ec-list' }, bucket.items.map(function (item) { return renderPromptRow(item, history); })),
        );
      }),
      recent.length > 0 ? renderRecent(recent) : null,
    );
  }

  // ------------------------------------------------------------ 结果
  function renderResult() {
    const feedback = result && result.feedback && typeof result.feedback === 'object' ? result.feedback : null;
    const local = result && result.local && typeof result.local === 'object' ? result.local : null;
    const aiError = result && result.aiError && typeof result.aiError === 'object' ? result.aiError : null;
    const record = result && result.record && typeof result.record === 'object' ? result.record : null;
    const regradeButton = h(Btn, {
      variant: 'outline',
      size: 'sm',
      icon: 'sparkles',
      disabled: grading || submitting || !aiAvailable || text.trim() === '',
      title: aiAvailable ? L('用当前译文重新请求 AI 批改', 'Ask the AI to grade the current translation again') : L('未配置 AI 模型，无法重新批改', 'No AI model configured'),
      onClick: regradeNow,
    }, grading ? L('批改中…', 'Grading…') : L('重新批改', 'Re-grade'));

    if (!feedback) {
      const rows = TranslationLocalStatRows(local);
      const selfScoreLabel = selfScore === '' ? '' : TranslationSelfScoreLabel(selfScore);
      return h(Card, {
        title: L('提交结果', 'Submission'),
        subtitle: L('AI 反馈不可用，先对照参考译文与逐句解析自评。', 'AI feedback is unavailable; compare with the reference translation and self-assess.'),
        right: regradeButton,
        style: { marginBottom: 14 },
      },
        h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap', alignItems: 'center' } },
          h(Pill, { tone: 'warn' }, h(Icon, { name: 'sparkles', size: 12 }), aiError ? L('AI 批改失败', 'AI grading failed') : L('AI 未配置', 'AI unavailable')),
          h('span', { className: 'ec-small ec-muted' }, aiError
            ? String(aiError.message || aiError.code || L('AI 服务暂时不可用。', 'The AI service is unavailable.'))
            : L('在 DSH 设置中配置默认模型后，重新提交即可获得 AI 评分。', 'Configure a default model in DSH settings, then submit again for an AI score.')),
        ),
        rows.length > 0 ? h('div', { className: 'ec-grid ec-grid-4', style: { marginTop: 12 } }, rows.map(function (row) {
          return h(Stat, { key: row.key, label: row.label, value: row.value });
        })) : null,
        h('div', { className: 'ec-row', style: { marginTop: 12, gap: 8, flexWrap: 'wrap', alignItems: 'center' } },
          h('span', { className: 'ec-small ec-muted' }, L('参考译文得分约', 'Reference score')),
          h(Pill, { tone: 'brand' }, sampleScoreText),
        ),
        h('div', { style: { marginTop: 12 } },
          h('div', { className: 'ec-small ec-muted', style: { marginBottom: 6, lineHeight: 1.7 } },
            L('对照下方参考译文，凭自己的感觉打一个分（仅本页展示，不写入学习记录）：', 'Compare with the reference below and rate your own work (page only; not saved):')),
          h(Segmented, {
            options: TranslationSelfScoreOptions(),
            value: selfScore,
            size: 'sm',
            onChange: handleSelfScore,
          }),
          selfScoreLabel ? h('div', { style: { marginTop: 8 } },
            h(Pill, { tone: 'brand' }, L('自评：' + selfScoreLabel, 'Self-rating: ' + selfScoreLabel))) : null,
        ),
        record ? h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 10 } },
          L('已记录第 ' + (Number(record.attempts) || 0) + ' 次练习' + (record.lastAt ? ' · ' + fmtDateTime(record.lastAt) : ''),
            'Attempt ' + (Number(record.attempts) || 0) + ' recorded' + (record.lastAt ? ' · ' + fmtDateTime(record.lastAt) : '')),
        ) : null,
      );
    }

    const errors = Array.isArray(feedback.errors) ? feedback.errors : [];
    const betterPhrases = Array.isArray(feedback.betterPhrases) ? feedback.betterPhrases : [];
    const nextSteps = Array.isArray(feedback.nextSteps) ? feedback.nextSteps : [];
    const scoreValue = Number(feedback.score);
    return h(Card, {
      title: L('AI 批改结果', 'AI feedback'),
      right: regradeButton,
      style: { marginBottom: 14 },
    },
      h('div', { className: 'ec-row', style: { gap: 14, alignItems: 'baseline', flexWrap: 'wrap' } },
        h('span', { className: 'ec-stat-value ec-mono ec-translation-score' }, Number.isFinite(scoreValue) ? roundHalf(scoreValue) : '—'),
        h('span', { className: 'ec-small ec-muted' }, '/ 15'),
        feedback.band ? h(Pill, { tone: TranslationBandTone(feedback.band) }, String(feedback.band) + L(' 档', ' band')) : null,
        words > 0 ? h('span', { className: 'ec-small ec-muted' }, words + L(' 词', ' words')) : null,
      ),
      errors.length > 0 ? h('div', { style: { marginTop: 14 } },
        h('div', { className: 'ec-h3', style: { margin: '0 0 8px' } }, L('需要修改的表达', 'Errors and fixes')),
        errors.map(function (entry, index) {
          return h('div', { key: index, className: 'ec-translation-feedback-row' },
            h('div', { className: 'ec-small' },
              h('span', { className: 'ec-mark' }, String(entry.original || '')),
              h('span', { style: { margin: '0 6px', color: 'var(--dsw-alias-label-tertiary, #8a8f98)' } }, '→'),
              h('span', { style: { color: 'var(--dsw-alias-state-success-primary, #1f9d55)' } }, String(entry.suggested || '')),
            ),
            entry.reason ? h('div', { className: 'ec-translation-feedback-reason' }, String(entry.reason)) : null,
          );
        }),
      ) : null,
      betterPhrases.length > 0 ? h('div', { style: { marginTop: 12 } },
        h('div', { className: 'ec-h3', style: { margin: '0 0 8px' } }, L('更地道的表达', 'Better phrases')),
        betterPhrases.map(function (entry, index) {
          return h('div', { key: index, className: 'ec-translation-feedback-row' },
            h('div', { className: 'ec-small' },
              h('span', { className: 'ec-muted' }, String(entry.cn || '')),
              h('span', { style: { margin: '0 6px', color: 'var(--dsw-alias-label-tertiary, #8a8f98)' } }, '→'),
              h('span', { style: { color: 'var(--dsw-alias-brand-primary, #5b6cff)' } }, String(entry.en || '')),
            ),
          );
        }),
      ) : null,
      feedback.referenceCompare ? h('div', { style: { marginTop: 12 } },
        h('div', { className: 'ec-h3', style: { margin: '0 0 6px' } }, L('与参考译文的差异', 'Compared with the reference')),
        h('div', { className: 'ec-small ec-muted', style: { lineHeight: 1.75 } }, String(feedback.referenceCompare)),
      ) : null,
      feedback.summary ? h('div', { className: 'ec-small ec-muted', style: { marginTop: 12, lineHeight: 1.75 } }, String(feedback.summary)) : null,
      nextSteps.length > 0 ? h('div', { style: { marginTop: 10 } },
        h('div', { className: 'ec-h3', style: { margin: '0 0 6px' } }, L('下一步建议', 'Next steps')),
        h(Bullets, { items: nextSteps.map(String) }),
      ) : null,
      record ? h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 10 } },
        L('已记录第 ' + (Number(record.attempts) || 0) + ' 次练习' + (record.lastAt ? ' · ' + fmtDateTime(record.lastAt) : ''),
          'Attempt ' + (Number(record.attempts) || 0) + ' recorded' + (record.lastAt ? ' · ' + fmtDateTime(record.lastAt) : '')),
      ) : null,
    );
  }

  // ------------------------------------------------------------ 题目详情
  function renderPassageCard() {
    return h(Card, {
      title: L('中文原文', 'Chinese passage'),
      right: h(Pill, { tone: 'brand', title: L('参考译文词数', 'Reference word count') }, L('参考译文约 ' + referenceWords + ' 词', '~' + referenceWords + ' words')),
    },
      h(RichText, { text: String(detail.passageCn || ''), className: 'ec-translation-passage' }),
      h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 10 } },
        L('六级翻译建议 140–180 词；注意文化专有名词与句间衔接。', 'CET-6 translation is usually 140–180 words; watch culture-specific terms and cohesion.')),
    );
  }

  function renderEditorCard() {
    const elapsedNow = timer.started ? TranslationElapsed(timer.seconds, totalSeconds) : 0;
    const targetLow = 140;
    const targetHigh = 180;
    const wordTone = words >= targetLow && words <= targetHigh ? 'ok' : 'warn';
    return h(Card, {
      title: L('翻译编辑器', 'Translation editor'),
      subtitle: draftInfo
        ? L('已恢复 ' + fmtDateTime(draftInfo.at) + ' 的草稿。', 'Draft restored from ' + fmtDateTime(draftInfo.at) + '.')
        : L('计时已自动开始；输入内容会自动保存草稿。', 'The timer started automatically; your text autosaves.'),
      right: h(Pill, { tone: timer.seconds <= 60 ? 'bad' : 'brand', title: L('剩余时间', 'Time left') }, h(Icon, { name: 'clock', size: 12 }), fmtClock(timer.seconds)),
      className: 'ec-translation-editor',
    },
      h(Textarea, {
        value: text,
        onChange: setText,
        rows: 12,
        spellCheck: true,
        placeholder: L('在这里写英文译文：先通读全段，再逐句翻译，注意时态、专有名词与衔接词。', 'Write your English translation here: read the whole passage, then translate sentence by sentence, watching tense, proper nouns and linking words.'),
        disabled: submitting,
      }),
      h('div', { className: 'ec-row-between', style: { marginTop: 10, gap: 10, flexWrap: 'wrap' } },
        h('div', { className: 'ec-row', style: { gap: 10, flexWrap: 'wrap', alignItems: 'center' } },
          h('span', {
            className: 'ec-small ec-translation-counter',
            'data-warn': words > 0 && (words < targetLow || words > targetHigh) ? 'true' : 'false',
          }, words + L(' 词', ' words')),
          h('div', { style: { width: 120 } },
            h(ProgressBar, { value: Math.min(words, targetHigh), total: targetHigh, tone: wordTone })),
          h('span', { className: 'ec-tiny ec-muted' }, L('目标 140–180 词', 'target 140–180 words')),
          h('span', { className: 'ec-tiny ec-muted ec-mono' }, L('已用 ', 'Elapsed ') + fmtClock(elapsedNow) + ' / ' + fmtClock(totalSeconds)),
          chars > 0 ? h('span', { className: 'ec-tiny ec-faint' }, chars + L(' 字符', ' chars')) : null,
        ),
        h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
          h(Btn, {
            variant: 'ghost',
            size: 'sm',
            icon: 'trash',
            disabled: submitting || (text === '' && !draftInfo),
            onClick: clearDraft,
          }, L('清除草稿', 'Clear draft')),
          h(Btn, { variant: 'outline', size: 'sm', icon: 'rotate', disabled: submitting, onClick: redo }, L('重来', 'Restart')),
          h(Btn, {
            variant: 'primary',
            size: 'sm',
            icon: 'sparkles',
            disabled: submitting || grading || text.trim() === '' || (submittedText !== '' && submittedText === text),
            onClick: attemptSubmit,
          }, submitting ? L('提交中…', 'Submitting…') : (aiAvailable ? L('提交并 AI 批改', 'Submit and grade with AI') : L('提交译文', 'Submit translation'))),
        ),
      ),
      h(GradingHint, {
        active: submitting || grading,
        label: grading && !submitting
          ? L('AI 正在重新批改', 'AI is re-grading')
          : (aiAvailable ? L('AI 正在批改译文', 'AI is grading your translation') : L('正在提交译文', 'Submitting your translation')),
      }),
      h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 6 } },
        L('提交后停止计时，并显示 AI 反馈、参考译文与逐句解析。', 'Submitting stops the timer and shows AI feedback, the reference translation and sentence-level notes.')),
    );
  }

  function renderRecordCard() {
    const record = result && result.record && typeof result.record === 'object'
      ? result.record
      : (detail && detail.record && typeof detail.record === 'object' ? detail.record : null);
    if (!record) return null;
    const attempts = Number(record.attempts) || 0;
    if (attempts <= 0) return null;
    const lastScoreValue = record.lastScore === null || record.lastScore === undefined ? null : Number(record.lastScore);
    const bestScoreValue = record.bestScore === null || record.bestScore === undefined ? null : Number(record.bestScore);
    const lastText = typeof record.lastText === 'string' ? record.lastText : '';
    return h(Card, { title: L('练习记录', 'Practice record'), style: { marginTop: 14 } },
      h('div', { className: 'ec-small', style: { lineHeight: 1.9 } },
        h('div', { className: 'ec-row-between' },
          h('span', { className: 'ec-muted' }, L('练习次数', 'Attempts')),
          h('span', { className: 'ec-mono' }, String(attempts))),
        Number.isFinite(bestScoreValue) ? h('div', { className: 'ec-row-between' },
          h('span', { className: 'ec-muted' }, L('最高分', 'Best score')),
          h('span', { className: 'ec-mono' }, roundHalf(bestScoreValue) + ' / 15')) : null,
        Number.isFinite(lastScoreValue) ? h('div', { className: 'ec-row-between' },
          h('span', { className: 'ec-muted' }, L('最近得分', 'Last score')),
          h('span', { className: 'ec-mono' }, roundHalf(lastScoreValue) + ' / 15')) : null,
        record.lastAt ? h('div', { className: 'ec-row-between' },
          h('span', { className: 'ec-muted' }, L('最近提交', 'Last submitted')),
          h('span', { className: 'ec-mono' }, fmtDateTime(record.lastAt))) : null,
      ),
      lastText ? h('div', { style: { marginTop: 8 } },
        h('button', {
          type: 'button',
          className: 'ec-linkish ec-small',
          style: { border: 0, background: 'transparent', padding: 0, cursor: 'pointer' },
          onClick: () => setShowLastText(!showLastText),
        }, showLastText ? L('收起上次提交', 'Hide last submission') : L('查看上次提交', 'View last submission')),
        showLastText ? h('div', { className: 'ec-translation-last-text' }, lastText) : null,
      ) : null,
      result ? h('div', { style: { marginTop: 10 } },
        h(Btn, { variant: 'ghost', size: 'sm', icon: 'rotate', onClick: redo }, L('开始新一次', 'Start a new attempt'))) : null,
    );
  }

  function renderReferenceCard() {
    return h(Card, {
      title: L('参考译文', 'Reference translation'),
      right: h(Btn, {
        variant: 'ghost',
        size: 'sm',
        icon: 'eye',
        onClick: () => setShowReference(!showReference),
      }, showReference ? L('收起', 'Hide') : L('展开', 'Show')),
      style: { marginBottom: 14 },
    },
      showReference
        ? h(RichText, { text: String(detail.referenceEn || ''), className: 'ec-article' })
        : h('div', { className: 'ec-small ec-muted' }, L('点右上角展开参考译文，对照自己的表达。', 'Click Show to compare with the reference translation.')),
      h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 8 } },
        L('参考译文约 ' + referenceWords + ' 词，参考得分约 ' + sampleScoreText + '。', 'The reference is about ' + referenceWords + ' words and scores about ' + sampleScoreText + '.')),
    );
  }

  function renderSegmentsCard() {
    const segments = Array.isArray(detail.segments) ? detail.segments : [];
    return h(Card, {
      title: L('逐句对照', 'Sentence by sentence'),
      subtitle: L('中文原文与参考译文对照，标注难点与表达选择。', 'Compare the Chinese sentences with the reference, with notes on tricky wording.'),
      right: h(Btn, {
        variant: 'ghost',
        size: 'sm',
        icon: 'eye',
        onClick: () => setShowSegments(!showSegments),
      }, showSegments ? L('收起', 'Hide') : L('展开', 'Show')),
      style: { marginBottom: 14 },
    },
      showSegments
        ? (segments.length > 0
          ? h('div', null, segments.map(function (segment, index) {
            return h('div', { key: index, className: 'ec-translation-segment' },
              h('div', { className: 'ec-translation-segment-cn' }, (index + 1) + '. ' + String(segment.cn || '')),
              h('div', { className: 'ec-translation-segment-en' }, String(segment.en || '')),
              segment.notes ? h('div', { className: 'ec-translation-note' }, String(segment.notes)) : null,
            );
          }))
          : h('div', { className: 'ec-small ec-muted' }, L('暂无逐句解析。', 'No sentence-level notes.')))
        : h('div', { className: 'ec-small ec-muted' }, L('已收起逐句对照。', 'Sentence comparison hidden.')),
    );
  }

  function renderKeyPointsCard() {
    const keyPoints = Array.isArray(detail.keyPoints) ? detail.keyPoints : [];
    return h(Card, {
      title: L('翻译要点', 'Key points'),
      subtitle: L('下笔前先想清楚这些处理方式。', 'Think these through before writing.'),
      style: { marginBottom: 14 },
    },
      h(TranslationFold, {
        open: showKeyPoints,
        onToggle: setShowKeyPoints,
        label: L('查看要点', 'Show key points'),
        hint: keyPoints.length > 0 ? keyPoints.length + L(' 条', ' points') : '',
      },
        keyPoints.length > 0
          ? h(Bullets, { items: keyPoints.map(String) })
          : h('div', { className: 'ec-small ec-muted' }, L('暂无要点提示。', 'No key points available.')),
      ),
    );
  }

  function renderDetail() {
    const header = h('div', { className: 'ec-row-between', style: { marginBottom: 10, gap: 8, flexWrap: 'wrap' } },
      h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-left', disabled: submitting || grading, onClick: backToList }, L('返回列表', 'Back to list')),
      h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
        h(Pill, { tone: timer.seconds <= 60 ? 'bad' : 'brand', title: L('剩余时间', 'Time left') }, h(Icon, { name: 'timer', size: 12 }), fmtClock(timer.seconds)),
        detail ? h(Pill, { tone: 'brand' }, TranslationDifficultyLabel(detail.difficulty)) : null,
        detail ? h(Pill, { tone: 'ok' }, L('参考译文 ' + referenceWords + ' 词', 'reference ' + referenceWords + ' words')) : null,
      ),
    );
    if (detailRequest.loading && !detail) {
      return h('div', null, header, h(Loading, { label: L('正在打开题目…', 'Opening passage…'), rows: 4 }));
    }
    if (detailRequest.error) {
      return h('div', null, header, h(ErrorNotice, { error: detailRequest.error, onRetry: detailRequest.reload }));
    }
    if (!detail) {
      return h('div', null, header, h(Empty, {
        icon: 'info',
        title: L('没有找到这道翻译题', 'Passage not found'),
        desc: L('题目可能已被移除或标识不正确。', 'This passage may have been removed or the id is invalid.'),
        action: h(Btn, { variant: 'outline', size: 'sm', disabled: submitting || grading, onClick: backToList }, L('返回列表', 'Back to list')),
      }));
    }
    return h('div', null,
      header,
      h('div', { className: 'ec-h2', style: { margin: '0 0 2px', fontSize: 18 } }, String(detail.title || detail.id)),
      h('div', { className: 'ec-tiny ec-muted', style: { marginBottom: 12 } },
        L(TranslationDifficultyLabel(detail.difficulty) + ' · 建议 ' + minutes + ' 分钟 · 满分 15 分 · 参考译文约 ' + referenceWords + ' 词',
          TranslationDifficultyLabel(detail.difficulty) + ' · suggested ' + minutes + ' min · 15 points · reference ~' + referenceWords + ' words')),
      result ? renderResult() : null,
      h('div', { className: 'ec-split ec-split-2' },
        h('div', null, renderPassageCard(), renderRecordCard()),
        h('div', null, renderEditorCard()),
      ),
      result
        ? h('div', { style: { marginTop: 14 } }, renderReferenceCard(), renderSegmentsCard(), renderKeyPointsCard())
        : h('div', { style: { marginTop: 14 } }, renderKeyPointsCard()),
    );
  }

  if (!selectedId) return renderList();
  return renderDetail();
}
