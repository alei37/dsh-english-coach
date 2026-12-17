// ===== App shell =====
// One component owns the whole panel: bootstrap fetch, header (countdown /
// streak / AI), the ten-tab navigation and view dispatch. Views receive the
// shared props object and never fetch /bootstrap themselves.

const TAB_ICONS = {
  dashboard: 'grid',
  stats: 'chart',
  vocabulary: 'book',
  listening: 'headphones',
  reading: 'reading',
  shadowing: 'mic',
  writing: 'pen',
  translation: 'languages',
  speaking: 'mic',
  exam: 'timer',
  settings: 'settings',
};

/** Views are function declarations in later source files (hoisted). */
function renderView(tabId, viewProps) {
  switch (tabId) {
    case 'stats':
      return h(StatsView, viewProps);
    case 'vocabulary':
      return h(VocabularyView, viewProps);
    case 'listening':
      return h(ListeningView, viewProps);
    case 'reading':
      return h(ReadingView, viewProps);
    case 'writing':
      return h(WritingView, viewProps);
    case 'translation':
      return h(TranslationView, viewProps);
    case 'speaking':
      return h(SpeakingView, viewProps);
    case 'shadowing':
      return h(ShadowingView, viewProps);
    case 'settings':
      return h(SettingsView, viewProps);
    case 'dashboard':
    default:
      return h(DashboardView, viewProps);
  }
}

CSS_CHUNKS.push(`
.ec-tab-badge {
  min-width: 17px; height: 17px; padding: 0 4px; border-radius: 999px;
  background: var(--ec-tab-badge-bg); color: var(--ec-tab-badge-text);
  font-size: 10.5px; font-weight: 700; line-height: 1;
  display: inline-flex; align-items: center; justify-content: center;
}

/* ---------- appearance switcher + settings gear ---------- */
.ec-appearance {
  display: inline-flex; align-items: center; gap: 2px; padding: 2px;
  border-radius: 999px; border: 1px solid var(--ec-border);
  background: var(--ec-surface-2);
}
.ec-appearance-btn {
  width: 28px; height: 24px; display: inline-flex; align-items: center; justify-content: center;
  border: 0; border-radius: 999px; background: transparent; color: var(--ec-text-3);
  cursor: pointer; padding: 0; transition: background .15s ease, color .15s ease, box-shadow .15s ease;
}
.ec-appearance-btn:hover { color: var(--ec-text); background: color-mix(in srgb, var(--ec-surface) 65%, transparent); }
.ec-appearance-btn[data-active="true"] {
  background: var(--ec-surface); color: var(--ec-brand);
  box-shadow: var(--ec-shadow-xs), inset 0 0 0 1px color-mix(in srgb, var(--ec-brand) 20%, transparent);
}
.ec-appearance-btn:focus-visible { outline: none; box-shadow: var(--ec-ring); }
.ec-header-gear[data-active="true"], .ec-header-gear.ec-btn-outline { color: var(--ec-brand); }

/* ---------- grouped tab bar: overflow fades + separators ---------- */
.ec-tabbar-wrap { position: relative; flex: 0 0 auto; }
.ec-tabbar-wrap::before, .ec-tabbar-wrap::after {
  content: ""; position: absolute; top: 0; bottom: 1px; width: 38px; z-index: 7;
  pointer-events: none; opacity: 0; transition: opacity .18s ease;
}
.ec-tabbar-wrap::before { left: 0; background: linear-gradient(90deg, var(--ec-bg), transparent); }
.ec-tabbar-wrap::after { right: 0; background: linear-gradient(270deg, var(--ec-bg), transparent); }
.ec-tabbar-wrap[data-fade="left"]::before,
.ec-tabbar-wrap[data-fade="both"]::before,
.ec-tabbar-wrap[data-fade="right"]::after,
.ec-tabbar-wrap[data-fade="both"]::after { opacity: 1; }
.ec-tab-sep {
  flex: 0 0 auto; width: 1px; height: 18px; margin: 0 6px;
  background: color-mix(in srgb, var(--ec-border-strong) 78%, transparent);
  align-self: center;
}
@media (max-width: 980px) {
  .ec-header-cta { display: none; }
  .ec-appearance-btn { width: 24px; }
}
@media (max-width: 760px) {
  .ec-header-aux { display: none; }
  .ec-tab-sep { margin: 0 3px; }
}
@media (max-width: 520px) {
  .ec-appearance-btn { width: 21px; }
  .ec-header-main .ec-title { font-size: 16px; }
}
.ec-header-main .ec-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ec-tab-dot {
  width: 6px; height: 6px; border-radius: 50%;
  background: var(--ec-warn); flex: 0 0 auto;
}
.ec-body > div { animation: ec-view-in .18s ease-out both; }
@keyframes ec-view-in { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: none; } }
.ec-kbd-list { display: flex; flex-direction: column; gap: 9px; }
.ec-kbd-list > div { display: flex; align-items: baseline; gap: 10px; }
.ec-kbd-list .ec-kbd { flex: 0 0 84px; text-align: center; }
@media (max-width: 780px) {
  /* 与 40-ui 的 820px 断点保持一致：header 始终 78px，仅继续压缩次要元素 */
  .ec-header { flex-wrap: nowrap; overflow: hidden; }
  .ec-header-meta { width: auto; justify-content: flex-end; }
  .ec-subtitle { display: none; }
  .ec-countdown { padding: 5px 8px; gap: 4px; }
  .ec-countdown-num { font-size: 18px; }
  .ec-countdown-unit { font-size: 10px; }
}
@media (prefers-reduced-motion: reduce) {
  .ec-body > div { animation: none; }
}
`);

const SHORTCUT_ROWS = [
  ['Space', '翻面查看释义', 'Flip the review card'],
  ['1 - 4', '复习评分：忘记 / 模糊 / 认识 / 简单', 'Grade: again / hard / good / easy'],
  ['← →', '切换顶部标签页', 'Switch tabs'],
  ['P', '朗读当前单词', 'Pronounce the current word'],
  ['Esc', '关闭弹窗 / 取消当前操作', 'Close dialogs'],
  ['Space', '听力页播放 / 暂停', 'Listening: play / pause'],
  ['← →', '听力音频后退 / 前进 5 秒', 'Listening: seek audio ±5s'],
  ['[ ]', '标记 A / B 点', 'Mark the A / B points'],
  ['R', '取消区间循环', 'Clear the A-B loop'],
  [', .', '调整播放倍速', 'Playback speed'],
];

// ===== daily 4-step flow =====
// A light, deterministic study order: vocabulary → core input (reading on odd
// days / listening on even days) → active output (rotates by track and day) →
// a short wrap-up (shadowing or mistake review). Figures come from /bootstrap
// (stats, realPractice, outputSummary) plus the /data/export snapshot for
// today's per-skill counters — bootstrap's stats.today only carries reviews,
// newWords and minutes, so the rest is read from the existing export payload.

const DAILY_FLOW_OUTPUT_NAMES = {
  writing: { zh: '写作', en: 'Writing', ctaZh: '写作文', ctaEn: 'write an essay', icon: 'pen' },
  translation: { zh: '翻译', en: 'Translation', ctaZh: '做翻译', ctaEn: 'do a translation', icon: 'languages' },
  speaking: { zh: '口语', en: 'Speaking', ctaZh: '练口语', ctaEn: 'do a speaking drill', icon: 'mic' },
};

function DailyFlowDayNumber(today) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(today || ''));
  return match ? Number(match[3]) : new Date().getDate();
}

/** Today's past-paper counters, derived from /bootstrap.realPractice records. */
function DailyFlowRealDay(realPractice, today) {
  const day = {
    reviews: 0, newWords: 0, minutes: 0,
    reading: 0, listening: 0, writing: 0, translation: 0, speaking: 0,
    shadowing: 0, intensiveRead: 0,
  };
  const sameDay = function sameDay(value) { return String(value || '').slice(0, 10) === today; };
  const groups = realPractice && typeof realPractice === 'object' ? realPractice : {};
  const count = function count(group, stamps) {
    const map = groups[group];
    if (!map || typeof map !== 'object') return 0;
    let total = 0;
    for (const record of Object.values(map)) {
      if (!record || typeof record !== 'object') continue;
      if (stamps.some(function hit(key) { return sameDay(record[key]); })) total += 1;
    }
    return total;
  };
  day.reading = count('reading', ['lastAt', 'at']);
  day.listening = count('listening', ['lastAt', 'at']);
  day.intensiveRead = count('intensiveRead', ['readAt']);
  return day;
}

/**
 * Build the 4-step plan for one local date.
 * `snapshot` = { date, day, mistakesOpen, mistakesResolvedToday } from
 * /data/export (preferred); without it the plan falls back to /bootstrap
 * realPractice counters and treats shadowing / mistake review as pending.
 */
function DailyFlowBuild(options) {
  const o = options || {};
  const profile = o.profile && typeof o.profile === 'object' ? o.profile : {};
  const stats = o.stats && typeof o.stats === 'object' ? o.stats : {};
  const today = String(o.today || '').slice(0, 10);
  const dayNumber = DailyFlowDayNumber(today);
  const odd = dayNumber % 2 === 1;
  const track = ['cet6', 'ielts', 'both'].indexOf(profile.examTrack) >= 0 ? profile.examTrack : 'cet6';
  const snapshot = o.snapshot && o.snapshot.date === today ? o.snapshot : null;
  const day = snapshot && snapshot.day && typeof snapshot.day === 'object'
    ? snapshot.day
    : DailyFlowRealDay(o.realPractice, today);
  const todayStats = stats.today && typeof stats.today === 'object' ? stats.today : {};
  const dueNow = Math.max(0, Number(stats.dueNow) || 0);
  const newWords = Math.max(0, Number(todayStats.newWords) || 0);
  const dailyNew = Math.max(1, Number(profile.dailyNewWords) || 20);
  const quota = Math.min(dailyNew, 10);
  const outputSummary = o.outputSummary && typeof o.outputSummary === 'object' ? o.outputSummary : {};
  const outputAnyToday = Boolean(outputSummary.lastAt) && String(outputSummary.lastAt).slice(0, 10) === today;
  const outputTarget = track === 'both'
    ? ['writing', 'translation', 'speaking'][dayNumber % 3]
    : track === 'ielts'
      ? (odd ? 'writing' : 'speaking')
      : (odd ? 'translation' : 'writing');
  const outputs = ['writing', 'translation', 'speaking'].filter(function hit(kind) {
    return Number(day[kind]) > 0;
  });
  const outputDone = outputs.length > 0 || outputAnyToday;
  const outputZh = outputs.map(function zh(kind) { return DAILY_FLOW_OUTPUT_NAMES[kind].zh; }).join('、');
  const outputEn = outputs.map(function en(kind) { return DAILY_FLOW_OUTPUT_NAMES[kind].en; }).join(', ');
  const target = DAILY_FLOW_OUTPUT_NAMES[outputTarget];
  const targetDone = Number(day[outputTarget]) > 0;
  const mistakesOpen = Math.max(0, Number(snapshot && snapshot.mistakesOpen) || 0);
  const mistakesDone = Boolean(snapshot && snapshot.mistakesResolvedToday);
  const shadowing = Math.max(0, Number(day.shadowing) || 0);
  const reading = Math.max(0, Number(day.reading) || 0);
  const listening = Math.max(0, Number(day.listening) || 0);
  const intensiveRead = Math.max(0, Number(day.intensiveRead) || 0);

  const steps = [];
  steps.push({
    key: 'vocab', n: 1, badge: '①', icon: 'book', tab: 'vocabulary',
    titleZh: '词汇热身', titleEn: 'Vocabulary warm-up',
    descZh: `清空到期复习，并完成 ${quota} 个新词`, descEn: `Clear due reviews and learn ${quota} new words`,
    metaZh: `待复习 ${dueNow} · 新词 ${newWords}/${quota}`,
    metaEn: `${dueNow} due · ${newWords}/${quota} new words`,
    done: dueNow === 0 && newWords >= quota,
    ctaZh: '背词',
    ctaEn: 'words',
    actionZh: dueNow > 0 ? '去复习' : '背新词',
    actionEn: dueNow > 0 ? 'Review now' : 'Learn words',
  });

  if (odd) {
    steps.push({
      key: 'input', n: 2, badge: '②', icon: 'reading', tab: 'reading',
      titleZh: '核心输入 · 阅读', titleEn: 'Core input · Reading',
      descZh: '1 篇真题阅读 + 精读收词', descEn: 'One past reading paper + intensive reading',
      metaZh: `今日阅读 ${reading} 篇 · 精读 ${intensiveRead} 次`,
      metaEn: `${reading} papers · ${intensiveRead} close readings today`,
      done: reading >= 1 || intensiveRead >= 1,
      ctaZh: '练阅读', ctaEn: 'practice reading',
      actionZh: '练阅读', actionEn: 'Practice reading',
    });
  } else {
    steps.push({
      key: 'input', n: 2, badge: '②', icon: 'headphones', tab: 'listening',
      titleZh: '核心输入 · 听力', titleEn: 'Core input · Listening',
      descZh: '1 套真题听力 + 错题精听', descEn: 'One past listening paper + focused re-listening',
      metaZh: `今日听力 ${listening} 套`,
      metaEn: `${listening} papers today`,
      done: listening >= 1,
      ctaZh: '练听力', ctaEn: 'practice listening',
      actionZh: '练听力', actionEn: 'Practice listening',
    });
  }

  steps.push({
    key: 'output', n: 3, badge: '③', icon: target.icon, tab: outputTarget,
    titleZh: '主动输出', titleEn: 'Active output',
    descZh: track === 'both' ? '写作 / 翻译 / 口语按日轮换' : `按备考轨道练习${target.zh}`,
    descEn: track === 'both' ? 'Writing / translation / speaking rotate by day' : `Practice ${target.en} for your track`,
    metaZh: targetDone
      ? `今日目标已完成：${target.zh}`
      : outputs.length > 0
        ? `今日已完成：${outputZh}（目标${target.zh}待补）`
        : outputAnyToday
          ? '今日已完成一次输出批改'
          : `今日目标：${target.zh} · 还没开始`,
    metaEn: targetDone
      ? `Target done: ${target.en}`
      : outputs.length > 0
        ? `Done: ${outputEn} (target ${target.en} pending)`
        : outputAnyToday
          ? 'One graded output today'
          : `Target: ${target.en} · not started`,
    done: outputDone,
    ctaZh: target.ctaZh, ctaEn: target.ctaEn,
    actionZh: target.ctaZh, actionEn: target.ctaEn,
  });

  steps.push({
    key: 'wrap', n: 4, badge: '④', icon: 'mic', tab: 'shadowing',
    titleZh: '轻量收尾', titleEn: 'Light wrap-up',
    descZh: '跟读 5 句，或复盘待处理错题', descEn: 'Shadow five sentences, or review pending mistakes',
    metaZh: (shadowing >= 5 ? '跟读已完成' : `今日跟读 ${shadowing}/5 句`)
      + (mistakesDone ? ' · 已复盘错题' : '')
      + (mistakesOpen > 0 ? ` · 待复盘 ${mistakesOpen} 条` : ''),
    metaEn: (shadowing >= 5 ? 'Shadowing done' : `${shadowing}/5 sentences today`)
      + (mistakesDone ? ' · mistakes reviewed' : '')
      + (mistakesOpen > 0 ? ` · ${mistakesOpen} mistakes open` : ''),
    done: shadowing >= 5 || mistakesDone,
    ctaZh: '跟读收尾', ctaEn: 'wrap up',
    actionZh: '去跟读', actionEn: 'Shadow now',
    secondary: mistakesOpen > 0
      ? { tab: 'stats', zh: '去复盘错题', en: 'Review mistakes' }
      : null,
  });

  const doneCount = steps.filter(function done(step) { return step.done; }).length;
  return {
    date: today, dayNumber, odd, track,
    steps, total: steps.length, doneCount,
    allDone: doneCount === steps.length,
    firstOpen: steps.find(function open(step) { return !step.done; }) || null,
    day,
  };
}

/** Header CTA descriptor for the first unfinished step (null without a plan). */
function DailyFlowCta(plan) {
  if (!plan || !Array.isArray(plan.steps)) return null;
  if (plan.allDone) {
    return {
      labelZh: '今日已达标', labelEn: 'Today complete',
      titleZh: '今日 4 步已全部完成', titleEn: 'All four steps are done today',
      tab: 'dashboard', icon: 'check',
    };
  }
  const step = plan.firstOpen;
  if (!step) return null;
  return {
    labelZh: `${step.badge} ${step.ctaZh}`,
    labelEn: `${step.badge} ${step.ctaEn}`,
    titleZh: `下一步：${step.titleZh}`, titleEn: `Next: ${step.titleEn}`,
    tab: step.tab, icon: step.icon,
  };
}

/** Small tab badges: vocabulary queue count + unfinished daily listening/reading. */
function AppTabBadges(stats, profile) {
  const badges = {};
  try {
    const due = Number(stats && stats.dueNow) || 0;
    const newCount = Number(stats && stats.newCount) || 0;
    const dailyNew = Number(profile && profile.dailyNewWords) || 20;
    const queue = due + Math.min(newCount, Math.max(0, dailyNew));
    if (queue > 0) badges.vocabulary = { count: queue };
  } catch (error) {}
  const today = ymd(new Date());
  const finishedToday = (map) => {
    try {
      return Object.keys(map || {}).some((id) => {
        const item = map[id] || {};
        const at = Number(item.at || item.lastAt || 0);
        return at > 0 && ymd(new Date(at)) === today;
      });
    } catch (error) {
      return true;
    }
  };
  if (!finishedToday(RealPracticeListeningHistory())) badges.listening = { dot: true };
  if (!finishedToday(RealPracticeReadingHistory())) badges.reading = { dot: true };
  return badges;
}

const APPEARANCE_ORDER = ['system', 'light', 'dark'];

function isHostDark() {
  try {
    if (typeof document !== 'undefined') {
      const roots = [document.documentElement, document.body].filter(Boolean);
      for (const node of roots) {
        if (typeof node.hasAttribute === 'function' && node.hasAttribute('data-ds-dark-theme')) return true;
        if (typeof node.getAttribute === 'function' && String(node.getAttribute('data-theme') || '').toLowerCase() === 'dark') return true;
        if (node.classList && typeof node.classList.contains === 'function' && node.classList.contains('dark')) return true;
      }
    }
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
  } catch (error) {
    return false;
  }
  return false;
}

function AppearanceIconName(preference) {
  if (preference === 'light') return 'sun';
  if (preference === 'dark') return 'moon';
  return 'auto';
}

function App(props) {
  const locale = props.locale;
  const localeRevision = useLocaleRevision(locale);
  try {
    setActiveLocale(locale.getSnapshot().active);
  } catch {
    setActiveLocale('zh');
  }

  const [tab, setTab] = React.useState(() => {
    const saved = readLocal('tab', '');
    return TABS.some((item) => item.id === saved) || saved === 'settings' ? saved : 'dashboard';
  });
  const [bootKey, setBootKey] = React.useState(0);
  const [bootNonce, setBootNonce] = React.useState(0);
  const request = useAsync(
    () => api.get('/bootstrap', { nonce: bootNonce }),
    [bootKey],
  );
  const toasts = useToasts();

  // Warm up speech synthesis on mount / first interaction so the first
  // pronunciation starts without waiting for the browser voice list.
  React.useEffect(function warmSpeechOnce() {
    if (typeof Speech === 'undefined' || !Speech.supported()) return undefined;
    Speech.warmUp();
    const onFirst = () => { Speech.warmUp(); };
    document.addEventListener('pointerdown', onFirst, { once: true, capture: true });
    document.addEventListener('keydown', onFirst, { once: true, capture: true });
    return function unwarmSpeech() {
      document.removeEventListener('pointerdown', onFirst, true);
      document.removeEventListener('keydown', onFirst, true);
    };
  }, []);
  const [helpOpen, setHelpOpen] = React.useState(false);
  const [daySnapshot, setDaySnapshot] = React.useState(null);
  const [appearancePref, setAppearancePref] = React.useState(() => {
    // 默认跟随系统；旧版本只在用户手动切换时写 localStorage，
    // 因此已有的 light/dark 选择会被保留。
    const stored = readLocal('appearance', 'system');
    return APPEARANCE_ORDER.indexOf(stored) >= 0 ? stored : 'system';
  });
  const [hostDark, setHostDark] = React.useState(isHostDark);
  React.useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const media = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    const sync = () => setHostDark(isHostDark());
    if (media && typeof media.addEventListener === 'function') media.addEventListener('change', sync);
    else if (media && typeof media.addListener === 'function') media.addListener(sync);
    let observer = null;
    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
      observer = new MutationObserver(sync);
      const targets = [document.documentElement, document.body].filter(Boolean);
      for (const target of targets) {
        observer.observe(target, { attributes: true, attributeFilter: ['data-ds-dark-theme', 'data-theme', 'class'] });
      }
    }
    sync();
    return () => {
      if (media && typeof media.removeEventListener === 'function') media.removeEventListener('change', sync);
      else if (media && typeof media.removeListener === 'function') media.removeListener(sync);
      if (observer) observer.disconnect();
    };
  }, []);
  const effectiveAppearance = appearancePref === 'system' ? (hostDark ? 'dark' : 'light') : appearancePref;
  const changeAppearance = React.useCallback((next) => {
    if (APPEARANCE_ORDER.indexOf(next) < 0) return;
    setAppearancePref(next);
    writeLocal('appearance', next);
    toast(next === 'system' ? L('面板外观：跟随系统', 'Panel appearance: follow system')
      : next === 'light' ? L('面板外观：浅色', 'Panel appearance: light')
        : L('面板外观：深色', 'Panel appearance: dark'), 'info');
  }, [toast, locale]);

  const bootstrap = request.data;
  // Today's per-skill counters + mistake status. /bootstrap's stats.today only
  // carries reviews / newWords / minutes, so read the /data/export snapshot the
  // stats page already uses (same endpoint, no API change) to keep the four
  // steps accurate. Refetched whenever bootstrap refreshes after a practice.
  const flowDate = (bootstrap && bootstrap.today) || '';
  const daySnapshotRef = React.useRef(null);
  daySnapshotRef.current = daySnapshot;
  React.useEffect(function loadDayFlow() {
    if (!flowDate || typeof api === 'undefined' || !api || typeof api.get !== 'function') return undefined;
    // Refresh on bootstrap changes (after most practices) and whenever the
    // dashboard is opened; on other tabs keep the snapshot we already have.
    const cached = daySnapshotRef.current;
    if (tab !== 'dashboard' && cached && cached.date === flowDate) return undefined;
    let alive = true;
    api.get('/data/export').then(function applyDayFlow(data) {
      if (!alive || !data) return;
      const days = data.days && typeof data.days === 'object' ? data.days : {};
      const record = days[flowDate] && typeof days[flowDate] === 'object' ? days[flowDate] : {};
      const mistakes = Array.isArray(data.mistakes) ? data.mistakes : [];
      let open = 0;
      let resolvedToday = 0;
      for (const item of mistakes) {
        if (!item || typeof item !== 'object') continue;
        if (item.resolved === true) {
          if (String(item.resolvedAt || '').slice(0, 10) === flowDate) resolvedToday += 1;
        } else {
          open += 1;
        }
      }
      setDaySnapshot({ date: flowDate, day: record, mistakesOpen: open, mistakesResolvedToday: resolvedToday });
    }).catch(function ignoreDayFlow() {
      // Keep the bootstrap-only fallback when the export snapshot is unavailable.
    });
    return function cancelDayFlow() { alive = false; };
  }, [flowDate, bootstrap, tab]);
  const loading = request.loading && !bootstrap;
  const error = request.error;

  // Past-paper records live in Host state.json. Hydrate the client mirror as
  // soon as a fresh /bootstrap arrives, before any view renders.
  const practiceBootRef = React.useRef(null);
  if (bootstrap && practiceBootRef.current !== bootstrap) {
    RealPracticeHydrate(bootstrap.realPractice || null);
    practiceBootRef.current = bootstrap;
  }

  const bodyRef = React.useRef(null);
  const tabRefs = React.useRef({});
  const scrollPositions = React.useRef({});
  const goto = React.useCallback((nextTab) => {
    // 记住每个 tab 的滚动位置，切回来时回到上次的位置（首次进入从顶部开始）。
    if (bodyRef.current) scrollPositions.current[tab] = bodyRef.current.scrollTop;
    setTab(nextTab);
    writeLocal('tab', nextTab);
    const nextScroll = scrollPositions.current[nextTab] || 0;
    if (bodyRef.current) bodyRef.current.scrollTop = nextScroll;
    // 渲染新视图后再恢复一次，避免新内容高度未就绪导致位置失效。
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(function restoreScroll() {
        if (bodyRef.current && nextScroll > 0) bodyRef.current.scrollTop = nextScroll;
      });
    }
    const node = tabRefs.current[nextTab];
    if (node && typeof node.focus === 'function') node.focus();
  }, [tab]);

  // --- tab bar overflow: gradient hints + horizontal wheel scrolling ------
  const tabbarRef = React.useRef(null);
  const [tabFade, setTabFade] = React.useState({ left: false, right: false });
  const updateTabbarOverflow = React.useCallback(() => {
    const node = tabbarRef.current;
    if (!node) return;
    const max = node.scrollWidth - node.clientWidth;
    const left = node.scrollLeft > 4;
    const right = max > 4 && node.scrollLeft < max - 4;
    setTabFade((previous) => (previous.left === left && previous.right === right ? previous : { left, right }));
  }, []);
  React.useEffect(() => {
    const node = tabbarRef.current;
    if (!node || typeof window === 'undefined') return undefined;
    updateTabbarOverflow();
    const onScroll = () => updateTabbarOverflow();
    const onWheel = (event) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      if (node.scrollWidth - node.clientWidth <= 0) return;
      node.scrollLeft += event.deltaY;
      event.preventDefault();
    };
    node.addEventListener('scroll', onScroll, { passive: true });
    node.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onScroll);
    return () => {
      node.removeEventListener('scroll', onScroll);
      node.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onScroll);
    };
  }, [updateTabbarOverflow]);
  React.useEffect(() => {
    updateTabbarOverflow();
    const node = tabbarRef.current;
    if (node) {
      const active = node.querySelector('[data-active="true"]');
      if (active && typeof active.scrollIntoView === 'function') active.scrollIntoView({ inline: 'center', block: 'nearest' });
    }
    const raf = typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
      ? window.requestAnimationFrame(updateTabbarOverflow)
      : null;
    return () => { if (raf && typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(raf); };
  }, [tab, bootstrap, updateTabbarOverflow]);

  // Roving-tabindex keyboard navigation for the tab bar (Arrow/Home/End).
  const onTabBarKeyDown = React.useCallback((event) => {
    const ids = TABS.map((item) => item.id);
    const index = ids.indexOf(tab);
    let next = null;
    if (event.key === 'ArrowRight') next = ids[(index + 1) % ids.length];
    else if (event.key === 'ArrowLeft') next = ids[(index - 1 + ids.length) % ids.length];
    else if (event.key === 'Home') next = ids[0];
    else if (event.key === 'End') next = ids[ids.length - 1];
    if (!next) return;
    event.preventDefault();
    goto(next);
  }, [tab, goto]);

  const refreshBootstrap = React.useCallback(() => {
    setBootNonce((value) => value + 1);
    setBootKey((value) => value + 1);
  }, []);

  // One-time, silent migration of legacy localStorage records into state.json.
  React.useEffect(function migrateLegacyRealPractice() {
    if (!bootstrap) return;
    if (bootstrap.realPractice && bootstrap.realPractice.migratedAt) {
      RealPracticeMarkMigrated();
      return;
    }
    RealPracticeMigrateLegacy(refreshBootstrap).catch(function ignoreMigrationError() {
      // Keep the legacy records; the next bootstrap retries.
    });
  }, [bootstrap, refreshBootstrap]);

  // 当前视图只在这个对象变化时重渲染。toast 弹出/消失、外观切换、帮助弹窗开关、
  // bootstrap 刷新中的 loading 翻转都不再连带重渲染整个视图（听力/阅读视图节点很多，
  // 每次 toast 都全量重渲染代价不小）。localeRevision 保证切换界面语言时仍会重渲染。
  const viewProps = React.useMemo(() => ({
    api,
    bootstrap,
    stats: (bootstrap && bootstrap.stats) || null,
    profile: (bootstrap && bootstrap.profile) || null,
    settings: (bootstrap && bootstrap.settings) || {},
    wordsInfo: (bootstrap && bootstrap.words) || { total: 0, counts: {} },
    ai: (bootstrap && bootstrap.ai) || { available: false, model: '' },
    today: (bootstrap && bootstrap.today) || ymd(new Date()),
    examInfo: (bootstrap && bootstrap.exam) || { date: '', daysLeft: 0 },
    reload: refreshBootstrap,
    go: goto,
    toast,
    L,
    locale,
    appearance: appearancePref,
    effectiveAppearance,
    onAppearanceChange: changeAppearance,
    daySnapshot,
  }), [bootstrap, refreshBootstrap, goto, locale, localeRevision, appearancePref, effectiveAppearance, changeAppearance, daySnapshot]);

  const dailyFlow = React.useMemo(function buildDailyFlow() {
    return DailyFlowBuild({
      profile: (bootstrap && bootstrap.profile) || null,
      stats: (bootstrap && bootstrap.stats) || null,
      today: flowDate,
      snapshot: daySnapshot,
      realPractice: bootstrap && bootstrap.realPractice,
      outputSummary: bootstrap && bootstrap.outputSummary,
    });
  }, [bootstrap, flowDate, daySnapshot]);
  // Before bootstrap lands, keep the old label/behaviour (no plan to follow yet).
  const flowCta = bootstrap ? DailyFlowCta(dailyFlow) : null;

  // 元素本身也要缓存：只缓存 viewProps 不够，App 每次重渲染都会 new 一个元素，
  // React 仍会整棵重渲染视图（视图没有包 React.memo）。缓存元素后，toast 弹出/消失、
  // 外观切换、帮助弹窗开关、loading 翻转都直接跳过视图子树。
  const viewElement = React.useMemo(() => renderView(tab, viewProps), [tab, viewProps]);

  const stats = viewProps.stats;
  const daysLeft = stats && stats.exam && Number.isFinite(Number(stats.exam.daysLeft))
    ? Number(stats.exam.daysLeft)
    : viewProps.examInfo.daysLeft;
  const examDate = (stats && stats.exam && stats.exam.date) || viewProps.examInfo.date;
  const showCountdown = Boolean(examDate) && daysLeft !== undefined && daysLeft !== null && Number.isFinite(Number(daysLeft));
  const targetScore = (stats && stats.exam && stats.exam.targetScore) || (viewProps.profile && viewProps.profile.targetScore) || 500;
  // 顶栏按备考轨道切换文案：cet6 / ielts / both。
  const profileTrack = ['cet6', 'ielts', 'both'].indexOf(viewProps.profile && viewProps.profile.examTrack) >= 0
    ? viewProps.profile.examTrack
    : 'cet6';
  const ieltsBand = Number(viewProps.profile && viewProps.profile.ieltsTargetBand) || 6.5;
  const ieltsInfo = (viewProps.examInfo && viewProps.examInfo.ielts) || {};
  const ieltsExamDate = ieltsInfo.date || (viewProps.profile && viewProps.profile.ieltsExamDate) || '';
  const ieltsDays = Number.isFinite(Number(ieltsInfo.daysLeft))
    ? Number(ieltsInfo.daysLeft)
    : (stats && stats.exam && stats.exam.ielts && Number.isFinite(Number(stats.exam.ielts.daysLeft))
      ? Number(stats.exam.ielts.daysLeft)
      : null);
  const trackTitle = profileTrack === 'ielts'
    ? L('雅思 6.5 备考 · 听说读写', 'IELTS 6.5 prep · listen · speak · read · write')
    : profileTrack === 'both'
      ? L('六级 + 雅思 6.5 双轨备考', 'CET-6 + IELTS 6.5 · dual track')
      : L('六级备考 · 听说读写', 'CET-6 prep · listen · speak · read · write');
  const trackTarget = profileTrack === 'ielts'
    ? `Band ${ieltsBand}`
    : profileTrack === 'both'
      ? `${L('六级', 'CET-6')} ${targetScore} · Band ${ieltsBand}`
      : `${L('目标', 'Target')} ${targetScore}`;
  const trackDate = profileTrack === 'ielts'
    ? ieltsExamDate
    : profileTrack === 'both'
      ? (examDate || ieltsExamDate)
      : examDate;
  const trackDateText = trackDate ? fmtDate(trackDate, true) : '';
  // 最近一场（双轨时可能六级更近，也可能雅思更近）。
  const examCandidates = [];
  if ((profileTrack === 'cet6' || profileTrack === 'both') && showCountdown) {
    examCandidates.push({ key: 'cet6', label: L('六级', 'CET-6'), days: Number(daysLeft), date: examDate });
  }
  if ((profileTrack === 'ielts' || profileTrack === 'both') && ieltsExamDate && ieltsDays !== null) {
    examCandidates.push({ key: 'ielts', label: 'IELTS', days: ieltsDays, date: ieltsExamDate });
  }
  const nextExam = examCandidates
    .filter((entry) => Number.isFinite(entry.days))
    .sort((a, b) => a.days - b.days)[0] || null;
  // 徽标要读两次 localStorage（JSON.parse + 逐键扫描）。App 每次 toast / 切 tab /
  // bootstrap 刷新都会重渲染，所以只在这些输入变化时重算，避免每次渲染同步读盘。
  const tabBadges = React.useMemo(
    () => AppTabBadges(stats, viewProps.profile),
    [stats, viewProps.profile, tab, bootNonce],
  );
  const dueForCta = Number(stats && stats.dueNow) || 0;
  const newForCta = Number(stats && stats.newCount) || 0;
  const startLabel = dueForCta > 0
    ? L(`复习 ${dueForCta}`, `Review ${dueForCta}`)
    : newForCta > 0
      ? L('背新词', 'Learn words')
      : L('开始学习', 'Start');

  return h('div', { className: 'ec-root', 'data-appearance': effectiveAppearance },
    h('div', { className: 'ec-header' },
      h('div', { className: 'ec-header-main' },
        h('div', { className: 'ec-brand' }, h(PanelGlyph, { size: 30 })),
        h('div', { style: { minWidth: 0 } },
          h('div', { className: 'ec-title' }, trackTitle),
          h('div', { className: 'ec-subtitle' },
            bootstrap ? h('span', { className: 'ec-faint' }, trackTarget) : null,
            trackDateText ? h('span', { className: 'ec-dot' }) : null,
            trackDateText ? h('span', { className: 'ec-faint' }, trackDateText) : null,
            bootstrap && profileTrack !== 'cet6' && !ieltsExamDate
              ? h('span', { className: 'ec-dot' })
              : null,
            bootstrap && profileTrack !== 'cet6' && !ieltsExamDate
              ? h('span', { className: 'ec-faint' }, L('未设置雅思考试日期', 'IELTS date not set'))
              : null,
          ),
        ),
      ),
      h('div', { className: 'ec-header-meta' },
        nextExam
          ? h('div', { className: 'ec-countdown', title: nextExam.date || undefined },
            h('div', { className: 'ec-countdown-num' }, nextExam.days >= 0 ? String(nextExam.days) : '—'),
            h('div', { className: 'ec-countdown-unit' },
              nextExam.key === 'ielts'
                ? L('天后雅思', 'days to IELTS')
                : L('天后六级', 'days to CET-6')),
          )
          : null,
        stats && stats.streak ? h(StreakPill, { current: stats.streak.current }) : null,
        h(AIBadge, { ai: viewProps.ai }),
        h('div', {
          className: 'ec-appearance',
          role: 'group',
          'aria-label': L('外观主题', 'Appearance'),
        },
          APPEARANCE_ORDER.map((value) => {
            const label = value === 'system'
              ? L('跟随系统', 'Follow system')
              : value === 'light'
                ? L('浅色', 'Light')
                : L('深色', 'Dark');
            return h('button', {
              key: value,
              type: 'button',
              className: 'ec-appearance-btn',
              'data-active': appearancePref === value ? 'true' : 'false',
              title: value === 'system' && effectiveAppearance !== appearancePref
                ? `${label} · ${effectiveAppearance === 'dark' ? L('当前深色', 'dark now') : L('当前浅色', 'light now')}`
                : label,
              'aria-label': label,
              'aria-pressed': appearancePref === value ? 'true' : 'false',
              onClick: () => changeAppearance(value),
            }, h(Icon, { name: AppearanceIconName(value), size: 15 }));
          }),
        ),
        h(Btn, {
          variant: tab === 'settings' ? 'outline' : 'ghost',
          size: 'sm',
          icon: 'settings',
          className: 'ec-header-gear',
          title: L('设置', 'Settings'),
          'aria-label': L('设置', 'Settings'),
          onClick: () => goto('settings'),
        }),
        h(Btn, {
          variant: 'ghost',
          size: 'sm',
          icon: 'info',
          className: 'ec-header-aux',
          title: L('快捷键与操作提示', 'Shortcuts & tips'),
          onClick: () => setHelpOpen(true),
        }),
        h(Btn, {
          variant: 'primary',
          size: 'sm',
          icon: flowCta ? flowCta.icon : 'bolt',
          className: 'ec-header-cta',
          title: flowCta ? L(flowCta.titleZh, flowCta.titleEn) : L('开始今日学习', 'Start today’s session'),
          onClick: () => goto(flowCta ? flowCta.tab : 'vocabulary'),
        }, flowCta ? L(flowCta.labelZh, flowCta.labelEn) : startLabel),
        h(Btn, {
          variant: 'ghost',
          size: 'sm',
          icon: 'refresh',
          className: 'ec-header-aux',
          title: L('刷新数据', 'Refresh data'),
          onClick: refreshBootstrap,
          disabled: request.loading,
        }),
      ),
    ),

    h('div', {
      className: 'ec-tabbar-wrap',
      'data-fade': tabFade.left && tabFade.right ? 'both' : (tabFade.left ? 'left' : (tabFade.right ? 'right' : 'none')),
    },
    h('div', {
      className: 'ec-tabbar',
      role: 'tablist',
      ref: tabbarRef,
      onKeyDown: onTabBarKeyDown,
    },
    TABS.map(function renderTabItem(item, index) {
      const nodes = [];
      const group = TAB_GROUPS.filter((entry) => entry.tabs.indexOf(item.id) >= 0)[0];
      const prev = index > 0 ? TABS[index - 1] : null;
      const prevGroup = prev ? TAB_GROUPS.filter((entry) => entry.tabs.indexOf(prev.id) >= 0)[0] : null;
      if (group && prevGroup && group.id !== prevGroup.id) {
        nodes.push(h('span', {
          key: 'sep-' + item.id,
          className: 'ec-tab-sep',
          role: 'presentation',
          'aria-hidden': 'true',
          title: L(group.zh, group.en),
        }));
      }
      nodes.push(h('button', {
        key: item.id,
        id: 'ec-tab-' + item.id,
        type: 'button',
        role: 'tab',
        className: 'ec-tab',
        'data-active': item.id === tab ? 'true' : 'false',
        'aria-selected': item.id === tab ? 'true' : 'false',
        'aria-controls': 'ec-tabpanel',
        tabIndex: item.id === tab ? 0 : -1,
        ref: (node) => { tabRefs.current[item.id] = node; },
        onClick: () => goto(item.id),
      },
      h(Icon, { name: TAB_ICONS[item.id] || 'grid', size: 15 }),
      h('span', null, L(item.zh, item.en)),
      (function renderTabBadge() {
        const badge = tabBadges[item.id];
        if (!badge) return null;
        if (badge.count) {
          return h('span', { className: 'ec-tab-badge' }, badge.count > 99 ? '99+' : String(badge.count));
        }
        return h('span', { className: 'ec-tab-dot', title: L('今天还没完成', 'Not done today') });
      })(),
      ));
      return nodes;
    }),
    ),
    ),

    h('div', {
      className: 'ec-body',
      ref: bodyRef,
      id: 'ec-tabpanel',
      role: 'tabpanel',
      tabIndex: 0,
      'aria-labelledby': `ec-tab-${tab}`,
    },
      loading ? h(Loading, { label: L('正在加载学习数据…', 'Loading your study data…'), rows: 4 }) : null,
      !loading && error ? h(ErrorNotice, { error, onRetry: refreshBootstrap }) : null,
      !loading && !error && bootstrap ? viewElement : null,
      !loading && !error && !bootstrap
        ? h(Empty, {
          icon: 'info',
          title: L('没有数据', 'No data'),
          desc: L('刷新再试一次。', 'Try refreshing.'),
        })
        : null,
    ),

    helpOpen
      ? h(Modal, {
        title: L('快捷键与操作提示', 'Shortcuts & tips'),
        subtitle: L('这个面板支持键盘操作，常用如下', 'This panel is keyboard friendly'),
        onClose: () => setHelpOpen(false),
        footer: h(Btn, { variant: 'primary', onClick: () => setHelpOpen(false) }, L('知道了', 'Got it')),
      },
        h('div', { className: 'ec-kbd-list' }, SHORTCUT_ROWS.map((row, index) => h('div', { key: index },
          h('span', { className: 'ec-kbd' }, row[0]),
          h('span', { className: 'ec-small' }, `${L(row[1], row[2])}`),
        ))),
        h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 12 } },
          L('提示：点击卡片可翻面；真题练习会记住未交卷的作答；每天首次打开会提示今日任务。', 'Tip: click the card to flip; unfinished past-paper attempts resume automatically; the first visit each day shows today’s tasks.')),
      )
      : null,

    h(ToastHost, { items: toasts, onDismiss: dismissToast }),
  );
}
