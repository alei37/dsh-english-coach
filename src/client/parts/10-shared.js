// ===== shared constants, locale state, formatting, base stylesheet =====
// Everything below lives inside the single Client factory closure, so plain
// top-level const/function declarations are shared by all other sources.
// Naming rule: shared helpers use short generic names; each view must prefix
// its own top-level identifiers with the view name (Vocab…, Reading…, …).

const NS = 'dsh-english-coach';
const PANEL_ID = 'english-coach';
const PANEL_ORDER = 24; // sidebar order: after remote-monitor (20)
const API_BASE = '/english-coach/api';

// Word pronunciation audio cached by the host (fetched once, then served locally).
function wordAudioUrl(word) {
  return API_BASE + '/word-audio/' + encodeURIComponent(String(word || '').trim().toLowerCase());
}
const PANEL_HASH = '#english-coach';

const MESSAGES = {
  en: {
    panel: 'English Coach',
  },
  zh: {
    panel: '英语教练',
  },
};


/** 内置离线推荐词（ECDICT CET-6 词频靠前、含 collins/oxford 标注），宿主为新版本时优先用服务端推荐。 */
const OFFLINE_CET6_WORDS = [
  ['environmental', "in.vaiәrәn'mentәl", "a. 周围的, 环境的\\n[经] 环境的, 环保的"],
  ['client', "'klaiәnt", "n. 客户, 顾客, 委托人\\n[计] 客户, 客户机, 客户机程序"],
  ['sector', "'sektә", "n. 扇形, 部门, 部分, 函数尺, 象限仪, 段, 区段\\nvt. 把...分成扇形\\n[计"],
  ['context', "'kɒntekst", "n. 上下文, 背景, 来龙去脉\\nn. 上下文\\n[计] 上下文"],
  ['attorney', "ә'tә:ni", "n. 代理人, 律师\\n[经] 律师, 代理人"],
  ['participant', "pɑ:'tisipәnt", "n. 参加者, 参与者\\na. 有份的, 参加的, 参与的"],
  ['studio', "'stju:diәu", "n. 工作室, 画室, 演播室, 电影制片厂"],
  ['currently', "'kʌrәntli", "adv. 现在, 当前, 一般, 普通\\n[计] 当前"],
  ['category', "'kætigәri", "n. 种类, 类项\\n[计] 分类"],
  ['grab', "græb", "n. 抓握, 掠夺, 强占, 东方沿岸帆船\\nvi. 抓取, 抢去\\nvt. 攫取, 捕获, 霸"],
  ['unemployment', ".ʌnim'plɒimәnt", "n. 失业, 失业人数\\n[经] 失业"],
  ['asset', "'æset", "n. 资产, 有益的东西"],
  ['offence', "ә'fens", "n. 犯罪, 冒犯, 违反, 罪过, 过错, 攻击\\n[法] 犯法, 罪过, 过错"],
  ['enterprise', "'entәpraiz", "n. 企业, 事业心, 进取心, 干事业\\n[计] 企业"],
  ['corporate', "'kɒ:pәrit", "a. 社团的, 合伙的, 公司的\\n[经] 团体的, 法人的, 社团的"],
  ['jack', "dʒæk", "n. 插座, 千斤顶, 男人\\nvt. 抬起, 提醒, 扛举, 增加, 提高, 放弃\\na. 雄"],
  ['analyst', "'ænәlist", "n. 分析者, 精神分析学家\\n[化] 分析员; 化验员"],
  ['curriculum', "kә'rikjulәm", "n. 课程\\n[医] 课程, 学程"],
  ['ethnic', "'eθnik", "a. 人种的, 种族的\\n[医] 人种的"],
  ['catholic', "'kæθәlik", "n. 天主教徒\\na. 天主教的, 普遍的, 广泛的, 宽宏大量的"],
  ['membership', "'membәʃip", "n. 会员的资格, 全体会员, 会员数目\\n[法] 会员资格, 成员资格, 会籍"],
  ['criterion', "krai'tiәriәn", "n. 标准, 准则, 规范\\n[化] 判据"],
  ['rating', "'reitiŋ", "n. 等级, 额定功率, 责骂\\n[经] 等级评定"],
  ['landscape', "'lændskeip", "n. 风景, 山水, 风景画\\nvi. 从事景观美化\\nvt. 美化...景观\\n[计] 横向"],
  ['representation', ".reprizen'teiʃәn", "n. 表示法, 表现, 陈述, 代表\\n[计] 表示法指定"],
  ['producer', "prә'dju:sә", "n. 生产者, 制作者, 制作人\\n[化] 发生器; (炉煤气)发生炉; 制气炉; 生产者"],
  ['regime', "rei'ʒi:m", "n. 政权, 当权期间, 政体, 社会制度, 体制, 情态\\n[医] 制度, 生活制度"],
  ['perception', "pә'sepʃәn", "n. 知觉, 感觉, 领悟力, 获取\\n[医] 知觉"],
  ['mechanism', "'mekәnizm", "n. 机械, 机构, 结构, 机理, 技巧\\n[化] 机理; 历程; 机构"],
  ['defendant', "di'fendәnt", "n. 被告\\n[经] 被告方"],
  ['negotiation', "ni.gәuʃi'eiʃәn", "n. 谈判, 磋商, 交涉\\n[经] 谈判, 协商"],
  ['liability', "laiә'biliti", "n. 责任, 债务, 倾向\\n[经] 责任, 义务, 负债"],
  ['warning', "'wɒ:niŋ", "n. 警告, 预告, 预兆, 通知\\n[法] 警告, 警戒, 预告; 警告的, 注意的"],
  ['cite', "sait", "vt. 引用, 引证, 表彰\\n[建] 引证, 指引"],
  ['specifically', "spi'sifikli", "adv. 特定地, 明确地, 按特性"],
  ['inflation', "in'fleiʃәn", "n. 胀大, 夸张, 通货膨胀\\n[化] 充气吹胀; 膨胀"],
  ['incorporate', "in'kɒ:pәreit", "a. 合并的, 组成公司的, 一体化的\\nvt. 吸收, 合并, 使组成公司, 体现\\nvi. "],
  ['proceeding', "prәu'si:diŋ", "n. 进行, 程序, 行动, 诉讼程序, 事项\\n[化] 会议论文集"],
  ['currency', "'kʌrәnsi", "n. 货币, 通货, 流通, 通用\\n[计] 货币, 货币型"],
  ['premise', "'premis", "n. 前提, 房屋连地基, 上述各项\\nvt. 预先提出, 引出, 作为...的前提\\nvi. "],
  ['therapy', "'θerәpi", "n. 治疗\\n[医] 疗法, 治疗"],
  ['spokesman', "'spәuksmәn", "n. 发言人, 代言者"],
  ['chip', "tʃip", "n. 屑片, 薄片, 碎片\\nvt. 削, 切, 削成碎片, 使摔倒, 凿\\nvi. 削下屑片\\"],
  ['reckon', "'rekәn", "vt. 计算, 总计, 估计, 认为, 猜想\\nvi. 数, 计算, 估计, 依赖, 料想"],
  ['transition', "træn'ziʃәn", "n. 转变, 转换, 变迁, 过渡时期, 临时转调\\n[化] 跃迁"],
  ['album', "'ælbәm", "n. 粘贴簿, 唱片套\\n[医] 白色物"],
  ['coalition', ".kәuә'liʃәn", "n. 结合体, 结合, 联合\\n[经] 联合, 联盟"],
  ['symptom', "'simptәm", "n. 症状, 征候, 征兆\\n[医] 症状"],
];

const TABS = [
  { id: 'dashboard', zh: '总览', en: 'Overview' },
  { id: 'stats', zh: '统计', en: 'Stats' },
  { id: 'vocabulary', zh: '词汇', en: 'Vocabulary' },
  { id: 'listening', zh: '听力', en: 'Listening' },
  { id: 'reading', zh: '阅读', en: 'Reading' },
  { id: 'writing', zh: '写作', en: 'Writing' },
  { id: 'translation', zh: '翻译', en: 'Translation' },
  { id: 'speaking', zh: '口语', en: 'Speaking' },
  { id: 'shadowing', zh: '跟读', en: 'Shadowing' },
];

// 顶栏分组：只在 Tab 栏里插一条细分隔线/分组标签，不改导航逻辑。
// settings 不在这里——它由顶栏右侧的设置齿轮承载（goto('settings') 仍可用）。
const TAB_GROUPS = [
  { id: 'overview', zh: '概览', en: 'Overview', tabs: ['dashboard', 'stats'] },
  { id: 'skills', zh: '词汇 · 听力 · 阅读', en: 'Words · Listening · Reading', tabs: ['vocabulary', 'listening', 'reading'] },
  { id: 'output', zh: '写作 · 翻译 · 口语 · 跟读', en: 'Writing · Translation · Speaking · Shadowing', tabs: ['writing', 'translation', 'speaking', 'shadowing'] },
];

/** Stylesheet chunks contributed by every source file, inserted once on mount. */
const CSS_CHUNKS = [];

// ---------------------------------------------------------------------------
// Locale
// ---------------------------------------------------------------------------

let activeLocaleId = 'zh';

function setActiveLocale(localeId) {
  activeLocaleId = localeId === 'en' ? 'en' : 'zh';
}

function currentLocaleId(locale) {
  try {
    const snapshot = locale.getSnapshot();
    return snapshot && snapshot.active === 'en' ? 'en' : 'zh';
  } catch {
    return 'zh';
  }
}

/** Pick the Chinese or English string for the active locale. */
function L(zh, en) {
  return activeLocaleId === 'en' ? en : zh;
}

/** Re-render on locale dictionary/language changes (uSES over the locale face). */
function useLocaleRevision(locale) {
  const subscribe = React.useCallback((onChange) => {
    try {
      return locale.subscribe(onChange);
    } catch {
      return () => {};
    }
  }, [locale]);
  const getRevision = React.useCallback(() => {
    try {
      return locale.getSnapshot().revision;
    } catch {
      return 0;
    }
  }, [locale]);
  return React.useSyncExternalStore(subscribe, getRevision, () => 0);
}

// ---------------------------------------------------------------------------
// Formatting helpers
// ---------------------------------------------------------------------------

const pad2 = (value) => String(value).padStart(2, '0');

/** Local-time YYYY-MM-DD. */
function ymd(date) {
  const value = date instanceof Date ? date : new Date(date);
  return `${value.getFullYear()}-${pad2(value.getMonth() + 1)}-${pad2(value.getDate())}`;
}

function fmtDate(iso, withYear) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return withYear
    ? `${date.getFullYear()}/${pad2(date.getMonth() + 1)}/${pad2(date.getDate())}`
    : `${pad2(date.getMonth() + 1)}/${pad2(date.getDate())}`;
}

function fmtDateTime(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return `${fmtDate(iso, true)} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function daysBetween(fromIso, toIso) {
  const from = new Date(fromIso);
  const to = new Date(toIso);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return 0;
  const start = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const end = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((end - start) / 86400000);
}

/** mm:ss or h:mm:ss for timers. */
function fmtClock(totalSeconds) {
  const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}:${pad2(minutes)}:${pad2(seconds % 60)}`;
  return `${pad2(minutes)}:${pad2(seconds % 60)}`;
}

function fmtDuration(totalSeconds) {
  const seconds = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const minutes = Math.floor(seconds / 60);
  if (minutes < 1) return `${seconds}s`;
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function clampNumber(value, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return min;
  return Math.min(max, Math.max(min, number));
}

function roundHalf(value) {
  return Math.round((Number(value) || 0) * 2) / 2;
}

function percentOf(value, total) {
  const denominator = Number(total) || 0;
  if (denominator <= 0) return 0;
  return clampNumber((Number(value) / denominator) * 100, 0, 100);
}

/** Inline style shortcut: `st({ fontSize: 13 }, { color: 'red' })` → merged object. */
function st(...styles) {
  return Object.assign({}, ...styles.filter(Boolean));
}

// ---------------------------------------------------------------------------
// Local storage helpers (view preferences only; learning data lives on host)
// ---------------------------------------------------------------------------

const STORAGE_PREFIX = 'dsh-english-coach:';

function readLocal(key, fallback) {
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeLocal(key, value) {
  try {
    window.localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch {
    // storage may be disabled; preferences are not critical
  }
}

// ---------------------------------------------------------------------------
// Base stylesheet (theme tokens only — see docs/CLIENT-SPEC.md)
// ---------------------------------------------------------------------------

CSS_CHUNKS.push(`
.ec-root {
  --ec-radius: 12px;
  --ec-radius-sm: 8px;
  --ec-radius-xs: 6px;
  --ec-gap: 14px;
  --ec-font: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif;
  /* ---- light palette (default; [data-appearance="light"] re-asserts) ---- */
  --ec-bg: #f5f7fb;
  --ec-surface: #ffffff;
  --ec-surface-2: #eef2f8;
  --ec-surface-3: #f7f9fd;
  --ec-overlay: #ffffff;
  --ec-input-bg: #ffffff;
  --ec-border: #e3e8f1;
  --ec-border-strong: #cfd7e4;
  --ec-text: #182033;
  --ec-text-2: #5a6475;
  --ec-text-3: #6f7a8c;
  --ec-brand: #3f5ae8;
  --ec-brand-contrast: #ffffff;
  --ec-brand-soft: rgba(63, 90, 232, .10);
  --ec-brand-strong: color-mix(in srgb, var(--ec-brand) 78%, #101528);
  --ec-ok: #0b7f55;
  --ec-ok-contrast: #ffffff;
  --ec-warn: #92600a;
  --ec-warn-contrast: #ffffff;
  --ec-bad: #d92d36;
  --ec-bad-contrast: #ffffff;
  --ec-idle: #8a90a0;
  --ec-shadow-xs: 0 1px 2px rgba(16, 24, 40, .05);
  --ec-shadow-sm: 0 1px 2px rgba(16, 24, 40, .04), 0 10px 28px -20px rgba(16, 24, 40, .22);
  --ec-shadow-md: 0 2px 6px rgba(16, 24, 40, .05), 0 20px 46px -24px rgba(16, 24, 40, .30);
  --ec-shadow-lg: 0 2px 8px rgba(16, 24, 40, .06), 0 36px 84px -34px rgba(16, 24, 40, .38);
  --ec-ring: 0 0 0 3px color-mix(in srgb, var(--ec-brand) 24%, transparent);
  --ec-brand-grad: linear-gradient(140deg, #6b80ff 0%, var(--ec-brand) 52%, #4a3cff 100%);
  --ec-logo-grad: linear-gradient(140deg, #7b8cff 0%, var(--ec-brand) 52%, #6a4dff 100%);
  --ec-progress-grad: linear-gradient(90deg, color-mix(in srgb, var(--ec-brand) 55%, #ffffff), var(--ec-brand));
  --ec-inset-highlight: rgba(255, 255, 255, .28);
  --ec-scrollbar: rgba(24, 32, 51, .26);
  --ec-mask: rgba(9, 13, 20, .42);
  --ec-hl-bg: rgba(250, 204, 21, .32);
  --ec-hl-border: rgba(217, 119, 6, .45);
  --ec-tab-badge-bg: var(--ec-brand);
  --ec-tab-badge-text: var(--ec-brand-contrast);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  min-height: 100%;
  height: 100%;
  color: var(--ec-text);
  background: var(--ec-bg);
  font-size: 14px;
  line-height: 1.55;
}
.ec-root[data-appearance="light"] {
  color-scheme: light;
  --dsw-alias-bg-base: #f5f7fb;
  --dsw-alias-bg-layer-1: #ffffff;
  --dsw-alias-bg-layer-2: #eef2f8;
  --dsw-alias-bg-overlay: #ffffff;
  --dsw-alias-border-l1: #e3e8f1;
  --dsw-alias-border-l2: #cfd7e4;
  --dsw-alias-brand-primary: #3f5ae8;
  --dsw-alias-label-primary: #182033;
  --dsw-alias-label-secondary: #5a6475;
  --dsw-alias-label-tertiary: #6f7a8c;
  --dsw-alias-state-success-primary: #0b7f55;
  --dsw-alias-state-warn-primary: #92600a;
  --dsw-alias-state-error-primary: #d92d36;
  --dsw-alias-state-idle-primary: #8a90a0;
  --dsw-specific-sidebar-fill: #f0f3fa;
}
.ec-root[data-appearance="dark"] {
  color-scheme: dark;
  --ec-bg: #0c1017;
  --ec-surface: #141923;
  --ec-surface-2: #1b2230;
  --ec-surface-3: #202838;
  --ec-overlay: #202838;
  --ec-input-bg: #1b2230;
  --ec-border: rgba(255, 255, 255, .08);
  --ec-border-strong: rgba(255, 255, 255, .16);
  --ec-text: #e8ecf5;
  --ec-text-2: #a7b1c4;
  --ec-text-3: #8b95a8;
  --ec-brand: #7c93ff;
  --ec-brand-contrast: #0b1020;
  --ec-brand-soft: rgba(124, 147, 255, .14);
  --ec-brand-strong: color-mix(in srgb, var(--ec-brand) 84%, #ffffff);
  --ec-ok: #34d399;
  --ec-ok-contrast: #0b1020;
  --ec-warn: #fbbf24;
  --ec-warn-contrast: #0b1020;
  --ec-bad: #f87171;
  --ec-bad-contrast: #0b1020;
  --ec-idle: #7c8598;
  --ec-shadow-xs: 0 1px 2px rgba(0, 0, 0, .45);
  --ec-shadow-sm: 0 1px 3px rgba(0, 0, 0, .45), 0 12px 30px -18px rgba(0, 0, 0, .55);
  --ec-shadow-md: 0 2px 8px rgba(0, 0, 0, .45), 0 22px 50px -22px rgba(0, 0, 0, .60);
  --ec-shadow-lg: 0 4px 14px rgba(0, 0, 0, .45), 0 40px 90px -30px rgba(0, 0, 0, .65);
  --ec-ring: 0 0 0 3px color-mix(in srgb, var(--ec-brand) 30%, transparent);
  --ec-brand-grad: linear-gradient(140deg, #8ea2ff 0%, var(--ec-brand) 55%, #5a6ee0 100%);
  --ec-logo-grad: linear-gradient(140deg, #8ea2ff 0%, #667aea 55%, #4d5fc8 100%);
  --ec-progress-grad: linear-gradient(90deg, #9aacff, var(--ec-brand));
  --ec-inset-highlight: rgba(255, 255, 255, .10);
  --ec-scrollbar: rgba(255, 255, 255, .22);
  --ec-mask: rgba(0, 0, 0, .55);
  --ec-hl-bg: rgba(251, 191, 36, .20);
  --ec-hl-border: rgba(251, 191, 36, .45);
  --dsw-alias-bg-base: #0c1017;
  --dsw-alias-bg-layer-1: #141923;
  --dsw-alias-bg-layer-2: #1b2230;
  --dsw-alias-bg-overlay: #202838;
  --dsw-alias-border-l1: rgba(255, 255, 255, .08);
  --dsw-alias-border-l2: rgba(255, 255, 255, .16);
  --dsw-alias-brand-primary: #7c93ff;
  --dsw-alias-label-primary: #e8ecf5;
  --dsw-alias-label-secondary: #a7b1c4;
  --dsw-alias-label-tertiary: #8b95a8;
  --dsw-alias-state-success-primary: #34d399;
  --dsw-alias-state-warn-primary: #fbbf24;
  --dsw-alias-state-error-primary: #f87171;
  --dsw-alias-state-idle-primary: #7c8598;
  --dsw-specific-sidebar-fill: #0f141c;
}
.ec-root[data-appearance="dark"] .ec-hero {
  border-color: color-mix(in srgb, var(--ec-brand) 26%, transparent);
}
.ec-root audio, .ec-root video { color-scheme: inherit; }
.ec-root[data-appearance="dark"] audio,
.ec-root[data-appearance="dark"] video { color-scheme: dark; }
.ec-root audio { border-radius: 10px; }
.ec-root *, .ec-root *::before, .ec-root *::after { box-sizing: border-box; }
.ec-body { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 0 18px 18px; }
.ec-header {
  display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
  padding: 14px 18px 10px;
}
.ec-header-main { flex: 1 1 240px; min-width: 0; }
.ec-title { margin: 0; font-size: 17px; font-weight: 650; letter-spacing: .2px; }
.ec-subtitle { margin: 2px 0 0; font-size: 12px; color: var(--ec-text-2); }
.ec-header-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ec-tabbar {
  display: flex; gap: 4px; overflow-x: auto; padding: 0 12px 8px;
  scrollbar-width: none;
}
.ec-tabbar::-webkit-scrollbar { display: none; }
.ec-tab {
  flex: 0 0 auto; border: 0; cursor: pointer; background: transparent;
  color: var(--ec-text-2);
  font: inherit; font-size: 13px; padding: 6px 11px; border-radius: 999px;
  white-space: nowrap; transition: background .15s, color .15s;
}
.ec-tab:hover { background: var(--ec-surface-2); color: var(--ec-text); }
.ec-tab[data-active="true"] {
  background: var(--ec-brand-soft);
  color: var(--ec-brand); font-weight: 600;
}
.ec-card {
  background: var(--ec-surface);
  border: 1px solid var(--ec-border);
  border-radius: var(--ec-radius);
  padding: 14px 16px;
}
.ec-card + .ec-card { margin-top: 12px; }
.ec-grid { display: grid; gap: 12px; }
.ec-grid-2 { grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
.ec-grid-3 { grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); }
.ec-grid-4 { grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); }
.ec-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ec-row-between { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.ec-h2 { margin: 0 0 4px; font-size: 15px; font-weight: 640; }
.ec-h3 { margin: 0 0 4px; font-size: 13.5px; font-weight: 620; }
.ec-muted { color: var(--ec-text-2); }
.ec-faint { color: var(--ec-text-3); }
.ec-tiny { font-size: 11.5px; }
.ec-small { font-size: 12.5px; }
.ec-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.ec-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  border: 1px solid transparent; border-radius: var(--ec-radius-sm);
  background: var(--ec-surface-2);
  color: var(--ec-text);
  font: inherit; font-size: 13px; font-weight: 530; padding: 6px 13px;
  cursor: pointer; transition: filter .15s, background .15s, border-color .15s;
  user-select: none; white-space: nowrap;
}
.ec-btn:hover { filter: brightness(.96); }
.ec-btn:active { filter: brightness(.92); }
.ec-btn[disabled] { opacity: .5; cursor: not-allowed; filter: none; }
.ec-btn-primary { background: var(--ec-brand); color: var(--ec-brand-contrast); }
.ec-btn-primary:hover { filter: brightness(1.05); }
.ec-btn-outline { background: transparent; border-color: var(--ec-border-strong); color: var(--ec-text); }
.ec-btn-ghost { background: transparent; color: var(--ec-text-2); }
.ec-btn-ghost:hover { background: var(--ec-surface-2); }
.ec-btn-danger { background: color-mix(in srgb, var(--ec-bad) 12%, transparent); color: var(--ec-bad); }
.ec-btn-sm { padding: 3px 9px; font-size: 12px; border-radius: 7px; }
.ec-btn-block { width: 100%; }
.ec-input, .ec-textarea, .ec-select {
  width: 100%; font: inherit; font-size: 13.5px; color: inherit;
  background: var(--ec-input-bg);
  border: 1px solid var(--ec-border-strong);
  border-radius: var(--ec-radius-sm); padding: 7px 10px; outline: none;
  transition: border-color .15s, box-shadow .15s;
}
.ec-input:focus, .ec-textarea:focus, .ec-select:focus {
  border-color: var(--ec-brand);
  box-shadow: var(--ec-ring);
}
.ec-textarea { min-height: 120px; resize: vertical; line-height: 1.6; }
.ec-pill {
  display: inline-flex; align-items: center; gap: 4px; border-radius: 999px;
  padding: 1px 9px; font-size: 11.5px; font-weight: 560; line-height: 1.7;
  background: var(--ec-surface-2); color: var(--ec-text-2);
  border: 1px solid transparent; white-space: nowrap;
}
.ec-pill-brand { background: var(--ec-brand-soft); color: var(--ec-brand); }
.ec-pill-ok { background: color-mix(in srgb, var(--ec-ok) 13%, transparent); color: var(--ec-ok); }
.ec-pill-warn { background: color-mix(in srgb, var(--ec-warn) 14%, transparent); color: var(--ec-warn); }
.ec-pill-bad { background: color-mix(in srgb, var(--ec-bad) 12%, transparent); color: var(--ec-bad); }
.ec-progress { height: 6px; border-radius: 999px; background: var(--ec-surface-2); overflow: hidden; }
.ec-progress > span { display: block; height: 100%; border-radius: 999px; background: var(--ec-brand); transition: width .25s; }
.ec-hr { border: 0; border-top: 1px solid var(--ec-border); margin: 12px 0; }
.ec-option {
  display: flex; align-items: flex-start; gap: 9px; width: 100%; text-align: left;
  padding: 9px 12px; border-radius: var(--ec-radius-sm); cursor: pointer;
  border: 1px solid var(--ec-border);
  background: var(--ec-surface); font: inherit; font-size: 13.5px; color: inherit;
  transition: border-color .12s, background .12s;
}
.ec-option:hover { border-color: var(--ec-border-strong); }
.ec-option[data-state="selected"] { border-color: var(--ec-brand); background: var(--ec-brand-soft); }
.ec-option[data-state="correct"] { border-color: var(--ec-ok); background: color-mix(in srgb, var(--ec-ok) 9%, transparent); }
.ec-option[data-state="wrong"] { border-color: var(--ec-bad); background: color-mix(in srgb, var(--ec-bad) 8%, transparent); }
.ec-option-key {
  flex: 0 0 20px; height: 20px; border-radius: 50%; display: inline-flex;
  align-items: center; justify-content: center; font-size: 11.5px; font-weight: 700;
  background: var(--ec-surface-2); color: var(--ec-text-2);
}
.ec-option[data-state="selected"] .ec-option-key,
.ec-option[data-state="correct"] .ec-option-key { background: var(--ec-brand); color: var(--ec-brand-contrast); }
.ec-option[data-state="wrong"] .ec-option-key { background: var(--ec-bad); color: var(--ec-bad-contrast); }
.ec-list { display: flex; flex-direction: column; gap: 8px; }
.ec-list-item {
  display: flex; align-items: center; gap: 10px; padding: 9px 12px;
  border: 1px solid var(--ec-border); border-radius: var(--ec-radius-sm);
  background: var(--ec-surface); cursor: pointer; text-align: left;
  font: inherit; color: inherit; width: 100%;
}
.ec-list-item:hover { border-color: var(--ec-border-strong); }
.ec-list-item[data-active="true"] { border-color: var(--ec-brand); background: var(--ec-brand-soft); }
.ec-scroll-x { overflow-x: auto; -webkit-overflow-scrolling: touch; }
.ec-empty { padding: 28px 16px; text-align: center; color: var(--ec-text-2); font-size: 13px; }
.ec-empty-title { font-size: 14px; font-weight: 600; color: var(--ec-text); margin-bottom: 4px; }
.ec-split { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
@media (min-width: 1020px) {
  .ec-split-2 { grid-template-columns: minmax(0, 1.05fr) minmax(0, .95fr); }
  .ec-split-side { grid-template-columns: 280px minmax(0, 1fr); }
}
.ec-overlay {
  position: fixed; inset: 0; z-index: 60; display: flex; align-items: center;
  justify-content: center; padding: 20px;
  background: var(--ec-mask);
}
.ec-modal {
  width: min(760px, 100%); max-height: min(86vh, 900px); overflow: auto;
  background: var(--ec-overlay);
  border: 1px solid var(--ec-border);
  border-radius: 14px; padding: 18px 20px;
  box-shadow: var(--ec-shadow-lg);
}
.ec-toast-wrap { position: fixed; right: 18px; bottom: 18px; z-index: 80; display: flex; flex-direction: column; gap: 8px; }
.ec-toast {
  min-width: 200px; max-width: 340px; padding: 9px 13px; border-radius: 10px;
  background: var(--ec-overlay); color: var(--ec-text);
  border: 1px solid var(--ec-border);
  box-shadow: var(--ec-shadow-md); font-size: 13px;
  animation: ec-toast-in .18s ease-out;
}
.ec-toast[data-kind="success"] { border-left: 3px solid var(--ec-ok); }
.ec-toast[data-kind="error"] { border-left: 3px solid var(--ec-bad); }
.ec-toast[data-kind="warn"] { border-left: 3px solid var(--ec-warn); }
.ec-toast[data-kind="info"] { border-left: 3px solid var(--ec-brand); }
.ec-toast { cursor: pointer; }
.ec-tab:focus-visible { outline: 2px solid var(--ec-brand); outline-offset: 2px; }
@keyframes ec-toast-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
.ec-lookup { position: fixed; right: 18px; bottom: 84px; z-index: 90; width: min(360px, calc(100vw - 36px));
  background: var(--ec-overlay); border: 1px solid var(--ec-border);
  border-radius: 12px; padding: 12px; box-shadow: var(--ec-shadow-lg); }
.ec-lookup-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
.ec-lookup-word { font-family: var(--dsw-specific-mono-font-family, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 16px; font-weight: 600; color: var(--ec-text); }
.ec-lookup-actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
.ec-lookup-ai { border-top: 1px dashed var(--ec-border-strong); margin-top: 10px; padding-top: 8px; }
.ec-article { cursor: text; }
.ec-kbd {
  font-family: ui-monospace, Menlo, monospace; font-size: 11px; padding: 1px 5px;
  border-radius: 4px; border: 1px solid var(--ec-border-strong);
  background: var(--ec-surface-2);
}
.ec-badge-ai {
  display: inline-flex; align-items: center; gap: 4px; font-size: 11px;
  color: var(--ec-brand); font-weight: 600;
}
.ec-ring-label { font-size: 15px; font-weight: 700; fill: var(--ec-text); }
.ec-ring-sub { font-size: 9px; fill: var(--ec-text-2); }
.ec-article { font-size: 14.5px; line-height: 1.85; color: var(--ec-text); }
.ec-article p { margin: 0 0 .8em; }
.ec-article .ec-para-mark { color: var(--ec-brand); font-weight: 700; margin-right: 6px; }
.ec-blank {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 86px; height: 22px; margin: 0 3px; padding: 0 6px;
  border-bottom: 1.5px solid var(--ec-brand);
  font-size: 12.5px; color: var(--ec-brand); vertical-align: baseline;
}
.ec-script-line { display: flex; gap: 10px; padding: 4px 0; }
.ec-speaker { flex: 0 0 26px; font-size: 11.5px; font-weight: 700; color: var(--ec-text-3); padding-top: 2px; }
.ec-script-text { flex: 1 1 auto; min-width: 0; }
.ec-mark { background: var(--ec-hl-bg); box-shadow: inset 0 0 0 1px var(--ec-hl-border); border-radius: 3px; padding: 0 1px; }
.ec-flame { color: var(--ec-warn); }
.ec-stat-value { font-size: 22px; font-weight: 700; letter-spacing: -.3px; line-height: 1.15; }
.ec-stat-label { font-size: 11.5px; color: var(--ec-text-2); }
.ec-divider-label { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--ec-text-3); }
.ec-divider-label::before, .ec-divider-label::after { content: ""; flex: 1 1 auto; border-top: 1px solid var(--ec-border); }
.ec-linkish { border: 0; background: none; padding: 0; font: inherit; color: var(--ec-brand); cursor: pointer; }
.ec-linkish:hover { text-decoration: underline; }
.ec-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
`);
