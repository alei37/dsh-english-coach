// ===== ReadingView：CET-6 阅读三题型（仔细阅读 / 选词填空 / 长篇匹配） =====
// 本文件由 scripts/build-client.mjs 拼进 Client 的单一 factory 闭包：
// 禁止 import/export/JSX/require/第三方库/顶层 await；顶层只允许声明与
// CSS_CHUNKS.push；其它顶层标识符一律带 Reading 前缀，避免与别的视图撞名。
// 网络只走 props.api；计时与分数只走共享 hooks；不直接使用 document/window。

CSS_CHUNKS.push(`
.ec-reading-card {
  transition: border-color .15s, box-shadow .15s, transform .15s;
  cursor: pointer;
}
.ec-reading-card:hover {
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) 55%, var(--dsw-alias-border-l1, #e5e8ec));
  box-shadow: 0 8px 22px color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) 10%, transparent);
  transform: translateY(-1px);
}
.ec-reading-card:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #5b6cff);
  outline-offset: 2px;
}
.ec-reading-card:active { transform: none; }
.ec-reading-article-text {
  white-space: pre-wrap;
  font-size: 14px;
  line-height: 1.95;
  color: var(--dsw-alias-label-primary, #1f2329);
}
.ec-reading-blank {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 74px;
  min-height: 24px;
  margin: 0 3px;
  padding: 0 7px;
  border: 1px dashed var(--dsw-alias-border-l2, #cfd4da);
  border-radius: 6px;
  background: var(--dsw-alias-bg-base, #fff);
  color: var(--dsw-alias-brand-primary, #5b6cff);
  font: inherit;
  font-size: 12.5px;
  line-height: 1.4;
  cursor: pointer;
  vertical-align: baseline;
  transition: border-color .12s, background .12s, box-shadow .12s;
}
.ec-reading-blank:hover {
  border-color: var(--dsw-alias-brand-primary, #5b6cff);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) 8%, transparent);
}
.ec-reading-blank[data-active="true"] {
  border-style: solid;
  border-color: var(--dsw-alias-brand-primary, #5b6cff);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) 18%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) 10%, transparent);
}
.ec-reading-blank[data-filled="true"] {
  border-style: solid;
  border-color: var(--dsw-alias-border-l2, #cfd4da);
  background: var(--dsw-alias-bg-layer-2, #f2f4f7);
  color: var(--dsw-alias-label-primary, #1f2329);
  font-weight: 560;
}
.ec-reading-blank[data-state="ok"] {
  border-color: var(--dsw-alias-state-success-primary, #22a06b);
  color: var(--dsw-alias-state-success-primary, #22a06b);
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #22a06b) 9%, transparent);
}
.ec-reading-blank[data-state="bad"] {
  border-color: var(--dsw-alias-state-error-primary, #e5484d);
  color: var(--dsw-alias-state-error-primary, #e5484d);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5484d) 8%, transparent);
}
.ec-reading-blank.is-skip {
  border-style: dotted;
  opacity: .45;
  cursor: default;
}
.ec-reading-word {
  display: flex;
  align-items: center;
  gap: 7px;
  width: 100%;
  padding: 7px 9px;
  border: 1px solid var(--dsw-alias-border-l1, #e5e8ec);
  border-radius: 8px;
  background: var(--dsw-alias-bg-base, #fff);
  font: inherit;
  font-size: 13px;
  color: var(--dsw-alias-label-primary, #1f2329);
  text-align: left;
  cursor: pointer;
  transition: border-color .12s, background .12s, opacity .12s;
}
.ec-reading-word:hover {
  border-color: var(--dsw-alias-brand-primary, #5b6cff);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) 6%, transparent);
}
.ec-reading-word[data-used="true"] {
  opacity: .55;
  border-style: dashed;
  background: var(--dsw-alias-bg-layer-2, #f2f4f7);
}
.ec-reading-word[data-correct="true"] {
  opacity: 1;
  border-color: var(--dsw-alias-state-success-primary, #22a06b);
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #22a06b) 10%, transparent);
}
.ec-reading-word:disabled { cursor: default; }
.ec-reading-word-key {
  flex: 0 0 16px;
  font-size: 11px;
  font-weight: 700;
  color: var(--dsw-alias-label-tertiary, #8a8f98);
}
.ec-reading-nav { display: flex; flex-wrap: wrap; gap: 6px; }
.ec-reading-nav-btn {
  position: relative;
  width: 30px;
  height: 30px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--dsw-alias-border-l1, #e5e8ec);
  border-radius: 8px;
  background: var(--dsw-alias-bg-base, #fff);
  color: var(--dsw-alias-label-secondary, #5c6370);
  font: inherit;
  font-size: 12.5px;
  cursor: pointer;
  transition: border-color .12s, background .12s, color .12s;
}
.ec-reading-nav-btn:hover {
  border-color: var(--dsw-alias-brand-primary, #5b6cff);
  color: var(--dsw-alias-brand-primary, #5b6cff);
}
.ec-reading-nav-btn[data-answered="true"] {
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) 45%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) 12%, transparent);
  color: var(--dsw-alias-brand-primary, #5b6cff);
  font-weight: 660;
}
.ec-reading-nav-btn[data-flagged="true"]::after {
  content: '';
  position: absolute;
  top: 2px;
  right: 2px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--dsw-alias-state-warn-primary, #f5a623);
}
.ec-reading-nav-btn[data-result="ok"] {
  border-color: var(--dsw-alias-state-success-primary, #22a06b);
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #22a06b) 12%, transparent);
  color: var(--dsw-alias-state-success-primary, #22a06b);
}
.ec-reading-nav-btn[data-result="bad"] {
  border-color: var(--dsw-alias-state-error-primary, #e5484d);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5484d) 10%, transparent);
  color: var(--dsw-alias-state-error-primary, #e5484d);
}
.ec-reading-flag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-tertiary, #8a8f98);
  cursor: pointer;
  transition: color .12s, background .12s, border-color .12s;
}
.ec-reading-flag:hover {
  color: var(--dsw-alias-state-warn-primary, #f5a623);
  background: var(--dsw-alias-bg-layer-2, #f2f4f7);
}
.ec-reading-flag[data-active="true"] {
  color: var(--dsw-alias-state-warn-primary, #f5a623);
  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #f5a623) 40%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #f5a623) 10%, transparent);
}
.ec-reading-slotgrid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 6px;
}
.ec-reading-slot-row {
  display: flex;
  align-items: center;
  gap: 4px;
  border: 1px solid var(--dsw-alias-border-l1, #e5e8ec);
  border-radius: 8px;
  padding: 3px 4px 3px 3px;
  background: var(--dsw-alias-bg-base, #fff);
  transition: border-color .12s, background .12s;
}
.ec-reading-slot-row[data-active="true"] {
  border-color: var(--dsw-alias-brand-primary, #5b6cff);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) 6%, transparent);
}
.ec-reading-slot-row[data-filled="true"] .ec-reading-slot-no {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) 14%, transparent);
  color: var(--dsw-alias-brand-primary, #5b6cff);
}
.ec-reading-slot {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 7px;
  border: 0;
  background: transparent;
  padding: 4px 5px;
  border-radius: 6px;
  font: inherit;
  font-size: 12.5px;
  color: var(--dsw-alias-label-primary, #1f2329);
  text-align: left;
  cursor: pointer;
}
.ec-reading-slot:hover { background: var(--dsw-alias-bg-layer-2, #f2f4f7); }
.ec-reading-slot-no {
  flex: 0 0 20px;
  height: 20px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  color: var(--dsw-alias-label-secondary, #5c6370);
  background: var(--dsw-alias-bg-layer-2, #f2f4f7);
}
.ec-reading-detail {
  padding: 9px 0 9px 10px;
  border-top: 1px dashed var(--dsw-alias-border-l1, #e5e8ec);
  border-left: 3px solid var(--dsw-alias-border-l2, #cfd4da);
  margin-left: 2px;
}
.ec-reading-detail[data-correct="true"] { border-left-color: var(--dsw-alias-state-success-primary, #22a06b); }
.ec-reading-detail[data-correct="false"] { border-left-color: var(--dsw-alias-state-error-primary, #e5484d); }
.ec-reading-translation {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed var(--dsw-alias-border-l1, #e5e8ec);
  color: var(--dsw-alias-label-secondary, #5c6370);
  line-height: 1.85;
}
.ec-reading-timerbox {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px;
  border: 1px solid var(--dsw-alias-border-l1, #e5e8ec);
  border-radius: 999px;
  background: var(--dsw-alias-bg-base, #fff);
}
.ec-reading-timerbox[data-urgent="true"] {
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5484d) 45%, transparent);
}
.ec-reading-para {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 7px 8px;
  border-radius: 8px;
  transition: background .12s;
}
.ec-reading-para + .ec-reading-para { margin-top: 4px; }
.ec-reading-para:hover { background: var(--dsw-alias-bg-layer-2, #f2f4f7); }
@media (max-width: 700px) {
  .ec-reading-article-text { font-size: 13.5px; line-height: 1.9; }
}
`);

// ---------------------------------------------------------------------------
// Kind metadata + pure helpers (all Reading-prefixed, shared by the view)
// ---------------------------------------------------------------------------

const ReadingKindOrder = ['careful', 'cloze', 'matching'];
const ReadingKindLabels = {
  careful: ['仔细阅读', 'Careful reading'],
  cloze: ['选词填空', 'Banked cloze'],
  matching: ['长篇匹配', 'Long matching'],
};
const ReadingKindDescs = {
  careful: ['4 篇文章 · 每篇 5 道单选题 · 建议 10 分钟', '4 passages × 5 multiple-choice questions · about 10 minutes'],
  cloze: ['3 篇短文 · 每篇 10 空 · 从 A–O 词库选词 · 建议 8 分钟', '3 passages × 10 blanks · choose from word bank A–O · about 8 minutes'],
  matching: ['2 篇长文 · 10 条陈述匹配段落 A–J · 建议 15 分钟', '2 long passages · match 10 statements to paragraphs A–J · about 15 minutes'],
};

function ReadingKindLabel(kind) {
  const pair = ReadingKindLabels[kind] || ReadingKindLabels.careful;
  return L(pair[0], pair[1]);
}

function ReadingNormalizeKind(value) {
  return ReadingKindOrder.indexOf(value) >= 0 ? value : 'careful';
}

function ReadingKindDesc(kind) {
  const pair = ReadingKindDescs[kind] || ReadingKindDescs.careful;
  return L(pair[0], pair[1]);
}

function ReadingKindOfItem(item) {
  return ReadingNormalizeKind(item && item.kind);
}

function ReadingIsAnswered(value) {
  return value !== undefined && value !== null && String(value).trim() !== '';
}

function ReadingHistoryOf(history, id) {
  const source = history && typeof history === 'object' ? history : {};
  const entry = source[id];
  if (!entry || typeof entry !== 'object') return null;
  const attempts = Number(entry.attempts) || 0;
  const total = Number(entry.total) || 0;
  const bestCorrect = Number(entry.bestCorrect) || 0;
  return {
    attempts,
    total,
    bestCorrect,
    lastAt: typeof entry.lastAt === 'string' ? entry.lastAt : '',
    lastSeconds: Number(entry.lastSeconds) || 0,
  };
}

/** Suggested countdown length in seconds (at least half a minute). */
function ReadingSecondsOf(passage) {
  if (!passage) return 0;
  const minutes = Number(passage.minutes);
  return Math.max(60, Math.round((Number.isFinite(minutes) && minutes > 0 ? minutes : 10) * 60));
}

/** Flatten a passage into [{qid, index, answer, explanation}] for grading. */
function ReadingQuestionsOf(passage, kind) {
  if (!passage) return [];
  if (kind === 'cloze') {
    return (passage.blanks || [])
      .slice()
      .sort((a, b) => (Number(a.n) || 0) - (Number(b.n) || 0))
      .map((blank, index) => ({
        qid: String(blank.n),
        index,
        answer: blank.answer,
        explanation: blank.explanation,
      }));
  }
  if (kind === 'matching') {
    return (passage.statements || [])
      .slice()
      .sort((a, b) => (Number(a.n) || 0) - (Number(b.n) || 0))
      .map((statement, index) => ({
        qid: String(statement.n),
        index,
        answer: statement.answer,
        explanation: statement.explanation,
      }));
  }
  return (passage.questions || []).map((question, index) => ({
    qid: String(question.id),
    index,
    answer: question.answer,
    explanation: question.explanation,
  }));
}

/** Grade locally from the passage (GET /reading/:id includes answer/explanation). */
function ReadingLocalResult(passage, kind, answers) {
  const value = answers && typeof answers === 'object' ? answers : {};
  const details = ReadingQuestionsOf(passage, kind).map((entry) => {
    const raw = value[entry.qid];
    const your = ReadingIsAnswered(raw) ? raw : '';
    const expected = entry.answer === undefined || entry.answer === null ? '' : entry.answer;
    return {
      qid: entry.qid,
      correct: your !== '' && String(your) === String(expected),
      your,
      answer: expected,
      explanation: entry.explanation,
    };
  });
  const correctCount = details.filter((detail) => detail.correct).length;
  return {
    correct: correctCount,
    total: details.length,
    score: percentOf(correctCount, details.length),
    details,
  };
}

/** Prefer the host result, but fall back to (or narrow to) the local grading. */
function ReadingDisplayResult(apiPayload, local, focusQids) {
  const focus = Array.isArray(focusQids) && focusQids.length ? focusQids.map((qid) => String(qid)) : null;
  if (focus) {
    const set = new Set(focus);
    const details = local.details.filter((detail) => set.has(String(detail.qid)));
    const correctCount = details.filter((detail) => detail.correct).length;
    return {
      correct: correctCount,
      total: details.length,
      score: percentOf(correctCount, details.length),
      details,
      record: apiPayload && apiPayload.record ? apiPayload.record : null,
    };
  }
  if (!apiPayload || typeof apiPayload !== 'object') return local;
  const rawDetails = Array.isArray(apiPayload.details) ? apiPayload.details : null;
  const details = rawDetails && rawDetails.length ? rawDetails : local.details;
  const correctCount = Number.isFinite(Number(apiPayload.correct))
    ? Number(apiPayload.correct)
    : details.filter((detail) => detail.correct).length;
  const total = Number.isFinite(Number(apiPayload.total)) ? Number(apiPayload.total) : details.length;
  return {
    correct: correctCount,
    total,
    score: apiPayload.score,
    details,
    record: apiPayload.record || null,
  };
}

function ReadingElapsedSeconds(totalSeconds, secondsLeft) {
  const total = Math.max(0, Number(totalSeconds) || 0);
  const left = Math.max(0, Number(secondsLeft) || 0);
  return Math.max(0, Math.min(total, total - left));
}

// ---------------------------------------------------------------------------
// ReadingView
// ---------------------------------------------------------------------------


// ---------------------------------------------------------------------------
// Real exam reading (真题阅读) — bundled offline data, graded on the client
// ---------------------------------------------------------------------------

const ReadingRealKindOrder = ['cloze', 'matching', 'careful'];
const ReadingRealKindMeta = {
  cloze: { zh: '选词填空', en: 'Word bank', weight: 3.55, targetSeconds: 480 },
  matching: { zh: '长篇匹配', en: 'Matching', weight: 7.1, targetSeconds: 600 },
  careful: { zh: '仔细阅读', en: 'Careful reading', weight: 14.2, targetSeconds: 540 },
};

const ReadingRealSections = (() => {
  const out = [];
  const data = typeof REAL_READING_DATA !== 'undefined' && REAL_READING_DATA ? REAL_READING_DATA : null;
  if (!data || !Array.isArray(data.papers)) return out;
  data.papers.forEach((paper) => {
    (paper.sections || []).forEach((section) => { out.push({ section, paper }); });
  });
  return out;
})();

function ReadingRealKindLabel(kind) {
  const meta = ReadingRealKindMeta[kind];
  return meta ? L(meta.zh, meta.en) : String(kind || '');
}

function ReadingRealWeight(kind) {
  const meta = ReadingRealKindMeta[kind];
  return meta ? meta.weight : 3.55;
}

/** Suggested reading time for one exam section (CET-6 reading total ≈ 40 min). */
function ReadingRealTargetSeconds(kind) {
  const meta = ReadingRealKindMeta[kind];
  return meta && meta.targetSeconds ? meta.targetSeconds : 540;
}

function ReadingRealQuestionCount(section) {
  if (!section) return 0;
  if (section.kind === 'cloze') return Array.isArray(section.qnums) ? section.qnums.length : 10;
  if (section.kind === 'matching') return Array.isArray(section.statements) ? section.statements.length : 10;
  return Array.isArray(section.questions) ? section.questions.length : 5;
}

function ReadingRealMaxScore(section) {
  return roundHalf(ReadingRealWeight(section && section.kind) * ReadingRealQuestionCount(section));
}

function ReadingRealHistoryRead() {
  return RealPracticeReadingHistory();
}

const ReadingRealProgressPrefix = 'real-reading-progress:';
const ReadingRealProgressMaxAge = 24 * 60 * 60 * 1000;

function ReadingRealProgressRead(sectionId) {
  try {
    const saved = readLocal(ReadingRealProgressPrefix + sectionId, null);
    if (!saved || typeof saved !== 'object') return null;
    const startedAt = Number(saved.startedAt) || 0;
    if (!startedAt || Date.now() - startedAt > ReadingRealProgressMaxAge) {
      writeLocal(ReadingRealProgressPrefix + sectionId, null);
      return null;
    }
    const answers = saved.answers && typeof saved.answers === 'object' ? saved.answers : {};
    return Object.keys(answers).length ? { answers, startedAt } : null;
  } catch (error) {
    return null;
  }
}

function ReadingRealProgressWrite(sectionId, answers, startedAt) {
  try {
    if (!sectionId) return;
    writeLocal(ReadingRealProgressPrefix + sectionId, {
      answers: answers || {},
      startedAt: Number(startedAt) || Date.now(),
    });
  } catch (error) {
    // best-effort only
  }
}

function ReadingRealProgressClear(sectionId) {
  try {
    if (sectionId) writeLocal(ReadingRealProgressPrefix + sectionId, null);
  } catch (error) {
    // best-effort only
  }
}

function ReadingRealSectionLabel(item) {
  if (!item || !item.section) return '';
  const base = ReadingRealKindLabel(item.section.kind);
  if (item.section.kind !== 'careful') return base;
  return `${base} · Passage ${item.section.passageNo || 1}`;
}

function ReadingRealScoreText(score) {
  const value = Number(score) || 0;
  return value % 1 === 0 ? String(value) : value.toFixed(1);
}

const ReadingRealSectionIndex = (() => {
  const index = {};
  ReadingRealSections.forEach((entry) => { index[entry.section.id] = entry; });
  return index;
})();


function ReadingRealReadMap() {
  return RealPracticeReadMap();
}

function ReadingRealReadMark(sectionId, seconds) {
  const map = ReadingRealReadMap();
  map[sectionId] = Date.now();
  const add = Object.keys(RealPracticeStudyWords(sectionId));
  RealPracticeSaveIntensive({ id: sectionId, words: add, seconds: Number(seconds) || 0 })
    .catch(function ignoreSaveError() {});
  return map;
}

function ReadingRealStudyWordsRead(sectionId) {
  return RealPracticeStudyWords(sectionId);
}

function ReadingRealStudyWordsWrite(sectionId, words) {
  const known = RealPracticeStudyWords(sectionId);
  const add = Object.keys(words || {}).filter(function isNew(word) { return !known[word]; });
  if (add.length === 0) return;
  RealPracticeSaveIntensive({ id: sectionId, words: add, seconds: 0 })
    .catch(function ignoreSaveError() {});
}

const ReadingRealAiPrefix = 'real-reading-ai:';
const ReadingRealAiChunkChars = 2200;
const ReadingRealAiMaxAge = 30 * 24 * 60 * 60 * 1000;

function ReadingRealAiRead(sectionId) {
  try {
    const raw = readLocal(ReadingRealAiPrefix + sectionId, null);
    if (!raw || typeof raw !== 'object' || !raw.data) return null;
    const at = Number(raw.at) || 0;
    if (!at || Date.now() - at > ReadingRealAiMaxAge) return null;
    return raw;
  } catch (error) {
    return null;
  }
}

function ReadingRealAiWrite(sectionId, payload) {
  try {
    writeLocal(ReadingRealAiPrefix + sectionId, payload);
  } catch (error) {
    // ignore storage errors (quota etc.)
  }
}

function ReadingRealAiChunks(input) {
  const source = String(input || '').trim();
  if (!source) return [];
  if (source.length <= ReadingRealAiChunkChars) return [source];
  const blocks = source.split(/\n{2,}/);
  const merged = [];
  let current = '';
  blocks.forEach((block) => {
    const piece = String(block || '').trim();
    if (!piece) return;
    if (current && current.length + 2 + piece.length > ReadingRealAiChunkChars) {
      merged.push(current);
      current = piece;
    } else {
      current = current ? current + '\n\n' + piece : piece;
    }
  });
  if (current) merged.push(current);
  const chunks = [];
  merged.forEach((block) => {
    if (block.length <= ReadingRealAiChunkChars) {
      chunks.push(block);
      return;
    }
    const sentences = block.split(/(?<=[.!?])\s+/);
    let cursor = '';
    sentences.forEach((sentence) => {
      if (cursor && cursor.length + 1 + sentence.length > ReadingRealAiChunkChars) {
        chunks.push(cursor);
        cursor = sentence;
      } else {
        cursor = cursor ? cursor + ' ' + sentence : sentence;
      }
    });
    if (cursor) chunks.push(cursor);
  });
  return chunks;
}

function ReadingRealAiMerge(results) {
  const translation = [];
  const points = [];
  const wordList = [];
  const pointKeys = {};
  const wordKeys = {};
  (Array.isArray(results) ? results : []).forEach((entry) => {
    if (!entry || typeof entry !== 'object') return;
    const textValue = String(entry.translation || '').trim();
    if (textValue) translation.push(textValue);
    (Array.isArray(entry.points) ? entry.points : []).forEach((point) => {
      const sentence = String((point && point.sentence) || '').trim();
      if (!sentence) return;
      const key = sentence.slice(0, 120);
      if (pointKeys[key]) return;
      pointKeys[key] = true;
      points.push({
        sentence,
        analysis: String((point && point.analysis) || '').trim(),
        grammar: Array.isArray(point && point.grammar) ? point.grammar.map((item) => String(item)).filter(Boolean) : [],
      });
    });
    (Array.isArray(entry.keyWords) ? entry.keyWords : []).forEach((item) => {
      const word = String((item && item.word) || '').trim();
      if (!word) return;
      const key = word.toLowerCase();
      if (wordKeys[key]) return;
      wordKeys[key] = true;
      wordList.push({ word, note: String((item && item.note) || '').trim() });
    });
  });
  return { translation, points, keyWords: wordList };
}

CSS_CHUNKS.push(`
.ec-reading-ai-translation {
  white-space: pre-wrap; font-size: 13.5px; line-height: 1.9;
  color: var(--dsw-alias-label-primary, #1f2329);
}
.ec-reading-ai-section { margin-top: 12px; }
.ec-reading-ai-heading {
  font-size: 12.5px; font-weight: 660; color: var(--dsw-alias-label-secondary, #5b6474);
  margin-bottom: 6px; letter-spacing: .01em;
}
.ec-reading-ai-points { display: grid; gap: 10px; max-height: 360px; overflow: auto; padding-right: 4px; }
.ec-reading-ai-point {
  padding: 8px 10px; border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l1, #e5e8ec);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2, #f2f4f7) 55%, transparent);
}
.ec-reading-ai-sentence {
  font-size: 13px; line-height: 1.7; font-style: italic;
  color: var(--dsw-alias-label-primary, #1f2329);
}
.ec-reading-ai-word { padding: 5px 0; border-top: 1px dashed var(--dsw-alias-border-l1, #e5e8ec); }
.ec-reading-ai-word:first-child { border-top: 0; }
.ec-reading-ai-loading { display: flex; align-items: center; gap: 8px; font-size: 13px; }
.ec-reading-ai-card .ec-card { border-color: color-mix(in srgb, var(--ec-brand, #4e6bff) 22%, transparent); }
`);

function ReadingRealArticleText(section) {
  if (!section) return '';
  if (section.kind === 'cloze') {
    return (section.parts || []).map((part) => (part && part.n != null
      ? `(${part.n}) ______`
      : String((part && part.t) || ''))).join('');
  }
  if (section.kind === 'matching') {
    return (section.paragraphs || []).map((paragraph) => `${paragraph.key}. ${paragraph.text}`).join('\n\n');
  }
  return String(section.passage || '');
}

function ReadingRealPlan(history) {
  const now = Date.now();
  const today = ymd(new Date());
  const dayMs = 24 * 60 * 60 * 1000;
  const doneToday = { cloze: false, matching: false, careful: false };
  const lastAt = { cloze: 0, matching: 0, careful: 0 };
  Object.keys(history || {}).forEach((id) => {
    const entry = ReadingRealSectionIndex[id];
    if (!entry) return;
    const record = history[id] || {};
    const at = Number(record.lastAt) || 0;
    lastAt[entry.section.kind] = Math.max(lastAt[entry.section.kind] || 0, at);
    if (at && fmtDate(at, false) === today) doneToday[entry.section.kind] = true;
  });
  const pick = (kind) => {
    const all = ReadingRealSections.filter((entry) => entry.section.kind === kind);
    if (!all.length) return null;
    const fresh = all.filter((entry) => !history[entry.section.id]);
    if (fresh.length) return fresh[0];
    return all.slice().sort((a, b) => ((history[a.section.id] || {}).lastAt || 0) - ((history[b.section.id] || {}).lastAt || 0))[0];
  };
  return {
    today,
    careful: { kind: 'careful', due: !doneToday.careful, doneToday: doneToday.careful, item: pick('careful') },
    matching: { kind: 'matching', due: !lastAt.matching || now - lastAt.matching >= 2 * dayMs, doneToday: doneToday.matching, item: pick('matching') },
    cloze: { kind: 'cloze', doneToday: doneToday.cloze, item: pick('cloze') },
  };
}

CSS_CHUNKS.push(`
.ec-reading-plan { display: grid; gap: 8px; }
.ec-reading-plan-row {
  display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
  padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l1, #e5e8ec);
  border-radius: 12px; background: var(--dsw-alias-bg-layer-1, #fff);
}
.ec-reading-plan-row[data-done="true"] {
  background: color-mix(in srgb, var(--ec-ok, #12a06b) 6%, transparent);
}
.ec-reading-plan-main { flex: 1 1 190px; min-width: 0; }
.ec-reading-plan-title { font-size: 14px; font-weight: 640; }
.ec-reading-word-item { padding: 8px 0; border-top: 1px dashed var(--dsw-alias-border-l1, #e5e8ec); }
.ec-reading-word-item:first-child { border-top: 0; }
.ec-reading-cloze-bank { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
`);

CSS_CHUNKS.push(`
.ec-reading-real-entry {
  border: 1px solid color-mix(in srgb, var(--ec-brand, #4e6bff) 20%, transparent);
  background: linear-gradient(135deg, color-mix(in srgb, var(--ec-brand, #4e6bff) 6%, transparent), transparent 62%);
}
.ec-reading-real-passage { font-size: 14px; line-height: 1.95; white-space: pre-wrap; }
.ec-reading-real-blank {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 42px; height: 26px; margin: 0 3px; padding: 0 8px;
  border-radius: 8px; border: 1px dashed var(--dsw-alias-border-l2, #cbd2dc);
  background: var(--dsw-alias-bg-layer-2, #f2f4f7); color: var(--dsw-alias-label-secondary, #5b6474);
  font-size: 12.5px; font-weight: 640; cursor: pointer; vertical-align: middle;
}
.ec-reading-real-blank[data-filled="true"] {
  border-style: solid; border-color: color-mix(in srgb, var(--ec-brand, #4e6bff) 45%, transparent);
  background: color-mix(in srgb, var(--ec-brand, #4e6bff) 12%, transparent);
  color: var(--ec-brand, #4e6bff);
}
.ec-reading-real-statement {
  padding: 10px 0; border-top: 1px dashed var(--dsw-alias-border-l1, #e5e8ec);
}
.ec-reading-real-statement:first-child { border-top: 0; }
.ec-reading-real-letter {
  width: 30px; height: 28px; border-radius: 8px; cursor: pointer;
  border: 1px solid var(--dsw-alias-border-l1, #e0e4ea);
  background: var(--dsw-alias-bg-layer-1, #fff); color: var(--dsw-alias-label-secondary, #5b6474);
  font-size: 12.5px; font-weight: 640;
}
.ec-reading-real-letter[data-active="true"] {
  border-color: color-mix(in srgb, var(--ec-brand, #4e6bff) 55%, transparent);
  background: color-mix(in srgb, var(--ec-brand, #4e6bff) 14%, transparent);
  color: var(--ec-brand, #4e6bff);
}
.ec-reading-real-submit {
  display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
  margin-top: 14px; padding-top: 12px; border-top: 1px dashed var(--dsw-alias-border-l1, #e5e8ec);
}
`);

function ReadingView(props) {
  const api = props.api;

  // ---- state -------------------------------------------------------------
  const [kind, setKind] = React.useState(() => ReadingNormalizeKind(readLocal('reading-kind', 'careful')));
  const [selected, setSelected] = React.useState(null);
  const [answers, setAnswers] = React.useState({});
  const [flags, setFlags] = React.useState({});
  const [activeBlank, setActiveBlank] = React.useState(1);
  const [result, setResult] = React.useState(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [confirmSubmit, setConfirmSubmit] = React.useState(null);
  const [showTranslation, setShowTranslation] = React.useState(false);
  const [showWrongOnly, setShowWrongOnly] = React.useState(false);
  const [focusQids, setFocusQids] = React.useState(null);
  const [real, setReal] = React.useState(null);
  const [realHistory, setRealHistory] = React.useState(ReadingRealHistoryRead);
  const [realStudyWords, setRealStudyWords] = React.useState({});
  const [realAi, setRealAi] = React.useState(null);
  const [realConfirm, setRealConfirm] = React.useState(false);

  const timer = useTimer(0);
  const realNow = useNow(1000, Boolean(real && real.status === 'running'));
  const realAiNow = useNow(1000, Boolean(realAi && realAi.status === 'loading'));
  const questionRefs = React.useRef([]);
  const blankRefs = React.useRef({});

  const selectedId = selected ? selected.id : null;
  const selectedIdRef = React.useRef(null);
  selectedIdRef.current = selectedId;
  const submitSeqRef = React.useRef(0);

  // ---- data --------------------------------------------------------------
  const listRequest = useApi('/reading/list', []);
  const detailRequest = useApi(
    selectedId ? `/reading/${encodeURIComponent(selectedId)}` : null,
    [selectedId],
    { initial: null },
  );

  const rawPassage = detailRequest.data;
  const passage = rawPassage && (!selectedId || rawPassage.id === selectedId) ? rawPassage : null;
  const kindOfPassage = selected ? ReadingKindOfItem(selected) : kind;

  const items = (listRequest.data && listRequest.data.items) || [];
  const history = (listRequest.data && listRequest.data.history) || {};
  const kindItems = items.filter((item) => ReadingKindOfItem(item) === kind);

  const questions = (passage && passage.questions) || [];
  const blanks = (passage && kindOfPassage === 'cloze' && Array.isArray(passage.blanks)
    ? passage.blanks.slice().sort((a, b) => (Number(a.n) || 0) - (Number(b.n) || 0))
    : []);
  const wordBank = passage && kindOfPassage === 'cloze' && Array.isArray(passage.wordBank) ? passage.wordBank : [];
  const paragraphs = passage && kindOfPassage === 'matching' && Array.isArray(passage.paragraphs) ? passage.paragraphs : [];
  const statements = (passage && kindOfPassage === 'matching' && Array.isArray(passage.statements)
    ? passage.statements.slice().sort((a, b) => (Number(a.n) || 0) - (Number(b.n) || 0))
    : []);

  const wordMap = {};
  wordBank.forEach((entry) => {
    if (entry && entry.key !== undefined) wordMap[String(entry.key)] = entry.word || '';
  });

  const passageEntries = ReadingQuestionsOf(passage, kindOfPassage);
  const entryMap = {};
  passageEntries.forEach((entry) => { entryMap[String(entry.qid)] = entry; });

  const allQids = passageEntries.map((entry) => String(entry.qid));
  const focusSet = focusQids && focusQids.length ? new Set(focusQids.map((qid) => String(qid))) : null;
  const visibleQids = allQids.filter((qid) => !focusSet || focusSet.has(String(qid)));
  const answeredCount = visibleQids.filter((qid) => ReadingIsAnswered(answers[qid])).length;
  const flaggedCount = visibleQids.filter((qid) => Boolean(flags[qid])).length;

  const resultMap = {};
  if (result && Array.isArray(result.details)) {
    result.details.forEach((detail) => {
      if (detail && detail.qid !== undefined) resultMap[String(detail.qid)] = detail;
    });
  }
  const wrongCount = result && Array.isArray(result.details)
    ? result.details.filter((detail) => !detail.correct).length
    : 0;

  const totalSeconds = ReadingSecondsOf(passage);
  const elapsedSeconds = ReadingElapsedSeconds(totalSeconds, timer.seconds);
  const historyInfo = selected ? ReadingHistoryOf(history, selected.id) : null;

  // Real-exam reading timer: wall-clock count-up from the attempt start (also
  // restored from an unfinished draft), compared with the suggested time.
  const realRunningEntry = real && real.sectionId
    ? ReadingRealSections.find((entry) => entry.section.id === real.sectionId)
    : null;
  const realTargetSeconds = realRunningEntry ? ReadingRealTargetSeconds(realRunningEntry.section.kind) : 540;
  const realStartedAt = real && real.startedAt ? Number(real.startedAt) : 0;
  const realNowMs = realNow && typeof realNow.getTime === 'function' ? realNow.getTime() : Date.now();
  const realElapsedSeconds = real && real.status === 'running' && realStartedAt > 0
    ? Math.max(0, Math.round((realNowMs - realStartedAt) / 1000))
    : (real && real.result && Number(real.result.seconds) > 0 ? Math.round(Number(real.result.seconds)) : 0);

  // ---- lifecycle ---------------------------------------------------------
  React.useEffect(() => {
    if (!passage) return undefined;
    const seconds = ReadingSecondsOf(passage);
    timer.reset(seconds);
    timer.start(seconds);
    setAnswers({});
    setFlags({});
    setResult(null);
    setFocusQids(null);
    setShowWrongOnly(false);
    setShowTranslation(false);
    setConfirmSubmit(null);
    setActiveBlank(1);
    return () => timer.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passage]);

  // ---- small actions -----------------------------------------------------
  function handleKindChange(next) {
    const value = ReadingNormalizeKind(next);
    setKind(value);
    writeLocal('reading-kind', value);
  }

  function openItem(item) {
    if (!item) return;
    const nextKind = ReadingKindOfItem(item);
    setKind(nextKind);
    writeLocal('reading-kind', nextKind);
    setSelected(item);
    setAnswers({});
    setFlags({});
    setResult(null);
    setFocusQids(null);
    setShowWrongOnly(false);
    setShowTranslation(false);
    setConfirmSubmit(null);
    setActiveBlank(1);
    setSubmitting(false);
  }

  function backToList() {
    timer.stop();
    setSubmitting(false);
    setSelected(null);
    setAnswers({});
    setFlags({});
    setResult(null);
    setFocusQids(null);
    setShowWrongOnly(false);
    setShowTranslation(false);
    setConfirmSubmit(null);
    setActiveBlank(1);
  }

  function setAnswer(qid, value) {
    const key = String(qid);
    setAnswers((previous) => {
      const next = { ...previous };
      if (!ReadingIsAnswered(value)) delete next[key];
      else next[key] = value;
      return next;
    });
  }

  function clearAnswer(qid) {
    const key = String(qid);
    setAnswers((previous) => {
      if (!ReadingIsAnswered(previous[key])) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  }

  function clearAllAnswers() {
    setAnswers({});
    if (kindOfPassage === 'cloze') setActiveBlank(1);
  }

  function toggleFlag(qid) {
    const key = String(qid);
    setFlags((previous) => {
      const next = { ...previous };
      if (next[key]) delete next[key];
      else next[key] = true;
      return next;
    });
  }

  function jumpTo(index) {
    const node = questionRefs.current[index];
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function handleBlankClick(n) {
    const qid = String(n);
    if (result) {
      const detail = resultMap[qid];
      if (detail && detail.explanation) toast(String(detail.explanation), 'info');
      return;
    }
    if (activeBlank === n && ReadingIsAnswered(answers[qid])) {
      clearAnswer(qid);
      return;
    }
    setActiveBlank(n);
    const node = blankRefs.current[n];
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function pickWord(key) {
    if (result) return;
    const n = Number(activeBlank) || 1;
    const qid = String(n);
    if (String(answers[qid]) === String(key)) {
      clearAnswer(qid);
      return;
    }
    const next = { ...answers };
    Object.keys(next).forEach((otherQid) => {
      if (String(next[otherQid]) === String(key)) delete next[otherQid];
    });
    next[qid] = key;
    setAnswers(next);
    const order = blanks.map((blank) => Number(blank.n)).filter((value) => Number.isFinite(value));
    const index = order.indexOf(n);
    for (let step = 1; step <= order.length; step += 1) {
      const candidate = order[(index + step) % order.length];
      if (!ReadingIsAnswered(next[String(candidate)])) {
        setActiveBlank(candidate);
        break;
      }
    }
  }

  function toggleTimer() {
    if (!passage) return;
    if (timer.running) {
      timer.stop();
      return;
    }
    if (timer.seconds <= 0) {
      timer.reset(totalSeconds);
      timer.start(totalSeconds);
      return;
    }
    timer.start();
  }

  function handleRetry() {
    timer.reset(totalSeconds);
    timer.start(totalSeconds);
    setAnswers({});
    setFlags({});
    setResult(null);
    setFocusQids(null);
    setShowWrongOnly(false);
    setConfirmSubmit(null);
    setActiveBlank(1);
  }

  function handleWrongOnlyPractice() {
    if (!result || !Array.isArray(result.details)) return;
    const wrong = result.details
      .filter((detail) => !detail.correct && detail.qid !== undefined)
      .map((detail) => String(detail.qid));
    if (!wrong.length) return;
    timer.reset(totalSeconds);
    timer.start(totalSeconds);
    setAnswers({});
    setFlags({});
    setResult(null);
    setFocusQids(wrong);
    setShowWrongOnly(false);
    setConfirmSubmit(null);
    setActiveBlank(1);
    toast(L(`开始错题重练（${wrong.length} 题）`, `Wrong-only practice (${wrong.length} questions)`), 'info');
  }

  function handleSubmit() {
    if (!passage || submitting || result) return;
    const unanswered = visibleQids.filter((qid) => !ReadingIsAnswered(answers[qid])).length;
    if (unanswered > 0) {
      setConfirmSubmit({ count: unanswered });
      return;
    }
    submitAnswers();
  }

  async function submitAnswers() {
    if (!passage || submitting) return;
    const submitId = String(passage.id);
    const submitSeq = submitSeqRef.current + 1;
    submitSeqRef.current = submitSeq;
    setConfirmSubmit(null);
    setSubmitting(true);
    const submitted = {};
    visibleQids.forEach((qid) => {
      if (ReadingIsAnswered(answers[qid])) submitted[qid] = answers[qid];
    });
    const seconds = elapsedSeconds;
    const local = ReadingLocalResult(passage, kindOfPassage, submitted);
    let payload = null;
    let fromLocal = false;
    let submitError = null;
    try {
      try {
        payload = await api.post('/reading/submit', {
          id: passage.id,
          answers: submitted,
          seconds,
        });
      } catch (error) {
        fromLocal = true;
        submitError = error;
      }
      // 提交期间可能已返回列表或切换文章：丢弃旧回包，避免成绩串台/冻结新计时器。
      if (String(selectedIdRef.current) !== submitId) return;
      if (submitError) {
        toast(`${describeError(submitError)} · ${L('本次使用本地判分', 'graded locally this time')}`, 'warn');
      }
      const display = ReadingDisplayResult(payload, local, focusQids);
      timer.stop();
      setResult({ ...display, seconds, fromLocal });
      setShowWrongOnly(false);
      if (typeof props.reload === 'function') props.reload();
      listRequest.reload();
      if (!fromLocal) {
        toast(
          focusSet
            ? L('错题重练已提交', 'Wrong-only practice submitted')
            : L('已提交，成绩已记录', 'Submitted — score saved'),
          'success',
        );
      }
    } finally {
      // 只重置本次请求自己的 submitting，旧请求晚到不得清掉新请求的状态。
      if (submitSeqRef.current === submitSeq) setSubmitting(false);
    }
  }

  // ---- shared label rendering -------------------------------------------
  function answerText(value) {
    if (!ReadingIsAnswered(value)) return L('未作答', '—');
    const raw = String(value);
    if (kindOfPassage === 'cloze' && wordMap[raw]) return `${raw} · ${wordMap[raw]}`;
    return raw;
  }

  function questionLabel(qid) {
    const key = String(qid);
    const entry = entryMap[key];
    if (kindOfPassage === 'careful') return entry && entry.index !== undefined ? `Q${entry.index + 1}` : key;
    if (kindOfPassage === 'cloze') return L(`空 ${key}`, `Blank ${key}`);
    return L(`第 ${key} 题`, `Q${key}`);
  }

  function renderFlagButton(qid) {
    const key = String(qid);
    return h('button', {
      type: 'button',
      className: 'ec-reading-flag',
      'data-active': flags[key] ? 'true' : 'false',
      title: flags[key] ? L('取消标记', 'Remove flag') : L('标记本题，稍后回看', 'Flag this question for review'),
      'aria-label': flags[key] ? L('取消标记', 'Remove flag') : L('标记本题', 'Flag question'),
      onClick: () => toggleFlag(key),
    }, h(Icon, { name: 'star', size: 14 }));
  }

  // ---- list view ---------------------------------------------------------
  function renderListItem(item) {
    const itemKind = ReadingKindOfItem(item);
    const itemHistory = ReadingHistoryOf(history, item.id);
    const best = itemHistory && itemHistory.total > 0 ? `${itemHistory.bestCorrect}/${itemHistory.total}` : '';
    return h('div', {
      key: item.id,
      role: 'button',
      tabIndex: 0,
      className: 'ec-card ec-reading-card',
      onClick: () => openItem(item),
      onKeyDown: (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openItem(item);
        }
      },
    },
      h('div', { className: 'ec-row-between', style: { alignItems: 'flex-start', gap: 10 } },
        h('div', { style: { minWidth: 0, flex: '1 1 auto' } },
          h('div', { className: 'ec-h3', style: { marginBottom: 7, lineHeight: 1.45 } }, item.title || L('未命名文章', 'Untitled passage')),
          h('div', { className: 'ec-row', style: { gap: 6 } },
            h(Pill, { tone: 'brand' }, ReadingKindLabel(itemKind)),
            h('span', { className: 'ec-tiny ec-muted' }, `${Number(item.wordCount) || 0} ${L('词', 'words')}`),
            h('span', { className: 'ec-tiny ec-muted' }, `${Number(item.minutes) || 0} ${L('分钟', 'min')}`),
            h('span', { className: 'ec-tiny ec-muted' }, `${Number(item.questionCount) || 0} ${L('题', 'questions')}`),
          ),
        ),
        h(Icon, { name: 'arrow-right', size: 16, style: { color: 'var(--dsw-alias-label-tertiary, #8a8f98)', marginTop: 4, flex: '0 0 auto' } }),
      ),
      h('div', {
        className: 'ec-row-between',
        style: {
          marginTop: 10,
          paddingTop: 8,
          borderTop: '1px dashed var(--dsw-alias-border-l1, #e5e8ec)',
          gap: 6,
        },
      },
        h('span', { className: 'ec-tiny ec-faint' },
          itemHistory
            ? `${L('已练', 'Practiced')} ${itemHistory.attempts} ${L('次', '×')}${best ? ` · ${L('最佳', 'best')} ${best}` : ''}`
            : L('尚未练习', 'Not practiced yet')),
        itemHistory && itemHistory.lastAt
          ? h('span', { className: 'ec-tiny ec-faint' }, `${L('上次', 'Last')} ${fmtDate(itemHistory.lastAt, false)}`)
          : null,
      ),
    );
  }

  function renderList() {
    // 生成题已移除：阅读页只展示真题（真题数据内联在客户端，不依赖宿主重启）。
    if (true) {
      return h('div', null,
        h(SectionHead, {
          first: true,
          title: L('真题阅读', 'Past CET-6 reading'),
          desc: L('练习内容只保留历年真题：27 套 82 篇（选词填空 / 长篇匹配 / 仔细阅读），按真实分值本地判分。', 'Only past papers: 27 sets / 82 passages, scored with real exam weights.'),
        }),
        renderRealEntry(),
      );
    }
    const practiced = kindItems.filter((item) => {
      const itemHistory = ReadingHistoryOf(history, item.id);
      return Boolean(itemHistory && itemHistory.attempts > 0);
    }).length;
    const rates = kindItems
      .map((item) => ReadingHistoryOf(history, item.id))
      .filter((itemHistory) => itemHistory && itemHistory.total > 0)
      .map((itemHistory) => itemHistory.bestCorrect / itemHistory.total);
    const averageBest = rates.length
      ? Math.round((rates.reduce((sum, rate) => sum + rate, 0) / rates.length) * 100)
      : 0;
    const summary = kindItems.length
      ? `${L('已练', 'Practiced')} ${practiced}/${kindItems.length}${rates.length ? ` · ${L('平均最佳', 'avg best')} ${averageBest}%` : ''}`
      : '';

    return h('div', null,
      h(SectionHead, {
        first: true,
        title: L('阅读训练', 'Reading practice'),
        desc: ReadingKindDesc(kind),
        right: summary ? h('div', { className: 'ec-small ec-muted' }, summary) : null,
      }),
      h('div', { style: { marginBottom: 12 } },
        h(Segmented, {
          options: ReadingKindOrder.map((value) => ({ value, label: ReadingKindLabel(value) })),
          value: kind,
          onChange: handleKindChange,
        }),
      ),
      renderRealEntry(),
      listRequest.error && !listRequest.data
        ? h(ErrorNotice, {
          error: listRequest.error,
          title: L('阅读列表加载失败', 'Failed to load reading list'),
          onRetry: listRequest.reload,
        })
        : listRequest.loading && !listRequest.data
          ? h(Loading, { label: L('加载阅读篇目…', 'Loading passages…'), rows: 3 })
          : kindItems.length === 0
            ? h(Empty, {
              icon: 'reading',
              title: L('这个题型还没有内容', 'No passages for this type yet'),
              desc: L('请检查插件内容文件是否已安装。', 'Check that the plugin content files are installed.'),
            })
            : h('div', { className: 'ec-grid ec-grid-2' }, kindItems.map(renderListItem)),
    );
  }

  // ---- article renderers -------------------------------------------------
  function renderTranslationBlock() {
    if (!passage || !passage.sampleTranslation) return null;
    return h('div', { style: { marginTop: 12 } },
      h(Btn, {
        variant: 'ghost',
        size: 'sm',
        icon: showTranslation ? 'eye-off' : 'eye',
        onClick: () => setShowTranslation((value) => !value),
      }, showTranslation ? L('收起参考译文', 'Hide translation') : L('查看参考译文', 'Show translation')),
      showTranslation
        ? h('div', { className: 'ec-reading-translation' },
          h(RichText, { text: String(passage.sampleTranslation), className: 'ec-small' }))
        : null,
    );
  }

  function renderBlank(n) {
    const qid = String(n);
    const chosen = answers[qid];
    const detail = resultMap[qid];
    const focused = !focusSet || focusSet.has(qid);
    if (!focused) {
      return h('span', { key: `blank-skip-${qid}`, className: 'ec-reading-blank is-skip' }, String(n));
    }
    return h('button', {
      key: `blank-${qid}`,
      type: 'button',
      ref: (node) => { blankRefs.current[n] = node; },
      className: 'ec-reading-blank',
      'data-active': activeBlank === n ? 'true' : 'false',
      'data-filled': ReadingIsAnswered(chosen) ? 'true' : 'false',
      'data-state': detail ? (detail.correct ? 'ok' : 'bad') : undefined,
      title: detail && detail.explanation ? String(detail.explanation) : L(`第 ${n} 空`, `Blank ${n}`),
      onClick: () => handleBlankClick(n),
    }, ReadingIsAnswered(chosen) ? (wordMap[String(chosen)] || String(chosen)) : String(n));
  }

  function renderClozeText() {
    if (!passage) return null;
    const source = String(passage.text || '');
    const pattern = /\((\d+)\)_{2,}/g;
    const nodes = [];
    let lastIndex = 0;
    let match = pattern.exec(source);
    while (match) {
      if (match.index > lastIndex) nodes.push(source.slice(lastIndex, match.index));
      nodes.push(renderBlank(Number(match[1])));
      lastIndex = pattern.lastIndex;
      match = pattern.exec(source);
    }
    if (lastIndex < source.length) nodes.push(source.slice(lastIndex));
    return h('div', { className: 'ec-reading-article-text' }, nodes);
  }

  function renderWordBank() {
    if (!wordBank.length) return null;
    const correctLetters = new Set();
    if (result) {
      blanks.forEach((blank) => {
        if (blank && blank.answer !== undefined) correctLetters.add(String(blank.answer));
      });
    }
    return h('div', { style: { marginTop: 14 } },
      h(DividerLabel, { label: L('词库（A–O）', 'Word bank (A–O)') }),
      h('div', { className: 'ec-grid ec-grid-3', style: { marginTop: 8, gap: 8 } },
        wordBank.map((entry) => {
          const key = String(entry.key);
          const used = Object.keys(answers).some((qid) => String(answers[qid]) === key);
          return h('button', {
            key,
            type: 'button',
            className: 'ec-reading-word',
            'data-used': used && !result ? 'true' : 'false',
            'data-correct': result && correctLetters.has(key) ? 'true' : 'false',
            disabled: Boolean(result),
            onClick: () => pickWord(key),
          },
            h('span', { className: 'ec-reading-word-key' }, key),
            h('span', { style: { flex: '1 1 auto', minWidth: 0 } }, String(entry.word || '')),
            used && !result ? h(Icon, { name: 'check', size: 12, style: { color: 'var(--ec-ok)' } }) : null,
          );
        }),
      ),
      h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 6, lineHeight: 1.6 } },
        L('先点原文中的空格，再点词库里的单词；再次点击同一空格或同一单词可清除。', 'Tap a blank, then a word. Tap the same blank or word again to clear it.')),
    );
  }

  function renderMatchingParagraphs() {
    return h('div', null,
      paragraphs.map((paragraph) => h('div', { key: paragraph.id, className: 'ec-reading-para' },
        h('div', { style: { flex: '0 0 auto', marginTop: 1 } }, h(Pill, { tone: 'brand' }, String(paragraph.id))),
        h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
          h(RichText, { text: String(paragraph.text || ''), className: 'ec-small', style: { lineHeight: 1.8 } })),
      )),
    );
  }

  function renderArticle() {
    if (!passage) return null;
    const title = kindOfPassage === 'careful'
      ? L('文章', 'Passage')
      : kindOfPassage === 'cloze'
        ? L('原文', 'Passage')
        : L('段落 A–J', 'Paragraphs A–J');
    const subtitle = kindOfPassage === 'matching'
      ? L('把右侧 10 条陈述与段落 A–J 匹配', 'Match the 10 statements on the right with paragraphs A–J')
      : kindOfPassage === 'cloze'
        ? L('从下方词库中选词填入空格', 'Choose words from the bank below to fill the blanks')
        : null;
    return h(Card, { title, subtitle },
      kindOfPassage === 'careful'
        ? h(RichText, { text: String(passage.text || '') })
        : kindOfPassage === 'cloze'
          ? h('div', null, renderClozeText(), renderWordBank())
          : renderMatchingParagraphs(),
      renderTranslationBlock(),
    );
  }

  // ---- question panels ---------------------------------------------------
  function renderNavCard(entries) {
    return h('div', { className: 'ec-card', style: { marginBottom: 12 } },
      h('div', { className: 'ec-row-between', style: { marginBottom: 8 } },
        h('div', { className: 'ec-h3', style: { margin: 0 } }, L('答题卡', 'Answer sheet')),
        h('div', { className: 'ec-tiny ec-muted' },
          `${L('已答', 'Answered')} ${answeredCount}/${visibleQids.length}${flaggedCount ? ` · ${L('标记', 'flagged')} ${flaggedCount}` : ''}`),
      ),
      h('div', { className: 'ec-reading-nav' },
        entries.map((entry) => {
          const detail = resultMap[entry.qid];
          return h('button', {
            key: entry.qid,
            type: 'button',
            className: 'ec-reading-nav-btn',
            'data-answered': ReadingIsAnswered(answers[entry.qid]) ? 'true' : 'false',
            'data-flagged': flags[entry.qid] ? 'true' : 'false',
            'data-result': detail ? (detail.correct ? 'ok' : 'bad') : undefined,
            title: `${L('跳到', 'Go to')} ${entry.label}`,
            onClick: () => jumpTo(entry.index),
          }, entry.label);
        }),
      ),
    );
  }

  function renderSubmitBlock() {
    return h('div', { style: { marginTop: 12 } },
      h(Btn, {
        variant: 'primary',
        block: true,
        icon: 'check',
        disabled: submitting,
        onClick: handleSubmit,
      }, submitting ? L('提交中…', 'Submitting…') : L('提交答案', 'Submit answers')),
      h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 6, textAlign: 'center' } },
        L('提交后立即判分并计入练习记录。', 'Submitted answers are scored instantly and saved to your history.')),
    );
  }

  function renderCarefulPanel() {
    const entries = [];
    const nodes = [];
    questions.forEach((question, index) => {
      const qid = String(question.id);
      if (focusSet && !focusSet.has(qid)) return;
      entries.push({ qid, index, label: index + 1 });
      const detail = resultMap[qid];
      nodes.push(h('div', {
        key: qid,
        ref: (node) => { questionRefs.current[index] = node; },
        className: 'ec-card',
        style: { marginTop: 0 },
      },
        h('div', { className: 'ec-row-between', style: { marginBottom: 8 } },
          h('div', { className: 'ec-row', style: { gap: 6 } },
            h(Pill, { tone: 'brand' }, `Q${index + 1}`),
            ReadingIsAnswered(answers[qid])
              ? h(Pill, { tone: 'ok' }, L('已答', 'Answered'))
              : h(Pill, { tone: 'warn' }, L('未答', 'Open')),
            flags[qid] ? h(Pill, { tone: 'warn' }, L('已标记', 'Flagged')) : null,
          ),
          renderFlagButton(qid),
        ),
        h('div', { style: { fontWeight: 560, lineHeight: 1.7, margin: '0 0 10px' } }, String(question.stem || '')),
        h(QuestionOptions, {
          options: Array.isArray(question.options) ? question.options : [],
          value: ReadingIsAnswered(answers[qid]) ? answers[qid] : '',
          onChange: (value) => setAnswer(qid, value),
          revealed: Boolean(detail),
          answer: detail ? detail.answer : question.answer,
          disabled: Boolean(result),
        }),
      ));
    });
    return h('div', null,
      entries.length > 1 ? renderNavCard(entries) : null,
      h('div', { className: 'ec-list', style: { gap: 10 } }, nodes),
      focusSet
        ? h('div', { className: 'ec-row', style: { marginTop: 10, gap: 8 } },
          h(Pill, { tone: 'warn' }, L(`错题重练：${entries.length} 题`, `Wrong-only: ${entries.length}`)),
          h(Btn, { variant: 'ghost', size: 'sm', icon: 'rotate', onClick: handleRetry }, L('回到全套', 'Back to full set')),
        )
        : null,
      result ? null : renderSubmitBlock(),
    );
  }

  function renderSlot(blank) {
    const qid = String(blank.n);
    const chosen = answers[qid];
    const detail = resultMap[qid];
    return h('div', {
      key: qid,
      className: 'ec-reading-slot-row',
      'data-active': activeBlank === Number(blank.n) ? 'true' : 'false',
      'data-filled': ReadingIsAnswered(chosen) ? 'true' : 'false',
    },
      h('button', {
        type: 'button',
        className: 'ec-reading-slot',
        title: detail && detail.explanation ? String(detail.explanation) : undefined,
        onClick: () => handleBlankClick(Number(blank.n)),
      },
        h('span', { className: 'ec-reading-slot-no' }, String(blank.n)),
        h('span', {
          style: { flex: '1 1 auto', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
        }, ReadingIsAnswered(chosen) ? (wordMap[String(chosen)] || String(chosen)) : L('未填', 'empty')),
        detail
          ? h(Icon, {
            name: detail.correct ? 'check' : 'x',
            size: 13,
            style: { color: detail.correct ? 'var(--ec-ok)' : 'var(--ec-bad)', flex: '0 0 auto' },
          })
          : null,
      ),
      renderFlagButton(qid),
    );
  }

  function renderClozePanel() {
    const visibleBlanks = blanks.filter((blank) => !focusSet || focusSet.has(String(blank.n)));
    return h('div', null,
      h('div', { className: 'ec-card', style: { marginBottom: 12 } },
        h('div', { className: 'ec-row-between', style: { marginBottom: 8 } },
          h('div', { className: 'ec-h3', style: { margin: 0 } }, L('答题卡', 'Answer sheet')),
          h('div', { className: 'ec-tiny ec-muted' },
            `${L('已填', 'Filled')} ${answeredCount}/${visibleQids.length}${flaggedCount ? ` · ${L('标记', 'flagged')} ${flaggedCount}` : ''}`),
        ),
        h('div', { className: 'ec-reading-slotgrid' }, visibleBlanks.map((blank) => renderSlot(blank))),
        h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 8 } },
          L('点击编号可在原文中定位该空；点击原文空格也可激活。', 'Tap a number to locate the blank in the passage; blanks in the passage are clickable too.')),
      ),
      focusSet
        ? h('div', { className: 'ec-row', style: { gap: 8 } },
          h(Pill, { tone: 'warn' }, L(`错题重练：${visibleQids.length} 题`, `Wrong-only: ${visibleQids.length}`)),
          h(Btn, { variant: 'ghost', size: 'sm', icon: 'rotate', onClick: handleRetry }, L('回到全套', 'Back to full set')),
        )
        : null,
      result ? null : renderSubmitBlock(),
    );
  }

  function renderMatchingPanel() {
    const entries = [];
    const nodes = [];
    statements.forEach((statement, index) => {
      const qid = String(statement.n);
      if (focusSet && !focusSet.has(qid)) return;
      entries.push({ qid, index, label: statement.n });
      const detail = resultMap[qid];
      nodes.push(h('div', {
        key: qid,
        ref: (node) => { questionRefs.current[index] = node; },
        className: 'ec-card',
        style: { marginTop: 0 },
      },
        h('div', { className: 'ec-row-between', style: { marginBottom: 6 } },
          h('div', { className: 'ec-row', style: { gap: 6 } },
            h(Pill, { tone: 'brand' }, `Q${statement.n}`),
            ReadingIsAnswered(answers[qid])
              ? h(Pill, { tone: 'ok' }, L('已匹配', 'Matched'))
              : h(Pill, { tone: 'warn' }, L('未匹配', 'Open')),
            flags[qid] ? h(Pill, { tone: 'warn' }, L('已标记', 'Flagged')) : null,
          ),
          renderFlagButton(qid),
        ),
        h('div', { style: { lineHeight: 1.7, margin: '0 0 9px' } }, String(statement.text || '')),
        h('div', { className: 'ec-row', style: { gap: 8 } },
          h('select', {
            className: 'ec-select',
            value: ReadingIsAnswered(answers[qid]) ? answers[qid] : '',
            disabled: Boolean(result),
            style: { width: 200, maxWidth: '100%' },
            onChange: (event) => setAnswer(qid, event.target.value),
          },
            h('option', { value: '' }, L('选择段落', 'Choose paragraph')),
            paragraphs.map((paragraph) => h('option', { key: paragraph.id, value: paragraph.id }, `${paragraph.id}`)),
          ),
          detail
            ? h('span', {
              className: 'ec-small',
              style: { color: detail.correct ? 'var(--ec-ok)' : 'var(--ec-bad)' },
            }, detail.correct ? L('匹配正确', 'Correct') : `${L('正确答案', 'Answer')} ${answerText(detail.answer)}`)
            : null,
        ),
      ));
    });
    return h('div', null,
      entries.length > 1 ? renderNavCard(entries) : null,
      h('div', { className: 'ec-list', style: { gap: 10 } }, nodes),
      focusSet
        ? h('div', { className: 'ec-row', style: { marginTop: 10, gap: 8 } },
          h(Pill, { tone: 'warn' }, L(`错题重练：${entries.length} 题`, `Wrong-only: ${entries.length}`)),
          h(Btn, { variant: 'ghost', size: 'sm', icon: 'rotate', onClick: handleRetry }, L('回到全套', 'Back to full set')),
        )
        : null,
      result ? null : renderSubmitBlock(),
    );
  }

  function renderQuestionsPanel() {
    if (!passage) return null;
    if (kindOfPassage === 'cloze') return renderClozePanel();
    if (kindOfPassage === 'matching') return renderMatchingPanel();
    return renderCarefulPanel();
  }

  // ---- result summary ----------------------------------------------------
  function renderDetailRow(detail) {
    const qid = String(detail.qid);
    const expected = detail.answer !== undefined ? detail.answer : (entryMap[qid] ? entryMap[qid].answer : '');
    return h('div', {
      key: qid,
      className: 'ec-reading-detail',
      'data-correct': detail.correct ? 'true' : 'false',
    },
      h('div', { className: 'ec-row-between', style: { gap: 8 } },
        h('div', { className: 'ec-row', style: { gap: 6 } },
          h('span', { className: 'ec-small', style: { fontWeight: 620 } }, questionLabel(qid)),
          h(Pill, { tone: detail.correct ? 'ok' : 'bad' }, detail.correct ? L('正确', 'Correct') : L('错误', 'Wrong')),
        ),
        h('div', { className: 'ec-tiny ec-muted' },
          h('span', null, `${L('你的答案', 'Your answer')} `),
          h('span', { className: 'ec-mono' }, answerText(detail.your)),
          h('span', { style: { margin: '0 6px' } }, '·'),
          h('span', null, `${L('正确答案', 'Answer')} `),
          h('span', { className: 'ec-mono' }, answerText(expected)),
        ),
      ),
      detail.explanation
        ? h('div', { className: 'ec-small ec-muted', style: { marginTop: 5, lineHeight: 1.7 } }, String(detail.explanation))
        : null,
    );
  }

  function renderResult() {
    if (!result) return null;
    const total = Number(result.total) || 0;
    const correct = Number(result.correct) || 0;
    const percent = Math.round(percentOf(correct, total || 1));
    const details = Array.isArray(result.details) ? result.details : [];
    const shown = showWrongOnly ? details.filter((detail) => !detail.correct) : details;
    const focused = Boolean(focusSet);
    return h('div', {
      className: 'ec-card',
      style: {
        marginBottom: 14,
        borderColor: result.fromLocal
          ? 'color-mix(in srgb, var(--dsw-alias-state-warn-primary, #f5a623) 45%, transparent)'
          : undefined,
      },
    },
      h('div', { className: 'ec-row-between', style: { gap: 12, marginBottom: 8, alignItems: 'flex-start' } },
        h('div', { className: 'ec-row', style: { gap: 12, alignItems: 'center' } },
          h(Ring, {
            value: correct,
            total: total || 1,
            size: 60,
            stroke: 7,
            tone: percent >= 60 ? 'ok' : 'bad',
            label: `${percent}%`,
          }),
          h('div', { style: { minWidth: 0 } },
            h('div', { className: 'ec-h2', style: { margin: 0 } },
              focused ? L('错题重练结果', 'Wrong-only result') : L('本次成绩', 'Your score')),
            h('div', { className: 'ec-small ec-muted' },
              `${correct} / ${total} ${L('题正确', 'correct')} · ${L('用时', 'time')} ${fmtDuration(result.seconds || 0)}`),
            result.record && Number(result.record.attempts)
              ? h('div', { className: 'ec-tiny ec-faint' },
                `${L('累计练习', 'Attempts')} ${Number(result.record.attempts)} · ${L('最佳', 'best')} ${Number(result.record.bestCorrect) || 0}/${Number(result.record.total) || total}`)
              : null,
            result.fromLocal
              ? h('div', { className: 'ec-tiny', style: { color: 'var(--dsw-alias-state-warn-primary, #b26a00)', marginTop: 2 } },
                L('后端提交失败，本次成绩由本地判分生成。', 'Backend submit failed — graded locally.'))
              : null,
          ),
        ),
        h('div', { className: 'ec-row', style: { gap: 6, justifyContent: 'flex-end' } },
          details.length && wrongCount
            ? h(Btn, {
              variant: 'ghost',
              size: 'sm',
              icon: showWrongOnly ? 'list' : 'x',
              onClick: () => setShowWrongOnly((value) => !value),
            }, showWrongOnly ? L('查看全部', 'Show all') : L(`只看错题 (${wrongCount})`, `Wrong only (${wrongCount})`))
            : null,
          passage && passage.sampleTranslation
            ? h(Btn, {
              variant: 'ghost',
              size: 'sm',
              icon: 'translate',
              onClick: () => setShowTranslation((value) => !value),
            }, showTranslation ? L('收起译文', 'Hide translation') : L('参考译文', 'Translation'))
            : null,
          h(Btn, { variant: 'outline', size: 'sm', icon: 'rotate', onClick: handleRetry }, L('重做', 'Retry')),
          wrongCount && !focused
            ? h(Btn, { variant: 'primary', size: 'sm', icon: 'target', onClick: handleWrongOnlyPractice },
              L('错题重练', 'Wrong-only'))
            : null,
        ),
      ),
      h(ProgressBar, { value: correct, total: total || 1, tone: percent >= 60 ? 'ok' : 'bad', style: { marginBottom: 12 } }),
      h(DividerLabel, { label: `${L('逐题解析', 'Question review')} · ${shown.length}/${details.length}` }),
      h('div', null, shown.map(renderDetailRow)),
      shown.length === 0
        ? h('div', { className: 'ec-small ec-muted', style: { marginTop: 8 } },
          details.length ? L('没有错题，全部正确。', 'No wrong answers — all correct.') : L('没有可解析的题目。', 'No questions to review.'))
        : null,
    );
  }

  // ---- detail header -----------------------------------------------------
  function renderTimerBox() {
    if (!passage) return null;
    const urgent = timer.seconds <= 60 && !result;
    return h('div', {
      className: 'ec-reading-timerbox',
      'data-urgent': urgent ? 'true' : 'false',
      title: `${L('建议时长', 'Suggested time')} ${Math.round(totalSeconds / 60)} ${L('分钟', 'min')}`,
    },
      h(Icon, { name: 'timer', size: 14, style: { color: 'var(--dsw-alias-label-tertiary, #8a8f98)' } }),
      h('span', { className: 'ec-timer', 'data-urgent': urgent ? 'true' : 'false' }, fmtClock(timer.seconds)),
      result
        ? null
        : h(Btn, {
          variant: 'ghost',
          size: 'sm',
          icon: timer.running ? 'pause' : 'play',
          title: timer.running ? L('暂停计时', 'Pause timer') : L('继续计时', 'Resume timer'),
          onClick: toggleTimer,
        }),
      timer.seconds === 0 && !result ? h(Pill, { tone: 'warn' }, L('时间到', 'Time up')) : null,
    );
  }

  function renderDetailHeader() {
    const title = (passage && passage.title) || (selected && selected.title) || L('阅读练习', 'Reading practice');
    const minutes = Number((passage && passage.minutes) || (selected && selected.minutes)) || 0;
    const words = Number((passage && passage.wordCount) || (selected && selected.wordCount)) || 0;
    const questionCount = passage ? passageEntries.length : Number(selected && selected.questionCount) || 0;
    return h('div', { className: 'ec-row-between', style: { gap: 10, marginBottom: 12, alignItems: 'flex-start' } },
      h('div', { className: 'ec-row', style: { gap: 8, alignItems: 'flex-start', minWidth: 0 } },
        h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-left', onClick: backToList }, L('返回', 'Back')),
        h('div', { style: { minWidth: 0 } },
          h('div', { className: 'ec-h2', style: { lineHeight: 1.45 } }, String(title)),
          h('div', { className: 'ec-row', style: { gap: 6, marginTop: 2 } },
            h(Pill, { tone: 'brand' }, ReadingKindLabel(kindOfPassage)),
            minutes ? h(Pill, undefined, `${L('建议', 'Suggested')} ${minutes} ${L('分钟', 'min')}`) : null,
            words ? h('span', { className: 'ec-tiny ec-muted' }, `${words} ${L('词', 'words')}`) : null,
            questionCount ? h('span', { className: 'ec-tiny ec-muted' }, `${questionCount} ${L('题', 'questions')}`) : null,
            historyInfo && historyInfo.attempts > 0
              ? h('span', { className: 'ec-tiny ec-muted' }, `${L('最佳', 'Best')} ${historyInfo.bestCorrect}/${historyInfo.total}`)
              : null,
          ),
        ),
      ),
      h('div', { className: 'ec-row', style: { gap: 8, justifyContent: 'flex-end' } },
        renderTimerBox(),
        result
          ? h(Btn, { variant: 'outline', size: 'sm', icon: 'rotate', onClick: handleRetry }, L('重做', 'Retry'))
          : h('div', { className: 'ec-row', style: { gap: 8 } },
            h(Btn, {
              variant: 'ghost',
              size: 'sm',
              icon: 'x',
              disabled: submitting || answeredCount === 0,
              onClick: clearAllAnswers,
            }, L('清空', 'Clear')),
            h(Btn, {
              variant: 'primary',
              size: 'sm',
              icon: 'check',
              disabled: submitting,
              onClick: handleSubmit,
            }, submitting ? L('提交中…', 'Submitting…') : L('提交', 'Submit')),
          ),
      ),
    );
  }

  function renderConfirmSubmit() {
    if (!confirmSubmit) return null;
    return h(Modal, {
      title: L('还有未作答的题目', 'Unanswered questions'),
      subtitle: L('未作答的题目会按错误计入，但仍可继续作答。', 'Unanswered questions count as wrong, but you can keep working.'),
      onClose: () => setConfirmSubmit(null),
      footer: [
        h(Btn, { key: 'cancel', variant: 'ghost', onClick: () => setConfirmSubmit(null) }, L('继续作答', 'Keep working')),
        h(Btn, { key: 'submit', variant: 'primary', icon: 'check', onClick: submitAnswers }, L('仍然提交', 'Submit anyway')),
      ],
    },
      h('div', { className: 'ec-small ec-muted' },
        L(`还有 ${confirmSubmit.count} 道题未作答，确定现在提交吗？`, `${confirmSubmit.count} question(s) are still unanswered. Submit anyway?`)),
    );
  }


  // ---- real exam reading -------------------------------------------------
  function openRealList() {
    setReal({ status: 'list', filter: 'all', sectionId: null, answers: {}, result: null, focusBlank: null });
    setRealAi(null);
    setSelected(null);
  }

  function exitReal() {
    setReal(null);
    setRealAi(null);
    setSelected(null);
  }

  function realStart(sectionId) {
    const found = ReadingRealSections.find((entry) => entry.section.id === sectionId);
    if (!found) return;
    const saved = ReadingRealProgressRead(sectionId);
    const savedStartedAt = saved ? Number(saved.startedAt) || 0 : 0;
    const restoredStartedAt = savedStartedAt > 0 && Date.now() - savedStartedAt < 6 * 60 * 60 * 1000
      ? savedStartedAt
      : Date.now();
    setReal({
      status: 'running',
      filter: 'all',
      sectionId,
      answers: saved ? saved.answers : {},
      startedAt: saved ? restoredStartedAt : Date.now(),
      result: null,
      focusBlank: null,
    });
    setRealAi(null);
    setSelected(null);
    if (saved) toast(L('已恢复上次未交卷的作答', 'Restored your previous attempt'), 'info');
  }

  function realBackToList() {
    if (!real || !real.sectionId) return;
    ReadingRealProgressWrite(real.sectionId, real.answers || {}, real.startedAt);
    setRealConfirm(false);
    setReal(Object.assign({}, real, { status: 'list', sectionId: null, answers: {}, startedAt: null, result: null, focusBlank: null }));
  }

  function requestRealBack() {
    if (!real) return;
    const answered = Object.keys(real.answers || {}).filter((key) => real.answers[key]).length;
    if (answered > 0) { setRealConfirm(true); return; }
    realBackToList();
  }

  function realSetFilter(filter) {
    setReal((previous) => (previous ? Object.assign({}, previous, { filter }) : previous));
  }

  function realSetAnswer(key, value) {
    setReal((previous) => {
      if (!previous) return previous;
      const nextAnswers = Object.assign({}, previous.answers);
      const current = nextAnswers[String(key)];
      if (value === '' || value === undefined || value === null || current === value) delete nextAnswers[String(key)];
      else nextAnswers[String(key)] = value;
      ReadingRealProgressWrite(previous.sectionId, nextAnswers, previous.startedAt);
      return Object.assign({}, previous, { answers: nextAnswers });
    });
  }

  function realSetFocus(n) {
    setReal((previous) => (previous ? Object.assign({}, previous, { focusBlank: previous.focusBlank === n ? null : n }) : previous));
  }

  function realPickWord(letter) {
    if (!real || !real.sectionId) return;
    const found = ReadingRealSections.find((entry) => entry.section.id === real.sectionId);
    if (!found) return;
    const nums = found.section.qnums || [];
    if (!nums.length) return;
    const target = real.focusBlank != null ? real.focusBlank : (nums.find((n) => !real.answers[String(n)]) || nums[0]);
    if (target == null) return;
    const nextAnswers = Object.assign({}, real.answers, { [String(target)]: letter });
    const nextFocus = nums.find((n) => n !== target && !nextAnswers[String(n)]);
    ReadingRealProgressWrite(real.sectionId, nextAnswers, real.startedAt);
    setReal(Object.assign({}, real, { answers: nextAnswers, focusBlank: nextFocus != null ? nextFocus : null }));
  }

  function realSubmit() {
    if (!real || real.status !== 'running' || !real.sectionId) return;
    const found = ReadingRealSections.find((entry) => entry.section.id === real.sectionId);
    if (!found) return;
    const section = found.section;
    const details = [];
    let correct = 0;
    if (section.kind === 'cloze') {
      (section.qnums || []).forEach((n) => {
        const your = String(real.answers[String(n)] || '');
        const answer = String((section.answers || {})[String(n)] || '');
        const hit = Boolean(your) && your === answer;
        if (hit) correct += 1;
        details.push({ key: String(n), label: `第 ${n} 空`, your, answer, correct: hit });
      });
    } else if (section.kind === 'matching') {
      (section.statements || []).forEach((statement) => {
        const key = String(statement.n);
        const your = String(real.answers[key] || '');
        const answer = String((section.answers || {})[key] || '');
        const hit = Boolean(your) && your === answer;
        if (hit) correct += 1;
        details.push({ key, label: `第 ${statement.n} 题`, your, answer, correct: hit, context: statement.text });
      });
    } else {
      (section.questions || []).forEach((question) => {
        const key = String(question.n);
        const your = String(real.answers[key] || '');
        const answer = String(question.answer || '');
        const hit = Boolean(your) && your === answer;
        if (hit) correct += 1;
        details.push({ key, label: `第 ${question.n} 题`, your, answer, correct: hit, context: question.stem, options: question.options });
      });
    }
    const score = roundHalf(ReadingRealWeight(section.kind) * correct);
    const maxScore = ReadingRealMaxScore(section);
    const seconds = Math.max(0, Math.round(realElapsedSeconds || 0));
    const targetSeconds = ReadingRealTargetSeconds(section.kind);
    const entry = { sectionId: section.id, kind: section.kind, score, maxScore, correct, total: details.length, at: Date.now(), seconds, targetSeconds };
    const nextHistory = Object.assign({}, realHistory);
    const previous = nextHistory[section.id] || { best: 0, attempts: 0 };
    const previousBestSeconds = Number(previous.bestSeconds) || 0;
    nextHistory[section.id] = {
      best: Math.max(Number(previous.best) || 0, score),
      attempts: (Number(previous.attempts) || 0) + 1,
      lastAt: entry.at,
      lastScore: score,
      lastSeconds: seconds,
      bestSeconds: seconds > 0
        ? (previousBestSeconds > 0 ? Math.min(previousBestSeconds, seconds) : seconds)
        : previousBestSeconds,
      total: details.length,
    };
    setRealHistory(nextHistory);
    RealPracticeMergeReading(section.id, nextHistory[section.id]);
    RealPracticeSaveReading({
      id: section.id,
      kind: section.kind,
      score,
      maxScore,
      correct,
      total: details.length,
      seconds,
    })
      .then(function readingSaved() { if (props.reload) props.reload(); })
      .catch(function readingSaveFailed(error) { toast(describeError(error), 'warn'); });
    ReadingRealProgressClear(section.id);
    setReal(Object.assign({}, real, { status: 'result', result: Object.assign({}, entry, { details }) }));
    const plan = ReadingRealPlan(nextHistory);
    if (section.kind === 'careful' && plan.careful.doneToday) {
      toast(L('今日仔细阅读任务已完成 ✓', 'Today\'s careful reading is done ✓'), 'success');
    }
    if (section.kind === 'matching' && plan.matching.doneToday) {
      toast(L('今日长篇匹配任务已完成 ✓', 'Today\'s matching task is done ✓'), 'success');
    }
  }

  function realStudy(sectionId) {
    setReal((previous) => (previous ? Object.assign({}, previous, { status: 'study', sectionId }) : previous));
    setRealStudyWords(ReadingRealStudyWordsRead(sectionId));
    const cached = ReadingRealAiRead(sectionId);
    setRealAi(cached
      ? { sectionId, status: 'done', data: cached.data, at: Number(cached.at) || Date.now(), model: String(cached.model || ''), partial: false }
      : { sectionId, status: 'idle' });
  }

  function realStudyBack() {
    setReal((previous) => {
      if (!previous) return previous;
      if (previous.result) return Object.assign({}, previous, { status: 'result' });
      return Object.assign({}, previous, { status: 'list', sectionId: null, answers: {}, startedAt: null, result: null, focusBlank: null });
    });
  }

  function realStudyWordAdded(word, context) {
    const key = String(word || '').trim().toLowerCase();
    if (!key || !real || !real.sectionId) return;
    setRealStudyWords((previous) => {
      const current = previous || {};
      if (current[key]) return current;
      const next = Object.assign({}, current);
      next[key] = { word: key, context: String(context || '').trim().slice(0, 400), at: Date.now() };
      ReadingRealStudyWordsWrite(real.sectionId, next);
      return next;
    });
  }

  function realStudyFinish() {
    if (!real || !real.sectionId) return;
    const studySeconds = Math.max(0, Math.round((Date.now() - Number(real.startedAt || Date.now())) / 1000));
    ReadingRealReadMark(real.sectionId, studySeconds);
    setReal((previous) => (previous ? Object.assign({}, previous, { status: 'result' }) : previous));
    toast(L('精读完成，已记录', 'Intensive reading finished'), 'success');
  }

  function realAiAsk() {
    if (!real || !real.sectionId) return;
    const found = ReadingRealSections.find((entry) => entry.section.id === real.sectionId);
    if (!found) return;
    const aiInfo = props.ai || null;
    if (aiInfo && aiInfo.available === false) {
      toast(L('当前 AI 不可用，请先在 DSH 设置里配置默认模型', 'AI is unavailable; configure a model in DSH first'), 'warn');
      return;
    }
    const articleText = ReadingRealArticleText(found.section).trim();
    const chunks = ReadingRealAiChunks(articleText);
    if (!chunks.length) {
      toast(L('这篇文章没有可讲解的文本', 'No text to explain'), 'warn');
      return;
    }
    const sectionId = found.section.id;
    const label = `${found.paper.title} · ${ReadingRealSectionLabel(found)}`;
    const startedAt = Date.now();
    setRealAi({ sectionId, status: 'loading', startedAt, loaded: 0, total: chunks.length });
    const requests = chunks.map((chunk, index) => api.post('/ai/explain', {
      text: chunk,
      context: label,
      question: chunks.length > 1
        ? `这是文章的第 ${index + 1}/${chunks.length} 部分：给出整体中文翻译、逐句拆解（最多保留 5 个最难句子）和关键词（最多 8 个），保持精炼。`
        : '请帮我理解这篇文章：给出整体中文翻译、逐句拆解（最多保留 5 个最难句子）和关键词（最多 8 个），保持精炼。',
    }).then((payload) => payload || {})
      .then((data) => {
        setRealAi((previous) => {
          if (!previous || previous.sectionId !== sectionId || previous.status !== 'loading') return previous;
          return Object.assign({}, previous, { loaded: Math.min(previous.total || chunks.length, (previous.loaded || 0) + 1) });
        });
        return data;
      }));
    Promise.allSettled(requests).then((results) => {
      const ok = results.filter((item) => item.status === 'fulfilled').map((item) => item.value);
      if (!ok.length) {
        const reason = results[0] ? results[0].reason : null;
        setRealAi({ sectionId, status: 'error', error: describeError(reason) });
        return;
      }
      const data = ReadingRealAiMerge(ok);
      const at = Date.now();
      ReadingRealAiWrite(sectionId, { data, at, model: String((props.ai && props.ai.model) || '') });
      setRealAi({ sectionId, status: 'done', data, at, model: String((props.ai && props.ai.model) || ''), partial: ok.length < chunks.length });
    });
  }

  function renderRealAiCard(aiState) {
    const aiInfo = props.ai || null;
    const available = !aiInfo || aiInfo.available !== false;
    const status = aiState ? aiState.status : 'idle';
    const loading = status === 'loading';
    const elapsed = loading && aiState.startedAt
      ? Math.max(0, Math.round(((realAiNow && typeof realAiNow.getTime === 'function' ? realAiNow.getTime() : Date.now()) - aiState.startedAt) / 1000))
      : 0;
    const data = status === 'done' ? aiState.data : null;
    let body = null;
    if (!aiState || status === 'idle') {
      body = h('div', null,
        h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap', alignItems: 'center' } },
          h(Btn, { variant: 'primary', size: 'sm', icon: 'sparkles', disabled: !available, onClick: realAiAsk }, L('召唤 AI 讲解', 'Ask AI')),
          h('span', { className: 'ec-tiny ec-muted' }, available
            ? L('AI 会给出整体翻译、逐句结构/语法解析与关键词，通常需要 10–40 秒。', 'AI returns a translation, sentence analysis and key words; takes about 10-40s.')
            : L('当前 AI 不可用，请先在 DSH 设置里配置默认模型。', 'AI is unavailable; configure a model in DSH first.')),
        ),
        h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 8 } },
          L('结果缓存在本机，可随时重新生成；不会上传文章。', 'Cached locally; nothing is uploaded.')),
      );
    } else if (loading) {
      body = h('div', null,
        h('div', { className: 'ec-reading-ai-loading' },
          h('span', { className: 'ec-spinner' }),
          ` ${L('AI 正在阅读文章…', 'AI is reading…')} ${elapsed}s`),
        h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 6 } },
          `${L('已解析', 'Parsed')} ${aiState.loaded || 0}/${aiState.total || 1} ${L('部分', 'part(s)')}`),
      );
    } else if (status === 'error') {
      body = h('div', null,
        h('div', { className: 'ec-small', style: { color: 'var(--ec-bad)' } }, aiState.error || L('AI 暂时不可用', 'AI is unavailable')),
        h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 4 } }, L('若文字较长且持续失败，请重启一次 dsh web 让 AI 输出预算修复生效后重试。', 'If it keeps failing on long text, restart dsh web once to apply the AI budget fix, then retry.')),
        h('div', { className: 'ec-row', style: { gap: 8, marginTop: 8 } },
          h(Btn, { variant: 'outline', size: 'sm', icon: 'rotate', onClick: realAiAsk }, L('重试', 'Retry'))),
      );
    } else if (data) {
      const points = Array.isArray(data.points) ? data.points : [];
      const words = Array.isArray(data.keyWords) ? data.keyWords : [];
      body = h('div', null,
        aiState.partial
          ? h('div', { className: 'ec-tiny', style: { color: 'var(--ec-warn, #b7791f)', marginBottom: 6 } },
            L('部分段落解析失败，已展示成功部分，可重新生成。', 'Some parts failed; showing available results.'))
          : null,
        h('div', { className: 'ec-reading-ai-section' },
          h('div', { className: 'ec-reading-ai-heading' }, L('文章大意', 'Summary')),
          h('div', { className: 'ec-reading-ai-translation' }, data.translation && data.translation.length ? data.translation.join('\n\n') : '—'),
        ),
        points.length
          ? h('div', { className: 'ec-reading-ai-section' },
            h('div', { className: 'ec-reading-ai-heading' }, `${L('逐句解析', 'Sentence analysis')} · ${points.length}`),
            h('div', { className: 'ec-reading-ai-points' },
              points.map((point, index) => h('div', { key: index, className: 'ec-reading-ai-point' },
                h('div', { className: 'ec-reading-ai-sentence' }, point.sentence),
                point.analysis
                  ? h('div', { className: 'ec-small ec-muted', style: { marginTop: 4 } }, point.analysis)
                  : null,
                point.grammar && point.grammar.length
                  ? h('div', { className: 'ec-row', style: { gap: 6, flexWrap: 'wrap', marginTop: 6 } },
                    point.grammar.map((item, grammarIndex) => h(Pill, { key: grammarIndex, tone: 'brand' }, item)))
                  : null,
              ))),
          )
          : null,
        words.length
          ? h('div', { className: 'ec-reading-ai-section' },
            h('div', { className: 'ec-reading-ai-heading' }, `${L('关键词', 'Key words')} · ${words.length}`),
            h('div', null, words.map((item, index) => h('div', { key: index, className: 'ec-reading-ai-word' },
              h('span', { className: 'ec-mono', style: { fontWeight: 620 } }, item.word),
              item.note ? h('span', { className: 'ec-small ec-muted', style: { marginLeft: 8 } }, item.note) : null,
            ))),
          )
          : null,
        h('div', { className: 'ec-row-between', style: { gap: 8, marginTop: 10 } },
          h('span', { className: 'ec-tiny ec-faint' },
            `${aiState.model || 'AI'} · ${fmtDateTime(aiState.at || Date.now())}`),
          h('div', { className: 'ec-row', style: { gap: 8 } },
            h(Btn, { variant: 'ghost', size: 'sm', icon: 'rotate', disabled: !available, onClick: realAiAsk }, L('重新生成', 'Regenerate')),
            h(Btn, { variant: 'ghost', size: 'sm', icon: 'x', onClick: () => setRealAi({ sectionId: real.sectionId, status: 'idle' }) }, L('收起', 'Hide')),
          ),
        ),
      );
    }
    return h(Card, {
      title: L('AI 辅助理解', 'AI reading assistant'),
      subtitle: L('让 AI 梳理文章大意、逐句结构与关键词；结果缓存在本机。', 'AI explains the passage; results cached locally.'),
      className: 'ec-reading-ai-card',
    }, body);
  }

  function renderRealEntry() {
    const total = ReadingRealSections.length;
    if (!total) return null;
    const done = ReadingRealSections.filter((entry) => realHistory[entry.section.id]).length;
    const plan = ReadingRealPlan(realHistory);
    const dailyTask = plan.careful.due && plan.careful.item
      ? plan.careful.item
      : (plan.matching.due && plan.matching.item ? plan.matching.item : null);
    const dailyLabel = dailyTask
      ? (plan.careful.due && plan.careful.item && dailyTask.section.id === plan.careful.item.section.id
        ? L('开始今日仔细阅读', 'Start today\'s careful reading')
        : L('开始今日长篇匹配', 'Start matching task'))
      : L('今日任务已完成', 'Today\'s plan is done');
    return h(Card, {
      className: 'ec-reading-real-entry',
      title: L('真题阅读', 'Real exam reading'),
      subtitle: L('2018–2025 年六级阅读真题，内置题库、离线可用、逐篇判分。', 'CET-6 reading papers 2018–2025, bundled offline with instant scoring.'),
      right: h('div', { className: 'ec-row', style: { gap: 6, flexWrap: 'wrap' } },
        dailyTask
          ? h(Btn, { variant: 'primary', size: 'sm', icon: 'play', onClick: () => realStart(dailyTask.section.id) }, dailyLabel)
          : h(Pill, { tone: 'ok' }, L('今日已完成 ✓', 'Done today ✓')),
        h(Btn, { variant: 'outline', size: 'sm', icon: 'reading', onClick: openRealList }, L('进入真题', 'Open')),
      ),
    },
      h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
        h(Pill, { tone: 'brand' }, `${total} ${L('篇', 'sections')}`),
        h(Pill, { tone: 'ok' }, `${L('已练', 'Done')} ${done}`),
        dailyTask
          ? h(Pill, null, `${L('今日任务', 'Today')}：${ReadingRealSectionLabel(dailyTask)} · ${dailyTask.paper.title}`)
          : h(Pill, null, L('今日任务已完成，可以自由加练', 'Today\'s plan is done — feel free to practice more')),
        h('span', { className: 'ec-small ec-muted' },
          L('做完先核对，再精读全文查词；生词会带着原句进入生词本。', 'Check answers, then do intensive reading; words are saved with their sentences.')),
      ),
    );
  }

  function renderRealDailyPlan() {
    const plan = ReadingRealPlan(realHistory);
    const readMap = ReadingRealReadMap();
    const weekStart = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const weekCount = Object.keys(readMap).filter((id) => Number(readMap[id]) >= weekStart).length;
    const rows = [];
    const pushRow = (kind, title, cadence, state, item) => {
      const doneToday = Boolean(state.doneToday);
      const due = Boolean(state.due);
      rows.push(h('div', {
        key: kind,
        className: 'ec-reading-plan-row',
        'data-done': doneToday ? 'true' : 'false',
      },
        h(Icon, { name: kind === 'matching' ? 'list' : 'reading', size: 18 }),
        h('div', { className: 'ec-reading-plan-main' },
          h('div', { className: 'ec-row', style: { gap: 6, flexWrap: 'wrap' } },
            h('span', { className: 'ec-reading-plan-title' }, title),
            doneToday ? h(Pill, { tone: 'ok' }, L('今日已完成', 'Done today')) : null,
            !doneToday && !due ? h(Pill, {}, L('明日再练', 'Tomorrow')) : null,
          ),
          h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 2 } },
            item ? `${cadence} · ${L('下一篇', 'Next')}：${ReadingRealSectionLabel(item)}` : cadence),
        ),
        item
          ? h(Btn, {
            variant: doneToday ? 'outline' : 'primary',
            size: 'sm',
            icon: 'play',
            onClick: () => realStart(item.section.id),
          }, doneToday ? L('再练一篇', 'Practice one more') : L('开始', 'Start'))
          : null,
      ));
    };
    pushRow('careful', L('仔细阅读', 'Careful reading'), L('每天 1 篇', '1 per day'), plan.careful, plan.careful.item);
    pushRow('matching', L('长篇匹配', 'Matching'), L('每 2 天 1 篇', '1 every 2 days'), plan.matching, plan.matching.due ? plan.matching.item : null);
    return h(Card, {
      title: L('今日阅读计划', 'Today\'s reading plan'),
      subtitle: L('做完先核对对错，再进入精读查词；生词会连同原句一起进入生词本。', 'Finish → check answers → intensive reading; new words are saved together with their sentences.'),
      right: h(Pill, { tone: 'ok' }, `${L('本周精读', 'Intensive this week')} ${weekCount} ${L('篇', 'sections')}`),
    }, h('div', { className: 'ec-reading-plan' }, rows));
  }

  function renderRealList() {
    const readMap = ReadingRealReadMap();
    const filter = (real && real.filter) || 'all';
    const shown = filter === 'all'
      ? ReadingRealSections
      : ReadingRealSections.filter((entry) => entry.section.kind === filter);
    const groups = [];
    shown.forEach((entry) => {
      const last = groups[groups.length - 1];
      if (!last || last.paper.id !== entry.paper.id) groups.push({ paper: entry.paper, items: [entry] });
      else last.items.push(entry);
    });
    const done = ReadingRealSections.filter((entry) => realHistory[entry.section.id]).length;
    return h('div', null,
      h(SectionHead, {
        first: true,
        title: L('真题阅读', 'Real exam reading'),
        desc: L('题库内置在插件中，点任意一篇开始；判分与最佳成绩保存在本机。', 'The bank is bundled with the plugin; scores are kept on this device.'),
        right: h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-left', onClick: exitReal }, L('返回阅读训练', 'Back')),
      }),
      renderRealDailyPlan(),
      h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap', margin: '12px 0' } },
        h(Pill, { tone: 'brand' }, `${ReadingRealSections.length} ${L('篇', 'sections')}`),
        h(Pill, { tone: 'ok' }, `${L('已练', 'Done')} ${done}`),
        h(Pill, null, L('数据来源：astrbot_plugin_cet6（AGPL-3.0）', 'Source: astrbot_plugin_cet6 (AGPL-3.0)')),
      ),
      h('div', { style: { marginBottom: 12 } },
        h(Segmented, {
          options: [{ value: 'all', label: L('全部', 'All') }].concat(
            ReadingRealKindOrder.map((value) => ({ value, label: ReadingRealKindLabel(value) })),
          ),
          value: filter,
          onChange: realSetFilter,
        }),
      ),
      groups.length === 0
        ? h(Empty, { icon: 'reading', title: L('没有可用的真题篇目', 'No sections available') })
        : h('div', { className: 'ec-list', style: { gap: 10 } },
          groups.map((group) => h(Card, {
            key: group.paper.id,
            title: group.paper.title,
            subtitle: `${group.paper.year} · ${L('第', 'Set ')}${group.paper.setIndex}${L('套', '')}`,
          },
            h('div', { className: 'ec-list', style: { gap: 8 } },
              group.items.map((entry) => {
                const record = realHistory[entry.section.id];
                const maxScore = ReadingRealMaxScore(entry.section);
                return h('div', {
                  key: entry.section.id,
                  className: 'ec-row-between',
                  style: { gap: 10, flexWrap: 'wrap', padding: '8px 0', borderTop: '1px dashed var(--dsw-alias-border-l1, #e5e8ec)' },
                },
                  h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
                    h(Pill, { tone: 'brand' }, ReadingRealKindLabel(entry.section.kind)),
                    h('span', { className: 'ec-small', style: { fontWeight: 560 } }, ReadingRealSectionLabel(entry)),
                    h('span', { className: 'ec-tiny ec-muted' },
                      `${ReadingRealQuestionCount(entry.section)} ${L('题', 'Q')} · ${L('满分', 'max')} ${ReadingRealScoreText(maxScore)}`
                      + ` · ${L('建议', 'target')} ${fmtDuration(ReadingRealTargetSeconds(entry.section.kind))}`
                      + (record && record.bestSeconds ? ` · ${L('最快', 'best')} ${fmtDuration(record.bestSeconds)}` : '')),
                  ),
                  h('div', { className: 'ec-row', style: { gap: 8 } },
                    record
                      ? h(Pill, { tone: 'ok' }, `${L('最佳', 'Best')} ${ReadingRealScoreText(record.best)}/${ReadingRealScoreText(maxScore)}`)
                      : null,
                    readMap[entry.section.id]
                      ? h(Pill, null, L('已精读', 'Read'))
                      : null,
                    record
                      ? h(Btn, { variant: 'ghost', size: 'sm', icon: 'search', onClick: () => realStudy(entry.section.id) }, L('精读', 'Read'))
                      : null,
                    h(Btn, { variant: 'outline', size: 'sm', onClick: () => realStart(entry.section.id) }, L('开始', 'Start')),
                  ),
                );
              }),
            ),
          )),
        ),
    );
  }

  function renderRealCloze(section) {
    const parts = Array.isArray(section.parts) ? section.parts : [];
    const focus = real ? real.focusBlank : null;
    return h('div', null,
      h(Card, {
        title: L('选词填空', 'Word bank'),
        subtitle: L('先点原文空格，再点词库中的单词；10 题，每题 3.55 分，满分 35.5。', 'Tap a blank, then a word. 10 items, 3.55 points each.'),
        right: focus != null ? h(Pill, { tone: 'brand' }, `${L('正在填', 'Filling')} ${focus}`) : null,
      },
        h('div', { className: 'ec-reading-real-passage' },
          parts.map((part, index) => (part.t !== undefined
            ? h('span', { key: `t-${index}` }, String(part.t))
            : h(React.Fragment, { key: `n-${part.n}` }, renderRealBlank(part.n)))),
        ),
        h('div', { className: 'ec-grid ec-grid-3', style: { marginTop: 14, gap: 8 } },
          (section.wordBank || []).map((entry) => {
            const used = Object.keys(real ? real.answers : {}).some((key) => String((real ? real.answers : {})[key]) === entry.key);
            return h('button', {
              key: entry.key,
              type: 'button',
              className: 'ec-reading-word',
              'data-used': used ? 'true' : 'false',
              onClick: () => realPickWord(entry.key),
            },
              h('span', { className: 'ec-reading-word-key' }, entry.key),
              h('span', { style: { flex: '1 1 auto', minWidth: 0 } }, String(entry.word || '')),
              used ? h(Icon, { name: 'check', size: 12, style: { color: 'var(--ec-ok)' } }) : null,
            );
          }),
        ),
      ),
    );
  }

  function renderRealBlank(n) {
    const answers = (real && real.answers) || {};
    const value = answers[String(n)];
    return h('button', {
      type: 'button',
      className: 'ec-reading-real-blank',
      'data-filled': value ? 'true' : 'false',
      onClick: () => realSetFocus(n),
    }, value ? String(value) : `(${n})`);
  }

  function renderRealMatching(section) {
    const paragraphs = section.paragraphs || [];
    const statements = section.statements || [];
    const answers = (real && real.answers) || {};
    return h('div', null,
      h(Card, {
        title: L('长篇匹配', 'Matching'),
        subtitle: L('把 10 条陈述与段落 A–J 匹配；每题 7.1 分，满分 71。', 'Match 10 statements to paragraphs A–J. 7.1 points each.'),
      },
        h('div', { className: 'ec-list', style: { gap: 8 } },
          paragraphs.map((paragraph) => h('div', { key: paragraph.key, className: 'ec-reading-para' },
            h('div', { style: { flex: '0 0 auto', marginTop: 1 } }, h(Pill, { tone: 'brand' }, String(paragraph.key))),
            h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
              h(RichText, { text: String(paragraph.text || ''), className: 'ec-small', style: { lineHeight: 1.8 } })),
          )),
        ),
      ),
      h('div', { style: { marginTop: 12 } },
        statements.map((statement) => h('div', { key: statement.n, className: 'ec-reading-real-statement' },
          h('div', { style: { marginBottom: 6, lineHeight: 1.7 } }, `${statement.n}. ${statement.text}`),
          h('div', { className: 'ec-row', style: { gap: 6, flexWrap: 'wrap' } },
            paragraphs.map((paragraph) => h('button', {
              key: paragraph.key,
              type: 'button',
              className: 'ec-reading-real-letter',
              'data-active': String(answers[String(statement.n)] || '') === paragraph.key ? 'true' : 'false',
              onClick: () => realSetAnswer(String(statement.n), paragraph.key),
            }, paragraph.key)),
          ),
        )),
        h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 8 } },
          L('点段落字母作答；再次点击同一字母可清除。', 'Tap a paragraph letter; tap again to clear.')),
      ),
    );
  }

  function renderRealCareful(section) {
    const questions = section.questions || [];
    const answers = (real && real.answers) || {};
    return h('div', null,
      h(Card, {
        title: ReadingRealSectionLabel({ section }),
        subtitle: L('5 题，每题 14.2 分，满分 71。', '5 questions, 14.2 points each.'),
      },
        h('div', { className: 'ec-reading-real-passage' }, String(section.passage || '')),
      ),
      h('div', { className: 'ec-list', style: { gap: 10, marginTop: 12 } },
        questions.map((question, index) => h('div', { key: question.n, className: 'ec-card' },
          h('div', { className: 'ec-row', style: { gap: 6, marginBottom: 8 } },
            h(Pill, { tone: 'brand' }, `Q${index + 1}`),
            h('span', { className: 'ec-tiny ec-muted' }, `#${question.n}`),
          ),
          h('div', { style: { fontWeight: 560, lineHeight: 1.7, marginBottom: 8 } }, String(question.stem || '')),
          h(QuestionOptions, {
            options: (question.options || []).map((option) => ({ key: option.key, text: option.text })),
            value: answers[String(question.n)] || '',
            onChange: (value) => realSetAnswer(String(question.n), value),
          }),
        )),
      ),
    );
  }

  function renderRealRunning() {
    if (!real || !real.sectionId) return null;
    const found = ReadingRealSections.find((entry) => entry.section.id === real.sectionId);
    if (!found) return null;
    const section = found.section;
    const total = ReadingRealQuestionCount(section);
    const answered = Object.keys(real.answers || {}).filter((key) => real.answers[key]).length;
    const body = section.kind === 'cloze'
      ? renderRealCloze(section)
      : section.kind === 'matching'
        ? renderRealMatching(section)
        : renderRealCareful(section);
    return h('div', null,
      h(SectionHead, {
        first: true,
        title: found.paper.title,
        desc: ReadingRealSectionLabel(found),
        right: h('div', { className: 'ec-row', style: { gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
          h('span', {
            className: 'ec-timer',
            'data-urgent': realElapsedSeconds > realTargetSeconds ? 'true' : 'false',
            title: L('自动计时：从开始本篇起算', 'Auto timer: counted from when you started this section'),
          }, fmtClock(realElapsedSeconds)),
          h('span', { className: 'ec-tiny ec-muted' }, `${L('建议', 'Target')} ${fmtClock(realTargetSeconds)}`),
          h(Btn, {
            variant: 'ghost',
            size: 'sm',
            icon: 'arrow-left',
            onClick: requestRealBack,
          }, L('返回真题列表', 'Back')),
        ),
      }),
      body,
      h('div', { className: 'ec-reading-real-submit' },
        h(Btn, { variant: 'primary', icon: 'check', disabled: answered === 0, onClick: requestRealSubmit },
          `${L('交卷判分', 'Submit')} (${answered}/${total})`),
        h('span', { className: 'ec-tiny ec-muted' }, L('判分在本地完成，不上传数据。', 'Scoring is local; nothing is uploaded.')),
      ),
      realConfirm
        ? h(Modal, {
          title: L('还有未作答的题目', 'Some questions are unanswered'),
          subtitle: `${L('已作答', 'Answered')} ${answered}/${total}`,
          onClose: () => setRealConfirm(false),
          footer: h('div', { className: 'ec-row', style: { justifyContent: 'flex-end', gap: 8 } },
            h(Btn, { variant: 'outline', size: 'sm', onClick: () => setRealConfirm(false) }, L('继续作答', 'Keep going')),
            h(Btn, { variant: 'primary', size: 'sm', onClick: () => { setRealConfirm(false); realSubmit(); } }, L('仍然交卷', 'Submit anyway')),
          ),
        }, L('未作答的题目按错处理，确定现在交卷吗？', 'Unanswered items will be marked wrong. Submit now?'))
        : null,
    );
  }

  function requestRealSubmit() {
    if (!real || !real.sectionId) return;
    const found = ReadingRealSections.find((entry) => entry.section.id === real.sectionId);
    if (!found) return;
    const total = ReadingRealQuestionCount(found.section);
    const answered = Object.keys(real.answers || {}).filter((key) => real.answers[key]).length;
    if (answered < total) { setRealConfirm(true); return; }
    realSubmit();
  }

  function renderRealStudy() {
    if (!real || !real.sectionId) return null;
    const found = ReadingRealSections.find((entry) => entry.section.id === real.sectionId);
    if (!found) return null;
    const section = found.section;
    const words = realStudyWords || {};
    const wordList = Object.keys(words).map((key) => words[key]).sort((a, b) => a.word.localeCompare(b.word));
    const articleText = ReadingRealArticleText(section).trim();
    const plan = ReadingRealPlan(realHistory);
    const aiState = realAi && realAi.sectionId === section.id ? realAi : null;
    const nextTask = plan.careful && plan.careful.due
      ? plan.careful.item
      : (plan.matching && plan.matching.due ? plan.matching.item : null);
    return h('div', null,
      h(SectionHead, {
        first: true,
        title: L('精读全文', 'Intensive reading'),
        desc: `${found.paper.title} · ${ReadingRealSectionLabel(found)}`,
        right: h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-left', onClick: realStudyBack }, L('返回结果', 'Back')),
      }),
      h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap', marginBottom: 12 } },
        h(Pill, { tone: 'ok' }, L('① 做题', 'Step 1')),
        h(Pill, { tone: 'ok' }, L('② 核对', 'Step 2')),
        h(Pill, { tone: 'brand' }, L('③ 精读查词', 'Step 3')),
        h(Pill, null, L('④ 完成', 'Step 4')),
      ),
      h('div', { className: 'ec-split ec-split-2', style: { alignItems: 'start' } },
        h('div', { style: { minWidth: 0 } },
          h(Card, {
            title: L('文章原文', 'Passage'),
            subtitle: L('选中或双击单词 → 查词 → 加入生词本；系统会自动记录它所在的原句。', 'Select or double-click a word; its sentence is captured automatically.'),
          },
            articleText
              ? h(RichText, {
                text: articleText,
                lookupContext: articleText,
                onWordAdded: realStudyWordAdded,
                className: 'ec-reading-real-passage',
              })
              : h(Empty, { icon: 'reading', title: L('没有可精读的正文', 'No passage text') }),
          ),
          section.kind === 'cloze' && Array.isArray(section.wordBank)
            ? h(Card, { title: L('候选词库', 'Word bank'), subtitle: L('点击选中再查词，或直接划词。', 'Select a word to look it up.') },
              h('div', { className: 'ec-reading-cloze-bank' },
                section.wordBank.map((item) => h(Pill, { key: item.key }, `${item.key}. ${item.word}`))))
            : null,
        ),
        h('div', { style: { minWidth: 0 } },
          renderRealAiCard(aiState),
          h(Card, {
            title: L('本文生词', 'Words from this passage'),
            subtitle: `${wordList.length} ${L('个', 'words')} · ${L('已保存原句', 'sentences saved')}`,
            right: h(Btn, { variant: 'outline', size: 'sm', icon: 'book', onClick: () => props.go('vocabulary') }, L('去复习', 'Review')),
          },
            wordList.length
              ? h('div', null, wordList.map((item) => h('div', { key: item.word, className: 'ec-reading-word-item' },
                h('div', { className: 'ec-row-between', style: { gap: 8 } },
                  h('span', { className: 'ec-mono', style: { fontWeight: 640 } }, item.word),
                  h('span', { className: 'ec-tiny ec-faint' }, fmtDate(item.at, false)),
                ),
                item.context
                  ? h('div', { className: 'ec-small ec-muted', style: { marginTop: 4 } }, `“${item.context}”`)
                  : null,
              )))
              : h(Empty, {
                icon: 'search',
                title: L('还没有生词', 'No words yet'),
                desc: L('在左侧文章里划词/双击单词，加入生词本后会自动记录原句。', 'Select a word in the passage; the sentence is saved automatically.'),
              }),
          ),
          h('div', { className: 'ec-row', style: { gap: 8, marginTop: 12, flexWrap: 'wrap' } },
            h(Btn, { variant: 'primary', icon: 'check', onClick: realStudyFinish }, L('完成精读', 'Finish')),
            nextTask
              ? h(Btn, { variant: 'outline', icon: 'arrow-right', onClick: () => realStart(nextTask.section.id) },
                `${L('下一任务', 'Next')} · ${ReadingRealSectionLabel(nextTask)}`)
              : null,
          ),
          h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 8 } },
            L('完成精读后会记入「本周精读」，并回到结果页。', 'Finishing records it in this week\'s intensive reading and returns to the result.')),
        ),
      ),
    );
  }

  function renderRealResult() {
    const store = real || {};
    const result = store.result;
    const found = result ? ReadingRealSections.find((entry) => entry.section.id === result.sectionId) : null;
    if (!result || !found) {
      return h('div', null,
        h(SectionHead, { first: true, title: L('真题阅读结果', 'Real reading result'), desc: L('这次没有可显示的成绩。', 'No result to show for this attempt.') }),
        h(Btn, { variant: 'outline', icon: 'arrow-left', onClick: () => setReal(Object.assign({}, real || {}, { status: 'list', sectionId: null, answers: {}, startedAt: null, result: null, focusBlank: null })) }, L('返回真题列表', 'Back to list')),
      );
    }
    const section = found.section;
    const percent = Math.round(percentOf(result.correct, result.total || 1));
    const record = realHistory[section.id];
    const wordOf = (letter) => {
      const entry = (section.wordBank || []).find((item) => item.key === letter);
      return entry ? String(entry.word || letter) : letter;
    };
    const optionOf = (options, letter) => {
      const entry = (options || []).find((item) => item.key === letter);
      return entry ? `${letter}. ${entry.text}` : letter;
    };
    return h('div', null,
      h(SectionHead, {
        first: true,
        title: L('真题阅读结果', 'Real reading result'),
        desc: ReadingRealSectionLabel(found),
        right: h(Btn, {
          variant: 'ghost',
          size: 'sm',
          icon: 'arrow-left',
          onClick: () => setReal(Object.assign({}, store, { status: 'list', sectionId: null, answers: {}, result: null })),
        }, L('返回真题列表', 'Back')),
      }),
      h(Card, null,
        h('div', { className: 'ec-row-between', style: { gap: 12, flexWrap: 'wrap' } },
          h('div', null,
            h('div', { className: 'ec-small ec-muted' }, L('得分', 'Score')),
            h('div', { className: 'ec-row', style: { alignItems: 'baseline', gap: 6 } },
              h('span', { className: 'ec-mono', style: { fontSize: 28, fontWeight: 760 } }, ReadingRealScoreText(result.score)),
              h('span', { className: 'ec-small ec-muted' }, `/ ${ReadingRealScoreText(result.maxScore)}`),
            ),
          ),
          h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
            h(Pill, { tone: percent >= 60 ? 'ok' : 'warn' }, `${L('正确率', 'Accuracy')} ${percent}%`),
            h(Pill, null, `${result.correct}/${result.total}`),
            record ? h(Pill, { tone: 'ok' }, `${L('最佳', 'Best')} ${ReadingRealScoreText(record.best)}`) : null,
            result.seconds
              ? h(Pill, { tone: result.seconds <= ReadingRealTargetSeconds(section.kind) ? 'ok' : 'warn' },
                `${L('用时', 'Time')} ${fmtDuration(result.seconds)} · ${L('建议', 'target')} ${fmtDuration(ReadingRealTargetSeconds(section.kind))}`)
              : null,
            record && record.bestSeconds
              ? h(Pill, null, `${L('最快', 'Fastest')} ${fmtDuration(record.bestSeconds)}`)
              : null,
            ReadingRealReadMap()[section.id] ? h(Pill, null, L('已精读', 'Read')) : null,
          ),
        ),
        h(ProgressBar, { value: result.correct, total: result.total, tone: percent >= 60 ? 'ok' : 'warn' }),
      ),
      h('div', { className: 'ec-list', style: { gap: 8, marginTop: 12 } },
        result.details.map((detail) => h('div', {
          key: detail.key,
          className: 'ec-reading-detail',
          'data-correct': detail.correct ? 'true' : 'false',
        },
          h('div', { className: 'ec-row-between', style: { gap: 8 } },
            h('div', { className: 'ec-row', style: { gap: 6 } },
              h('span', { className: 'ec-small', style: { fontWeight: 620 } }, detail.label),
              h(Pill, { tone: detail.correct ? 'ok' : 'bad' }, detail.correct ? L('正确', 'Correct') : L('错误', 'Wrong')),
            ),
            h('div', { className: 'ec-tiny ec-muted' },
              `${L('你的答案', 'Your answer')} `,
              h('span', { className: 'ec-mono' }, detail.your || '—'),
              ' · ',
              `${L('正确答案', 'Answer')} `,
              h('span', { className: 'ec-mono' }, detail.answer || '—'),
            ),
          ),
          section.kind === 'cloze'
            ? h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 4 } },
              `${L('应填词', 'Word')}: ${wordOf(detail.answer)}`)
            : null,
          section.kind === 'matching'
            ? h('div', { className: 'ec-small ec-muted', style: { marginTop: 4 } }, String(detail.context || ''))
            : null,
          section.kind === 'careful'
            ? h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 4 } },
              `${L('正确答案', 'Answer')}: ${optionOf(detail.options, detail.answer)}`)
            : null,
        )),
      ),
      h('div', { className: 'ec-row', style: { gap: 8, marginTop: 12, flexWrap: 'wrap' } },
        h(Btn, { variant: 'primary', icon: 'search', onClick: () => realStudy(section.id) }, L('核对完成 · 精读全文', 'Check done · Intensive reading')),
        h(Btn, { variant: 'outline', icon: 'rotate', onClick: () => realStart(section.id) }, L('再做一次', 'Retry')),
        h(Btn, { variant: 'ghost', icon: 'reading', onClick: openRealList }, L('继续真题阅读', 'More')),
      ),
      h('div', { className: 'ec-small ec-muted', style: { marginTop: 8 } },
        L('精读时：划词/双击单词查词并加入生词本，原句会自动保存；复习卡里会带着这句语境出现。',
          'In intensive reading: select a word to look it up and add it; the sentence is saved and shown on review cards.')),
    );
  }

  // ---- detail view -------------------------------------------------------
  function renderDetail() {
    return h('div', null,
      renderDetailHeader(),
      detailRequest.error && !passage
        ? h(ErrorNotice, {
          error: detailRequest.error,
          title: L('文章加载失败', 'Failed to load passage'),
          onRetry: detailRequest.reload,
        })
        : !passage
          ? h(Loading, { label: L('加载文章…', 'Loading passage…'), rows: 6 })
          : h('div', null,
            result ? renderResult() : null,
            focusSet
              ? h('div', { className: 'ec-row', style: { gap: 8, marginBottom: 10 } },
                h(Pill, { tone: 'warn' }, L(`错题重练模式：只显示 ${visibleQids.length} 道错题`, `Wrong-only mode: ${visibleQids.length} question(s)`)),
                h(Btn, { variant: 'ghost', size: 'sm', icon: 'rotate', onClick: handleRetry }, L('退出错题模式', 'Exit wrong-only mode')),
              )
              : null,
            h('div', { className: 'ec-split ec-split-2', style: { alignItems: 'start' } },
              h('div', { style: { minWidth: 0 } }, renderArticle()),
              h('div', { style: { minWidth: 0 } }, renderQuestionsPanel()),
            ),
            renderConfirmSubmit(),
          ),
    );
  }

  if (real) {
    if (real.status === 'study') return renderRealStudy();
    if (real.status === 'result') return renderRealResult();
    if (real.status === 'running') return renderRealRunning();
    return renderRealList();
  }
  return selected ? renderDetail() : renderList();
}
