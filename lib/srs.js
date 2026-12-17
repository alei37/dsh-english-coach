/**
 * lib/srs.js — 间隔重复调度（类 SM-2 / FSRS-lite，确定性、可测试）
 *
 * 只依赖纯函数与本地时区日期工具，不读写磁盘、不依赖 store。
 * 卡片形状见 docs/CONTRACT.md §2 STATE.words[*].srs。
 */

const MIN_EASE = 1.3;
const MAX_EASE_GOOD = 2.8;
const MAX_EASE_EASY = 3.0;
const MAX_INTERVAL_DAYS = 365;
const GRADES = ['again', 'hard', 'good', 'easy'];
const DAY_MS = 24 * 60 * 60 * 1000;

/** 本地时区 YYYY-MM-DD。 */
function ymd(date) {
  const d = date instanceof Date ? date : new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** 当天 24:00（次日 00:00 本地时刻）的毫秒时间戳。 */
function endOfToday(now) {
  const d = now instanceof Date ? new Date(now.getTime()) : new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
}

/** 两个本地日期字符串之间的天数差（b - a）。 */
function daysBetween(a, b) {
  const pa = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(a ?? ''));
  const pb = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(b ?? ''));
  if (pa === null || pb === null) return 0;
  const ta = Date.UTC(Number(pa[1]), Number(pa[2]) - 1, Number(pa[3]));
  const tb = Date.UTC(Number(pb[1]), Number(pb[2]) - 1, Number(pb[3]));
  return Math.round((tb - ta) / DAY_MS);
}

function toDate(value, fallback = new Date()) {
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? fallback : d;
}

function num(value, fallback = 0) {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function isDateString(value) {
  return typeof value === 'string' && !Number.isNaN(new Date(value).getTime());
}

/**
 * 创建一张新卡（srs 子对象）。
 * @param {Date} [now] 创建时刻。
 * @returns {{state:'new',due:string,interval:number,ease:number,reps:number,lapses:number,lastGrade:null,lastReviewedAt:null,introducedAt:null}}
 */
function newCard(now = new Date()) {
  const at = toDate(now);
  return {
    state: 'new',
    due: at.toISOString(),
    interval: 0,
    ease: 2.5,
    reps: 0,
    lapses: 0,
    lastGrade: null,
    lastReviewedAt: null,
    introducedAt: null,
  };
}

/**
 * 按评分推进一张卡。纯函数：不修改入参 card。
 * @param {object} card 现有 srs 子对象（可来自 state.words[key].srs）。
 * @param {'again'|'hard'|'good'|'easy'} grade 评分。
 * @param {Date} [now] 本次复习时刻。
 * @returns {object} 新的 srs 子对象。
 */
function grade(card, grade, now = new Date()) {
  if (!GRADES.includes(grade)) {
    throw new Error(`srs.grade: 非法评分 ${JSON.stringify(grade)}（应为 ${GRADES.join('/')}）`);
  }
  if (card === null || typeof card !== 'object') {
    throw new Error('srs.grade: card 必须是 srs 对象');
  }
  const at = toDate(now);
  const next = {
    state: 'learning',
    due: at.toISOString(),
    interval: num(card.interval, 0),
    ease: clamp(num(card.ease, 2.5), MIN_EASE, MAX_EASE_EASY),
    reps: num(card.reps, 0),
    lapses: num(card.lapses, 0),
    lastGrade: grade,
    lastReviewedAt: at.toISOString(),
    introducedAt: isDateString(card.introducedAt) ? card.introducedAt : at.toISOString(),
  };
  next.reps += 1;

  if (grade === 'again') {
    next.lapses += 1;
    next.state = 'learning';
    next.interval = 0;
    next.ease = Math.max(MIN_EASE, next.ease - 0.2);
    next.due = new Date(at.getTime() + 10 * 60 * 1000).toISOString();
    return next;
  }

  if (grade === 'hard') {
    next.interval = Math.max(1, Math.round(num(card.interval, 0) * 1.2));
    next.ease = Math.max(MIN_EASE, next.ease - 0.05);
  } else if (grade === 'good') {
    const base = num(card.interval, 0);
    next.interval = base === 0 ? 1 : Math.max(1, Math.round(base * next.ease));
    next.ease = Math.min(MAX_EASE_GOOD, next.ease + 0.02);
  } else {
    // easy
    const base = num(card.interval, 0);
    next.interval = base === 0 ? 3 : Math.max(2, Math.round(base * next.ease * 1.35));
    next.ease = Math.min(MAX_EASE_EASY, next.ease + 0.08);
  }
  next.interval = clamp(next.interval, 1, MAX_INTERVAL_DAYS);
  next.state = 'review';
  next.due = new Date(at.getTime() + next.interval * DAY_MS).toISOString();
  return next;
}

/** 是否已掌握：复习 ≥5 次且间隔 ≥21 天。 */
function isMastered(card) {
  if (card === null || typeof card !== 'object') return false;
  return num(card.reps, 0) >= 5 && num(card.interval, 0) >= 21;
}

function sortCards(a, b) {
  const da = isDateString(a?.addedAt) ? new Date(a.addedAt).getTime() : 0;
  const db = isDateString(b?.addedAt) ? new Date(b.addedAt).getTime() : 0;
  return da - db;
}

function queueItem(word, card, isNew) {
  const srs = card?.srs ?? null;
  return {
    word: typeof card?.word === 'string' && card.word !== '' ? card.word : word,
    entry: null,
    card,
    srs,
    due: srs?.due ?? null,
    isNew,
  };
}

/**
 * 构建今日队列。
 * 复习卡：state !== 'new' 且 due <= now，按 due 升序，最多 profile.dailyReviewLimit 张。
 * 新词卡：state === 'new'，按 addedAt 升序，最多 profile.dailyNewWords 张。
 * @param {object} state store.state
 * @param {Date} [now]
 * @returns {{reviews: object[], news: object[]}}
 */
function buildQueue(state, now = new Date()) {
  const at = toDate(now);
  const words = state?.words !== null && typeof state?.words === 'object' ? state.words : {};
  const profile = state?.profile !== null && typeof state?.profile === 'object' ? state.profile : {};
  const reviewLimit = clamp(Math.floor(num(profile.dailyReviewLimit, 200)), 0, 10000);
  const newLimit = clamp(Math.floor(num(profile.dailyNewWords, 20)), 0, 10000);
  const reviews = [];
  const news = [];
  for (const [key, card] of Object.entries(words)) {
    if (card === null || typeof card !== 'object') continue;
    const srs = card.srs !== null && typeof card.srs === 'object' ? card.srs : newCard(at);
    const dueTs = isDateString(srs.due) ? new Date(srs.due).getTime() : 0;
    if (srs.state === 'new' || srs.state === undefined) {
      news.push({ key, card, dueTs });
    } else if (dueTs <= at.getTime()) {
      reviews.push({ key, card, dueTs });
    }
  }
  reviews.sort((a, b) => a.dueTs - b.dueTs || sortCards(a.card, b.card));
  news.sort((a, b) => sortCards(a.card, b.card) || String(a.key).localeCompare(String(b.key)));
  return {
    reviews: reviews.slice(0, reviewLimit).map((x) => queueItem(x.key, x.card, false)),
    news: news.slice(0, newLimit).map((x) => queueItem(x.key, x.card, true)),
  };
}

/**
 * 词库统计 + 今日进度。
 * @param {object} state store.state
 * @param {Date} [now]
 * @returns {object} CONTRACT §3 规定的统计对象。
 */
function stats(state, now = new Date()) {
  const at = toDate(now);
  const words = state?.words !== null && typeof state?.words === 'object' ? state.words : {};
  const profile = state?.profile !== null && typeof state?.profile === 'object' ? state.profile : {};
  const days = state?.days !== null && typeof state?.days === 'object' ? state.days : {};
  const streak = state?.streak !== null && typeof state?.streak === 'object' ? state.streak : {};
  const todayKey = ymd(at);
  const endToday = endOfToday(at);
  let totalWords = 0;
  let newCount = 0;
  let learningCount = 0;
  let reviewingCount = 0;
  let releasedCount = 0;
  let masteredCount = 0;
  let dueNow = 0;
  let dueToday = 0;
  const last7 = at.getTime() - 7 * DAY_MS;
  let reviewed7 = 0;
  let passed7 = 0;
  for (const card of Object.values(words)) {
    if (card === null || typeof card !== 'object') continue;
    totalWords += 1;
    const srs = card.srs !== null && typeof card.srs === 'object' ? card.srs : null;
    if (srs === null || srs.state === 'new' || srs.state === undefined) {
      newCount += 1;
      continue;
    }
    if (srs.state === 'learning') learningCount += 1;
    if (srs.state === 'review') reviewingCount += 1;
    const interval = num(srs.interval, 0);
    if (interval >= 21) releasedCount += 1;
    if (isMastered(srs)) masteredCount += 1;
    const dueTs = isDateString(srs.due) ? new Date(srs.due).getTime() : 0;
    if (dueTs <= at.getTime()) dueNow += 1;
    if (dueTs <= endToday) dueToday += 1;
    if (isDateString(srs.lastReviewedAt)) {
      const t = new Date(srs.lastReviewedAt).getTime();
      if (t >= last7) {
        reviewed7 += 1;
        if (srs.lastGrade !== 'again') passed7 += 1;
      }
    }
  }
  const today = days[todayKey] !== null && typeof days[todayKey] === 'object' ? days[todayKey] : {};
  // 近 7 天真实复习通过率：优先读 state.days 的 reviewPass / reviewFail 计数；
  // 旧 state 没有这两个字段时回退到「卡片 lastGrade」口径（向后兼容）。
  let dayPass = 0;
  let dayFail = 0;
  for (let i = 0; i < 7; i += 1) {
    const key = ymd(new Date(at.getFullYear(), at.getMonth(), at.getDate() - i));
    const rec = days[key] !== null && typeof days[key] === 'object' ? days[key] : {};
    dayPass += num(rec.reviewPass, 0);
    dayFail += num(rec.reviewFail, 0);
  }
  const dayTotal = dayPass + dayFail;
  const examDate = typeof profile.examDate === 'string' ? profile.examDate : '';
  const track = profile.examTrack === 'ielts' || profile.examTrack === 'both' ? profile.examTrack : 'cet6';
  const ieltsExamDate = typeof profile.ieltsExamDate === 'string' && profile.ieltsExamDate !== ''
    ? profile.ieltsExamDate
    : null;
  const ieltsTargetBand = clamp(Math.round(num(profile.ieltsTargetBand, 6.5) * 2) / 2, 4, 9);
  const heatmap = [];
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date(at.getFullYear(), at.getMonth(), at.getDate() - i);
    const key = ymd(d);
    const rec = days[key] !== null && typeof days[key] === 'object' ? days[key] : {};
    heatmap.push({ date: key, count: num(rec.reviews, 0) + num(rec.newWords, 0) });
  }
  return {
    totalWords,
    newCount,
    learningCount,
    reviewingCount,
    releasedCount,
    masteredCount,
    dueNow,
    dueToday,
    today: {
      reviews: num(today.reviews, 0),
      newWords: num(today.newWords, 0),
      minutes: num(today.minutes, 0),
    },
    streak: { current: num(streak.current, 0), best: num(streak.best, 0) },
    exam: {
      date: examDate,
      daysLeft: daysBetween(todayKey, examDate),
      targetScore: num(profile.targetScore, 500),
      track,
      ielts: {
        date: ieltsExamDate,
        daysLeft: ieltsExamDate === null ? null : daysBetween(todayKey, ieltsExamDate),
        targetBand: ieltsTargetBand,
      },
    },
    // 近 7 天复习通过率（days 计数优先，旧 state 用卡片评分兜底）；无数据为 0。
    accuracy7d: dayTotal > 0
      ? Math.round((dayPass / dayTotal) * 1000) / 1000
      : (reviewed7 === 0 ? 0 : Math.round((passed7 / reviewed7) * 1000) / 1000),
    heatmap,
  };
}

/**
 * @returns {{newCard: typeof newCard, grade: typeof grade, buildQueue: typeof buildQueue, stats: typeof stats, isMastered: typeof isMastered, GRADES: string[]}}
 */
export function createSrs() {
  return { newCard, grade, buildQueue, stats, isMastered, GRADES: [...GRADES] };
}

export { GRADES };
export default createSrs;
