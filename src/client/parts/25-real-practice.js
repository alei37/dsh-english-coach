// ===== real past-paper practice store (Host-backed) =====
// `state.json.realPractice` is the single source of truth for past-paper
// reading/listening/shadowing/intensive-read progress. localStorage keeps only
// UI preferences and unfinished drafts; legacy records are migrated once.

const REAL_PRACTICE_GROUPS = ['reading', 'listening', 'shadowing', 'intensiveRead'];

function RealPracticeEmptyState() {
  return { reading: {}, listening: {}, shadowing: {}, intensiveRead: {}, migratedAt: null };
}

function RealPracticeNormalize(raw) {
  const out = RealPracticeEmptyState();
  const source = raw && typeof raw === 'object' ? raw : {};
  REAL_PRACTICE_GROUPS.forEach(function copyGroup(name) {
    const group = source[name];
    if (group && typeof group === 'object' && !Array.isArray(group)) out[name] = group;
  });
  out.migratedAt = typeof source.migratedAt === 'string' ? source.migratedAt : null;
  return out;
}

let REAL_PRACTICE = RealPracticeEmptyState();

/** Replace the cache from `/bootstrap.realPractice` (idempotent, called on every load). */
function RealPracticeHydrate(raw) {
  REAL_PRACTICE = RealPracticeNormalize(raw);
  return REAL_PRACTICE;
}

function RealPracticeGet() {
  return REAL_PRACTICE;
}

function RealPracticeReadingHistory() {
  return REAL_PRACTICE.reading;
}

/** Listening history in the shape the views always used (score = best). */
function RealPracticeListeningHistory() {
  const out = {};
  Object.keys(REAL_PRACTICE.listening).forEach(function mapSession(id) {
    const record = REAL_PRACTICE.listening[id] || {};
    out[id] = Object.assign({}, record, {
      score: Number(record.best) || Number(record.score) || 0,
      at: Date.parse(record.at) || Date.parse(record.lastAt) || 0,
    });
  });
  return out;
}

function RealPracticeShadowingDone(scriptId) {
  const record = REAL_PRACTICE.shadowing[scriptId];
  const done = record && Array.isArray(record.done) ? record.done : [];
  return new Set(done.filter(function keep(id) { return typeof id === 'string'; }));
}

function RealPracticeReadMap() {
  const map = {};
  Object.keys(REAL_PRACTICE.intensiveRead).forEach(function mapRead(id) {
    const record = REAL_PRACTICE.intensiveRead[id];
    const at = record ? Date.parse(record.readAt) : 0;
    if (at) map[id] = at;
  });
  return map;
}

function RealPracticeStudyWords(sectionId) {
  const record = REAL_PRACTICE.intensiveRead[sectionId];
  const words = record && record.words && typeof record.words === 'object' ? record.words : {};
  const out = {};
  Object.keys(words).forEach(function mapWord(word) {
    const value = words[word];
    const at = Date.parse(value && value.at);
    out[word] = { word, context: String((value && value.context) || ''), at: Number.isNaN(at) ? Date.now() : at };
  });
  return out;
}

function RealPracticeApplyRecord(group, id, record) {
  if (!id || !record || typeof record !== 'object') return;
  if (!REAL_PRACTICE[group]) REAL_PRACTICE[group] = {};
  REAL_PRACTICE[group][id] = record;
}

/** Optimistic local merge before the Host confirms (keeps views snappy offline). */
function RealPracticeMergeListening(id, record) {
  if (!id || !record) return;
  const previous = REAL_PRACTICE.listening[id] || {};
  REAL_PRACTICE.listening[id] = Object.assign({}, previous, record);
}

function RealPracticeMergeReading(id, record) {
  if (!id || !record) return;
  const previous = REAL_PRACTICE.reading[id] || {};
  REAL_PRACTICE.reading[id] = Object.assign({}, previous, record);
}

function RealPracticeMergeShadowing(scriptId, added) {
  if (!scriptId) return;
  const previous = REAL_PRACTICE.shadowing[scriptId] || { done: [] };
  const done = new Set(Array.isArray(previous.done) ? previous.done : []);
  (added || []).forEach(function add(unit) { if (unit) done.add(unit); });
  REAL_PRACTICE.shadowing[scriptId] = Object.assign({}, previous, {
    done: Array.from(done),
    completed: done.size,
    updatedAt: new Date().toISOString(),
  });
}

function RealPracticeMergeIntensive(sectionId, words) {
  if (!sectionId) return;
  const previous = REAL_PRACTICE.intensiveRead[sectionId] || { words: {} };
  const merged = Object.assign({}, previous.words || {});
  (words || []).forEach(function add(word) {
    if (word && merged[word] === undefined) merged[word] = { at: new Date().toISOString(), context: '' };
  });
  REAL_PRACTICE.intensiveRead[sectionId] = Object.assign({}, previous, {
    readAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    words: merged,
  });
}

async function RealPracticeSaveReading(payload) {
  RealPracticeMergeReading(payload && payload.id, {
    best: Number(payload.score) || 0,
    lastScore: Number(payload.score) || 0,
    maxScore: Number(payload.maxScore) || 0,
    lastAt: new Date().toISOString(),
    lastSeconds: Number(payload.seconds) || 0,
    total: Number(payload.total) || 0,
    kind: payload.kind,
  });
  const data = await api.post('/real-reading/record', payload);
  if (data && data.record) RealPracticeApplyRecord('reading', payload.id, data.record);
  return data;
}

async function RealPracticeSaveListening(payload) {
  const score = Number(payload.score) || 0;
  const previous = REAL_PRACTICE.listening[payload.id] || {};
  RealPracticeMergeListening(payload.id, {
    best: Math.max(Number(previous.best) || 0, score),
    score: Math.max(Number(previous.best) || 0, score),
    lastScore: score,
    correct: Number(payload.correct) || 0,
    total: Number(payload.total) || 0,
    attempts: (Number(previous.attempts) || 0) + 1,
    at: new Date().toISOString(),
    lastAt: new Date().toISOString(),
  });
  const data = await api.post('/real-listening/record', payload);
  if (data && data.record) RealPracticeApplyRecord('listening', payload.id, data.record);
  return data;
}

async function RealPracticeSaveShadowing(payload) {
  RealPracticeMergeShadowing(payload.scriptId, payload.add);
  const data = await api.post('/shadowing/progress', payload);
  if (data && data.record) RealPracticeApplyRecord('shadowing', payload.scriptId, data.record);
  return data;
}

async function RealPracticeSaveIntensive(payload) {
  RealPracticeMergeIntensive(payload.id, payload.words);
  const data = await api.post('/real-reading/intensive', payload);
  if (data && data.record) RealPracticeApplyRecord('intensiveRead', payload.id, data.record);
  return data;
}

// ---------------------------------------------------------------------------
// One-time migration from the legacy localStorage records
// ---------------------------------------------------------------------------

const REAL_PRACTICE_MIGRATED_KEY = 'real-practice-migrated-v1';

function RealPracticeIsMigrated() {
  return readLocal(REAL_PRACTICE_MIGRATED_KEY, false) === true;
}

function RealPracticeMarkMigrated() {
  writeLocal(REAL_PRACTICE_MIGRATED_KEY, true);
}

function RealPracticeLocalKeys() {
  const keys = [];
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const full = window.localStorage.key(i);
      if (full && full.indexOf(STORAGE_PREFIX) === 0) keys.push(full.slice(STORAGE_PREFIX.length));
    }
  } catch (error) {
    return keys;
  }
  return keys;
}

function RealPracticeLegacySnapshot() {
  const listeningRaw = readLocal('real-paper-history', null);
  const readingRaw = readLocal('real-reading-history', null);
  const readRaw = readLocal('real-reading-read', null);
  const listening = {};
  const reading = {};
  const shadowing = {};
  const intensiveRead = {};

  if (listeningRaw && typeof listeningRaw === 'object') {
    Object.keys(listeningRaw).forEach(function mapListening(id) {
      const entry = listeningRaw[id] || {};
      listening[id] = Object.assign({}, entry, {
        at: Number(entry.at) ? new Date(Number(entry.at)).toISOString() : null,
        lastAt: Number(entry.lastAt) ? new Date(Number(entry.lastAt)).toISOString() : null,
      });
    });
  }
  if (readingRaw && typeof readingRaw === 'object') {
    Object.keys(readingRaw).forEach(function mapReading(id) {
      const entry = readingRaw[id] || {};
      reading[id] = Object.assign({}, entry, {
        lastAt: Number(entry.lastAt) ? new Date(Number(entry.lastAt)).toISOString() : null,
      });
    });
  }
  RealPracticeLocalKeys().forEach(function scanKey(key) {
    if (key.indexOf('shadowing-done:') === 0) {
      const scriptId = key.slice('shadowing-done:'.length);
      const done = readLocal(key, []);
      if (scriptId && Array.isArray(done) && done.length > 0) shadowing[scriptId] = { done };
    }
    if (key.indexOf('real-reading-words:') === 0) {
      const sectionId = key.slice('real-reading-words:'.length);
      const words = readLocal(key, {});
      if (!sectionId || !words || typeof words !== 'object') return;
      const mapped = {};
      Object.keys(words).forEach(function mapWord(word) {
        const item = words[word] || {};
        mapped[word] = { at: new Date(Number(item.at) || Date.now()).toISOString(), context: String(item.context || '') };
      });
      intensiveRead[sectionId] = Object.assign({ words: mapped }, intensiveRead[sectionId] || {});
    }
  });
  if (readRaw && typeof readRaw === 'object') {
    Object.keys(readRaw).forEach(function mapRead(id) {
      const at = Number(readRaw[id]) || 0;
      if (!at) return;
      intensiveRead[id] = Object.assign({}, intensiveRead[id] || {}, { readAt: new Date(at).toISOString() });
    });
  }
  const hasData = Object.keys(listening).length > 0
    || Object.keys(reading).length > 0
    || Object.keys(shadowing).length > 0
    || Object.keys(intensiveRead).length > 0;
  if (!hasData) return null;
  return { reading, listening, shadowing, intensiveRead };
}

function RealPracticeClearLegacy() {
  ['real-paper-history', 'real-reading-history', 'real-reading-read'].forEach(function remove(key) {
    try { window.localStorage.removeItem(STORAGE_PREFIX + key); } catch (error) { /* ignore */ }
  });
  RealPracticeLocalKeys().forEach(function removeScoped(key) {
    if (key.indexOf('shadowing-done:') === 0 || key.indexOf('real-reading-words:') === 0) {
      try { window.localStorage.removeItem(STORAGE_PREFIX + key); } catch (error) { /* ignore */ }
    }
  });
}

/** Push legacy records to the Host once; resolves to true when data was migrated. */
async function RealPracticeMigrateLegacy(reload) {
  if (RealPracticeIsMigrated()) return false;
  const snapshot = RealPracticeLegacySnapshot();
  if (snapshot === null) {
    RealPracticeMarkMigrated();
    return false;
  }
  const data = await api.post('/real-practice/migrate', snapshot);
  if (data && data.realPractice) RealPracticeHydrate(data.realPractice);
  RealPracticeMarkMigrated();
  RealPracticeClearLegacy();
  if (typeof reload === 'function') reload();
  return Boolean(data && data.migrated);
}
