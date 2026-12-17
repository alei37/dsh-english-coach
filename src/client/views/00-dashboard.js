// ===== DashboardView — overview =====
// The overview tab aggregates everything the App already loaded via
// /bootstrap (stats / profile / words / realSummary) into: four KPI cards,
// the daily-goal ring + progress bars, the learning entry points, vocabulary
// totals, a 14-day heatmap and rule-based suggestions. The only extra request
// is GET /activity?limit=8 for the recent activity feed.
// A newer host also ships profile.examTrack / ieltsTargetBand / ieltsExamDate
// and examInfo.ielts, which turns the KPI row into a CET-6 + IELTS dual-track
// countdown; with an older host every helper falls back to the CET-6 layout.

CSS_CHUNKS.push(`
.ec-dash-heat-cell { transition: transform .12s ease; }
.ec-dash-heat-cell:hover { transform: scale(1.3); }
.ec-dash-skill-card {
  display: flex; flex-direction: column; align-items: flex-start; gap: 3px;
  width: 100%; text-align: left; font: inherit; color: inherit; cursor: pointer;
  padding: 12px 14px; border-radius: var(--ec-radius);
  border: 1px solid var(--ec-border);
  background: var(--ec-surface);
  transition: border-color .15s ease, transform .15s ease;
}
.ec-dash-skill-card:hover { border-color: var(--ec-brand); transform: translateY(-1px); }
.ec-dash-skill-card:active { transform: none; }
.ec-dash-activity-row {
  display: flex; align-items: center; gap: 10px; padding: 7px 0;
  border-bottom: 1px dashed var(--ec-border);
}
.ec-dash-activity-row:last-child { border-bottom: 0; padding-bottom: 0; }
.ec-dash-activity-ico {
  flex: 0 0 auto; width: 26px; height: 26px; border-radius: 8px;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--ec-surface-2);
  color: var(--ec-text-2);
}
.ec-dash-ellipsis { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ec-dash-suggestion {
  display: flex; align-items: flex-start; gap: 10px; padding: 8px 0;
  border-bottom: 1px dashed var(--ec-border);
}
.ec-dash-suggestion:last-child { border-bottom: 0; padding-bottom: 0; }
.ec-dash-suggestion-ico {
  flex: 0 0 auto; width: 24px; height: 24px; border-radius: 7px;
  display: inline-flex; align-items: center; justify-content: center;
  background: color-mix(in srgb, var(--ec-brand) 12%, transparent);
  color: var(--ec-brand);
}
`);

CSS_CHUNKS.push(`
.ec-dash-radar { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 20px; align-items: center; }
@media (max-width: 720px) { .ec-dash-radar { grid-template-columns: minmax(0, 1fr); justify-items: center; } }
.ec-dash-radar-legend { display: grid; gap: 8px; min-width: 0; width: 100%; }
.ec-dash-radar-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 12px; color: var(--ec-text-2); }
.ec-dash-radar-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; margin-right: 7px; background: var(--ec-brand); }
`);

// Dual exam track: a light track badge in the hero and the IELTS KPI card.
CSS_CHUNKS.push(`
.ec-dash-track-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.ec-dash-track-pill {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 0; border: 0; border-radius: 999px;
  background: none; font: inherit; color: inherit; cursor: pointer;
}
.ec-dash-track-pill .ec-pill { transition: box-shadow .16s ease; }
.ec-dash-track-pill:hover .ec-pill { box-shadow: 0 0 0 3px color-mix(in srgb, var(--ec-brand) 12%, transparent); }
.ec-dash-track-pill:focus-visible { outline: 2px solid var(--ec-brand); outline-offset: 2px; }
.ec-dash-track-switch {
  font-size: 11px; font-weight: 560; color: var(--ec-text-3);
  text-decoration: underline; text-underline-offset: 2px;
}
.ec-dash-track-pill:hover .ec-dash-track-switch { color: var(--ec-brand); }
.ec-dash-kpi-ielts {
  border-color: color-mix(in srgb, var(--ec-ok) 26%, var(--ec-border));
  background: linear-gradient(180deg, color-mix(in srgb, var(--ec-ok) 5%, var(--ec-surface)), var(--ec-surface));
}
.ec-dash-kpi-ielts:hover { border-color: color-mix(in srgb, var(--ec-ok) 42%, var(--ec-border)); }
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

// First-screen focus: one gap-driven column (tighter than stacked card
// margins), the "today's tasks" card right under the hero, and the remaining
// cards grouped into even two-up rows so the first screen is not a wall of
// cards. Order in the markup follows the visual order (no CSS `order`).
CSS_CHUNKS.push(`
.ec-dash { display: grid; gap: 12px; }
.ec-dash > .ec-card + .ec-card { margin-top: 0; }
.ec-dash-split {
  display: grid; gap: 12px; align-items: start;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
}
.ec-dash-split > .ec-card + .ec-card { margin-top: 0; }

/* --- today's tasks --- */
.ec-dash-focus-card {
  border-color: color-mix(in srgb, var(--ec-brand) 22%, var(--ec-border));
  box-shadow: var(--ec-shadow-md);
}
.ec-dash-focus {
  display: grid; gap: 12px; align-items: start;
  grid-template-columns: minmax(0, 1fr) clamp(220px, 26%, 300px);
}
.ec-dash-todos { display: grid; gap: 8px; min-width: 0; }
.ec-dash-todo {
  display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center;
  gap: 12px; padding: 10px 12px; border-radius: var(--ec-radius-sm);
  border: 1px solid var(--ec-border);
  background: color-mix(in srgb, var(--ec-surface-2) 55%, transparent);
  transition: border-color .14s ease, background .14s ease;
}
.ec-dash-todo:hover { border-color: color-mix(in srgb, var(--ec-brand) 38%, var(--ec-border)); }
.ec-dash-todo[data-done="true"] {
  background: color-mix(in srgb, var(--ec-ok) 7%, var(--ec-surface));
  border-color: color-mix(in srgb, var(--ec-ok) 26%, var(--ec-border));
}
.ec-dash-todo-ico {
  display: inline-flex; align-items: center; justify-content: center;
  width: 30px; height: 30px; border-radius: 9px;
  background: color-mix(in srgb, var(--ec-brand) 11%, transparent);
  color: var(--ec-brand);
}
.ec-dash-todo[data-done="true"] .ec-dash-todo-ico {
  background: color-mix(in srgb, var(--ec-ok) 14%, transparent);
  color: var(--ec-ok);
}
.ec-dash-todo-main { min-width: 0; }
.ec-dash-todo-head { display: flex; align-items: center; gap: 6px; }
.ec-dash-todo-title { font-size: 13.5px; font-weight: 660; color: var(--ec-text); }
.ec-dash-todo-meta { margin-top: 2px; font-size: 11.5px; line-height: 1.5; color: var(--ec-text-2); }

/* --- daily 4-step flow --- */
.ec-dash-flow { display: grid; gap: 8px; min-width: 0; }
.ec-dash-flow-step {
  display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center;
  gap: 12px; padding: 10px 12px; border-radius: var(--ec-radius-sm);
  border: 1px solid var(--ec-border);
  background: color-mix(in srgb, var(--ec-surface-2) 55%, transparent);
  transition: border-color .14s ease, background .14s ease, box-shadow .14s ease;
}
.ec-dash-flow-step:hover { border-color: color-mix(in srgb, var(--ec-brand) 38%, var(--ec-border)); }
.ec-dash-flow-step[data-done="true"] {
  background: color-mix(in srgb, var(--ec-ok) 7%, var(--ec-surface));
  border-color: color-mix(in srgb, var(--ec-ok) 26%, var(--ec-border));
}
.ec-dash-flow-step[data-current="true"] {
  border-color: color-mix(in srgb, var(--ec-brand) 42%, var(--ec-border));
  background: color-mix(in srgb, var(--ec-brand) 8%, var(--ec-surface));
  box-shadow: var(--ec-shadow-sm);
}
.ec-dash-flow-no {
  display: inline-flex; align-items: center; justify-content: center;
  width: 30px; height: 30px; border-radius: 9px;
  border: 1px solid var(--ec-border);
  background: var(--ec-surface-2); color: var(--ec-text-2);
  font-size: 14px; font-weight: 700; line-height: 1;
}
.ec-dash-flow-step[data-current="true"] .ec-dash-flow-no {
  border-color: color-mix(in srgb, var(--ec-brand) 40%, var(--ec-border));
  background: color-mix(in srgb, var(--ec-brand) 13%, transparent);
  color: var(--ec-brand);
}
.ec-dash-flow-step[data-done="true"] .ec-dash-flow-no {
  border-color: color-mix(in srgb, var(--ec-ok) 34%, var(--ec-border));
  background: color-mix(in srgb, var(--ec-ok) 14%, transparent);
  color: var(--ec-ok);
}
.ec-dash-flow-main { min-width: 0; }
.ec-dash-flow-head { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.ec-dash-flow-title { font-size: 13.5px; font-weight: 660; color: var(--ec-text); }
.ec-dash-flow-desc { margin-top: 2px; font-size: 12px; line-height: 1.5; color: var(--ec-text-2); }
.ec-dash-flow-meta { margin-top: 2px; font-size: 11.5px; line-height: 1.5; color: var(--ec-text-3); }
.ec-dash-flow-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
.ec-dash-flow-link {
  border: 0; background: transparent; padding: 2px 4px; cursor: pointer;
  color: var(--ec-brand); font: inherit; font-size: 11.5px; text-decoration: underline dotted;
}
.ec-dash-flow-link:focus-visible { outline: 2px solid var(--ec-brand); outline-offset: 2px; border-radius: 4px; }
.ec-dash-flow-done {
  display: flex; align-items: center; gap: 7px;
  padding: 9px 12px; border-radius: var(--ec-radius-sm);
  border: 1px solid color-mix(in srgb, var(--ec-ok) 30%, var(--ec-border));
  background: color-mix(in srgb, var(--ec-ok) 8%, var(--ec-surface));
  color: var(--ec-ok); font-size: 12.5px; font-weight: 600;
}
@media (max-width: 720px) {
  .ec-dash-flow-step { grid-template-columns: auto minmax(0, 1fr); }
  .ec-dash-flow-actions { grid-column: 1 / -1; justify-content: flex-start; padding-left: 42px; }
}

/* --- two-track progress (review track + new-word track + minutes) --- */
.ec-dash-tracks {
  display: grid; gap: 10px; align-content: start;
  padding: 12px 13px; border-radius: var(--ec-radius-sm);
  border: 1px solid color-mix(in srgb, var(--ec-brand) 14%, var(--ec-border));
  background: color-mix(in srgb, var(--ec-surface-2) 60%, transparent);
}
.ec-dash-tracks-head {
  display: flex; align-items: center; gap: 7px;
  font-size: 11.5px; font-weight: 620; letter-spacing: .2px; color: var(--ec-text-2);
}
.ec-dash-tracks-head > svg { color: var(--ec-brand); flex: 0 0 auto; }
.ec-dash-tracks-tag {
  margin-left: auto; padding: 1px 8px; border-radius: 999px;
  font-size: 11px; font-weight: 640; color: var(--ec-brand);
  background: color-mix(in srgb, var(--ec-brand) 11%, transparent);
}
.ec-dash-tracks-ring { display: grid; place-items: center; }
.ec-dash-tracks-bars { min-width: 0; }
.ec-dash-tracks-bars > div:last-child { margin-bottom: 0 !important; }

@media (max-width: 860px) {
  .ec-dash-focus { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 560px) {
  .ec-dash { gap: 10px; }
}
@media (max-width: 420px) {
  .ec-dash-todo { grid-template-columns: auto minmax(0, 1fr); }
  .ec-dash-todo > .ec-btn { grid-column: 1 / -1; justify-self: start; }
}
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
  return { background: `color-mix(in srgb, var(--ec-brand) ${alpha}%, transparent)` };
}

// --- dual exam track (CET-6 / IELTS) --------------------------------------
// Every helper below tolerates an older host that does not ship the new
// profile / examInfo fields: the values then collapse to the CET-6-only
// dashboard the view rendered before.

const DASH_TRACK_VALUES = ['cet6', 'ielts', 'both'];

/** One raw track value → 'cet6' | 'ielts' | 'both', or '' when unknown. */
function DashboardTrackValue(value) {
  const text = String(value === null || value === undefined ? '' : value).trim().toLowerCase();
  return DASH_TRACK_VALUES.indexOf(text) >= 0 ? text : '';
}

/** Effective track: profile.examTrack wins, then examInfo.track, else cet6. */
function DashboardTrack(profile, examInfo) {
  const fromProfile = DashboardTrackValue(profile && profile.examTrack);
  if (fromProfile) return fromProfile;
  const fromExamInfo = DashboardTrackValue(examInfo && examInfo.track);
  if (fromExamInfo) return fromExamInfo;
  return 'cet6';
}

/** Badge label + pill tone for a normalized track. */
function DashboardTrackLabel(track) {
  if (track === 'ielts') return { zh: '雅思', en: 'IELTS', tone: 'ok' };
  if (track === 'both') return { zh: '双轨', en: 'Dual track', tone: 'brand' };
  return { zh: '六级', en: 'CET-6', tone: 'brand' };
}

/** Strict local 'YYYY-MM-DD' text, or '' when the value is not a real date. */
function DashboardDateText(value) {
  const text = String(value === null || value === undefined ? '' : value).trim().slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return '';
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) return '';
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return '';
  return text;
}

/** 'YYYY/MM/DD' from a validated date, formatted without any UTC shift. */
function DashboardDateLabel(value) {
  const text = DashboardDateText(value);
  return text ? text.split('-').join('/') : '';
}

/**
 * Whole days from today to an ISO date, counted on local calendar days
 * (so "today" is always 0 regardless of the time of day). `now` is only
 * there to make the helper testable.
 */
function DashboardDaysLeft(iso, now) {
  const text = DashboardDateText(iso);
  if (!text) return null;
  const base = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  if (Number.isNaN(base.getTime())) return null;
  const parts = text.split('-').map(Number);
  const start = Date.UTC(base.getFullYear(), base.getMonth(), base.getDate());
  const end = Date.UTC(parts[0], parts[1] - 1, parts[2]);
  return Math.round((end - start) / 86400000);
}

/** Finite number or null (Number(null | '' | undefined) would become 0). */
function DashboardNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

/** IELTS band snapped to the official 0.5 step and clamped to 0–9. */
function DashboardBand(value) {
  const band = DashboardNumber(value);
  if (band === null) return null;
  return Math.round(clampNumber(band, 0, 9) * 2) / 2;
}

/** '6.5' / '7.0' for display; '' when there is no usable band. */
function DashboardBandText(value) {
  const band = DashboardBand(value);
  return band === null ? '' : band.toFixed(1);
}

/** IELTS countdown fallback chain → { date, daysLeft, targetBand }. */
function DashboardIelts(examInfo, stats, profile) {
  const info = profile || {};
  const fromExamInfo = (examInfo && examInfo.ielts) || {};
  const fromStats = (stats && stats.exam && stats.exam.ielts) || {};
  const date = DashboardDateText(fromExamInfo.date || fromStats.date || info.ieltsExamDate);
  let daysLeft = DashboardNumber(fromExamInfo.daysLeft);
  if (daysLeft === null) daysLeft = DashboardNumber(fromStats.daysLeft);
  if (daysLeft === null && date) daysLeft = DashboardDaysLeft(date);
  if (daysLeft !== null) daysLeft = Math.round(daysLeft);
  let targetBand = DashboardBand(fromExamInfo.targetBand);
  if (targetBand === null) targetBand = DashboardBand(fromStats.targetBand);
  if (targetBand === null) targetBand = DashboardBand(info.ieltsTargetBand);
  if (targetBand === null) targetBand = 6.5;
  return { date: date || null, daysLeft: daysLeft, targetBand: targetBand };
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
      stroke: 'var(--ec-border)',
      strokeWidth: 1,
      opacity: index === 3 ? 0.9 : 0.5,
    });
  });
  const spokes = axes.map(function (_, index) {
    const pair = pointAt(index, 1);
    return h('line', {
      key: 'spoke-' + index,
      x1: center, y1: center, x2: pair[0], y2: pair[1],
      stroke: 'var(--ec-border)', strokeWidth: 1, opacity: 0.45,
    });
  });
  const area = axes.map(function (axis, index) {
    const pair = pointAt(index, clampNumber(Number(axis.value) || 0, 0, 100) / 100);
    return pair[0].toFixed(1) + ',' + pair[1].toFixed(1);
  }).join(' ');
  const dots = axes.map(function (axis, index) {
    const pair = pointAt(index, clampNumber(Number(axis.value) || 0, 0, 100) / 100);
    return h('circle', { key: 'dot-' + axis.key, cx: pair[0], cy: pair[1], r: 3, fill: 'var(--ec-brand)' });
  });
  const labels = axes.map(function (axis, index) {
    const pair = pointAt(index, 1.18);
    return h('text', {
      key: 'label-' + axis.key,
      x: pair[0], y: pair[1],
      textAnchor: 'middle', dominantBaseline: 'middle',
      fontSize: 11, fill: 'var(--ec-text-2)',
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
          fill: 'color-mix(in srgb, var(--ec-brand) 18%, transparent)',
          stroke: 'var(--ec-brand)',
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
    const listeningHistory = RealPracticeListeningHistory();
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
    const readingHistory = RealPracticeReadingHistory();
    const percents = [];
    Object.keys(readingHistory).forEach((sectionId) => {
      const entry = readingHistory[sectionId];
      if (!entry || !Number(entry.attempts)) return;
      const maxScore = Number(entry.maxScore) || 0;
      if (maxScore <= 0) return;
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

function DashboardView(props) {
  const api = props.api;
  const stats = props.stats;
  const profile = props.profile || {};
  const wordsInfo = props.wordsInfo || { total: 0, counts: {} };
  const realSummary = props.realSummary || {};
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
  const examInfo = props.examInfo || {};
  const examDate = exam.date || examInfo.date || '';
  const examDaysLeft = examDate && Number.isFinite(Number(exam.daysLeft))
    ? Number(exam.daysLeft)
    : examDate && Number.isFinite(Number(examInfo.daysLeft))
      ? Number(examInfo.daysLeft)
      : null;
  const targetScore = Number(exam.targetScore) || Number(profile.targetScore) || 500;

  // Dual-track state. examTrack stays 'cet6' unless the host (or the profile)
  // says otherwise, so an older host renders exactly the previous dashboard.
  const examTrack = DashboardTrack(profile, examInfo.track ? examInfo : { track: exam.track });
  const trackLabel = DashboardTrackLabel(examTrack);
  const ielts = DashboardIelts(examInfo, stats, profile);
  const hasIeltsDate = Boolean(ielts.date);
  // IELTS-only track: the existing countdown card switches to IELTS instead of
  // stacking a second, identical card next to it.
  const ieltsPrimary = examTrack === 'ielts' && hasIeltsDate;
  // Dual track: keep the CET-6 card as-is and append the IELTS countdown.
  const showIeltsCard = examTrack === 'both' && hasIeltsDate;
  const showTrackBadge = examTrack !== 'cet6';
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

  function openTrackSettings() {
    if (typeof props.toast === 'function') {
      props.toast(
        L(
          `当前是「${trackLabel.zh}」备考轨道，可在「设置 → 备考设置」里切换。`,
          `Current track: ${trackLabel.en}. You can change it in Settings → Study plan.`,
        ),
        'info',
      );
    }
    if (typeof go === 'function') go('settings');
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

  const cet6ExamCard = {
    key: 'exam',
    title: L('考试倒计时', 'Exam countdown'),
    icon: 'timer',
    value: examDate && examDaysLeft !== null && examDaysLeft >= 0 ? String(examDaysLeft) : '—',
    hint: examDate
      ? `${fmtDate(examDate, true)} · ${L('目标', 'Target')} ${targetScore}`
      : L(`目标 ${targetScore} 分`, `Target ${targetScore}`),
    tone: undefined,
  };
  const ieltsDaysText = ielts.daysLeft !== null && ielts.daysLeft >= 0 ? String(ielts.daysLeft) : '—';
  const ieltsBandText = DashboardBandText(ielts.targetBand);
  const ieltsCard = {
    key: 'ielts',
    title: L('雅思倒计时', 'IELTS'),
    icon: 'timer',
    value: ieltsDaysText,
    hint: ielts.date
      ? `${DashboardDateLabel(ielts.date)} · ${L('目标', 'Target')} ${ieltsBandText}`
      : L(`目标 ${ieltsBandText}`, `Target ${ieltsBandText}`),
    tone: ieltsDaysText === '—' ? undefined : 'ok',
    iconTone: 'ok',
    className: 'ec-dash-kpi-ielts',
  };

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
    ieltsPrimary ? ieltsCard : cet6ExamCard,
  ];
  if (showIeltsCard) kpiCards.push(ieltsCard);

  const skills = [
    { tab: 'listening', icon: 'headphones', zh: '真题听力', en: 'Past listening', count: realSummary.listeningPapers || 0, unitZh: '套', unitEn: 'papers' },
    { tab: 'reading', icon: 'reading', zh: '真题阅读', en: 'Past reading', count: realSummary.readingSections || 0, unitZh: '篇', unitEn: 'sections' },
  ];

  const suggestions = buildSuggestions();
  const activityItems = activityRequest.data && Array.isArray(activityRequest.data.items)
    ? activityRequest.data.items
    : [];

  // ---- today's 4-step flow (first screen focus) -------------------------
  // Vocabulary → core input (reading on odd days / listening on even days) →
  // active output (rotates by track + day) → wrap-up (shadowing / mistakes).
  // Today's per-skill counters come from the /data/export snapshot the shell
  // passes down; without it we fall back to /bootstrap realPractice counts.
  const dailyFlow = DailyFlowBuild({
    profile,
    stats,
    today,
    snapshot: props.daySnapshot,
    realPractice: props.bootstrap && props.bootstrap.realPractice,
    outputSummary: props.bootstrap && props.bootstrap.outputSummary,
  });

  // Kept as a single node so the CET-6-only dashboard keeps exactly the same
  // hero markup as before; the badge wrapper only appears on a non-default track.
  const eyebrowNode = h('div', { className: 'ec-hero-eyebrow' },
    h(Icon, { name: 'sparkles', size: 13 }),
    L('今日学习计划', 'Today’s study plan'),
  );

  return h('div', { className: 'ec-dash' },
    // --- hero: greeting + today's plan + primary CTA ----------------------
    h('div', { className: 'ec-hero' },
      h('div', { className: 'ec-hero-main' },
        showTrackBadge
          ? h('div', { className: 'ec-dash-track-row' },
            eyebrowNode,
            h('button', {
              type: 'button',
              className: 'ec-dash-track-pill',
              title: L('当前备考轨道，点击去设置里切换', 'Current study track — click to change it in Settings'),
              onClick: openTrackSettings,
            },
              h(Pill, { tone: trackLabel.tone }, L(trackLabel.zh, trackLabel.en)),
              h('span', { className: 'ec-dash-track-switch' }, L('切换', 'Switch')),
            ),
          )
          : eyebrowNode,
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

    // --- today's tasks: the only block the first screen really needs ------
    // Placed directly under the hero. The progress ring and the three bars
    // are the same figures the previous "today's progress" card rendered,
    // now grouped with the tasks they belong to.
    h(Card, {
      className: 'ec-dash-focus-card',
      title: L('今日学习顺序', "Today's study order"),
      subtitle: dailyFlow.allDone
        ? L('4 步全部完成，保持这个节奏。', 'All four steps done — keep the rhythm.')
        : L(
          `${dailyFlow.odd ? '单日' : '双日'}排班 · 下一步：${dailyFlow.firstOpen ? dailyFlow.firstOpen.titleZh : ''}`,
          `${dailyFlow.odd ? 'Odd' : 'Even'} day · next: ${dailyFlow.firstOpen ? dailyFlow.firstOpen.titleEn : ''}`,
        ),
      right: h(Pill, { tone: dailyFlow.allDone ? 'ok' : 'brand' },
        L(`已完成 ${dailyFlow.doneCount} / 4`, `${dailyFlow.doneCount} / 4 done`)),
    },
      h('div', { className: 'ec-dash-focus' },
        h('div', { className: 'ec-dash-flow' }, dailyFlow.steps.map(function renderFlowStep(step) {
          const current = !step.done && dailyFlow.firstOpen && dailyFlow.firstOpen.key === step.key;
          return h('div', {
            key: step.key,
            className: 'ec-dash-flow-step',
            'data-done': step.done ? 'true' : 'false',
            'data-current': current ? 'true' : 'false',
          },
            h('span', { className: 'ec-dash-flow-no' },
              step.done ? h(Icon, { name: 'check', size: 13 }) : step.badge),
            h('div', { className: 'ec-dash-flow-main' },
              h('div', { className: 'ec-dash-flow-head' },
                h('span', { className: 'ec-dash-flow-title' }, L(step.titleZh, step.titleEn)),
                step.done
                  ? h(Pill, { tone: 'ok' }, L('已完成', 'Done'))
                  : current ? h(Pill, { tone: 'brand' }, L('当前', 'Now')) : null,
              ),
              h('div', { className: 'ec-dash-flow-desc' }, L(step.descZh, step.descEn)),
              h('div', { className: 'ec-dash-flow-meta' }, L(step.metaZh, step.metaEn)),
            ),
            h('div', { className: 'ec-dash-flow-actions' },
              h(Btn, {
                size: 'sm',
                variant: step.done ? 'ghost' : current ? 'primary' : 'outline',
                onClick: function openStep() { go(step.tab); },
              }, step.done ? L('去看看', 'Open') : current ? L('开始这一步', 'Start') : L('去完成', 'Go')),
              step.secondary
                ? h('button', {
                  type: 'button',
                  className: 'ec-dash-flow-link',
                  onClick: function openMistakes() { go(step.secondary.tab); },
                }, L(step.secondary.zh, step.secondary.en))
                : null,
            ),
          );
        }),
          dailyFlow.allDone
            ? h('div', { className: 'ec-dash-flow-done' },
              h(Icon, { name: 'check', size: 14 }),
              L('今日 4 步已全部完成 🎉', 'All four steps done today 🎉'))
            : null,
        ),
        h('div', { className: 'ec-dash-tracks' },
          h('div', { className: 'ec-dash-tracks-head' },
            h(Icon, { name: 'chart', size: 13 }),
            h('span', null, L('双轨进度', 'Two-track progress')),
            h('span', { className: 'ec-dash-tracks-tag' }, L(trackLabel.zh, trackLabel.en)),
          ),
          h('div', { className: 'ec-dash-tracks-ring' },
            h(Ring, {
              value: Math.min(totalDone, totalTarget),
              total: totalTarget,
              label: `${overallPercent}%`,
              sub: L('今日完成', 'today'),
              size: 92,
              stroke: 9,
              tone: overallPercent >= 100 ? 'ok' : undefined,
            }),
          ),
          h('div', { className: 'ec-dash-tracks-bars' },
            renderProgressRow(L('复习', 'Reviews'), todayReviews, dailyReviewLimit),
            renderProgressRow(L('新词', 'New words'), todayNewWords, dailyNewWords),
            renderProgressRow(L('学习分钟', 'Minutes'), todayMinutes, dailyMinutes),
          ),
        ),
      ),
    ),

    // --- four KPI cards ---------------------------------------------------
    h('div', { className: 'ec-grid ec-grid-4' }, kpiCards.map(function (item) {
      return h('div', { key: item.key },
        h(Card, { style: { height: '100%' }, className: item.className },
          h('div', { className: 'ec-row-between' },
            h('span', { className: 'ec-stat-label' }, item.title),
            h(Icon, {
              name: item.icon,
              size: 14,
              style: {
                color: item.iconTone
                  ? `var(--ec-${item.iconTone})`
                  : 'var(--ec-text-3)',
              },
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

    // --- secondary row 1: ability radar + recent activity -----------------
    h('div', { className: 'ec-dash-split' },
      h(Card, {
        title: L('能力雷达', 'Ability radar'),
        subtitle: L('按练习历史折算 0–100', 'Scaled 0–100 from practice history'),
        right: h(Btn, { size: 'sm', variant: 'outline', icon: 'rotate', onClick: function () { setRadarNonce((n) => n + 1); props.reload(); } }, L('刷新', 'Refresh')),
      },
        h(DashboardRadar, { axes: abilityAxes }),
      ),

      // --- recent activity (same row as the radar) --------------------------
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
    ),

    // --- secondary row 2: start learning + today's suggestions ------------
    h('div', { className: 'ec-dash-split' },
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
              style: { color: 'var(--ec-brand)' },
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

      // --- today's suggestions (same row as start learning) -----------------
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
    ),

    // --- vocabulary overview (full width: seven stats need the room) -------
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
  );
}
