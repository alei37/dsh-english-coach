// ===== 学习统计 / Learning statistics =====
// Reads the exported STATE (/data/export) and turns it into motivating charts:
// 30-day trends, vocabulary distribution, per-skill practice totals, a 12-week
// heatmap and a table of the last two weeks. Everything is local data.

CSS_CHUNKS.push(`
.ec-stats-kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.ec-stats-kpi { min-width: 0; }
.ec-stats-block { display: flex; flex-direction: column; gap: 10px; }
.ec-stats-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; font-size: 12px; color: var(--ec-text-2); }
.ec-stats-legend-dot { width: 9px; height: 9px; border-radius: 3px; display: inline-block; margin-right: 5px; vertical-align: -1px; }
.ec-stats-bar-wrap { position: relative; width: 100%; max-width: 860px; }
.ec-stats-bar-wrap svg { display: block; width: 100%; height: auto; overflow: visible; }
.ec-stats-summary { display: flex; flex-wrap: wrap; gap: 8px 22px; padding-top: 4px; font-size: 12.5px; color: var(--ec-text-2); }
.ec-stats-summary b { color: var(--ec-text); font-variant-numeric: tabular-nums; font-weight: 650; }
.ec-stats-vocab-bar { display: flex; height: 12px; border-radius: 999px; overflow: hidden; background: var(--ec-surface-2); }
.ec-stats-vocab-seg { height: 100%; min-width: 0; }
.ec-stats-vocab-rows { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 18px; }
.ec-stats-vocab-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 12.5px; color: var(--ec-text-2); }
.ec-stats-vocab-row b { color: var(--ec-text); font-variant-numeric: tabular-nums; font-weight: 650; }
.ec-stats-skill-row { display: grid; grid-template-columns: 22px minmax(64px, 96px) minmax(0, 1fr) 78px; align-items: center; gap: 10px; padding: 7px 0; }
.ec-stats-skill-row + .ec-stats-skill-row { border-top: 1px solid var(--ec-border); }
.ec-stats-skill-icon { width: 22px; height: 22px; border-radius: 7px; display: inline-flex; align-items: center; justify-content: center; background: var(--ec-brand-soft); color: var(--ec-brand); }
.ec-stats-skill-name { font-size: 13px; color: var(--ec-text); font-weight: 550; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ec-stats-skill-meta { font-size: 11.5px; color: var(--ec-text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ec-stats-skill-value { text-align: right; font-size: 12.5px; font-variant-numeric: tabular-nums; color: var(--ec-text); font-weight: 600; }
.ec-stats-heat { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 3px; flex: 1 1 300px; width: 100%; max-width: 470px; min-width: 200px; }
.ec-stats-heat-cell { aspect-ratio: 1; border-radius: 3px; background: var(--ec-surface-2); }
.ec-stats-heat-cell[data-level="1"] { background: color-mix(in srgb, var(--ec-brand) 22%, var(--ec-surface-2)); }
.ec-stats-heat-cell[data-level="2"] { background: color-mix(in srgb, var(--ec-brand) 48%, var(--ec-surface-2)); }
.ec-stats-heat-cell[data-level="3"] { background: color-mix(in srgb, var(--ec-brand) 74%, var(--ec-surface-2)); }
.ec-stats-heat-cell[data-level="4"] { background: var(--ec-brand); }
.ec-stats-heat-wrap { display: flex; gap: 18px; align-items: flex-start; flex-wrap: wrap; }
.ec-stats-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.ec-stats-table th { text-align: right; font-weight: 550; color: var(--ec-text-3); padding: 6px 8px; border-bottom: 1px solid var(--ec-border); white-space: nowrap; font-size: 11.5px; }
.ec-stats-table th:first-child, .ec-stats-table td:first-child { text-align: left; }
.ec-stats-table td { text-align: right; padding: 6px 8px; border-bottom: 1px solid var(--ec-border); font-variant-numeric: tabular-nums; color: var(--ec-text-2); }
.ec-stats-table tr:last-child td { border-bottom: 0; }
.ec-stats-table td b { color: var(--ec-text); font-weight: 600; }
.ec-stats-empty-mini { font-size: 12.5px; color: var(--ec-text-3); padding: 14px 0 4px; }
.ec-out-trend-dims { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; }
.ec-out-trend-dim-top { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
.ec-out-trend-rows { display: flex; flex-direction: column; gap: 2px; margin-top: 12px; }
.ec-out-trend-row {
  display: flex; align-items: center; gap: 10px; padding: 7px 8px;
  border: 0; border-radius: 8px; background: transparent; cursor: pointer;
  text-align: left; color: var(--ec-text);
}
.ec-out-trend-row:hover { background: var(--ec-surface-2); }
.ec-out-trend-kind { font-size: 12.5px; font-weight: 600; min-width: 42px; }
.ec-out-trend-score { font-size: 12.5px; font-variant-numeric: tabular-nums; }
.ec-out-trend-when { margin-left: auto; }
/* --- 输出能力诊断（雅思 0–9 / 六级 15 分制分项条） --- */
.ec-out-diag { display: flex; flex-direction: column; gap: 16px; }
.ec-out-diag-block { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.ec-out-diag-block + .ec-out-diag-block { padding-top: 14px; border-top: 1px solid var(--ec-border); }
.ec-out-diag-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.ec-out-diag-head-title { font-size: 12px; font-weight: 650; letter-spacing: .02em; color: var(--ec-text-2); }
.ec-out-diag-legend {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: 11.5px; color: var(--ec-text-3); white-space: nowrap;
}
.ec-out-diag-legend-line { display: inline-block; width: 2px; height: 11px; border-radius: 2px; background: var(--ec-text-3); }
.ec-out-diag-group { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.ec-out-diag-group-title { font-size: 11.5px; font-weight: 600; color: var(--ec-text-3); padding: 4px 0 3px; }
.ec-out-diag-row { display: flex; align-items: center; gap: 10px; padding: 6px 0; min-width: 0; }
.ec-out-diag-label { flex: 0 0 auto; width: 96px; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.ec-out-diag-name { font-size: 12.5px; color: var(--ec-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ec-out-diag-key { font-size: 9.5px; line-height: 1.3; letter-spacing: .06em; color: var(--ec-text-3); text-transform: uppercase; }
.ec-out-diag-track {
  position: relative; flex: 1 1 auto; min-width: 0; height: 10px;
  border-radius: 999px; background: var(--ec-surface-2); overflow: visible;
}
.ec-out-diag-fill { display: block; height: 100%; border-radius: 999px; background: var(--ec-brand); transition: width .3s ease; }
.ec-out-diag-row[data-met="true"] .ec-out-diag-fill { background: var(--ec-ok); }
.ec-out-diag-row[data-short="true"] .ec-out-diag-fill { background: var(--ec-bad); }
.ec-out-diag-target {
  position: absolute; top: -3px; bottom: -3px; width: 2px; transform: translateX(-1px);
  border-radius: 2px; background: var(--ec-text-3); pointer-events: none;
}
.ec-out-diag-value {
  flex: 0 0 64px; text-align: right; font-size: 12.5px; font-weight: 650; color: var(--ec-text);
  font-variant-numeric: tabular-nums; white-space: nowrap;
}
.ec-out-diag-max { font-size: 11px; font-weight: 500; color: var(--ec-text-3); }
.ec-out-diag-count {
  flex: 0 0 44px; text-align: right; font-size: 11.5px; color: var(--ec-text-3);
  font-variant-numeric: tabular-nums; white-space: nowrap;
}
.ec-out-diag-flags { flex: 0 0 44px; display: flex; justify-content: flex-end; }
.ec-out-diag-empty-actions { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
@media (max-width: 720px) {
  .ec-out-diag { gap: 14px; }
  .ec-out-diag-row { gap: 8px; padding: 5px 0; }
  .ec-out-diag-label { width: 74px; }
  .ec-out-diag-name { font-size: 12px; }
  .ec-out-diag-key { display: none; }
  .ec-out-diag-track { height: 9px; }
  .ec-out-diag-target { top: -2px; bottom: -2px; }
  .ec-out-diag-value { flex-basis: 56px; font-size: 12px; }
  .ec-out-diag-count { flex-basis: 40px; font-size: 11px; }
  .ec-out-diag-flags { flex-basis: 42px; }
}
.ec-mistakes-toolbar { display: flex; flex-direction: column; gap: 8px; margin-bottom: 10px; }
.ec-mistakes-causes { display: flex; flex-wrap: wrap; gap: 6px; }
.ec-mistakes-cause {
  border: 1px solid var(--ec-border); background: var(--ec-surface); color: var(--ec-text-2);
  font-size: 12px; padding: 3px 10px; border-radius: 999px; cursor: pointer;
}
.ec-mistakes-cause:hover { background: var(--ec-surface-3); }
.ec-mistakes-cause.is-active { border-color: var(--ec-brand); color: var(--ec-brand); background: color-mix(in srgb, var(--ec-brand) 10%, transparent); }
.ec-mistakes-list { display: flex; flex-direction: column; gap: 10px; }
.ec-mistake {
  padding: 10px 12px; border-radius: 10px; background: var(--ec-surface-2);
  border-left: 3px solid color-mix(in srgb, var(--ec-warn) 55%, transparent);
}
.ec-mistake.is-resolved { border-left-color: color-mix(in srgb, var(--ec-ok) 55%, transparent); opacity: .85; }
.ec-mistake-top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
.ec-mistake-question { font-size: 13px; line-height: 1.6; color: var(--ec-text); margin-bottom: 4px; }
.ec-mistake-answers { display: flex; gap: 14px; flex-wrap: wrap; font-size: 12.5px; margin-bottom: 8px; }
.ec-mistake-yours { color: var(--ec-bad); }
.ec-mistake-correct { color: var(--ec-ok); font-weight: 600; }
.ec-mistake-controls { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.ec-mistake-cause-select { width: auto; min-width: 130px; }
.ec-mistake-note { flex: 1 1 220px; min-width: 0; }
@media (max-width: 760px) {
  .ec-stats-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ec-stats-vocab-rows { grid-template-columns: 1fr; }
  .ec-stats-skill-row { grid-template-columns: 22px minmax(56px, 76px) minmax(0, 1fr) 64px; }
}
`);

/** Parse `YYYY-MM-DD` into a local Date (no timezone surprises). */
function StatsParseDay(key) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''));
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Oldest → newest list of `count` day keys ending at `endKey`. */
function StatsDayRange(endKey, count) {
  const end = StatsParseDay(endKey) || new Date();
  const keys = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const day = new Date(end.getFullYear(), end.getMonth(), end.getDate() - offset);
    keys.push(ymd(day));
  }
  return keys;
}

function StatsNum(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

/** Sum every recorded day. */
function StatsTotals(days) {
  let reviews = 0;
  let newWords = 0;
  let minutes = 0;
  let activeDays = 0;
  for (const day of Object.values(days || {})) {
    if (!day || typeof day !== 'object') continue;
    const dayReviews = StatsNum(day.reviews);
    const dayNew = StatsNum(day.newWords);
    const dayMinutes = StatsNum(day.minutes);
    reviews += dayReviews;
    newWords += dayNew;
    minutes += dayMinutes;
    if (dayReviews + dayNew + dayMinutes > 0) activeDays += 1;
  }
  return { reviews, newWords, minutes, activeDays };
}

/** Count vocabulary states from the exported notebook (authoritative). */
function StatsVocab(words) {
  const counts = { newCount: 0, learningCount: 0, reviewingCount: 0, totalWords: 0 };
  if (!words || typeof words !== 'object') return counts;
  for (const card of Object.values(words)) {
    if (!card || typeof card !== 'object') continue;
    counts.totalWords += 1;
    const state = card.srs && typeof card.srs === 'object' ? card.srs.state : 'new';
    if (state === 'review') counts.reviewingCount += 1;
    else if (state === 'learning') counts.learningCount += 1;
    else counts.newCount += 1;
  }
  return counts;
}

/** One row per skill: attempts, best accuracy/score. */
function StatsSkillRows(practice) {
  const groups = practice && typeof practice === 'object' ? practice : {};
  const specs = [
    { id: 'listening', icon: 'headphones', label: L('听力', 'Listening') },
    { id: 'reading', icon: 'reading', label: L('阅读', 'Reading') },
  ];
  return specs.map((spec) => {
    const group = groups[spec.id] && typeof groups[spec.id] === 'object' ? groups[spec.id] : {};
    let attempts = 0;
    let best = 0;
    let bestLabel = '—';
    for (const entry of Object.values(group)) {
      if (!entry || typeof entry !== 'object') continue;
      attempts += StatsNum(entry.attempts);
      if (spec.id === 'reading' || spec.id === 'listening') {
        const total = StatsNum(entry.total);
        const correct = StatsNum(entry.bestCorrect);
        if (total > 0) {
          const percent = percentOf(correct, total);
          if (percent > best) {
            best = percent;
            bestLabel = `${Math.round(percent)}%`;
          }
        }
      } else if (spec.id === 'writing' || spec.id === 'translation') {
        const score = entry.lastScore;
        if (typeof score === 'number' && Number.isFinite(score)) {
          const percent = clampNumber((score / 15) * 100, 0, 100);
          if (percent > best) {
            best = percent;
            bestLabel = `${roundHalf(score)}/15`;
          }
        }
      } else if (spec.id === 'speaking') {
        best = Math.min(100, attempts * 20);
        bestLabel = L(`${attempts} 次练习`, `${attempts} tries`);
      }
    }
    if (spec.id === 'speaking') bestLabel = L(`${attempts} 次`, `${attempts} tries`);
    return { ...spec, attempts, best: clampNumber(Math.round(best), 0, 100), bestLabel };
  });
}

/** Stacked bar chart: reviews (soft) + new words (solid), one bar per day. */
function StatsBars({ dates, days, height }) {
  const chartHeight = height || 170;
  const width = 640;
  const padBottom = 20;
  const values = dates.map((date) => {
    const day = days[date] && typeof days[date] === 'object' ? days[date] : {};
    return { date, reviews: StatsNum(day.reviews), newWords: StatsNum(day.newWords) };
  });
  const max = Math.max(1, ...values.map((item) => item.reviews + item.newWords));
  const slot = width / Math.max(values.length, 1);
  const barWidth = Math.max(Math.min(slot - 3, 18), 1);
  const showEvery = values.length > 40 ? 10 : values.length > 14 ? 5 : 1;
  return h('div', { className: 'ec-stats-bar-wrap' },
    h('svg', { viewBox: `0 0 ${width} ${chartHeight}`, role: 'img', 'aria-label': L('每日学习趋势', 'Daily study trend') },
      values.map((item, index) => {
        const reviewH = ((chartHeight - padBottom) * item.reviews) / max;
        const newH = ((chartHeight - padBottom) * item.newWords) / max;
        const x = index * slot + (slot - barWidth) / 2;
        return h('g', { key: item.date },
          h('rect', {
            x,
            y: chartHeight - padBottom - reviewH,
            width: barWidth,
            height: Math.max(reviewH, item.reviews > 0 ? 1.5 : 0),
            rx: 1.5,
            fill: 'var(--ec-brand)',
            opacity: 0.32,
          }),
          h('rect', {
            x,
            y: chartHeight - padBottom - reviewH - newH,
            width: barWidth,
            height: Math.max(newH, item.newWords > 0 ? 1.5 : 0),
            rx: 1.5,
            fill: 'var(--ec-brand)',
          }),
          h('title', null, `${item.date} · ${L('复习', 'reviews')} ${item.reviews} · ${L('新词', 'new')} ${item.newWords}`),
          index % showEvery === 0 && values.length > 1
            ? h('text', {
              x: index * slot + slot / 2,
              y: chartHeight - 4,
              textAnchor: 'middle',
              fontSize: 8,
              fill: 'var(--ec-text-3)',
            }, item.date.slice(5))
            : null,
        );
      }),
    ),
  );
}

/** 84-day heatmap (12 columns × 7 rows). */
function StatsHeat({ days, dates }) {
  const counts = dates.map((date) => {
    const day = days[date] && typeof days[date] === 'object' ? days[date] : {};
    return StatsNum(day.reviews) + StatsNum(day.newWords) + (StatsNum(day.minutes) > 0 ? 1 : 0);
  });
  const max = Math.max(1, ...counts);
  const levelOf = (count) => {
    if (count <= 0) return 0;
    const ratio = count / max;
    if (ratio >= 0.7) return 4;
    if (ratio >= 0.4) return 3;
    if (ratio >= 0.18) return 2;
    return 1;
  };
  return h('div', { className: 'ec-stats-heat-wrap' },
    h('div', { className: 'ec-stats-heat', title: L('最近 12 周学习热力图', 'Last 12 weeks') },
      counts.map((count, index) => h('div', {
        key: dates[index],
        className: 'ec-stats-heat-cell',
        'data-level': String(levelOf(count)),
        title: `${dates[index]} · ${count}`,
      })),
    ),
    h('div', { className: 'ec-stats-legend' },
      h('span', null, L('学习强度', 'Intensity')),
      [0, 1, 2, 3, 4].map((level) => h('span', { key: level, style: { display: 'inline-flex', alignItems: 'center', gap: 4 } },
        h('span', { className: 'ec-stats-heat-cell', 'data-level': String(level), style: { width: 10, height: 10, display: 'inline-block' } }),
        h('span', { className: 'ec-muted', style: { fontSize: 11 } }, level === 0 ? '0' : String(level)),
      )),
    ),
  );
}


function StatsRealReading() {
  try {
    const history = RealPracticeReadingHistory();
    if (!history || typeof history !== 'object') return { done: 0, attempts: 0, avgPct: null };
    const entries = Object.keys(history).map((key) => ({ id: key, item: history[key] })).filter((entry) => entry.item && Number(entry.item.attempts) > 0);
    const attempts = entries.reduce((sum, entry) => sum + (Number(entry.item.attempts) || 0), 0);
    const percents = entries.map((entry) => {
      const maxScore = Number(entry.item.maxScore) || 0;
      if (maxScore <= 0) return null;
      return clampNumber((Number(entry.item.best) || 0) / maxScore * 100, 0, 100);
    }).filter((value) => value !== null);
    const avgPct = percents.length ? percents.reduce((left, right) => left + right, 0) / percents.length : null;
    return { done: entries.length, attempts, avgPct };
  } catch (error) {
    return { done: 0, attempts: 0, avgPct: null };
  }
}

function StatsRealListening() {
  try {
    const history = RealPracticeListeningHistory();
    if (!history || typeof history !== 'object') return { done: 0, best: null };
    const entries = Object.keys(history).map((key) => history[key]).filter((item) => item && Number(item.total) > 0);
    const bests = entries.map((item) => Number(item.score) || 0);
    return { done: entries.length, best: bests.length ? bests.reduce((left, right) => (right > left ? right : left), 0) : null };
  } catch (error) {
    return { done: 0, best: null };
  }
}

function StatsRealNumber(value) {
  if (value === null || value === undefined) return '—';
  const rounded = Math.round(Number(value) * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/** Skill rows from the real-paper records saved in this browser. */
function StatsLocalSkillRows(realReading, realListening) {
  return [
    {
      id: 'listening',
      icon: 'headphones',
      label: L('听力', 'Listening'),
      attempts: realListening.done,
      best: realListening.best === null ? 0 : clampNumber(Math.round(realListening.best / 248.5 * 100), 0, 100),
      bestLabel: realListening.best === null ? '—' : `${StatsRealNumber(realListening.best)}/248.5`,
    },
    {
      id: 'reading',
      icon: 'reading',
      label: L('阅读', 'Reading'),
      attempts: realReading.done,
      best: realReading.avgPct === null ? 0 : Math.round(realReading.avgPct),
      bestLabel: realReading.avgPct === null ? '—' : `${Math.round(realReading.avgPct)}%`,
    },
  ];
}

/** Count real-paper attempts per local day for the daily table. */
function StatsLocalDaily() {
  const out = {};
  const bump = (timestamp) => {
    const key = ymd(new Date(Number(timestamp) || 0));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return;
    out[key] = out[key] || { listening: 0, reading: 0 };
  };
  try {
    const listening = RealPracticeListeningHistory();
    Object.keys(listening).forEach((key) => {
      const at = Number(listening[key] && listening[key].at) || 0;
      if (!at) return;
      const day = ymd(new Date(at));
      out[day] = out[day] || { listening: 0, reading: 0 };
      out[day].listening += 1;
    });
    const reading = RealPracticeReadingHistory();
    Object.keys(reading).forEach((key) => {
      const at = Number(reading[key] && (reading[key].lastAt || reading[key].at)) || 0;
      if (!at) return;
      const day = ymd(new Date(at));
      out[day] = out[day] || { listening: 0, reading: 0 };
      out[day].reading += 1;
    });
  } catch (error) {
    return out;
  }
  return out;
}

// Keep the last successful snapshot so switching tabs re-renders instantly
// instead of flashing a full-page loading state on every visit.
let StatsViewCache = null;
// Same idea for the diagnosis card: keep the last history snapshot so the card
// does not blink through its empty state when the stats tab is reopened.
let StatsDiagnosisCache = null;

/** 输出训练（写作/翻译/口语）的分项均值与最近记录，用于定位短板维度。 */
function StatsOutputTrend(items) {
  const list = Array.isArray(items) ? items : [];
  const dimensions = {};
  for (const item of list) {
    const scores = (item && item.scores) || {};
    const criteria = scores.criteria && typeof scores.criteria === 'object' ? scores.criteria : {};
    const max = scores.scale === 'ielts' ? 9 : 15;
    for (const [key, value] of Object.entries(criteria)) {
      const n = Number(value);
      if (!Number.isFinite(n)) continue;
      const slot = dimensions[key] || (dimensions[key] = { sum: 0, count: 0, max });
      slot.sum += n;
      slot.count += 1;
      slot.max = Math.max(slot.max, max);
    }
  }
  const dims = Object.keys(dimensions)
    .map((key) => ({
      key,
      avg: dimensions[key].sum / dimensions[key].count,
      max: dimensions[key].max,
      count: dimensions[key].count,
    }))
    .sort((a, b) => a.avg / a.max - b.avg / b.max);
  return { rows: list.slice(0, 8), dims };
}

// --- 输出能力诊断 -----------------------------------------------------------
// 第二张输出卡：把最近 20 次写作 / 口语 / 翻译批改按评分维度求均值，按备考
// 轨道分块（雅思 0–9 官方四项 / 六级 15 分制），并把低于目标的分项标成短板。
// 只读历史记录：不发请求、不改接口契约、和上面的趋势卡并存。

/** 评分维度中英文名（与官方评分标准一一对应）。 */
const STATS_DIAG_LABELS = {
  TR: ['任务回应', 'Task Response'],
  TA: ['任务回应', 'Task Achievement'],
  CC: ['连贯衔接', 'Coherence & Cohesion'],
  LR: ['词汇资源', 'Lexical Resource'],
  GRA: ['语法多样', 'Grammatical Range'],
  FC: ['流利连贯', 'Fluency & Coherence'],
  P: ['发音', 'Pronunciation'],
  content: ['内容', 'Content'],
  organization: ['结构', 'Organization'],
  language: ['语言', 'Language'],
  fluency: ['流利', 'Fluency'],
  pronunciation: ['发音', 'Pronunciation'],
  vocabulary: ['词汇', 'Vocabulary'],
  grammar: ['语法', 'Grammar'],
  total: ['翻译总分', 'Translation total'],
};

/** 每个轨道 + 题型的固定展示顺序；`total` 取 scores.total，其余取 criteria。 */
const STATS_DIAG_KEYS = {
  'ielts:writing': ['TR', 'CC', 'LR', 'GRA'],
  'ielts:speaking': ['FC', 'LR', 'GRA', 'P'],
  'cet6:writing': ['content', 'organization', 'language'],
  'cet6:translation': ['total'],
  'cet6:speaking': ['fluency', 'pronunciation', 'vocabulary', 'grammar'],
};

/** 每块里的题型顺序：both 时雅思块在上、六级块在下。 */
const STATS_DIAG_GROUPS = {
  ielts: ['writing', 'speaking'],
  cet6: ['writing', 'translation', 'speaking'],
};

const STATS_DIAG_MAX = { ielts: 9, cet6: 15 };

/** 目标分缺省值（与设置页「雅思目标分」默认一致）。 */
const STATS_DIAG_BAND_FALLBACK = 6.5;

const STATS_DIAG_KIND_LABELS = {
  writing: ['写作', 'Writing'],
  translation: ['翻译', 'Translation'],
  speaking: ['口语', 'Speaking'],
};

/** profile.examTrack → 'cet6' | 'ielts' | 'both'（认不出就按六级单轨）。 */
function StatsDiagTrack(value) {
  const text = String(value === null || value === undefined ? '' : value).trim().toLowerCase();
  return text === 'ielts' || text === 'both' ? text : 'cet6';
}

/** 雅思目标分：profile.ieltsTargetBand || 6.5，收敛到 0–9 的刻度。 */
function StatsDiagBand(value) {
  const band = Number(value);
  if (!Number.isFinite(band) || band <= 0) return STATS_DIAG_BAND_FALLBACK;
  return clampNumber(band, 0, 9);
}

/** 一条批改记录属于哪个评分体系：mode 或 scores.scale 任一为 ielts 即雅思。 */
function StatsDiagScaleOf(item) {
  const scores = item && item.scores && typeof item.scores === 'object' ? item.scores : {};
  const mode = String(item && item.mode !== null && item.mode !== undefined ? item.mode : '').trim().toLowerCase();
  return mode === 'ielts' || scores.scale === 'ielts' ? 'ielts' : 'cet6';
}

/**
 * 一个题型在一套评分体系内的聚合：各分项 {sum, count} + 总分均值。
 * 只吃同一 scale 的记录，非数值分项直接跳过，所以任务1/任务2 混排也安全。
 */
function StatsDiagBucket(items, scale) {
  const dims = Object.create(null);
  const bucket = { dims, total: { sum: 0, count: 0 }, attempts: 0 };
  for (const item of Array.isArray(items) ? items : []) {
    if (!item || typeof item !== 'object') continue;
    if (StatsDiagScaleOf(item) !== scale) continue;
    bucket.attempts += 1;
    const scores = item.scores && typeof item.scores === 'object' ? item.scores : {};
    const criteria = scores.criteria && typeof scores.criteria === 'object' ? scores.criteria : {};
    for (const [key, value] of Object.entries(criteria)) {
      const score = Number(value);
      if (!Number.isFinite(score)) continue;
      const name = String(key);
      const slot = dims[name] || (dims[name] = { sum: 0, count: 0 });
      slot.sum += score;
      slot.count += 1;
    }
    const total = Number(scores.total);
    if (Number.isFinite(total) && total > 0) {
      bucket.total.sum += total;
      bucket.total.count += 1;
    }
  }
  return bucket;
}

/**
 * 该题型在该体系下的维度行（固定顺序），没有样本的维度不出现；
 * 记录里多出来的已知分项（例如雅思 task1 的 TA）补在末尾，避免信息丢失。
 */
function StatsDiagRows(bucket, scale, kind) {
  const keys = STATS_DIAG_KEYS[scale + ':' + kind] || [];
  const rows = [];
  const taken = Object.create(null);
  const push = (key, sum, count) => {
    if (!count) return;
    taken[key] = true;
    rows.push({ key, mean: sum / count, count });
  };
  for (const key of keys) {
    if (key === 'total') push('total', bucket.total.sum, bucket.total.count);
    else if (bucket.dims[key]) push(key, bucket.dims[key].sum, bucket.dims[key].count);
  }
  for (const key of Object.keys(bucket.dims)) {
    if (taken[key] || !Object.prototype.hasOwnProperty.call(STATS_DIAG_LABELS, key)) continue;
    push(key, bucket.dims[key].sum, bucket.dims[key].count);
  }
  return rows;
}

/** 一行横向条：名称 + 轨道（含目标竖线）+ 均值 + 样本数 (+ 短板)。 */
function StatsDiagBar(props) {
  const { row, scale, target, t } = props;
  const max = STATS_DIAG_MAX[scale] || 15;
  const withTarget = scale === 'ielts';
  const short = withTarget && row.mean < target;
  const met = withTarget && !short;
  const labels = STATS_DIAG_LABELS[row.key] || [String(row.key), String(row.key)];
  const fill = clampNumber((row.mean / max) * 100, 0, 100);
  const targetAt = clampNumber((target / 9) * 100, 0, 100);
  return h('div', {
    className: 'ec-out-diag-row',
    'data-short': short ? 'true' : undefined,
    'data-met': met ? 'true' : undefined,
  },
    h('div', { className: 'ec-out-diag-label', title: `${labels[0]} · ${row.key}` },
      h('span', { className: 'ec-out-diag-name' }, t(labels[0], labels[1])),
      h('span', { className: 'ec-out-diag-key' }, row.key),
    ),
    h('div', { className: 'ec-out-diag-track' },
      h('span', { className: 'ec-out-diag-fill', style: { width: `${fill.toFixed(1)}%` } }),
      withTarget
        ? h('span', {
          className: 'ec-out-diag-target',
          style: { left: `${targetAt.toFixed(2)}%` },
          title: t(`目标 Band ${target.toFixed(1)}`, `Target Band ${target.toFixed(1)}`),
        })
        : null,
    ),
    h('span', { className: 'ec-out-diag-value' },
      row.mean.toFixed(1),
      h('span', { className: 'ec-out-diag-max' }, ' / ' + max),
    ),
    h('span', { className: 'ec-out-diag-count' }, `${row.count} ` + t('次', '×')),
    withTarget
      ? h('span', { className: 'ec-out-diag-flags' }, short ? h(Pill, { tone: 'bad' }, t('短板', 'Gap')) : null)
      : null,
  );
}

/** 一个题型分组：有样本画条，没样本给出对应的去练习入口。 */
function StatsDiagGroup(props) {
  const { kind, rows, scale, target, go, t } = props;
  const labels = STATS_DIAG_KIND_LABELS[kind] || [String(kind), String(kind)];
  if (rows.length === 0) {
    return h(Empty, {
      icon: kind === 'speaking' ? 'mic' : kind === 'translation' ? 'languages' : 'pen',
      style: { padding: '16px 12px' },
      title: scale === 'ielts'
        ? t(`还没有雅思${labels[0]}评分`, `No IELTS ${labels[1].toLowerCase()} score yet`)
        : t(`还没有${labels[0]}批改记录`, `No ${labels[1].toLowerCase()} attempts yet`),
      desc: scale === 'ielts'
        ? t('交一次雅思卷，这里按官方四项给出均值。', 'Submit one IELTS attempt to see the four criteria averaged here.')
        : t('交一次卷，这里按六级分项给出均值。', 'Submit one attempt to see its criteria averages here.'),
      action: h(Btn, {
        size: 'sm',
        variant: 'outline',
        icon: 'arrow-right',
        onClick: () => go(kind),
      }, t('去' + labels[0], 'Go to ' + labels[1])),
    });
  }
  return h('div', { className: 'ec-out-diag-group' },
    h('div', { className: 'ec-out-diag-group-title' }, t(labels[0], labels[1])),
    rows.map((row) => h(StatsDiagBar, { key: row.key, row, scale, target, t })),
  );
}

/** 空状态里的「去写作 / 去翻译 / 去口语」入口（第一个用主按钮）。 */
function StatsDiagEntryButtons(props) {
  const { kinds, go, t } = props;
  return h('div', { className: 'ec-out-diag-empty-actions' }, kinds.map((kind, index) => {
    const labels = STATS_DIAG_KIND_LABELS[kind] || [String(kind), String(kind)];
    return h(Btn, {
      key: kind,
      size: 'sm',
      variant: index === 0 ? 'primary' : 'outline',
      icon: kind === 'speaking' ? 'mic' : kind === 'translation' ? 'languages' : 'pen',
      onClick: () => go(kind),
    }, t('去' + labels[0], 'Go to ' + labels[1]));
  }));
}

/** 一个备考轨道整块：雅思 0–9 官方四项 / 六级 15 分制（六级不画目标线）。 */
function StatsDiagBlock(props) {
  const { scale, groups, target, go, t } = props;
  const hasRows = groups.some((group) => group.rows.length > 0);
  const head = h('div', { className: 'ec-out-diag-head' },
    h('span', { className: 'ec-out-diag-head-title' },
      scale === 'ielts' ? t('雅思 · 0–9 分', 'IELTS · 0–9') : t('六级 · 15 分制', 'CET-6 · 15 points')),
    scale === 'ielts'
      ? h('span', { className: 'ec-out-diag-legend' },
        h('span', { className: 'ec-out-diag-legend-line' }),
        t(`目标 Band ${target.toFixed(1)}`, `Target Band ${target.toFixed(1)}`))
      : null,
  );
  if (!hasRows) {
    const kinds = STATS_DIAG_GROUPS[scale] || [];
    return h('div', { className: 'ec-out-diag-block', 'data-scale': scale }, head,
      h(Empty, {
        icon: 'chart',
        style: { padding: '18px 12px' },
        title: scale === 'ielts'
          ? t('还没有雅思批改记录', 'No IELTS attempts yet')
          : t('还没有六级批改记录', 'No CET-6 attempts yet'),
        desc: scale === 'ielts'
          ? t('雅思写作或口语交一次卷后，这里按官方四项给出均值。', 'Grade one IELTS writing or speaking attempt to see criteria averages.')
          : t('写作 / 翻译 / 口语交一次卷后，这里按分项给出均值。', 'Grade one writing, translation or speaking attempt to see averages.'),
        action: h(StatsDiagEntryButtons, { kinds, go, t }),
      }),
    );
  }
  return h('div', { className: 'ec-out-diag-block', 'data-scale': scale }, head,
    groups.map((group) => h(StatsDiagGroup, {
      key: group.kind,
      kind: group.kind,
      rows: group.rows,
      scale,
      target,
      go,
      t,
    })),
  );
}

/**
 * 输出能力诊断（纯展示函数，无 state、无请求、无副作用）。
 * props = { writing, speaking, translation, profile, track, go, L }：
 * 三组记录由调用方取回，这里只做聚合与渲染。
 */
function StatsOutputDiagnosis(props) {
  const t = typeof props.L === 'function' ? props.L : L;
  const go = typeof props.go === 'function' ? props.go : () => {};
  const profile = props.profile && typeof props.profile === 'object' ? props.profile : {};
  const track = StatsDiagTrack(props.track || profile.examTrack);
  const target = StatsDiagBand(profile.ieltsTargetBand);
  const lists = {
    writing: Array.isArray(props.writing) ? props.writing : [],
    speaking: Array.isArray(props.speaking) ? props.speaking : [],
    translation: Array.isArray(props.translation) ? props.translation : [],
  };
  const scales = track === 'both' ? ['ielts', 'cet6'] : [track];
  const blocks = scales.map((scale) => ({
    scale,
    groups: (STATS_DIAG_GROUPS[scale] || []).map((kind) => ({
      kind,
      rows: StatsDiagRows(StatsDiagBucket(lists[kind], scale), scale, kind),
    })),
  }));
  const hasRows = blocks.some((block) => block.groups.some((group) => group.rows.length > 0));
  const received = lists.writing.length + lists.speaking.length + lists.translation.length;
  const entryKinds = track === 'ielts' ? ['writing', 'speaking'] : ['writing', 'translation', 'speaking'];
  const title = t('输出能力诊断', 'Output diagnosis');
  const subtitle = t('最近 20 次写作 / 口语 / 翻译批改的分项均值；红色是低于目标的短板',
    'Criteria averages across your last 20 graded attempts; red rows sit below your target.');

  if (!hasRows) {
    return h(Card, { title, subtitle },
      h(Empty, {
        icon: 'pen',
        title: received > 0
          ? t('这批记录还没有可对比的分项', 'These attempts carry no criteria yet')
          : t('还没有输出批改记录', 'No graded output yet'),
        desc: t('写作 / 翻译 / 口语各交一次卷，这里会按评分维度给出均值和短板。',
          'Grade one writing, translation and speaking attempt and this card fills in.'),
        action: h(StatsDiagEntryButtons, { kinds: entryKinds, go, t }),
      }),
    );
  }

  return h(Card, { title, subtitle },
    h('div', { className: 'ec-out-diag' }, blocks.map((block) => h(StatsDiagBlock, {
      key: block.scale,
      scale: block.scale,
      groups: block.groups,
      target,
      go,
      t,
    }))),
  );
}

const STATS_MISTAKE_CAUSES = ['词汇障碍', '同义替换未识别', '长难句误解', '定位偏差', '粗心'];

/** 错题复盘：按错因统计、标记攻克、写笔记、跳回对应题库重做。 */
function StatsMistakes(props) {
  const { api, toast, go, L } = props;
  const [cause, setCause] = React.useState('');
  const [status, setStatus] = React.useState('open');
  const [nonce, setNonce] = React.useState(0);
  const [drafts, setDrafts] = React.useState({});
  const [saving, setSaving] = React.useState('');
  const request = useAsync(
    () => api.get('/mistakes?status=' + status + (cause ? '&cause=' + encodeURIComponent(cause) : '') + '&limit=100'),
    [cause, status, nonce],
  );

  function patch(id, body, label) {
    if (saving !== '') return;
    setSaving(id);
    api.post('/mistakes/update', Object.assign({ id }, body))
      .then(() => {
        if (label) toast(label, 'success');
        request.reload();
      })
      .catch((error) => toast(String(error && error.message ? error.message : error), 'error'))
      .finally(() => setSaving(''));
  }

  function remove(id) {
    if (saving !== '') return;
    setSaving(id);
    api.post('/mistakes/delete', { id })
      .then(() => request.reload())
      .catch((error) => toast(String(error && error.message ? error.message : error), 'error'))
      .finally(() => setSaving(''));
  }

  const data = request.data || {};
  const items = Array.isArray(data.items) ? data.items : [];
  const stats = data.stats || { total: 0, open: 0, resolved: 0, byCause: {} };
  return h(Card, {
    title: L('错题复盘', 'Mistake review'),
    subtitle: L('阅读 / 听力交卷自动收录；按错因定位薄弱环节，标记攻克或重做。',
      'Wrong answers from reading and listening, grouped by cause.'),
    right: request.loading ? h('span', { className: 'ec-spinner' }) : null,
  },
  h('div', { className: 'ec-mistakes-toolbar' },
    h(Segmented, {
      options: [{ value: 'open', label: L('待复盘 ' + stats.open, 'Open ' + stats.open) }, { value: 'resolved', label: L('已攻克 ' + stats.resolved, 'Fixed ' + stats.resolved) }],
      value: status,
      onChange: (next) => setStatus(next === 'resolved' ? 'resolved' : 'open'),
      size: 'sm',
    }),
    h('div', { className: 'ec-mistakes-causes' },
      h('button', {
        type: 'button',
        className: 'ec-mistakes-cause' + (cause === '' ? ' is-active' : ''),
        onClick: () => setCause(''),
      }, L('全部错因', 'All causes')),
      STATS_MISTAKE_CAUSES.map((name) => {
        const count = Number(stats.byCause && stats.byCause[name]) || 0;
        return h('button', {
          key: name,
          type: 'button',
          className: 'ec-mistakes-cause' + (cause === name ? ' is-active' : ''),
          onClick: () => setCause(cause === name ? '' : name),
        }, name + (count > 0 ? ' ' + count : ''));
      }),
    ),
  ),
  request.loading && items.length === 0
    ? h('div', { className: 'ec-stats-empty-mini' }, L('正在读取错题…', 'Loading mistakes…'))
    : items.length === 0
      ? h(Empty, {
        icon: 'target',
        title: status === 'resolved' ? L('还没有标记攻克的错题', 'No fixed mistakes yet') : L('这个筛选下没有错题', 'No mistakes in this filter'),
        desc: L('交卷时系统会自动把错题收进来；也可以切到「全部错因」看看。', 'Submit a reading/listening paper and wrong answers land here.'),
      })
      : h('div', { className: 'ec-mistakes-list' }, items.map((item) => {
        const draft = drafts[item.id] !== undefined ? drafts[item.id] : item.note;
        return h('div', { key: item.id, className: 'ec-mistake' + (item.resolved ? ' is-resolved' : '') },
          h('div', { className: 'ec-mistake-top' },
            h(Pill, { tone: item.source === 'listening' ? 'brand' : 'ok' },
              item.source === 'listening' ? L('听力', 'Listening') : L('阅读', 'Reading')),
            h('span', { className: 'ec-small ec-muted' },
              [item.paperTitle || item.paperId, item.sectionTitle, item.questionId ? L('第 ' + item.questionId + ' 题', 'Q' + item.questionId) : ''].filter(Boolean).join(' · ')),
            item.kind ? h('span', { className: 'ec-tiny ec-faint' }, String(item.kind)) : null,
            item.resolved ? h(Pill, { tone: 'ok' }, L('已攻克', 'Fixed')) : null,
          ),
          item.question ? h('div', { className: 'ec-mistake-question' }, String(item.question)) : null,
          h('div', { className: 'ec-mistake-answers' },
            h('span', { className: 'ec-mistake-yours' }, L('你的作答 ', 'Yours ') + (item.userAnswer || '—')),
            h('span', { className: 'ec-mistake-correct' }, L('正确答案 ', 'Correct ') + (item.correctAnswer || '—')),
          ),
          h('div', { className: 'ec-mistake-controls' },
            h('select', {
              className: 'ec-select ec-mistake-cause-select',
              value: item.cause || '',
              onChange: (event) => patch(item.id, { cause: event.target.value }, L('错因已记录', 'Cause saved')),
            },
            h('option', { value: '' }, L('选择错因…', 'Pick a cause…')),
            STATS_MISTAKE_CAUSES.map((name) => h('option', { key: name, value: name }, name)),
            ),
            h('input', {
              className: 'ec-input ec-mistake-note',
              value: draft === undefined ? '' : draft,
              placeholder: L('复盘笔记：错在哪、下次怎么避免', 'Review note: what went wrong, how to avoid it'),
              onChange: (event) => setDrafts(Object.assign({}, drafts, { [item.id]: event.target.value })),
            }),
            h(Btn, {
              size: 'sm',
              variant: 'ghost',
              icon: 'check',
              disabled: saving === item.id || draft === item.note,
              onClick: () => patch(item.id, { note: draft }, L('笔记已保存', 'Note saved')),
            }, L('保存笔记', 'Save note')),
            h(Btn, {
              size: 'sm',
              variant: item.resolved ? 'outline' : 'primary',
              icon: item.resolved ? 'rotate' : 'check',
              disabled: saving === item.id,
              onClick: () => patch(item.id, { resolved: !item.resolved }, item.resolved ? L('已重新打开', 'Reopened') : L('标记为已攻克', 'Marked as fixed')),
            }, item.resolved ? L('重新打开', 'Reopen') : L('标记攻克', 'Mark fixed')),
            h(Btn, {
              size: 'sm',
              variant: 'ghost',
              icon: 'arrow-right',
              onClick: () => go(item.source === 'listening' ? 'listening' : 'reading'),
            }, L('去重做', 'Practice')),
            h(Btn, {
              size: 'sm',
              variant: 'ghost',
              icon: 'trash',
              disabled: saving === item.id,
              onClick: () => remove(item.id),
            }, L('删除', 'Delete')),
          ),
        );
      })),
  );
}

/** `/output/history?kind=…` 的响应按固定顺序取回 → 该题型的记录数组。 */
function StatsDiagList(pages, index) {
  if (!Array.isArray(pages)) return [];
  const page = pages[index];
  return page && Array.isArray(page.items) ? page.items : [];
}

function StatsView(props) {
  const { api, stats: bootStats, go, L } = props;
  const [range, setRange] = React.useState(30);
  const now = useNow(60000, true);
  const request = useAsync(() => api.get('/data/export'), []);
  const outputRequest = useAsync(() => api.get('/output/history?limit=20'), []);
  const outputTrend = StatsOutputTrend(outputRequest.data && outputRequest.data.items);
  // 输出能力诊断：三类记录分开取（写作 / 口语 / 翻译各 20 条），与上面的趋势卡并存。
  const outputDiagnosisRequest = useAsync(() => Promise.all([
    api.get('/output/history?kind=writing&limit=20'),
    api.get('/output/history?kind=speaking&limit=20'),
    api.get('/output/history?kind=translation&limit=20'),
  ]), []);
  if (outputDiagnosisRequest.data) StatsDiagnosisCache = outputDiagnosisRequest.data;
  const diagnosisPages = outputDiagnosisRequest.data || StatsDiagnosisCache;
  const diagnosisLists = {
    writing: StatsDiagList(diagnosisPages, 0),
    speaking: StatsDiagList(diagnosisPages, 1),
    translation: StatsDiagList(diagnosisPages, 2),
  };
  const examTrack = (props.profile && props.profile.examTrack)
    || (props.examInfo && props.examInfo.track)
    || 'cet6';
  if (request.data) StatsViewCache = request.data;
  const cached = request.data || StatsViewCache;
  const loading = request.loading && !cached;
  const error = request.error && !cached ? request.error : null;
  const payload = cached || {};
  const state = payload;
  const days = state && state.days && typeof state.days === 'object' ? state.days : {};
  const words = state && state.words && typeof state.words === 'object' ? state.words : {};
  const todayKey = ymd(now || new Date());
  const rangeDates = StatsDayRange(todayKey, range);
  const rangeDays = {};
  for (const date of rangeDates) rangeDays[date] = days[date];
  const totals = StatsTotals(days);
  const rangeTotals = StatsTotals(rangeDays);
  const heatDates = StatsDayRange(todayKey, 84);
  const vocab = StatsVocab(words);
  const realReading = StatsRealReading();
  const realListening = StatsRealListening();
  const skillRows = StatsLocalSkillRows(realReading, realListening);
  const localDaily = StatsLocalDaily();
  const accuracy7d = bootStats && Number.isFinite(Number(bootStats.accuracy7d))
    ? Math.round(clampNumber(Number(bootStats.accuracy7d), 0, 1) * 100)
    : null;
  const detailDates = StatsDayRange(todayKey, 14).reverse();
  const isTotallyEmpty = totals.activeDays === 0 && realReading.done === 0 && realListening.done === 0;
  const vocabTotal = Math.max(1, vocab.totalWords);
  const segments = [
    { key: 'new', label: L('未开始', 'New'), value: vocab.newCount, color: 'var(--ec-brand)', opacity: 0.28 },
    { key: 'learning', label: L('学习中', 'Learning'), value: vocab.learningCount, color: 'var(--ec-brand)', opacity: 0.55 },
    { key: 'review', label: L('复习中', 'Reviewing'), value: vocab.reviewingCount, color: 'var(--ec-brand)', opacity: 0.88 },
  ];

  if (loading) return h(Loading, { label: L('正在汇总学习数据…', 'Crunching your study data…'), rows: 5 });
  if (error) return h(ErrorNotice, { error, onRetry: request.reload });

  if (isTotallyEmpty) {
    return h(Card, {
      title: L('还没有学习数据', 'No study data yet'),
      subtitle: L('完成第一次复习或一套真题练习后，这里会展示趋势、正确率和掌握情况。', 'Finish a review session or a mock exam and your trends will appear here.'),
    },
      h(Empty, {
        icon: 'chart',
        title: L('数据统计从第一天开始', 'Stats start on day one'),
        desc: L('今天先过一遍到期单词，统计页就会亮起来。', 'Review your due words today and this page lights up.'),
        action: h(Btn, { variant: 'primary', icon: 'bolt', onClick: () => go('vocabulary') }, L('开始学习', 'Start')),
      }),
    );
  }

  return h('div', { className: 'ec-stats-block' },
    h('div', { className: 'ec-row-between' },
      h(SectionHead, {
        title: L('学习统计', 'Learning stats'),
        desc: L('基于本地学习记录汇总，每天都会自动更新 · 越练越有动力', 'Aggregated from your local study log, updated automatically.'),
        first: true,
      }),
      h('div', { className: 'ec-row' },
        h(Btn, {
          size: 'sm',
          icon: 'refresh',
          onClick: () => {
            request.reload();
            if (typeof props.reload === 'function') props.reload();
          },
        }, L('刷新', 'Refresh')),
        h(Btn, { size: 'sm', variant: 'primary', icon: 'bolt', onClick: () => go('vocabulary') }, L('继续学习', 'Keep learning')),
      ),
    ),

    h(Card, { title: L('学习总览', 'Study overview'), subtitle: L('从开始使用至今累计', 'All-time totals') },
      h('div', { className: 'ec-stats-kpis' },
        h(Stat, { value: String(totals.activeDays), label: L('学习天数', 'Study days'), hint: L('有学习记录的天数', 'days with activity'), tone: 'brand' }),
        h(Stat, { value: `${Math.round(totals.minutes)}`, label: L('累计分钟', 'Minutes'), hint: L('有效学习时长', 'focused time'), tone: 'ok' }),
        h(Stat, { value: String(totals.reviews), label: L('累计复习', 'Reviews'), hint: L('单词复习次数', 'word reviews'), tone: 'brand' }),
        h(Stat, { value: String(totals.newWords), label: L('累计新词', 'New words'), hint: L('新学单词数', 'words learned') }),
        h(Stat, {
          value: accuracy7d === null ? '—' : `${accuracy7d}%`,
          label: L('近 7 天正确率', '7-day accuracy'),
          hint: L('复习四档评分综合', 'from your ratings'),
          tone: accuracy7d === null ? 'brand' : accuracy7d >= 80 ? 'ok' : accuracy7d >= 60 ? 'warn' : 'bad',
        }),
      ),
    ),

    h(Card, {
      title: L('学习趋势', 'Study trend'),
      subtitle: L(`最近 ${range} 天的复习量与新词量`, `Reviews and new words over the last ${range} days`),
      right: h(Segmented, {
        options: [7, 30, 90].map((value) => ({ value: String(value), label: L(`${value} 天`, `${value}d`) })),
        value: String(range),
        onChange: (next) => setRange(Number(next) || 30),
        size: 'sm',
      }),
    },
      h(StatsBars, { dates: rangeDates, days }),
      h('div', { className: 'ec-stats-legend' },
        h('span', null, h('span', { className: 'ec-stats-legend-dot', style: { background: 'var(--ec-brand)', opacity: 0.32 } }), L('复习', 'Reviews')),
        h('span', null, h('span', { className: 'ec-stats-legend-dot', style: { background: 'var(--ec-brand)' } }), L('新词', 'New words')),
      ),
      h('div', { className: 'ec-stats-summary' },
        h('span', null, L('复习 ', 'Reviews '), h('b', null, String(rangeTotals.reviews)), L(' 次', '')),
        h('span', null, L('新词 ', 'New '), h('b', null, String(rangeTotals.newWords)), L(' 个', '')),
        h('span', null, L('学习 ', 'Studied '), h('b', null, String(Math.round(rangeTotals.minutes))), L(' 分钟', ' min')),
        h('span', null, L('活跃 ', 'Active '), h('b', null, String(rangeTotals.activeDays)), L(' 天', ' days')),
      ),
    ),

    h(Card, {
      title: L('输出训练趋势', 'Output trend'),
      subtitle: L('写作 / 翻译 / 口语最近批改的分项均值（越靠前越需要补）', 'Recent writing / translation / speaking criteria, weakest first'),
    },
    outputRequest.loading
      ? h('div', { className: 'ec-stats-empty-mini' }, L('正在读取批改记录…', 'Loading attempts…'))
      : outputTrend.rows.length === 0
        ? h('div', { className: 'ec-stats-empty-mini' },
          L('还没有批改记录：去「写作 / 翻译 / 口语」交一次卷，这里就会出现分项趋势。',
            'No graded attempts yet — submit one in Writing / Translation / Speaking.'))
        : h('div', null,
          h('div', { className: 'ec-out-trend-dims' }, outputTrend.dims.map((dim) =>
            h('div', { key: dim.key, className: 'ec-out-trend-dim' },
              h('div', { className: 'ec-out-trend-dim-top' },
                h('span', { className: 'ec-small' }, OutDimLabel(dim.key)),
                h('span', { className: 'ec-small ec-muted' }, dim.avg.toFixed(1) + ' / ' + dim.max + ' · ' + dim.count + L(' 次', 'x')),
              ),
              h(ProgressBar, {
                value: dim.avg,
                total: dim.max,
                tone: dim.avg / dim.max >= 0.7 ? 'ok' : dim.avg / dim.max >= 0.5 ? 'brand' : 'warn',
              }),
            ))),
          h('div', { className: 'ec-out-trend-rows' }, outputTrend.rows.map((item, index) =>
            h('button', {
              key: item.id || index,
              type: 'button',
              className: 'ec-out-trend-row',
              onClick: () => go(item.kind === 'speaking' ? 'speaking' : item.kind === 'translation' ? 'translation' : 'writing'),
            },
            h('span', { className: 'ec-out-trend-kind' }, OutKindLabel(item.kind)),
            h('span', { className: 'ec-out-trend-score' }, OutScoreText(item)),
            h('span', { className: 'ec-small ec-muted ec-out-trend-when' }, fmtDateTime(item.at)),
            ))),
        ),
    ),

    h(StatsOutputDiagnosis, {
      writing: diagnosisLists.writing,
      speaking: diagnosisLists.speaking,
      translation: diagnosisLists.translation,
      profile: props.profile || null,
      track: examTrack,
      go,
      L,
    }),

    h(StatsMistakes, { api, toast, go, L }),

    h('div', { className: 'ec-grid-2' },
      h(Card, { title: L('词汇掌握', 'Vocabulary'), subtitle: L(`生词本共 ${vocab.totalWords} 个词`, `${vocab.totalWords} words in your notebook`) },
        h('div', { className: 'ec-stats-vocab-bar' },
          segments.map((segment) => h('div', {
            key: segment.key,
            className: 'ec-stats-vocab-seg',
            title: `${segment.label} ${segment.value}`,
            style: {
              width: `${(segment.value / vocabTotal) * 100}%`,
              background: segment.color,
              opacity: segment.opacity,
            },
          })),
        ),
        h('div', { className: 'ec-stats-vocab-rows', style: { marginTop: 12 } },
          segments.map((segment) => h('div', { key: segment.key, className: 'ec-stats-vocab-row' },
            h('span', null,
              h('span', { className: 'ec-stats-legend-dot', style: { background: segment.color, opacity: segment.opacity } }),
              segment.label,
            ),
            h('b', null, String(segment.value)),
          )),
          h('div', { className: 'ec-stats-vocab-row' },
            h('span', null, L('今日新词', 'New today')),
            h('b', null, String(bootStats && bootStats.today ? StatsNum(bootStats.today.newWords) : 0)),
          ),
          h('div', { className: 'ec-stats-vocab-row' },
            h('span', null, L('今日复习', 'Reviews today')),
            h('b', null, String(bootStats && bootStats.today ? StatsNum(bootStats.today.reviews) : 0)),
          ),
        ),
      ),

      h(Card, { title: L('技能练习', 'Skill practice'), subtitle: L('基于本机真题记录', 'From your real-paper records') },
        skillRows.length ? h('div', null, skillRows.map((row) => h('div', { key: row.id, className: 'ec-stats-skill-row' },
          h('span', { className: 'ec-stats-skill-icon' }, h(Icon, { name: row.icon, size: 13 })),
          h('div', { style: { minWidth: 0 } },
            h('div', { className: 'ec-stats-skill-name' }, row.label),
            h('div', { className: 'ec-stats-skill-meta' }, L(`${row.attempts} 次练习`, `${row.attempts} attempts`)),
          ),
          h('div', { style: { minWidth: 0 } }, h(ProgressBar, { value: row.best, total: 100, tone: row.best >= 80 ? 'ok' : row.best >= 60 ? 'warn' : 'brand' })),
          h('div', { className: 'ec-stats-skill-value' }, row.attempts ? row.bestLabel : '—'),
        ))) : h('div', { className: 'ec-stats-empty-mini' }, L('还没有真题练习记录。', 'No past-paper practice yet.')),
      ),
    ),

    h(Card, { title: L('真题训练', 'Real exam practice'), subtitle: L('历年真题练习记录（只存本机）', 'Real papers — records stored locally') },
      (function () {
        const reading = realReading;
        const listening = realListening;
        return h('div', null,
          h('div', { className: 'ec-stats-vocab-row' },
            h('span', null, L('真题阅读', 'Real reading')),
            h('b', null, `${reading.done} ${L('项', 'sections')} · ${L('平均正确率', 'avg accuracy')} ${reading.avgPct === null ? '—' : `${Math.round(reading.avgPct)}%`}`),
          ),
          h('div', { className: 'ec-stats-vocab-row' },
            h('span', null, L('真题听力', 'Real listening')),
            h('b', null, `${listening.done} ${L('套', 'papers')} · ${L('最高', 'best')} ${StatsRealNumber(listening.best)} / 248.5`),
          ),
          h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 6 } },
            L('真题阅读/听力成绩保存在本机浏览器，统计页在此汇总。', 'Real-paper scores live in this browser; totals are shown here.')),
        );
      })(),
    ),


    h(Card, { title: L('学习热力图', 'Study heatmap'), subtitle: L('最近 12 周，颜色越深学习越活跃', 'Last 12 weeks — darker means busier') },
      h(StatsHeat, { days, dates: heatDates }),
    ),

    h(Card, { title: L('每日明细', 'Daily breakdown'), subtitle: L('最近 14 天', 'Last 14 days') },
      h('div', { style: { overflowX: 'auto' } },
        h('table', { className: 'ec-stats-table' },
          h('thead', null, h('tr', null,
            h('th', null, L('日期', 'Date')),
            h('th', null, L('复习', 'Reviews')),
            h('th', null, L('新词', 'New')),
            h('th', null, L('听力', 'Listening')),
            h('th', null, L('阅读', 'Reading')),
            h('th', null, L('分钟', 'Minutes')),
          )),
          h('tbody', null, detailDates.map((date) => {
            const day = days[date] && typeof days[date] === 'object' ? days[date] : {};
            const empty = StatsNum(day.reviews) + StatsNum(day.newWords) + StatsNum(day.minutes) === 0;
            return h('tr', { key: date },
              h('td', { style: empty ? { color: 'var(--ec-text-3)' } : null }, fmtDate(date, false)),
              h('td', null, h('b', null, String(StatsNum(day.reviews)))),
              h('td', null, h('b', null, String(StatsNum(day.newWords)))),
              h('td', null, String(StatsNum(day.listening) + (localDaily[date] ? localDaily[date].listening : 0))),
              h('td', null, String(StatsNum(day.reading) + (localDaily[date] ? localDaily[date].reading : 0))),
              h('td', null, h('b', null, String(StatsNum(day.minutes)))),
            );
          })),
        ),
      ),
    ),
  );
}
