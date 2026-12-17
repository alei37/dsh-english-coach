// ===== VocabularyView — review / spell / lookup / wordbook =====
// Four modes share one view:
//   review   — flip card + four-grade SRS submission (keys: Space flip, 1-4 grade)
//   spell    — dictation: hear the word, type it, then accept the suggested grade
//   lookup   — 300ms debounced dictionary search (add / speak / AI word detail)
//   wordbook — server-paged own-words list with tag + state filters and actions
// Everything goes through props.api; speech only through Speech.*.

CSS_CHUNKS.push(`
.ec-vocab-flip { cursor: pointer; }
.ec-vocab-flip .ec-flip-inner { min-height: 250px; }
.ec-vocab-back {
  overflow-y: auto; align-items: flex-start; justify-content: flex-start;
  text-align: left; padding: 16px 18px;
}
.ec-vocab-word { font-size: 20px; font-weight: 700; letter-spacing: -.2px; }
.ec-vocab-word-row { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
.ec-vocab-back .ec-vocab-word-row { justify-content: flex-start; }
.ec-vocab-speak {
  display: inline-flex; align-items: center; justify-content: center;
  width: 28px; height: 28px; border-radius: 50%; border: 1px solid transparent;
  background: transparent; color: var(--ec-text-2); cursor: pointer;
  transition: background .12s ease, color .12s ease, transform .12s ease;
}
.ec-vocab-speak:hover { background: color-mix(in srgb, var(--ec-brand) 10%, transparent); color: var(--ec-brand); }
.ec-vocab-speak:active { transform: scale(.92); }
.ec-vocab-speak:focus-visible { outline: 2px solid var(--ec-brand); outline-offset: 1px; }
.ec-vocab-speak.is-speaking { color: var(--ec-brand); background: color-mix(in srgb, var(--ec-brand) 10%, transparent); }
.ec-vocab-speak.is-speaking svg { animation: ec-vocab-speak-spin .9s linear infinite; }
@keyframes ec-vocab-speak-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .ec-vocab-speak.is-speaking svg { animation: none; } }
.ec-vocab-phonetic {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12.5px; color: var(--ec-text-2);
}
.ec-vocab-trans { font-size: 13px; color: var(--ec-text-2); margin-top: 2px; }
.ec-vocab-front-hint { margin-top: 14px; font-size: 11.5px; color: var(--ec-text-3); }
.ec-vocab-trans-line { font-size: 14.5px; line-height: 1.6; }
.ec-vocab-grade-row {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px; margin-top: 12px;
}
.ec-vocab-grade-btn {
  width: 100%; padding: 10px 6px; border-radius: 10px;
  border: 1px solid var(--ec-border);
  background: var(--ec-surface);
  color: var(--ec-text);
  font: inherit; font-size: 13px; font-weight: 600; cursor: pointer;
  display: flex; flex-direction: column; align-items: center; gap: 2px;
  transition: border-color .12s ease, background .12s ease;
}
.ec-vocab-grade-btn:hover:not([disabled]) { background: var(--ec-surface-2); }
.ec-vocab-grade-btn[disabled] { opacity: .5; cursor: not-allowed; }
.ec-vocab-kbd { font-size: 10.5px; font-weight: 500; color: var(--ec-text-3); }
.ec-vocab-search-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.ec-vocab-search-row > .ec-input { flex: 1 1 220px; }
.ec-vocab-line-item, .ec-vocab-book-row {
  display: flex; align-items: center; gap: 10px; padding: 9px 12px;
  border: 1px solid var(--ec-border); border-radius: 8px;
  background: var(--ec-bg);
}
.ec-vocab-line-item + .ec-vocab-line-item,
.ec-vocab-book-row + .ec-vocab-book-row { margin-top: 8px; }
.ec-vocab-row-main { flex: 1 1 auto; min-width: 0; }
.ec-vocab-row-actions {
  display: flex; align-items: center; gap: 4px; flex: 0 0 auto;
  flex-wrap: wrap; justify-content: flex-end;
}
.ec-vocab-filters { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.ec-vocab-pager {
  display: flex; align-items: center; justify-content: space-between;
  gap: 10px; margin-top: 12px; flex-wrap: wrap;
}
.ec-vocab-ai-section { margin-bottom: 12px; }
.ec-vocab-ai-label {
  font-size: 12px; font-weight: 600;
  color: var(--ec-text-2); margin-bottom: 3px;
}
.ec-vocab-ai-example {
  padding: 7px 10px; border: 1px solid var(--ec-border);
  border-radius: 8px;
}
.ec-vocab-ai-example + .ec-vocab-ai-example { margin-top: 6px; }
.ec-vocab-ai-list { display: flex; flex-direction: column; gap: 6px; }
.ec-vocab-ai-tag { margin-left: 6px; }
.ec-vocab-ai-tip {
  display: flex; align-items: flex-start; gap: 6px;
  padding: 8px 10px; border-radius: 8px;
  background: color-mix(in srgb, var(--ec-warn) 9%, transparent);
  color: var(--ec-warn); font-size: 12.5px; line-height: 1.65;
}
`);

CSS_CHUNKS.push(`
.ec-vocab-spell-card { text-align: left; }
.ec-vocab-spell-prompt-row {
  display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
}
.ec-vocab-spell-prompt {
  font-size: 15px; line-height: 1.6; font-weight: 560;
  color: var(--ec-text);
}
.ec-vocab-spell-speak {
  display: inline-flex; align-items: center; justify-content: center;
  width: 42px; height: 42px; flex: 0 0 auto; border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--ec-brand) 34%, transparent);
  background: color-mix(in srgb, var(--ec-brand) 9%, transparent);
  color: var(--ec-brand); cursor: pointer;
  transition: background .12s ease, transform .12s ease;
}
.ec-vocab-spell-speak:hover { background: color-mix(in srgb, var(--ec-brand) 18%, transparent); }
.ec-vocab-spell-speak:active { transform: scale(.94); }
.ec-vocab-spell-speak:focus-visible { outline: 2px solid var(--ec-brand); outline-offset: 2px; }
.ec-vocab-spell-speak.is-speaking svg { animation: ec-vocab-speak-spin .9s linear infinite; }
.ec-vocab-spell-context {
  margin-top: 12px; padding: 9px 12px; border-radius: 10px;
  background: var(--ec-surface-2);
  font-size: 13.5px; line-height: 1.8;
  color: var(--ec-text-2);
}
.ec-vocab-spell-blank {
  display: inline-block; min-width: 62px; margin: 0 2px;
  border-bottom: 2px solid var(--ec-brand);
  text-align: center; line-height: 1.2;
}
.ec-vocab-spell-input {
  margin-top: 12px; width: 100%; text-align: center;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 19px; letter-spacing: 3px; font-weight: 620;
}
.ec-vocab-spell-input[data-verdict="ok"] { border-color: color-mix(in srgb, var(--ec-ok) 60%, transparent); }
.ec-vocab-spell-input[data-verdict="warn"] { border-color: color-mix(in srgb, var(--ec-warn) 60%, transparent); }
.ec-vocab-spell-input[data-verdict="bad"] { border-color: color-mix(in srgb, var(--ec-bad) 60%, transparent); }
.ec-vocab-spell-chars {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: center;
  gap: 2px; margin-top: 10px; min-height: 24px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 17px; letter-spacing: 1px;
}
.ec-vocab-spell-char {
  min-width: 12px; text-align: center;
  color: var(--ec-text);
}
.ec-vocab-spell-char[data-ok="false"] {
  color: var(--ec-bad);
  text-decoration: underline wavy var(--ec-bad);
  text-underline-offset: 3px;
}
.ec-vocab-spell-char.is-missing { color: var(--ec-text-3); text-decoration: none; }
.ec-vocab-spell-char.is-extra { text-decoration: line-through; }
.ec-vocab-spell-caret {
  width: 2px; height: 20px; border-radius: 1px; margin-left: 1px;
  background: var(--ec-brand);
  animation: ec-vocab-spell-blink 1s steps(2, start) infinite;
}
@keyframes ec-vocab-spell-blink { 50% { opacity: 0; } }
.ec-vocab-spell-answer {
  display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap;
  margin-top: 10px; padding: 8px 12px; border-radius: 10px;
  border: 1px dashed var(--ec-border-strong);
}
.ec-vocab-spell-target {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 18px; font-weight: 700; letter-spacing: 1.5px;
}
.ec-vocab-spell-target > span[data-ok="false"] {
  color: var(--ec-bad);
  text-decoration: underline wavy var(--ec-bad);
  text-underline-offset: 3px;
}
.ec-vocab-spell-verdict {
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
  margin-top: 12px; padding: 9px 12px; border-radius: 10px;
  font-size: 13px; font-weight: 560;
  border: 1px solid var(--ec-border);
  background: var(--ec-surface);
}
.ec-vocab-spell-verdict[data-tone="ok"] {
  color: var(--ec-ok);
  border-color: color-mix(in srgb, var(--ec-ok) 38%, transparent);
  background: color-mix(in srgb, var(--ec-ok) 8%, transparent);
}
.ec-vocab-spell-verdict[data-tone="warn"] {
  color: var(--ec-warn);
  border-color: color-mix(in srgb, var(--ec-warn) 38%, transparent);
  background: color-mix(in srgb, var(--ec-warn) 8%, transparent);
}
.ec-vocab-spell-verdict[data-tone="bad"] {
  color: var(--ec-bad);
  border-color: color-mix(in srgb, var(--ec-bad) 38%, transparent);
  background: color-mix(in srgb, var(--ec-bad) 8%, transparent);
}
.ec-vocab-spell-suggest {
  margin-left: auto; font-size: 11.5px; font-weight: 500;
  color: var(--ec-text-2);
}
.ec-vocab-spell-toggles {
  display: flex; align-items: center; gap: 8px 16px; flex-wrap: wrap;
  margin-top: 12px;
}
.ec-vocab-spell-toggle {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: 12px; color: var(--ec-text-2);
}
.ec-vocab-spell-toggle[data-disabled="true"] { opacity: .55; }
.ec-vocab-spell-grade-btn[data-suggested="true"] {
  border-color: color-mix(in srgb, var(--ec-brand) 62%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ec-brand) 32%, transparent);
}
.ec-vocab-spell-hint {
  margin-top: 8px; font-size: 11.5px;
  color: var(--ec-text-3);
}
@media (prefers-reduced-motion: reduce) {
  .ec-vocab-spell-caret { animation: none; }
  .ec-vocab-spell-speak.is-speaking svg { animation: none; }
}
`);

// Focus pass: the review / spell stages sit in one comfortable reading column
// (max 680px, centred), the card faces get a clearer type scale, and every
// per-character spelling verdict is painted from theme tokens so it stays
// readable in both appearances.
CSS_CHUNKS.push(`
.ec-vocab-stage { width: 100%; max-width: 680px; margin-left: auto; margin-right: auto; }
.ec-vocab-flip, .ec-vocab-spell-card { max-width: 680px; margin-left: auto; margin-right: auto; }

/* --- review card: word first, phonetic / context secondary --- */
.ec-vocab-flip .ec-flip-inner { min-height: 272px; }
.ec-vocab-flip .ec-flip-face:not(.ec-flip-back) { padding: 30px 24px; }
.ec-vocab-flip .ec-flip-face:not(.ec-flip-back) .ec-vocab-word {
  font-size: 38px; font-weight: 780; line-height: 1.14; letter-spacing: -.8px;
}
.ec-vocab-flip .ec-flip-face:not(.ec-flip-back) .ec-vocab-phonetic {
  font-size: 14px; letter-spacing: .2px; color: var(--ec-text-2);
}
.ec-vocab-flip .ec-flip-face:not(.ec-flip-back) .ec-small { font-size: 13.5px; line-height: 1.65; }
.ec-vocab-flip .ec-flip-face:not(.ec-flip-back) .ec-vocab-speak { width: 30px; height: 30px; }
.ec-vocab-flip .ec-flip-face:not(.ec-flip-back) .ec-vocab-front-hint { margin-top: 18px; }
.ec-vocab-flip .ec-flip-back .ec-vocab-trans-line { font-size: 15px; line-height: 1.68; }

/* --- spelling: one verdict colour per character, from theme tokens --- */
.ec-vocab-stage .ec-vocab-spell-input { font-size: 21px; letter-spacing: 4px; }
.ec-vocab-spell-input[data-verdict="ok"] {
  border-color: color-mix(in srgb, var(--ec-ok) 60%, transparent);
  background: color-mix(in srgb, var(--ec-ok) 7%, var(--ec-surface));
}
.ec-vocab-spell-input[data-verdict="warn"] {
  border-color: color-mix(in srgb, var(--ec-warn) 60%, transparent);
  background: color-mix(in srgb, var(--ec-warn) 7%, var(--ec-surface));
}
.ec-vocab-spell-input[data-verdict="bad"] {
  border-color: color-mix(in srgb, var(--ec-bad) 60%, transparent);
  background: color-mix(in srgb, var(--ec-bad) 7%, var(--ec-surface));
}
.ec-vocab-spell-char {
  min-width: 13px; padding: 1px 2px; border-radius: 5px; line-height: 1.35;
  color: var(--ec-text);
  transition: color .1s ease, background .1s ease;
}
.ec-vocab-spell-char[data-ok="true"] {
  color: var(--ec-ok);
  background: color-mix(in srgb, var(--ec-ok) 13%, transparent);
  text-decoration: underline;
  text-decoration-color: color-mix(in srgb, var(--ec-ok) 52%, transparent);
  text-underline-offset: 3px;
}
.ec-vocab-spell-char[data-ok="false"] {
  color: var(--ec-bad);
  background: color-mix(in srgb, var(--ec-bad) 13%, transparent);
  text-decoration: underline wavy var(--ec-bad);
  text-underline-offset: 3px;
}
.ec-vocab-spell-char.is-missing {
  color: var(--ec-text-3);
  background: var(--ec-surface-2);
  border-bottom: 1px dashed color-mix(in srgb, var(--ec-text-3) 55%, transparent);
  text-decoration: none;
}
.ec-vocab-spell-char.is-extra {
  text-decoration: line-through;
  text-decoration-color: var(--ec-bad);
}
.ec-vocab-spell-target > span[data-ok="false"][data-typed="true"] {
  color: var(--ec-bad);
  background: color-mix(in srgb, var(--ec-bad) 11%, transparent);
  border-radius: 4px;
  text-decoration: underline wavy var(--ec-bad);
  text-underline-offset: 3px;
}
.ec-vocab-spell-target > span[data-ok="false"][data-typed="false"] {
  color: var(--ec-text-3); text-decoration: none;
}

@media (max-width: 720px) {
  .ec-vocab-stage, .ec-vocab-flip, .ec-vocab-spell-card { max-width: none; }
  .ec-vocab-flip .ec-flip-inner { min-height: 236px; }
  .ec-vocab-flip .ec-flip-face:not(.ec-flip-back) { padding: 24px 16px; }
  .ec-vocab-flip .ec-flip-face:not(.ec-flip-back) .ec-vocab-word {
    font-size: 30px; letter-spacing: -.4px;
  }
  .ec-vocab-stage .ec-vocab-spell-input { font-size: 19px; letter-spacing: 3px; }
  .ec-vocab-spell-chars { font-size: 16px; }
}
`);

const VocabPageSize = 50;

const VocabModes = [
  { value: 'lookup', zh: '查词', en: 'Look up' },
  { value: 'review', zh: '复习', en: 'Review' },
  { value: 'spell', zh: '拼写', en: 'Spell' },
  { value: 'book', zh: '生词本', en: 'Wordbook' },
];

const VocabGrades = [
  { grade: 'again', key: '1', zh: '忘记', en: 'Again', tone: 'var(--ec-bad)' },
  { grade: 'hard', key: '2', zh: '模糊', en: 'Hard', tone: 'var(--ec-warn)' },
  { grade: 'good', key: '3', zh: '认识', en: 'Good', tone: 'var(--ec-brand)' },
  { grade: 'easy', key: '4', zh: '简单', en: 'Easy', tone: 'var(--ec-ok)' },
];

const VocabStateFilters = [
  { value: 'all', zh: '全部', en: 'All' },
  { value: 'new', zh: '新词', en: 'New' },
  { value: 'learning', zh: '学习中', en: 'Learning' },
  { value: 'due', zh: '待复习', en: 'Due' },
  { value: 'mastered', zh: '已掌握', en: 'Mastered' },
];

/** Split an ECDICT multi-line field ("\n" or "\r\n") into trimmed lines. */
function VocabLines(text) {
  return String(text === undefined || text === null ? '' : text)
    .split(/\r?\n/)
    .map(function trim(line) { return line.trim(); })
    .filter(Boolean);
}

function VocabFirstLine(text) {
  const lines = VocabLines(text);
  return lines.length ? lines[0] : '';
}

function VocabEntryOf(item) {
  if (item && item.entry && typeof item.entry === 'object') return item.entry;
  return null;
}

function VocabSrsOf(item) {
  if (item && item.srs && typeof item.srs === 'object') return item.srs;
  return null;
}

function VocabWordOf(item) {
  if (!item) return '';
  if (item.word) return String(item.word);
  const entry = VocabEntryOf(item);
  if (entry && entry.word) return String(entry.word);
  return '';
}

// ---- spelling helpers -----------------------------------------------------

/** Comparison key for a spelling attempt: trimmed, inner spaces collapsed, lower-case. */
function VocabSpellKey(text) {
  return String(text === undefined || text === null ? '' : text)
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function VocabSpellEscape(text) {
  return String(text === undefined || text === null ? '' : text)
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Levenshtein distance (two-row DP); inputs are single short words. */
function VocabSpellDistance(left, right) {
  const a = String(left === undefined || left === null ? '' : left);
  const b = String(right === undefined || right === null ? '' : right);
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let previous = [];
  let current = [];
  for (let j = 0; j <= b.length; j += 1) previous[j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    current[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
    }
    const swap = previous;
    previous = current;
    current = swap;
  }
  return previous[b.length];
}

/** Suggested SRS grade + edit distance for one spelling attempt.
 *  exact -> good; distance 1 -> hard; distance >= 2 or empty -> again. */
function VocabSpellSuggest(typed, target) {
  const key = VocabSpellKey(target);
  const attempt = VocabSpellKey(typed);
  if (!attempt) return { grade: 'again', distance: key.length, empty: true };
  const distance = VocabSpellDistance(attempt, key);
  if (distance === 0) return { grade: 'good', distance: 0, empty: false };
  if (distance === 1) return { grade: 'hard', distance: 1, empty: false };
  return { grade: 'again', distance: distance, empty: false };
}

/** Per-character comparison of `typed` against `target` (case-insensitive). */
function VocabSpellChars(typed, target) {
  const attempt = String(typed === undefined || typed === null ? '' : typed);
  const goal = String(target === undefined || target === null ? '' : target);
  const length = Math.max(attempt.length, goal.length);
  const rows = [];
  for (let index = 0; index < length; index += 1) {
    const typedChar = index < attempt.length ? attempt.charAt(index) : '';
    const targetChar = index < goal.length ? goal.charAt(index) : '';
    rows.push({
      index: index,
      typed: typedChar,
      target: targetChar,
      ok: Boolean(typedChar) && typedChar.toLowerCase() === targetChar.toLowerCase(),
      missing: !typedChar,
      extra: !targetChar,
    });
  }
  return rows;
}

/** Replace the target word (and its common inflections) in `context` with a blank.
 *  Returns '' when nothing matched, so the answer never leaks through the hint. */
function VocabSpellCloze(context, word) {
  const text = String(context === undefined || context === null ? '' : context).trim();
  const raw = String(word === undefined || word === null ? '' : word).trim();
  if (!text || !raw) return '';
  const tokens = raw.toLowerCase().split(/[\s-]+/).filter(Boolean);
  if (tokens.length === 0) return '';
  // Pass 1: the exact word (case-insensitive, whole token) so short words such
  // as "be" never blank a longer neighbour ("because").
  const exactPattern = '\\b' + tokens.map(VocabSpellEscape).join('[\\s-]+') + '\\b';
  try {
    const exact = text.replace(new RegExp(exactPattern, 'gi'), '____');
    if (exact !== text) return exact;
  } catch (error) {
    return '';
  }
  // Pass 2: inflected forms via a shared stem — creat(e|ed|ing), stud(y|ies|ied).
  const last = tokens[tokens.length - 1];
  const stem = last.length > 3 ? last.replace(/[ey]$/, '') : last;
  if (!stem) return '';
  const head = tokens.slice(0, -1).map(VocabSpellEscape).join('[\\s-]+');
  const pattern = head
    ? head + '\\s+' + VocabSpellEscape(stem) + '[a-z]*'
    : '\\b' + VocabSpellEscape(stem) + '[a-z]*';
  let replaced;
  try {
    replaced = text.replace(new RegExp(pattern, 'gi'), '____');
  } catch (error) {
    return '';
  }
  return replaced === text ? '' : replaced;
}

function VocabIsMasteredSrs(srs) {
  if (!srs) return false;
  return Number(srs.reps) >= 5 && Number(srs.interval) >= 21;
}

function VocabIsDue(srs, nowMs) {
  if (!srs) return false;
  if (srs.state === 'new') return false;
  const due = new Date(srs.due).getTime();
  return Number.isFinite(due) && due <= nowMs;
}

function VocabMatchesFilter(item, filter, nowMs) {
  if (filter === 'all') return true;
  const srs = VocabSrsOf(item);
  if (filter === 'new') return !srs || srs.state === 'new';
  if (filter === 'mastered') return VocabIsMasteredSrs(srs);
  if (filter === 'learning') return Boolean(srs) && srs.state === 'learning';
  if (filter === 'due') return VocabIsDue(srs, nowMs);
  return true;
}

/** Flatten an AI detail field (string / array / object) into display text. */
function VocabToText(value) {
  if (value === undefined || value === null) return '';
  if (Array.isArray(value)) {
    return value.map(VocabToText).filter(Boolean).join(L('；', '; '));
  }
  if (typeof value === 'object') {
    const pieces = [];
    if (value.en) pieces.push(String(value.en));
    if (value.cn) pieces.push(String(value.cn));
    if (!pieces.length && value.text) pieces.push(String(value.text));
    if (!pieces.length && value.word) pieces.push(String(value.word));
    if (!pieces.length && value.note) pieces.push(String(value.note));
    if (!pieces.length && value.meaning) pieces.push(String(value.meaning));
    return pieces.join(' — ');
  }
  return String(value);
}

/** CET4/CET6 + COLLINS meta pills for a dictionary entry. */
function VocabEntryPills(entry) {
  if (!entry) return [];
  const nodes = [];
  const tags = Array.isArray(entry.tags) ? entry.tags : [];
  if (tags.indexOf('cet4') >= 0) nodes.push(h(Pill, { key: 'cet4', tone: 'brand' }, 'CET4'));
  if (tags.indexOf('cet6') >= 0) nodes.push(h(Pill, { key: 'cet6', tone: 'brand' }, 'CET6'));
  const collins = Number(entry.collins) || 0;
  if (collins > 0) {
    nodes.push(h(Pill, { key: 'collins', tone: 'warn', title: L('柯林斯星级', 'Collins stars') },
      h(Icon, { name: 'star', size: 11 }),
      ` ${collins}`,
    ));
  }
  return nodes;
}

/** 0-5 filled stars for COLLINS ratings. */
function VocabStars(count) {
  const value = clampNumber(Math.round(Number(count) || 0), 0, 5);
  if (value <= 0) return null;
  const stars = [];
  for (let index = 0; index < value; index += 1) {
    stars.push(h(Icon, {
      key: index,
      name: 'star',
      size: 11,
      style: { color: 'var(--ec-warn)' },
    }));
  }
  return h('span', {
    className: 'ec-row',
    style: { gap: 1, display: 'inline-flex' },
    title: `COLLINS ${value}`,
  }, stars);
}

/** State pill for a wordbook card (new / due / learning / mastered). */
function VocabStatePill(item, nowMs) {
  const srs = VocabSrsOf(item);
  if (VocabIsDue(srs, nowMs)) return h(Pill, { tone: 'warn' }, L('到期', 'Due'));
  if (VocabIsMasteredSrs(srs)) return h(Pill, { tone: 'ok' }, L('已掌握', 'Mastered'));
  if (!srs || srs.state === 'new') return h(Pill, { tone: 'brand' }, L('新词', 'New'));
  if (srs.state === 'learning') return h(Pill, null, L('学习中', 'Learning'));
  return h(Pill, null, L('复习中', 'Reviewing'));
}

function VocabAiExamples(examples) {
  const list = Array.isArray(examples) ? examples : [];
  if (list.length === 0) return null;
  return h('div', null, list.map(function renderExample(item, index) {
    const en = item && typeof item === 'object'
      ? String(item.en || item.text || '')
      : String(item || '');
    const cn = item && typeof item === 'object' ? String(item.cn || item.zh || '') : '';
    return h('div', { key: index, className: 'ec-vocab-ai-example' },
      h('div', { className: 'ec-small' }, en),
      cn ? h('div', { className: 'ec-tiny ec-muted' }, cn) : null,
    );
  }));
}

function VocabAiCollocations(collocations) {
  if (!collocations) return null;
  if (Array.isArray(collocations)) {
    const parts = collocations.map(VocabToText).filter(Boolean);
    if (parts.length === 0) return null;
    return h('div', { className: 'ec-row', style: { gap: 6 } }, parts.map(function renderPart(part, index) {
      return h(Pill, { key: index }, part);
    }));
  }
  const text = VocabToText(collocations);
  return text ? h('div', { className: 'ec-small' }, text) : null;
}

/** 写作/阅读高频同义替换（wordDetail.paraphrases）。 */
function VocabAiParaphrases(paraphrases) {
  const list = Array.isArray(paraphrases) ? paraphrases : [];
  if (list.length === 0) return null;
  return h('div', { className: 'ec-vocab-ai-list' }, list.map(function renderParaphrase(item, index) {
    const term = item && typeof item === 'object' ? String(item.term || '') : String(item || '');
    if (!term) return null;
    const register = item && item.register ? String(item.register) : '';
    return h('div', { key: index, className: 'ec-vocab-ai-example' },
      h('div', { className: 'ec-small' },
        h('span', { className: 'ec-mono', style: { fontWeight: 640 } }, term),
        register ? h(Pill, { tone: 'brand', className: 'ec-vocab-ai-tag' }, register) : null,
      ),
      item && item.usage ? h('div', { className: 'ec-tiny ec-muted' }, String(item.usage)) : null,
      item && item.example ? h('div', { className: 'ec-tiny ec-faint' }, String(item.example)) : null,
    );
  }));
}

/** 六级/雅思高频考点提醒（wordDetail.examTip）。 */
function VocabAiExamTip(examTip) {
  const tip = VocabToText(examTip);
  if (!tip) return null;
  return h('div', { className: 'ec-vocab-ai-tip' },
    h(Icon, { name: 'target', size: 13 }),
    h('span', null, tip),
  );
}

const VocabAiCachePrefix = 'ai-word:';
const VocabAiCacheMaxAge = 30 * 24 * 60 * 60 * 1000;

function VocabAiCacheRead(word) {
  const key = String(word || '').trim().toLowerCase();
  if (!key) return null;
  try {
    const raw = readLocal(VocabAiCachePrefix + key, null);
    if (!raw || typeof raw !== 'object' || !raw.detail) return null;
    const at = Number(raw.at) || 0;
    if (!at || Date.now() - at > VocabAiCacheMaxAge) return null;
    return raw;
  } catch (error) {
    return null;
  }
}

function VocabAiCacheWrite(word, detail) {
  const key = String(word || '').trim().toLowerCase();
  if (!key || !detail) return;
  try {
    writeLocal(VocabAiCachePrefix + key, { detail, at: Date.now() });
  } catch (error) {
    // ignore quota errors
  }
}

/** Modal for POST /ai/word. Opens immediately (loading state) so long
 *  generations stay visible and the window can be dragged while waiting. */
function VocabAiModal(props) {
  const detail = props.detail && typeof props.detail === 'object' ? props.detail : {};
  const meaning = VocabToText(detail.meaning);
  const usage = VocabToText(detail.usage);
  const mnemonic = VocabToText(detail.mnemonic);
  const examplesNode = VocabAiExamples(detail.examples);
  const collocationsNode = VocabAiCollocations(detail.collocations);
  const paraphrasesNode = VocabAiParaphrases(detail.paraphrases);
  const examTipNode = VocabAiExamTip(detail.examTip);
  const hasContent = Boolean(meaning || usage || mnemonic || examplesNode || collocationsNode || paraphrasesNode || examTipNode);
  const loading = props.loading === true;
  const errorText = props.error ? String(props.error) : '';
  const elapsed = Number(props.elapsedSeconds) || 0;
  let body = null;
  if (loading) {
    body = h('div', null,
      h('div', { className: 'ec-row', style: { gap: 10, alignItems: 'center' } },
        h('span', { className: 'ec-spinner' }),
        h('div', { style: { minWidth: 0 } },
          h('div', { className: 'ec-small', style: { fontWeight: 620 } }, L('AI 正在生成详解…', 'Generating AI details…')),
          h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 2 } },
            `${L('已等待', 'Waited')} ${elapsed}s · ` + L('第一次生成较慢；窗口可拖动，也可以先关闭，稍后打开会复用缓存。', 'First run is slower; drag this window or close it and reopen later to reuse the cache.')),
        ),
      ),
      h('div', { className: 'ec-row', style: { gap: 8, marginTop: 14 } },
        h(Btn, { variant: 'outline', size: 'sm', onClick: props.onClose }, L('先关闭，稍后看', 'Close for now')),
      ),
    );
  } else if (errorText) {
    body = h('div', null,
      h('div', { className: 'ec-small', style: { color: 'var(--ec-bad)' } }, errorText),
      h('div', { className: 'ec-row', style: { gap: 8, marginTop: 12 } },
        h(Btn, { variant: 'primary', size: 'sm', icon: 'rotate', onClick: props.onRetry }, L('重试', 'Retry')),
      ),
    );
  } else if (!hasContent) {
    body = h(Empty, {
      icon: 'info',
      title: L('AI 没有返回可展示的内容', 'The AI returned no displayable details'),
      desc: L('可以点「重新生成」再试一次。', 'Try regenerating.'),
    });
  } else {
    body = h('div', null,
      meaning
        ? h('div', { className: 'ec-vocab-ai-section' },
          h('div', { className: 'ec-vocab-ai-label' }, L('中文释义', 'Meaning')),
          h('div', { className: 'ec-small' }, meaning),
        )
        : null,
      usage
        ? h('div', { className: 'ec-vocab-ai-section' },
          h('div', { className: 'ec-vocab-ai-label' }, L('用法', 'Usage')),
          h(RichText, { text: usage, className: 'ec-small' }),
        )
        : null,
      examplesNode
        ? h('div', { className: 'ec-vocab-ai-section' },
          h('div', { className: 'ec-vocab-ai-label' }, L('例句', 'Examples')),
          examplesNode,
        )
        : null,
      collocationsNode
        ? h('div', { className: 'ec-vocab-ai-section' },
          h('div', { className: 'ec-vocab-ai-label' }, L('常见搭配', 'Collocations')),
          collocationsNode,
        )
        : null,
      paraphrasesNode
        ? h('div', { className: 'ec-vocab-ai-section' },
          h('div', { className: 'ec-vocab-ai-label' }, L('同义替换', 'Paraphrases')),
          paraphrasesNode,
        )
        : null,
      examTipNode
        ? h('div', { className: 'ec-vocab-ai-section' },
          h('div', { className: 'ec-vocab-ai-label' }, L('考点提醒', 'Exam tip')),
          examTipNode,
        )
        : null,
      mnemonic
        ? h('div', { className: 'ec-vocab-ai-section' },
          h('div', { className: 'ec-vocab-ai-label' }, L('记忆法', 'Mnemonic')),
          h('div', { className: 'ec-small' }, mnemonic),
        )
        : null,
    );
  }
  return h(Modal, {
    title: `${props.word} · ${L('AI 详解', 'AI details')}`,
    subtitle: loading
      ? L('第一次生成约 10–30 秒；生成过的词会缓存，下次瞬间打开。', 'First run takes 10-30s; generated words open instantly next time.')
      : (props.cached
        ? L('来自本机缓存 · 可点「重新生成」', 'Cached locally · you can regenerate')
        : L('由 DSH 默认模型生成，仅供学习参考', 'Generated by your default model; for study reference only')),
    onClose: props.onClose,
    width: 720,
    draggable: true,
    footer: (loading || errorText) ? null : [
      h(Btn, { key: 'regen', variant: 'ghost', size: 'sm', icon: 'rotate', onClick: props.onRetry }, L('重新生成', 'Regenerate')),
      h(Btn, { key: 'close', variant: 'outline', size: 'sm', onClick: props.onClose }, L('关闭', 'Close')),
    ],
  }, body);
}

function VocabularyView(props) {
  const api = props.api;
  const stats = props.stats;
  const profile = props.profile;
  const settings = props.settings || {};
  const ai = props.ai || { available: false, model: '' };
  const aiAvailable = Boolean(ai && ai.available);
  const reload = props.reload;

  const rawDailyNewWords = profile && profile.dailyNewWords;
  const dailyNewWords = clampNumber(Number(rawDailyNewWords) || 20, 1, 60);

  // ---- mode --------------------------------------------------------------
  const [mode, setMode] = React.useState(function initialMode() {
    const focus = readLocal('vocab-focus', '');
    if (focus === 'review' || focus === 'new') return 'review';
    // 默认进入查词；从总览点「开始复习」时由 vocab-focus 明确切到复习。
    return 'lookup';
  });

  React.useEffect(function clearFocusFlag() {
    if (readLocal('vocab-focus', '')) writeLocal('vocab-focus', '');
  }, []);

  // ---- review (flip card + SRS grading) ---------------------------------
  const queueRequest = useAsync(function loadReviewQueue() {
    return api.get('/review/queue');
  }, []);

  // 旧版宿主不会下发词库推荐；用内置 CET-6 词表兜底，加入生词本后即可开始背。
  const [offlineBusy, setOfflineBusy] = React.useState(false);
  const [offlineOffset, setOfflineOffset] = React.useState(0);
  const offlineBatch = React.useMemo(function pickOfflineBatch() {
    const list = Array.isArray(OFFLINE_CET6_WORDS) ? OFFLINE_CET6_WORDS : [];
    if (!list.length) return [];
    const batch = [];
    for (let i = 0; i < 12 && i < list.length; i += 1) {
      batch.push(list[(offlineOffset + i) % list.length]);
    }
    return batch;
  }, [offlineOffset]);

  async function startOfflineBatch() {
    if (offlineBusy || offlineBatch.length === 0) return;
    setOfflineBusy(true);
    let added = 0;
    try {
      for (const item of offlineBatch) {
        try {
          await api.post('/words/add', { word: item[0], source: 'offline-recommend' });
          added += 1;
        } catch (err) {
          if (!(err && (err.status === 404 || err.status === 400))) throw err;
        }
      }
      setOfflineOffset(function nextOffset(prev) { return prev + offlineBatch.length; });
      toast(L(`已加入 ${added} 个新词，开始背吧`, `Added ${added} new words — let\'s learn`), 'success');
      await queueRequest.reload();
      if (typeof props.reload === 'function') props.reload();
    } catch (err) {
      toast(describeError(err), 'error');
    } finally {
      setOfflineBusy(false);
    }
  }

  const [reviewIndex, setReviewIndex] = React.useState(0);
  const [flipped, setFlipped] = React.useState(false);
  const [graded, setGraded] = React.useState([]);
  const [grading, setGrading] = React.useState(false);
  const gradingLock = React.useRef(false);
  const speechMountedRef = React.useRef(true);
  React.useEffect(function trackSpeechMount() {
    speechMountedRef.current = true;
    return function untrackSpeechMount() {
      speechMountedRef.current = false;
    };
  }, []);
  const [speakingWord, setSpeakingWord] = React.useState(false);

  const queue = React.useMemo(function mergeQueue() {
    const data = queueRequest.data;
    if (!data) return [];
    const reviews = Array.isArray(data.reviews) ? data.reviews : [];
    const news = Array.isArray(data.news) ? data.news : [];
    const maxNews = Math.round(clampNumber(dailyNewWords, 1, 60));
    return reviews.concat(news.slice(0, maxNews));
  }, [queueRequest.data, dailyNewWords]);

  const currentCard = reviewIndex >= 0 && reviewIndex < queue.length ? queue[reviewIndex] : null;
  const reviewCorrect = graded.filter(function countCorrect(entry) {
    return entry.grade === 'good' || entry.grade === 'easy';
  }).length;
  const reviewAccuracy = graded.length > 0 ? Math.round((reviewCorrect / graded.length) * 100) : 0;
  const queueStats = queueRequest.data && queueRequest.data.stats ? queueRequest.data.stats : null;
  const initialDue = queueStats && Number.isFinite(Number(queueStats.dueNow))
    ? Number(queueStats.dueNow)
    : (stats && Number(stats.dueNow)) || 0;
  const gradedReviews = graded.filter(function countReview(entry) { return !entry.isNew; }).length;
  const remainingDue = Math.max(0, initialDue - gradedReviews);

  const submitGrade = React.useCallback(function submitGradeCallback(gradeName) {
    const card = currentCard;
    if (!card || gradingLock.current) return;
    gradingLock.current = true;
    setGrading(true);
    api.post('/review/grade', { word: VocabWordOf(card), grade: gradeName })
      .then(function onGraded() {
        gradingLock.current = false;
        setGraded(function append(previous) {
          return previous.concat([{ word: VocabWordOf(card), grade: gradeName, isNew: Boolean(card.isNew) }]);
        });
        setReviewIndex(function advance(index) { return index + 1; });
        setFlipped(false);
        setGrading(false);
        if (reload) reload();
      })
      .catch(function onGradeError(error) {
        gradingLock.current = false;
        setGrading(false);
        toast(describeError(error), 'error');
      });
  }, [api, currentCard, reload]);

  React.useEffect(function prefetchCurrentWordAudio() {
    if (mode !== 'review' || !currentCard) return;
    const word = VocabWordOf(currentCard);
    if (!word) return;
    try {
      window
        .fetch(wordAudioUrl(word), { credentials: 'same-origin' })
        .then(function warm(response) {
          if (!response || !response.ok) return null;
          return response.arrayBuffer();
        })
        .catch(function ignore() {});
    } catch (error) {
      /* ignore */
    }
  }, [mode, currentCard]);

  React.useEffect(function prefetchQueueWordAudio() {
    if (mode !== 'review' || !queue || queue.length === 0) return;
    const words = [];
    for (let index = 0; index < queue.length && words.length < 6; index += 1) {
      const word = VocabWordOf(queue[index]);
      if (word) words.push(word);
    }
    if (words.length === 0) return;
    try {
      api.post('/words/audio-prefetch', { words: words }).catch(function ignore() {});
    } catch (error) {
      /* ignore */
    }
  }, [mode, queue, api]);

  const flipCard = React.useCallback(function flipCardCallback() {
    setFlipped(function toggle(value) { return !value; });
  }, []);

  function restartSession() {
    gradingLock.current = false;
    setGrading(false);
    setReviewIndex(0);
    setGraded([]);
    setFlipped(false);
    queueRequest.reload();
    if (reload) reload();
  }

  function playWordAudio(word) {
    return new Promise(function resolvePlayback(resolve) {
      let audio = null;
      let settled = false;
      let stallTimer = null;
      function cleanup() {
        if (stallTimer) { window.clearTimeout(stallTimer); stallTimer = null; }
        if (audio) { audio.onended = null; audio.onerror = null; audio.onplaying = null; }
      }
      function finish(ok) {
        if (settled) return;
        settled = true;
        cleanup();
        if (!ok && audio) {
          try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch (error) { /* ignore */ }
        }
        resolve(ok);
      }
      try {
        audio = new window.Audio(wordAudioUrl(word));
        audio.preload = 'auto';
        try {
          audio.playbackRate = clampNumber(Number(settings.ttsRate) || 0.95, 0.5, 1.6);
        } catch (error) { /* ignore */ }
        audio.onended = function onEnded() { finish(true); };
        audio.onerror = function onError() { finish(false); };
        audio.onplaying = function onPlaying() {
          if (stallTimer) { window.clearTimeout(stallTimer); stallTimer = null; }
        };
        const playing = audio.play();
        if (playing && typeof playing.catch === 'function') playing.catch(function () { finish(false); });
        stallTimer = window.setTimeout(function () { finish(false); }, 3000);
      } catch (error) {
        finish(false);
      }
    });
  }

  function speakText(text) {
    const content = String(text || '').trim();
    if (!content) return null;
    if (speechMountedRef.current) setSpeakingWord(true);
    function speechDone() {
      if (speechMountedRef.current) setSpeakingWord(false);
      return null;
    }
    function speakWithTts() {
      if (!Speech.supported()) {
        toast(L('当前浏览器不支持朗读', 'Speech synthesis is not supported in this browser'), 'warn');
        return speechDone();
      }
      return Speech.speak(content, {
        rate: settings.ttsRate,
        voiceName: settings.ttsVoice,
      }).then(speechDone);
    }
    const isWord = /^[A-Za-z][A-Za-z'-]{0,40}$/.test(content);
    if (!isWord) return speakWithTts();
    return playWordAudio(content.toLowerCase()).then(function wordAudioDone(ok) {
      if (ok) return speechDone();
      return speakWithTts();
    });
  }

  // ---- lookup (debounced dictionary search) -----------------------------
  const [searchInput, setSearchInput] = React.useState('');
  const [query, setQuery] = React.useState('');

  React.useEffect(function debounceSearch() {
    const trimmed = searchInput.trim();
    if (!trimmed) {
      setQuery('');
      return undefined;
    }
    const timer = window.setTimeout(function applySearch() { setQuery(trimmed); }, 300);
    return function cancelSearch() { window.clearTimeout(timer); };
  }, [searchInput]);

  const searchPath = query
    ? `/words/search?q=${encodeURIComponent(query)}&limit=30`
    : null;
  const searchRequest = useApi(searchPath);
  const recentRequest = useAsync(function loadRecentWords() {
    return api.get('/words/list?limit=8');
  }, []);

  const [addTarget, setAddTarget] = React.useState(null);
  const [addContext, setAddContext] = React.useState('');
  const [adding, setAdding] = React.useState(false);
  const [aiTarget, setAiTarget] = React.useState(null);
  const [aiLoadingWord, setAiLoadingWord] = React.useState('');
  const aiClock = useNow(1000, Boolean(aiTarget && aiTarget.loading));
  // Increment when the modal is closed (or a new request starts) so a late
  // response cannot reopen a modal the user already dismissed.
  const aiRequestSeqRef = React.useRef(0);
  const vocabMountedRef = React.useRef(true);

  function openAdd(entry) {
    setAddTarget(entry || {});
    setAddContext('');
  }

  function confirmAdd() {
    if (!addTarget || adding) return;
    const word = String(addTarget.word || '');
    if (!word) return;
    setAdding(true);
    const payload = { word: word, source: 'lookup' };
    const context = addContext.trim();
    if (context) payload.context = context;
    api.post('/words/add', payload)
      .then(function onAdded(result) {
        const created = !result || result.created !== false;
        toast(
          created ? L('已加入生词本', 'Added to your wordbook') : L('已在生词本', 'Already in your wordbook'),
          created ? 'success' : 'warn',
        );
        searchRequest.setData(function markInBook(data) {
          if (!data || !Array.isArray(data.results)) return data;
          const results = data.results.map(function markItem(item) {
            if (!item || String(item.word || '') !== word) return item;
            return Object.assign({}, item, { inBook: true });
          });
          return Object.assign({}, data, { results: results });
        });
        setAddTarget(null);
        setAddContext('');
        bookRequest.reload();
        recentRequest.reload();
        if (reload) reload();
      })
      .catch(function onAddError(error) {
        toast(describeError(error), 'error');
      })
      .then(function finishAdd() { setAdding(false); });
  }

  function requestAiDetail(word, options) {
    const force = Boolean(options && options.force);
    const text = String(word || '').trim();
    if (!text) return;
    if (!aiAvailable) {
      toast(L('AI 未配置：请在 DSH 设置里选择默认模型后可用。', 'AI is not configured. Choose a default model in DSH settings first.'), 'warn');
      return;
    }
    const cached = force ? null : VocabAiCacheRead(text);
    const startedAt = Date.now();
    const mySeq = ++aiRequestSeqRef.current;
    const isCurrent = () => vocabMountedRef.current && mySeq === aiRequestSeqRef.current;
    setAiTarget({
      word: text,
      detail: cached ? cached.detail : null,
      loading: !cached,
      error: '',
      cached: Boolean(cached),
      startedAt,
    });
    if (cached) {
      setAiLoadingWord('');
      toast(L('已从本机缓存打开 AI 详解', 'Opened the cached AI explanation'), 'info');
      return;
    }
    setAiLoadingWord(text);
    api.post('/ai/word', { word: text })
      .then(function onDetail(detail) {
        if (aiLoadingWord === text) setAiLoadingWord('');
        if (!isCurrent()) return;
        const value = detail && typeof detail === 'object' ? detail : {};
        VocabAiCacheWrite(text, value);
        setAiTarget({ word: text, detail: value, loading: false, error: '', cached: false, startedAt });
      })
      .catch(function onDetailError(error) {
        if (aiLoadingWord === text) setAiLoadingWord('');
        if (!isCurrent()) return;
        setAiTarget({ word: text, detail: null, loading: false, error: describeError(error), cached: false, startedAt });
      });
  }

  React.useEffect(function vocabLifecycle() {
    vocabMountedRef.current = true;
    return function vocabCleanup() {
      vocabMountedRef.current = false;
      aiRequestSeqRef.current += 1;
    };
  }, []);

  function openAiDetail(word) {
    const text = String(word || '').trim();
    if (!text) return;
    if (aiLoadingWord && aiLoadingWord !== text) {
      toast(L('AI 详解正在生成，请稍候。', 'Your AI explanation is still generating — one moment.'), 'info');
      return;
    }
    if (aiTarget && aiTarget.word === text && aiTarget.loading) return;
    requestAiDetail(text);
  }

  // ---- wordbook (server paged own words) ---------------------------------
  const [bookQueryInput, setBookQueryInput] = React.useState('');
  const [bookQuery, setBookQuery] = React.useState('');
  const [bookTag, setBookTag] = React.useState('all');
  const [bookState, setBookState] = React.useState('all');
  const [bookPage, setBookPage] = React.useState(0);
  const [deleteTarget, setDeleteTarget] = React.useState(null);
  const [deleting, setDeleting] = React.useState(false);
  const [resettingWord, setResettingWord] = React.useState('');

  React.useEffect(function debounceBookQuery() {
    const trimmed = bookQueryInput.trim();
    if (!trimmed) {
      setBookQuery('');
      setBookPage(0);
      return undefined;
    }
    const timer = window.setTimeout(function applyBookQuery() {
      setBookQuery(trimmed);
      setBookPage(0);
    }, 300);
    return function cancelBookQuery() { window.clearTimeout(timer); };
  }, [bookQueryInput]);

  const bookOffset = bookPage * VocabPageSize;
  const bookPath = mode === 'book'
    ? `/words/list?limit=${VocabPageSize}&offset=${bookOffset}`
      + (bookQuery ? `&query=${encodeURIComponent(bookQuery)}` : '')
      + (bookTag !== 'all' ? `&tag=${encodeURIComponent(bookTag)}` : '')
    : null;
  const bookRequest = useApi(bookPath);

  const bookData = bookRequest.data;
  const bookTotal = bookData && Number.isFinite(Number(bookData.total)) ? Number(bookData.total) : 0;
  const bookPageCount = Math.max(1, Math.ceil(bookTotal / VocabPageSize));
  React.useEffect(function clampBookPage() {
    if (bookPage > 0 && bookPage >= bookPageCount) setBookPage(bookPageCount - 1);
  }, [bookPage, bookPageCount]);

  const bookItems = React.useMemo(function filterBookItems() {
    const items = bookData && Array.isArray(bookData.items) ? bookData.items : [];
    if (bookState === 'all') return items;
    const nowMs = Date.now();
    return items.filter(function keep(item) {
      return VocabMatchesFilter(item, bookState, nowMs);
    });
  }, [bookData, bookState]);

  function changeBookTag(value) {
    setBookTag(value);
    setBookPage(0);
  }

  function changeBookState(value) {
    setBookState(value);
    setBookPage(0);
  }

  function clearBookFilters() {
    setBookTag('all');
    setBookState('all');
    setBookQueryInput('');
    setBookQuery('');
    setBookPage(0);
  }

  function resetSrs(item) {
    const word = VocabWordOf(item);
    if (!word || resettingWord) return;
    setResettingWord(word);
    api.post('/words/reset-srs', { word: word })
      .then(function onReset() {
        toast(L('已重置复习进度', 'Review progress reset'), 'success');
        bookRequest.reload();
        if (reload) reload();
      })
      .catch(function onResetError(error) {
        toast(describeError(error), 'error');
      })
      .then(function finishReset() { setResettingWord(''); });
  }

  function confirmDelete() {
    if (!deleteTarget || deleting) return;
    const word = VocabWordOf(deleteTarget);
    if (!word) return;
    setDeleting(true);
    api.post('/words/remove', { word: word })
      .then(function onRemoved(result) {
        const removed = !result || result.removed !== false;
        toast(
          removed ? L('已从生词本删除', 'Removed from your wordbook') : L('该词不在生词本', 'Word was not in your wordbook'),
          removed ? 'success' : 'warn',
        );
        setDeleteTarget(null);
        bookRequest.reload();
        if (reload) reload();
      })
      .catch(function onRemoveError(error) {
        toast(describeError(error), 'error');
      })
      .then(function finishDelete() { setDeleting(false); });
  }

  // ---- keyboard: Space flips, 1-4 grades --------------------------------
  const anyModalOpen = Boolean(addTarget || aiTarget || deleteTarget);
  React.useEffect(function bindReviewKeys() {
    if (mode !== 'review' || anyModalOpen) return undefined;
    function onKeyDown(event) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      const tagName = target && target.tagName ? String(target.tagName).toLowerCase() : '';
      if (tagName === 'input' || tagName === 'textarea' || tagName === 'select') return;
      if (target && target.isContentEditable) return;
      if (target && typeof target.closest === 'function' && target.closest('button, a, [role="button"], [role="tab"]')) return;
      if (!currentCard || grading) return;
      if (event.repeat) return;
      if (event.key === ' ' || event.key === 'Spacebar') {
        event.preventDefault();
        flipCard();
        return;
      }
      if (event.key === 'p' || event.key === 'P') {
        event.preventDefault();
        speakText(VocabWordOf(currentCard));
        return;
      }
      if (!flipped) return;
      const gradeMap = { '1': 'again', '2': 'hard', '3': 'good', '4': 'easy' };
      const gradeName = gradeMap[event.key];
      if (gradeName) {
        event.preventDefault();
        submitGrade(gradeName);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return function unbindKeys() {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mode, anyModalOpen, currentCard, flipped, grading, flipCard, submitGrade, speakText]);

  // ---- spelling / dictation (same review queue, typed answers) ----------
  const [spellIndex, setSpellIndex] = React.useState(0);
  const [spellInput, setSpellInput] = React.useState('');
  const [spellJudged, setSpellJudged] = React.useState(false);
  const [spellSuggest, setSpellSuggest] = React.useState(null);
  const [spellGraded, setSpellGraded] = React.useState([]);
  const [spellGrading, setSpellGrading] = React.useState(false);
  const [spellInstant, setSpellInstant] = React.useState(function initialSpellInstant() {
    return readLocal('vocab-spell-instant', true) !== false;
  });
  const [spellStrict, setSpellStrict] = React.useState(function initialSpellStrict() {
    return readLocal('vocab-spell-strict', false) === true;
  });
  const spellLock = React.useRef(false);
  const spellInputRef = React.useRef(null);

  // Strict mode wins over live checking: it hides every hint until the answer is judged.
  const spellLive = Boolean(spellInstant) && !spellStrict;
  const spellCard = spellIndex >= 0 && spellIndex < queue.length ? queue[spellIndex] : null;
  const spellCorrectCount = spellGraded.filter(function countExact(entry) {
    return entry.exact === true;
  }).length;
  const spellAccuracy = spellGraded.length > 0
    ? Math.round((spellCorrectCount / spellGraded.length) * 100)
    : 0;

  React.useEffect(function focusSpellInput() {
    if (mode !== 'spell') return;
    const node = spellInputRef.current;
    if (!node || typeof node.focus !== 'function') return;
    try {
      node.focus();
    } catch (error) {
      // focusing can fail while the panel is hidden; typing works once it is shown
    }
  }, [mode, spellIndex, spellJudged]);

  // Dictation: honour the global autoPlay setting so a new card is spoken once.
  React.useEffect(function autoSpeakSpellCard() {
    if (mode !== 'spell' || !spellCard) return;
    if (!settings.autoPlay) return;
    speakText(VocabWordOf(spellCard));
  }, [mode, spellIndex, spellCard, settings.autoPlay]);

  // Dictation depends on audio: warm the host cache for the next few cards.
  React.useEffect(function prefetchSpellAudio() {
    if (mode !== 'spell' || queue.length === 0) return;
    const words = [];
    for (let index = spellIndex; index < queue.length && words.length < 6; index += 1) {
      const word = VocabWordOf(queue[index]);
      if (word) words.push(word);
    }
    if (words.length === 0) return;
    try {
      api.post('/words/audio-prefetch', { words: words }).catch(function ignorePrefetch() {});
    } catch (error) {
      // prefetching is best-effort
    }
  }, [mode, spellIndex, queue, api]);

  function changeSpellInstant(value) {
    setSpellInstant(value);
    writeLocal('vocab-spell-instant', value);
  }

  function changeSpellStrict(value) {
    setSpellStrict(value);
    writeLocal('vocab-spell-strict', value);
  }

  function resetSpellAttempt() {
    setSpellInput('');
    setSpellJudged(false);
    setSpellSuggest(null);
  }

  function judgeSpell() {
    if (!spellCard || spellJudged) return;
    setSpellSuggest(VocabSpellSuggest(spellInput, VocabWordOf(spellCard)));
    setSpellJudged(true);
  }

  function submitSpellGrade(gradeName) {
    const card = spellCard;
    if (!card || spellLock.current) return;
    if (!spellJudged) {
      judgeSpell();
      return;
    }
    const word = VocabWordOf(card);
    const suggestion = spellSuggest;
    if (!word) {
      setSpellIndex(function skipUnspellableCard(index) { return index + 1; });
      resetSpellAttempt();
      return;
    }
    spellLock.current = true;
    setSpellGrading(true);
    api.post('/review/grade', { word: word, grade: gradeName, via: 'spelling' })
      .then(function onSpellGraded() {
        spellLock.current = false;
        setSpellGraded(function appendSpellGrade(previous) {
          return previous.concat([{
            word: word,
            grade: gradeName,
            exact: Boolean(suggestion && !suggestion.empty && suggestion.distance === 0),
            distance: suggestion ? suggestion.distance : null,
          }]);
        });
        setSpellIndex(function advanceSpellCard(index) { return index + 1; });
        resetSpellAttempt();
        setSpellGrading(false);
        if (reload) reload();
      })
      .catch(function onSpellGradeError(error) {
        spellLock.current = false;
        setSpellGrading(false);
        toast(describeError(error), 'error');
      });
  }

  function restartSpellSession() {
    spellLock.current = false;
    setSpellGrading(false);
    setSpellIndex(0);
    setSpellGraded([]);
    resetSpellAttempt();
    queueRequest.reload();
    if (reload) reload();
  }

  function handleSpellKeyDown(event) {
    if (event.key === 'Escape') {
      if (!spellJudged && spellInput) {
        event.preventDefault();
        setSpellInput('');
      }
      return;
    }
    const composing = Boolean(event.nativeEvent && event.nativeEvent.isComposing);
    if (!spellJudged) {
      if (event.key !== 'Enter' || composing) return;
      event.preventDefault();
      judgeSpell();
      return;
    }
    if (spellGrading) return;
    if (event.key === 'Enter') {
      if (composing) return;
      event.preventDefault();
      event.stopPropagation();
      submitSpellGrade(spellSuggest && spellSuggest.grade ? spellSuggest.grade : 'again');
      return;
    }
    const keyGrades = { '1': 'again', '2': 'hard', '3': 'good', '4': 'easy' };
    const picked = keyGrades[event.key];
    if (picked) {
      event.preventDefault();
      submitSpellGrade(picked);
    }
  }

  // ---- render helpers ----------------------------------------------------
  const modeOptions = VocabModes.map(function toOption(item) {
    return { value: item.value, label: L(item.zh, item.en) };
  });

  function renderReviewCard(card) {
    const entry = VocabEntryOf(card) || {};
    const word = VocabWordOf(card);
    const phonetic = entry.phonetic ? String(entry.phonetic) : '';
    const translationLines = VocabLines(entry.translation);
    const definitionLines = VocabLines(entry.definition);
    const contextText = card && card.context ? String(card.context) : '';
    const contextTranslation = card && card.contextTranslation
      ? String(card.contextTranslation)
      : '';
    const source = card && card.source ? String(card.source) : '';
    const pos = entry.pos ? String(entry.pos) : '';
    const collins = Number(entry.collins) || 0;
    const isNew = Boolean(card && card.isNew);
    const isSuggested = Boolean(card && card.suggested);
    return h('div', { className: 'ec-vocab-stage' },
      h('div', { className: 'ec-row-between', style: { marginBottom: 10 } },
        h('div', { className: 'ec-row', style: { gap: 6 } },
          h(Pill, { tone: 'brand' }, `${L('进度', 'Progress')} ${reviewIndex + 1} / ${queue.length}`),
          isNew ? h(Pill, { tone: 'warn' }, L('新词', 'New')) : h(Pill, { tone: 'ok' }, L('到期复习', 'Due')),
          isSuggested ? h(Pill, { tone: 'brand', title: L('从 CET-6 词库为你推荐，评分后自动加入生词本', 'Suggested from the CET-6 dictionary; grading adds it to your notebook') }, L('词库推荐', 'Suggested')) : null,
          h(Pill, {
            tone: graded.length === 0
              ? 'brand'
              : reviewAccuracy >= 80 ? 'ok' : reviewAccuracy >= 60 ? 'warn' : 'bad',
          }, graded.length > 0
            ? L(`正确 ${reviewCorrect} / ${graded.length}`, `Correct ${reviewCorrect} / ${graded.length}`)
            : L('正确率 —', 'Accuracy —')),
        ),
        h('span', { className: 'ec-tiny ec-faint' }, L('空格翻面 · 数字键 1-4 评分', 'Space flips · 1-4 grades')),
      ),
      h(ProgressBar, { value: reviewIndex, total: queue.length, style: { marginBottom: 12 } }),
      h('div', { className: 'ec-flip-card ec-vocab-flip', onClick: flipCard },
        h('div', { className: 'ec-flip-inner', 'data-flipped': flipped ? 'true' : 'false' },
          h('div', { className: 'ec-flip-face' },
            h('div', { style: { textAlign: 'center', width: '100%' } },
              h('div', { className: 'ec-vocab-word-row' },
                h('div', { className: 'ec-vocab-word' }, word),
                h('button', {
                  type: 'button',
                  className: speakingWord ? 'ec-vocab-speak is-speaking' : 'ec-vocab-speak',
                  title: L('朗读单词（P）', 'Pronounce (P)'),
                  'aria-label': L('朗读单词', 'Pronounce word'),
                  'aria-busy': speakingWord ? 'true' : 'false',
                  onClick: function speakFront(event) { event.stopPropagation(); speakText(word); },
                }, h(Icon, { name: speakingWord ? 'rotate' : 'volume', size: 16 })),
              ),
              phonetic
                ? h('div', { className: 'ec-vocab-phonetic', style: { marginTop: 2 } }, `/${phonetic}/`)
                : null,
            ),
            contextText
              ? h('div', { className: 'ec-small ec-muted', style: { marginTop: 14, textAlign: 'center', maxWidth: 560 } }, `“${contextText}”`)
              : null,
            h('div', { className: 'ec-vocab-front-hint' }, L('点击卡片或按空格翻面 · 按 P 朗读', 'Click / Space to flip · P to pronounce')),
          ),
          h('div', { className: 'ec-flip-face ec-flip-back ec-vocab-back' },
            h('div', { style: { width: '100%' } },
              h('div', { className: 'ec-row-between' },
                h('div', { className: 'ec-vocab-word-row' },
                  h('div', { className: 'ec-vocab-word', style: { fontSize: 17 } }, word),
                  h('button', {
                    type: 'button',
                    className: speakingWord ? 'ec-vocab-speak is-speaking' : 'ec-vocab-speak',
                    title: L('朗读单词（P）', 'Pronounce (P)'),
                    'aria-label': L('朗读单词', 'Pronounce word'),
                    'aria-busy': speakingWord ? 'true' : 'false',
                    onClick: function speakBack(event) { event.stopPropagation(); speakText(word); },
                  }, h(Icon, { name: speakingWord ? 'rotate' : 'volume', size: 16 })),
                ),
                phonetic ? h('span', { className: 'ec-vocab-phonetic' }, `/${phonetic}/`) : null,
              ),
              translationLines.length > 0
                ? h('div', { style: { marginTop: 8 } }, translationLines.map(function renderLine(line, index) {
                  return h('div', { key: index, className: 'ec-vocab-trans-line' }, line);
                }))
                : h('div', { className: 'ec-small ec-muted', style: { marginTop: 8 } },
                  L('词库里没有收录这个单词的释义。', 'No dictionary entry for this word.'),
                ),
              definitionLines.length > 0
                ? h('div', { className: 'ec-small ec-muted', style: { marginTop: 10 } }, definitionLines.map(function renderDef(line, index) {
                  return h('div', { key: index, style: { marginBottom: 3 } }, line);
                }))
                : null,
              pos || collins > 0
                ? h('div', { className: 'ec-row', style: { marginTop: 10, gap: 8 } },
                  pos ? h('span', { className: 'ec-tiny ec-faint' }, pos) : null,
                  VocabStars(collins),
                )
                : null,
              contextTranslation
                ? h('div', { className: 'ec-small', style: { marginTop: 10 } },
                  h('span', { className: 'ec-faint' }, L('语境释义：', 'Context: ')),
                  contextTranslation,
                )
                : null,
              source
                ? h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 6 } }, `${L('来源：', 'Source: ')}${source}`)
                : null,
              translationLines.length > 0
                ? h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 10 } }, L('点击卡片或按空格翻回正面', 'Click the card or press Space to flip back'))
                : null,
            ),
          ),
        ),
      ),
      h('div', { className: 'ec-vocab-grade-row' }, VocabGrades.map(function renderGrade(option) {
        const label = L(option.zh, option.en);
        return h('button', {
          key: option.grade,
          type: 'button',
          className: 'ec-vocab-grade-btn',
          disabled: grading || !flipped,
          title: `${label} · ${option.key}`,
          style: { borderColor: `color-mix(in srgb, ${option.tone} 45%, transparent)` },
          onClick: function gradeClick() { submitGrade(option.grade); },
        },
          h('span', { style: { color: option.tone } }, label),
          h('span', { className: 'ec-vocab-kbd' }, `${L('键', 'key')} ${option.key}`),
        );
      })),
      !flipped
        ? h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 8, textAlign: 'center' } },
          L('先翻面看释义，再评分', 'Flip to see the answer before grading'),
        )
        : null,
    );
  }

  function renderReviewEmpty() {
    const dueHint = stats ? Number(stats.dueNow) || 0 : 0;
    const suggestionCount = Number(
      stats && stats.availableNew !== undefined && stats.availableNew !== null
        ? stats.availableNew
        : stats && stats.newCount,
    ) || 0;
    // 旧版宿主（20:09 重启前）的 stats 没有 availableNew 字段，词库推荐不会下发。
    const suggestionsReady = Boolean(stats && stats.availableNew !== undefined && stats.availableNew !== null);
    return h(Card, { title: L('复习 / 背新词', 'Review / Learn new words') },
      h(Empty, {
        icon: 'check',
        title: suggestionsReady && suggestionCount > 0
          ? L('复习队列已清空，可以背新词了', 'Review queue is clear — time for new words')
          : L('暂无待复习的单词', 'No cards due'),
        desc: suggestionsReady && suggestionCount > 0
          ? L(`词典里还有 ${suggestionCount} 个 CET-6 推荐词等你学习。`, `${suggestionCount} recommended CET-6 words are waiting for you.`)
          : L('到期复习已经清空。可以先背新词，或者去词库挑词加入生词本。', 'All caught up. Learn new words, or add some from the dictionary.'),
        action: h('div', { className: 'ec-row', style: { justifyContent: 'center' } },
          suggestionsReady && suggestionCount > 0
            ? h(Btn, { variant: 'primary', icon: 'plus', onClick: restartSession }, L(`背新词 · ${suggestionCount}`, `Learn new words · ${suggestionCount}`))
            : null,
          h(Btn, { variant: suggestionsReady && suggestionCount > 0 ? 'outline' : 'primary', icon: 'search', onClick: function goLookup() { setMode('lookup'); } }, L('去查词', 'Look up')),
          h(Btn, { icon: 'list', onClick: function goBook() { setMode('book'); } }, L('生词本', 'Wordbook')),
          h(Btn, { icon: 'refresh', onClick: queueRequest.reload }, L('刷新队列', 'Refresh')),
        ),
      }),
      !suggestionsReady
        ? h('div', {
          style: {
            marginTop: 12,
            padding: '12px 14px',
            borderRadius: 10,
            border: '1px dashed color-mix(in srgb, var(--ec-warn) 45%, transparent)',
            background: 'color-mix(in srgb, var(--ec-warn) 6%, transparent)',
          },
        },
          h('div', { className: 'ec-small', style: { color: 'var(--ec-warn)', marginBottom: 8 } },
            L('当前后端是旧版本，还不能从词库按词频推荐新词；重启一次 dsh web 后会自动启用。先用内置 CET-6 词表开始背吧：', 'The running backend is an older build, so frequency-ranked suggestions are not available yet. Restart dsh web to enable them. Meanwhile you can start with the built-in CET-6 list:')),
          h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 6, marginBottom: 10 } },
            offlineBatch.slice(0, 6).map(function renderOfflineWord(item) {
              return h('div', { key: item[0], style: { padding: '6px 8px', borderRadius: 8, background: 'var(--ec-surface-2)' } },
                h('div', { className: 'ec-mono', style: { fontWeight: 640, fontSize: 13 } }, item[0]),
                h('div', { className: 'ec-tiny ec-muted' }, item[2]),
              );
            }),
          ),
          h('div', { className: 'ec-row', style: { justifyContent: 'center' } },
            h(Btn, { variant: 'primary', icon: 'plus', disabled: offlineBusy, onClick: startOfflineBatch }, offlineBusy ? L('正在加入…', 'Adding…') : L('背这批内置词 · 12', 'Learn these 12 words')),
            h(Btn, { icon: 'rotate', disabled: offlineBusy, onClick: function nextOfflineBatch() { setOfflineOffset(function next(prev) { return prev + 12; }); } }, L('换一批', 'Another batch')),
          ),
        )
        : (suggestionCount > 0
          ? h('div', { className: 'ec-small ec-muted', style: { textAlign: 'center', marginTop: 8 } },
            L(`每次背词会从 CET-6 词库按词频推荐词汇，评分后自动加入生词本。`, 'Each session recommends words from the CET-6 dictionary by frequency; grading adds them to your wordbook.'))
          : null),
      dueHint > 0
        ? h('div', { className: 'ec-small ec-muted', style: { textAlign: 'center', marginTop: 8 } },
          L(`统计显示还有 ${dueHint} 个到期词，可刷新队列再试。`, `Stats show ${dueHint} due words — refresh the queue to retry.`),
        )
        : null,
    );
  }

  function renderReviewDone() {
    const todayReviews = stats && stats.today ? Number(stats.today.reviews) || 0 : 0;
    const suggestedLeft = Number(
      stats && stats.availableNew !== undefined && stats.availableNew !== null
        ? stats.availableNew
        : stats && stats.newCount,
    ) || 0;
    const accuracyTone = reviewAccuracy >= 80 ? 'ok' : reviewAccuracy >= 60 ? 'warn' : 'bad';
    return h(Card, { title: L('本组完成', 'Session complete') },
      h('div', { className: 'ec-row', style: { gap: 22, rowGap: 10, marginBottom: 12 } },
        h(Stat, { label: L('本次复习', 'Reviewed'), value: String(graded.length) }),
        h(Stat, { label: L('正确率', 'Accuracy'), value: `${reviewAccuracy}%`, tone: accuracyTone }),
        h(Stat, { label: L('剩余待复习', 'Remaining due'), value: String(remainingDue) }),
        h(Stat, { label: L('今日累计复习', 'Reviews today'), value: String(todayReviews) }),
      ),
      h(ProgressBar, { value: reviewCorrect, total: Math.max(1, graded.length), tone: 'ok' }),
      h('div', { className: 'ec-row', style: { marginTop: 14 } },
        suggestedLeft > 0
          ? h(Btn, { variant: 'primary', icon: 'plus', onClick: restartSession }, L(`再背一批新词 · ${suggestedLeft}`, `More new words · ${suggestedLeft}`))
          : null,
        h(Btn, { variant: suggestedLeft > 0 ? 'outline' : 'primary', icon: 'rotate', onClick: restartSession }, L('再练一组', 'Practice another set')),
        !(stats && stats.availableNew !== undefined && stats.availableNew !== null)
          ? h(Btn, { icon: 'plus', disabled: offlineBusy, onClick: startOfflineBatch }, offlineBusy ? L('正在加入…', 'Adding…') : L('背内置新词 · 12', 'Learn 12 built-in words'))
          : null,
        h(Btn, { icon: 'search', onClick: function goLookupAgain() { setMode('lookup'); } }, L('去查词', 'Look up')),
        h(Btn, { icon: 'list', onClick: function goBookAgain() { setMode('book'); } }, L('生词本', 'Wordbook')),
      ),
    );
  }

  function renderReviewSection() {
    if (queueRequest.loading && !queueRequest.data) {
      return h(Loading, { label: L('正在加载复习队列…', 'Loading review queue…'), rows: 3 });
    }
    if (queueRequest.error) {
      return h(ErrorNotice, { error: queueRequest.error, onRetry: queueRequest.reload });
    }
    if (queue.length === 0) return renderReviewEmpty();
    if (!currentCard) return renderReviewDone();
    return renderReviewCard(currentCard);
  }

  // ---- spelling render ---------------------------------------------------
  function renderSpellChar(row, keyPrefix) {
    const missing = !row.typed;
    const extra = Boolean(row.typed) && row.extra;
    const className = missing
      ? 'ec-vocab-spell-char is-missing'
      : extra
        ? 'ec-vocab-spell-char is-extra'
        : 'ec-vocab-spell-char';
    return h('span', {
      key: `${keyPrefix}-${row.index}`,
      className: className,
      'data-ok': row.ok ? 'true' : 'false',
      'aria-hidden': 'true',
    }, missing ? '\u00b7' : row.typed);
  }

  /** Correct letters, with mismatching positions flagged for the review pass. */
  function renderSpellTarget(word, typed) {
    const attempt = String(typed || '');
    const goal = String(word || '');
    // Nothing typed: show the answer plainly instead of flagging every letter.
    if (!attempt) return [h('span', { key: 'spell-target-whole', 'data-ok': 'true' }, goal)];
    const nodes = [];
    for (let index = 0; index < goal.length; index += 1) {
      const typedChar = index < attempt.length ? attempt.charAt(index) : '';
      const ok = Boolean(typedChar) && typedChar.toLowerCase() === goal.charAt(index).toLowerCase();
      nodes.push(h('span', {
        key: `spell-target-${index}`,
        'data-ok': ok ? 'true' : 'false',
        // Presentation only: lets CSS keep "not typed yet" quieter than a
        // real mismatch without touching the comparison above.
        'data-typed': typedChar ? 'true' : 'false',
      }, goal.charAt(index)));
    }
    return nodes;
  }

  /** Render a context sentence with every blanked answer shown as an underline. */
  function renderSpellCloze(text) {
    const parts = String(text || '').split('____');
    const nodes = [];
    parts.forEach(function pushClozePart(part, index) {
      if (index > 0) {
        nodes.push(h('span', {
          key: `spell-blank-${index}`,
          className: 'ec-vocab-spell-blank',
          'aria-label': L('挖空', 'blank'),
        }, '\u00a0'));
      }
      if (part) nodes.push(h('span', { key: `spell-text-${index}` }, part));
    });
    return nodes;
  }

  function renderSpellCard(card) {
    if (!card) return null;
    const entry = VocabEntryOf(card) || {};
    const word = VocabWordOf(card);
    const phonetic = entry.phonetic ? String(entry.phonetic) : '';
    const translationLine = VocabFirstLine(entry.translation);
    const contextText = card.context ? String(card.context) : '';
    // Only show context when the target really was blanked out; otherwise the
    // sentence itself would spell out the answer.
    const clozeText = VocabSpellCloze(contextText, word);
    const isNew = Boolean(card.isNew);
    const suggestion = spellSuggest;
    let suggestionOption = null;
    if (suggestion && suggestion.grade) {
      suggestionOption = VocabGrades.filter(function sameGrade(option) {
        return option.grade === suggestion.grade;
      })[0] || null;
    }
    const typed = String(spellInput);
    const rows = VocabSpellChars(typed, word);
    const showJudged = spellJudged;
    const showLive = spellLive && typed.length > 0 && !showJudged;
    const inputTone = !showJudged
      ? undefined
      : !suggestion || suggestion.empty
        ? 'bad'
        : suggestion.distance === 0 ? 'ok' : suggestion.distance === 1 ? 'warn' : 'bad';
    const accuracyTone = spellAccuracy >= 80 ? 'ok' : spellAccuracy >= 60 ? 'warn' : 'bad';
    let verdictTone = 'warn';
    let verdictText = '';
    if (suggestion) {
      if (suggestion.empty) {
        verdictTone = 'bad';
        verdictText = L('没有输入', 'Nothing typed');
      } else if (suggestion.distance === 0) {
        verdictTone = 'ok';
        verdictText = L('拼写完全正确', 'Spelling is exactly right');
      } else if (suggestion.distance === 1) {
        verdictTone = 'warn';
        verdictText = L('只差 1 个字符', 'One character off');
      } else {
        verdictTone = 'bad';
        verdictText = L(`差 ${suggestion.distance} 个字符`, `${suggestion.distance} characters off`);
      }
    }
    const promptNode = h('div', { className: 'ec-vocab-spell-prompt-row' },
      h('button', {
        type: 'button',
        className: speakingWord ? 'ec-vocab-spell-speak is-speaking' : 'ec-vocab-spell-speak',
        title: L('再听一遍', 'Play it again'),
        'aria-label': L('朗读要拼写的单词', 'Play the word to spell'),
        'aria-busy': speakingWord ? 'true' : 'false',
        onClick: function spellSpeak() { speakText(word); },
      }, h(Icon, { name: speakingWord ? 'rotate' : 'volume', size: 20 })),
      h('div', { style: { minWidth: 0, flex: '1 1 auto' } },
        h('div', { className: 'ec-vocab-spell-prompt' },
          translationLine || L('词库里没有收录这个单词的释义，可以听发音拼写。', 'No dictionary entry — listen and spell.')),
        phonetic
          ? h('div', { className: 'ec-vocab-phonetic', style: { marginTop: 3 } }, `/${phonetic}/`)
          : null,
      ),
    );
    const inputNode = h('input', {
      ref: spellInputRef,
      className: 'ec-input ec-vocab-spell-input',
      type: 'text',
      value: typed,
      placeholder: L('听发音，按顺序拼写这个单词…', 'Listen and type the word…'),
      autoFocus: true,
      autoComplete: 'off',
      autoCorrect: 'off',
      autoCapitalize: 'off',
      spellCheck: false,
      readOnly: showJudged,
      'data-verdict': inputTone,
      'aria-label': L('拼写输入框', 'Spelling input'),
      onChange: function onSpellInput(event) {
        if (spellJudged) return;
        setSpellInput(event.target.value);
      },
      onKeyDown: handleSpellKeyDown,
    });
    const liveCharsNode = showLive
      ? h('div', { className: 'ec-vocab-spell-chars', 'aria-hidden': 'true' },
        rows.slice(0, typed.length).map(function liveChar(row) {
          return renderSpellChar(row, 'live');
        }),
        h('span', { key: 'spell-caret', className: 'ec-vocab-spell-caret' }),
      )
      : null;
    const judgedCharsNode = showJudged
      ? h('div', { className: 'ec-vocab-spell-chars', 'aria-hidden': 'true' },
        rows.map(function judgedChar(row) { return renderSpellChar(row, 'judged'); }))
      : null;
    const answerNode = showJudged
      ? h('div', { className: 'ec-vocab-spell-answer' },
        h('span', { className: 'ec-tiny ec-faint' }, L('正确拼写', 'Correct spelling')),
        h('span', {
          className: 'ec-vocab-spell-target',
          'aria-label': L(`正确拼写：${word}`, `Correct spelling: ${word}`),
        }, renderSpellTarget(word, typed)),
      )
      : null;
    const verdictNode = showJudged
      ? h('div', { className: 'ec-vocab-spell-verdict', 'data-tone': verdictTone, 'aria-live': 'polite' },
        h(Icon, { name: verdictTone === 'ok' ? 'check' : 'alert', size: 15 }),
        h('span', null, verdictText),
        suggestionOption
          ? h('span', { className: 'ec-vocab-spell-suggest' },
            `${L('建议评分', 'Suggested')}：${L(suggestionOption.zh, suggestionOption.en)}`)
          : null,
      )
      : null;
    const togglesNode = h('div', { className: 'ec-vocab-spell-toggles' },
      h('div', { className: 'ec-vocab-spell-toggle', 'data-disabled': spellStrict ? 'true' : 'false' },
        h(Toggle, {
          checked: spellLive,
          disabled: spellStrict,
          ariaLabel: L('即时校对', 'Live check'),
          title: L('即时校对：边输入边标出与目标词不一致的字符', 'Live check: mark mismatching characters as you type'),
          onChange: changeSpellInstant,
        }),
        h('span', null, L('即时校对', 'Live check')),
      ),
      h('div', { className: 'ec-vocab-spell-toggle', 'data-disabled': 'false' },
        h(Toggle, {
          checked: spellStrict,
          ariaLabel: L('严格模式', 'Strict mode'),
          title: L('严格模式：关闭即时提示，判定后才显示差异', 'Strict mode: no hints until you check the answer'),
          onChange: changeSpellStrict,
        }),
        h('span', null, L('严格模式', 'Strict mode')),
      ),
      h('span', { className: 'ec-vocab-spell-hint', style: { marginTop: 0 } },
        spellStrict
          ? L('严格模式：不显示即时提示，判定后才显示差异。', 'Strict mode: hints hidden until you check.')
        : L('即时校对默认开启；严格模式会关闭边输入边提示。', 'Live check is on by default; strict mode turns the typing hints off.')),
    );
    // Mouse/touch path for checking (Enter works too): soft keyboards do not
    // always emit Enter, and the grade buttons stay locked until you check.
    const actionNode = h('div', { className: 'ec-row', style: { marginTop: 10 } },
      showJudged
        ? h(Btn, { size: 'sm', icon: 'rotate', onClick: resetSpellAttempt }, L('重写一遍', 'Try again'))
        : h(Btn, {
          variant: 'primary',
          size: 'sm',
          icon: 'check',
          disabled: spellGrading,
          onClick: judgeSpell,
        }, L('检查拼写', 'Check spelling')),
    );
    const cardBody = word
      ? h('div', null,
        promptNode,
        clozeText
          ? h('div', { className: 'ec-vocab-spell-context' },
            h('span', { className: 'ec-tiny ec-faint' }, L('语境：', 'Context: ')),
            renderSpellCloze(clozeText))
          : null,
        inputNode,
        liveCharsNode,
        judgedCharsNode,
        answerNode,
        verdictNode,
        togglesNode,
        actionNode,
      )
      : h(Empty, {
        icon: 'info',
        title: L('这张卡没有可拼写的词形', 'This card has no word to spell'),
        desc: L('可以直接跳到下一张。', 'Skip to the next card.'),
        action: h(Btn, {
          size: 'sm',
          icon: 'arrow-right',
          onClick: function skipUnspellableCard() {
            setSpellIndex(function advance(index) { return index + 1; });
            resetSpellAttempt();
          },
        }, L('跳过', 'Skip')),
      });
    return h('div', { className: 'ec-vocab-stage' },
      h('div', { className: 'ec-row-between', style: { marginBottom: 10 } },
        h('div', { className: 'ec-row', style: { gap: 6 } },
          h(Pill, { tone: 'brand' }, `${L('进度', 'Progress')} ${spellIndex + 1} / ${queue.length}`),
          isNew ? h(Pill, { tone: 'warn' }, L('新词', 'New')) : h(Pill, { tone: 'ok' }, L('到期复习', 'Due')),
          h(Pill, {
            tone: spellGraded.length === 0 ? 'brand' : accuracyTone,
            title: spellGraded.length > 0
              ? L(`拼对 ${spellCorrectCount} / ${spellGraded.length}`, `Correct ${spellCorrectCount} / ${spellGraded.length}`)
              : undefined,
          },
            spellGraded.length > 0
              ? L(`正确率 ${spellAccuracy}%`, `Accuracy ${spellAccuracy}%`)
              : L('正确率 —', 'Accuracy —')),
        ),
        h('span', { className: 'ec-tiny ec-faint' }, L('回车判定 · 判定后再按回车按建议评分', 'Enter checks · Enter again grades')),
      ),
      h(ProgressBar, { value: spellIndex, total: Math.max(1, queue.length), style: { marginBottom: 12 } }),
      h(Card, { className: 'ec-vocab-spell-card' }, cardBody),
      h('div', { className: 'ec-vocab-grade-row' }, VocabGrades.map(function renderSpellGrade(option) {
        const label = L(option.zh, option.en);
        const suggested = Boolean(suggestionOption && suggestionOption.grade === option.grade);
        return h('button', {
          key: option.grade,
          type: 'button',
          className: 'ec-vocab-grade-btn ec-vocab-spell-grade-btn',
          'data-suggested': suggested ? 'true' : 'false',
          disabled: spellGrading || !showJudged,
          title: `${label} · ${option.key}`,
          style: { borderColor: `color-mix(in srgb, ${option.tone} 45%, transparent)` },
          onClick: function spellGradeClick() { submitSpellGrade(option.grade); },
        },
          h('span', { style: { color: option.tone } }, label),
          h('span', { className: 'ec-vocab-kbd' },
            suggested ? L('建议', 'suggested') : `${L('键', 'key')} ${option.key}`),
        );
      })),
      !showJudged
        ? h('div', { className: 'ec-vocab-spell-hint', style: { textAlign: 'center' } },
          L('写完整再按回车；判定后按回车提交建议评分，数字键 1-4 可改判。', 'Type the word and press Enter; after checking, Enter accepts the suggested grade and 1-4 override it.'))
        : null,
    );
  }

  function renderSpellDone() {
    const total = spellGraded.length;
    const accuracyTone = spellAccuracy >= 80 ? 'ok' : spellAccuracy >= 60 ? 'warn' : 'bad';
    const pending = Math.max(0, queue.length - spellIndex);
    return h(Card, { title: L('拼写练习完成', 'Spelling practice complete') },
      h('div', { className: 'ec-row', style: { gap: 22, rowGap: 10, marginBottom: 12 } },
        h(Stat, { label: L('本次拼写', 'Spelled'), value: String(total) }),
        h(Stat, { label: L('完全拼对', 'Exact'), value: String(spellCorrectCount), tone: 'ok' }),
        h(Stat, { label: L('正确率', 'Accuracy'), value: `${spellAccuracy}%`, tone: accuracyTone }),
        h(Stat, { label: L('队列剩余', 'Left in queue'), value: String(pending) }),
      ),
      h(ProgressBar, { value: spellCorrectCount, total: Math.max(1, total), tone: 'ok' }),
      h('div', { className: 'ec-row', style: { marginTop: 14 } },
        h(Btn, { variant: 'primary', icon: 'rotate', onClick: restartSpellSession }, L('再练一组', 'Practice another set')),
        h(Btn, { icon: 'refresh', onClick: queueRequest.reload }, L('刷新队列', 'Refresh queue')),
        h(Btn, { icon: 'eye', onClick: function spellToReview() { setMode('review'); } }, L('去复习', 'Review')),
        h(Btn, { icon: 'search', onClick: function spellToLookup() { setMode('lookup'); } }, L('去查词', 'Look up')),
      ),
    );
  }

  function renderSpellEmpty() {
    return h(Card, { title: L('拼写 / 听写', 'Spelling / dictation') },
      h(Empty, {
        icon: 'check',
        title: L('复习队列为空', 'The review queue is empty'),
        desc: L('听写练习用的是同一个复习队列。先去背几张卡片，再回来做听写。', 'Dictation reuses the review queue. Learn a few cards first, then come back.'),
        action: h('div', { className: 'ec-row', style: { justifyContent: 'center' } },
          h(Btn, { variant: 'primary', icon: 'refresh', onClick: queueRequest.reload }, L('刷新队列', 'Refresh')),
          h(Btn, { icon: 'rotate', onClick: function emptySpellToReview() { setMode('review'); } }, L('去复习', 'Review')),
          h(Btn, { icon: 'search', onClick: function emptySpellToLookup() { setMode('lookup'); } }, L('去查词', 'Look up')),
        ),
      }),
    );
  }

  function renderSpellSection() {
    if (queueRequest.loading && !queueRequest.data) {
      return h(Loading, { label: L('正在加载听写队列…', 'Loading dictation queue…'), rows: 3 });
    }
    if (queueRequest.error) {
      return h(ErrorNotice, { error: queueRequest.error, onRetry: queueRequest.reload });
    }
    if (queue.length === 0) return renderSpellEmpty();
    if (!spellCard) return renderSpellDone();
    return renderSpellCard(spellCard);
  }

  function renderLookupResultRow(item, index) {
    const entry = item || {};
    const word = String(entry.word || '');
    const translation = VocabFirstLine(entry.translation);
    const inBook = Boolean(entry.inBook);
    const aiBusy = aiLoadingWord === word;
    return h('div', { key: word || index, className: 'ec-vocab-line-item' },
      h('div', { className: 'ec-vocab-row-main' },
        h('div', { className: 'ec-row', style: { gap: 8 } },
          h('span', { className: 'ec-vocab-word', style: { fontSize: 17 } }, word),
          entry.phonetic ? h('span', { className: 'ec-vocab-phonetic' }, `/${entry.phonetic}/`) : null,
          inBook ? h(Pill, { tone: 'ok' }, L('已在生词本', 'In wordbook')) : null,
        ),
        translation ? h('div', { className: 'ec-vocab-trans' }, translation) : null,
        h('div', { className: 'ec-row', style: { gap: 4, marginTop: 6 } }, VocabEntryPills(entry)),
      ),
      h('div', { className: 'ec-vocab-row-actions' },
        h(Btn, {
          size: 'sm',
          variant: 'primary',
          icon: 'plus',
          disabled: inBook || adding,
          onClick: function addClick() { openAdd(entry); },
        }, inBook ? L('已加入', 'Added') : L('加入', 'Add')),
        h(Btn, {
          size: 'sm',
          icon: 'volume',
          title: L('朗读', 'Speak'),
          onClick: function speakClick() { speakText(word); },
        }),
        h(Btn, {
          size: 'sm',
          icon: 'sparkles',
          title: aiAvailable ? L('AI 详解', 'AI details') : L('在 DSH 设置里配置默认模型后可用', 'Configure a default model in DSH'),
          disabled: !aiAvailable || aiBusy,
          onClick: function aiClick() { openAiDetail(word); },
        }),
      ),
    );
  }

  function renderSearchResults() {
    if (searchRequest.loading) {
      return h(Loading, { label: L('搜索中…', 'Searching…'), rows: 3 });
    }
    if (searchRequest.error) {
      return h(ErrorNotice, { error: searchRequest.error, onRetry: searchRequest.reload });
    }
    const data = searchRequest.data;
    const results = data && Array.isArray(data.results) ? data.results : [];
    if (results.length === 0) {
      return h(Card, null, h(Empty, {
        icon: 'search',
        title: L('没有找到匹配的单词', 'No matching word'),
        desc: L('检查拼写，或试试更短的词根。', 'Check the spelling, or try a shorter stem.'),
      }));
    }
    return h(Card, {
      title: L(`找到 ${results.length} 个结果`, `${results.length} result(s)`),
      subtitle: data && data.query ? L(`查询：${data.query}`, `Query: ${data.query}`) : undefined,
    },
      h('div', null, results.map(renderLookupResultRow)),
    );
  }

  function renderLookupHome() {
    const dueNow = stats ? Number(stats.dueNow) || 0 : 0;
    const totalWords = stats ? Number(stats.totalWords) || 0 : 0;
    const mastered = stats ? Number(stats.masteredCount) || 0 : 0;
    const todayReviews = stats && stats.today ? Number(stats.today.reviews) || 0 : 0;
    const recentItems = recentRequest.data && Array.isArray(recentRequest.data.items)
      ? recentRequest.data.items
      : [];
    return h('div', null,
      h(Card, { title: L('词汇概览', 'Vocabulary overview'), style: { marginBottom: 12 } },
        h('div', { className: 'ec-row', style: { gap: 22, rowGap: 10, marginBottom: 10 } },
          h(Stat, { label: L('生词本', 'Wordbook'), value: String(totalWords) }),
          h(Stat, { label: L('待复习', 'Due now'), value: String(dueNow), tone: dueNow > 0 ? 'warn' : undefined }),
          h(Stat, { label: L('已掌握', 'Mastered'), value: String(mastered), tone: 'ok' }),
          h(Stat, { label: L('今日复习', 'Reviews today'), value: String(todayReviews) }),
        ),
        h('div', { className: 'ec-row' },
          dueNow > 0
            ? h(Btn, {
              variant: 'primary',
              icon: 'rotate',
              onClick: function startReviewNow() { setMode('review'); },
            }, L(`开始复习 · ${dueNow}`, `Review · ${dueNow}`))
            : null,
          h(Btn, {
            variant: dueNow > 0 ? 'outline' : 'primary',
            icon: 'list',
            onClick: function openBook() { setMode('book'); },
          }, L('打开生词本', 'Open wordbook')),
        ),
      ),
      h(Card, {
        title: L('最近加入的生词', 'Recently added'),
        right: h(Btn, {
          size: 'sm',
          variant: 'ghost',
          icon: 'list',
          onClick: function openBookAll() { setMode('book'); },
        }, L('全部', 'All')),
      },
        recentRequest.loading && !recentRequest.data
          ? h(Loading, { rows: 3 })
          : recentRequest.error
            ? h(ErrorNotice, { error: recentRequest.error, onRetry: recentRequest.reload })
            : recentItems.length === 0
              ? h(Empty, {
                icon: 'book',
                title: L('生词本还是空的', 'Your wordbook is empty'),
                desc: L('搜索并加入生词，之后就能开始复习。', 'Search for words and add them, then start reviewing.'),
              })
              : h('div', null, recentItems.map(function renderRecent(item, index) {
                const entry = VocabEntryOf(item) || {};
                const word = VocabWordOf(item);
                return h('div', { key: word || index, className: 'ec-vocab-line-item' },
                  h('div', { className: 'ec-vocab-row-main' },
                    h('div', { className: 'ec-row', style: { gap: 6 } },
                      h('span', { className: 'ec-vocab-word', style: { fontSize: 16 } }, word),
                      VocabStatePill(item, Date.now()),
                    ),
                    h('div', { className: 'ec-vocab-trans' },
                      VocabFirstLine(entry.translation) || L('暂无释义', 'No definition'),
                    ),
                  ),
                  h('div', { className: 'ec-vocab-row-actions' },
                    h(Btn, {
                      size: 'sm',
                      icon: 'volume',
                      title: L('朗读', 'Speak'),
                      onClick: function recentSpeak() { speakText(word); },
                    }),
                  ),
                );
              })),
      ),
    );
  }

  function renderBookList() {
    if (bookRequest.loading && !bookRequest.data) {
      return h(Loading, { label: L('加载生词本…', 'Loading wordbook…'), rows: 4 });
    }
    if (bookRequest.error) {
      return h(ErrorNotice, { error: bookRequest.error, onRetry: bookRequest.reload });
    }
    if (bookItems.length === 0) {
      const isFiltered = bookState !== 'all' || Boolean(bookQuery) || bookTag !== 'all';
      return h(Empty, {
        icon: bookTotal === 0 ? 'book' : 'search',
        title: bookTotal === 0
          ? L('生词本还是空的', 'Your wordbook is empty')
          : L('没有符合条件的单词', 'No matching words'),
        desc: bookTotal === 0
          ? L('先去“查词”搜索单词并加入生词本。', 'Use "Look up" to search words and add them.')
          : L('可以调整筛选条件或翻页。', 'Adjust the filters or change the page.'),
        action: bookTotal === 0
          ? h(Btn, {
            variant: 'primary',
            icon: 'search',
            onClick: function goLookupFromBook() { setMode('lookup'); },
          }, L('去查词', 'Look up'))
          : (isFiltered
            ? h(Btn, { icon: 'rotate', onClick: clearBookFilters }, L('清除筛选', 'Clear filters'))
            : null),
      });
    }
    const nowMs = Date.now();
    return h('div', null, bookItems.map(function renderBookRow(item, index) {
      const entry = VocabEntryOf(item) || {};
      const srs = VocabSrsOf(item);
      const word = VocabWordOf(item);
      const resetting = Boolean(resettingWord) && resettingWord === word;
      return h('div', { key: word || index, className: 'ec-vocab-book-row' },
        h('div', { className: 'ec-vocab-row-main' },
          h('div', { className: 'ec-row', style: { gap: 6 } },
            h('span', { className: 'ec-vocab-word', style: { fontSize: 16 } }, word),
            entry.phonetic ? h('span', { className: 'ec-vocab-phonetic' }, `/${entry.phonetic}/`) : null,
            VocabStatePill(item, nowMs),
            srs && srs.due
              ? h('span', { className: 'ec-tiny ec-faint' }, `${L('到期', 'Due')} ${fmtDate(srs.due)}`)
              : null,
          ),
          h('div', { className: 'ec-vocab-trans' },
            VocabFirstLine(entry.translation) || L('暂无释义', 'No definition'),
          ),
          h('div', { className: 'ec-row', style: { gap: 4, marginTop: 4 } }, VocabEntryPills(entry)),
        ),
        h('div', { className: 'ec-vocab-row-actions' },
          h(Btn, {
            size: 'sm',
            icon: 'volume',
            title: L('朗读', 'Speak'),
            onClick: function bookSpeak() { speakText(word); },
          }),
          h(Btn, {
            size: 'sm',
            icon: 'sparkles',
            title: aiAvailable
              ? L('AI 详解', 'AI details')
              : L('在 DSH 设置里配置默认模型后可用', 'Configure a default model in DSH'),
            disabled: !aiAvailable || Boolean(aiLoadingWord),
            onClick: function bookAi() { openAiDetail(word); },
          }),
          h(Btn, {
            size: 'sm',
            icon: 'rotate',
            title: L('重置 SRS 复习进度', 'Reset SRS progress'),
            disabled: resetting,
            onClick: function bookReset() { resetSrs(item); },
          }),
          h(Btn, {
            size: 'sm',
            variant: 'danger',
            icon: 'trash',
            title: L('移出生词本', 'Remove from wordbook'),
            disabled: deleting,
            onClick: function bookDelete() { setDeleteTarget(item); },
          }),
        ),
      );
    }));
  }

  function renderBookSection() {
    const tagOptions = [
      { value: 'all', label: L('全部', 'All') },
      { value: 'cet4', label: 'CET4' },
      { value: 'cet6', label: 'CET6' },
    ];
    const stateOptions = VocabStateFilters.map(function toOption(item) {
      return { value: item.value, label: L(item.zh, item.en) };
    });
    return h('div', null,
      h(Card, {
        title: L('生词本', 'Wordbook'),
        subtitle: L(`共 ${bookTotal} 个单词`, `${bookTotal} word(s)`),
        right: h(Btn, {
          size: 'sm',
          variant: 'ghost',
          icon: 'refresh',
          disabled: bookRequest.loading,
          onClick: bookRequest.reload,
        }, L('刷新', 'Refresh')),
      },
        h('div', { className: 'ec-vocab-filters', style: { marginBottom: 10 } },
          h(Input, {
            value: bookQueryInput,
            onChange: setBookQueryInput,
            placeholder: L('在生词本中搜索…', 'Search your wordbook…'),
            style: { flex: '1 1 200px', minWidth: 140 },
          }),
          h(Segmented, { options: tagOptions, value: bookTag, onChange: changeBookTag, size: 'sm' }),
          h(Segmented, { options: stateOptions, value: bookState, onChange: changeBookState, size: 'sm' }),
        ),
        renderBookList(),
        h('div', { className: 'ec-vocab-pager' },
          h('span', { className: 'ec-tiny ec-muted' },
            `${L('共', 'Total')} ${bookTotal} ${L('条', 'item(s)')} · ${L('第', 'Page')} ${bookPage + 1}/${bookPageCount} ${L('页', '')}`.trim()
            + (bookState !== 'all'
              ? L(`（本页筛选后 ${bookItems.length} 条）`, ` (${bookItems.length} on this page after filter)`)
              : ''),
          ),
          h('div', { className: 'ec-row' },
            h(Btn, {
              size: 'sm',
              icon: 'arrow-left',
              disabled: bookPage <= 0 || bookRequest.loading,
              onClick: function prevPage() {
                setBookPage(function decrease(page) { return Math.max(0, page - 1); });
              },
            }, L('上一页', 'Prev')),
            h(Btn, {
              size: 'sm',
              icon: 'arrow-right',
              disabled: bookPage >= bookPageCount - 1 || bookRequest.loading,
              onClick: function nextPage() {
                setBookPage(function increase(page) { return page + 1; });
              },
            }, L('下一页', 'Next')),
          ),
        ),
      ),
    );
  }

  return h('div', null,
    h('div', {
      style: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        flexWrap: 'wrap',
        marginBottom: 12,
      },
    },
      h(Segmented, { options: modeOptions, value: mode, onChange: setMode }),
      h('div', { className: 'ec-row', style: { gap: 6 } },
        stats && Number(stats.dueNow) > 0
          ? h(Pill, { tone: 'warn' }, L(`待复习 ${Number(stats.dueNow)}`, `Due ${Number(stats.dueNow)}`))
          : h(Pill, { tone: 'ok' }, L('暂无到期复习', 'No reviews due')),
        h(Pill, null, L(`生词 ${stats ? Number(stats.totalWords) || 0 : 0}`, `Words ${stats ? Number(stats.totalWords) || 0 : 0}`)),
        h(AIBadge, { ai: ai }),
      ),
    ),
    mode === 'review' ? renderReviewSection() : null,
    mode === 'spell' ? renderSpellSection() : null,
    mode === 'lookup' ? h('div', null,
      h(Card, { style: { marginBottom: 12 } },
        h('div', { className: 'ec-vocab-search-row' },
          h(Input, {
            value: searchInput,
            onChange: setSearchInput,
            placeholder: L('输入英文单词，如 abandon', 'Type an English word, e.g. abandon'),
            onKeyDown: function searchKeyDown(event) {
              if (event.key === 'Enter') setQuery(searchInput.trim());
            },
          }),
          searchInput
            ? h(Btn, {
              size: 'sm',
              icon: 'x',
              onClick: function clearSearch() {
                setSearchInput('');
                setQuery('');
              },
            }, L('清空', 'Clear'))
            : null,
        ),
        query
          ? null
          : h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 6 } },
            L('输入后自动搜索（300ms 防抖），结果来自本地词库。', 'Searches automatically after a 300ms debounce; results come from the local dictionary.'),
          ),
      ),
      query ? renderSearchResults() : renderLookupHome(),
    ) : null,
    mode === 'book' ? renderBookSection() : null,

    // ---- add-to-wordbook modal ------------------------------------------
    addTarget
      ? h(Modal, {
        title: L('加入生词本', 'Add to wordbook'),
        subtitle: String(addTarget.word || ''),
        onClose: function closeAdd() {
          if (!adding) setAddTarget(null);
        },
        footer: [
          h(Btn, {
            key: 'cancel',
            onClick: function cancelAdd() { setAddTarget(null); },
            disabled: adding,
          }, L('取消', 'Cancel')),
          h(Btn, {
            key: 'ok',
            variant: 'primary',
            icon: 'plus',
            disabled: adding,
            onClick: confirmAdd,
          }, adding ? L('添加中…', 'Adding…') : L('加入生词本', 'Add')),
        ],
      },
        h(Field, {
          label: L('语境（可选）', 'Context (optional)'),
          hint: L('保存你遇见这个词的句子，复习卡片正面会显示语境。', 'Save the sentence where you met the word; it shows on the review card.'),
        },
          h(Textarea, {
            value: addContext,
            onChange: setAddContext,
            rows: 3,
            placeholder: L('例如：We should abandon the old plan.', 'e.g. We should abandon the old plan.'),
          }),
        ),
      )
      : null,

    // ---- AI word detail modal -------------------------------------------
    aiTarget
      ? h(VocabAiModal, {
        word: aiTarget.word,
        detail: aiTarget.detail,
        loading: Boolean(aiTarget.loading),
        error: aiTarget.error || '',
        cached: Boolean(aiTarget.cached),
        elapsedSeconds: aiTarget.loading && aiTarget.startedAt
          ? Math.max(0, Math.round(((aiClock instanceof Date ? aiClock.getTime() : Date.now()) - aiTarget.startedAt) / 1000))
          : 0,
        onRetry: function retryAi() { requestAiDetail(aiTarget.word, { force: true }); },
        onClose: function closeAi() {
          aiRequestSeqRef.current += 1; // discard a late response for this modal
          if (aiLoadingWord === aiTarget.word) setAiLoadingWord('');
          setAiTarget(null);
        },
      })
      : null,

    // ---- delete confirm modal -------------------------------------------
    deleteTarget
      ? h(Modal, {
        title: L('移出生词本', 'Remove from wordbook'),
        onClose: function closeDelete() {
          if (!deleting) setDeleteTarget(null);
        },
        footer: [
          h(Btn, {
            key: 'cancel',
            onClick: function cancelDelete() { setDeleteTarget(null); },
            disabled: deleting,
          }, L('取消', 'Cancel')),
          h(Btn, {
            key: 'ok',
            variant: 'danger',
            icon: 'trash',
            disabled: deleting,
            onClick: confirmDelete,
          }, deleting ? L('删除中…', 'Removing…') : L('删除', 'Remove')),
        ],
      },
        h('div', { className: 'ec-small' },
          L('确定要把这个单词从生词本删除吗？它的复习进度会一起删除。', 'Remove this word and its review progress from your wordbook?'),
        ),
        h('div', { className: 'ec-vocab-word', style: { marginTop: 8 } }, VocabWordOf(deleteTarget)),
      )
      : null,
  );
}
