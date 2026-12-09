// ===== 40-writing.js — 写作训练视图（题材列表 → 中文提纲/句型 → 计时写作 → AI 批改） =====
// 本文件由 scripts/build-client.mjs 拼进 Client 的单一 factory 闭包：
// 禁止 import/export/JSX/require/第三方库/顶层副作用；顶层只允许常量/函数声明与
// CSS_CHUNKS.push；其它顶层标识符一律带 Writing 前缀，避免与别的视图撞名。
// 网络只走 props.api；草稿只走 readLocal/writeLocal。

CSS_CHUNKS.push(`
.ec-writing-prompt {
  font-size: 14px;
  line-height: 1.8;
  color: var(--dsw-alias-label-primary, #1f2329);
}
.ec-writing-prompt-cn {
  margin-top: 8px;
  font-size: 12.5px;
  line-height: 1.75;
  color: var(--dsw-alias-label-secondary, #5c6370);
}
.ec-writing-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}
.ec-writing-fold {
  margin-top: 10px;
}
.ec-writing-fold-btn {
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
.ec-writing-fold-hint {
  color: var(--dsw-alias-label-tertiary, #8a8f98);
  font-size: 11.5px;
}
.ec-writing-fold-body {
  margin-top: 6px;
}
.ec-writing-outline {
  margin: 0;
  padding-left: 18px;
  font-size: 12.5px;
  line-height: 1.7;
  color: var(--dsw-alias-label-secondary, #5c6370);
}
.ec-writing-outline-cn {
  margin: 2px 0 6px;
  color: var(--dsw-alias-label-tertiary, #8a8f98);
  font-size: 12px;
}
.ec-writing-chunk {
  padding: 6px 0;
  border-top: 1px dashed var(--dsw-alias-border-l1, #e5e8ec);
}
.ec-writing-chunk:first-child {
  border-top: 0;
  padding-top: 0;
}
.ec-writing-editor textarea {
  min-height: 280px;
  font-size: 14px;
  line-height: 1.8;
}
.ec-writing-counter {
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-secondary, #5c6370);
}
.ec-writing-counter[data-under='true'] {
  color: var(--dsw-alias-state-warn-primary, #d98a00);
  font-weight: 600;
}
.ec-writing-feedback-row {
  margin-bottom: 8px;
  line-height: 1.65;
}
.ec-writing-feedback-reason {
  margin-top: 2px;
  color: var(--dsw-alias-label-tertiary, #8a8f98);
  font-size: 11.5px;
}
.ec-writing-upgrade-before {
  color: var(--dsw-alias-label-secondary, #5c6370);
  text-decoration: line-through;
}
.ec-writing-last-text {
  margin-top: 6px;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2, #f2f4f7);
  color: var(--dsw-alias-label-secondary, #5c6370);
  font-size: 12.5px;
  line-height: 1.7;
  white-space: pre-wrap;
}
.ec-writing-score {
  font-size: 32px;
  line-height: 1.05;
  letter-spacing: -0.5px;
}
`);

// ---------------------------------------------------------------- 顶层辅助
const WritingGenreOrder = ['essay', 'letter', 'report'];

const WritingGenreMeta = {
  essay: { zh: '议论文', en: 'Essays' },
  letter: { zh: '书信', en: 'Letters' },
  report: { zh: '报告', en: 'Reports' },
};

const WritingBandToneMap = { A: 'ok', B: 'brand', C: 'warn', D: 'bad' };

function WritingGenreLabel(type) {
  const meta = WritingGenreMeta[String(type || '')];
  return meta ? L(meta.zh, meta.en) : L('其它', 'Other');
}

function WritingBandTone(band) {
  return WritingBandToneMap[String(band || '').toUpperCase()] || 'brand';
}

// 仅有分数没有 band 时，用同一套档位阈值反推色调。
function WritingToneFromScore(score) {
  const value = Number(score);
  if (!Number.isFinite(value)) return 'brand';
  if (value >= 13) return 'ok';
  if (value >= 10) return 'brand';
  if (value >= 7) return 'warn';
  return 'bad';
}

function WritingCountWords(text) {
  const source = String(text || '');
  if (source.trim() === '') return 0;
  const matched = source.match(/[\p{L}\p{N}'-]+/gu);
  return matched ? matched.length : 0;
}

function WritingElapsed(timerSeconds, totalSeconds) {
  const total = Math.max(0, Number(totalSeconds) || 0);
  return clampNumber(total - (Number(timerSeconds) || 0), 0, total);
}

function WritingDraftKey(id) {
  return 'writing-draft:' + String(id || '');
}

function WritingDraftLoad(id) {
  const saved = readLocal(WritingDraftKey(id), null);
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return null;
  const text = typeof saved.text === 'string' ? saved.text : '';
  if (text.trim() === '') return null;
  return {
    text: text,
    seconds: clampNumber(saved.seconds, 0, 24 * 3600),
    at: saved.at || null,
  };
}

function WritingDraftSave(id, text, seconds) {
  if (!id) return;
  writeLocal(WritingDraftKey(id), {
    text: String(text || ''),
    seconds: Math.round(Number(seconds) || 0),
    at: Date.now(),
  });
}

function WritingDraftClear(id) {
  if (!id) return;
  writeLocal(WritingDraftKey(id), null);
}

// 列表 history 里的记录形状有 {attempts, lastAt, lastScore?, bestScore?}，容错读取。
function WritingHistoryOf(history, id) {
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

function WritingDimensions(feedback) {
  const dimensions = feedback && feedback.dimensions && typeof feedback.dimensions === 'object' ? feedback.dimensions : {};
  return [
    { key: 'content', label: L('内容切题', 'Content'), value: clampNumber(dimensions.content, 0, 15) },
    { key: 'organization', label: L('结构组织', 'Organization'), value: clampNumber(dimensions.organization, 0, 15) },
    { key: 'language', label: L('语言表达', 'Language'), value: clampNumber(dimensions.language, 0, 15) },
  ];
}

// 无 AI 时 submit 只回本地统计（words/sentences/avgSentenceLength/longWordRatio…），
// 这里按字段是否存在动态生成统计行，避免依赖某个固定形状。
function WritingLocalStatRows(local) {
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

function WritingFold(props) {
  return h('div', { className: 'ec-writing-fold' },
    h('button', {
      type: 'button',
      className: 'ec-writing-fold-btn',
      onClick: () => props.onToggle(!props.open),
    },
      h(Icon, { name: props.open ? 'chevron-down' : 'chevron-right', size: 14 }),
      h('span', null, props.label),
      props.hint ? h('span', { className: 'ec-writing-fold-hint' }, props.hint) : null,
    ),
    props.open ? h('div', { className: 'ec-writing-fold-body' }, props.children) : null,
  );
}

// ---------------------------------------------------------------- 视图
function WritingView(props) {
  const api = props.api;
  const aiAvailable = Boolean(props.ai && props.ai.available);
  const reload = typeof props.reload === 'function' ? props.reload : function () {};

  const listRequest = useApi('/writing/list', []);
  const [selectedId, setSelectedId] = React.useState(null);
  const detailPath = selectedId ? '/writing/' + encodeURIComponent(selectedId) : null;
  const detailRequest = useApi(detailPath, [selectedId]);
  const rawDetail = detailRequest.data;
  const detail = rawDetail && selectedId && String(rawDetail.id) === String(selectedId) ? rawDetail : null;

  const [text, setText] = React.useState('');
  const [result, setResult] = React.useState(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [grading, setGrading] = React.useState(false);
  const [draftInfo, setDraftInfo] = React.useState(null);
  const [showOutline, setShowOutline] = React.useState(true);
  const [showChunks, setShowChunks] = React.useState(false);
  const [showSample, setShowSample] = React.useState(false);
  const [showAnalysis, setShowAnalysis] = React.useState(false);
  const [showLastText, setShowLastText] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [submittedText, setSubmittedText] = React.useState('');
  const submittedTextRef = React.useRef('');
  submittedTextRef.current = submittedText;

  const detailId = detail ? String(detail.id) : '';
  const minutes = detail ? Math.max(1, Number(detail.minutes) || 30) : 30;
  const totalSeconds = Math.max(60, minutes * 60);
  const minWords = detail ? Math.max(1, Number(detail.minWords) || 150) : 150;
  const targetBand = detail && detail.targetBand ? String(detail.targetBand) : 'B';
  const sampleScoreText = detail && detail.sampleScore !== null && detail.sampleScore !== undefined && Number.isFinite(Number(detail.sampleScore))
    ? roundHalf(Number(detail.sampleScore)) + ' / 15'
    : '—';
  const words = WritingCountWords(text);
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
    setShowOutline(true);
    setShowChunks(false);
    setShowSample(false);
    setShowAnalysis(false);
    setShowLastText(false);
    setConfirmOpen(false);
    setSubmittedText('');
    if (!detailId) return undefined;
    const saved = WritingDraftLoad(detailId);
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
      const elapsedNow = WritingElapsed(secondsRef.current, totalSeconds);
      if (text.trim() === '') WritingDraftClear(detailId);
      else WritingDraftSave(detailId, text, elapsedNow);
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
      // 已提交且未再修改的内容不再回写草稿，否则重开同题会误报「已恢复草稿」。
      if (submittedTextRef.current && currentText.trim() === submittedTextRef.current.trim()) return;
      if (currentText.trim() === '') WritingDraftClear(currentDetail);
      else WritingDraftSave(currentDetail, currentText, WritingElapsed(secondsRef.current, totalSeconds));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function flushDraft() {
    if (!detailId) return;
    if (submittedText && text.trim() === submittedText.trim()) return;
    const elapsedNow = timer.started ? WritingElapsed(timer.seconds, totalSeconds) : 0;
    if (text.trim() === '') WritingDraftClear(detailId);
    else WritingDraftSave(detailId, text, elapsedNow);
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
    if (detailId) WritingDraftClear(detailId);
    setText('');
    setResult(null);
    setSubmittedText('');
    setDraftInfo(null);
    timer.reset(totalSeconds);
    timer.start(totalSeconds);
    toast(L('草稿已清除，计时重新开始。', 'Draft cleared and timer restarted.'), 'info');
  }

  function redo() {
    if (detailId) WritingDraftClear(detailId);
    setText('');
    setResult(null);
    setSubmittedText('');
    setDraftInfo(null);
    setShowSample(false);
    setShowAnalysis(false);
    setShowLastText(false);
    setConfirmOpen(false);
    timer.reset(totalSeconds);
    timer.start(totalSeconds);
    toast(L('已清空本次作文，计时重新开始。', 'Cleared this attempt and restarted the timer.'), 'info');
  }

  async function submitNow() {
    if (!detail || submitting) return;
    setConfirmOpen(false);
    setSubmitting(true);
    const elapsedNow = timer.started ? WritingElapsed(timer.seconds, totalSeconds) : 0;
    timer.stop();
    if (text.trim() !== '') WritingDraftSave(detail.id, text, elapsedNow);
    try {
      const data = await api.post('/writing/submit', { id: detail.id, text: text, seconds: elapsedNow });
      const response = data && typeof data === 'object' ? data : {};
      setResult(response);
      setSubmittedText(text);
      // 无论 AI 是否可用，成功提交后都清掉草稿，避免重复提交/误恢复。
      WritingDraftClear(detail.id);
      setDraftInfo(null);
      const hasFeedback = Boolean(response.feedback);
      toast(hasFeedback
        ? L('提交成功，AI 批改已完成。', 'Submitted and graded by AI.')
        : L('提交成功；AI 反馈不可用，先看本地统计。', 'Submitted. AI feedback unavailable; see local stats.'), hasFeedback ? 'success' : 'info');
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
      toast(L('先写一些内容再提交。', 'Write something before submitting.'), 'warn');
      return;
    }
    if (words < minWords) {
      setConfirmOpen(true);
      return;
    }
    submitNow();
  }

  async function regradeNow() {
    if (!detail || grading || !aiAvailable) return;
    if (text.trim() === '') {
      toast(L('先写一些内容再重新批改。', 'Write something before re-grading.'), 'warn');
      return;
    }
    setGrading(true);
    try {
      const feedback = await api.post('/ai/grade', { kind: 'writing', id: detail.id, text: text });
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
    const info = WritingHistoryOf(history, item.id);
    const itemMinutes = Number(item.minutes) || 30;
    const itemMinWords = Number(item.minWords) || 150;
    const itemBand = item.targetBand ? String(item.targetBand) : 'B';
    const meta = [
      WritingGenreLabel(item.type),
      L(itemMinutes + ' 分钟', itemMinutes + ' min'),
      L('≥' + itemMinWords + ' 词', 'min ' + itemMinWords + ' words'),
      L('目标 ' + itemBand + ' 档', 'target ' + itemBand),
    ].join(' · ');
    const tone = info ? (info.band ? WritingBandTone(info.band) : (info.score === null ? 'brand' : WritingToneFromScore(info.score))) : 'warn';
    return h('button', {
      key: String(item.id),
      type: 'button',
      className: 'ec-list-item',
      onClick: () => openPrompt(item.id),
    },
      h('span', { style: { flex: '0 0 auto', color: 'var(--dsw-alias-brand-primary, #5b6cff)' } }, h(Icon, { name: 'pen', size: 18 })),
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
        const tone = record.band ? WritingBandTone(record.band) : (record.score === null ? 'brand' : WritingToneFromScore(record.score));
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
      return h(Loading, { label: L('正在加载写作题目…', 'Loading writing prompts…'), rows: 4 });
    }
    if (listRequest.error) {
      return h(ErrorNotice, { error: listRequest.error, onRetry: listRequest.reload });
    }
    const payload = listRequest.data || {};
    const items = Array.isArray(payload.items) ? payload.items : [];
    const history = payload.history && typeof payload.history === 'object' ? payload.history : {};
    if (items.length === 0) {
      return h(Empty, {
        icon: 'pen',
        title: L('还没有写作题', 'No writing prompts yet'),
        desc: L('内容包没有加载到写作题，请稍后刷新。', 'The content pack has no writing prompts. Try refreshing.'),
        action: h(Btn, { variant: 'outline', size: 'sm', icon: 'refresh', onClick: listRequest.reload }, L('刷新', 'Refresh')),
      });
    }
    const buckets = [];
    WritingGenreOrder.forEach(function (genre) {
      const groupItems = items.filter(function (item) { return String(item.type || '') === genre; });
      if (groupItems.length > 0) buckets.push({ genre: genre, items: groupItems });
    });
    const otherItems = items.filter(function (item) { return WritingGenreOrder.indexOf(String(item.type || '')) === -1; });
    if (otherItems.length > 0) buckets.push({ genre: '', items: otherItems });

    const recent = Object.keys(history).map(function (id) {
      const info = WritingHistoryOf(history, id);
      if (!info) return null;
      const item = items.find(function (entry) { return String(entry.id) === String(id); });
      return { id: id, info: info, item: item || null };
    }).filter(Boolean).sort(function (left, right) {
      return String(right.info.lastAt || '').localeCompare(String(left.info.lastAt || ''));
    }).slice(0, 5);

    return h('div', null,
      h(SectionHead, {
        first: true,
        title: L('写作训练', 'Writing practice'),
        desc: L('六级写作按体裁分组；播放器打开即自动计时，边写边存草稿，提交后 AI 批改。', 'CET-6 writing grouped by genre. The timer starts on open, drafts autosave, and AI grades your submission.'),
        right: h(Btn, { variant: 'ghost', size: 'sm', icon: 'refresh', title: L('刷新题目列表', 'Refresh prompt list'), onClick: listRequest.reload }, L('刷新', 'Refresh')),
      }),
      buckets.map(function (bucket) {
        return h('div', { key: bucket.genre || 'other' },
          h(DividerLabel, {
            label: WritingGenreLabel(bucket.genre) + ' · ' + bucket.items.length + L(' 题', ' prompts'),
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
      title: aiAvailable ? L('用当前文本重新请求 AI 批改', 'Ask the AI to grade the current text again') : L('未配置 AI 模型，无法重新批改', 'No AI model configured'),
      onClick: regradeNow,
    }, grading ? L('批改中…', 'Grading…') : L('重新批改', 'Re-grade'));

    if (!feedback) {
      const rows = WritingLocalStatRows(local);
      return h(Card, {
        title: L('提交结果', 'Submission'),
        subtitle: L('AI 反馈不可用，本次先看本地统计与参考范文。', 'AI feedback is unavailable; here are local stats and the sample essay.'),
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
        h('div', { style: { marginTop: 12 } },
          h(WritingFold, {
            open: showSample,
            onToggle: setShowSample,
            label: L('参考范文与得分', 'Sample essay and score'),
            hint: sampleScoreText,
          },
            h('div', { className: 'ec-small ec-muted', style: { marginBottom: 8, lineHeight: 1.7 } },
              L('参考范文约 ' + sampleScoreText + '，可对照它的结构与表达。', 'The sample essay scores about ' + sampleScoreText + '. Compare its structure and wording.')),
            h(RichText, { text: String(detail.sampleEssay || ''), className: 'ec-article' }),
            h(WritingFold, { open: showAnalysis, onToggle: setShowAnalysis, label: L('范文解析', 'Sample analysis') },
              h('div', { className: 'ec-small ec-muted', style: { lineHeight: 1.7 } },
                String(detail.analysis || L('暂无解析。', 'No analysis available.'))),
            ),
            Array.isArray(detail.usefulPhrases) && detail.usefulPhrases.length > 0
              ? h('div', { style: { marginTop: 6 } }, h(Bullets, { items: detail.usefulPhrases.map(String) }))
              : null,
          ),
        ),
      );
    }

    const errors = Array.isArray(feedback.errors) ? feedback.errors : [];
    const upgrades = Array.isArray(feedback.upgrades) ? feedback.upgrades : [];
    const highlights = Array.isArray(feedback.highlights) ? feedback.highlights : [];
    const nextSteps = Array.isArray(feedback.nextSteps) ? feedback.nextSteps : [];
    const scoreValue = Number(feedback.score);
    return h(Card, {
      title: L('AI 批改结果', 'AI feedback'),
      right: regradeButton,
      style: { marginBottom: 14 },
    },
      h('div', { className: 'ec-row', style: { gap: 14, alignItems: 'baseline', flexWrap: 'wrap' } },
        h('span', { className: 'ec-stat-value ec-mono ec-writing-score' }, Number.isFinite(scoreValue) ? roundHalf(scoreValue) : '—'),
        h('span', { className: 'ec-small ec-muted' }, '/ 15'),
        feedback.band ? h(Pill, { tone: WritingBandTone(feedback.band) }, String(feedback.band) + L(' 档', ' band')) : null,
        feedback.wordCount ? h('span', { className: 'ec-small ec-muted' }, Number(feedback.wordCount) + L(' 词', ' words')) : null,
      ),
      h('div', { className: 'ec-grid ec-grid-3', style: { marginTop: 12 } },
        WritingDimensions(feedback).map(function (row) {
          return h(ScoreBar, { key: row.key, label: row.label, value: row.value, max: 15 });
        }),
      ),
      errors.length > 0 ? h('div', { style: { marginTop: 14 } },
        h('div', { className: 'ec-h3', style: { margin: '0 0 8px' } }, L('需要修改的表达', 'Errors and fixes')),
        errors.map(function (entry, index) {
          return h('div', { key: index, className: 'ec-writing-feedback-row' },
            h('div', { className: 'ec-small' },
              h('span', { className: 'ec-mark' }, String(entry.original || '')),
              h('span', { style: { margin: '0 6px', color: 'var(--dsw-alias-label-tertiary, #8a8f98)' } }, '→'),
              h('span', { style: { color: 'var(--dsw-alias-state-success-primary, #1f9d55)' } }, String(entry.corrected || '')),
            ),
            entry.reason ? h('div', { className: 'ec-writing-feedback-reason' }, String(entry.reason)) : null,
          );
        }),
      ) : null,
      upgrades.length > 0 ? h('div', { style: { marginTop: 12 } },
        h('div', { className: 'ec-h3', style: { margin: '0 0 8px' } }, L('可以升级的表达', 'Upgrade suggestions')),
        upgrades.map(function (entry, index) {
          return h('div', { key: index, className: 'ec-writing-feedback-row' },
            h('div', { className: 'ec-small' },
              h('span', { className: 'ec-writing-upgrade-before' }, String(entry.before || '')),
              h('span', { style: { margin: '0 6px', color: 'var(--dsw-alias-label-tertiary, #8a8f98)' } }, '→'),
              h('span', { style: { color: 'var(--dsw-alias-brand-primary, #5b6cff)' } }, String(entry.after || '')),
            ),
            entry.why ? h('div', { className: 'ec-writing-feedback-reason' }, String(entry.why)) : null,
          );
        }),
      ) : null,
      highlights.length > 0 ? h('div', { style: { marginTop: 12 } },
        h('div', { className: 'ec-h3', style: { margin: '0 0 6px' } }, L('做得好的地方', 'What works well')),
        h(Bullets, { items: highlights.map(String) }),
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
  function renderPromptCard() {
    const outline = Array.isArray(detail.outline) ? detail.outline : [];
    const chunks = Array.isArray(detail.chunks) ? detail.chunks : [];
    const phrases = Array.isArray(detail.usefulPhrases) ? detail.usefulPhrases : [];
    return h(Card, {
      title: L('写作题目', 'Prompt'),
      right: h(Pill, { tone: 'brand', title: L('参考范文得分', 'Sample essay score') }, L('范文 ' + sampleScoreText, 'Sample ' + sampleScoreText)),
    },
      h(RichText, { text: String(detail.promptEn || ''), className: 'ec-writing-prompt' }),
      detail.promptCn ? h('div', { className: 'ec-writing-prompt-cn' }, String(detail.promptCn)) : null,
      h('div', { className: 'ec-writing-meta' },
        h(Pill, { tone: 'brand' }, WritingGenreLabel(detail.type)),
        h(Pill, null, L('建议 ' + minutes + ' 分钟', minutes + ' min')),
        h(Pill, null, L('至少 ' + minWords + ' 词', 'min ' + minWords + ' words')),
      ),
      h(WritingFold, {
        open: showOutline,
        onToggle: setShowOutline,
        label: L('提纲提示', 'Suggested outline'),
        hint: outline.length > 0 ? outline.length + L(' 条', ' points') : '',
      },
        outline.length === 0
          ? h('div', { className: 'ec-small ec-muted' }, L('暂无提纲提示。', 'No outline hints.'))
          : h('ol', { className: 'ec-writing-outline' }, outline.map(function (entry, index) {
            return h('li', { key: index },
              h('div', null, String(entry.point || '')),
              entry.cn ? h('div', { className: 'ec-writing-outline-cn' }, String(entry.cn)) : null,
            );
          })),
      ),
      h(WritingFold, {
        open: showChunks,
        onToggle: setShowChunks,
        label: L('实用表达 / 句型', 'Useful chunks'),
        hint: chunks.length > 0 ? chunks.length + L(' 条', ' items') : '',
      },
        chunks.length === 0
          ? h('div', { className: 'ec-small ec-muted' }, L('暂无表达提示。', 'No chunks available.'))
          : h('div', null, chunks.map(function (chunk, index) {
            return h('div', { key: index, className: 'ec-writing-chunk' },
              h('div', { className: 'ec-small' }, String(chunk.en || '')),
              chunk.cn ? h('div', { className: 'ec-tiny ec-muted' }, String(chunk.cn)) : null,
            );
          })),
      ),
      phrases.length > 0 ? h('div', { style: { marginTop: 10 } },
        h('div', { className: 'ec-tiny ec-faint', style: { marginBottom: 4 } }, L('可替换的亮点表达', 'Useful phrases')),
        h(Bullets, { items: phrases.map(String) }),
      ) : null,
    );
  }

  function renderEditorCard() {
    const elapsedNow = timer.started ? WritingElapsed(timer.seconds, totalSeconds) : 0;
    return h(Card, {
      title: L('写作编辑器', 'Draft editor'),
      subtitle: draftInfo
        ? L('已恢复 ' + fmtDateTime(draftInfo.at) + ' 的草稿。', 'Draft restored from ' + fmtDateTime(draftInfo.at) + '.')
        : L('计时已自动开始；输入内容会自动保存草稿。', 'The timer started automatically; your text autosaves.'),
      right: h(Pill, { tone: timer.seconds <= 60 ? 'bad' : 'brand', title: L('剩余时间', 'Time left') }, h(Icon, { name: 'clock', size: 12 }), fmtClock(timer.seconds)),
      className: 'ec-writing-editor',
    },
      h(Textarea, {
        value: text,
        onChange: setText,
        rows: 14,
        spellCheck: true,
        placeholder: L('在这里写英文作文：开头段亮明观点，主体段分层论证，结尾段收束。', 'Write your essay here: state your view, support it in body paragraphs, then conclude.'),
        disabled: submitting,
      }),
      h('div', { className: 'ec-row-between', style: { marginTop: 10, gap: 10, flexWrap: 'wrap' } },
        h('div', { className: 'ec-row', style: { gap: 10, flexWrap: 'wrap', alignItems: 'center' } },
          h('span', {
            className: 'ec-small ec-writing-counter',
            'data-under': words > 0 && words < minWords ? 'true' : 'false',
          }, words + ' / ' + minWords + L(' 词', ' words')),
          h('div', { style: { width: 110 } },
            h(ProgressBar, { value: Math.min(words, minWords), total: minWords, tone: words >= minWords ? 'ok' : 'warn' })),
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
          }, submitting ? L('提交中…', 'Submitting…') : (aiAvailable ? L('提交并 AI 批改', 'Submit and grade with AI') : L('提交作文', 'Submit essay'))),
        ),
      ),
      h(GradingHint, {
        active: submitting || grading,
        label: grading && !submitting
          ? L('AI 正在重新批改', 'AI is re-grading')
          : (aiAvailable ? L('AI 正在批改作文', 'AI is grading your essay') : L('正在提交作文', 'Submitting your essay')),
      }),
      words > 0 && words < minWords
        ? h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 6 } }, L('提示：低于建议字数可能影响内容与结构得分。', 'Tip: writing below the suggested word count may lower content and organization scores.'))
        : null,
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
        showLastText ? h('div', { className: 'ec-writing-last-text' }, lastText) : null,
      ) : null,
      result ? h('div', { style: { marginTop: 10 } },
        h(Btn, { variant: 'ghost', size: 'sm', icon: 'rotate', onClick: redo }, L('开始新一次', 'Start a new attempt'))) : null,
    );
  }

  function renderConfirmModal() {
    return h(Modal, {
      title: L('字数不足，仍然提交？', 'Below the word minimum'),
      onClose: () => setConfirmOpen(false),
      footer: [
        h(Btn, { key: 'cancel', variant: 'outline', onClick: () => setConfirmOpen(false) }, L('继续写', 'Keep writing')),
        h(Btn, { key: 'submit', variant: 'primary', disabled: submitting, onClick: submitNow }, L('仍然提交', 'Submit anyway')),
      ],
    },
      h('div', { className: 'ec-small ec-muted', style: { lineHeight: 1.75 } },
        L('当前 ' + words + ' 词，低于建议的 ' + minWords + ' 词。字数明显不足可能影响内容与结构得分，确定提交吗？',
          'You have written ' + words + ' words, below the suggested ' + minWords + '. Submitting anyway may lower content and organization scores. Submit?')),
    );
  }

  function renderDetail() {
    const header = h('div', { className: 'ec-row-between', style: { marginBottom: 10, gap: 8, flexWrap: 'wrap' } },
      h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-left', disabled: submitting || grading, onClick: backToList }, L('返回列表', 'Back to list')),
      h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
        h(Pill, { tone: timer.seconds <= 60 ? 'bad' : 'brand', title: L('剩余时间', 'Time left') }, h(Icon, { name: 'timer', size: 12 }), fmtClock(timer.seconds)),
        detail ? h(Pill, { tone: 'brand' }, WritingGenreLabel(detail.type)) : null,
        detail ? h(Pill, { tone: 'ok' }, L('目标 ' + targetBand + ' 档', 'Target ' + targetBand)) : null,
      ),
    );
    if (detailRequest.loading && !detail) {
      return h('div', null, header, h(Loading, { label: L('正在打开题目…', 'Opening prompt…'), rows: 4 }));
    }
    if (detailRequest.error) {
      return h('div', null, header, h(ErrorNotice, { error: detailRequest.error, onRetry: detailRequest.reload }));
    }
    if (!detail) {
      return h('div', null, header, h(Empty, {
        icon: 'info',
        title: L('没有找到这道写作题', 'Prompt not found'),
        desc: L('题目可能已被移除或标识不正确。', 'This prompt may have been removed or the id is invalid.'),
        action: h(Btn, { variant: 'outline', size: 'sm', disabled: submitting || grading, onClick: backToList }, L('返回列表', 'Back to list')),
      }));
    }
    return h('div', null,
      header,
      h('div', { className: 'ec-h2', style: { margin: '0 0 2px', fontSize: 18 } }, String(detail.title || detail.id)),
      h('div', { className: 'ec-tiny ec-muted', style: { marginBottom: 12 } },
        L('建议 ' + minutes + ' 分钟 · 至少 ' + minWords + ' 词 · 满分 15 分 · 目标 ' + targetBand + ' 档',
          'Suggested ' + minutes + ' min · min ' + minWords + ' words · 15 points · target ' + targetBand)),
      result ? renderResult() : null,
      h('div', { className: 'ec-split ec-split-2' },
        h('div', null, renderPromptCard(), renderRecordCard()),
        h('div', null, renderEditorCard()),
      ),
      confirmOpen ? renderConfirmModal() : null,
    );
  }

  if (!selectedId) return renderList();
  return renderDetail();
}
