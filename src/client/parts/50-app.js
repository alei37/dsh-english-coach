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
  background: var(--ec-brand); color: #fff;
  font-size: 10.5px; font-weight: 700; line-height: 1;
  display: inline-flex; align-items: center; justify-content: center;
}
.ec-tab[data-active="true"] .ec-tab-badge { background: color-mix(in srgb, var(--ec-brand) 82%, #000); }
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
];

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
    if (typeof document !== 'undefined' && document.body && typeof document.body.hasAttribute === 'function') {
      if (document.body.hasAttribute('data-ds-dark-theme')) return true;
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
    return TABS.some((item) => item.id === saved) ? saved : 'dashboard';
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
  const [appearancePref, setAppearancePref] = React.useState(() => {
    const stored = readLocal('appearance', 'light');
    return APPEARANCE_ORDER.indexOf(stored) >= 0 ? stored : 'light';
  });
  const [hostDark, setHostDark] = React.useState(isHostDark);
  React.useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const media = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    const sync = () => setHostDark(isHostDark());
    if (media && typeof media.addEventListener === 'function') media.addEventListener('change', sync);
    let observer = null;
    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined' && document.body) {
      observer = new MutationObserver(sync);
      observer.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme'] });
    }
    return () => {
      if (media && typeof media.removeEventListener === 'function') media.removeEventListener('change', sync);
      if (observer) observer.disconnect();
    };
  }, []);
  const effectiveAppearance = appearancePref === 'system' ? (hostDark ? 'dark' : 'light') : appearancePref;
  const cycleAppearance = React.useCallback(() => {
    const index = APPEARANCE_ORDER.indexOf(appearancePref);
    const next = APPEARANCE_ORDER[(index + 1) % APPEARANCE_ORDER.length];
    setAppearancePref(next);
    writeLocal('appearance', next);
    toast(next === 'system' ? L('面板外观：跟随宿主', 'Panel appearance: follow shell')
      : next === 'light' ? L('面板外观：浅色', 'Panel appearance: light')
        : L('面板外观：深色', 'Panel appearance: dark'), 'info');
  }, [appearancePref, toast, locale]);

  const bootstrap = request.data;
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
  }), [bootstrap, refreshBootstrap, goto, locale, localeRevision]);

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
          h('div', { className: 'ec-title' }, L('英语教练', 'English Coach')),
          h('div', { className: 'ec-subtitle' },
            L('六级备考 · 听说读写', 'CET-6 prep · listen · speak · read · write'),
            bootstrap ? h('span', { className: 'ec-dot' }) : null,
            bootstrap ? h('span', { className: 'ec-faint' },
              `${L('目标', 'Target')} ${targetScore}`) : null,
            bootstrap && examDate ? h('span', { className: 'ec-dot' }) : null,
            bootstrap && examDate ? h('span', { className: 'ec-faint' }, fmtDate(examDate, true)) : null,
          ),
        ),
      ),
      h('div', { className: 'ec-header-meta' },
        showCountdown
          ? h('div', { className: 'ec-countdown', title: examDate || undefined },
            h('div', { className: 'ec-countdown-num' }, Number(daysLeft) >= 0 ? String(daysLeft) : '—'),
            h('div', { className: 'ec-countdown-unit' }, L('天后六级', 'days to CET-6')),
          )
          : null,
        stats && stats.streak ? h(StreakPill, { current: stats.streak.current }) : null,
        h(AIBadge, { ai: viewProps.ai }),
        h(Btn, {
          variant: 'ghost',
          size: 'sm',
          icon: AppearanceIconName(appearancePref),
          title: appearancePref === 'system'
            ? L('面板外观：跟随宿主（点击切换）', 'Panel appearance: follow shell (click to cycle)')
            : appearancePref === 'light'
              ? L('面板外观：浅色（点击切换）', 'Panel appearance: light (click to cycle)')
              : L('面板外观：深色（点击切换）', 'Panel appearance: dark (click to cycle)'),
          onClick: cycleAppearance,
        }),
        h(Btn, {
          variant: 'ghost',
          size: 'sm',
          icon: 'info',
          title: L('快捷键与操作提示', 'Shortcuts & tips'),
          onClick: () => setHelpOpen(true),
        }),
        h(Btn, {
          variant: 'primary',
          size: 'sm',
          icon: 'bolt',
          className: 'ec-header-cta',
          title: L('开始今日学习', 'Start today’s session'),
          onClick: () => goto('vocabulary'),
        }, startLabel),
        h(Btn, {
          variant: 'ghost',
          size: 'sm',
          icon: 'refresh',
          title: L('刷新数据', 'Refresh data'),
          onClick: refreshBootstrap,
          disabled: request.loading,
        }),
      ),
    ),

    h('div', { className: 'ec-tabbar', role: 'tablist', onKeyDown: onTabBarKeyDown },
      TABS.map((item) => h('button', {
        key: item.id,
        id: `ec-tab-${item.id}`,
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
      )),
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
