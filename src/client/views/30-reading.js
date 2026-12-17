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
  border-color: color-mix(in srgb, var(--ec-brand) 55%, var(--ec-border));
  box-shadow: 0 8px 22px color-mix(in srgb, var(--ec-brand) 10%, transparent);
  transform: translateY(-1px);
}
.ec-reading-card:focus-visible {
  outline: 2px solid var(--ec-brand);
  outline-offset: 2px;
}
.ec-reading-card:active { transform: none; }
.ec-reading-article-text {
  white-space: pre-wrap;
  font-size: 14px;
  line-height: 1.95;
  color: var(--ec-text);
}
.ec-reading-blank {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 74px;
  min-height: 24px;
  margin: 0 3px;
  padding: 0 7px;
  border: 1px dashed var(--ec-border-strong);
  border-radius: 6px;
  background: var(--ec-bg);
  color: var(--ec-brand);
  font: inherit;
  font-size: 12.5px;
  line-height: 1.4;
  cursor: pointer;
  vertical-align: baseline;
  transition: border-color .12s, background .12s, box-shadow .12s;
}
.ec-reading-blank:hover {
  border-color: var(--ec-brand);
  background: color-mix(in srgb, var(--ec-brand) 8%, transparent);
}
.ec-reading-blank[data-active="true"] {
  border-style: solid;
  border-color: var(--ec-brand);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ec-brand) 18%, transparent);
  background: color-mix(in srgb, var(--ec-brand) 10%, transparent);
}
.ec-reading-blank[data-filled="true"] {
  border-style: solid;
  border-color: var(--ec-border-strong);
  background: var(--ec-surface-2);
  color: var(--ec-text);
  font-weight: 560;
}
.ec-reading-blank[data-state="ok"] {
  border-color: var(--ec-ok);
  color: var(--ec-ok);
  background: color-mix(in srgb, var(--ec-ok) 9%, transparent);
}
.ec-reading-blank[data-state="bad"] {
  border-color: var(--ec-bad);
  color: var(--ec-bad);
  background: color-mix(in srgb, var(--ec-bad) 8%, transparent);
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
  border: 1px solid var(--ec-border);
  border-radius: 8px;
  background: var(--ec-surface-2);
  font: inherit;
  font-size: 13px;
  color: var(--ec-text);
  text-align: left;
  cursor: pointer;
  transition: border-color .12s, background .12s, opacity .12s;
}
.ec-reading-word:hover {
  border-color: var(--ec-brand);
  background: color-mix(in srgb, var(--ec-brand) 6%, transparent);
}
.ec-reading-word[data-used="true"] {
  opacity: .55;
  border-style: dashed;
  background: var(--ec-surface-2);
}
.ec-reading-word[data-correct="true"] {
  opacity: 1;
  border-color: var(--ec-ok);
  background: color-mix(in srgb, var(--ec-ok) 10%, transparent);
}
.ec-reading-word:disabled { cursor: default; }
.ec-reading-word-key {
  flex: 0 0 16px;
  font-size: 11px;
  font-weight: 700;
  color: var(--ec-text-3);
}
.ec-reading-nav { display: flex; flex-wrap: wrap; gap: 6px; }
.ec-reading-nav-btn {
  position: relative;
  width: 30px;
  height: 30px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--ec-border);
  border-radius: 8px;
  background: var(--ec-bg);
  color: var(--ec-text-2);
  font: inherit;
  font-size: 12.5px;
  cursor: pointer;
  transition: border-color .12s, background .12s, color .12s;
}
.ec-reading-nav-btn:hover {
  border-color: var(--ec-brand);
  color: var(--ec-brand);
}
.ec-reading-nav-btn[data-answered="true"] {
  border-color: color-mix(in srgb, var(--ec-brand) 45%, transparent);
  background: color-mix(in srgb, var(--ec-brand) 12%, transparent);
  color: var(--ec-brand);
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
  background: var(--ec-warn);
}
.ec-reading-nav-btn[data-result="ok"] {
  border-color: var(--ec-ok);
  background: color-mix(in srgb, var(--ec-ok) 12%, transparent);
  color: var(--ec-ok);
}
.ec-reading-nav-btn[data-result="bad"] {
  border-color: var(--ec-bad);
  background: color-mix(in srgb, var(--ec-bad) 10%, transparent);
  color: var(--ec-bad);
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
  color: var(--ec-text-3);
  cursor: pointer;
  transition: color .12s, background .12s, border-color .12s;
}
.ec-reading-flag:hover {
  color: var(--ec-warn);
  background: var(--ec-surface-2);
}
.ec-reading-flag[data-active="true"] {
  color: var(--ec-warn);
  border-color: color-mix(in srgb, var(--ec-warn) 40%, transparent);
  background: color-mix(in srgb, var(--ec-warn) 10%, transparent);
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
  border: 1px solid var(--ec-border);
  border-radius: 8px;
  padding: 3px 4px 3px 3px;
  background: var(--ec-bg);
  transition: border-color .12s, background .12s;
}
.ec-reading-slot-row[data-active="true"] {
  border-color: var(--ec-brand);
  background: color-mix(in srgb, var(--ec-brand) 6%, transparent);
}
.ec-reading-slot-row[data-filled="true"] .ec-reading-slot-no {
  background: color-mix(in srgb, var(--ec-brand) 14%, transparent);
  color: var(--ec-brand);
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
  color: var(--ec-text);
  text-align: left;
  cursor: pointer;
}
.ec-reading-slot:hover { background: var(--ec-surface-2); }
.ec-reading-slot-no {
  flex: 0 0 20px;
  height: 20px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  color: var(--ec-text-2);
  background: var(--ec-surface-2);
}
.ec-reading-detail {
  padding: 9px 0 9px 10px;
  border-top: 1px dashed var(--ec-border);
  border-left: 3px solid var(--ec-border-strong);
  margin-left: 2px;
}
.ec-reading-detail[data-correct="true"] { border-left-color: var(--ec-ok); }
.ec-reading-detail[data-correct="false"] { border-left-color: var(--ec-bad); }
.ec-reading-translation {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed var(--ec-border);
  color: var(--ec-text-2);
  line-height: 1.85;
}
.ec-reading-timerbox {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px;
  border: 1px solid var(--ec-border);
  border-radius: 999px;
  background: var(--ec-bg);
}
.ec-reading-timerbox[data-urgent="true"] {
  border-color: color-mix(in srgb, var(--ec-bad) 45%, transparent);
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
.ec-reading-para:hover { background: var(--ec-surface-2); }
@media (max-width: 700px) {
  .ec-reading-article-text { font-size: 13.5px; line-height: 1.9; }
}
`);

// 「左文右题」双栏骨架：真题做题页与精读页共用。≥980px 左栏 sticky 独立滚动，
// <980px 退回单栏并关闭 sticky（左文在上、题目在下）。
CSS_CHUNKS.push(`
.ec-reading-split {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: 12px;
}
.ec-reading-split-article,
.ec-reading-split-side { min-width: 0; }
.ec-reading-split-side {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 12px;
}
.ec-reading-wordbank {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(108px, 1fr));
  gap: 6px;
}
@media (min-width: 980px) {
  .ec-reading-split { grid-template-columns: 1.1fr .9fr; }
  .ec-reading-split-article {
    position: sticky;
    top: 12px;
    align-self: start;
    max-height: calc(100vh - 150px);
    overflow-y: auto;
    overscroll-behavior: contain;
    padding-right: 2px;
  }
}
@media (max-width: 979px) {
  .ec-reading-split { grid-template-columns: minmax(0, 1fr); }
  .ec-reading-split-article {
    position: static;
    max-height: none;
    overflow: visible;
    padding-right: 0;
  }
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

// ---------------------------------------------------------------------------
// Real exam reading (真题阅读) — Host-loaded data, graded on the client
// ---------------------------------------------------------------------------

const ReadingRealKindOrder = ['cloze', 'matching', 'careful'];
const ReadingRealKindMeta = {
  cloze: { zh: '选词填空', en: 'Word bank', weight: 3.55, targetSeconds: 480 },
  matching: { zh: '长篇匹配', en: 'Matching', weight: 7.1, targetSeconds: 600 },
  careful: { zh: '仔细阅读', en: 'Careful reading', weight: 14.2, targetSeconds: 540 },
};

/** Real reading sections from the on-demand Host payload (empty until loaded). */
function ReadingRealSections() {
  const out = [];
  const data = RealDataGet('reading');
  if (!data || !Array.isArray(data.papers)) return out;
  data.papers.forEach((paper) => {
    (paper.sections || []).forEach((section) => { out.push({ section, paper }); });
  });
  return out;
}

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

function ReadingRealEntry(sectionId) {
  return ReadingRealSections().find((entry) => entry.section.id === sectionId) || null;
}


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
  const phraseList = [];
  const pointKeys = {};
  const wordKeys = {};
  const phraseKeys = {};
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
    (Array.isArray(entry.paraphraseMap) ? entry.paraphraseMap : []).forEach((item) => {
      const phrase = String((item && item.phrase) || '').trim();
      if (!phrase) return;
      const key = phrase.toLowerCase();
      if (phraseKeys[key]) return;
      phraseKeys[key] = true;
      phraseList.push({
        phrase,
        meaning: String((item && item.meaning) || '').trim(),
        usage: String((item && item.usage) || '').trim(),
        tip: String((item && item.tip) || '').trim(),
      });
    });
  });
  return { translation, points, keyWords: wordList, paraphraseMap: phraseList };
}

CSS_CHUNKS.push(`
.ec-reading-ai-translation {
  white-space: pre-wrap; font-size: 13.5px; line-height: 1.9;
  color: var(--ec-text);
}
.ec-reading-ai-section { margin-top: 12px; }
.ec-reading-ai-heading {
  font-size: 12.5px; font-weight: 660; color: var(--ec-text-2);
  margin-bottom: 6px; letter-spacing: .01em;
}
.ec-reading-ai-points { display: grid; gap: 10px; max-height: 360px; overflow: auto; padding-right: 4px; }
.ec-reading-ai-point {
  padding: 8px 10px; border-radius: 10px;
  border: 1px solid var(--ec-border);
  background: color-mix(in srgb, var(--ec-surface-2) 55%, transparent);
}
.ec-reading-ai-sentence {
  font-size: 13px; line-height: 1.7; font-style: italic;
  color: var(--ec-text);
}
.ec-reading-ai-word { padding: 5px 0; border-top: 1px dashed var(--ec-border); }
.ec-reading-ai-word:first-child { border-top: 0; }
.ec-reading-ai-phrase-main { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ec-reading-ai-phrase-main .ec-btn { margin-left: auto; }
.ec-reading-ai-phrase { padding: 8px 0; }
.ec-reading-ai-loading { display: flex; align-items: center; gap: 8px; font-size: 13px; }
.ec-reading-ai-card .ec-card { border-color: color-mix(in srgb, var(--ec-brand) 22%, transparent); }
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
    const entry = ReadingRealEntry(id);
    if (!entry) return;
    const record = history[id] || {};
    const at = Number(record.lastAt) || 0;
    lastAt[entry.section.kind] = Math.max(lastAt[entry.section.kind] || 0, at);
    if (at && fmtDate(at, false) === today) doneToday[entry.section.kind] = true;
  });
  const pick = (kind) => {
    const all = ReadingRealSections().filter((entry) => entry.section.kind === kind);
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
  padding: 10px 12px; border: 1px solid var(--ec-border);
  border-radius: 12px; background: var(--ec-surface);
}
.ec-reading-plan-row[data-done="true"] {
  background: color-mix(in srgb, var(--ec-ok) 6%, transparent);
}
.ec-reading-plan-main { flex: 1 1 190px; min-width: 0; }
.ec-reading-plan-title { font-size: 14px; font-weight: 640; }
.ec-reading-word-item { padding: 8px 0; border-top: 1px dashed var(--ec-border); }
.ec-reading-word-item:first-child { border-top: 0; }
.ec-reading-cloze-bank { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
`);

CSS_CHUNKS.push(`
.ec-reading-real-entry {
  border: 1px solid color-mix(in srgb, var(--ec-brand) 20%, transparent);
  background: linear-gradient(135deg, color-mix(in srgb, var(--ec-brand) 6%, transparent), transparent 62%);
}
.ec-reading-real-passage { font-size: 14px; line-height: 1.95; white-space: pre-wrap; }
.ec-reading-real-blank {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 42px; height: 26px; margin: 0 3px; padding: 0 8px;
  border-radius: 8px; border: 1px dashed var(--ec-border-strong);
  background: var(--ec-surface-2); color: var(--ec-text-2);
  font-size: 12.5px; font-weight: 640; cursor: pointer; vertical-align: middle;
  transition: border-color .12s, background .12s, box-shadow .12s, color .12s;
}
.ec-reading-real-blank[data-filled="true"] {
  border-style: solid; border-color: color-mix(in srgb, var(--ec-brand) 45%, transparent);
  background: color-mix(in srgb, var(--ec-brand) 12%, transparent);
  color: var(--ec-brand);
}
.ec-reading-real-blank[data-focus="true"] {
  border-style: solid; border-color: var(--ec-brand);
  background: var(--ec-hl-bg); color: var(--ec-brand);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ec-brand) 16%, transparent);
}
.ec-reading-real-statement {
  padding: 10px 0; border-top: 1px dashed var(--ec-border);
}
.ec-reading-real-statement:first-child { border-top: 0; }
.ec-reading-real-letter {
  width: 30px; height: 28px; border-radius: 8px; cursor: pointer;
  border: 1px solid var(--ec-border);
  background: var(--ec-surface); color: var(--ec-text-2);
  font-size: 12.5px; font-weight: 640;
}
.ec-reading-real-letter:hover { border-color: var(--ec-text-3); color: var(--ec-text); }
.ec-reading-real-letter[data-active="true"] {
  border-color: color-mix(in srgb, var(--ec-brand) 55%, transparent);
  background: color-mix(in srgb, var(--ec-brand) 14%, transparent);
  color: var(--ec-brand);
}
.ec-reading-para[data-flash="true"] {
  background: var(--ec-hl-bg);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ec-brand) 32%, transparent);
}
.ec-reading-real-submit {
  display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
  margin-top: 14px; padding-top: 12px; border-top: 1px dashed var(--ec-border);
}
`);

function ReadingView(props) {
  const api = props.api;
  const toast = props.toast;
  const reload = props.reload;
  const realSummary = props.realSummary || {};

  const [real, setReal] = React.useState(null);
  const [realHistory, setRealHistory] = React.useState(ReadingRealHistoryRead);
  const [realStudyWords, setRealStudyWords] = React.useState({});
  const [realAi, setRealAi] = React.useState(null);
  const [realConfirm, setRealConfirm] = React.useState(false);
  const [realPhraseSaved, setRealPhraseSaved] = React.useState({});
  const realNow = useNow(1000, Boolean(real && real.status === 'running'));
  const realAiNow = useNow(1000, Boolean(realAi && realAi.status === 'loading'));

  // The reading payload is no longer bundled: fetch it when this tab opens.
  const [realDataRev, setRealDataRev] = React.useState(0);
  React.useEffect(function loadRealReadingData() {
    if (RealDataGet('reading')) return undefined;
    let alive = true;
    RealDataLoad('reading').then(function loaded() { if (alive) setRealDataRev((value) => value + 1); }).catch(function ignore() {});
    return function cleanup() { alive = false; };
  }, []);
  void realDataRev;

  const realRunningEntry = real && real.sectionId
    ? ReadingRealSections().find((entry) => entry.section.id === real.sectionId)
    : null;
  const realTargetSeconds = realRunningEntry ? ReadingRealTargetSeconds(realRunningEntry.section.kind) : 540;
  const realStartedAt = real && real.startedAt ? Number(real.startedAt) : 0;
  const realNowMs = realNow && typeof realNow.getTime === 'function' ? realNow.getTime() : Date.now();
  const realElapsedSeconds = real && real.status === 'running' && realStartedAt > 0
    ? Math.max(0, Math.round((realNowMs - realStartedAt) / 1000))
    : (real && real.result && Number(real.result.seconds) > 0 ? Math.round(Number(real.result.seconds)) : 0);

  async function openRealList() {
    try {
      await RealDataLoad('reading');
    } catch (error) {
      toast(describeError(error), 'error');
      return;
    }
    setReal({ status: 'list', filter: 'all', sectionId: null, answers: {}, result: null, focusBlank: null });
    setRealAi(null);
  }

  function exitReal() {
    setReal(null);
    setRealAi(null);
  }

  function realStart(sectionId) {
    const found = ReadingRealSections().find((entry) => entry.section.id === sectionId);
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
    const found = ReadingRealSections().find((entry) => entry.section.id === real.sectionId);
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
    const found = ReadingRealSections().find((entry) => entry.section.id === real.sectionId);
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
      paperTitle: found.paper ? String(found.paper.title || '') : '',
      sectionTitle: ReadingRealSectionLabel(found),
      wrong: details.filter((item) => !item.correct && item.your !== '' && item.answer !== '').map((item) => ({
        key: item.key,
        question: item.context || item.label,
        kind: section.kind,
        your: item.your,
        answer: item.answer,
      })),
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

  /** 把精读页提炼出的同义搭配一键收进生词本（多词搭配直接作为词条 key）。 */
  function realSavePhrase(item) {
    const phrase = String(item && item.phrase ? item.phrase : '').trim();
    if (phrase === '') return;
    const key = phrase.toLowerCase();
    if (realPhraseSaved[key]) return;
    const context = [item.meaning, item.usage].filter(Boolean).join(' · ').slice(0, 400);
    api.post('/words/add', { word: phrase, context })
      .then((result) => {
        setRealPhraseSaved((previous) => Object.assign({}, previous, { [key]: true }));
        toast(result && result.created === false
          ? L('该搭配已在生词本中', 'Already in your wordbook')
          : L('已收藏搭配到生词本', 'Phrase saved to wordbook'), 'success');
      })
      .catch((error) => toast(describeError(error), 'error'));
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
    const found = ReadingRealSections().find((entry) => entry.section.id === real.sectionId);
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
          ? h('div', { className: 'ec-tiny', style: { color: 'var(--ec-warn)', marginBottom: 6 } },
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
        Array.isArray(data.paraphraseMap) && data.paraphraseMap.length
          ? h('div', { className: 'ec-reading-ai-section' },
            h('div', { className: 'ec-reading-ai-heading' },
              `${L('同义替换 / 学术搭配', 'Paraphrase map')} · ${data.paraphraseMap.length}`),
            h('div', null, data.paraphraseMap.map((item, index) => {
              const key = String(item.phrase || '').toLowerCase();
              const saved = realPhraseSaved[key] === true;
              return h('div', { key: index, className: 'ec-reading-ai-word ec-reading-ai-phrase' },
                h('div', { className: 'ec-reading-ai-phrase-main' },
                  h('span', { className: 'ec-mono', style: { fontWeight: 640 } }, String(item.phrase || '')),
                  item.meaning
                    ? h('span', { className: 'ec-small ec-muted', style: { marginLeft: 8 } }, String(item.meaning))
                    : null,
                  h(Btn, {
                    size: 'sm',
                    variant: saved ? 'ghost' : 'outline',
                    icon: saved ? 'check' : 'star',
                    className: 'ec-reading-ai-save',
                    onClick: () => realSavePhrase(item),
                  }, saved ? L('已收藏', 'Saved') : L('收藏搭配', 'Save')),
                ),
                item.usage ? h('div', { className: 'ec-tiny ec-muted' }, String(item.usage)) : null,
                item.tip ? h('div', { className: 'ec-tiny ec-faint' }, String(item.tip)) : null,
              );
            })),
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
    const loaded = ReadingRealSections().length;
    const total = loaded || Number(props.realSummary && props.realSummary.readingSections) || 0;
    if (!total) return null;
    const done = loaded
      ? ReadingRealSections().filter((entry) => realHistory[entry.section.id]).length
      : Object.keys(realHistory).length;
    const plan = loaded ? ReadingRealPlan(realHistory) : null;
    const dailyTask = plan && plan.careful.due && plan.careful.item
      ? plan.careful.item
      : (plan && plan.matching.due && plan.matching.item ? plan.matching.item : null);
    const dailyLabel = dailyTask
      ? (plan && plan.careful.due && plan.careful.item && dailyTask.section.id === plan.careful.item.section.id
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
      : ReadingRealSections().filter((entry) => entry.section.kind === filter);
    const groups = [];
    shown.forEach((entry) => {
      const last = groups[groups.length - 1];
      if (!last || last.paper.id !== entry.paper.id) groups.push({ paper: entry.paper, items: [entry] });
      else last.items.push(entry);
    });
    const done = ReadingRealSections().filter((entry) => realHistory[entry.section.id]).length;
    return h('div', null,
      h(SectionHead, {
        first: true,
        title: L('真题阅读', 'Real exam reading'),
        desc: L('题库内置在插件中，点任意一篇开始；判分与最佳成绩保存在本机。', 'The bank is bundled with the plugin; scores are kept on this device.'),
        right: h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-left', onClick: exitReal }, L('返回阅读训练', 'Back')),
      }),
      renderRealDailyPlan(),
      h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap', margin: '12px 0' } },
        h(Pill, { tone: 'brand' }, `${ReadingRealSections().length} ${L('篇', 'sections')}`),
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
                  style: { gap: 10, flexWrap: 'wrap', padding: '8px 0', borderTop: '1px dashed var(--ec-border)' },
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

  /**
   * 平滑滚动左栏到某段（长篇匹配用）。宽屏时左栏是独立的滚动容器，
   * scrollIntoView 会连它一起滚；窄屏单栏时滚的是整页。
   * document 只在调用瞬间读取（typeof 守卫），不做任何渲染期访问。
   */
  function realScrollToParagraph(sectionId, key) {
    if (!sectionId || !key) return;
    if (typeof document === 'undefined') return;
    let node = null;
    try {
      node = document.getElementById(`ec-rp-${sectionId}-${key}`);
    } catch (error) {
      node = null;
    }
    if (!node) return;
    if (typeof node.scrollIntoView === 'function') {
      try {
        node.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } catch (error) {
        node.scrollIntoView();
      }
    }
    node.setAttribute('data-flash', 'true');
    if (typeof setTimeout === 'function') {
      setTimeout(function clearParagraphFlash() {
        if (node.getAttribute && node.getAttribute('data-flash') === 'true') node.setAttribute('data-flash', 'false');
      }, 1200);
    }
  }

  /** 点右侧「空格状态」时把原文里的那个空格滚进视野（宽屏左栏是独立滚动容器）。 */
  function realScrollToBlank(sectionId, n) {
    if (typeof document === 'undefined' || !sectionId || n == null) return;
    let node = null;
    try {
      node = document.querySelector(`.ec-reading-real-blank[data-blank="${sectionId}-${n}"]`);
    } catch (error) {
      node = null;
    }
    if (!node || typeof node.scrollIntoView !== 'function') return;
    try {
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (error) {
      node.scrollIntoView();
    }
  }

  /** 选词填空：左栏原文（含空格），右栏词库 + 空格状态。 */
  function renderRealCloze(section) {
    const parts = Array.isArray(section.parts) ? section.parts : [];
    const nums = Array.isArray(section.qnums) ? section.qnums : [];
    const bank = Array.isArray(section.wordBank) ? section.wordBank : [];
    const answers = (real && real.answers) || {};
    const focus = real ? real.focusBlank : null;
    const wordOf = (letter) => {
      const entry = bank.find((item) => item.key === letter);
      return entry ? String(entry.word || letter) : String(letter || '');
    };
    const usedCount = Object.keys(answers).filter((key) => answers[key]).length;
    const article = h(Card, {
      title: L('选词填空', 'Word bank'),
      subtitle: L('先点原文空格，再点右栏词库中的单词；10 题，每题 3.55 分，满分 35.5。', 'Tap a blank, then a word on the right. 10 items, 3.55 points each.'),
      right: focus != null ? h(Pill, { tone: 'brand' }, `${L('正在填', 'Filling')} ${focus}`) : null,
    },
      h('div', { className: 'ec-reading-real-passage' },
        parts.map((part, index) => (part.t !== undefined
          ? h('span', { key: `t-${index}` }, String(part.t))
          : h(React.Fragment, { key: `n-${part.n}` }, renderRealBlank(section.id, part.n)))),
      ),
    );
    const side = [
      h(Card, {
        key: 'bank',
        title: L('词库', 'Word bank'),
        subtitle: L('点词即填入当前空格，光标自动跳到下一空。', 'Tap a word to fill the active blank; the cursor jumps to the next one.'),
        right: h(Pill, null, `${usedCount}/${nums.length || bank.length}`),
      },
        h('div', { className: 'ec-reading-wordbank' },
          bank.map((entry) => {
            const used = Object.keys(answers).some((key) => String(answers[key]) === entry.key);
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
      h(Card, {
        key: 'slots',
        title: L('空格状态', 'Blank status'),
        subtitle: L('点任意一格可把光标移回该空。', 'Tap a blank to move the cursor back.'),
      },
        h('div', { className: 'ec-reading-slotgrid' },
          nums.map((n) => {
            const letter = String(answers[String(n)] || '');
            return h('div', {
              key: n,
              className: 'ec-reading-slot-row',
              'data-active': focus === n ? 'true' : 'false',
              'data-filled': letter ? 'true' : 'false',
            },
              h('button', {
                type: 'button',
                className: 'ec-reading-slot',
                onClick: () => {
                  realSetFocus(n);
                  realScrollToBlank(section.id, n);
                },
              },
                h('span', { className: 'ec-reading-slot-no' }, String(n)),
                h('span', {
                  className: 'ec-small',
                  style: {
                    flex: '1 1 auto', minWidth: 0, overflow: 'hidden',
                    textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    color: letter ? 'var(--ec-text)' : 'var(--ec-text-3)',
                  },
                }, letter ? `${letter}. ${wordOf(letter)}` : L('未作答', 'Empty')),
              ),
            );
          }),
        ),
      ),
    ];
    return { article, side };
  }

  function renderRealBlank(sectionId, n) {
    const answers = (real && real.answers) || {};
    const value = answers[String(n)];
    const focused = Boolean(real) && real.focusBlank === n;
    return h('button', {
      type: 'button',
      className: 'ec-reading-real-blank',
      'data-blank': `${sectionId}-${n}`,
      'data-filled': value ? 'true' : 'false',
      'data-focus': focused ? 'true' : 'false',
      onClick: () => realSetFocus(n),
    }, value ? String(value) : `(${n})`);
  }

  /** 长篇匹配：左栏段落（带滚动锚点），右栏 10 条陈述 + 字母按钮。 */
  function renderRealMatching(section) {
    const paragraphs = Array.isArray(section.paragraphs) ? section.paragraphs : [];
    const statements = Array.isArray(section.statements) ? section.statements : [];
    const answers = (real && real.answers) || {};
    const answered = Object.keys(answers).filter((key) => answers[key]).length;
    const article = h(Card, {
      title: L('长篇匹配', 'Matching'),
      subtitle: L('在右栏点字母作答；选完左栏会自动滚到对应段落。每题 7.1 分，满分 71。', 'Pick a letter on the right; the matching paragraph scrolls into view. 7.1 points each.'),
      right: h(Pill, null, `${answered}/${statements.length}`),
    },
      h('div', { className: 'ec-list', style: { gap: 8 } },
        paragraphs.map((paragraph) => h('div', {
          key: paragraph.key,
          id: `ec-rp-${section.id}-${paragraph.key}`,
          className: 'ec-reading-para',
        },
          h('div', { style: { flex: '0 0 auto', marginTop: 1 } }, h(Pill, { tone: 'brand' }, String(paragraph.key))),
          h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
            h(RichText, { text: String(paragraph.text || ''), className: 'ec-small', style: { lineHeight: 1.8 } })),
        )),
      ),
    );
    const side = h(Card, {
      title: L('10 条陈述', 'Statements'),
      subtitle: L('点段落字母作答；再次点击同一字母可清除。', 'Tap a paragraph letter; tap again to clear.'),
    },
      h('div', null,
        statements.map((statement) => h('div', { key: statement.n, className: 'ec-reading-real-statement' },
          h('div', { style: { marginBottom: 6, lineHeight: 1.7 } }, `${statement.n}. ${statement.text}`),
          h('div', { className: 'ec-row', style: { gap: 6, flexWrap: 'wrap' } },
            paragraphs.map((paragraph) => h('button', {
              key: paragraph.key,
              type: 'button',
              className: 'ec-reading-real-letter',
              'data-active': String(answers[String(statement.n)] || '') === paragraph.key ? 'true' : 'false',
              onClick: () => {
                realSetAnswer(String(statement.n), paragraph.key);
                realScrollToParagraph(section.id, paragraph.key);
              },
            }, paragraph.key)),
          ),
        )),
      ),
    );
    return { article, side };
  }

  /** 仔细阅读：左栏原文，右栏 5 道单选。 */
  function renderRealCareful(section) {
    const questions = Array.isArray(section.questions) ? section.questions : [];
    const answers = (real && real.answers) || {};
    const answered = Object.keys(answers).filter((key) => answers[key]).length;
    const article = h(Card, {
      title: ReadingRealSectionLabel({ section }),
      subtitle: L('先读左栏原文，再到右栏作答；5 题，每题 14.2 分，满分 71。', 'Read the passage, then answer on the right. 5 questions, 14.2 points each.'),
      right: h(Pill, null, `${answered}/${questions.length}`),
    },
      h('div', { className: 'ec-reading-real-passage' }, String(section.passage || '')),
    );
    const side = h('div', { className: 'ec-list', style: { gap: 10 } },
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
      );
    return { article, side };
  }

  function renderRealRunning() {
    if (!real || !real.sectionId) return null;
    const found = ReadingRealSections().find((entry) => entry.section.id === real.sectionId);
    if (!found) return null;
    const section = found.section;
    const total = ReadingRealQuestionCount(section);
    const answered = Object.keys(real.answers || {}).filter((key) => real.answers[key]).length;
    const parts = section.kind === 'cloze'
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
      h('div', { className: 'ec-reading-split' },
        h('div', { className: 'ec-reading-split-article' }, parts.article),
        h('div', { className: 'ec-reading-split-side' }, parts.side),
      ),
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
    const found = ReadingRealSections().find((entry) => entry.section.id === real.sectionId);
    if (!found) return;
    const total = ReadingRealQuestionCount(found.section);
    const answered = Object.keys(real.answers || {}).filter((key) => real.answers[key]).length;
    if (answered < total) { setRealConfirm(true); return; }
    realSubmit();
  }

  function renderRealStudy() {
    if (!real || !real.sectionId) return null;
    const found = ReadingRealSections().find((entry) => entry.section.id === real.sectionId);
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
      h('div', { className: 'ec-reading-split' },
        h('div', { className: 'ec-reading-split-article' },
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
        h('div', { className: 'ec-reading-split-side' },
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
    const found = result ? ReadingRealSections().find((entry) => entry.section.id === result.sectionId) : null;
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
  if (real) {
    if (real.status === 'study') return renderRealStudy();
    if (real.status === 'result') return renderRealResult();
    if (real.status === 'running') return renderRealRunning();
    return renderRealList();
  }
  return renderRealEntry();
}
