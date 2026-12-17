/**
 * lib/review-queue.js — shared review queue builder.
 *
 * `/review/queue` (Web UI) and the `english_review_due` agent tool must agree on
 * what "today's review" means. Both call this builder: SRS due cards first, then
 * the remaining daily new-word quota filled from the CET-6 lexicon so a fresh
 * notebook never shows an empty queue.
 */

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function list(value) {
  return Array.isArray(value) ? value : [];
}

function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

const TRACKS = ['cet6', 'ielts', 'both'];

/** 队列里「词库推荐」的来源标签，随备考轨道变化。 */
function suggestionLabel(track) {
  if (track === 'ielts') return 'IELTS 词库推荐';
  if (track === 'both') return '双轨高频词推荐';
  return 'CET-6 词库推荐';
}

/**
 * Build today's review queue with lexicon suggestions.
 *
 * @param {{store: object, srs: object, words: object, now?: Date}} deps
 * @returns {{reviews: object[], news: object[]}}
 */
export function buildQueueWithSuggestions({ store, srs, words, now } = {}) {
  const state = store && isRecord(store.state) ? store.state : {};
  const today = now instanceof Date ? now : new Date();
  let queue = { reviews: [], news: [] };
  try {
    if (srs && typeof srs.buildQueue === 'function') {
      queue = srs.buildQueue(state, today) ?? queue;
    }
  } catch (error) {
    console.error('[dsh-english-coach] review-queue: srs.buildQueue 失败', error);
  }

  const profile = isRecord(state.profile) ? state.profile : {};
  const newLimit = clampInt(profile.dailyNewWords, 0, 200, 20);
  const track = TRACKS.includes(profile.examTrack) ? profile.examTrack : 'cet6';
  const skipBasic = profile.skipBasicWords === true;
  const book = isRecord(state.words) ? state.words : {};
  const known = new Set(Object.keys(book).map((key) => key.toLowerCase()));
  const news = list(queue.news).map((item) => ({ ...item, suggested: false }));
  const source = suggestionLabel(track);

  // Fill the remaining quota with dictionary picks (target-syllabus words the
  // learner has not added yet) so "learn new words" is never empty.
  try {
    const need = Math.max(0, newLimit - news.length);
    if (need > 0 && words && typeof words.newCandidates === 'function') {
      for (const entry of list(words.newCandidates(known, need, { track, skipBasic }))) {
        if (!entry || typeof entry.word !== 'string') continue;
        news.push({ word: entry.word, entry, srs: null, due: null, isNew: true, suggested: true, source });
      }
    }
  } catch (error) {
    console.error('[dsh-english-coach] review-queue: 生成新词推荐失败', error);
  }

  return { reviews: list(queue.reviews), news, newLimit, track };
}

export default buildQueueWithSuggestions;
