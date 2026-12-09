// ===== DashboardView — overview =====
// The overview tab aggregates everything the App already loaded via
// /bootstrap (stats / profile / words / contentSummary) into: four KPI cards,
// the daily-goal ring + progress bars, the learning entry points, vocabulary
// totals, a 14-day heatmap and rule-based suggestions. The only extra request
// is GET /activity?limit=8 for the recent activity feed.

CSS_CHUNKS.push(`
.ec-dash-heat-cell { transition: transform .12s ease; }
.ec-dash-heat-cell:hover { transform: scale(1.3); }
.ec-dash-skill-card {
  display: flex; flex-direction: column; align-items: flex-start; gap: 3px;
  width: 100%; text-align: left; font: inherit; color: inherit; cursor: pointer;
  padding: 12px 14px; border-radius: var(--ec-radius);
  border: 1px solid var(--dsw-alias-border-l1, #e5e8ec);
  background: var(--dsw-alias-bg-layer-1, #ffffff);
  transition: border-color .15s ease, transform .15s ease;
}
.ec-dash-skill-card:hover { border-color: var(--dsw-alias-brand-primary, #5b6cff); transform: translateY(-1px); }
.ec-dash-skill-card:active { transform: none; }
.ec-dash-activity-row {
  display: flex; align-items: center; gap: 10px; padding: 7px 0;
  border-bottom: 1px dashed var(--dsw-alias-border-l1, #e5e8ec);
}
.ec-dash-activity-row:last-child { border-bottom: 0; padding-bottom: 0; }
.ec-dash-activity-ico {
  flex: 0 0 auto; width: 26px; height: 26px; border-radius: 8px;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--dsw-alias-bg-layer-2, #f2f4f7);
  color: var(--dsw-alias-label-secondary, #5c6370);
}
.ec-dash-ellipsis { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ec-dash-suggestion {
  display: flex; align-items: flex-start; gap: 10px; padding: 8px 0;
  border-bottom: 1px dashed var(--dsw-alias-border-l1, #e5e8ec);
}
.ec-dash-suggestion:last-child { border-bottom: 0; padding-bottom: 0; }
.ec-dash-suggestion-ico {
  flex: 0 0 auto; width: 24px; height: 24px; border-radius: 7px;
  display: inline-flex; align-items: center; justify-content: center;
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) 12%, transparent);
  color: var(--dsw-alias-brand-primary, #5b6cff);
}
`);

CSS_CHUNKS.push(`
.ec-dash-radar { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 20px; align-items: center; }
@media (max-width: 720px) { .ec-dash-radar { grid-template-columns: minmax(0, 1fr); justify-items: center; } }
.ec-dash-radar-legend { display: grid; gap: 8px; min-width: 0; width: 100%; }
.ec-dash-radar-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 12px; color: var(--dsw-alias-label-secondary, #5c6370); }
.ec-dash-radar-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; margin-right: 7px; background: var(--dsw-alias-brand-primary, #5b6cff); }
`);

// Dashboard polish on top of the shared visual refresh.
CSS_CHUNKS.push(`
.ec-dash-skill-card {
  padding: 14px 15px; border-radius: var(--ec-radius);
  border: 1px solid var(--ec-border); background: var(--ec-surface);
  box-shadow: var(--ec-shadow-xs);
  transition: border-color .16s ease, box-shadow .16s ease, transform .16s ease;
}
.ec-dash-skill-card:hover {
  border-color: color-mix(in srgb, var(--ec-brand) 42%, var(--ec-border));
  box-shadow: var(--ec-shadow-sm); transform: translateY(-1px);
}
.ec-dash-skill-card > svg:first-child {
  padding: 8px; box-sizing: content-box; border-radius: 11px;
  background: color-mix(in srgb, var(--ec-brand) 10%, transparent);
  margin-bottom: 3px;
}
.ec-dash-skill-card .ec-h3 { font-size: 14px; font-weight: 660; margin: 0; }
.ec-dash-activity-row { padding: 9px 2px; border-bottom-style: solid; border-bottom-color: color-mix(in srgb, var(--ec-border) 70%, transparent); border-radius: 0; transition: background .14s ease; }
.ec-dash-activity-row:hover { background: color-mix(in srgb, var(--ec-surface-2) 46%, transparent); }
.ec-dash-activity-row:last-child { border-bottom: 0; }
.ec-dash-activity-ico { width: 28px; height: 28px; border-radius: 9px; background: var(--ec-surface-2); }
.ec-dash-suggestion { padding: 11px 0; border-bottom-style: solid; border-bottom-color: color-mix(in srgb, var(--ec-border) 60%, transparent); align-items: center; }
.ec-dash-suggestion-ico {
  width: 28px; height: 28px; border-radius: 9px;
  background: color-mix(in srgb, var(--ec-brand) 10%, transparent);
  color: var(--ec-brand);
}
.ec-dash-radar-row {
  padding: 7px 10px; border-radius: 10px;
  background: color-mix(in srgb, var(--ec-surface-2) 40%, transparent);
  border: 1px solid color-mix(in srgb, var(--ec-border) 60%, transparent);
  font-weight: 540;
}
.ec-dash-radar-dot { box-shadow: 0 0 0 3px color-mix(in srgb, var(--ec-brand) 12%, transparent); }
.ec-dash-radar svg { filter: drop-shadow(0 8px 20px color-mix(in srgb, var(--ec-brand) 18%, transparent)); }
`);

const DashboardActivityIcons = {
  word: 'book',
  review: 'book',
  reading: 'reading',
  listening: 'headphones',
  writing: 'pen',
  translation: 'languages',
  speaking: 'mic',
  exam: 'timer',
};

function DashboardIconForKind(kind) {
  return DashboardActivityIcons[String(kind || '')] || 'list';
}

/** "刚刚 / 5 分钟前 / 3 小时前 / 2 天前" from an ISO timestamp. */
function DashboardRelativeTime(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diff = Date.now() - date.getTime();
  const minute = 60000;
  const hour = 3600000;
  const day = 86400000;
  if (diff < 0) return L('刚刚', 'just now');
  if (diff < minute) return L('刚刚', 'just now');
  if (diff < hour) return L(`${Math.floor(diff / minute)} 分钟前`, `${Math.floor(diff / minute)}m ago`);
  if (diff < day) return L(`${Math.floor(diff / hour)} 小时前`, `${Math.floor(diff / hour)}h ago`);
  if (diff < day * 7) return L(`${Math.floor(diff / day)} 天前`, `${Math.floor(diff / day)}d ago`);
  return fmtDate(iso, true);
}

/** Heatmap cell background: brand token mixed with transparency by intensity. */
function DashboardHeatStyle(count, max) {
  const value = Number(count) || 0;
  if (value <= 0) return undefined;
  const maxValue = Number(max) || 0;
  const ratio = maxValue > 0 ? Math.min(1, value / maxValue) : 1;
  const level = Math.max(1, Math.min(4, Math.ceil(ratio * 4)));
  const alpha = [0, 22, 42, 64, 86][level];
  return { background: `color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) ${alpha}%, transparent)` };
}

const DASH_RADAR_AXES = [
  { key: 'vocab', zh: '词汇', en: 'Vocab' },
  { key: 'listening', zh: '听力', en: 'Listening' },
  { key: 'reading', zh: '阅读', en: 'Reading' },
];

/** Aggregate a reading/listening history map into an overall accuracy. */
function DashboardBestAccuracy(history) {
  const map = history && typeof history === 'object' ? history : {};
  let correct = 0;
  let total = 0;
  Object.keys(map).forEach(function (key) {
    const item = map[key];
    if (!item || typeof item !== 'object') return;
    correct += Number(item.bestCorrect) || 0;
    total += Number(item.total) || 0;
  });
  return {
    percent: total > 0 ? Math.round((correct / total) * 100) : 0,
    detail: total > 0 ? correct + '/' + total : '',
  };
}

/** Best score (0–15 scale) across a writing/translation history map. */
function DashboardBestScore(history, max) {
  const map = history && typeof history === 'object' ? history : {};
  const cap = Number(max) || 15;
  let best = 0;
  Object.keys(map).forEach(function (key) {
    const item = map[key];
    if (!item || typeof item !== 'object') return;
    const score = Math.max(Number(item.lastScore) || 0, Number(item.bestScore) || 0);
    if (score > best) best = score;
  });
  return {
    percent: best > 0 ? Math.round((best / cap) * 100) : 0,
    detail: best > 0 ? roundHalf(best) + '/' + cap : '',
  };
}

/** SVG spider chart + numeric legend for the six ability axes. */
function DashboardRadar(props) {
  const axes = Array.isArray(props.axes) ? props.axes : [];
  const count = axes.length || 1;
  const size = 236;
  const center = size / 2;
  const radius = 80;
  function pointAt(index, ratio) {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
    return [center + Math.cos(angle) * radius * ratio, center + Math.sin(angle) * radius * ratio];
  }
  function polygonFor(ratio) {
    return axes.map(function (_, index) {
      const pair = pointAt(index, ratio);
      return pair[0].toFixed(1) + ',' + pair[1].toFixed(1);
    }).join(' ');
  }
  const rings = [0.25, 0.5, 0.75, 1].map(function (ratio, index) {
    return h('polygon', {
      key: 'ring-' + index,
      points: polygonFor(ratio),
      fill: 'none',
      stroke: 'var(--dsw-alias-border-l1, #e5e8ec)',
      strokeWidth: 1,
      opacity: index === 3 ? 0.9 : 0.5,
    });
  });
  const spokes = axes.map(function (_, index) {
    const pair = pointAt(index, 1);
    return h('line', {
      key: 'spoke-' + index,
      x1: center, y1: center, x2: pair[0], y2: pair[1],
      stroke: 'var(--dsw-alias-border-l1, #e5e8ec)', strokeWidth: 1, opacity: 0.45,
    });
  });
  const area = axes.map(function (axis, index) {
    const pair = pointAt(index, clampNumber(Number(axis.value) || 0, 0, 100) / 100);
    return pair[0].toFixed(1) + ',' + pair[1].toFixed(1);
  }).join(' ');
  const dots = axes.map(function (axis, index) {
    const pair = pointAt(index, clampNumber(Number(axis.value) || 0, 0, 100) / 100);
    return h('circle', { key: 'dot-' + axis.key, cx: pair[0], cy: pair[1], r: 3, fill: 'var(--dsw-alias-brand-primary, #5b6cff)' });
  });
  const labels = axes.map(function (axis, index) {
    const pair = pointAt(index, 1.18);
    return h('text', {
      key: 'label-' + axis.key,
      x: pair[0], y: pair[1],
      textAnchor: 'middle', dominantBaseline: 'middle',
      fontSize: 11, fill: 'var(--dsw-alias-label-secondary, #5c6370)',
    }, L(axis.zh, axis.en));
  });
  const legend = axes.map(function (axis) {
    return h('div', { key: axis.key, className: 'ec-dash-radar-row' },
      h('span', null, h('span', { className: 'ec-dash-radar-dot' }), L(axis.zh, axis.en)),
      h('span', { className: 'ec-mono' }, axis.display || '—'),
    );
  });
  return h('div', { className: 'ec-dash-radar' },
    h('svg', {
      width: size, height: size, viewBox: '0 0 ' + size + ' ' + size,
      role: 'img', 'aria-label': L('能力雷达', 'Ability radar'),
    }, rings, spokes,
      axes.length
        ? h('polygon', {
          points: area,
          fill: 'color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) 18%, transparent)',
          stroke: 'var(--dsw-alias-brand-primary, #5b6cff)',
          strokeWidth: 1.6,
        })
        : null,
    dots, labels),
    h('div', { className: 'ec-dash-radar-legend' }, legend),
  );
}

function DashboardGreeting() {
  const hour = new Date().getHours();
  if (hour < 5) return L('夜深了', 'Late night');
  if (hour < 11) return L('早上好', 'Good morning');
  if (hour < 14) return L('中午好', 'Good noon');
  if (hour < 18) return L('下午好', 'Good afternoon');
  return L('晚上好', 'Good evening');
}

function DashboardHeroStat(props) {
  return h('div', { className: 'ec-hero-stat' },
    h('div', {
      className: 'ec-hero-stat-value',
      style: props.tone ? { color: 'var(--ec-' + props.tone + ')' } : undefined,
    }, props.value),
    h('div', { className: 'ec-hero-stat-label' }, props.label),
  );
}

function DashboardRealAccuracy() {
  const result = { listening: null, reading: null };
  try {
    const listeningHistory = readLocal('real-paper-history', null) || {};
    const listeningScores = Object.keys(listeningHistory)
      .map((key) => Number(listeningHistory[key] && listeningHistory[key].score) || 0)
      .filter((score) => score > 0);
    if (listeningScores.length) {
      result.listening = Math.round(clampNumber(
        listeningScores.reduce((sum, score) => sum + score, 0) / listeningScores.length / 248.5 * 100,
        0,
        100,
      ));
    }
    const readingHistory = readLocal('real-reading-history', null) || {};
    const sections = {};
    if (typeof REAL_READING_DATA === 'object' && REAL_READING_DATA && Array.isArray(REAL_READING_DATA.papers)) {
      REAL_READING_DATA.papers.forEach((paper) => {
        (paper.sections || []).forEach((section) => { sections[section.id] = section; });
      });
    }
    const percents = [];
    Object.keys(readingHistory).forEach((sectionId) => {
      const entry = readingHistory[sectionId];
      const section = sections[sectionId];
      if (!entry || !section) return;
      const weight = section.kind === 'cloze' ? 3.55 : section.kind === 'matching' ? 7.1 : 14.2;
      const count = section.kind === 'cloze'
        ? (section.qnums || []).length
        : section.kind === 'matching'
          ? (section.statements || []).length
          : (section.questions || []).length;
      const maxScore = weight * Math.max(1, count);
      percents.push(clampNumber((Number(entry.best) || 0) / maxScore * 100, 0, 100));
    });
    if (percents.length) {
      result.reading = Math.round(percents.reduce((sum, value) => sum + value, 0) / percents.length);
    }
  } catch (error) {
    // localStorage is best-effort; an empty radar is fine.
  }
  return result;
}

const DASH_READING_SECTIONS = (function () {
  const data = typeof REAL_READING_DATA === 'object' && REAL_READING_DATA ? REAL_READING_DATA : null;
  if (data && data.counts && Number.isFinite(Number(data.counts.sections))) return Number(data.counts.sections);
  if (data && Array.isArray(data.papers)) {
    return data.papers.reduce((sum, paper) => sum + ((paper.sections || []).length), 0);
  }
  return 0;
})();

const DASH_LISTENING_PAPERS = (function () {
  const bank = typeof REAL_LISTENING_BANK === 'object' && REAL_LISTENING_BANK ? REAL_LISTENING_BANK : null;
  if (bank && Array.isArray(bank.papers)) return bank.papers.length;
  return 0;
})();

function DashboardView(props) {
  const api = props.api;
  const stats = props.stats;
  const profile = props.profile || {};
  const wordsInfo = props.wordsInfo || { total: 0, counts: {} };
  const contentSummary = props.contentSummary || {};
  const go = props.go;
  const today = props.today || ymd(new Date());
  const [radarNonce, setRadarNonce] = React.useState(0);

  const activityRequest = useAsync(function loadActivity() {
    return api.get('/activity?limit=8');
  }, []);

  // ~14 day trend from stats.heatmap, padded from "today" so the strip is
  // always 14 cells even when the host returns a shorter array.
  const heat = React.useMemo(function buildHeat() {
    const heatmap = stats && Array.isArray(stats.heatmap) ? stats.heatmap : [];
    const counts = {};
    for (let index = 0; index < heatmap.length; index += 1) {
      const item = heatmap[index];
      if (item && item.date) counts[String(item.date)] = Number(item.count) || 0;
    }
    const parsed = new Date(`${today}T00:00:00`);
    const base = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
    const days = [];
    let total = 0;
    let max = 0;
    for (let offset = 13; offset >= 0; offset -= 1) {
      const day = new Date(base.getTime() - offset * 86400000);
      const date = ymd(day);
      const count = counts[date] || 0;
      total += count;
      if (count > max) max = count;
      days.push({ date: date, count: count });
    }
    return { days: days, total: total, max: max };
  }, [stats, today]);

  // Re-read localStorage when the refresh button bumps the nonce (deps were
  // previously empty → radar never reflected newly completed past papers).
  const realAccuracy = React.useMemo(DashboardRealAccuracy, [radarNonce]);
  const abilityAxes = React.useMemo(function buildAbilityAxes() {
    const accuracyRaw = Number(stats && stats.accuracy7d) || 0;
    const accuracyPct = clampNumber(accuracyRaw <= 1 ? accuracyRaw * 100 : accuracyRaw, 0, 100);
    const values = {
      vocab: { percent: Math.round(accuracyPct), detail: Math.round(accuracyPct) + '%' },
      listening: realAccuracy.listening === null
        ? { percent: 0, detail: L('未练习', 'none yet') }
        : { percent: realAccuracy.listening, detail: realAccuracy.listening + '%' },
      reading: realAccuracy.reading === null
        ? { percent: 0, detail: L('未练习', 'none yet') }
        : { percent: realAccuracy.reading, detail: realAccuracy.reading + '%' },
    };
    return DASH_RADAR_AXES.map(function (axis) {
      const item = values[axis.key] || { percent: 0, detail: '' };
      return { key: axis.key, zh: axis.zh, en: axis.en, value: clampNumber(item.percent, 0, 100), display: item.detail };
    });
  }, [realAccuracy, stats, props.locale]);

  if (!stats) {
    return h(Card, null, h(Empty, {
      icon: 'alert',
      title: L('学习数据还没有就绪', 'Study data is not ready'),
      desc: L('点击刷新重新拉取学习数据。', 'Refresh to load your study data.'),
      action: h(Btn, { variant: 'primary', icon: 'refresh', onClick: props.reload }, L('刷新', 'Refresh')),
    }));
  }

  const dailyReviewLimit = clampNumber(Number(profile.dailyReviewLimit) || 200, 20, 500);
  const dailyNewWords = clampNumber(Number(profile.dailyNewWords) || 20, 5, 60);
  const dailyMinutes = clampNumber(Number(profile.dailyMinutes) || 45, 10, 180);

  const todayStats = stats.today || {};
  const todayReviews = Number(todayStats.reviews) || 0;
  const todayNewWords = Number(todayStats.newWords) || 0;
  const todayMinutes = Number(todayStats.minutes) || 0;
  const streak = stats.streak || { current: 0, best: 0 };
  const exam = stats.exam || {};
  const examDate = exam.date || (props.examInfo && props.examInfo.date) || '';
  const examDaysLeft = examDate && Number.isFinite(Number(exam.daysLeft))
    ? Number(exam.daysLeft)
    : examDate && Number.isFinite(Number(props.examInfo && props.examInfo.daysLeft))
      ? Number(props.examInfo.daysLeft)
      : null;
  const targetScore = Number(exam.targetScore) || Number(profile.targetScore) || 500;
  const dueNow = Number(stats.dueNow) || 0;
  const newAvailable = Number(
    stats && stats.availableNew !== undefined && stats.availableNew !== null
      ? stats.availableNew
      : stats.newCount,
  ) || 0;
  const accuracy7d = Number(stats.accuracy7d) || 0;

  const totalTarget = dailyReviewLimit + dailyNewWords;
  const totalDone = todayReviews + todayNewWords;
  const overallPercent = Math.round(percentOf(totalDone, totalTarget));

  function startReview() {
    writeLocal('vocab-focus', 'review');
    go('vocabulary');
  }

  function startNew() {
    writeLocal('vocab-focus', 'new');
    go('vocabulary');
  }

  function renderProgressRow(label, value, total) {
    const percent = Math.round(percentOf(value, total));
    return h('div', { key: label, style: { marginBottom: 9 } },
      h('div', { className: 'ec-row-between', style: { marginBottom: 3 } },
        h('span', { className: 'ec-small' }, label),
        h('span', { className: 'ec-small ec-mono ec-muted' }, `${value} / ${total} · ${percent}%`),
      ),
      h(ProgressBar, { value: value, total: total, tone: percent >= 100 ? 'ok' : undefined }),
    );
  }

  function buildSuggestions() {
    const items = [];
    if (dueNow > 0) {
      items.push({
        key: 'due',
        icon: 'book',
        text: L(`有 ${dueNow} 个单词已经到期，先清掉复习队列效果最好。`, `${dueNow} words are due — clear the review queue first.`),
        action: { label: L('去复习', 'Review'), onClick: startReview },
      });
    }
    const gapNew = Math.min(Math.max(0, dailyNewWords - todayNewWords), newAvailable);
    if (gapNew > 0) {
      items.push({
        key: 'new',
        icon: 'plus',
        text: L(`今天还差 ${gapNew} 个新词达到目标，保持节奏。`, `${gapNew} more new words to hit today's goal.`),
        action: { label: L('背新词', 'Learn'), onClick: startNew },
      });
    }
    if (todayMinutes < Math.round(dailyMinutes / 2)) {
      items.push({
        key: 'minutes',
        icon: 'clock',
        text: L(`今天只学了 ${todayMinutes} 分钟（目标 ${dailyMinutes} 分钟），再练一个技能吧。`, `Only ${todayMinutes} min today (goal ${dailyMinutes} min) — add one more skill session.`),
        action: { label: L('做练习', 'Practice'), onClick: function () { go('reading'); } },
      });
    }
    if (accuracy7d > 0 && accuracy7d < 0.6) {
      items.push({
        key: 'accuracy',
        icon: 'target',
        text: L(`近 7 天正确率 ${Math.round(accuracy7d * 100)}%，放慢一点、多做回顾会更稳。`, `Accuracy over 7 days is ${Math.round(accuracy7d * 100)}% — slow down and review more.`),
        action: null,
      });
    }
    if (examDate && examDaysLeft >= 0 && examDaysLeft <= 30) {
      items.push({
        key: 'exam',
        icon: 'timer',
        text: L(`距离考试还有 ${examDaysLeft} 天，今天做一套真题听力。`, `${examDaysLeft} days to the exam — do one past listening paper today.`),
        action: { label: L('去听力', 'Listening'), onClick: function () { go('listening'); } },
      });
    }
    const fillers = [
      {
        key: 'focus',
        icon: 'bolt',
        text: L('完成 25 分钟专注练习，比零散刷词更有效。', 'A focused 25-minute session beats scattered word tapping.'),
        action: { label: L('去阅读', 'Reading'), onClick: function () { go('reading'); } },
      },
      {
        key: 'sleep',
        icon: 'clock',
        text: L('睡前回顾今天的生词，有助于记忆保持。', "Reviewing today's words before bed helps retention."),
        action: null,
      },
    ];
    for (let index = 0; index < fillers.length && items.length < 2; index += 1) items.push(fillers[index]);
    return items.slice(0, 3);
  }

  const kpiCards = [
    {
      key: 'review',
      title: L('今日复习', 'Reviews today'),
      icon: 'book',
      value: String(todayReviews),
      hint: L(`目标 ${dailyReviewLimit} 个`, `Goal ${dailyReviewLimit}`),
      tone: todayReviews >= dailyReviewLimit ? 'ok' : undefined,
    },
    {
      key: 'new',
      title: L('今日新词', 'New words today'),
      icon: 'plus',
      value: String(todayNewWords),
      hint: L(`目标 ${dailyNewWords} 个`, `Goal ${dailyNewWords}`),
      tone: todayNewWords >= dailyNewWords ? 'ok' : undefined,
    },
    {
      key: 'streak',
      title: L('连续打卡', 'Streak'),
      icon: 'flame',
      value: String(streak.current || 0),
      hint: L(`最佳 ${streak.best || 0} 天`, `Best ${streak.best || 0} days`),
      tone: undefined,
    },
    {
      key: 'exam',
      title: L('考试倒计时', 'Exam countdown'),
      icon: 'timer',
      value: examDate && examDaysLeft >= 0 ? String(examDaysLeft) : '—',
      hint: examDate
        ? `${fmtDate(examDate, true)} · ${L('目标', 'Target')} ${targetScore}`
        : L(`目标 ${targetScore} 分`, `Target ${targetScore}`),
      tone: undefined,
    },
  ];

  const skills = [
    { tab: 'listening', icon: 'headphones', zh: '真题听力', en: 'Past listening', count: DASH_LISTENING_PAPERS, unitZh: '套', unitEn: 'papers' },
    { tab: 'reading', icon: 'reading', zh: '真题阅读', en: 'Past reading', count: DASH_READING_SECTIONS, unitZh: '篇', unitEn: 'sections' },
  ];

  const suggestions = buildSuggestions();
  const activityItems = activityRequest.data && Array.isArray(activityRequest.data.items)
    ? activityRequest.data.items
    : [];

  return h('div', null,
    // --- hero: greeting + today's plan + primary CTA ----------------------
    h('div', { className: 'ec-hero' },
      h('div', { className: 'ec-hero-main' },
        h('div', { className: 'ec-hero-eyebrow' },
          h(Icon, { name: 'sparkles', size: 13 }),
          L('今日学习计划', 'Today’s study plan'),
        ),
        h('div', { className: 'ec-hero-title' },
          `${DashboardGreeting()}，${L('继续冲刺六级', 'keep pushing for CET-6')}`,
        ),
        h('div', { className: 'ec-hero-sub' },
          L(
            examDaysLeft === null
              ? `目标 ${targetScore} 分 · 今天已完成 ${overallPercent}% 的学习计划`
              : examDaysLeft >= 0
                ? `目标 ${targetScore} 分 · 距离考试还有 ${examDaysLeft} 天 · 今天已完成 ${overallPercent}% 的学习计划`
                : `目标 ${targetScore} 分 · 考试阶段已结束，保持手感 · 今天已完成 ${overallPercent}%`,
            examDaysLeft === null
              ? `Target ${targetScore} · ${overallPercent}% of today’s plan done`
              : examDaysLeft >= 0
                ? `Target ${targetScore} · ${examDaysLeft} days to the exam · ${overallPercent}% of today’s plan done`
                : `Target ${targetScore} · exam window is over — keep your streak · ${overallPercent}% done`,
          ),
        ),
        h('div', { className: 'ec-hero-stats' },
          h(DashboardHeroStat, {
            label: L('待复习', 'Due now'),
            value: String(dueNow),
            tone: dueNow > 0 ? 'warn' : undefined,
          }),
          h(DashboardHeroStat, {
            label: L('可学新词', 'New words'),
            value: String(newAvailable),
          }),
          h(DashboardHeroStat, {
            label: L('今日分钟', 'Minutes'),
            value: `${todayMinutes}/${dailyMinutes}`,
          }),
          h(DashboardHeroStat, {
            label: L('连续打卡', 'Streak'),
            value: `${streak.current || 0} ${L('天', 'd')}`,
            tone: streak.current > 0 ? 'ok' : undefined,
          }),
        ),
        h('div', { className: 'ec-hero-actions' },
          h(Btn, {
            variant: 'primary',
            icon: 'book',
            onClick: startReview,
          }, dueNow > 0
            ? L(`复习到期词 · ${dueNow}`, `Review due · ${dueNow}`)
            : L('开始复习', 'Start review')),
          h(Btn, {
            variant: 'outline',
            icon: 'headphones',
            onClick: function () { go('listening'); },
          }, L('真题听力', 'Past listening')),
          h(Btn, {
            variant: 'outline',
            icon: 'reading',
            onClick: function () { go('reading'); },
          }, L('每日精读', 'Daily reading')),
        ),
      ),
      h('div', { className: 'ec-hero-side' },
        h('div', { className: 'ec-hero-ring' },
          h(Ring, {
            value: Math.min(totalDone, totalTarget),
            total: totalTarget,
            label: `${overallPercent}%`,
            sub: L('今日完成', 'today'),
            size: 112,
            stroke: 10,
            tone: overallPercent >= 100 ? 'ok' : undefined,
          }),
        ),
      ),
    ),

    // --- four KPI cards ---------------------------------------------------
    h('div', { className: 'ec-grid ec-grid-4' }, kpiCards.map(function (item) {
      return h('div', { key: item.key },
        h(Card, { style: { height: '100%' } },
          h('div', { className: 'ec-row-between' },
            h('span', { className: 'ec-stat-label' }, item.title),
            h(Icon, {
              name: item.icon,
              size: 14,
              style: { color: 'var(--dsw-alias-label-tertiary, #8a8f98)' },
            }),
          ),
          h('div', {
            className: 'ec-stat-value',
            style: st({ marginTop: 4 }, item.tone ? { color: `var(--ec-${item.tone})` } : null),
          }, item.value),
          h('div', { className: 'ec-tiny ec-faint' }, item.hint),
        ),
      );
    })),

    // --- today's progress -------------------------------------------------
    h(Card, {
      title: L('今日进度', "Today's progress"),
      subtitle: L(`复习 + 新词 共 ${totalTarget} 个目标`, `Review + new words: ${totalTarget} cards`),
    },
      h('div', {
        style: {
          display: 'grid',
          gridTemplateColumns: 'auto minmax(0, 1fr)',
          gap: 16,
          alignItems: 'center',
        },
      },
        h(Ring, {
          value: Math.min(totalDone, totalTarget),
          total: totalTarget,
          label: `${overallPercent}%`,
          sub: L('今日', 'today'),
          size: 82,
          stroke: 8,
          tone: overallPercent >= 100 ? 'ok' : undefined,
        }),
        h('div', null,
          renderProgressRow(L('复习', 'Reviews'), todayReviews, dailyReviewLimit),
          renderProgressRow(L('新词', 'New words'), todayNewWords, dailyNewWords),
          renderProgressRow(L('学习分钟', 'Minutes'), todayMinutes, dailyMinutes),
        ),
      ),
    ),

    // --- ability radar -----------------------------------------------------
    h(Card, {
      title: L('能力雷达', 'Ability radar'),
      subtitle: L('按练习历史折算 0–100', 'Scaled 0–100 from practice history'),
      right: h(Btn, { size: 'sm', variant: 'outline', icon: 'rotate', onClick: function () { setRadarNonce((n) => n + 1); props.reload(); } }, L('刷新', 'Refresh')),
    },
      h(DashboardRadar, { axes: abilityAxes }),
    ),

    // --- start learning ---------------------------------------------------
    h(Card, {
      title: L('开始学习', 'Start learning'),
      subtitle: L('从最需要的地方开始', 'Pick up where you left off'),
    },
      h('div', { className: 'ec-row', style: { marginBottom: 12, gap: 10 } },
        h(Btn, { variant: 'primary', icon: 'book', onClick: startReview },
          L('复习到期词', 'Review due') + (dueNow > 0 ? ` · ${dueNow}` : ''),
        ),
        h(Btn, { variant: dueNow > 0 ? 'outline' : 'primary', icon: 'plus', onClick: startNew },
          L('背新词', 'New words') + (newAvailable > 0 ? ` · ${newAvailable}` : ''),
        ),
      ),
      newAvailable === 0
        ? h('div', {
          className: 'ec-tiny ec-faint',
          style: { marginBottom: 10 },
        }, L('词库推荐词已全部加入生词本，先去复习巩固一下吧。', 'All suggested words are in your notebook — review them first.'))
        : null,
      h('div', { className: 'ec-grid ec-grid-4' }, skills.map(function (item) {
        return h('button', {
          key: item.tab,
          type: 'button',
          className: 'ec-dash-skill-card',
          onClick: function () { go(item.tab); },
        },
          h(Icon, {
            name: item.icon,
            size: 18,
            style: { color: 'var(--dsw-alias-brand-primary, #5b6cff)' },
          }),
          h('span', { className: 'ec-h3', style: { margin: 0 } }, L(item.zh, item.en)),
          h('span', { className: 'ec-tiny ec-faint' },
            item.count > 0
              ? L(`${item.count} ${item.unitZh}真题`, `${item.count} past ${item.unitEn}`)
              : L('内容准备中', 'Content coming soon'),
          ),
        );
      })),
    ),

    // --- vocabulary overview ---------------------------------------------
    h(Card, {
      title: L('词汇库', 'Vocabulary'),
      subtitle: L('词库与生词本概览', 'Dictionary & wordbook at a glance'),
      right: h('div', { className: 'ec-row', style: { gap: 8 } },
        h(Btn, { size: 'sm', variant: 'outline', icon: 'chart', onClick: function () { go('stats'); } },
          L('学习统计', 'Stats'),
        ),
        h(Btn, { size: 'sm', variant: 'outline', icon: 'book', onClick: function () { go('vocabulary'); } },
          L('打开词汇', 'Open'),
        ),
      ),
    },
      h('div', { className: 'ec-row', style: { gap: 22, rowGap: 12 } },
        h(Stat, { label: L('词库词数', 'Dictionary'), value: String(Number(wordsInfo.total) || 0) }),
        h(Stat, { label: 'CET4', value: String(Number(wordsInfo.counts && wordsInfo.counts.cet4) || 0) }),
        h(Stat, { label: 'CET6', value: String(Number(wordsInfo.counts && wordsInfo.counts.cet6) || 0) }),
        h(Stat, { label: L('生词本', 'Wordbook'), value: String(Number(stats.totalWords) || 0) }),
        h(Stat, { label: L('待复习', 'Due'), value: String(dueNow), tone: dueNow > 0 ? 'warn' : undefined }),
        h(Stat, { label: L('已掌握', 'Mastered'), value: String(Number(stats.masteredCount) || 0), tone: 'ok' }),
        h(Stat, { label: L('已释放', 'Released'), value: String(Number(stats.releasedCount) || 0) }),
      ),
      h('div', { className: 'ec-row', style: { marginTop: 10, gap: 6 } },
        h(Pill, { tone: 'brand' }, `${L('新词', 'New')} ${Number(stats.newCount) || 0}`),
        h(Pill, null, `${L('学习中', 'Learning')} ${Number(stats.learningCount) || 0}`),
        h(Pill, null, `${L('复习中', 'Reviewing')} ${Number(stats.reviewingCount) || 0}`),
        h(Pill, { tone: 'ok' }, `${L('已掌握', 'Mastered')} ${Number(stats.masteredCount) || 0}`),
      ),
    ),

    // --- 14 day heatmap ---------------------------------------------------
    h(Card, {
      title: L('近 14 天学习热力', 'Last 14 days'),
      right: h('span', { className: 'ec-tiny ec-muted' },
        L(`共 ${heat.total} 次复习 + 新词`, `${heat.total} reviews + new words`),
      ),
    },
      h('div', { className: 'ec-heat' }, heat.days.map(function (day) {
        const text = `${fmtDate(day.date)} · ${day.count} ${L('次', 'times')}`;
        return h('span', {
          key: day.date,
          className: 'ec-heat-cell ec-dash-heat-cell',
          title: text,
          'aria-label': text,
          style: DashboardHeatStyle(day.count, heat.max),
        });
      })),
      h('div', { className: 'ec-row-between', style: { marginTop: 6 } },
        h('span', { className: 'ec-tiny ec-faint' }, heat.days.length ? fmtDate(heat.days[0].date) : ''),
        h('span', { className: 'ec-tiny ec-faint' },
          `${L('今天', 'Today')} · ${fmtDate(today)}`,
        ),
      ),
    ),

    // --- recent activity --------------------------------------------------
    h(Card, {
      title: L('最近活动', 'Recent activity'),
      right: h(Btn, {
        size: 'sm',
        variant: 'ghost',
        icon: 'refresh',
        disabled: activityRequest.loading,
        onClick: activityRequest.reload,
      }, L('刷新', 'Refresh')),
    },
      activityRequest.loading && !activityRequest.data
        ? h(Loading, { label: L('加载活动记录…', 'Loading activity…'), rows: 3 })
        : activityRequest.error
          ? h(ErrorNotice, { error: activityRequest.error, onRetry: activityRequest.reload })
          : activityItems.length === 0
            ? h(Empty, {
              icon: 'list',
              title: L('还没有学习记录', 'No activity yet'),
              desc: L('完成一次复习或练习后，这里会出现记录。', 'Your reviews and practices will show up here.'),
            })
            : h('div', null, activityItems.map(function (item, index) {
              return h('div', { key: (item && item.at) || index, className: 'ec-dash-activity-row' },
                h('span', { className: 'ec-dash-activity-ico' },
                  h(Icon, { name: DashboardIconForKind(item && item.kind), size: 14 }),
                ),
                h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
                  h('div', { className: 'ec-small' }, String((item && item.label) || '—')),
                  item && item.detail
                    ? h('div', { className: 'ec-tiny ec-faint ec-dash-ellipsis' }, String(item.detail))
                    : null,
                ),
                item && item.score !== null && item.score !== undefined
                  ? h(Pill, { tone: 'brand' }, String(item.score))
                  : null,
                h('span', {
                  className: 'ec-tiny ec-faint',
                  title: item && item.at ? fmtDateTime(item.at) : undefined,
                }, DashboardRelativeTime(item && item.at)),
              );
            })),
    ),

    // --- today's suggestions ---------------------------------------------
    h(Card, {
      title: L('今日建议', "Today's plan"),
      subtitle: L('根据你的进度自动生成', 'Generated from your progress'),
    },
      suggestions.length === 0
        ? h(Empty, {
          icon: 'sparkles',
          title: L('保持节奏就好', 'Just keep going'),
          desc: L('今天的目标都完成了，休息一下也是学习的一部分。', 'All goals are done — rest is part of learning.'),
        })
        : h('div', null, suggestions.map(function (item) {
          return h('div', { key: item.key, className: 'ec-dash-suggestion' },
            h('span', { className: 'ec-dash-suggestion-ico' },
              h(Icon, { name: item.icon, size: 13 }),
            ),
            h('div', { className: 'ec-small', style: { flex: '1 1 auto', minWidth: 0 } }, item.text),
            item.action
              ? h(Btn, { size: 'sm', variant: 'outline', onClick: item.action.onClick }, item.action.label)
              : null,
          );
        })),
    ),
  );
}
