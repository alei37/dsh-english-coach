/* dsh-english-coach — generated Client half. Do not edit by hand.
 *
 * Sources concatenated by scripts/build-client.mjs:
 *   parts/10-shared.js
 *   parts/12-real-data.js
 *   parts/20-api.js
 *   parts/25-real-practice.js
 *   parts/30-hooks.js
 *   parts/40-ui.js
 *   parts/45-speech.js
 *   parts/47-output.js
 *   parts/50-app.js
 *   views/00-dashboard.js
 *   views/15-stats.js
 *   views/10-vocabulary.js
 *   views/20-listening.js
 *   views/30-reading.js
 *   views/40-writing.js
 *   views/50-translation.js
 *   views/60-speaking.js
 *   views/65-shadowing.js
 *   views/80-settings.js
 *
 * Built at 2026-12-17T15:27:50.611Z
 */

window.__ModuleLoader__.load({
  id: 'dsh-english-coach',
  factory(require) {
    'use strict';
    const React = require('react');
    const h = React.createElement;
    const BUILD_ID = "2026-12-17T15:27:50.611Z";
    try { window.__dshEnglishCoachBuild = BUILD_ID; } catch (error) {}

    // ===== parts/10-shared.js ================================================
const NS = 'dsh-english-coach';
const PANEL_ID = 'english-coach';
const PANEL_ORDER = 24; // sidebar order: after remote-monitor (20)
const API_BASE = '/english-coach/api';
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
const TAB_GROUPS = [
  { id: 'overview', zh: '概览', en: 'Overview', tabs: ['dashboard', 'stats'] },
  { id: 'skills', zh: '词汇 · 听力 · 阅读', en: 'Words · Listening · Reading', tabs: ['vocabulary', 'listening', 'reading'] },
  { id: 'output', zh: '写作 · 翻译 · 口语 · 跟读', en: 'Writing · Translation · Speaking · Shadowing', tabs: ['writing', 'translation', 'speaking', 'shadowing'] },
];
/** Stylesheet chunks contributed by every source file, inserted once on mount. */
const CSS_CHUNKS = [];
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
  }
}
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

    // ===== parts/12-real-data.js =============================================
const REAL_DATA_PATHS = {
  reading: '/data/real-reading',
  listening: '/data/listening-bank',
  answers: '/data/listening-answers',
  overrides: '/data/listening-overrides',
  shadowing: '/data/shadowing',
  shadowingAudio: '/data/shadowing-audio',
};
const REAL_DATA_CACHE = {};
const REAL_DATA_INFLIGHT = {};
/** Test seam: preload a payload without a network round-trip. */
function RealDataSeed(name, value) {
  if (value && typeof value === 'object') REAL_DATA_CACHE[name] = value;
}
function RealDataGet(name) {
  const value = REAL_DATA_CACHE[name];
  return value === undefined ? null : value;
}
function RealDataLoad(name) {
  if (REAL_DATA_CACHE[name] !== undefined) return Promise.resolve(REAL_DATA_CACHE[name]);
  if (REAL_DATA_INFLIGHT[name] !== undefined) return REAL_DATA_INFLIGHT[name];
  const path = REAL_DATA_PATHS[name];
  if (!path) return Promise.reject(new Error('未知数据源：' + String(name)));
  const task = api.get(path)
    .then(function cachePayload(data) {
      if (!data || typeof data !== 'object') throw new Error('数据为空：' + String(name));
      REAL_DATA_CACHE[name] = data;
      return data;
    })
    .finally(function clearInflight() {
      delete REAL_DATA_INFLIGHT[name];
    });
  REAL_DATA_INFLIGHT[name] = task;
  return task;
}
/** Small hook: resolves the payload for `name`, rendering a loading state meanwhile. */
function useRealData(name) {
  const [state, setState] = React.useState(function initial() {
    const data = RealDataGet(name);
    return { data, loading: data === null, error: null };
  });
  React.useEffect(function loadWhenNeeded() {
    if (state.data !== null) return undefined;
    let alive = true;
    setState(function markLoading(previous) {
      return previous.loading ? previous : { data: previous.data, loading: true, error: null };
    });
    RealDataLoad(name)
      .then(function onData(data) { if (alive) setState({ data, loading: false, error: null }); })
      .catch(function onError(error) { if (alive) setState({ data: null, loading: false, error }); });
    return function cleanup() { alive = false; };
  }, [name]);
  return state;
}

    // ===== parts/20-api.js ===================================================
class ApiError extends Error {
  constructor(code, message, status) {
    super(message || code || 'request failed');
    this.name = 'ApiError';
    this.code = code || 'REQUEST_FAILED';
    this.status = Number(status) || 0;
  }
}
const API_TIMEOUT_MS = 120000;
async function apiRequest(method, path, body, options) {
  const opts = options || {};
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  if (controller && opts.signal) {
    if (opts.signal.aborted) controller.abort();
    else opts.signal.addEventListener('abort', () => controller.abort(), { once: true });
  }
  let timedOut = false;
  const timer = controller
    ? window.setTimeout(() => { timedOut = true; controller.abort(); }, opts.timeoutMs || API_TIMEOUT_MS)
    : null;
  try {
    const headers = { accept: 'application/json' };
    let payload;
    if (body !== undefined) {
      headers['content-type'] = 'application/json';
      payload = JSON.stringify(body);
    }
    const response = await fetch(API_BASE + path, {
      method,
      headers,
      body: payload,
      credentials: 'same-origin',
      signal: controller ? controller.signal : undefined,
    });
    let envelope = null;
    try {
      envelope = await response.json();
    } catch {
      envelope = null;
    }
    if (!response.ok || !envelope || envelope.ok === false) {
      const error = envelope && envelope.error ? envelope.error : {};
      throw new ApiError(
        error.code || (response.ok ? 'BAD_RESPONSE' : `HTTP_${response.status}`),
        error.message || response.statusText || 'request failed',
        response.status,
      );
    }
    return envelope.data;
  } catch (error) {
    if (error && error.name === 'AbortError') {
      throw timedOut
        ? new ApiError('TIMEOUT', '请求超时，请稍后重试', 0)
        : new ApiError('ABORTED', '请求已取消', 0);
    }
    if (error instanceof ApiError) throw error;
    throw new ApiError('NETWORK', (error && error.message) || '网络错误', 0);
  } finally {
    if (timer) window.clearTimeout(timer);
  }
}
const api = {
  get(path, options) {
    return apiRequest('GET', path, undefined, options);
  },
  post(path, body, options) {
    return apiRequest('POST', path, body === undefined ? {} : body, options);
  },
};
/** Show a friendly message for any thrown API/JS error. */
function describeError(error) {
  if (!error) return L('未知错误', 'Unknown error');
  if (error.code === 'AI_UNAVAILABLE') {
    return L('当前没有可用的 AI 模型，请先在 DSH 里配置默认模型。', 'No AI model is available. Configure a default model in DSH first.');
  }
  if (error.code === 'AI_TIMEOUT') return L('AI 响应超时，请重试。', 'The AI request timed out. Please retry.');
  if (error.code === 'AI_BAD_RESPONSE') return L('AI 返回格式异常，请重试。', 'The AI returned an unexpected format. Please retry.');
  if (error.code === 'TIMEOUT') return L('请求超时，请重试。', 'Request timed out. Please retry.');
  if (error.code === 'NETWORK') return L('无法连接插件后端，请刷新页面重试。', 'Cannot reach the plugin backend. Refresh and try again.');
  return error.message || L('操作失败', 'Operation failed');
}

    // ===== parts/25-real-practice.js =========================================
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

    // ===== parts/30-hooks.js =================================================
/**
 * Load data with an async loader. Re-runs when `deps` change; `reload()` bumps
 * an internal nonce. The loader receives an AbortSignal.
 *
 * Returns { data, error, loading, reload, setData }.
 */
function useAsync(loader, deps, options) {
  const opts = options || {};
  const [state, setState] = React.useState({ data: opts.initial === undefined ? null : opts.initial, error: null, loading: true });
  const [nonce, setNonce] = React.useState(0);
  const mountedRef = React.useRef(true);
  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  const loaderRef = React.useRef(loader);
  loaderRef.current = loader;
  React.useEffect(() => {
    let cancelled = false;
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    setState((previous) => ({ data: previous.data, error: null, loading: true }));
    Promise.resolve()
      .then(() => loaderRef.current(controller ? controller.signal : undefined))
      .then((data) => {
        if (!cancelled && mountedRef.current) setState({ data, error: null, loading: false });
      })
      .catch((error) => {
        if (cancelled || !mountedRef.current) return;
        if (error && error.name === 'AbortError') return;
        setState({ data: null, error, loading: false });
      });
    return () => {
      cancelled = true;
      if (controller) controller.abort();
    };
  }, [...(deps || []), nonce]);
  const reload = React.useCallback(() => setNonce((value) => value + 1), []);
  const setData = React.useCallback((updater) => {
    setState((previous) => ({
      ...previous,
      data: typeof updater === 'function' ? updater(previous.data) : updater,
    }));
  }, []);
  return { data: state.data, error: state.error, loading: state.loading, reload, setData };
}
/** GET an API path with automatic loading/error state. */
function useApi(path, deps, options) {
  return useAsync((signal) => {
    if (path === null || path === undefined) return Promise.resolve(null);
    const requestOptions = Object.assign({}, options || {});
    if (signal) requestOptions.signal = signal;
    return api.get(path, requestOptions);
  }, [path, ...(deps || [])], options);
}
/** A ticking clock (for countdowns) that only runs while `active` is true. */
function useNow(intervalMs, active) {
  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => {
    if (active === false) return undefined;
    const timer = window.setInterval(() => setNow(new Date()), Math.max(1000, intervalMs || 30000));
    return () => window.clearInterval(timer);
  }, [intervalMs, active]);
  return now;
}
/** Seconds elapsed while `active` is true (0 otherwise); for long AI waits. */
function useElapsed(active) {
  const [seconds, setSeconds] = React.useState(0);
  React.useEffect(() => {
    if (!active) {
      setSeconds(0);
      return undefined;
    }
    const started = Date.now();
    const timer = window.setInterval(() => setSeconds(Math.round((Date.now() - started) / 500) / 2), 500);
    return () => window.clearInterval(timer);
  }, [active]);
  return seconds;
}
/**
 * Countdown/stopwatch in seconds.
 * start() begins from `initialSeconds`; stop() pauses; reset() restores.
 */
function useTimer(initialSeconds) {
  const [seconds, setSeconds] = React.useState(Math.max(0, Number(initialSeconds) || 0));
  const [running, setRunning] = React.useState(false);
  const startedRef = React.useRef(false);
  const deadlineRef = React.useRef(0);
  const secondsRef = React.useRef(seconds);
  secondsRef.current = seconds;
  React.useEffect(() => {
    if (!running) return undefined;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000));
      setSeconds(remaining);
      if (remaining <= 0) setRunning(false);
    };
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [running]);
  const start = React.useCallback((fromSeconds) => {
    const base = typeof fromSeconds === 'number' ? Math.max(0, fromSeconds) : secondsRef.current;
    deadlineRef.current = Date.now() + base * 1000;
    setSeconds(base);
    startedRef.current = true;
    setRunning(true);
  }, []);
  const stop = React.useCallback(() => {
    setSeconds(Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000)));
    setRunning(false);
  }, []);
  const reset = React.useCallback((toSeconds) => {
    setRunning(false);
    startedRef.current = false;
    deadlineRef.current = 0;
    setSeconds(Math.max(0, Number(toSeconds) || 0));
  }, []);
  return {
    seconds,
    running,
    started: startedRef.current,
    start,
    stop,
    reset,
    setSeconds,
  };
}
const toastBus = { listeners: new Set(), nextId: 1 };
function toast(message, kind) {
  const item = { id: toastBus.nextId++, message: String(message || ''), kind: kind || 'info' };
  for (const listener of Array.from(toastBus.listeners)) {
    try {
      listener(item);
    } catch {
    }
  }
  return item.id;
}
/** Show a success toast for an async action, or describeError on failure. */
async function runAction(action, successMessage) {
  try {
    const result = await action();
    if (successMessage) toast(successMessage, 'success');
    return result;
  } catch (error) {
    toast(describeError(error), 'error');
    return null;
  }
}
function useToasts() {
  const [items, setItems] = React.useState([]);
  React.useEffect(() => {
    const timers = new Set();
    const listener = (item) => {
      setItems((current) => [...current.slice(-3), item]);
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        setItems((current) => current.filter((entry) => entry.id !== item.id));
      }, item.kind === 'error' ? 5200 : 2600);
      timers.add(timer);
    };
    const dismiss = (id) => {
      setItems((current) => current.filter((entry) => entry.id !== id));
    };
    toastBus.listeners.add(listener);
    toastBus.dismiss = dismiss;
    return () => {
      toastBus.listeners.delete(listener);
      if (toastBus.dismiss === dismiss) delete toastBus.dismiss;
      for (const timer of timers) window.clearTimeout(timer);
      timers.clear();
    };
  }, []);
  return items;
}
/** Dismiss one visible toast (click on it, or programmatically). */
function dismissToast(id) {
  if (toastBus.dismiss) toastBus.dismiss(id);
}

    // ===== parts/40-ui.js ====================================================
CSS_CHUNKS.push(`
@keyframes ec-spin { to { transform: rotate(360deg); } }
.ec-spinner {
  width: 18px; height: 18px; border-radius: 50%;
  border: 2px solid color-mix(in srgb, var(--ec-border-strong) 70%, transparent);
  border-top-color: var(--ec-brand);
  animation: ec-spin .8s linear infinite; flex: 0 0 auto;
}
.ec-skeleton {
  height: 14px; border-radius: 6px;
  background: linear-gradient(90deg,
    color-mix(in srgb, var(--ec-border) 45%, transparent),
    color-mix(in srgb, var(--ec-border) 90%, transparent),
    color-mix(in srgb, var(--ec-border) 45%, transparent));
  background-size: 200% 100%;
  animation: ec-skeleton 1.1s ease-in-out infinite;
}
@keyframes ec-skeleton { 0% { background-position: 120% 0; } 100% { background-position: -20% 0; } }
.ec-flip-card {
  perspective: 1200px; width: 100%;
}
.ec-flip-inner {
  position: relative; transform-style: preserve-3d;
  transition: transform .45s cubic-bezier(.2,.7,.2,1);
  min-height: 190px;
}
.ec-flip-inner[data-flipped="true"] { transform: rotateY(180deg); }
.ec-flip-face {
  position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  padding: 20px; border-radius: var(--ec-radius);
  border: 1px solid var(--ec-border);
  background: var(--ec-surface);
}
.ec-flip-back { transform: rotateY(180deg); }
.ec-body::-webkit-scrollbar { width: 8px; height: 8px; }
.ec-body::-webkit-scrollbar-thumb {
  background: color-mix(in srgb, var(--ec-border-strong) 80%, transparent);
  border-radius: 999px;
}
.ec-body::-webkit-scrollbar-track { background: transparent; }
.ec-heat { display: flex; gap: 3px; flex-wrap: wrap; }
.ec-heat-cell { width: 13px; height: 13px; border-radius: 3px; background: var(--ec-surface-2); }
.ec-timer { font-variant-numeric: tabular-nums; font-family: ui-monospace, Menlo, monospace; font-weight: 650; }
.ec-timer[data-urgent="true"] { color: var(--ec-bad); }
.ec-lookup-sentence { max-width: 380px; max-height: 66vh; overflow: auto; }
.ec-lookup-quote {
  margin-top: 6px; padding: 8px 10px; border-radius: 8px;
  background: var(--ec-surface-2);
  font-size: 12.5px; line-height: 1.65; color: var(--ec-text-2);
}
.ec-lookup-point { margin-top: 8px; padding-top: 8px; border-top: 1px dashed var(--ec-border-strong); }
.ec-lookup-grammar { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
`);
function Card(props) {
  return h('div', {
    className: ['ec-card', props.className || ''].join(' ').trim(),
    style: props.style,
  },
    (props.title || props.subtitle || props.right)
      ? h('div', { className: 'ec-row-between', style: { marginBottom: props.children ? 10 : 0 } },
        h('div', { style: { minWidth: 0 } },
          props.title ? h('div', { className: 'ec-h2' }, props.title) : null,
          props.subtitle ? h('div', { className: 'ec-small ec-muted' }, props.subtitle) : null,
        ),
        props.right || null,
      )
      : null,
    props.children || null,
  );
}
function SectionHead(props) {
  return h('div', { className: 'ec-row-between', style: st({ margin: props.first ? '0 0 10px' : '18px 0 10px' }, props.style) },
    h('div', { style: { minWidth: 0 } },
      h('div', { className: 'ec-h2' }, props.title),
      props.desc ? h('div', { className: 'ec-small ec-muted', style: { marginTop: 2 } }, props.desc) : null,
    ),
    props.right || null,
  );
}
function Btn(props) {
  const variant = props.variant || 'default';
  const className = [
    'ec-btn',
    variant === 'primary' ? 'ec-btn-primary' : '',
    variant === 'outline' ? 'ec-btn-outline' : '',
    variant === 'ghost' ? 'ec-btn-ghost' : '',
    variant === 'danger' ? 'ec-btn-danger' : '',
    props.size === 'sm' ? 'ec-btn-sm' : '',
    props.block ? 'ec-btn-block' : '',
    props.className || '',
  ].filter(Boolean).join(' ');
  return h('button', {
    type: 'button',
    className,
    style: props.style,
    disabled: Boolean(props.disabled),
    title: props.title,
    onClick: props.disabled ? undefined : props.onClick,
  },
    props.icon ? h(Icon, { name: props.icon, size: props.size === 'sm' ? 13 : 15 }) : null,
    props.children || null,
  );
}
function Pill(props) {
  const tone = props.tone ? `ec-pill-${props.tone}` : '';
  return h('span', { className: ['ec-pill', tone, props.className || ''].filter(Boolean).join(' '), style: props.style, title: props.title }, props.children);
}
function ProgressBar(props) {
  const percent = percentOf(props.value, props.total === undefined ? 100 : props.total);
  const color = props.tone === 'ok' ? 'var(--ec-ok)'
    : props.tone === 'bad' ? 'var(--ec-bad)'
      : props.tone === 'warn' ? 'var(--ec-warn)'
        : undefined;
  return h('div', {
    className: 'ec-progress',
    style: props.style,
    role: 'progressbar',
    'aria-valuemin': 0,
    'aria-valuemax': 100,
    'aria-valuenow': Math.round(percent),
    'aria-valuetext': props.label ? `${props.label} ${Math.round(percent)}%` : `${Math.round(percent)}%`,
  },
    h('span', { style: { width: `${percent}%`, background: color } }),
  );
}
function Ring(props) {
  const size = props.size || 66;
  const stroke = props.stroke || 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const percent = clampNumber(percentOf(props.value, props.total === undefined ? 100 : props.total), 0, 100);
  const done = circumference * (percent / 100);
  const tone = props.tone === 'ok' ? 'var(--ec-ok)' : props.tone === 'warn' ? 'var(--ec-warn)' : props.tone === 'bad' ? 'var(--ec-bad)' : 'var(--ec-brand)';
  return h('svg', { width: size, height: size, viewBox: `0 0 ${size} ${size}`, role: 'img', 'aria-label': `${Math.round(percent)}%` },
    h('circle', { cx: size / 2, cy: size / 2, r: radius, fill: 'none', stroke: 'var(--ec-surface-2)', strokeWidth: stroke }),
    h('circle', {
      cx: size / 2,
      cy: size / 2,
      r: radius,
      fill: 'none',
      stroke: tone,
      strokeWidth: stroke,
      strokeLinecap: 'round',
      strokeDasharray: `${done} ${circumference - done}`,
      transform: `rotate(-90 ${size / 2} ${size / 2})`,
      style: { transition: 'stroke-dasharray .4s ease' },
    }),
    props.label !== undefined
      ? h('text', { x: '50%', y: props.sub ? '46%' : '52%', textAnchor: 'middle', dominantBaseline: 'middle', className: 'ec-ring-label' }, props.label)
      : null,
    props.sub
      ? h('text', { x: '50%', y: '64%', textAnchor: 'middle', dominantBaseline: 'middle', className: 'ec-ring-sub' }, props.sub)
      : null,
  );
}
function Stat(props) {
  return h('div', { style: st({ minWidth: 0 }, props.style) },
    h('div', { className: 'ec-stat-value', style: props.tone ? { color: `var(--ec-${props.tone})` } : undefined }, props.value),
    h('div', { className: 'ec-stat-label' }, props.label),
    props.hint ? h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 2 } }, props.hint) : null,
  );
}
function ScoreBar(props) {
  const max = props.max === undefined ? 15 : props.max;
  const percent = clampNumber(percentOf(props.value, max), 0, 100);
  const tone = percent >= 80 ? 'ok' : percent >= 60 ? 'brand' : percent >= 40 ? 'warn' : 'bad';
  return h('div', { style: { marginBottom: 8 } },
    h('div', { className: 'ec-row-between', style: { marginBottom: 3 } },
      h('span', { className: 'ec-small' }, props.label),
      h('span', { className: 'ec-small ec-muted ec-mono' }, props.display || `${roundHalf(props.value)} / ${max}`),
    ),
    h(ProgressBar, { value: props.value, total: max, tone }),
  );
}
function Empty(props) {
  return h('div', { className: 'ec-empty', style: props.style },
    props.icon ? h(Icon, { name: props.icon, size: 26, style: { color: 'var(--ec-text-3)' } }) : null,
    h('div', { className: 'ec-empty-title' }, props.title || L('暂无数据', 'Nothing here yet')),
    props.desc ? h('div', null, props.desc) : null,
    props.action ? h('div', { style: { marginTop: 10 } }, props.action) : null,
  );
}
function Loading(props) {
  return h('div', { className: 'ec-empty', style: props.style },
    h('div', { className: 'ec-row', style: { justifyContent: 'center', gap: 10 } },
      h('span', { className: 'ec-spinner' }),
      h('span', { className: 'ec-small ec-muted' }, props.label || L('加载中…', 'Loading…')),
    ),
    props.rows
      ? h('div', { style: { marginTop: 14, display: 'grid', gap: 8 } },
        Array.from({ length: props.rows }).map((_, index) => h('div', { key: index, className: 'ec-skeleton', style: { width: `${70 + (index % 3) * 10}%`, margin: '0 auto' } })),
      )
      : null,
  );
}
/** Inline "AI is grading… Ns elapsed" strip for long AI requests. */
function GradingHint(props) {
  const seconds = useElapsed(!!props.active);
  if (!props.active) return null;
  const slow = seconds >= 20;
  const base = props.label || L('AI 正在批改', 'AI is grading');
  const tail = slow
    ? L(`长文本可能需要 20–60 秒（已等待 ${Math.round(seconds)} 秒）`, `Long texts can take 20–60s (${Math.round(seconds)}s elapsed)`)
    : L(`已等待 ${Math.round(seconds)} 秒`, `${Math.round(seconds)}s elapsed`);
  return h('div', { className: 'ec-row', style: { gap: 8, marginTop: 8, alignItems: 'center', flexWrap: 'wrap' } },
    h('span', { className: 'ec-spinner' }),
    h('span', { className: 'ec-tiny ec-muted' }, `${base}… ${tail}`),
  );
}
function ErrorNotice(props) {
  const message = props.error ? describeError(props.error) : (props.message || L('加载失败', 'Failed to load'));
  return h('div', {
    className: 'ec-card',
    style: { borderColor: 'color-mix(in srgb, var(--ec-bad) 38%, transparent)' },
  },
    h('div', { className: 'ec-row', style: { gap: 8 } },
      h(Icon, { name: 'alert', size: 16, style: { color: 'var(--ec-bad)' } }),
      h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
        h('div', { className: 'ec-h3' }, props.title || L('出错了', 'Something went wrong')),
        h('div', { className: 'ec-small ec-muted' }, message),
      ),
      props.onRetry ? h(Btn, { size: 'sm', variant: 'outline', onClick: props.onRetry }, L('重试', 'Retry')) : null,
    ),
  );
}
function Segmented(props) {
  const options = props.options || [];
  return h('div', { className: 'ec-segmented', style: st({ display: 'flex', alignItems: 'center', flexWrap: 'nowrap', gap: 4, padding: 3, borderRadius: 999, background: 'var(--ec-surface-2)', width: 'fit-content', maxWidth: '100%', overflowX: 'auto' }, props.style) },
    options.map((option) => {
      const value = typeof option === 'string' ? option : option.value;
      const label = typeof option === 'string' ? option : option.label;
      const active = value === props.value;
      return h('button', {
        key: value,
        type: 'button',
        className: 'ec-tab',
        'data-active': active ? 'true' : 'false',
        'aria-pressed': active ? 'true' : 'false',
        style: st({ padding: '4px 12px', background: active ? 'var(--ec-surface)' : 'transparent', boxShadow: active ? 'var(--ec-shadow-xs)' : 'none' }, props.size === 'sm' ? { fontSize: 12, padding: '2px 9px' } : null),
        onClick: () => props.onChange(value),
      }, label);
    }),
  );
}
function Field(props) {
  return h('label', { style: st({ display: 'block', marginBottom: props.inline ? 0 : 12 }, props.style) },
    props.label ? h('div', { className: 'ec-small', style: { fontWeight: 560, marginBottom: 4 } }, props.label) : null,
    props.children,
    props.hint ? h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 4 } }, props.hint) : null,
  );
}
function Input(props) {
  return h('input', {
    className: 'ec-input',
    type: props.type || 'text',
    value: props.value === undefined ? '' : props.value,
    placeholder: props.placeholder,
    inputMode: props.inputMode,
    min: props.min,
    max: props.max,
    style: props.style,
    onChange: (event) => props.onChange && props.onChange(event.target.value),
    onKeyDown: props.onKeyDown,
    disabled: props.disabled,
  });
}
function Textarea(props) {
  return h('textarea', {
    className: 'ec-textarea',
    value: props.value === undefined ? '' : props.value,
    placeholder: props.placeholder,
    rows: props.rows || 8,
    style: props.style,
    spellCheck: props.spellCheck === undefined ? false : props.spellCheck,
    onChange: (event) => props.onChange && props.onChange(event.target.value),
    disabled: props.disabled,
  });
}
function Toggle(props) {
  const on = Boolean(props.checked);
  return h('button', {
    type: 'button',
    role: 'switch',
    'aria-checked': on,
    'aria-label': props.title || props.ariaLabel || props.label || undefined,
    disabled: Boolean(props.disabled),
    onClick: () => { if (props.disabled) return; props.onChange(!on); },
    style: {
      width: 38, height: 22, borderRadius: 999, border: 0, cursor: props.disabled ? 'not-allowed' : 'pointer', opacity: props.disabled ? 0.55 : 1, padding: 2,
      background: on ? 'var(--ec-brand)' : 'var(--ec-border-strong)',
      display: 'inline-flex', alignItems: 'center', justifyContent: on ? 'flex-end' : 'flex-start',
      transition: 'background .15s', flex: '0 0 auto',
    },
  }, h('span', { style: { width: 18, height: 18, borderRadius: '50%', background: 'var(--ec-surface)', boxShadow: 'var(--ec-shadow-sm)' } }));
}
/**
 * Render a radio list for a multiple-choice question.
 * props: { options:[{key,text}], value, onChange, revealed, answer, disabled }
 */
function QuestionOptions(props) {
  return h('div', { className: 'ec-list' },
    (props.options || []).map((option) => {
      let state = props.value === option.key ? 'selected' : 'default';
      if (props.revealed) {
        if (option.key === props.answer) state = 'correct';
        else if (props.value === option.key) state = 'wrong';
        else state = 'default';
      }
      return h('button', {
        key: option.key,
        type: 'button',
        className: 'ec-option',
        'data-state': state,
        disabled: props.disabled || props.revealed,
        onClick: () => props.onChange && props.onChange(option.key),
      },
        h('span', { className: 'ec-option-key' }, option.key),
        h('span', { style: { flex: '1 1 auto' } }, option.text),
        props.revealed && option.key === props.answer ? h(Icon, { name: 'check', size: 15, style: { color: 'var(--ec-ok)', marginTop: 2 } }) : null,
        props.revealed && props.value === option.key && option.key !== props.answer ? h(Icon, { name: 'x', size: 15, style: { color: 'var(--ec-bad)', marginTop: 2 } }) : null,
      );
    }),
  );
}
/**
 * Select or double-click an English word inside any article text to look it up.
 * Uses the same /words/search dictionary as the vocabulary tab; the card is
 * fixed to the bottom-right so it works inside scrolled articles without
 * needing portal/positioning maths.
 */
function richTextSentenceAt(selection) {
  try {
    if (!selection || selection.isCollapsed || !selection.anchorNode) return '';
    const node = selection.anchorNode;
    const textNode = node.nodeType === 3
      ? node
      : (node.firstChild && node.firstChild.nodeType === 3 ? node.firstChild : null);
    if (!textNode) return '';
    const paragraphEl = textNode.parentElement;
    if (!paragraphEl) return '';
    const paragraph = String(paragraphEl.textContent || '');
    if (paragraph.length < 12) return '';
    let offset = Number(selection.anchorOffset) || 0;
    if (node.nodeType !== 3) offset = 0;
    offset = Math.max(0, Math.min(offset, paragraph.length));
    const boundary = /[.!?;。！？；]/;
    let start = offset;
    while (start > 0 && !boundary.test(paragraph[start - 1])) start -= 1;
    while (start < paragraph.length && /\s/.test(paragraph[start])) start += 1;
    let end = offset;
    while (end < paragraph.length && !boundary.test(paragraph[end])) end += 1;
    if (end < paragraph.length) end += 1;
    const sentence = paragraph.slice(start, end).replace(/\s+/g, ' ').trim();
    return sentence.length >= 12 ? sentence.slice(0, 400) : '';
  } catch (error) {
    return '';
  }
}
function RichText(props) {
  const text = String(props.text || '');
  const paragraphs = text.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
  const className = props.className || 'ec-article';
  const [lookup, setLookup] = React.useState(null);
  const lookupRef = React.useRef(null);
  lookupRef.current = lookup;
  const [lookupPos, setLookupPos] = React.useState(null);
  const lookupDragRef = React.useRef(null);
  const closeLookup = React.useCallback(() => {
    setLookup(null);
    setLookupPos(null);
  }, []);
  const onLookupDragStart = React.useCallback((event) => {
    if (event.button !== undefined && event.button !== 0) return;
    if (event.target && event.target.closest && event.target.closest('button')) return;
    const card = event.currentTarget && event.currentTarget.closest ? event.currentTarget.closest('.ec-lookup') : null;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    lookupDragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    };
    event.preventDefault();
    const move = (moveEvent) => {
      const drag = lookupDragRef.current;
      if (!drag) return;
      const maxLeft = Math.max(8, window.innerWidth - (drag.width || 260) - 8);
      const maxTop = Math.max(8, window.innerHeight - (drag.height || 180) - 8);
      const left = Math.min(maxLeft, Math.max(8, drag.left + (moveEvent.clientX - drag.startX)));
      const top = Math.min(maxTop, Math.max(8, drag.top + (moveEvent.clientY - drag.startY)));
      setLookupPos({ left, top });
    };
    const stop = () => {
      lookupDragRef.current = null;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  }, []);
  const lookupPosStyle = lookupPos
    ? { left: lookupPos.left, top: lookupPos.top, right: 'auto', bottom: 'auto' }
    : undefined;
  const lookupHeadProps = {
    onPointerDown: onLookupDragStart,
    title: L('拖动标题可移动查词窗口', 'Drag the title to move this lookup window'),
    style: { cursor: 'move', userSelect: 'none', touchAction: 'none' },
  };
  React.useEffect(() => {
    if (!lookup) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setLookup(null);
        setLookupPos(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lookup]);
  const chooseWord = React.useCallback((raw, context) => {
    const match = /^[A-Za-z][A-Za-z'-]{1,32}$/.exec(String(raw || '').trim());
    if (!match) return;
    const word = match[0].toLowerCase();
    setLookup({
      kind: 'word',
      word,
      context: String(context || '').replace(/\s+/g, ' ').trim().slice(0, 400),
      status: 'loading',
      result: null,
      error: null,
      adding: false,
      aiStatus: 'idle',
      ai: null,
      aiError: null,
    });
    api.get('/words/search?q=' + encodeURIComponent(word))
      .then((result) => {
        setLookup((previous) => (previous && previous.word === word
          ? { ...previous, status: 'ready', result }
          : previous));
      })
      .catch((error) => {
        setLookup((previous) => (previous && previous.word === word
          ? { ...previous, status: 'error', error }
          : previous));
      });
  }, []);
  const chooseSentence = React.useCallback((raw) => {
    const sentence = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 500);
    if (sentence.length < 12) return;
    setLookup({ kind: 'sentence', sentence, status: 'ready', aiStatus: 'loading', ai: null, aiError: null });
    api.post('/ai/explain', { text: sentence, context: props.lookupContext || '' })
      .then((result) => {
        setLookup((previous) => (previous && previous.sentence === sentence
          ? { ...previous, aiStatus: 'ready', ai: result }
          : previous));
      })
      .catch((error) => {
        setLookup((previous) => (previous && previous.sentence === sentence
          ? { ...previous, aiStatus: 'error', aiError: describeError(error) }
          : previous));
      });
  }, [props.lookupContext]);
  const lastPickRef = React.useRef({ text: '', at: 0 });
  const pickSelection = React.useCallback((raw, context) => {
    const text = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!text) return;
    const now = Date.now();
    if (lastPickRef.current.text === text && now - lastPickRef.current.at < 700) return;
    lastPickRef.current = { text, at: now };
    if (/^[A-Za-z][A-Za-z'-]{1,32}$/.test(text)) chooseWord(text, context);
    else if (text.length >= 12) chooseSentence(text);
  }, [chooseWord, chooseSentence]);
  const onPickWord = React.useCallback(() => {
    if (props.lookup === false) return;
    try {
      const selection = window.getSelection ? window.getSelection() : null;
      if (selection && selection.isCollapsed === false) pickSelection(selection.toString(), richTextSentenceAt(selection));
    } catch {
    }
  }, [pickSelection, props.lookup]);
  const onDoubleClickWord = React.useCallback((event) => {
    if (props.lookup === false) return;
    try {
      const selection = window.getSelection ? window.getSelection() : null;
      if (selection && selection.isCollapsed === false) pickSelection(selection.toString(), richTextSentenceAt(selection));
      else if (event && event.target && typeof event.target.textContent === 'string') {
        pickSelection(event.target.textContent);
      }
    } catch {
    }
  }, [pickSelection, props.lookup]);
  const addLookupWord = React.useCallback(() => {
    const current = lookupRef.current;
    if (!current || current.adding) return;
    setLookup((previous) => (previous ? { ...previous, adding: true } : previous));
    const context = String(current.context || props.lookupContext || '').replace(/\s+/g, ' ').trim().slice(0, 400);
    api.post('/words/add', { word: current.word, context })
      .then((result) => {
        toast(result && result.created === false
          ? L('该词已在生词本中', 'Already in your wordbook')
          : (context ? L('已加入生词本，并记录原句', 'Added with the original sentence') : L('已加入生词本', 'Added to your wordbook')), 'success');
        if (typeof props.onWordAdded === 'function') props.onWordAdded(current.word, context);
        setLookup((previous) => (previous ? { ...previous, adding: false } : previous));
      })
      .catch((error) => {
        toast(describeError(error), 'error');
        setLookup((previous) => (previous ? { ...previous, adding: false } : previous));
      });
  }, [props.lookupContext, props.onWordAdded]);
  const explainLookupWord = React.useCallback(() => {
    const current = lookupRef.current;
    if (!current || current.aiStatus === 'loading') return;
    setLookup((previous) => (previous ? { ...previous, aiStatus: 'loading', aiError: null } : previous));
    api.post('/ai/word', { word: current.word })
      .then((result) => {
        setLookup((previous) => (previous && previous.word === current.word
          ? { ...previous, aiStatus: 'ready', ai: result }
          : previous));
      })
      .catch((error) => {
        setLookup((previous) => (previous && previous.word === current.word
          ? { ...previous, aiStatus: 'error', aiError: describeError(error) }
          : previous));
      });
  }, []);
  const handlers = {
    onMouseUp: onPickWord,
    onDoubleClick: onDoubleClickWord,
    onTouchEnd: onPickWord,
  };
  const closeLookupButton = h(Btn, { variant: 'ghost', size: 'sm', icon: 'x', title: L('关闭', 'Close'), onClick: closeLookup });
  let card = null;
  if (lookup && lookup.kind === 'sentence') {
    const explanation = lookup.ai || null;
    card = h('div', { className: 'ec-lookup ec-lookup-sentence', role: 'dialog', 'aria-label': L('AI 句子精讲', 'AI sentence explain'), style: lookupPosStyle },
      h('div', Object.assign({ className: 'ec-lookup-head' }, lookupHeadProps),
        h('span', { className: 'ec-lookup-word' }, L('AI 句子精讲', 'AI sentence explain')),
        closeLookupButton,
      ),
      h('div', { className: 'ec-lookup-quote' }, lookup.sentence),
      lookup.aiStatus === 'loading'
        ? h('div', { className: 'ec-small ec-muted', style: { marginTop: 8 } }, L('AI 正在拆解句子…', 'AI is explaining the sentence…'))
        : null,
      lookup.aiStatus === 'error'
        ? h('div', { className: 'ec-small', style: { color: 'var(--ec-warn)', marginTop: 8 } },
          describeError(lookup.aiError),
          h(Btn, {
            size: 'sm', variant: 'outline', icon: 'refresh', style: { marginLeft: 8 },
            onClick: () => chooseSentence(lookup.sentence),
          }, L('重试', 'Retry')))
        : null,
      explanation && explanation.translation
        ? h('div', { className: 'ec-small', style: { marginTop: 8 } }, String(explanation.translation))
        : null,
      explanation && Array.isArray(explanation.points) && explanation.points.length > 0
        ? h('div', null, explanation.points.slice(0, 4).map((point, index) =>
          h('div', { key: index, className: 'ec-lookup-point' },
            point.sentence ? h('div', { className: 'ec-small ec-muted' }, String(point.sentence)) : null,
            point.analysis ? h('div', { className: 'ec-small', style: { marginTop: 2 } }, String(point.analysis)) : null,
            Array.isArray(point.grammar) && point.grammar.length > 0
              ? h('div', { className: 'ec-lookup-grammar' },
                point.grammar.slice(0, 4).map((grammar, grammarIndex) => h(Pill, { key: grammarIndex }, String(grammar))))
              : null,
          )))
        : null,
      explanation && Array.isArray(explanation.keyWords) && explanation.keyWords.length > 0
        ? h('div', { className: 'ec-lookup-ai' }, explanation.keyWords.slice(0, 6).map((item, index) =>
          h('div', { key: index, className: 'ec-small', style: { marginTop: 4 } },
            h('span', { className: 'ec-mono', style: { fontWeight: 600 } }, String(item.word || '')),
            item.note ? h('span', { className: 'ec-muted' }, ' — ' + String(item.note)) : null)))
        : null,
      explanation && Array.isArray(explanation.paraphraseMap) && explanation.paraphraseMap.length > 0
        ? h('div', { className: 'ec-lookup-ai' },
          h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 8 } }, L('同义替换（可迁移到写作）', 'Paraphrases')),
          explanation.paraphraseMap.slice(0, 6).map((item, index) =>
            h('div', { key: index, className: 'ec-lookup-point' },
              h('span', { className: 'ec-mono', style: { fontWeight: 620 } }, String(item.phrase || '')),
              item.meaning ? h('span', { className: 'ec-small ec-muted' }, ' — ' + String(item.meaning)) : null,
              item.usage ? h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 2 } }, String(item.usage)) : null,
              item.tip ? h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 2 } }, String(item.tip)) : null,
            )))
        : null,
    );
  } else if (lookup) {
    card = h('div', { className: 'ec-lookup', role: 'dialog', 'aria-label': L('查词', 'Word lookup'), style: lookupPosStyle },
      h('div', Object.assign({ className: 'ec-lookup-head' }, lookupHeadProps),
        h('span', { className: 'ec-lookup-word' }, lookup.word),
        closeLookupButton,
      ),
      lookup.context
        ? h('div', { className: 'ec-lookup-quote', style: { marginTop: 6, fontSize: 12 } }, lookup.context)
        : null,
      lookup.status === 'loading' ? h('div', { className: 'ec-small ec-muted' }, L('正在查词…', 'Looking up…')) : null,
      lookup.status === 'error' ? h('div', { className: 'ec-small', style: { color: 'var(--ec-bad)' } }, describeError(lookup.error)) : null,
      lookup.status === 'ready'
        ? h('div', null, (function renderEntry() {
          const result = lookup.result || {};
          const first = Array.isArray(result.results) && result.results.length > 0 ? result.results[0] : null;
          if (!first) {
            return h('div', { className: 'ec-small ec-muted' }, L('词典未收录这个词，可直接加入生词本。', 'Not in the dictionary — add it to your wordbook instead.'));
          }
          const phon = first.phonetic ? String(first.phonetic) : '';
          const lines = String(first.translation || first.definition || '').split(/\n+/).slice(0, 3);
          return h('div', null,
            phon ? h('div', { className: 'ec-small ec-faint' }, phon) : null,
            lines.map((line, index) => h('div', { key: index, className: 'ec-small', style: { marginTop: 2 } }, line)),
          );
        })())
        : null,
      lookup.status === 'ready'
        ? h('div', { className: 'ec-lookup-actions' },
          h(Btn, { size: 'sm', variant: 'primary', icon: 'plus', disabled: lookup.adding, onClick: addLookupWord },
            lookup.adding ? L('加入中…', 'Adding…') : L('加入生词本', 'Add to wordbook')),
          h(Btn, { size: 'sm', variant: 'outline', icon: 'sparkles', disabled: lookup.aiStatus === 'loading', onClick: explainLookupWord },
            lookup.aiStatus === 'loading' ? L('AI 解析中…', 'AI explaining…') : L('AI 详解', 'AI explain')),
        )
        : null,
      lookup.aiStatus === 'error' ? h('div', { className: 'ec-small', style: { color: 'var(--ec-warn)', marginTop: 8 } }, lookup.aiError) : null,
      lookup.aiStatus === 'ready' && lookup.ai
        ? h('div', { className: 'ec-lookup-ai' },
          lookup.ai.meaning ? h('div', { className: 'ec-small', style: { marginTop: 6 } }, String(lookup.ai.meaning)) : null,
          lookup.ai.translation ? h('div', { className: 'ec-small', style: { marginTop: 6 } }, String(lookup.ai.translation)) : null,
          lookup.ai.usage ? h('div', { className: 'ec-small ec-muted', style: { marginTop: 4 } }, String(lookup.ai.usage)) : null,
          Array.isArray(lookup.ai.examples) && lookup.ai.examples.length > 0
            ? h('div', { style: { marginTop: 6 } },
              lookup.ai.examples.slice(0, 3).map((example, index) => h('div', { key: index, className: 'ec-small ec-muted' },
                typeof example === 'string' ? example : `${example.en || ''}${example.zh ? ' — ' + example.zh : ''}`,
              )))
            : null,
          Array.isArray(lookup.ai.paraphrases) && lookup.ai.paraphrases.length > 0
            ? h('div', { style: { marginTop: 8 } },
              h('div', { className: 'ec-tiny ec-faint' }, L('同义替换', 'Paraphrases')),
              lookup.ai.paraphrases.slice(0, 4).map((item, index) => h('div', { key: index, className: 'ec-small', style: { marginTop: 3 } },
                h('span', { className: 'ec-mono', style: { fontWeight: 620 } }, String(item.term || '')),
                item.register ? h('span', { className: 'ec-tiny ec-faint' }, ' · ' + String(item.register)) : null,
                item.usage ? h('span', { className: 'ec-muted' }, ' — ' + String(item.usage)) : null,
              )))
            : null,
          lookup.ai.examTip
            ? h('div', { className: 'ec-small', style: { marginTop: 8, color: 'var(--ec-warn)' } },
              L('考点：', 'Exam tip: ') + String(lookup.ai.examTip))
            : null,
        )
        : null,
    );
  }
  if (paragraphs.length <= 1) {
    return h('div', { className, style: props.style, ...handlers }, text.replace(/\n/g, ' '), card);
  }
  return h('div', { className, style: props.style, ...handlers },
    paragraphs.map((paragraph, index) => h('p', { key: index }, paragraph.replace(/\n/g, ' '))),
    card,
  );
}
function Bullets(props) {
  return h('ul', { style: st({ margin: 0, paddingLeft: 18 }, props.style) },
    (props.items || []).map((item, index) => h('li', { key: index, style: { marginBottom: 4 } },
      typeof item === 'string' ? item : h(RichText, { text: String(item), className: 'ec-small' }),
    )),
  );
}
function DividerLabel(props) {
  return h('div', { className: 'ec-divider-label', style: props.style }, props.children || props.label || '');
}
const ecModalStack = [];
let ecModalSeq = 0;
let ecModalBodyOverflow = null;
function Modal(props) {
  const modalRef = React.useRef(null);
  const onCloseRef = React.useRef(props.onClose);
  onCloseRef.current = props.onClose;
  const titleIdRef = React.useRef(null);
  if (!titleIdRef.current) {
    ecModalSeq += 1;
    titleIdRef.current = `ec-modal-title-${ecModalSeq}`;
  }
  const titleId = titleIdRef.current;
  const [dragOffset, setDragOffset] = React.useState(null);
  const draggable = props.draggable === true;
  const onHeaderPointerDown = (event) => {
    if (!draggable || !modalRef.current) return;
    if (event.button !== undefined && event.button !== 0) return;
    if (event.target && event.target.closest && event.target.closest('button')) return;
    const startX = event.clientX;
    const startY = event.clientY;
    const limitX = Math.max(0, window.innerWidth / 2 - 120);
    const limitY = Math.max(0, window.innerHeight / 2 - 80);
    event.preventDefault();
    const move = (moveEvent) => {
      const nextX = Math.max(-limitX, Math.min(limitX, moveEvent.clientX - startX));
      const nextY = Math.max(-limitY, Math.min(limitY, moveEvent.clientY - startY));
      setDragOffset({ x: nextX, y: nextY });
    };
    const stop = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  };
  React.useEffect(() => {
    const previous = document.activeElement;
    const entry = {
      close: () => {
        const handler = onCloseRef.current;
        if (typeof handler === 'function') handler();
      },
    };
    ecModalStack.push(entry);
    if (ecModalStack.length === 1) {
      try {
        ecModalBodyOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
      } catch {
      }
    }
    const node = modalRef.current;
    if (node && typeof node.focus === 'function') {
      try {
        node.focus();
      } catch {
      }
    }
    const onKey = (event) => {
      const top = ecModalStack[ecModalStack.length - 1];
      if (event.key === 'Escape') {
        if (top === entry) {
          event.preventDefault();
          entry.close();
        }
        return;
      }
      if (event.key !== 'Tab' || top !== entry || !modalRef.current) return;
      const focusables = modalRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      const list = Array.prototype.filter.call(focusables, (element) => !element.disabled && element.offsetParent !== null);
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      const index = ecModalStack.indexOf(entry);
      if (index >= 0) ecModalStack.splice(index, 1);
      if (ecModalStack.length === 0) {
        try {
          document.body.style.overflow = ecModalBodyOverflow || '';
        } catch {
        }
        ecModalBodyOverflow = null;
      }
      if (previous && typeof previous.focus === 'function') {
        try {
          previous.focus();
        } catch {
        }
      }
    };
  }, []);
  return h('div', {
    className: 'ec-overlay',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': titleId,
    onMouseDown: (event) => {
      if (event.target === event.currentTarget && props.onClose) props.onClose();
    },
  },
    h('div', {
      ref: modalRef,
      className: 'ec-modal',
      tabIndex: -1,
      style: Object.assign(
        {},
        props.width ? { width: `min(${props.width}px, 100%)` } : null,
        dragOffset ? { transform: `translate(${dragOffset.x}px, ${dragOffset.y}px)` } : null,
      ),
    },
      h('div', {
        className: 'ec-row-between',
        onPointerDown: onHeaderPointerDown,
        title: draggable ? L('拖动标题可移动窗口', 'Drag the title to move the window') : undefined,
        style: {
          marginBottom: 12,
          cursor: draggable ? 'move' : undefined,
          userSelect: draggable ? 'none' : undefined,
          touchAction: draggable ? 'none' : undefined,
        },
      },
        h('div', null,
          h('div', { className: 'ec-h2', id: titleId }, props.title),
          props.subtitle ? h('div', { className: 'ec-small ec-muted' }, props.subtitle) : null,
        ),
        h(Btn, { variant: 'ghost', size: 'sm', icon: 'x', onClick: props.onClose }, L('关闭', 'Close')),
      ),
      props.children,
      props.footer ? h('div', { className: 'ec-row', style: { marginTop: 14, justifyContent: 'flex-end' } }, props.footer) : null,
    ),
  );
}
function ToastHost(props) {
  const items = props.items || [];
  if (items.length === 0) return null;
  return h('div', { className: 'ec-toast-wrap', 'aria-live': 'polite' },
    items.map((item) => h('div', {
      key: item.id,
      className: 'ec-toast',
      'data-kind': item.kind,
      role: item.kind === 'error' ? 'alert' : 'status',
      tabIndex: 0,
      title: L('点击关闭', 'Click to dismiss'),
      onClick: () => {
        if (props.onDismiss) props.onDismiss(item.id);
      },
      onKeyDown: (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        if (props.onDismiss) props.onDismiss(item.id);
      },
    }, item.message)),
  );
}
function AIBadge(props) {
  const ai = props.ai || {};
  if (ai.available) {
    return h(Pill, { tone: 'brand', title: ai.model ? `${ai.model}` : undefined },
      h(Icon, { name: 'sparkles', size: 12 }),
      L('AI 已连接', 'AI ready'),
      ai.model ? h('span', { className: 'ec-tiny ec-faint' }, `· ${String(ai.model).split('/').pop()}`) : null,
    );
  }
  return h(Pill, { tone: 'warn', title: L('在 DSH 中配置默认模型后可用', 'Configure a default model in DSH') },
    h(Icon, { name: 'sparkles', size: 12 }),
    L('AI 未配置', 'AI off'),
  );
}
function StreakPill(props) {
  return h(Pill, { tone: 'warn' },
    h(Icon, { name: 'flame', size: 12 }),
    `${L('连续', 'Streak')} ${props.current || 0} ${L('天', 'd')}`,
  );
}
const ICON_SHAPES = {
  grid: [['rect', { x: 3.5, y: 3.5, width: 7, height: 7, rx: 1.5 }], ['rect', { x: 13.5, y: 3.5, width: 7, height: 4.5, rx: 1.5 }], ['rect', { x: 13.5, y: 10.5, width: 7, height: 10, rx: 1.5 }], ['rect', { x: 3.5, y: 13.5, width: 7, height: 7, rx: 1.5 }]],
  book: [['path', { d: 'M4 19.5V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z' }], ['path', { d: 'M19 15H6a2 2 0 0 0-2 2' }]],
  headphones: [['path', { d: 'M4 14v-2a8 8 0 0 1 16 0v2' }], ['rect', { x: 2.5, y: 13.5, width: 4, height: 6.5, rx: 1.6 }], ['rect', { x: 17.5, y: 13.5, width: 4, height: 6.5, rx: 1.6 }]],
  reading: [['path', { d: 'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z' }], ['path', { d: 'M14 3v6h6' }], ['path', { d: 'M8 13h8' }], ['path', { d: 'M8 17h5' }]],
  pen: [['path', { d: 'M12 20h9' }], ['path', { d: 'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z' }]],
  languages: [['path', { d: 'M4 5h9' }], ['path', { d: 'M8 3v2' }], ['path', { d: 'M11 5c0 4.5-3.2 7.4-7 8.5' }], ['path', { d: 'M6 9c1.2 2.2 3 3.7 5 4.5' }], ['path', { d: 'M13.5 20l4-10 4 10' }], ['path', { d: 'M15 16.5h5' }]],
  mic: [['rect', { x: 9, y: 2.5, width: 6, height: 11, rx: 3 }], ['path', { d: 'M5.5 11a6.5 6.5 0 0 0 13 0' }], ['path', { d: 'M12 17.5V21' }], ['path', { d: 'M8.5 21h7' }]],
  timer: [['circle', { cx: 12, cy: 13, r: 8 }], ['path', { d: 'M12 9v4l2.5 1.5' }], ['path', { d: 'M9 2.5h6' }]],
  settings: [['path', { d: 'M4 7h16' }], ['path', { d: 'M4 12h16' }], ['path', { d: 'M4 17h16' }], ['circle', { cx: 9, cy: 7, r: 2 }], ['circle', { cx: 15, cy: 12, r: 2 }], ['circle', { cx: 8, cy: 17, r: 2 }]],
  search: [['circle', { cx: 11, cy: 11, r: 6.5 }], ['path', { d: 'M20 20l-3.8-3.8' }]],
  plus: [['path', { d: 'M12 5v14' }], ['path', { d: 'M5 12h14' }]],
  x: [['path', { d: 'M6 6l12 12' }], ['path', { d: 'M18 6L6 18' }]],
  check: [['path', { d: 'M4.5 12.5l5 5 10-11' }]],
  play: [['path', { d: 'M8 5.5v13l10-6.5z', fill: 'currentColor' }]],
  pause: [['path', { d: 'M9 5v14' }], ['path', { d: 'M15 5v14' }]],
  refresh: [['path', { d: 'M20 12a8 8 0 1 1-2.4-5.7' }], ['path', { d: 'M20 4v5h-5' }]],
  trash: [['path', { d: 'M4 7h16' }], ['path', { d: 'M9 7V4.5h6V7' }], ['path', { d: 'M6.5 7l1 13h9l1-13' }], ['path', { d: 'M10 11v6' }], ['path', { d: 'M14 11v6' }]],
  volume: [['path', { d: 'M4 9.5h4l5-4v13l-5-4H4z' }], ['path', { d: 'M16.5 8.5a5 5 0 0 1 0 7' }], ['path', { d: 'M19 6a8.5 8.5 0 0 1 0 12' }]],
  'volume-off': [['path', { d: 'M4 9.5h4l5-4v13l-5-4H4z' }], ['path', { d: 'M17 9.5l5 5' }], ['path', { d: 'M22 9.5l-5 5' }]],
  star: [['path', { d: 'M12 3.5l2.7 5.6 6 .8-4.4 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.3 9.9l6-.8z' }]],
  flame: [['path', { d: 'M12 21c4 0 6.5-2.6 6.5-6 0-4-3-6.3-3.5-9.5-2 1.8-3 3.9-3 5.5-1-1-1.5-2-1.7-3.5C8 10 5.5 12 5.5 15c0 3.4 2.5 6 6.5 6z' }]],
  clock: [['circle', { cx: 12, cy: 12, r: 8.5 }], ['path', { d: 'M12 7.5V12l3 2' }]],
  download: [['path', { d: 'M12 3.5v11' }], ['path', { d: 'M7.5 10.5L12 15l4.5-4.5' }], ['path', { d: 'M5 19.5h14' }]],
  upload: [['path', { d: 'M12 20V8.5' }], ['path', { d: 'M7.5 13L12 8.5l4.5 4.5' }], ['path', { d: 'M5 4.5h14' }]],
  sparkles: [['path', { d: 'M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z' }], ['path', { d: 'M18.5 14.5l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z' }]],
  'arrow-right': [['path', { d: 'M4.5 12h14' }], ['path', { d: 'M13.5 7l5 5-5 5' }]],
  'arrow-left': [['path', { d: 'M19.5 12h-14' }], ['path', { d: 'M10.5 7l-5 5 5 5' }]],
  'chevron-right': [['path', { d: 'M9 5l7 7-7 7' }]],
  'chevron-down': [['path', { d: 'M6 9l6 6 6-6' }]],
  eye: [['path', { d: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z' }], ['circle', { cx: 12, cy: 12, r: 3 }]],
  'eye-off': [['path', { d: 'M4 4l16 16' }], ['path', { d: 'M9.9 5.9A9.8 9.8 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.6' }], ['path', { d: 'M6.1 7.7A17.4 17.4 0 0 0 2.5 12S6 18.5 12 18.5a9.6 9.6 0 0 0 4-.9' }]],
  copy: [['rect', { x: 9, y: 9, width: 11, height: 11, rx: 2 }], ['path', { d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' }]],
  external: [['path', { d: 'M14 4h6v6' }], ['path', { d: 'M20 4l-9 9' }], ['path', { d: 'M18 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5' }]],
  info: [['circle', { cx: 12, cy: 12, r: 8.5 }], ['path', { d: 'M12 11v5' }], ['circle', { cx: 12, cy: 8, r: 0.9, fill: 'currentColor', stroke: 'none' }]],
  alert: [['path', { d: 'M12 4l9 16H3z' }], ['path', { d: 'M12 10v4' }], ['circle', { cx: 12, cy: 17.2, r: 0.9, fill: 'currentColor', stroke: 'none' }]],
  list: [['path', { d: 'M8 6h13' }], ['path', { d: 'M8 12h13' }], ['path', { d: 'M8 18h13' }], ['circle', { cx: 3.8, cy: 6, r: 1.1, fill: 'currentColor', stroke: 'none' }], ['circle', { cx: 3.8, cy: 12, r: 1.1, fill: 'currentColor', stroke: 'none' }], ['circle', { cx: 3.8, cy: 18, r: 1.1, fill: 'currentColor', stroke: 'none' }]],
  target: [['circle', { cx: 12, cy: 12, r: 8.5 }], ['circle', { cx: 12, cy: 12, r: 4.5 }], ['circle', { cx: 12, cy: 12, r: 1.1, fill: 'currentColor', stroke: 'none' }]],
  translate: [['path', { d: 'M4 5h9' }], ['path', { d: 'M8 3v2' }], ['path', { d: 'M11 5c0 4.5-3.2 7.4-7 8.5' }], ['path', { d: 'M6 9c1.2 2.2 3 3.7 5 4.5' }], ['path', { d: 'M13.5 20l4-10 4 10' }], ['path', { d: 'M15 16.5h5' }]],
  bolt: [['path', { d: 'M13 3L5 13.5h5.5L11 21l8-10.5h-5.5z' }]],
  chart: [
    ['path', { d: 'M4 20V10' }],
    ['path', { d: 'M10 20V4' }],
    ['path', { d: 'M16 20v-7' }],
    ['path', { d: 'M22 20H2' }],
  ],
  rotate: [['path', { d: 'M20 12a8 8 0 1 1-2.4-5.7' }], ['path', { d: 'M20 4v5h-5' }]],
  sun: [['circle', { cx: 12, cy: 12, r: 4.2 }], ['path', { d: 'M12 2.6v2.1M12 19.3v2.1M2.6 12h2.1M19.3 12h2.1M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M18.7 5.3l-1.5 1.5M6.8 17.2l-1.5 1.5' }]],
  moon: [['path', { d: 'M20.2 14.3A8.6 8.6 0 1 1 9.7 3.8a6.9 6.9 0 0 0 10.5 10.5z' }]],
  auto: [['rect', { x: 3, y: 4.5, width: 18, height: 12, rx: 2 }], ['path', { d: 'M8.5 20h7' }], ['path', { d: 'M12 16.5V20' }]],
};
function Icon(props) {
  const size = props.size || 16;
  const shapes = ICON_SHAPES[props.name] || ICON_SHAPES.info;
  return h('svg', {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: props.strokeWidth || 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
    focusable: 'false',
    style: props.style,
    className: props.className,
  }, shapes.map((shape, index) => h(shape[0], { key: index, ...shape[1] })));
}
function PanelGlyph(props) {
  const size = Number.isFinite(Number(props.size)) ? Number(props.size) : 18;
  return h('svg', {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
    focusable: 'false',
  },
    h('path', { d: 'M2.7 3.6c1.8-.8 3.6-.8 5.3.1v8.5c-1.7-.9-3.5-.9-5.3-.1z' }),
    h('path', { d: 'M13.3 3.6c-1.8-.8-3.6-.8-5.3.1v8.5c1.7-.9 3.5-.9 5.3-.1z' }),
    h('path', { d: 'M11.4 11.7c1 .4 1.7 1 2.1 1.8' }),
  );
}
CSS_CHUNKS.push(`
.ec-root {
  --ec-radius: 16px;
  --ec-radius-sm: 10px;
  --ec-radius-xs: 8px;
  --ec-gap: 16px;
  background:
    radial-gradient(1100px 420px at 6% -12%, color-mix(in srgb, var(--ec-brand) 10%, transparent), transparent 62%),
    radial-gradient(860px 380px at 102% -8%, color-mix(in srgb, var(--ec-ok) 7%, transparent), transparent 58%),
    var(--ec-bg);
  color: var(--ec-text);
  font-family: var(--ec-font);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
.ec-root ::selection { background: color-mix(in srgb, var(--ec-brand) 24%, transparent); }
.ec-root ::-webkit-scrollbar { width: 9px; height: 9px; }
.ec-root ::-webkit-scrollbar-thumb {
  background: var(--ec-scrollbar);
  border-radius: 999px; border: 2px solid transparent; background-clip: padding-box;
}
.ec-root ::-webkit-scrollbar-track { background: transparent; }
/* ---------- header ---------- */
.ec-root {
  --ec-header-h: 78px;
  height: 100%; min-height: 0; display: flex; flex-direction: column;
}
.ec-header {
  position: relative; flex: 0 0 auto; display: flex; align-items: center; gap: 14px; flex-wrap: nowrap;
  height: 78px; box-sizing: border-box; padding: 0 22px;
  border-bottom: 1px solid color-mix(in srgb, var(--ec-border) 55%, transparent);
  background: color-mix(in srgb, var(--ec-bg) 74%, transparent);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}
.ec-header-main { display: flex; align-items: center; gap: 13px; flex: 1 1 260px; min-width: 0; }
.ec-brand {
  width: 44px; height: 44px; flex: 0 0 auto; border-radius: 14px;
  display: grid; place-items: center; color: var(--ec-brand-contrast);
  background: var(--ec-logo-grad);
  box-shadow: 0 10px 24px -12px color-mix(in srgb, var(--ec-brand) 75%, transparent), inset 0 1px 0 var(--ec-inset-highlight);
}
.ec-title { margin: 0; font-size: 20px; font-weight: 760; letter-spacing: -.4px; line-height: 1.2; }
.ec-subtitle { margin: 3px 0 0; font-size: 12.5px; color: var(--ec-text-2); display: flex; align-items: center; gap: 8px; flex-wrap: nowrap; min-width: 0; overflow: hidden; }
.ec-subtitle .ec-faint { margin: 0 !important; }
.ec-subtitle .ec-dot { width: 3px; height: 3px; border-radius: 50%; background: var(--ec-text-3); display: inline-block; }
.ec-header-meta { display: flex; align-items: center; gap: 9px; flex-wrap: nowrap; flex: 0 0 auto; }
.ec-countdown {
  display: flex; align-items: baseline; gap: 7px; padding: 8px 13px;
  border-radius: 13px; border: 1px solid color-mix(in srgb, var(--ec-brand) 20%, var(--ec-border));
  background: linear-gradient(160deg, color-mix(in srgb, var(--ec-brand) 9%, var(--ec-surface)), var(--ec-surface) 72%);
  box-shadow: var(--ec-shadow-xs);
}
.ec-countdown-num {
  font-size: 22px; font-weight: 800; line-height: 1; letter-spacing: -.6px;
  font-variant-numeric: tabular-nums;
  background: linear-gradient(135deg, var(--ec-brand), color-mix(in srgb, var(--ec-brand) 48%, #8f5bff));
  -webkit-background-clip: text; background-clip: text; color: var(--ec-brand);
}
@supports ((-webkit-background-clip: text) or (background-clip: text)) {
  .ec-countdown-num { color: transparent; }
}
.ec-countdown-unit { font-size: 11px; font-weight: 560; color: var(--ec-text-2); }
/* ---------- tabs ---------- */
.ec-tabbar {
  position: relative; flex: 0 0 auto; z-index: 6;
  display: flex; align-items: center; gap: 6px; overflow-x: auto; overflow-y: hidden;
  height: 58px; box-sizing: border-box; padding: 0 16px;
  justify-content: safe center;
  border-bottom: 1px solid color-mix(in srgb, var(--ec-border) 50%, transparent);
  background: color-mix(in srgb, var(--ec-bg) 80%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  scrollbar-width: none;
}
.ec-tabbar::-webkit-scrollbar { display: none; }
.ec-tab {
  display: inline-flex; align-items: center; justify-content: center; gap: 7px;
  flex: 1 1 0; min-width: 68px; max-width: 168px; border: 1px solid transparent; cursor: pointer; background: transparent;
  color: var(--ec-text-2); font: inherit; font-size: 13px; font-weight: 600; line-height: 1;
  height: 36px; box-sizing: border-box; padding: 0 10px; border-radius: 999px; white-space: nowrap;
  overflow: hidden;
  user-select: none; -webkit-tap-highlight-color: transparent;
  transition: background .16s ease, color .16s ease, border-color .16s ease, box-shadow .16s ease;
}
.ec-tab:hover {
  background: color-mix(in srgb, var(--ec-surface) 62%, transparent);
  border-color: color-mix(in srgb, var(--ec-border) 72%, transparent);
  color: var(--ec-text);
}
.ec-tab:active {
  background: color-mix(in srgb, var(--ec-brand) 12%, transparent);
  border-color: color-mix(in srgb, var(--ec-brand) 26%, transparent);
}
.ec-tab[data-active="true"] {
  color: var(--ec-brand);
  background: color-mix(in srgb, var(--ec-brand) 13%, transparent);
  border-color: color-mix(in srgb, var(--ec-brand) 30%, transparent);
  box-shadow: none;
}
.ec-tab[data-active="true"]:hover {
  background: color-mix(in srgb, var(--ec-brand) 18%, transparent);
}
.ec-tab svg { opacity: .82; }
.ec-tab[data-active="true"] svg { opacity: 1; }
.ec-tab:focus-visible { outline: none; box-shadow: var(--ec-ring); }
/* ---------- body & cards ---------- */
.ec-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden; padding: 18px 22px 32px; }
.ec-card {
  background: var(--ec-surface);
  border: 1px solid var(--ec-border);
  border-radius: var(--ec-radius);
  padding: 17px 19px;
  box-shadow: var(--ec-shadow-sm);
  transition: box-shadow .22s ease, border-color .22s ease, transform .22s ease;
}
.ec-card + .ec-card { margin-top: 15px; }
.ec-card:hover { box-shadow: var(--ec-shadow-md); border-color: color-mix(in srgb, var(--ec-border-strong) 70%, transparent); }
.ec-grid .ec-card:hover { transform: translateY(-1px); }
.ec-card .ec-h2 { font-size: 15.5px; font-weight: 670; letter-spacing: -.15px; }
.ec-card .ec-h3 { font-size: 13.5px; font-weight: 640; }
.ec-h2 { font-size: 15.5px; font-weight: 670; letter-spacing: -.15px; }
.ec-h3 { font-size: 13.5px; font-weight: 640; }
.ec-small { font-size: 12.5px; }
.ec-tiny { font-size: 11.5px; }
.ec-muted { color: var(--ec-text-2); }
.ec-faint { color: var(--ec-text-3); }
/* ---------- buttons ---------- */
.ec-btn {
  border-radius: var(--ec-radius-sm); font-weight: 590; padding: 7px 14px;
  background: var(--ec-surface-2); color: var(--ec-text);
  transition: background .16s ease, border-color .16s ease, color .16s ease, box-shadow .16s ease, transform .16s ease, filter .16s ease;
}
.ec-btn:hover { filter: none; background: color-mix(in srgb, var(--ec-surface-2) 78%, var(--ec-text-3) 8%); }
.ec-btn:active { transform: translateY(.5px); filter: none; }
.ec-btn-primary {
  background: var(--ec-brand-grad);
  color: var(--ec-brand-contrast); border-color: transparent;
  box-shadow: 0 10px 22px -12px color-mix(in srgb, var(--ec-brand) 65%, transparent), inset 0 1px 0 var(--ec-inset-highlight);
}
.ec-btn-primary:hover {
  filter: brightness(1.04);
  box-shadow: 0 14px 28px -14px color-mix(in srgb, var(--ec-brand) 72%, transparent), inset 0 1px 0 var(--ec-inset-highlight);
  transform: translateY(-1px);
}
.ec-btn-outline { background: var(--ec-surface); border-color: var(--ec-border-strong); color: var(--ec-text); }
.ec-btn-outline:hover { border-color: color-mix(in srgb, var(--ec-brand) 55%, var(--ec-border-strong)); color: var(--ec-brand); background: color-mix(in srgb, var(--ec-brand) 5%, var(--ec-surface)); }
.ec-btn-ghost { background: transparent; color: var(--ec-text-2); }
.ec-btn-ghost:hover { background: var(--ec-surface-2); color: var(--ec-text); }
.ec-btn-danger { background: color-mix(in srgb, var(--ec-bad) 10%, transparent); color: var(--ec-bad); border-color: transparent; }
.ec-btn-danger:hover { background: color-mix(in srgb, var(--ec-bad) 16%, transparent); }
.ec-btn-sm { padding: 4px 10px; font-size: 12px; border-radius: 9px; gap: 5px; }
.ec-btn:focus-visible { outline: none; box-shadow: var(--ec-ring); }
.ec-btn[disabled] { opacity: .45; box-shadow: none; transform: none; }
/* ---------- inputs ---------- */
.ec-input, .ec-textarea, .ec-select {
  color: var(--ec-text);
  background: var(--ec-surface);
  border: 1px solid var(--ec-border-strong);
  border-radius: var(--ec-radius-sm);
  padding: 8px 12px;
  transition: border-color .16s ease, box-shadow .16s ease, background .16s ease;
}
.ec-input:hover, .ec-textarea:hover, .ec-select:hover { border-color: color-mix(in srgb, var(--ec-border-strong) 60%, var(--ec-text-3)); }
.ec-input:focus, .ec-textarea:focus, .ec-select:focus { border-color: var(--ec-brand); box-shadow: var(--ec-ring); }
.ec-input::placeholder, .ec-textarea::placeholder { color: var(--ec-text-3); }
.ec-textarea { min-height: 140px; }
/* ---------- pills / progress / stats ---------- */
.ec-pill { padding: 2px 9px; border: 1px solid transparent; background: var(--ec-surface-2); color: var(--ec-text-2); font-weight: 580; }
.ec-pill-brand { background: var(--ec-brand-soft); color: var(--ec-brand); border-color: color-mix(in srgb, var(--ec-brand) 16%, transparent); }
.ec-pill-ok { background: color-mix(in srgb, var(--ec-ok) 11%, transparent); color: var(--ec-ok); border-color: color-mix(in srgb, var(--ec-ok) 18%, transparent); }
.ec-pill-warn { background: color-mix(in srgb, var(--ec-warn) 12%, transparent); color: var(--ec-warn); border-color: color-mix(in srgb, var(--ec-warn) 20%, transparent); }
.ec-pill-bad { background: color-mix(in srgb, var(--ec-bad) 10%, transparent); color: var(--ec-bad); border-color: color-mix(in srgb, var(--ec-bad) 18%, transparent); }
.ec-progress { height: 8px; background: var(--ec-surface-2); box-shadow: inset 0 1px 2px rgba(16, 24, 40, .05); }
.ec-progress > span { background: var(--ec-progress-grad); }
.ec-stat-value { font-size: 24px; font-weight: 780; letter-spacing: -.5px; }
.ec-stat-label { font-size: 11.5px; font-weight: 540; color: var(--ec-text-2); }
/* ---------- option rows & lists ---------- */
.ec-option {
  border-radius: 12px; padding: 10px 13px;
  background: var(--ec-surface); border-color: var(--ec-border);
  transition: border-color .14s ease, background .14s ease, box-shadow .14s ease;
}
.ec-option:hover { border-color: color-mix(in srgb, var(--ec-brand) 42%, var(--ec-border)); background: color-mix(in srgb, var(--ec-brand) 3%, var(--ec-surface)); box-shadow: var(--ec-shadow-xs); }
.ec-option-key { width: 22px; height: 22px; flex-basis: 22px; font-weight: 700; background: var(--ec-surface-2); }
.ec-list-item { border-radius: 12px; padding: 10px 13px; background: var(--ec-surface); border-color: var(--ec-border); transition: border-color .14s ease, box-shadow .14s ease, transform .14s ease; }
.ec-list-item:hover { border-color: color-mix(in srgb, var(--ec-brand) 40%, var(--ec-border)); box-shadow: var(--ec-shadow-xs); transform: translateY(-1px); }
.ec-list-item[data-active="true"] { border-color: color-mix(in srgb, var(--ec-brand) 50%, var(--ec-border)); background: color-mix(in srgb, var(--ec-brand) 5%, var(--ec-surface)); }
/* ---------- empty / loading ---------- */
.ec-empty {
  padding: 34px 18px; border-radius: var(--ec-radius);
  border: 1px dashed color-mix(in srgb, var(--ec-border-strong) 72%, transparent);
  background: color-mix(in srgb, var(--ec-surface-2) 30%, transparent);
}
.ec-empty svg { padding: 11px; box-sizing: content-box; border-radius: 50%; background: var(--ec-surface); box-shadow: var(--ec-shadow-xs); }
.ec-empty-title { font-size: 14.5px; font-weight: 660; color: var(--ec-text); }
.ec-spinner { width: 20px; height: 20px; border-width: 2.5px; }
/* ---------- overlays ---------- */
.ec-overlay { background: var(--ec-mask); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); animation: ec-fade-in .16s ease-out; }
.ec-modal {
  background: var(--ec-overlay);
  border: 1px solid var(--ec-border);
  border-radius: 20px; padding: 22px 24px;
  box-shadow: var(--ec-shadow-lg);
  animation: ec-pop-in .22s cubic-bezier(.16, 1, .3, 1);
}
.ec-modal .ec-h2 { font-size: 17px; font-weight: 720; letter-spacing: -.2px; }
.ec-modal .ec-small.ec-muted { margin-top: 3px; }
.ec-toast-wrap { right: 20px; bottom: 20px; gap: 10px; }
.ec-toast {
  min-width: 220px; max-width: 360px; padding: 10px 14px; border-radius: 13px;
  background: var(--ec-overlay);
  color: var(--ec-text);
  border: 1px solid var(--ec-border);
  box-shadow: var(--ec-shadow-md);
  backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
}
.ec-toast[data-kind="success"] { border-left: 3px solid var(--ec-ok); }
.ec-toast[data-kind="error"] { border-left: 3px solid var(--ec-bad); }
.ec-toast[data-kind="warn"] { border-left: 3px solid var(--ec-warn); }
.ec-toast[data-kind="info"] { border-left: 3px solid var(--ec-brand); }
.ec-lookup {
  background: var(--ec-overlay);
  border: 1px solid var(--ec-border);
  border-radius: 16px; padding: 14px 16px;
  box-shadow: var(--ec-shadow-lg);
}
.ec-lookup-word { font-size: 17px; font-weight: 720; color: var(--ec-text); letter-spacing: -.2px; }
/* ---------- article / script / misc ---------- */
.ec-article { font-size: 15px; line-height: 1.9; }
.ec-article p { margin: 0 0 .85em; }
.ec-script-line { padding: 6px 9px; border-radius: 10px; transition: background .14s ease; }
.ec-script-line:hover { background: color-mix(in srgb, var(--ec-surface-2) 55%, transparent); }
.ec-speaker { font-weight: 720; letter-spacing: .2px; }
.ec-blank {
  min-width: 92px; height: 26px; padding: 0 8px; border-radius: 7px;
  border: 1.5px dashed color-mix(in srgb, var(--ec-brand) 55%, transparent);
  background: color-mix(in srgb, var(--ec-brand) 5%, transparent);
  font-weight: 600;
}
.ec-kbd { border-radius: 6px; padding: 1.5px 6px; background: var(--ec-surface); box-shadow: var(--ec-shadow-xs); }
.ec-flip-face { border-radius: var(--ec-radius); box-shadow: var(--ec-shadow-sm); }
.ec-heat-cell { border-radius: 4px; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ec-border) 70%, transparent); transition: transform .14s ease; }
.ec-heat-cell:hover { transform: scale(1.16); }
.ec-ring-label { font-size: 17px; font-weight: 780; }
.ec-ring-sub { font-size: 9.5px; font-weight: 560; }
.ec-divider-label { font-weight: 540; }
.ec-hr { margin: 14px 0; }
/* ---------- dashboard hero ---------- */
.ec-hero {
  position: relative; overflow: hidden;
  display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 22px; align-items: center;
  padding: 24px 26px; border-radius: calc(var(--ec-radius) + 2px);
  border: 1px solid color-mix(in srgb, var(--ec-brand) 20%, var(--ec-border));
  background:
    radial-gradient(620px 260px at 0% 0%, color-mix(in srgb, var(--ec-brand) 17%, transparent), transparent 68%),
    radial-gradient(420px 220px at 100% 100%, color-mix(in srgb, var(--ec-ok) 10%, transparent), transparent 70%),
    linear-gradient(135deg, color-mix(in srgb, var(--ec-brand) 7%, var(--ec-surface)), var(--ec-surface) 58%);
  box-shadow: var(--ec-shadow-md);
}
.ec-hero::after {
  content: ""; position: absolute; right: -70px; top: -90px; width: 280px; height: 280px; border-radius: 50%;
  background: radial-gradient(circle, color-mix(in srgb, var(--ec-brand) 20%, transparent), transparent 68%);
  pointer-events: none;
}
.ec-hero-main { position: relative; z-index: 1; min-width: 0; }
.ec-hero-eyebrow {
  display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px 3px 8px;
  border-radius: 999px; background: color-mix(in srgb, var(--ec-brand) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--ec-brand) 16%, transparent);
  color: var(--ec-brand); font-size: 11.5px; font-weight: 650; letter-spacing: .2px;
}
.ec-hero-title { margin: 10px 0 7px; font-size: 25px; line-height: 1.24; font-weight: 790; letter-spacing: -.7px; color: var(--ec-text); }
.ec-hero-sub { font-size: 13px; line-height: 1.65; color: var(--ec-text-2); max-width: 620px; }
.ec-hero-stats { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; }
.ec-hero-stat {
  display: flex; flex-direction: column; gap: 2px; min-width: 104px;
  padding: 9px 13px; border-radius: 13px;
  background: color-mix(in srgb, var(--ec-surface) 76%, transparent);
  border: 1px solid color-mix(in srgb, var(--ec-brand) 12%, var(--ec-border));
  box-shadow: var(--ec-shadow-xs);
}
.ec-hero-stat-value { font-size: 18px; font-weight: 750; line-height: 1.2; font-variant-numeric: tabular-nums; }
.ec-hero-stat-label { font-size: 11px; font-weight: 540; color: var(--ec-text-2); }
.ec-hero-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }
.ec-hero-side { position: relative; z-index: 1; display: flex; align-items: center; gap: 16px; }
.ec-hero-ring {
  display: grid; place-items: center; padding: 12px; border-radius: 22px;
  background: color-mix(in srgb, var(--ec-surface) 80%, transparent);
  border: 1px solid color-mix(in srgb, var(--ec-brand) 14%, var(--ec-border));
  box-shadow: var(--ec-shadow-sm);
}
@media (max-width: 820px) {
  /* 顶部高度恒定：窄屏只压缩/收起次要元素，不换行、不增高，避免缩放时布局跳变 */
  .ec-header { gap: 9px; padding: 0 14px; flex-wrap: nowrap; overflow: hidden; }
  .ec-header-main { flex: 1 1 0; min-width: 0; gap: 9px; }
  .ec-header-meta { flex: 0 1 auto; min-width: 0; }
  .ec-header-meta .ec-pill { display: none; }
  .ec-subtitle { display: none; }
  .ec-title { font-size: 18px; }
  .ec-brand { width: 38px; height: 38px; border-radius: 12px; }
  .ec-body { padding: 15px 16px 26px; }
  .ec-hero { grid-template-columns: minmax(0, 1fr); padding: 20px 18px; }
  .ec-hero-title { font-size: 21px; }
  .ec-hero-side { justify-content: flex-start; }
}
@media (prefers-reduced-motion: reduce) {
  .ec-hero, .ec-card, .ec-btn, .ec-tab, .ec-heat-cell { transition: none; }
  .ec-overlay, .ec-modal, .ec-toast { animation: none; }
  .ec-spinner { animation-duration: 2.4s; }
  .ec-skeleton { animation: none; }
}
@keyframes ec-fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes ec-pop-in { from { opacity: 0; transform: translateY(10px) scale(.985); } to { opacity: 1; transform: none; } }
`);
CSS_CHUNKS.push(`
.ec-body > div { width: 100%; max-width: 1200px; margin-left: auto; margin-right: auto; }
.ec-grid > .ec-card + .ec-card { margin-top: 0; }
.ec-hero-title { font-size: 24px; }
.ec-hero-sub { font-size: 13.5px; }
.ec-header-cta { white-space: nowrap; }
.ec-countdown + .ec-pill { white-space: nowrap; }
@media (max-width: 560px) {
  .ec-hero-title { font-size: 20px; }
  .ec-hero-stat { min-width: 88px; padding: 8px 11px; }
}
`);
CSS_CHUNKS.push(`
.ec-grid .ec-card > .ec-row-between:first-child > svg:last-child {
  padding: 7px; box-sizing: content-box; border-radius: 10px;
  background: color-mix(in srgb, var(--ec-brand) 9%, transparent);
  color: var(--ec-brand);
}
.ec-dash-skill-card > svg:first-child {
  color: var(--ec-brand);
  padding: 9px; box-sizing: content-box; border-radius: 12px;
  background: color-mix(in srgb, var(--ec-brand) 9%, transparent);
}
.ec-kbd { color: var(--ec-text-2); }
.ec-option { box-shadow: none; }
.ec-option[data-state="selected"] { border-color: var(--ec-brand); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ec-brand) 12%, transparent); }
.ec-option[data-state="correct"] { border-color: var(--ec-ok); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ec-ok) 18%, transparent); }
.ec-option[data-state="wrong"] { border-color: var(--ec-bad); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ec-bad) 16%, transparent); }
`);
CSS_CHUNKS.push(`
/* ---------- panel-local appearance (independent of the shell theme) ---------- */
`);

    // ===== parts/45-speech.js ================================================
const Speech = (function createSpeechHelpers() {
  let voicesCache = null;
  let currentUtterance = null;
  let sequenceToken = 0;
  let pendingStartTimer = null;
  let activeStartTimer = null;
  function synth() {
    try {
      return typeof window !== 'undefined' && window.speechSynthesis ? window.speechSynthesis : null;
    } catch {
      return null;
    }
  }
  function supported() {
    return Boolean(synth());
  }
  function allVoices() {
    const engine = synth();
    if (!engine) return [];
    try {
      if (voicesCache === null) voicesCache = engine.getVoices() || [];
      return voicesCache;
    } catch {
      return [];
    }
  }
  let voicePickCache = null;
  if (supported()) {
    try {
      const engine = synth();
      try { engine.getVoices(); } catch { /* non-fatal */ }
      if (typeof engine.addEventListener === 'function') {
        engine.addEventListener('voiceschanged', () => {
          voicesCache = engine.getVoices() || [];
          voicePickCache = null;
        });
      }
      setTimeout(() => {
        try {
          voicesCache = engine.getVoices() || voicesCache;
          voicePickCache = null;
        } catch { /* non-fatal */ }
      }, 800);
    } catch {
    }
  }
  /** Pre-load the voice list so the first utterance does not wait for it. */
  function warmUp() {
    try {
      if (synth()) allVoices();
    } catch {
    }
  }
  function englishVoices() {
    return allVoices().filter((voice) => /^en[-_]/i.test(String(voice.lang || '')));
  }
  function pickVoice(preferredName) {
    const key = String(preferredName || '');
    if (voicePickCache && voicePickCache.key === key) return voicePickCache.voice;
    const candidates = englishVoices();
    if (candidates.length === 0) return null;
    if (key) {
      const named = candidates.find((voice) => voice.name === key);
      if (named) {
        voicePickCache = { key, voice: named };
        return named;
      }
    }
    const local = candidates.filter((voice) => voice.localService !== false);
    const pool = local.length > 0 ? local : candidates;
    const preferred = pool.find((voice) => /en[-_]US/i.test(voice.lang)) || pool[0];
    voicePickCache = { key, voice: preferred };
    return preferred;
  }
  function pickAlternateVoice(mainVoice) {
    const candidates = englishVoices().filter((voice) => !mainVoice || voice.name !== mainVoice.name);
    return candidates[0] || mainVoice || null;
  }
  function stopSpeaking() {
    sequenceToken += 1;
    if (pendingStartTimer !== null) {
      try { window.clearTimeout(pendingStartTimer); } catch { /* non-fatal */ }
      pendingStartTimer = null;
    }
    const engine = synth();
    if (engine) {
      try {
        engine.cancel();
      } catch {
      }
    }
    currentUtterance = null;
  }
  /**
   * Speak one chunk of text. Resolves when playback ends (or immediately when
   * speech synthesis is unavailable). Never rejects.
   * options: { rate, pitch, lang, voiceName, onStart, onEnd, onBoundary, _sequence }
   */
  function speak(text, options) {
    const settings = options || {};
    const content = String(text || '').trim();
    if (!content) return Promise.resolve({ ok: false, reason: 'empty' });
    const engine = synth();
    if (!engine) return Promise.resolve({ ok: false, reason: 'unsupported' });
    warmUp();
    const myToken = settings._sequence ? sequenceToken : ++sequenceToken;
    return new Promise((resolve) => {
      let done = false;
      let watchdogTimer = null;
      let startTimer = null;
      const clearTimers = () => {
        if (watchdogTimer !== null) {
          try { window.clearTimeout(watchdogTimer); } catch { /* non-fatal */ }
          watchdogTimer = null;
        }
        if (startTimer !== null) {
          try { window.clearTimeout(startTimer); } catch { /* non-fatal */ }
          startTimer = null;
          if (pendingStartTimer === startTimer) pendingStartTimer = null;
        }
      };
      const finish = (result) => {
        if (done) return;
        done = true;
        clearTimers();
        if (currentUtterance && myToken === sequenceToken) currentUtterance = null;
        if (settings.onEnd) {
          try {
            settings.onEnd(result);
          } catch {
          }
        }
        resolve(result);
      };
      const start = () => {
        startTimer = null;
        if (pendingStartTimer !== null) pendingStartTimer = null;
        if (done || myToken !== sequenceToken) {
          finish({ ok: false, reason: 'cancelled' });
          return;
        }
        try {
          const utterance = new window.SpeechSynthesisUtterance(content);
          const voice = pickVoice(settings.voiceName);
          if (voice) utterance.voice = voice;
          utterance.lang = settings.lang || (voice && voice.lang) || 'en-US';
          utterance.rate = clampNumber(Number(settings.rate) || 0.95, 0.5, 1.6);
          utterance.pitch = clampNumber(Number(settings.pitch) || 1, 0.5, 2);
          utterance.onstart = () => {
            if (myToken !== sequenceToken) return;
            if (settings.onStart) {
              try { settings.onStart(); } catch { /* ignore */ }
            }
          };
          utterance.onboundary = (event) => {
            if (myToken !== sequenceToken) return;
            if (settings.onBoundary) {
              try { settings.onBoundary(event); } catch { /* ignore */ }
            }
          };
          utterance.onend = () => finish({ ok: true });
          utterance.onerror = (event) => finish({ ok: false, reason: (event && event.error) || 'speech-error' });
          currentUtterance = utterance;
          engine.speak(utterance);
          const estimatedMs = 1200 + content.length * 90;
          watchdogTimer = window.setTimeout(() => {
            finish({ ok: false, reason: 'watchdog' });
          }, Math.min(estimatedMs, 60000));
        } catch (error) {
          finish({ ok: false, reason: String(error && error.message) });
        }
      };
      try {
        const busy = Boolean(engine.speaking || engine.pending);
        if (busy) {
          engine.cancel();
          startTimer = window.setTimeout(start, 60);
          pendingStartTimer = startTimer;
        } else {
          start();
        }
      } catch (error) {
        finish({ ok: false, reason: String(error && error.message) });
      }
    });
  }
  /**
   * Play a list of { speaker?, text } lines back-to-back (listening scripts).
   * Returns { cancel, done } where done resolves when playback stops/ends.
   * options: { rate, pauseMs, voiceName, voiceMap: {M: name, W: name}, onLine(index) }
   */
  function speakSequence(lines, options) {
    const settings = options || {};
    const token = ++sequenceToken;
    const list = Array.isArray(lines) ? lines.filter((line) => line && String(line.text || '').trim()) : [];
    let cancelled = false;
    const cancel = () => {
      cancelled = true;
      if (token === sequenceToken) stopSpeaking();
    };
    const done = (async () => {
      for (let index = 0; index < list.length; index += 1) {
        if (cancelled || token !== sequenceToken) break;
        const line = list[index];
        if (settings.onLine) {
          try {
            settings.onLine(index);
          } catch {
          }
        }
        const voiceMap = settings.voiceMap || {};
        await speak(line.text, {
          rate: settings.rate,
          voiceName: voiceMap[line.speaker] || settings.voiceName,
          _sequence: true,
        });
        if (cancelled || token !== sequenceToken) break;
        await new Promise((resolve) => setTimeout(resolve, clampNumber(Number(settings.pauseMs) || 350, 0, 5000)));
      }
      return { ok: !cancelled };
    })();
    return { cancel, done };
  }
  function recognitionSupported() {
    try {
      return typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
    } catch {
      return false;
    }
  }
  /**
   * Start dictation. options: { lang, interim, continuous, onTranscript, onDone, onError }
   * Returns { stop, abort } or null when unsupported.
   */
  function startRecognition(options) {
    const settings = options || {};
    let Recognizer = null;
    try {
      Recognizer = window.SpeechRecognition || window.webkitSpeechRecognition || null;
    } catch {
      Recognizer = null;
    }
    if (!Recognizer) return null;
    const recognition = new Recognizer();
    recognition.lang = settings.lang || 'en-US';
    recognition.interimResults = settings.interim !== false;
    recognition.continuous = Boolean(settings.continuous);
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      if (!settings.onTranscript) return;
      let finalText = '';
      let interimText = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result[0] && result[0].transcript ? result[0].transcript : '';
        if (result.isFinal) finalText += transcript;
        else interimText += transcript;
      }
      try {
        settings.onTranscript({ final: finalText, interim: interimText });
      } catch {
      }
    };
    recognition.onerror = (event) => {
      if (settings.onError) {
        try {
          settings.onError((event && event.error) || 'recognition-error');
        } catch {
        }
      }
    };
    recognition.onend = () => {
      if (settings.onDone) {
        try {
          settings.onDone();
        } catch {
        }
      }
    };
    try {
      recognition.start();
    } catch (error) {
      if (settings.onError) settings.onError(String(error && error.message));
      return null;
    }
    return {
      stop() {
        try {
          recognition.stop();
        } catch {
        }
      },
      abort() {
        try {
          recognition.abort();
        } catch {
        }
      },
    };
  }
  function recordingSupported() {
    try {
      return typeof window !== 'undefined'
        && typeof window.MediaRecorder !== 'undefined'
        && Boolean(navigator && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    } catch {
      return false;
    }
  }
  /**
   * Start recording; resolves to { stop(): Promise<Blob|null>, cancel() }.
   * Resolves null when unsupported or permission is denied.
   */
  function startRecording() {
    if (!recordingSupported()) return Promise.resolve(null);
    return navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
      let recorder = null;
      const chunks = [];
      try {
        recorder = new window.MediaRecorder(stream);
      } catch {
        stream.getTracks().forEach((track) => track.stop());
        return null;
      }
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) chunks.push(event.data);
      };
      const stopped = new Promise((resolve) => {
        recorder.onstop = () => {
          stream.getTracks().forEach((track) => track.stop());
          resolve(chunks.length ? new Blob(chunks, { type: chunks[0].type || 'audio/webm' }) : null);
        };
      });
      try {
        recorder.start();
      } catch {
        stream.getTracks().forEach((track) => track.stop());
        return null;
      }
      return {
        stop() {
          try {
            if (recorder.state !== 'inactive') recorder.stop();
          } catch {
          }
          return stopped;
        },
        cancel() {
          try {
            recorder.stop();
          } catch {
          }
          stream.getTracks().forEach((track) => track.stop());
        },
      };
    }).catch(() => null);
  }
  return {
    supported,
    warmUp,
    stopSpeaking,
    speak,
    speakSequence,
    voices: englishVoices,
    pickVoice,
    pickAlternateVoice,
    recognitionSupported,
    startRecognition,
    recordingSupported,
    startRecording,
  };
})();

    // ===== parts/47-output.js ================================================
const OUT_DIM_LABELS = {
  TR: ['任务回应', 'Task Response'],
  TA: ['任务完成', 'Task Achievement'],
  CC: ['连贯与衔接', 'Coherence & Cohesion'],
  LR: ['词汇资源', 'Lexical Resource'],
  GRA: ['语法多样与准确', 'Grammatical Range'],
  FC: ['流利与连贯', 'Fluency & Coherence'],
  P: ['发音', 'Pronunciation'],
  content: ['内容', 'Content'],
  organization: ['结构', 'Organization'],
  language: ['语言', 'Language'],
  fluency: ['流利度', 'Fluency'],
  pronunciation: ['发音', 'Pronunciation'],
  vocabulary: ['词汇', 'Vocabulary'],
  grammar: ['语法', 'Grammar'],
};
const OUT_CRITERIA_KEYS = {
  'cet6:writing': ['content', 'organization', 'language'],
  'cet6:speaking': ['fluency', 'pronunciation', 'vocabulary', 'grammar'],
  'ielts:writing': ['TR', 'CC', 'LR', 'GRA'],
  'ielts:speaking': ['FC', 'LR', 'GRA', 'P'],
};
const OUT_KIND_LABELS = { writing: ['写作', 'Writing'], translation: ['翻译', 'Translation'], speaking: ['口语', 'Speaking'] };
function OutTrackMode(profile) {
  return profile && profile.examTrack === 'ielts' ? 'ielts' : 'cet6';
}
function OutScaleOf(attempt) {
  return attempt && attempt.scores && attempt.scores.scale === 'ielts' ? 'ielts' : 'cet6';
}
function OutKitOf(scale, kind) {
  return {
    keys: OUT_CRITERIA_KEYS[scale + ':' + kind] || [],
    max: scale === 'ielts' ? 9 : 15,
  };
}
function OutScoreText(attempt) {
  const scores = (attempt && attempt.scores) || {};
  const total = Number(scores.total) || 0;
  return scores.scale === 'ielts' ? 'Band ' + total.toFixed(1) : total.toFixed(1) + ' / 15';
}
function OutKindLabel(kind) {
  const labels = OUT_KIND_LABELS[kind] || ['输出', 'Output'];
  return L(labels[0], labels[1]);
}
function OutDimLabel(key) {
  const labels = OUT_DIM_LABELS[key];
  return labels ? L(labels[0], labels[1]) : String(key || '');
}
function OutWordCount(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}
/**
 * 批改完成后把复盘区滚入视野、返回作答时滚回工作台。
 * verify-client 环境没有真实 DOM（ref 上拿不到 scrollIntoView），
 * 这里只做能力检测，拿不到就静默跳过。
 */
function OutScrollIntoView(node) {
  if (!node || typeof node.scrollIntoView !== 'function') return;
  node.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
/**
 * 写作 / 翻译 / 口语三页共用：批改完成 → 滚到 `.ec-out-review` 复盘区；
 * 从复盘返回作答 → 滚回 `.ec-out-workbench` 工作台。
 * 返回 { reviewRef, workbenchRef }，由视图挂到对应容器上。
 */
function useOutReviewFocus(attempt) {
  const reviewRef = React.useRef(null);
  const workbenchRef = React.useRef(null);
  const hadReviewRef = React.useRef(false);
  React.useEffect(() => {
    if (attempt) {
      hadReviewRef.current = true;
      OutScrollIntoView(reviewRef.current);
      return;
    }
    if (!hadReviewRef.current) return;
    hadReviewRef.current = false;
    OutScrollIntoView(workbenchRef.current);
  }, [attempt]);
  return { reviewRef, workbenchRef };
}
function OutScoreTone(attempt) {
  const scores = (attempt && attempt.scores) || {};
  const total = Number(scores.total) || 0;
  const max = scores.scale === 'ielts' ? 9 : 15;
  if (total >= max * 0.8) return 'ok';
  if (total >= max * 0.6) return 'brand';
  return 'warn';
}
function OutModeBadge(attempt) {
  const scores = (attempt && attempt.scores) || {};
  if (scores.scale === 'ielts') {
    const part = attempt && attempt.kind === 'speaking' && attempt.part ? attempt.part.replace('part', 'Part ') : '';
    return h(Pill, { tone: 'brand' }, ['IELTS', part].filter(Boolean).join(' · '));
  }
  const grades = { A: 'A', B: 'B', C: 'C', D: 'D' };
  return h(Pill, { tone: 'ok' }, 'CET-6' + (scores.grade ? ' · ' + (grades[scores.grade] || scores.grade) + ' 档' : ''));
}
function OutputTimer(props) {
  const urgent = Number(props.seconds) <= 60;
  return h('div', { className: 'ec-out-timer' },
    h('span', { className: 'ec-timer ec-out-timer-value', 'data-urgent': urgent ? 'true' : 'false' }, fmtClock(props.seconds)),
    h(Btn, { size: 'sm', variant: 'ghost', icon: props.running ? 'pause' : 'play', onClick: props.onToggle },
      props.running ? L('暂停', 'Pause') : L('开始计时', 'Start')),
    h(Btn, { size: 'sm', variant: 'ghost', icon: 'rotate', onClick: props.onReset }, L('重置', 'Reset')),
  );
}
function OutputCriteria(props) {
  const kit = OutKitOf(props.scale, props.kind);
  if (kit.keys.length === 0) return null;
  const criteria = props.criteria || {};
  return h('div', { className: 'ec-out-criteria' }, kit.keys.map((key) => {
    const value = Number(criteria[key]);
    const safe = Number.isFinite(value) ? Math.max(0, Math.min(kit.max, value)) : 0;
    return h('div', { key: key, className: 'ec-out-criterion' },
      h('div', { className: 'ec-out-criterion-top' },
        h('span', { className: 'ec-out-criterion-label' }, OutDimLabel(key)),
        h('span', { className: 'ec-out-criterion-value' }, safe.toFixed(1)),
      ),
      h(ProgressBar, { value: safe, total: kit.max, tone: safe >= kit.max * 0.7 ? 'ok' : safe >= kit.max * 0.5 ? 'brand' : 'warn' }),
    );
  }));
}
function OutputScoreHeader(props) {
  const attempt = props.attempt || {};
  const scores = attempt.scores || {};
  const scale = OutScaleOf(attempt);
  return h(Card, {
    className: 'ec-out-score-head',
    title: L('本次评分', 'This attempt'),
    right: h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' } },
      OutModeBadge(attempt),
      h(Pill, { tone: OutScoreTone(attempt) }, OutScoreText(attempt)),
    ),
  },
  h('div', { className: 'ec-out-score-main' },
    h('div', { className: 'ec-out-score-num' }, scale === 'ielts' ? String((Number(scores.total) || 0).toFixed(1)) : String((Number(scores.total) || 0).toFixed(1))),
    h('div', { className: 'ec-out-score-side' },
      h('div', { className: 'ec-out-score-cap' }, scale === 'ielts' ? 'IELTS Band' : L('六级 15 分制', 'CET-6 / 15')),
      h('div', { className: 'ec-small ec-muted' }, props.subtitle || ''),
    ),
  ),
  h(OutputCriteria, { scale, kind: attempt.kind, criteria: scores.criteria }),
  attempt.feedback && attempt.feedback.bandGap ? h(OutputBandGap, { gap: attempt.feedback.bandGap }) : null,
  attempt.feedback && attempt.feedback.summary
    ? h('div', { className: 'ec-out-summary' }, h(RichText, { text: attempt.feedback.summary, className: 'ec-small' }))
    : null,
  );
}
function OutputBandGap(props) {
  const gap = props.gap || {};
  const rows = [];
  if (Array.isArray(gap.toTarget) && gap.toTarget.length > 0) {
    rows.push(h('div', { key: 'target', className: 'ec-out-gap-row' },
      h(Pill, { tone: 'warn' }, L('离目标 ' + gap.target, 'To target ' + gap.target)),
      h('ul', { className: 'ec-out-list' }, gap.toTarget.map((item, index) => h('li', { key: index }, item))),
    ));
  }
  if (Array.isArray(gap.toNext) && gap.toNext.length > 0) {
    rows.push(h('div', { key: 'next', className: 'ec-out-gap-row' },
      h(Pill, { tone: 'brand' }, L('离下一档 ' + gap.next, 'To next ' + gap.next)),
      h('ul', { className: 'ec-out-list' }, gap.toNext.map((item, index) => h('li', { key: index }, item))),
    ));
  }
  if (rows.length === 0) return null;
  return h('div', { className: 'ec-out-gap' }, rows);
}
function OutputErrorList(props) {
  const errors = Array.isArray(props.errors) ? props.errors : [];
  if (errors.length === 0) return null;
  return h(Card, { title: L('逐句修改', 'Sentence fixes'), subtitle: L('引用你的原句 → 修改后 + 原因', 'Your sentence → fixed version + reason') },
    h('div', { className: 'ec-out-errors' }, errors.map((item, index) => {
      const fixed = item.corrected !== undefined ? item.corrected : item.suggested;
      return h('div', { key: index, className: 'ec-out-error' },
        h('div', { className: 'ec-out-error-top' },
          item.criterion ? h(Pill, { tone: 'brand' }, String(item.criterion)) : null,
          h('span', { className: 'ec-out-error-origin' }, item.original || ''),
        ),
        fixed ? h('div', { className: 'ec-out-error-fixed' }, h('span', { className: 'ec-out-arrow' }, '→'), ' ', fixed) : null,
        item.reason ? h('div', { className: 'ec-small ec-muted' }, item.reason) : null,
      );
    })),
  );
}
function OutputUpgradeList(props) {
  const upgrades = Array.isArray(props.upgrades) ? props.upgrades : [];
  if (upgrades.length === 0) return null;
  return h(Card, { title: L('升格表达', 'Upgrade'), subtitle: L('把得分句升级成更高一档的写法', 'Turn a passing sentence into a higher-band one') },
    h('div', { className: 'ec-out-upgrades' }, upgrades.map((item, index) => h('div', { key: index, className: 'ec-out-upgrade' },
      h('div', { className: 'ec-out-upgrade-row' },
        h('span', { className: 'ec-out-upgrade-before' }, item.before || ''),
        h('span', { className: 'ec-out-arrow' }, '→'),
        h('span', { className: 'ec-out-upgrade-after' }, item.after || ''),
        item.targetBand ? h(Pill, { tone: 'ok' }, item.targetBand) : null,
      ),
      item.why ? h('div', { className: 'ec-small ec-muted' }, item.why) : null,
    ))),
  );
}
function OutputPhraseList(props) {
  const phrases = Array.isArray(props.phrases) ? props.phrases : [];
  if (phrases.length === 0) return null;
  return h(Card, { title: L('更好表达', 'Better phrasing') },
    h('div', { className: 'ec-out-phrases' }, phrases.map((item, index) => h('div', { key: index, className: 'ec-out-phrase' },
      h('div', { className: 'ec-out-phrase-en' }, item.en || ''),
      item.cn ? h('div', { className: 'ec-out-phrase-cn' }, item.cn) : null,
      item.why ? h('div', { className: 'ec-small ec-muted' }, item.why) : null,
    ))),
  );
}
function OutputRewriteList(props) {
  const rewrites = Array.isArray(props.rewrites) ? props.rewrites : [];
  if (rewrites.length === 0) return null;
  return h(Card, { title: L('地道改写', 'Native rewrite'), subtitle: L('中式表达 / 生硬表达 → 母语者说法', 'Chinglish → natural English') },
    h('div', { className: 'ec-out-upgrades' }, rewrites.map((item, index) => h('div', { key: index, className: 'ec-out-upgrade' },
      h('div', { className: 'ec-out-upgrade-row' },
        h('span', { className: 'ec-out-upgrade-before' }, item.original || ''),
        h('span', { className: 'ec-out-arrow' }, '→'),
        h('span', { className: 'ec-out-upgrade-after' }, item.improved || ''),
      ),
      item.why ? h('div', { className: 'ec-small ec-muted' }, item.why) : null,
    ))),
  );
}
function OutputTextList(props) {
  const items = Array.isArray(props.items) ? props.items.filter(Boolean) : [];
  if (items.length === 0) return null;
  return h(Card, { title: props.title, subtitle: props.subtitle },
    props.numbered
      ? h('ol', { className: 'ec-out-list' }, items.map((item, index) => h('li', { key: index }, item)))
      : h('ul', { className: 'ec-out-list' }, items.map((item, index) => h('li', { key: index }, item))),
  );
}
function OutputFeedback(props) {
  const attempt = props.attempt || {};
  const feedback = attempt.feedback || {};
  return h('div', { className: 'ec-out-feedback' },
    h(OutputScoreHeader, { attempt }),
    h(OutputErrorList, { errors: feedback.errors }),
    h(OutputPhraseList, { phrases: feedback.betterPhrases }),
    h(OutputRewriteList, { rewrites: feedback.nativeRewrite }),
    h(OutputUpgradeList, { upgrades: feedback.upgrades }),
    feedback.referenceCompare
      ? h(Card, { title: L('与参考译文对比', 'Against the reference') },
        h(RichText, { text: feedback.referenceCompare, className: 'ec-small' }))
      : null,
    h(OutputTextList, { title: L('可以保持的亮点', 'What worked'), items: feedback.highlights }),
    h(OutputTextList, { title: L('下一步', 'Next steps'), items: feedback.nextSteps, numbered: true }),
    Array.isArray(feedback.followUps) && feedback.followUps.length > 0
      ? h(Card, { title: L('考官可能追问', 'Possible follow-ups') },
        h(Bullets, { items: feedback.followUps }))
      : null,
  );
}
/** 最近批改记录；点击「查看」把那条记录送回反馈区。 */
function OutputHistoryPanel(props) {
  const request = useAsync(
    () => api.get('/output/history?kind=' + encodeURIComponent(props.kind) + '&limit=12'),
    [props.kind, props.reloadKey || 0],
  );
  const [busy, setBusy] = React.useState(false);
  function remove(id) {
    if (busy) return;
    setBusy(true);
    api.post('/output/attempt/delete', { kind: props.kind, id })
      .then(() => { request.reload(); if (props.onDeleted) props.onDeleted(id); })
      .catch((error) => toast(String(error && error.message ? error.message : error), 'error'))
      .finally(() => setBusy(false));
  }
  const items = request.data && Array.isArray(request.data.items) ? request.data.items : [];
  return h(Card, {
    title: L('批改历史', 'History'),
    subtitle: L('最近 12 条；可点开复盘或删除', 'Last 12 attempts; reopen or delete'),
    right: request.loading ? h('span', { className: 'ec-spinner' }) : null,
  },
  items.length === 0
    ? h(Empty, { icon: 'pen', title: L('还没有批改记录', 'No attempts yet'), desc: L('交卷后会出现在这里。', 'Graded attempts appear here.') })
    : h('div', { className: 'ec-out-history' }, items.map((item) => h('div', { key: item.id, className: 'ec-out-history-row' },
      h('div', { className: 'ec-out-history-main' },
        h('div', { className: 'ec-out-history-top' },
          OutModeBadge(item),
          h('span', { className: 'ec-out-history-score' }, OutScoreText(item)),
        ),
        h('div', { className: 'ec-small ec-muted ec-out-history-snippet' },
          (item.feedback && item.feedback.summary) || item.prompt || item.sourceCn || item.transcript || ''),
      ),
      h('div', { className: 'ec-out-history-actions' },
        h('span', { className: 'ec-tiny ec-faint' }, fmtDateTime(item.at)),
        h(Btn, { size: 'sm', variant: 'ghost', icon: 'eye', onClick: () => props.onOpen(item) }, L('查看', 'View')),
        h(Btn, { size: 'sm', variant: 'ghost', icon: 'trash', disabled: busy, onClick: () => remove(item.id) }, L('删除', 'Delete')),
      ),
    ))),
  );
}
/** 题库下拉：来自 /data/open-prompts（真实真题题干，只读）。 */
function OutputBankSelect(props) {
  const bank = props.bank;
  const all = bank && Array.isArray(bank.data && bank.data.items) ? bank.data.items : [];
  const items = props.exam ? all.filter((item) => item.exam === props.exam) : all;
  if (bank && bank.loading) {
    return h('div', { className: 'ec-small ec-muted' }, L('正在载入真题题干…', 'Loading prompt bank…'));
  }
  if (items.length === 0) {
    return h('div', { className: 'ec-small ec-muted' },
      L('题库暂不可用：可直接粘贴任意真题题干练习。', 'Bank unavailable — paste any prompt you have.'));
  }
  return h('div', { className: 'ec-out-bank' },
    h('select', {
      className: 'ec-select',
      value: props.value || '',
      onChange: (event) => props.onChange(event.target.value),
    },
    h('option', { value: '' }, L('（不选，自行粘贴题干）', '(none — paste your own)')),
    items.map((item) => h('option', { key: item.id, value: item.id },
      [item.year ? item.year + (item.month ? '.' + item.month : '') : '', item.set ? '第 ' + item.set + ' 套' : '', item.title || item.titleEn || item.prompt.slice(0, 40)].filter(Boolean).join(' · '))),
    ),
    items.length > 0 ? h('div', { className: 'ec-tiny ec-faint' }, L('共 ' + items.length + ' 道真题题干', items.length + ' verified prompts')) : null,
  );
}
const OUT_DRAFT_VERSION = 1;
/** djb2 over UTF-16 code units: stable across sessions and bundle rebuilds. */
function OutDraftHash(text) {
  const value = String(text == null ? '' : text);
  let hash = 5381;
  for (let index = 0; index < value.length; index += 1) {
    hash = ((hash << 5) + hash + value.charCodeAt(index)) >>> 0;
  }
  return hash.toString(36);
}
/** `draft:<kind>:<mode>[:<part>]:<promptId>` — `part` only for kinds that have one. */
function OutDraftKey(spec) {
  const source = spec || {};
  const parts = ['draft', String(source.kind || 'output'), String(source.mode || 'cet6')];
  if (source.part) parts.push(String(source.part));
  parts.push(source.promptId ? String(source.promptId) : 'empty');
  return parts.join(':');
}
/** Verified bank prompt → its id; pasted prompt → `custom:<hash>`; nothing → `empty`. */
function OutDraftPromptId(bankId, text) {
  if (bankId) return String(bankId);
  const value = String(text == null ? '' : text).trim();
  if (value === '') return 'empty';
  return 'custom:' + OutDraftHash(value);
}
/** `{ text, seconds, savedAt } | null` — rejects foreign or half-written payloads. */
function OutDraftRead(key) {
  if (!key) return null;
  const raw = readLocal(key, null);
  if (!raw || typeof raw !== 'object') return null;
  if (raw.v !== OUT_DRAFT_VERSION) return null;
  if (typeof raw.text !== 'string' || raw.text.trim() === '') return null;
  const seconds = Number(raw.seconds);
  const savedAt = Number(raw.savedAt);
  return {
    text: raw.text,
    seconds: Number.isFinite(seconds) ? Math.max(0, seconds) : 0,
    savedAt: Number.isFinite(savedAt) ? savedAt : 0,
  };
}
/** Persist a draft; an empty body is a no-op, so a blank editor never stores. */
function OutDraftWrite(key, data) {
  if (!key) return false;
  const source = data || {};
  const text = typeof source.text === 'string' ? source.text : '';
  if (text.trim() === '') return false;
  const seconds = Number(source.seconds);
  writeLocal(key, {
    v: OUT_DRAFT_VERSION,
    text,
    seconds: Number.isFinite(seconds) ? Math.max(0, seconds) : 0,
    savedAt: Date.now(),
  });
  return true;
}
function OutDraftClear(key) {
  if (!key) return;
  try {
    window.localStorage.removeItem(STORAGE_PREFIX + key);
  } catch {
  }
}
const OUT_DRAFT_SLOT_FIELDS = ['promptId', 'prompt', 'promptCn', 'bankId', 'taskType', 'sourceCn', 'referenceEn', 'part'];
function OutDraftSlotKey(kind, mode) {
  return 'draft:last:' + String(kind || 'output') + ':' + String(mode || 'cet6');
}
/** 只落白名单字段，空串一律丢掉（写作没有 part，也就不会往 key 里塞空段）。 */
function OutDraftSlotWrite(kind, mode, slot) {
  const source = slot || null;
  if (!source) return false;
  const record = { v: OUT_DRAFT_VERSION };
  for (const field of OUT_DRAFT_SLOT_FIELDS) {
    const value = source[field];
    if (typeof value !== 'string' || value === '') continue;
    record[field] = value;
  }
  if (!record.promptId) return false;
  writeLocal(OutDraftSlotKey(kind, mode), record);
  return true;
}
function OutDraftSlotRead(kind, mode) {
  const raw = readLocal(OutDraftSlotKey(kind, mode), null);
  if (!raw || typeof raw !== 'object') return null;
  if (raw.v !== OUT_DRAFT_VERSION) return null;
  const slot = {};
  for (const field of OUT_DRAFT_SLOT_FIELDS) {
    if (typeof raw[field] === 'string' && raw[field] !== '') slot[field] = raw[field];
  }
  if (!slot.promptId) return null;
  return slot;
}
/**
 * 只有「上次槽位」的草稿确实还在盘上才返回 `{ slot, draft }`。
 * 草稿被「清空草稿」或交卷 drop 掉之后 OutDraftRead 读不到 → 返回 null，
 * 绝不空手把题目配置恢复出来。
 */
function OutDraftResume(kind, mode) {
  const slot = OutDraftSlotRead(kind, mode);
  if (!slot || !slot.promptId) return null;
  const draft = OutDraftRead(OutDraftKey({ kind, mode, part: slot.part, promptId: slot.promptId }));
  if (!draft) return null;
  return { slot, draft };
}
/**
 * 跨轨道取「最新一次草稿」：档案默认六级、上次却是在雅思里写，刷新也要能接着写。
 * 逐 mode 走一遍 OutDraftResume（草稿已清/已交卷的槽位天然返回 null），只在这些
 * 命中的槽位里按 `draft.savedAt` 选最新的一个；`modes` 的顺序只用来打破平手。
 * 口语的 part 存在槽位里，随 slot 一起回来（同一 kind+mode 只保留最后一次槽位）。
 */
function OutDraftResumeLatest(kind, modes) {
  const list = Array.isArray(modes) && modes.length > 0 ? modes : ['cet6', 'ielts'];
  let best = null;
  let bestSavedAt = -1;
  for (const mode of list) {
    const fixedMode = String(mode || 'cet6');
    const resume = OutDraftResume(kind, fixedMode);
    if (!resume) continue;
    const savedAt = Number(resume.draft.savedAt) || 0;
    if (best && savedAt <= bestSavedAt) continue;
    best = { mode: fixedMode, slot: resume.slot, draft: resume.draft };
    bestSavedAt = savedAt;
  }
  if (!best) return null;
  if (best.slot.part) best.part = best.slot.part;
  return best;
}
/**
 * Autosave one draft slot, and restore it once per prompt.
 *
 * - A changed `key` ({ kind, mode, part, promptId }) is a different slot: the
 *   current editor content is adopted as that slot's baseline instead of being
 *   copied into it, so switching prompts never duplicates a draft.
 * - A restore only happens while the editor is still empty, and never starts the
 *   timer: the learner resumes paused, with the elapsed wall-clock already
 *   subtracted from the saved remaining time.
 * - Edits are debounced 500ms; `visibilitychange` / `pagehide` flush at once so
 *   closing the tab keeps the last keystrokes.
 * - Every successful write also records the「last slot」so a reload can rebuild
 *   the prompt config (see OutDraftResume) before restoring the text.
 * - `drop()` forgets the slot — the views call it after a graded submit.
 */
function useOutDraft(options) {
  const config = options || {};
  const key = OutDraftKey(config);
  const kind = String(config.kind || 'output');
  const mode = String(config.mode || 'cet6');
  const text = typeof config.text === 'string' ? config.text : '';
  const seconds = Number(config.seconds) || 0;
  const keyRef = React.useRef(key);
  const kindRef = React.useRef(kind);
  const modeRef = React.useRef(mode);
  const slotRef = React.useRef(null);
  const textRef = React.useRef(text);
  const secondsRef = React.useRef(seconds);
  const restoreRef = React.useRef(config.onRestore);
  const savedTextRef = React.useRef('');
  const timerRef = React.useRef(null);
  const [savedAt, setSavedAt] = React.useState(null);
  const [restored, setRestored] = React.useState(null);
  keyRef.current = key;
  kindRef.current = kind;
  modeRef.current = mode;
  slotRef.current = Object.assign({}, config.slot || {}, {
    promptId: config.promptId ? String(config.promptId) : 'empty',
    part: config.part ? String(config.part) : '',
  });
  textRef.current = text;
  secondsRef.current = seconds;
  restoreRef.current = config.onRestore;
  /** Write the latest text + remaining time right now. */
  const flush = React.useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const currentKey = keyRef.current;
    const currentText = textRef.current;
    if (!currentKey || currentText.trim() === '') return false;
    if (!OutDraftWrite(currentKey, { text: currentText, seconds: secondsRef.current })) return false;
    OutDraftSlotWrite(kindRef.current, modeRef.current, slotRef.current);
    savedTextRef.current = currentText;
    setSavedAt(Date.now());
    setRestored(null);
    return true;
  }, []);
  React.useEffect(() => {
    savedTextRef.current = textRef.current;
    setSavedAt(null);
    setRestored(null);
    if (textRef.current.trim() !== '') return;
    const saved = OutDraftRead(key);
    if (!saved) return;
    savedTextRef.current = saved.text;
    setRestored(saved);
    if (restoreRef.current) restoreRef.current(saved);
  }, [key]);
  React.useEffect(() => {
    if (!key) return undefined;
    if (text.trim() === '') return undefined;
    if (text === savedTextRef.current) return undefined;
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      flush();
    }, 500);
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [key, text, flush]);
  React.useEffect(() => {
    const canListenDocument = typeof document !== 'undefined' && document && typeof document.addEventListener === 'function';
    const canListenWindow = typeof window !== 'undefined' && window && typeof window.addEventListener === 'function';
    const onVisibility = () => {
      if (typeof document !== 'undefined' && document && document.visibilityState !== 'visible') flush();
    };
    if (canListenDocument) document.addEventListener('visibilitychange', onVisibility);
    if (canListenWindow) window.addEventListener('pagehide', flush);
    return () => {
      if (canListenDocument) document.removeEventListener('visibilitychange', onVisibility);
      if (canListenWindow) window.removeEventListener('pagehide', flush);
    };
  }, [flush]);
  /** Forget the slot: after a graded submit, or from the "clear draft" button. */
  const drop = React.useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const currentKey = keyRef.current;
    OutDraftClear(currentKey);
    const savedSlot = OutDraftSlotRead(kindRef.current, modeRef.current);
    if (savedSlot && OutDraftKey({ kind: kindRef.current, mode: modeRef.current, part: savedSlot.part, promptId: savedSlot.promptId }) === currentKey) {
      OutDraftClear(OutDraftSlotKey(kindRef.current, modeRef.current));
    }
    savedTextRef.current = textRef.current;
    setSavedAt(null);
    setRestored(null);
  }, []);
  return { savedAt, restored, drop };
}
/** HH:MM:SS of the local time a draft was written. */
function OutDraftTimeText(ms) {
  const at = Number(ms);
  if (!Number.isFinite(at) || at <= 0) return '';
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return '';
  return pad2(date.getHours()) + ':' + pad2(date.getMinutes()) + ':' + pad2(date.getSeconds());
}
/**
 * One line under the editor: what is on disk and when, or how much time a
 * restore kept. Renders nothing while there is no draft to speak of.
 */
function OutputDraftNote(props) {
  const restored = props.restored || null;
  const savedAtText = OutDraftTimeText(props.savedAt);
  if (!restored && !savedAtText) return null;
  const seconds = Math.max(0, Number(props.seconds) || 0);
  const label = restored
    ? L('已恢复草稿（剩余 ' + fmtClock(seconds) + '）', 'Draft restored — ' + fmtClock(seconds) + ' left')
    : L('已自动保存草稿 · ' + savedAtText, 'Draft autosaved · ' + savedAtText);
  return h('div', { className: 'ec-draft-note', role: 'status' },
    h('span', { className: 'ec-draft-note-text' },
      h(Icon, { name: restored ? 'rotate' : 'check', size: 12 }),
      h('span', null, label),
    ),
    h(Btn, { size: 'sm', variant: 'ghost', icon: 'trash', onClick: props.onClear }, L('清空草稿', 'Clear draft')),
  );
}
CSS_CHUNKS.push(`
.ec-out { display: flex; flex-direction: column; gap: 16px; }
.ec-out-head { display: flex; flex-direction: column; gap: 4px; }
.ec-out-eyebrow { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; letter-spacing: .04em; color: var(--ec-brand); font-weight: 600; }
.ec-out-title { font-size: 20px; font-weight: 780; line-height: 1.35; color: var(--ec-text); }
.ec-out-sub { font-size: 12.5px; color: var(--ec-text-2); }
.ec-out-config { display: flex; flex-direction: column; gap: 14px; }
.ec-out-config-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.ec-out-config-grow { flex: 1 1 220px; min-width: 0; }
.ec-out-bank { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.ec-out-bank .ec-select { flex: 1 1 260px; min-width: 0; }
.ec-out-editor { display: flex; flex-direction: column; gap: 10px; }
.ec-out-editor-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.ec-out-timer { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ec-out-timer-value { font-size: 22px; letter-spacing: .02em; }
.ec-out-counter { font-size: 12px; color: var(--ec-text-3); font-variant-numeric: tabular-nums; }
.ec-out-counter[data-ok="true"] { color: var(--ec-ok); }
.ec-out-score-head { background: radial-gradient(120% 140% at 0% 0%, color-mix(in srgb, var(--ec-brand) 8%, transparent), transparent 62%), var(--ec-surface); }
.ec-out-score-main { display: flex; align-items: baseline; gap: 12px; margin: 12px 0 4px; }
.ec-out-score-num { font-size: 44px; font-weight: 820; line-height: 1; color: var(--ec-text); font-variant-numeric: tabular-nums; }
.ec-out-score-side { display: flex; flex-direction: column; gap: 2px; }
.ec-out-score-cap { font-size: 12px; letter-spacing: .06em; text-transform: uppercase; color: var(--ec-text-3); }
.ec-out-criteria { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin-top: 12px; }
.ec-out-criterion-top { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
.ec-out-criterion-label { font-size: 12px; color: var(--ec-text-2); }
.ec-out-criterion-value { font-size: 14px; font-weight: 700; color: var(--ec-text); font-variant-numeric: tabular-nums; }
.ec-out-gap { display: grid; gap: 10px; margin-top: 12px; }
.ec-out-gap-row { padding: 10px 12px; border-radius: 10px; background: var(--ec-surface-2); }
.ec-out-gap-row .ec-pill { margin-bottom: 6px; }
.ec-out-list { margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.7; color: var(--ec-text-2); }
.ec-out-summary { margin-top: 12px; padding: 10px 12px; border-radius: 10px; background: var(--ec-surface-2); line-height: 1.7; }
.ec-out-feedback { display: flex; flex-direction: column; gap: 16px; }
.ec-out-errors, .ec-out-upgrades, .ec-out-phrases { display: flex; flex-direction: column; gap: 10px; }
.ec-out-error { padding: 10px 12px; border-radius: 10px; background: var(--ec-surface-2); border-left: 3px solid color-mix(in srgb, var(--ec-warn) 55%, transparent); }
.ec-out-error-top { display: flex; align-items: flex-start; gap: 8px; margin-bottom: 4px; flex-wrap: wrap; }
.ec-out-error-origin { flex: 1; min-width: 0; font-size: 13px; line-height: 1.6; color: var(--ec-text-2); text-decoration: line-through; text-decoration-color: color-mix(in srgb, var(--ec-bad) 55%, transparent); }
.ec-out-error-fixed { font-size: 13.5px; line-height: 1.6; color: var(--ec-text); font-weight: 560; }
.ec-out-arrow { color: var(--ec-brand); font-weight: 700; }
.ec-out-upgrade { padding: 10px 12px; border-radius: 10px; background: var(--ec-surface-2); }
.ec-out-upgrade-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 13px; line-height: 1.6; }
.ec-out-upgrade-before { color: var(--ec-text-2); }
.ec-out-upgrade-after { color: var(--ec-text); font-weight: 600; }
.ec-out-phrase { padding: 10px 12px; border-radius: 10px; background: var(--ec-surface-2); }
.ec-out-phrase-en { font-size: 14px; font-weight: 620; color: var(--ec-text); }
.ec-out-phrase-cn { font-size: 12.5px; color: var(--ec-text-2); margin-top: 2px; }
.ec-out-history { display: flex; flex-direction: column; gap: 8px; }
.ec-out-history-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 10px 12px; border-radius: 10px; background: var(--ec-surface-2); flex-wrap: wrap; }
.ec-out-history-main { display: flex; flex-direction: column; gap: 4px; min-width: 0; flex: 1 1 260px; }
.ec-out-history-top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ec-out-history-score { font-size: 13px; font-weight: 700; color: var(--ec-text); font-variant-numeric: tabular-nums; }
.ec-out-history-snippet { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.ec-out-history-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.ec-out-hint { padding: 10px 12px; border-radius: 10px; background: color-mix(in srgb, var(--ec-brand) 7%, transparent); font-size: 12.5px; line-height: 1.7; color: var(--ec-text-2); }
/* ---------- 双栏工作台：左栏题干（sticky）/ 右栏作答，<980px 回落单栏 ---------- */
.ec-out-workbench { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-items: start; scroll-margin-top: 12px; }
.ec-out-col { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.ec-out-col > .ec-card { flex: 0 0 auto; }
.ec-out-col > .ec-card + .ec-card { margin-top: 0; }
.ec-out-col > .ec-out-feedback { min-width: 0; }
.ec-out-col > .ec-out-feedback > .ec-card + .ec-card { margin-top: 0; }
.ec-out-review { scroll-margin-top: 12px; }
.ec-out-prompt { font-size: 14px; line-height: 1.75; color: var(--ec-text); white-space: pre-wrap; word-break: break-word; overflow-wrap: anywhere; }
.ec-out-prompt-cn { margin-top: 6px; font-size: 13px; color: var(--ec-text-2); }
.ec-out-source-ref { margin-top: 12px; padding-top: 10px; border-top: 1px dashed var(--ec-border); }
.ec-out-attempt-text {
  padding: 12px 14px;
  border-radius: 10px;
  border-left: 3px solid color-mix(in srgb, var(--ec-brand) 55%, transparent);
  background: var(--ec-surface-2);
  color: var(--ec-text);
  font-size: 13.5px;
  line-height: 1.8;
  white-space: pre-wrap;
  word-break: break-word;
  overflow-wrap: anywhere;
  max-height: 340px;
  overflow: auto;
}
.ec-out-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
@media (max-width: 720px) {
  .ec-out-title { font-size: 17px; }
  .ec-out-score-num { font-size: 34px; }
  .ec-out-timer-value { font-size: 19px; }
  .ec-out-history-actions { width: 100%; justify-content: flex-end; }
}
@media (min-width: 980px) {
  .ec-out-workbench { grid-template-columns: minmax(280px, .86fr) minmax(0, 1.14fr); }
  .ec-out-col-source {
    position: sticky;
    top: 12px;
    max-height: calc(100vh - 200px);
    max-height: calc(100dvh - 200px);
    overflow-y: auto;
    overflow-x: hidden;
    padding-right: 4px;
    scrollbar-width: thin;
    scrollbar-color: color-mix(in srgb, var(--ec-border-strong) 80%, transparent) transparent;
  }
  .ec-out-col-source::-webkit-scrollbar { width: 6px; }
  .ec-out-col-source::-webkit-scrollbar-thumb {
    background: color-mix(in srgb, var(--ec-border-strong) 80%, transparent);
    border-radius: 999px;
  }
  .ec-out-col-source::-webkit-scrollbar-track { background: transparent; }
}
/* ---------- 草稿自动保存：轻量状态行，按钮沿用 Btn ---------- */
.ec-draft-note {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: -2px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--ec-text-3);
}
.ec-draft-note-text { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }
.ec-draft-note .ec-btn { margin-left: auto; }
`);

    // ===== parts/50-app.js ===================================================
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
  const flowDate = (bootstrap && bootstrap.today) || '';
  const daySnapshotRef = React.useRef(null);
  daySnapshotRef.current = daySnapshot;
  React.useEffect(function loadDayFlow() {
    if (!flowDate || typeof api === 'undefined' || !api || typeof api.get !== 'function') return undefined;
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
    });
    return function cancelDayFlow() { alive = false; };
  }, [flowDate, bootstrap, tab]);
  const loading = request.loading && !bootstrap;
  const error = request.error;
  const practiceBootRef = React.useRef(null);
  if (bootstrap && practiceBootRef.current !== bootstrap) {
    RealPracticeHydrate(bootstrap.realPractice || null);
    practiceBootRef.current = bootstrap;
  }
  const bodyRef = React.useRef(null);
  const tabRefs = React.useRef({});
  const scrollPositions = React.useRef({});
  const goto = React.useCallback((nextTab) => {
    if (bodyRef.current) scrollPositions.current[tab] = bodyRef.current.scrollTop;
    setTab(nextTab);
    writeLocal('tab', nextTab);
    const nextScroll = scrollPositions.current[nextTab] || 0;
    if (bodyRef.current) bodyRef.current.scrollTop = nextScroll;
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(function restoreScroll() {
        if (bodyRef.current && nextScroll > 0) bodyRef.current.scrollTop = nextScroll;
      });
    }
    const node = tabRefs.current[nextTab];
    if (node && typeof node.focus === 'function') node.focus();
  }, [tab]);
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
  React.useEffect(function migrateLegacyRealPractice() {
    if (!bootstrap) return;
    if (bootstrap.realPractice && bootstrap.realPractice.migratedAt) {
      RealPracticeMarkMigrated();
      return;
    }
    RealPracticeMigrateLegacy(refreshBootstrap).catch(function ignoreMigrationError() {
    });
  }, [bootstrap, refreshBootstrap]);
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
  const flowCta = bootstrap ? DailyFlowCta(dailyFlow) : null;
  const viewElement = React.useMemo(() => renderView(tab, viewProps), [tab, viewProps]);
  const stats = viewProps.stats;
  const daysLeft = stats && stats.exam && Number.isFinite(Number(stats.exam.daysLeft))
    ? Number(stats.exam.daysLeft)
    : viewProps.examInfo.daysLeft;
  const examDate = (stats && stats.exam && stats.exam.date) || viewProps.examInfo.date;
  const showCountdown = Boolean(examDate) && daysLeft !== undefined && daysLeft !== null && Number.isFinite(Number(daysLeft));
  const targetScore = (stats && stats.exam && stats.exam.targetScore) || (viewProps.profile && viewProps.profile.targetScore) || 500;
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

    // ===== views/00-dashboard.js =============================================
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
  const examTrack = DashboardTrack(profile, examInfo.track ? examInfo : { track: exam.track });
  const trackLabel = DashboardTrackLabel(examTrack);
  const ielts = DashboardIelts(examInfo, stats, profile);
  const hasIeltsDate = Boolean(ielts.date);
  const ieltsPrimary = examTrack === 'ielts' && hasIeltsDate;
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
  const dailyFlow = DailyFlowBuild({
    profile,
    stats,
    today,
    snapshot: props.daySnapshot,
    realPractice: props.bootstrap && props.bootstrap.realPractice,
    outputSummary: props.bootstrap && props.bootstrap.outputSummary,
  });
  const eyebrowNode = h('div', { className: 'ec-hero-eyebrow' },
    h(Icon, { name: 'sparkles', size: 13 }),
    L('今日学习计划', 'Today’s study plan'),
  );
  return h('div', { className: 'ec-dash' },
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
    h('div', { className: 'ec-dash-split' },
      h(Card, {
        title: L('能力雷达', 'Ability radar'),
        subtitle: L('按练习历史折算 0–100', 'Scaled 0–100 from practice history'),
        right: h(Btn, { size: 'sm', variant: 'outline', icon: 'rotate', onClick: function () { setRadarNonce((n) => n + 1); props.reload(); } }, L('刷新', 'Refresh')),
      },
        h(DashboardRadar, { axes: abilityAxes }),
      ),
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
    h('div', { className: 'ec-dash-split' },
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

    // ===== views/15-stats.js =================================================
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
let StatsViewCache = null;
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

    // ===== views/10-vocabulary.js ============================================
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
  const exactPattern = '\\b' + tokens.map(VocabSpellEscape).join('[\\s-]+') + '\\b';
  try {
    const exact = text.replace(new RegExp(exactPattern, 'gi'), '____');
    if (exact !== text) return exact;
  } catch (error) {
    return '';
  }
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
  const [mode, setMode] = React.useState(function initialMode() {
    const focus = readLocal('vocab-focus', '');
    if (focus === 'review' || focus === 'new') return 'review';
    return 'lookup';
  });
  React.useEffect(function clearFocusFlag() {
    if (readLocal('vocab-focus', '')) writeLocal('vocab-focus', '');
  }, []);
  const queueRequest = useAsync(function loadReviewQueue() {
    return api.get('/review/queue');
  }, []);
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
    }
  }, [mode, spellIndex, spellJudged]);
  React.useEffect(function autoSpeakSpellCard() {
    if (mode !== 'spell' || !spellCard) return;
    if (!settings.autoPlay) return;
    speakText(VocabWordOf(spellCard));
  }, [mode, spellIndex, spellCard, settings.autoPlay]);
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
    if (!attempt) return [h('span', { key: 'spell-target-whole', 'data-ok': 'true' }, goal)];
    const nodes = [];
    for (let index = 0; index < goal.length; index += 1) {
      const typedChar = index < attempt.length ? attempt.charAt(index) : '';
      const ok = Boolean(typedChar) && typedChar.toLowerCase() === goal.charAt(index).toLowerCase();
      nodes.push(h('span', {
        key: `spell-target-${index}`,
        'data-ok': ok ? 'true' : 'false',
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

    // ===== views/20-listening.js =============================================
CSS_CHUNKS.push(`
.ec-listening-line {
  border-radius: 8px;
  padding: 4px 6px;
  margin: 0 -6px;
  cursor: pointer;
  transition: background .15s, color .15s;
}
.ec-listening-line:hover { background: color-mix(in srgb, var(--ec-surface-2) 72%, transparent); }
.ec-listening-line[data-active="true"] {
  background: color-mix(in srgb, var(--ec-brand) 12%, transparent);
}
.ec-listening-line[data-active="true"] .ec-script-text {
  color: var(--ec-brand);
  font-weight: 560;
}
.ec-listening-line[data-active="true"] .ec-speaker { color: var(--ec-brand); }
.ec-listening-now {
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--ec-surface-2);
  color: var(--ec-text-2);
  font-size: 12.5px;
  line-height: 1.6;
}
.ec-listening-translation {
  border-top: 1px dashed var(--ec-border);
  margin-top: 10px;
  padding-top: 10px;
}
.ec-listening-explanation {
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--ec-surface-2);
  color: var(--ec-text-2);
  font-size: 12.5px;
  line-height: 1.65;
}
.ec-listening-score {
  font-size: 30px;
  font-weight: 720;
  letter-spacing: -.6px;
  line-height: 1.1;
}
.ec-dictation-answer {
  margin-top: 10px;
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid var(--ec-border);
  background: var(--ec-surface);
}
.ec-dictation-ok { border-color: color-mix(in srgb, var(--ec-ok) 45%, transparent); }
.ec-dictation-bad { border-color: color-mix(in srgb, var(--ec-warn) 45%, transparent); }
.ec-dictation-text {
  margin-top: 4px;
  font-size: 13.5px;
  line-height: 1.7;
  color: var(--ec-text);
}
`);
CSS_CHUNKS.push(`
.ec-listening-paper-entry {
  border: 1px solid color-mix(in srgb, var(--ec-brand) 20%, transparent);
  background: linear-gradient(135deg, color-mix(in srgb, var(--ec-brand) 6%, transparent), transparent 62%);
}
.ec-listening-paper-head { position: sticky; top: 0; z-index: 6; }
.ec-listening-paper-q {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed var(--ec-border);
}
.ec-listening-paper-review {
  padding: 10px 0;
  border-top: 1px dashed var(--ec-border);
}
.ec-listening-paper-review:first-child { border-top: 0; }
`);
const ListeningRealMediaBase = '/english-coach/api/media/listening/';
const ListeningRealPaperSources = [
  {
    id: 'local',
    label: L('本地音频', 'Local'),
    bank: null,
    audioBase: ListeningRealMediaBase,
  },
  {
    id: 'jsdelivr',
    label: L('CDN 线路', 'CDN'),
    bank: 'https://cdn.jsdelivr.net/gh/202704948-design/astrbot_plugin_cet6@master/listening_questions_v3.json',
    audioBase: 'https://cdn.jsdelivr.net/gh/202704948-design/astrbot_plugin_cet6@master/CET-6%E5%90%AC%E5%8A%9B/',
  },
  {
    id: 'github',
    label: L('GitHub 直连', 'GitHub'),
    bank: 'https://raw.githubusercontent.com/202704948-design/astrbot_plugin_cet6/master/listening_questions_v3.json',
    audioBase: 'https://raw.githubusercontent.com/202704948-design/astrbot_plugin_cet6/master/CET-6%E5%90%AC%E5%8A%9B/',
  },
];
function ListeningRealPaperSource(id) {
  return ListeningRealPaperSources.find((source) => source.id === id) || ListeningRealPaperSources[0];
}
/** Bank loaded on demand from the Host (`/data/listening-bank`). */
function ListeningRealEmbeddedBank() {
  return RealDataGet('listening');
}
/** Paper ids of a listening bank (skips metadata keys such as `_meta`). */
function ListeningRealBankPaperIds(bank) {
  if (!bank || typeof bank !== 'object') return [];
  if (Array.isArray(bank.papers)) return bank.papers.map((paper) => String(paper && paper.id ? paper.id : '')).filter(Boolean);
  return Object.keys(bank).filter((key) => key.charAt(0) !== '_');
}
function ListeningRealBankPaperCount(bank) {
  const source = bank || RealDataGet('listening');
  return ListeningRealBankPaperIds(source).length;
}
function ListeningRealPaperTitle(paper) {
  const meta = paper && paper.meta ? paper.meta : {};
  const year = Number(meta.year) || 0;
  const month = Number(meta.month) || 0;
  const setNumber = Number(meta.set_num) || 0;
  if (year && month) return String(year) + ' 年 ' + String(month) + ' 月 · 第 ' + String(setNumber || 1) + ' 套';
  return L('CET-6 听力真题', 'CET-6 listening paper');
}
function ListeningRealPaperAudioUrl(sourceId, fileName) {
  const source = ListeningRealPaperSource(sourceId);
  const name = String(fileName || '').trim();
  if (!name) return '';
  return source.audioBase + encodeURIComponent(name);
}
function ListeningRealPaperWeight(questionNumber) {
  return Number(questionNumber) >= 16 ? 14.2 : 7.1;
}
function ListeningRealPaperOptions(question) {
  const raw = (question && question.options) || {};
  return ['A', 'B', 'C', 'D']
    .map((key) => ({ key, text: raw[key] === undefined || raw[key] === null ? '' : String(raw[key]) }))
    .filter((option) => option.text);
}
function ListeningRealPaperOrderedQuestions(section) {
  const questions = section && Array.isArray(section.questions) ? section.questions.slice() : [];
  return questions.sort((left, right) => (Number(left.q_num) || 0) - (Number(right.q_num) || 0));
}
const ListeningRealProgressPrefix = 'real-paper-progress:';
const ListeningRealProgressMaxAge = 24 * 60 * 60 * 1000;
const ListeningRealDailyKey = 'daily-real-listening';
function ListeningRealProgressRead(paperId) {
  try {
    const saved = readLocal(ListeningRealProgressPrefix + paperId, null);
    if (!saved || typeof saved !== 'object') return null;
    if (String(saved.paperId || '') !== String(paperId)) return null;
    if (Date.now() - (Number(saved.at) || 0) > ListeningRealProgressMaxAge) {
      ListeningRealProgressClear(paperId);
      return null;
    }
    return saved;
  } catch (error) {
    return null;
  }
}
function ListeningRealProgressWrite(paperId, answers, startedAt) {
  try {
    writeLocal(ListeningRealProgressPrefix + paperId, {
      paperId: String(paperId),
      answers: answers && typeof answers === 'object' ? answers : {},
      startedAt: Number(startedAt) || Date.now(),
      at: Date.now(),
    });
  } catch (error) {
  }
}
function ListeningRealProgressClear(paperId) {
  try {
    writeLocal(ListeningRealProgressPrefix + paperId, null);
  } catch (error) {
  }
}
/** Pick one paper per day (deterministic rotation) and report whether it is done today. */
function ListeningRealDailyPaper(bank, history) {
  const ids = Object.keys(bank || {}).sort().reverse();
  if (!ids.length) return null;
  const today = ymd(new Date());
  let saved = null;
  try {
    saved = readLocal(ListeningRealDailyKey, null);
  } catch (error) {
    saved = null;
  }
  let paperId = saved && saved.date === today && ids.indexOf(String(saved.paperId)) >= 0 ? String(saved.paperId) : '';
  if (!paperId) {
    const dayIndex = Math.floor(Date.now() / 86400000) % ids.length;
    paperId = ids[dayIndex];
    try {
      writeLocal(ListeningRealDailyKey, { date: today, paperId });
    } catch (error) {
    }
  }
  const record = history && history[paperId] ? history[paperId] : null;
  const done = Boolean(record && record.at && ymd(new Date(Number(record.at))) === today);
  return { paperId, done, title: ListeningRealPaperTitle(bank[paperId]) };
}
/** Past-paper history now lives in the Host state; the client only mirrors it. */
function ListeningRealHistoryRead() {
  return RealPracticeListeningHistory();
}
/** Authoritative listening answers (Drhm1224/cet6-all-in-one), falling back to the bank. */
function ListeningRealAnswerMeta(paperId) {
  const manifest = RealDataGet('answers');
  if (!manifest || !manifest.papers) return null;
  return manifest.papers[String(paperId)] || null;
}
function ListeningRealAnswerKey(paperId, paper) {
  const entry = ListeningRealAnswerMeta(paperId);
  if (entry && entry.answers && Object.keys(entry.answers).length) return entry.answers;
  const overridePayload = RealDataGet('overrides');
  const overrides = overridePayload && overridePayload.answers ? overridePayload.answers : null;
  const override = overrides && paperId ? overrides[String(paperId)] : null;
  if (override && typeof override === 'object' && Object.keys(override).length) return override;
  return (paper && paper.answers) || {};
}
/** One-line summary of how many papers have a verified / disputed answer key. */
function ListeningRealAnswerSummary() {
  const manifest = RealDataGet('answers');
  if (!manifest || !manifest.papers) return null;
  const entries = Object.values(manifest.papers).filter(Boolean);
  const disputed = entries.filter((entry) => entry.confidence && entry.confidence !== 'ok').length;
  const verified = entries.length - disputed;
  return h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 6 } },
    L(`答案来源：${verified} 套已校验`, `${verified} papers verified`),
    disputed > 0
      ? h('span', { style: { color: 'var(--ec-warn)' } },
        L(` · ${disputed} 套答案存疑（两份公开答案库不一致，成绩仅作参考）`, ` · ${disputed} papers have disputed answers (score is indicative only)`))
      : null);
}
/** Small provenance badge so the learner knows how trustworthy the key is. */
function ListeningRealAnswerBadge(paperId) {
  const entry = ListeningRealAnswerMeta(paperId);
  if (!entry) return null;
  if (entry.confidence === 'ok') {
    return h(Pill, { tone: 'ok', title: L('答案与所展示选项同源，已校验', 'Answers verified against the shown options') }, L('答案已校验', 'Verified'));
  }
  if (entry.confidence === 'conflicting') {
    return h(Pill, { tone: 'warn', title: L('题库答案与另一份答案库存在差异，判分结果仅供参考', 'The two answer sources disagree; treat the score as indicative') }, L(`答案存疑 · ${entry.conflictCount} 题`, `Disputed · ${entry.conflictCount}`));
  }
  return h(Pill, { tone: 'warn', title: L('题库自带的答案字母损坏，已改用外部答案库', 'The bank answer key is corrupted; an external answer key is used') }, L('答案存疑 · 外部答案库', 'Disputed · external key'));
}
CSS_CHUNKS.push(`
  .ec-listening-daily-words { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .ec-listening-real-error { margin-top: 8px; color: var(--ec-bad); font-size: 12px; line-height: 1.6; }
  .ec-listening-real-audio { width: 100%; margin-top: 12px; }
  .ec-listening-drill { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 10px; }
  .ec-listening-shadow-text { margin-top: 10px; padding: 10px 12px; border-radius: 10px; background: var(--ec-surface-2); font-size: 13.5px; line-height: 1.75; }
  .ec-listening-lookup-results { margin-top: 10px; display: flex; flex-direction: column; gap: 8px; }
  .ec-listening-daily-done { display: inline-flex; align-items: center; gap: 6px; color: var(--ec-ok); font-size: 12.5px; }
`);
CSS_CHUNKS.push(`
  .ec-listening-practice-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 10px; }
  .ec-listening-keys { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; margin-top: 8px; }
  .ec-listening-key { display: inline-flex; align-items: center; gap: 5px; min-width: 0; }
  .ec-listening-key .ec-kbd { font-size: 10.5px; line-height: 1.5; }
  .ec-listening-key-label { font-size: 11.5px; color: var(--ec-text-3); }
  @media (max-width: 720px) {
    .ec-listening-real-audio { width: 100%; max-width: 100%; }
    .ec-listening-drill { flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .ec-listening-practice-tools { gap: 6px; }
    .ec-listening-practice-head { flex-direction: column; align-items: stretch; gap: 8px; }
    .ec-listening-practice-head > div { width: 100%; min-width: 0; }
    .ec-listening-practice-head .ec-row { gap: 6px; }
    .ec-listening-paper-q { margin-top: 10px; padding-top: 8px; }
    .ec-listening-keys { gap: 4px 8px; margin-top: 6px; }
    .ec-listening-daily-words { gap: 4px; }
    .ec-listening-drill,
    .ec-listening-practice-tools,
    .ec-listening-keys,
    .ec-listening-paper-q { min-width: 0; max-width: 100%; overflow-wrap: anywhere; }
  }
`);
function ListeningView(props) {
  const settings = props.settings || {};
  const reload = props.reload || (() => {});
  const realSummary = props.realSummary || {};
  const mountedRef = React.useRef(true);
  const [showStems, setShowStems] = React.useState(() => {
    try {
      return readLocal('listening-show-stems', false) === true;
    } catch (error) {
      return false;
    }
  });
  const toggleStems = React.useCallback(() => {
    setShowStems((previous) => {
      const next = !previous;
      writeLocal('listening-show-stems', next);
      return next;
    });
  }, []);
  const [realSource, setRealSource] = React.useState(() => {
    try {
      return ListeningRealPaperSource(readLocal('real-paper-source', 'local')).id;
    } catch {
      return ListeningRealPaperSources[0].id;
    }
  });
  const [real, setReal] = React.useState(null);
  const [realConfirm, setRealConfirm] = React.useState(null);
  const [hideConflicting, setHideConflicting] = React.useState(false);
  const RATE_STEPS = [0.75, 0.9, 1, 1.25];
  const [drill, setDrill] = React.useState({ rate: 1, a: null, b: null, looping: false });
  const [practiceRate, setPracticeRate] = React.useState(1);
  const drillAudioRef = React.useRef(null);
  const practiceAudioRef = React.useRef(null);
  const realClock = useNow(1000, Boolean(real && real.status === 'running'));
  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  const renderRealEntry = () => {
    const realBankCount = Number(realSummary.listeningPapers) || ListeningRealBankPaperCount(null);
    const realDone = Object.keys(ListeningRealHistoryRead()).length;
    return h('div', null,
      h(SectionHead, {
        first: true,
        title: L('真题听力', 'Past CET-6 listening'),
        desc: L('练习内容只保留历年真题：真实考场音频 + 官方选项，25 题按 248.5 分计。', 'Only past papers: real exam audio + official options, 25 questions, 248.5 pts.'),
      }),
      h(Card, {
        className: 'ec-listening-real-entry',
        title: L(`真题听力 · 共 ${realBankCount} 套`, `Past CET-6 listening · ${realBankCount} papers`),
        subtitle: L('公开题库 astrbot_plugin_cet6：真实考场音频 + 官方选项；题库按需从本地 Host 加载。', 'Public astrbot_plugin_cet6 bank: real exam audio + official options, loaded on demand from the local Host.'),
        right: h(Btn, {
          variant: 'primary',
          icon: 'external',
          disabled: Boolean(real && real.status === 'loading'),
          onClick: loadRealPapers,
        }, real && real.status === 'loading' ? L('加载中…', 'Loading…') : L('打开真题听力', 'Open past papers')),
      },
        h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
          h('span', { className: 'ec-small ec-muted' }, L('音频线路', 'Audio source')),
          h(Segmented, {
            options: ListeningRealPaperSources.map((source) => ({ value: source.id, label: source.label })),
            value: realSource,
            onChange: changeRealSource,
            size: 'sm',
          }),
          realDone > 0 ? h(Pill, { tone: 'ok' }, L('已做 ', 'Done ') + String(realDone) + ' ' + L('套', 'papers')) : null,
        ),
        real && real.error
          ? h('div', { className: 'ec-listening-real-error' }, L('加载失败：', 'Load failed: ') + String(real.error))
          : null,
        h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 6 } },
          L('说明：题目全部来自历年真题；音频需先运行 node scripts/build-real-listening.mjs 下载到 data/listening-audio（约 123MB），缺失时会回退在线 CDN。', 'All items are past papers; run scripts/build-real-listening.mjs once to store audio locally (~123MB). Missing files fall back to the CDN.')),
        h('div', { style: { marginTop: 6 } }, ListeningRealAnswerSummary()),
      ),
    );
  };
  const changeRealSource = (next, persist) => {
    const source = ListeningRealPaperSource(next);
    setRealSource(source.id);
    if (persist !== false) {
      try {
        writeLocal('real-paper-source', source.id);
      } catch {
      }
    }
    setReal((previous) => (previous && previous.bank ? Object.assign({}, previous, { line: source.id, error: null }) : previous));
  };
  const loadRealPapers = async () => {
    setReal({ status: 'loading', line: realSource, bank: null, error: null });
    try {
      let bank = null;
      if (realSource === 'local') {
        await Promise.all([RealDataLoad('listening'), RealDataLoad('answers'), RealDataLoad('overrides')]);
        bank = RealDataGet('listening');
      } else {
        const response = await fetch(ListeningRealPaperSource(realSource).bank, { cache: 'force-cache' });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        bank = await response.json();
      }
      if (!bank || typeof bank !== 'object' || Array.isArray(bank) || Object.keys(bank).length === 0) {
        throw new Error(L('题库返回为空', 'Empty paper bank'));
      }
      if (!mountedRef.current) return;
      setReal({ status: 'list', line: realSource, bank, error: null });
      toast(L('已加载 ' + Object.keys(bank).length + ' 套真题听力。', 'Loaded ' + Object.keys(bank).length + ' past papers.'), 'success');
    } catch (error) {
      if (!mountedRef.current) return;
      setReal({ status: 'idle', line: realSource, bank: null, error: describeError(error) });
      toast(L('真题库加载失败（网络或页面安全策略拦截）。可切换线路重试。', 'Failed to load papers (network or security policy). Try another source.'), 'error');
    }
  };
  const realExit = () => {
    const current = real;
    if (current && current.status === 'running') {
      ListeningRealProgressWrite(current.paperId, current.answers || {}, current.startedAt);
    }
    setRealConfirm(null);
    setReal(null);
  };
  const realStart = (paperId) => {
    const store = real;
    const bank = store && store.bank;
    const paper = bank && bank[paperId];
    if (!paper) return;
    const saved = ListeningRealProgressRead(paperId);
    const answers = saved && saved.answers && typeof saved.answers === 'object' ? saved.answers : {};
    const startedAt = saved && Number(saved.startedAt) ? Number(saved.startedAt) : Date.now();
    setRealConfirm(null);
    setReal({ status: 'running', line: store.line, bank, paperId, paper, answers, startedAt, resumed: Boolean(saved && Object.keys(answers).length) });
    setDrill((previous) => Object.assign({}, previous, { a: null, b: null, looping: false }));
    if (saved && Object.keys(answers).length) {
      toast(L('已恢复上次未交卷的作答。', 'Resumed your previous answers.'), 'info');
    }
  };
  const realAnswer = (questionNumber, letter) => {
    const current = real;
    if (!current || current.status !== 'running') return;
    const key = String(questionNumber);
    const answers = Object.assign({}, current.answers, { [key]: letter });
    setReal(Object.assign({}, current, { answers }));
    ListeningRealProgressWrite(current.paperId, answers, current.startedAt);
  };
  const drillAudio = () => drillAudioRef.current;
  const drillApplyRate = (rate) => {
    const el = drillAudio();
    if (el) {
      try { el.playbackRate = rate; } catch (error) { /* non-fatal */ }
    }
    setDrill((previous) => Object.assign({}, previous, { rate }));
  };
  const drillSkip = (delta) => {
    const el = drillAudio();
    if (!el) return;
    try {
      const max = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : Infinity;
      el.currentTime = Math.max(0, Math.min(max, (el.currentTime || 0) + delta));
    } catch (error) { /* non-fatal */ }
  };
  const drillMark = (edge, autoLoop) => {
    const el = drillAudio();
    if (!el) return;
    const time = Math.max(0, Math.round((el.currentTime || 0) * 10) / 10);
    setDrill((previous) => {
      const next = Object.assign({}, previous, edge === 'a' ? { a: time } : { b: time });
      if (autoLoop && next.a !== null && next.b !== null && next.b > next.a) next.looping = true;
      return next;
    });
  };
  const drillClear = () => setDrill((previous) => Object.assign({}, previous, { a: null, b: null, looping: false }));
  const drillToggleLoop = () => setDrill((previous) => Object.assign({}, previous, { looping: !previous.looping }));
  const drillTimeUpdate = () => {
    const el = drillAudio();
    if (!el) return;
    if (drill.looping && drill.a !== null && drill.b !== null && drill.b > drill.a && (el.currentTime || 0) >= drill.b) {
      try {
        el.currentTime = drill.a;
        const playing = el.play();
        if (playing && typeof playing.catch === 'function') playing.catch(() => {});
      } catch (error) { /* non-fatal */ }
    }
  };
  const practiceAudio = () => practiceAudioRef.current;
  const practiceApplyRate = (rate) => {
    const value = Math.max(0.5, Math.min(2, Number(rate) || 1));
    const el = practiceAudio();
    if (el) {
      try { el.playbackRate = value; } catch (error) { /* non-fatal */ }
    }
    setPracticeRate(value);
  };
  const rateOptions = RATE_STEPS.map((rate) => ({
    value: rate,
    label: Number(rate) === 1 ? '1.0x' : String(Number(rate)) + 'x',
  }));
  /** One step up/down inside RATE_STEPS; unknown values snap to 1x first. */
  const rateStep = (current, direction) => {
    const value = Number(current);
    let index = RATE_STEPS.findIndex((step) => Math.abs(step - value) < 0.001);
    if (index < 0) index = RATE_STEPS.indexOf(1);
    const next = Math.max(0, Math.min(RATE_STEPS.length - 1, index + direction));
    return RATE_STEPS[next];
  };
  /** 键盘 `[`/`]`：标记 A/B，并在区间有效时自动开启循环。 */
  const drillMarkEdge = (edge) => drillMark(edge, true);
  const listeningKeysHint = (rows) => h('div', { className: 'ec-listening-keys' },
    rows.map((row, index) => h('span', { key: 'listen-key-' + String(index), className: 'ec-listening-key' },
      h('kbd', { className: 'ec-kbd' }, row[0]),
      h('span', { className: 'ec-listening-key-label' }, row[1]),
    )));
  const listeningPage = real
    ? (real.status === 'running' || real.status === 'doing' ? 'practice' : real.status === 'result' ? 'result' : '')
    : '';
  React.useEffect(function bindListeningKeys() {
    if (!listeningPage) return undefined;
    function isTypingTarget(target) {
      if (!target) return false;
      const tag = String(target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
      if (tag === 'audio' || tag === 'video') return true;
      if (target.isContentEditable) return true;
      if (typeof target.closest === 'function' && target.closest('button, a, [role="tab"], .ec-tabbar')) return true;
      return false;
    }
    function seekAudio(element, delta) {
      if (!element) return;
      try {
        const max = Number.isFinite(element.duration) && element.duration > 0 ? element.duration : Infinity;
        element.currentTime = Math.max(0, Math.min(max, (element.currentTime || 0) + delta));
      } catch (error) { /* non-fatal */ }
    }
    function togglePlay(element) {
      if (!element) return;
      try {
        if (element.paused) {
          const playing = element.play();
          if (playing && typeof playing.catch === 'function') playing.catch(() => {});
        } else {
          element.pause();
        }
      } catch (error) { /* non-fatal */ }
    }
    function onKeyDown(event) {
      if (event.defaultPrevented) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.repeat) return;
      if (typeof document !== 'undefined' && document.querySelector('.ec-overlay')) return;
      if (isTypingTarget(event.target)) return;
      const key = String(event.key || '');
      const lower = key.toLowerCase();
      const element = listeningPage === 'practice' ? practiceAudio() : drillAudio();
      if (key === ' ' || key === 'Space' || key === 'Spacebar') {
        event.preventDefault();
        togglePlay(element);
        return;
      }
      if (key === 'ArrowLeft' || key === 'ArrowRight') {
        event.preventDefault();
        seekAudio(element, key === 'ArrowLeft' ? -5 : 5);
        return;
      }
      if (key === ',' || key === '.' || key === '<' || key === '>') {
        event.preventDefault();
        const direction = key === ',' || key === '<' ? -1 : 1;
        if (listeningPage === 'practice') {
          practiceApplyRate(rateStep(practiceRate, direction));
        } else {
          const currentRate = element && Number(element.playbackRate) ? Number(element.playbackRate) : drill.rate;
          drillApplyRate(rateStep(currentRate, direction));
        }
        return;
      }
      if (listeningPage !== 'result') return;
      if (key === '[' || key === '{') {
        event.preventDefault();
        drillMarkEdge('a');
        return;
      }
      if (key === ']' || key === '}') {
        event.preventDefault();
        drillMarkEdge('b');
        return;
      }
      if (lower === 'r') {
        event.preventDefault();
        drillClear();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return function unbindListeningKeys() {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [listeningPage, drill, practiceRate]);
  const requestRealSubmit = () => {
    const current = real;
    if (!current || current.status !== 'running') return;
    const paper = current.paper || {};
    const sections = paper.sections || {};
    let total = 0;
    let answered = 0;
    Object.keys(sections).forEach((sectionKey) => {
      ListeningRealPaperOrderedQuestions(sections[sectionKey]).forEach((question) => {
        total += 1;
        if (current.answers && current.answers[String(question.q_num)]) answered += 1;
      });
    });
    const unanswered = total - answered;
    if (unanswered > 0) {
      setRealConfirm({ total, answered, unanswered });
      return;
    }
    realSubmit();
  };
  const realSubmit = () => {
    const current = real;
    if (!current || current.status !== 'running') return;
    const paper = current.paper || {};
    const answerKey = ListeningRealAnswerKey(current.paperId, paper);
    const sections = paper.sections || {};
    const answers = current.answers || {};
    let correct = 0;
    let total = 0;
    let weighted = 0;
    const wrong = [];
    Object.keys(sections).forEach((sectionKey) => {
      ListeningRealPaperOrderedQuestions(sections[sectionKey]).forEach((question) => {
        const qid = String(question.q_num);
        const expected = String(answerKey[qid] || '').toUpperCase();
        const chosen = String(answers[qid] || '').toUpperCase();
        total += 1;
        if (chosen && chosen === expected) {
          correct += 1;
          weighted += ListeningRealPaperWeight(qid);
        } else if (expected) {
          wrong.push({ questionId: qid, sectionId: sectionKey, userAnswer: chosen, correctAnswer: expected });
        }
      });
    });
    const score = Math.round(weighted * 2) / 2;
    const elapsed = Math.max(0, Math.round((Date.now() - (current.startedAt || Date.now())) / 1000));
    const history = ListeningRealHistoryRead();
    const previousBest = history[current.paperId] || {};
    const bestScore = Math.max(Number(previousBest.score) || 0, score);
    RealPracticeMergeListening(current.paperId, {
      at: new Date().toISOString(),
      lastAt: new Date().toISOString(),
      score: bestScore,
      correct,
      total,
      lastScore: score,
      attempts: (Number(previousBest.attempts) || 0) + 1,
    });
    RealPracticeSaveListening({
      id: current.paperId,
      score,
      correct,
      total,
      seconds: elapsed,
      paperTitle: String(paper.title || ''),
      wrong,
    })
      .then(function listeningSaved() { if (reload) reload(); })
      .catch(function listeningSaveFailed(error) { toast(describeError(error), 'warn'); });
    ListeningRealProgressClear(current.paperId);
    setRealConfirm(null);
    setReal(Object.assign({}, current, { status: 'result', score, correct, total, elapsed }));
    toast(L('已交卷：真题听力按 248.5 分制出分。', 'Submitted; graded on the 248.5 scale.'), 'success');
  };
  const renderRealList = () => {
    const realBankCount = ListeningRealBankPaperCount((real && real.bank) || null);
    const store = real || {};
    const bank = store.bank || {};
    const ids = ListeningRealBankPaperIds(bank).sort().reverse();
    const source = ListeningRealPaperSource(store.line || realSource);
    const history = ListeningRealHistoryRead();
    const daily = ListeningRealDailyPaper(bank, history);
    const visibleIds = hideConflicting
      ? ids.filter((paperId) => {
        const meta = ListeningRealAnswerMeta(paperId);
        return !meta || meta.confidence === 'ok';
      })
      : ids;
    return h('div', null,
      h('div', { className: 'ec-row-between', style: { marginBottom: 8 } },
        h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-left', onClick: realExit }, L('返回听力', 'Back')),
        h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
          h('span', { className: 'ec-small ec-muted' }, L('音频线路', 'Audio source')),
          h(Segmented, {
            options: ListeningRealPaperSources.map((item) => ({ value: item.id, label: item.label })),
            value: source.id,
            onChange: changeRealSource,
            size: 'sm',
          }),
          h(Btn, {
            size: 'sm',
            variant: hideConflicting ? 'primary' : 'ghost',
            icon: hideConflicting ? 'eye' : 'eye-off',
            onClick: () => setHideConflicting((previous) => !previous),
          }, hideConflicting ? L('显示存疑套题', 'Show disputed') : L('隐藏答案存疑套题', 'Hide disputed')),
        ),
      ),
      h(SectionHead, {
        title: L('真题听力 · ' + String(visibleIds.length) + ' 套', 'Past CET-6 listening papers'),
        desc: source.id === 'local'
          ? L('题库与音频已下载到插件本地（data/listening-audio），播放不再依赖网络。', 'Bank and audio are stored locally; playback no longer needs the network.')
          : L('当前用在线线路：音频会从 CDN / GitHub 流式加载（每套约 5MB）；本地线路无需联网。', 'Online source: audio streams from CDN / GitHub (~5MB per paper); local source needs no network.'),
      }),
      hideConflicting && visibleIds.length !== ids.length
        ? h('div', { className: 'ec-tiny ec-muted', style: { marginBottom: 6 } },
          L(`已隐藏 ${ids.length - visibleIds.length} 套答案存疑的套题（判分仅参考）。`, `${ids.length - visibleIds.length} disputed papers hidden (scores are indicative).`))
        : null,
      daily
        ? h(Card, {
          className: 'ec-listening-daily',
          title: L('今日真题听力', "Today's past paper"),
          subtitle: daily.title + (daily.done ? L(' · 今天已完成', ' · done today') : L(' · 25 题，约 30 分钟', ' · 25 questions, ~30 min')),
          right: h(Btn, {
            variant: daily.done ? 'outline' : 'primary',
            icon: daily.done ? 'check' : 'headphones',
            onClick: () => realStart(daily.paperId),
          }, daily.done ? L('再听一遍', 'Listen again') : L('开始今日真题', "Start today's paper")),
        },
          h('div', { className: 'ec-small ec-muted', style: { lineHeight: 1.7 } },
            L('每天固定一套真题听力；交卷后自动记录成绩并标记今日完成。', 'One paper per day; scores are recorded and today is marked done after submitting.')),
        )
        : null,
      h('div', { className: 'ec-list' },
        visibleIds.map((paperId) => {
          const paper = bank[paperId] || {};
          const best = history[paperId];
          const progress = ListeningRealProgressRead(paperId);
          const progressCount = progress && progress.answers
            ? Object.keys(progress.answers).filter((key) => Boolean(progress.answers[key])).length
            : 0;
          return h('button', {
            key: paperId,
            type: 'button',
            className: 'ec-list-item',
            onClick: () => realStart(paperId),
          },
            h('span', { style: { flex: '0 0 auto', color: 'var(--ec-brand)' } },
              h(Icon, { name: 'headphones', size: 18 })),
            h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
              h('div', { className: 'ec-h3', style: { margin: 0 } }, ListeningRealPaperTitle(paper)),
              h('div', { className: 'ec-tiny ec-muted' },
                String(Number(paper.total) || 25) + ' ' + L('题', 'questions') + ' · ' + String((paper.meta && paper.meta.mp3_file) || '')),
              h('div', { style: { marginTop: 4 } }, ListeningRealAnswerBadge(paperId)),
            ),
            best
              ? h(Pill, { tone: 'ok' }, L('最佳', 'Best') + ' ' + String(best.score) + '/248.5')
              : progressCount > 0
                ? h(Pill, { tone: 'brand' }, L('继续 ', 'Resume ') + String(progressCount) + '/25')
                : h(Pill, {}, L('未做', 'New')),
            h(Icon, { name: 'chevron-right', size: 15, style: { color: 'var(--ec-text-3)' } }),
          );
        })),
    );
  };
  const renderRealRunning = () => {
    const store = real || {};
    const paper = store.paper || {};
    const sections = paper.sections || {};
    const sectionKeys = Object.keys(sections).sort();
    const total = Number(paper.total) || sectionKeys.reduce((sum, key) => sum + ListeningRealPaperOrderedQuestions(sections[key]).length, 0);
    const answers = store.answers || {};
    const answered = Object.keys(answers).filter((key) => Boolean(answers[key])).length;
    const audioSource = ListeningRealPaperSource(store.line);
    const audioUrl = ListeningRealPaperAudioUrl(store.line, paper.meta && paper.meta.mp3_file);
    const elapsed = store.startedAt && realClock ? Math.max(0, Math.round((new Date(realClock).getTime() - store.startedAt) / 1000)) : 0;
    return h('div', null,
      h(Card, null,
        h('div', { className: 'ec-row-between ec-listening-practice-head', style: { gap: 10, flexWrap: 'wrap' } },
          h('div', null,
            h('div', { className: 'ec-h2' }, ListeningRealPaperTitle(paper)),
            h('div', { className: 'ec-small ec-muted' },
              L('真实考场音频：问题在音频中朗读，卷面只有选项。', 'Real exam audio: questions are read aloud; only options are printed.')),
          ),
          h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
            h(Pill, { className: 'ec-mono' }, h(Icon, { name: 'timer', size: 12 }), fmtClock(elapsed)),
            h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-left', onClick: realExit }, L('返回真题库', 'Back')),
            h(Btn, { variant: 'primary', size: 'sm', icon: 'check', onClick: requestRealSubmit }, L('交卷', 'Submit')),
          ),
        ),
        h('audio', {
          ref: practiceAudioRef,
          className: 'ec-listening-real-audio',
          controls: true,
          preload: 'none',
          src: audioUrl,
          onLoadedMetadata: () => practiceApplyRate(practiceRate),
          onError: () => {
            if (audioSource.id === 'local') {
              toast(L('本地音频未找到，已自动切换在线线路。请先运行 node scripts/build-real-listening.mjs 下载音频。', 'Local audio missing — switched to the online source. Run the build script to download audio.'), 'warn');
              changeRealSource('jsdelivr', false);
            } else {
              toast(L('音频加载失败：可切换「本地音频」或另一条在线线路后重试。', 'Audio failed to load — switch source and retry.'), 'error');
            }
          },
        }),
        h('div', { className: 'ec-listening-practice-tools' },
          h('span', { className: 'ec-small', style: { fontWeight: 560 } }, L('练习倍速', 'Speed')),
          h(Segmented, {
            options: rateOptions,
            value: practiceRate,
            onChange: (next) => practiceApplyRate(Number(next) || 1),
            size: 'sm',
          }),
          h('span', { className: 'ec-tiny ec-muted' }, L('只改本机播放速度，考场音轨不变。', 'Playback speed only — the exam audio is unchanged.')),
        ),
        listeningKeysHint([
          ['Space', L('播放 / 暂停', 'Play / pause')],
          ['← →', L('后退 / 前进 5 秒', 'Back / forward 5s')],
          [', .', L('降低 / 提高倍速', 'Slower / faster')],
        ]),
        h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 6 } },
          L('已答 ' + answered + '/' + total + ' 题 · 音频加载失败时请切换线路后重进。', answered + '/' + total + ' answered · switch source if audio fails.')),
      ),
      sectionKeys.map((sectionKey) => {
        const section = sections[sectionKey] || {};
        const ordered = ListeningRealPaperOrderedQuestions(section);
        return h(Card, {
          key: sectionKey,
          title: 'Section ' + sectionKey + ' · ' + String(section.type || ''),
          subtitle: String(ordered.length) + ' ' + L('题', 'questions'),
        },
          ordered.map((question) => {
            const qid = String(question.q_num);
            const options = ListeningRealPaperOptions(question);
            return h('div', { key: qid, className: 'ec-listening-paper-q' },
              h('div', { className: 'ec-small', style: { fontWeight: 560, marginBottom: 8, lineHeight: 1.65 } },
                qid + '. ' + L('（问题在音频中朗读）', '(Question read in the audio)')),
              h(QuestionOptions, {
                options,
                value: answers[qid],
                onChange: (letter) => realAnswer(qid, letter),
              }),
            );
          }),
        );
      }),
      realConfirm
        ? h(Modal, {
          title: L('确认交卷', 'Submit paper'),
          subtitle: L('未答题将按错误计分', 'Unanswered questions count as wrong'),
          onClose: () => setRealConfirm(null),
          footer: [
            h(Btn, { key: 'cancel', variant: 'ghost', onClick: () => setRealConfirm(null) }, L('继续作答', 'Keep answering')),
            h(Btn, { key: 'submit', variant: 'primary', icon: 'check', onClick: () => { setRealConfirm(null); realSubmit(); } },
              L('确认交卷', 'Submit anyway')),
          ],
        },
          h('div', { className: 'ec-small', style: { lineHeight: 1.8 } },
            L('总题数 ' + String(realConfirm.total) + '，已答 ' + String(realConfirm.answered) + '，未答 ' + String(realConfirm.unanswered) + '。',
              String(realConfirm.answered) + ' of ' + String(realConfirm.total) + ' answered, ' + String(realConfirm.unanswered) + ' unanswered.')),
        )
        : null,
    );
  };
  const renderRealResult = () => {
    const store = real || {};
    const paper = store.paper || {};
    const sections = paper.sections || {};
    const answerKey = ListeningRealAnswerKey(store.paperId, paper);
    const answers = store.answers || {};
    const rows = [];
    Object.keys(sections).sort().forEach((sectionKey) => {
      ListeningRealPaperOrderedQuestions(sections[sectionKey]).forEach((question) => {
        const qid = String(question.q_num);
        rows.push({
          sectionKey,
          question,
          qid,
          chosen: String(answers[qid] || '').toUpperCase(),
          expected: String(answerKey[qid] || '').toUpperCase(),
        });
      });
    });
    const score = Number(store.score) || 0;
    const band = score >= 200
      ? { tone: 'ok', label: L('优秀', 'Excellent') }
      : score >= 170
        ? { tone: 'ok', label: L('良好', 'Good') }
        : score >= 149
          ? { tone: 'warn', label: L('合格', 'Pass') }
          : { tone: 'bad', label: L('继续努力', 'Keep going') };
    return h('div', null,
      h(Card, null,
        h('div', { className: 'ec-row-between', style: { gap: 12, flexWrap: 'wrap' } },
          h('div', null,
            h('div', { className: 'ec-small ec-muted' }, L('真题听力得分', 'Past-paper listening score')),
            h('div', { className: 'ec-row', style: { alignItems: 'baseline', gap: 6 } },
              h('span', { className: 'ec-listening-score ec-mono' }, String(score)),
              h('span', { className: 'ec-small ec-muted' }, '/ 248.5')),
          ),
          h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
            h(Pill, { tone: band.tone }, band.label),
            h(Pill, null, L('答对 ', '') + String(store.correct || 0) + '/' + String(store.total || rows.length)),
            h(Pill, { className: 'ec-mono' }, h(Icon, { name: 'timer', size: 12 }), fmtClock(Number(store.elapsed) || 0)),
          ),
        ),
        h(ProgressBar, { value: score, total: 248.5, tone: score >= 149 ? 'ok' : 'bad', style: { marginTop: 12 } }),
        h('div', { className: 'ec-row', style: { marginTop: 12, gap: 8 } },
          h(Btn, { variant: 'primary', size: 'sm', icon: 'rotate', onClick: () => realStart(store.paperId) }, L('再做一次', 'Retry')),
          h(Btn, { variant: 'outline', size: 'sm', icon: 'arrow-left', onClick: realExit }, L('返回真题库', 'Back')),
        ),
      ),
      h(Card, {
        title: L('精听工具栏', 'Intensive listening'),
        subtitle: L('复盘时反复听错题定位句：变速、前后跳 5 秒、A-B 区间循环', 'Slow it down, jump ±5s, and loop the sentence you missed'),
      },
      h('audio', {
        ref: drillAudioRef,
        className: 'ec-listening-real-audio',
        controls: true,
        preload: 'none',
        src: ListeningRealPaperAudioUrl(store.line, paper.meta && paper.meta.mp3_file),
        onTimeUpdate: drillTimeUpdate,
        onLoadedMetadata: () => drillApplyRate(drill.rate),
      }),
      h('div', { className: 'ec-listening-drill' },
        h('span', { className: 'ec-small', style: { fontWeight: 560 } }, L('倍速', 'Speed')),
        h(Segmented, {
          options: rateOptions,
          value: drill.rate,
          onChange: (next) => drillApplyRate(Number(next) || 1),
          size: 'sm',
        }),
        h(Btn, { size: 'sm', variant: 'ghost', icon: 'arrow-left', onClick: () => drillSkip(-5) }, L('后退 5 秒', '-5s')),
        h(Btn, { size: 'sm', variant: 'ghost', icon: 'arrow-right', onClick: () => drillSkip(5) }, L('前进 5 秒', '+5s')),
        h(Btn, { size: 'sm', variant: 'outline', icon: 'target', onClick: () => drillMark('a') }, L('标记 A', 'Mark A')),
        h(Btn, { size: 'sm', variant: 'outline', icon: 'target', onClick: () => drillMark('b') }, L('标记 B', 'Mark B')),
        h(Btn, {
          size: 'sm',
          variant: drill.looping ? 'primary' : 'ghost',
          icon: 'rotate',
          disabled: drill.a === null || drill.b === null || drill.b <= drill.a,
          onClick: drillToggleLoop,
        }, drill.looping ? L('循环中', 'Looping') : L('A-B 循环', 'Loop A-B')),
        h(Btn, { size: 'sm', variant: 'ghost', icon: 'x', disabled: drill.a === null && drill.b === null, onClick: drillClear }, L('清除', 'Clear')),
        h('span', { className: 'ec-tiny ec-muted' },
          L('A ', 'A ') + (drill.a === null ? '—' : fmtClock(drill.a)) + L(' · B ', ' · B ') + (drill.b === null ? '—' : fmtClock(drill.b))),
      ),
      listeningKeysHint([
        ['Space', L('播放 / 暂停', 'Play / pause')],
        ['← →', L('后退 / 前进 5 秒', 'Back / forward 5s')],
        ['[ ]', L('标记 A / B（自动循环）', 'Mark A / B (loops)')],
        ['R', L('取消区间循环', 'Clear the A-B loop')],
        [', .', L('降低 / 提高倍速', 'Slower / faster')],
      ]),
      ),
      Object.keys(sections).sort().map((sectionKey) => {
        const section = sections[sectionKey] || {};
        const sectionRows = rows.filter((row) => row.sectionKey === sectionKey);
        const sectionCorrect = sectionRows.filter((row) => row.chosen && row.chosen === row.expected).length;
        const sectionScore = sectionRows.reduce((sum, row) => sum + (row.chosen && row.chosen === row.expected ? ListeningRealPaperWeight(row.qid) : 0), 0);
        return h(Card, {
          key: sectionKey,
          title: 'Section ' + sectionKey + ' · ' + String(section.type || ''),
          subtitle: L('答对 ', 'Correct ') + String(sectionCorrect) + '/' + String(sectionRows.length) + ' · ' + String(Math.round(sectionScore * 2) / 2) + ' / ' + String(Math.round(sectionRows.reduce((sum, row) => sum + ListeningRealPaperWeight(row.qid), 0) * 2) / 2) + ' 分',
        },
          sectionRows.map((row) => h('div', { key: row.qid, className: 'ec-listening-paper-q' },
            h('div', { className: 'ec-small', style: { fontWeight: 560, marginBottom: 8, lineHeight: 1.65 } },
              row.qid + '. ' + (row.question.question ? String(row.question.question) : L('（问题在音频中）', '(Question played in audio)'))),
            h(QuestionOptions, {
              options: ListeningRealPaperOptions(row.question),
              value: row.chosen,
              revealed: true,
              answer: row.expected,
            }),
          )),
        );
      }),
    );
  };
  const renderReal = () => {
    if (!real) return null;
    if (real.status === 'loading') {
      return h('div', null,
        h(Loading, { label: L('正在从公开题库加载真题…', 'Loading past papers…'), rows: 4 }),
        h('div', { style: { marginTop: 12 } }, h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-left', onClick: realExit }, L('返回听力', 'Back'))),
      );
    }
    if (real.status === 'running') return renderRealRunning();
    if (real.status === 'result') return renderRealResult();
    return renderRealList();
  };
  return real ? renderReal() : renderRealEntry();
}

    // ===== views/30-reading.js ===============================================
CSS_CHUNKS.push(`
.ec-reading-card {
  transition: border-color .15s, box-shadow .15s, transform .15s;
  cursor: pointer;
}
.ec-reading-card:hover {
  border-color: color-mix(in srgb, var(--ec-brand) 55%, var(--ec-border));
  box-shadow: 0 8px 22px color-mix(in srgb, var(--ec-brand) 10%, transparent);
  transform: translateY(-1px);
}
.ec-reading-card:focus-visible {
  outline: 2px solid var(--ec-brand);
  outline-offset: 2px;
}
.ec-reading-card:active { transform: none; }
.ec-reading-article-text {
  white-space: pre-wrap;
  font-size: 14px;
  line-height: 1.95;
  color: var(--ec-text);
}
.ec-reading-blank {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 74px;
  min-height: 24px;
  margin: 0 3px;
  padding: 0 7px;
  border: 1px dashed var(--ec-border-strong);
  border-radius: 6px;
  background: var(--ec-bg);
  color: var(--ec-brand);
  font: inherit;
  font-size: 12.5px;
  line-height: 1.4;
  cursor: pointer;
  vertical-align: baseline;
  transition: border-color .12s, background .12s, box-shadow .12s;
}
.ec-reading-blank:hover {
  border-color: var(--ec-brand);
  background: color-mix(in srgb, var(--ec-brand) 8%, transparent);
}
.ec-reading-blank[data-active="true"] {
  border-style: solid;
  border-color: var(--ec-brand);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ec-brand) 18%, transparent);
  background: color-mix(in srgb, var(--ec-brand) 10%, transparent);
}
.ec-reading-blank[data-filled="true"] {
  border-style: solid;
  border-color: var(--ec-border-strong);
  background: var(--ec-surface-2);
  color: var(--ec-text);
  font-weight: 560;
}
.ec-reading-blank[data-state="ok"] {
  border-color: var(--ec-ok);
  color: var(--ec-ok);
  background: color-mix(in srgb, var(--ec-ok) 9%, transparent);
}
.ec-reading-blank[data-state="bad"] {
  border-color: var(--ec-bad);
  color: var(--ec-bad);
  background: color-mix(in srgb, var(--ec-bad) 8%, transparent);
}
.ec-reading-blank.is-skip {
  border-style: dotted;
  opacity: .45;
  cursor: default;
}
.ec-reading-word {
  display: flex;
  align-items: center;
  gap: 7px;
  width: 100%;
  padding: 7px 9px;
  border: 1px solid var(--ec-border);
  border-radius: 8px;
  background: var(--ec-surface-2);
  font: inherit;
  font-size: 13px;
  color: var(--ec-text);
  text-align: left;
  cursor: pointer;
  transition: border-color .12s, background .12s, opacity .12s;
}
.ec-reading-word:hover {
  border-color: var(--ec-brand);
  background: color-mix(in srgb, var(--ec-brand) 6%, transparent);
}
.ec-reading-word[data-used="true"] {
  opacity: .55;
  border-style: dashed;
  background: var(--ec-surface-2);
}
.ec-reading-word[data-correct="true"] {
  opacity: 1;
  border-color: var(--ec-ok);
  background: color-mix(in srgb, var(--ec-ok) 10%, transparent);
}
.ec-reading-word:disabled { cursor: default; }
.ec-reading-word-key {
  flex: 0 0 16px;
  font-size: 11px;
  font-weight: 700;
  color: var(--ec-text-3);
}
.ec-reading-nav { display: flex; flex-wrap: wrap; gap: 6px; }
.ec-reading-nav-btn {
  position: relative;
  width: 30px;
  height: 30px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--ec-border);
  border-radius: 8px;
  background: var(--ec-bg);
  color: var(--ec-text-2);
  font: inherit;
  font-size: 12.5px;
  cursor: pointer;
  transition: border-color .12s, background .12s, color .12s;
}
.ec-reading-nav-btn:hover {
  border-color: var(--ec-brand);
  color: var(--ec-brand);
}
.ec-reading-nav-btn[data-answered="true"] {
  border-color: color-mix(in srgb, var(--ec-brand) 45%, transparent);
  background: color-mix(in srgb, var(--ec-brand) 12%, transparent);
  color: var(--ec-brand);
  font-weight: 660;
}
.ec-reading-nav-btn[data-flagged="true"]::after {
  content: '';
  position: absolute;
  top: 2px;
  right: 2px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--ec-warn);
}
.ec-reading-nav-btn[data-result="ok"] {
  border-color: var(--ec-ok);
  background: color-mix(in srgb, var(--ec-ok) 12%, transparent);
  color: var(--ec-ok);
}
.ec-reading-nav-btn[data-result="bad"] {
  border-color: var(--ec-bad);
  background: color-mix(in srgb, var(--ec-bad) 10%, transparent);
  color: var(--ec-bad);
}
.ec-reading-flag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: var(--ec-text-3);
  cursor: pointer;
  transition: color .12s, background .12s, border-color .12s;
}
.ec-reading-flag:hover {
  color: var(--ec-warn);
  background: var(--ec-surface-2);
}
.ec-reading-flag[data-active="true"] {
  color: var(--ec-warn);
  border-color: color-mix(in srgb, var(--ec-warn) 40%, transparent);
  background: color-mix(in srgb, var(--ec-warn) 10%, transparent);
}
.ec-reading-slotgrid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 6px;
}
.ec-reading-slot-row {
  display: flex;
  align-items: center;
  gap: 4px;
  border: 1px solid var(--ec-border);
  border-radius: 8px;
  padding: 3px 4px 3px 3px;
  background: var(--ec-bg);
  transition: border-color .12s, background .12s;
}
.ec-reading-slot-row[data-active="true"] {
  border-color: var(--ec-brand);
  background: color-mix(in srgb, var(--ec-brand) 6%, transparent);
}
.ec-reading-slot-row[data-filled="true"] .ec-reading-slot-no {
  background: color-mix(in srgb, var(--ec-brand) 14%, transparent);
  color: var(--ec-brand);
}
.ec-reading-slot {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 7px;
  border: 0;
  background: transparent;
  padding: 4px 5px;
  border-radius: 6px;
  font: inherit;
  font-size: 12.5px;
  color: var(--ec-text);
  text-align: left;
  cursor: pointer;
}
.ec-reading-slot:hover { background: var(--ec-surface-2); }
.ec-reading-slot-no {
  flex: 0 0 20px;
  height: 20px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  color: var(--ec-text-2);
  background: var(--ec-surface-2);
}
.ec-reading-detail {
  padding: 9px 0 9px 10px;
  border-top: 1px dashed var(--ec-border);
  border-left: 3px solid var(--ec-border-strong);
  margin-left: 2px;
}
.ec-reading-detail[data-correct="true"] { border-left-color: var(--ec-ok); }
.ec-reading-detail[data-correct="false"] { border-left-color: var(--ec-bad); }
.ec-reading-translation {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed var(--ec-border);
  color: var(--ec-text-2);
  line-height: 1.85;
}
.ec-reading-timerbox {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px;
  border: 1px solid var(--ec-border);
  border-radius: 999px;
  background: var(--ec-bg);
}
.ec-reading-timerbox[data-urgent="true"] {
  border-color: color-mix(in srgb, var(--ec-bad) 45%, transparent);
}
.ec-reading-para {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 7px 8px;
  border-radius: 8px;
  transition: background .12s;
}
.ec-reading-para + .ec-reading-para { margin-top: 4px; }
.ec-reading-para:hover { background: var(--ec-surface-2); }
@media (max-width: 700px) {
  .ec-reading-article-text { font-size: 13.5px; line-height: 1.9; }
}
`);
CSS_CHUNKS.push(`
.ec-reading-split {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: 12px;
}
.ec-reading-split-article,
.ec-reading-split-side { min-width: 0; }
.ec-reading-split-side {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 12px;
}
.ec-reading-wordbank {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(108px, 1fr));
  gap: 6px;
}
@media (min-width: 980px) {
  .ec-reading-split { grid-template-columns: 1.1fr .9fr; }
  .ec-reading-split-article {
    position: sticky;
    top: 12px;
    align-self: start;
    max-height: calc(100vh - 150px);
    overflow-y: auto;
    overscroll-behavior: contain;
    padding-right: 2px;
  }
}
@media (max-width: 979px) {
  .ec-reading-split { grid-template-columns: minmax(0, 1fr); }
  .ec-reading-split-article {
    position: static;
    max-height: none;
    overflow: visible;
    padding-right: 0;
  }
}
`);
const ReadingKindOrder = ['careful', 'cloze', 'matching'];
const ReadingKindLabels = {
  careful: ['仔细阅读', 'Careful reading'],
  cloze: ['选词填空', 'Banked cloze'],
  matching: ['长篇匹配', 'Long matching'],
};
const ReadingKindDescs = {
  careful: ['4 篇文章 · 每篇 5 道单选题 · 建议 10 分钟', '4 passages × 5 multiple-choice questions · about 10 minutes'],
  cloze: ['3 篇短文 · 每篇 10 空 · 从 A–O 词库选词 · 建议 8 分钟', '3 passages × 10 blanks · choose from word bank A–O · about 8 minutes'],
  matching: ['2 篇长文 · 10 条陈述匹配段落 A–J · 建议 15 分钟', '2 long passages · match 10 statements to paragraphs A–J · about 15 minutes'],
};
const ReadingRealKindOrder = ['cloze', 'matching', 'careful'];
const ReadingRealKindMeta = {
  cloze: { zh: '选词填空', en: 'Word bank', weight: 3.55, targetSeconds: 480 },
  matching: { zh: '长篇匹配', en: 'Matching', weight: 7.1, targetSeconds: 600 },
  careful: { zh: '仔细阅读', en: 'Careful reading', weight: 14.2, targetSeconds: 540 },
};
/** Real reading sections from the on-demand Host payload (empty until loaded). */
function ReadingRealSections() {
  const out = [];
  const data = RealDataGet('reading');
  if (!data || !Array.isArray(data.papers)) return out;
  data.papers.forEach((paper) => {
    (paper.sections || []).forEach((section) => { out.push({ section, paper }); });
  });
  return out;
}
function ReadingRealKindLabel(kind) {
  const meta = ReadingRealKindMeta[kind];
  return meta ? L(meta.zh, meta.en) : String(kind || '');
}
function ReadingRealWeight(kind) {
  const meta = ReadingRealKindMeta[kind];
  return meta ? meta.weight : 3.55;
}
/** Suggested reading time for one exam section (CET-6 reading total ≈ 40 min). */
function ReadingRealTargetSeconds(kind) {
  const meta = ReadingRealKindMeta[kind];
  return meta && meta.targetSeconds ? meta.targetSeconds : 540;
}
function ReadingRealQuestionCount(section) {
  if (!section) return 0;
  if (section.kind === 'cloze') return Array.isArray(section.qnums) ? section.qnums.length : 10;
  if (section.kind === 'matching') return Array.isArray(section.statements) ? section.statements.length : 10;
  return Array.isArray(section.questions) ? section.questions.length : 5;
}
function ReadingRealMaxScore(section) {
  return roundHalf(ReadingRealWeight(section && section.kind) * ReadingRealQuestionCount(section));
}
function ReadingRealHistoryRead() {
  return RealPracticeReadingHistory();
}
const ReadingRealProgressPrefix = 'real-reading-progress:';
const ReadingRealProgressMaxAge = 24 * 60 * 60 * 1000;
function ReadingRealProgressRead(sectionId) {
  try {
    const saved = readLocal(ReadingRealProgressPrefix + sectionId, null);
    if (!saved || typeof saved !== 'object') return null;
    const startedAt = Number(saved.startedAt) || 0;
    if (!startedAt || Date.now() - startedAt > ReadingRealProgressMaxAge) {
      writeLocal(ReadingRealProgressPrefix + sectionId, null);
      return null;
    }
    const answers = saved.answers && typeof saved.answers === 'object' ? saved.answers : {};
    return Object.keys(answers).length ? { answers, startedAt } : null;
  } catch (error) {
    return null;
  }
}
function ReadingRealProgressWrite(sectionId, answers, startedAt) {
  try {
    if (!sectionId) return;
    writeLocal(ReadingRealProgressPrefix + sectionId, {
      answers: answers || {},
      startedAt: Number(startedAt) || Date.now(),
    });
  } catch (error) {
  }
}
function ReadingRealProgressClear(sectionId) {
  try {
    if (sectionId) writeLocal(ReadingRealProgressPrefix + sectionId, null);
  } catch (error) {
  }
}
function ReadingRealSectionLabel(item) {
  if (!item || !item.section) return '';
  const base = ReadingRealKindLabel(item.section.kind);
  if (item.section.kind !== 'careful') return base;
  return `${base} · Passage ${item.section.passageNo || 1}`;
}
function ReadingRealScoreText(score) {
  const value = Number(score) || 0;
  return value % 1 === 0 ? String(value) : value.toFixed(1);
}
function ReadingRealEntry(sectionId) {
  return ReadingRealSections().find((entry) => entry.section.id === sectionId) || null;
}
function ReadingRealReadMap() {
  return RealPracticeReadMap();
}
function ReadingRealReadMark(sectionId, seconds) {
  const map = ReadingRealReadMap();
  map[sectionId] = Date.now();
  const add = Object.keys(RealPracticeStudyWords(sectionId));
  RealPracticeSaveIntensive({ id: sectionId, words: add, seconds: Number(seconds) || 0 })
    .catch(function ignoreSaveError() {});
  return map;
}
function ReadingRealStudyWordsRead(sectionId) {
  return RealPracticeStudyWords(sectionId);
}
function ReadingRealStudyWordsWrite(sectionId, words) {
  const known = RealPracticeStudyWords(sectionId);
  const add = Object.keys(words || {}).filter(function isNew(word) { return !known[word]; });
  if (add.length === 0) return;
  RealPracticeSaveIntensive({ id: sectionId, words: add, seconds: 0 })
    .catch(function ignoreSaveError() {});
}
const ReadingRealAiPrefix = 'real-reading-ai:';
const ReadingRealAiChunkChars = 2200;
const ReadingRealAiMaxAge = 30 * 24 * 60 * 60 * 1000;
function ReadingRealAiRead(sectionId) {
  try {
    const raw = readLocal(ReadingRealAiPrefix + sectionId, null);
    if (!raw || typeof raw !== 'object' || !raw.data) return null;
    const at = Number(raw.at) || 0;
    if (!at || Date.now() - at > ReadingRealAiMaxAge) return null;
    return raw;
  } catch (error) {
    return null;
  }
}
function ReadingRealAiWrite(sectionId, payload) {
  try {
    writeLocal(ReadingRealAiPrefix + sectionId, payload);
  } catch (error) {
  }
}
function ReadingRealAiChunks(input) {
  const source = String(input || '').trim();
  if (!source) return [];
  if (source.length <= ReadingRealAiChunkChars) return [source];
  const blocks = source.split(/\n{2,}/);
  const merged = [];
  let current = '';
  blocks.forEach((block) => {
    const piece = String(block || '').trim();
    if (!piece) return;
    if (current && current.length + 2 + piece.length > ReadingRealAiChunkChars) {
      merged.push(current);
      current = piece;
    } else {
      current = current ? current + '\n\n' + piece : piece;
    }
  });
  if (current) merged.push(current);
  const chunks = [];
  merged.forEach((block) => {
    if (block.length <= ReadingRealAiChunkChars) {
      chunks.push(block);
      return;
    }
    const sentences = block.split(/(?<=[.!?])\s+/);
    let cursor = '';
    sentences.forEach((sentence) => {
      if (cursor && cursor.length + 1 + sentence.length > ReadingRealAiChunkChars) {
        chunks.push(cursor);
        cursor = sentence;
      } else {
        cursor = cursor ? cursor + ' ' + sentence : sentence;
      }
    });
    if (cursor) chunks.push(cursor);
  });
  return chunks;
}
function ReadingRealAiMerge(results) {
  const translation = [];
  const points = [];
  const wordList = [];
  const phraseList = [];
  const pointKeys = {};
  const wordKeys = {};
  const phraseKeys = {};
  (Array.isArray(results) ? results : []).forEach((entry) => {
    if (!entry || typeof entry !== 'object') return;
    const textValue = String(entry.translation || '').trim();
    if (textValue) translation.push(textValue);
    (Array.isArray(entry.points) ? entry.points : []).forEach((point) => {
      const sentence = String((point && point.sentence) || '').trim();
      if (!sentence) return;
      const key = sentence.slice(0, 120);
      if (pointKeys[key]) return;
      pointKeys[key] = true;
      points.push({
        sentence,
        analysis: String((point && point.analysis) || '').trim(),
        grammar: Array.isArray(point && point.grammar) ? point.grammar.map((item) => String(item)).filter(Boolean) : [],
      });
    });
    (Array.isArray(entry.keyWords) ? entry.keyWords : []).forEach((item) => {
      const word = String((item && item.word) || '').trim();
      if (!word) return;
      const key = word.toLowerCase();
      if (wordKeys[key]) return;
      wordKeys[key] = true;
      wordList.push({ word, note: String((item && item.note) || '').trim() });
    });
    (Array.isArray(entry.paraphraseMap) ? entry.paraphraseMap : []).forEach((item) => {
      const phrase = String((item && item.phrase) || '').trim();
      if (!phrase) return;
      const key = phrase.toLowerCase();
      if (phraseKeys[key]) return;
      phraseKeys[key] = true;
      phraseList.push({
        phrase,
        meaning: String((item && item.meaning) || '').trim(),
        usage: String((item && item.usage) || '').trim(),
        tip: String((item && item.tip) || '').trim(),
      });
    });
  });
  return { translation, points, keyWords: wordList, paraphraseMap: phraseList };
}
CSS_CHUNKS.push(`
.ec-reading-ai-translation {
  white-space: pre-wrap; font-size: 13.5px; line-height: 1.9;
  color: var(--ec-text);
}
.ec-reading-ai-section { margin-top: 12px; }
.ec-reading-ai-heading {
  font-size: 12.5px; font-weight: 660; color: var(--ec-text-2);
  margin-bottom: 6px; letter-spacing: .01em;
}
.ec-reading-ai-points { display: grid; gap: 10px; max-height: 360px; overflow: auto; padding-right: 4px; }
.ec-reading-ai-point {
  padding: 8px 10px; border-radius: 10px;
  border: 1px solid var(--ec-border);
  background: color-mix(in srgb, var(--ec-surface-2) 55%, transparent);
}
.ec-reading-ai-sentence {
  font-size: 13px; line-height: 1.7; font-style: italic;
  color: var(--ec-text);
}
.ec-reading-ai-word { padding: 5px 0; border-top: 1px dashed var(--ec-border); }
.ec-reading-ai-word:first-child { border-top: 0; }
.ec-reading-ai-phrase-main { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ec-reading-ai-phrase-main .ec-btn { margin-left: auto; }
.ec-reading-ai-phrase { padding: 8px 0; }
.ec-reading-ai-loading { display: flex; align-items: center; gap: 8px; font-size: 13px; }
.ec-reading-ai-card .ec-card { border-color: color-mix(in srgb, var(--ec-brand) 22%, transparent); }
`);
function ReadingRealArticleText(section) {
  if (!section) return '';
  if (section.kind === 'cloze') {
    return (section.parts || []).map((part) => (part && part.n != null
      ? `(${part.n}) ______`
      : String((part && part.t) || ''))).join('');
  }
  if (section.kind === 'matching') {
    return (section.paragraphs || []).map((paragraph) => `${paragraph.key}. ${paragraph.text}`).join('\n\n');
  }
  return String(section.passage || '');
}
function ReadingRealPlan(history) {
  const now = Date.now();
  const today = ymd(new Date());
  const dayMs = 24 * 60 * 60 * 1000;
  const doneToday = { cloze: false, matching: false, careful: false };
  const lastAt = { cloze: 0, matching: 0, careful: 0 };
  Object.keys(history || {}).forEach((id) => {
    const entry = ReadingRealEntry(id);
    if (!entry) return;
    const record = history[id] || {};
    const at = Number(record.lastAt) || 0;
    lastAt[entry.section.kind] = Math.max(lastAt[entry.section.kind] || 0, at);
    if (at && fmtDate(at, false) === today) doneToday[entry.section.kind] = true;
  });
  const pick = (kind) => {
    const all = ReadingRealSections().filter((entry) => entry.section.kind === kind);
    if (!all.length) return null;
    const fresh = all.filter((entry) => !history[entry.section.id]);
    if (fresh.length) return fresh[0];
    return all.slice().sort((a, b) => ((history[a.section.id] || {}).lastAt || 0) - ((history[b.section.id] || {}).lastAt || 0))[0];
  };
  return {
    today,
    careful: { kind: 'careful', due: !doneToday.careful, doneToday: doneToday.careful, item: pick('careful') },
    matching: { kind: 'matching', due: !lastAt.matching || now - lastAt.matching >= 2 * dayMs, doneToday: doneToday.matching, item: pick('matching') },
    cloze: { kind: 'cloze', doneToday: doneToday.cloze, item: pick('cloze') },
  };
}
CSS_CHUNKS.push(`
.ec-reading-plan { display: grid; gap: 8px; }
.ec-reading-plan-row {
  display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
  padding: 10px 12px; border: 1px solid var(--ec-border);
  border-radius: 12px; background: var(--ec-surface);
}
.ec-reading-plan-row[data-done="true"] {
  background: color-mix(in srgb, var(--ec-ok) 6%, transparent);
}
.ec-reading-plan-main { flex: 1 1 190px; min-width: 0; }
.ec-reading-plan-title { font-size: 14px; font-weight: 640; }
.ec-reading-word-item { padding: 8px 0; border-top: 1px dashed var(--ec-border); }
.ec-reading-word-item:first-child { border-top: 0; }
.ec-reading-cloze-bank { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
`);
CSS_CHUNKS.push(`
.ec-reading-real-entry {
  border: 1px solid color-mix(in srgb, var(--ec-brand) 20%, transparent);
  background: linear-gradient(135deg, color-mix(in srgb, var(--ec-brand) 6%, transparent), transparent 62%);
}
.ec-reading-real-passage { font-size: 14px; line-height: 1.95; white-space: pre-wrap; }
.ec-reading-real-blank {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 42px; height: 26px; margin: 0 3px; padding: 0 8px;
  border-radius: 8px; border: 1px dashed var(--ec-border-strong);
  background: var(--ec-surface-2); color: var(--ec-text-2);
  font-size: 12.5px; font-weight: 640; cursor: pointer; vertical-align: middle;
  transition: border-color .12s, background .12s, box-shadow .12s, color .12s;
}
.ec-reading-real-blank[data-filled="true"] {
  border-style: solid; border-color: color-mix(in srgb, var(--ec-brand) 45%, transparent);
  background: color-mix(in srgb, var(--ec-brand) 12%, transparent);
  color: var(--ec-brand);
}
.ec-reading-real-blank[data-focus="true"] {
  border-style: solid; border-color: var(--ec-brand);
  background: var(--ec-hl-bg); color: var(--ec-brand);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ec-brand) 16%, transparent);
}
.ec-reading-real-statement {
  padding: 10px 0; border-top: 1px dashed var(--ec-border);
}
.ec-reading-real-statement:first-child { border-top: 0; }
.ec-reading-real-letter {
  width: 30px; height: 28px; border-radius: 8px; cursor: pointer;
  border: 1px solid var(--ec-border);
  background: var(--ec-surface); color: var(--ec-text-2);
  font-size: 12.5px; font-weight: 640;
}
.ec-reading-real-letter:hover { border-color: var(--ec-text-3); color: var(--ec-text); }
.ec-reading-real-letter[data-active="true"] {
  border-color: color-mix(in srgb, var(--ec-brand) 55%, transparent);
  background: color-mix(in srgb, var(--ec-brand) 14%, transparent);
  color: var(--ec-brand);
}
.ec-reading-para[data-flash="true"] {
  background: var(--ec-hl-bg);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ec-brand) 32%, transparent);
}
.ec-reading-real-submit {
  display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
  margin-top: 14px; padding-top: 12px; border-top: 1px dashed var(--ec-border);
}
`);
function ReadingView(props) {
  const api = props.api;
  const toast = props.toast;
  const reload = props.reload;
  const realSummary = props.realSummary || {};
  const [real, setReal] = React.useState(null);
  const [realHistory, setRealHistory] = React.useState(ReadingRealHistoryRead);
  const [realStudyWords, setRealStudyWords] = React.useState({});
  const [realAi, setRealAi] = React.useState(null);
  const [realConfirm, setRealConfirm] = React.useState(false);
  const [realPhraseSaved, setRealPhraseSaved] = React.useState({});
  const realNow = useNow(1000, Boolean(real && real.status === 'running'));
  const realAiNow = useNow(1000, Boolean(realAi && realAi.status === 'loading'));
  const [realDataRev, setRealDataRev] = React.useState(0);
  React.useEffect(function loadRealReadingData() {
    if (RealDataGet('reading')) return undefined;
    let alive = true;
    RealDataLoad('reading').then(function loaded() { if (alive) setRealDataRev((value) => value + 1); }).catch(function ignore() {});
    return function cleanup() { alive = false; };
  }, []);
  void realDataRev;
  const realRunningEntry = real && real.sectionId
    ? ReadingRealSections().find((entry) => entry.section.id === real.sectionId)
    : null;
  const realTargetSeconds = realRunningEntry ? ReadingRealTargetSeconds(realRunningEntry.section.kind) : 540;
  const realStartedAt = real && real.startedAt ? Number(real.startedAt) : 0;
  const realNowMs = realNow && typeof realNow.getTime === 'function' ? realNow.getTime() : Date.now();
  const realElapsedSeconds = real && real.status === 'running' && realStartedAt > 0
    ? Math.max(0, Math.round((realNowMs - realStartedAt) / 1000))
    : (real && real.result && Number(real.result.seconds) > 0 ? Math.round(Number(real.result.seconds)) : 0);
  async function openRealList() {
    try {
      await RealDataLoad('reading');
    } catch (error) {
      toast(describeError(error), 'error');
      return;
    }
    setReal({ status: 'list', filter: 'all', sectionId: null, answers: {}, result: null, focusBlank: null });
    setRealAi(null);
  }
  function exitReal() {
    setReal(null);
    setRealAi(null);
  }
  function realStart(sectionId) {
    const found = ReadingRealSections().find((entry) => entry.section.id === sectionId);
    if (!found) return;
    const saved = ReadingRealProgressRead(sectionId);
    const savedStartedAt = saved ? Number(saved.startedAt) || 0 : 0;
    const restoredStartedAt = savedStartedAt > 0 && Date.now() - savedStartedAt < 6 * 60 * 60 * 1000
      ? savedStartedAt
      : Date.now();
    setReal({
      status: 'running',
      filter: 'all',
      sectionId,
      answers: saved ? saved.answers : {},
      startedAt: saved ? restoredStartedAt : Date.now(),
      result: null,
      focusBlank: null,
    });
    setRealAi(null);
    if (saved) toast(L('已恢复上次未交卷的作答', 'Restored your previous attempt'), 'info');
  }
  function realBackToList() {
    if (!real || !real.sectionId) return;
    ReadingRealProgressWrite(real.sectionId, real.answers || {}, real.startedAt);
    setRealConfirm(false);
    setReal(Object.assign({}, real, { status: 'list', sectionId: null, answers: {}, startedAt: null, result: null, focusBlank: null }));
  }
  function requestRealBack() {
    if (!real) return;
    const answered = Object.keys(real.answers || {}).filter((key) => real.answers[key]).length;
    if (answered > 0) { setRealConfirm(true); return; }
    realBackToList();
  }
  function realSetFilter(filter) {
    setReal((previous) => (previous ? Object.assign({}, previous, { filter }) : previous));
  }
  function realSetAnswer(key, value) {
    setReal((previous) => {
      if (!previous) return previous;
      const nextAnswers = Object.assign({}, previous.answers);
      const current = nextAnswers[String(key)];
      if (value === '' || value === undefined || value === null || current === value) delete nextAnswers[String(key)];
      else nextAnswers[String(key)] = value;
      ReadingRealProgressWrite(previous.sectionId, nextAnswers, previous.startedAt);
      return Object.assign({}, previous, { answers: nextAnswers });
    });
  }
  function realSetFocus(n) {
    setReal((previous) => (previous ? Object.assign({}, previous, { focusBlank: previous.focusBlank === n ? null : n }) : previous));
  }
  function realPickWord(letter) {
    if (!real || !real.sectionId) return;
    const found = ReadingRealSections().find((entry) => entry.section.id === real.sectionId);
    if (!found) return;
    const nums = found.section.qnums || [];
    if (!nums.length) return;
    const target = real.focusBlank != null ? real.focusBlank : (nums.find((n) => !real.answers[String(n)]) || nums[0]);
    if (target == null) return;
    const nextAnswers = Object.assign({}, real.answers, { [String(target)]: letter });
    const nextFocus = nums.find((n) => n !== target && !nextAnswers[String(n)]);
    ReadingRealProgressWrite(real.sectionId, nextAnswers, real.startedAt);
    setReal(Object.assign({}, real, { answers: nextAnswers, focusBlank: nextFocus != null ? nextFocus : null }));
  }
  function realSubmit() {
    if (!real || real.status !== 'running' || !real.sectionId) return;
    const found = ReadingRealSections().find((entry) => entry.section.id === real.sectionId);
    if (!found) return;
    const section = found.section;
    const details = [];
    let correct = 0;
    if (section.kind === 'cloze') {
      (section.qnums || []).forEach((n) => {
        const your = String(real.answers[String(n)] || '');
        const answer = String((section.answers || {})[String(n)] || '');
        const hit = Boolean(your) && your === answer;
        if (hit) correct += 1;
        details.push({ key: String(n), label: `第 ${n} 空`, your, answer, correct: hit });
      });
    } else if (section.kind === 'matching') {
      (section.statements || []).forEach((statement) => {
        const key = String(statement.n);
        const your = String(real.answers[key] || '');
        const answer = String((section.answers || {})[key] || '');
        const hit = Boolean(your) && your === answer;
        if (hit) correct += 1;
        details.push({ key, label: `第 ${statement.n} 题`, your, answer, correct: hit, context: statement.text });
      });
    } else {
      (section.questions || []).forEach((question) => {
        const key = String(question.n);
        const your = String(real.answers[key] || '');
        const answer = String(question.answer || '');
        const hit = Boolean(your) && your === answer;
        if (hit) correct += 1;
        details.push({ key, label: `第 ${question.n} 题`, your, answer, correct: hit, context: question.stem, options: question.options });
      });
    }
    const score = roundHalf(ReadingRealWeight(section.kind) * correct);
    const maxScore = ReadingRealMaxScore(section);
    const seconds = Math.max(0, Math.round(realElapsedSeconds || 0));
    const targetSeconds = ReadingRealTargetSeconds(section.kind);
    const entry = { sectionId: section.id, kind: section.kind, score, maxScore, correct, total: details.length, at: Date.now(), seconds, targetSeconds };
    const nextHistory = Object.assign({}, realHistory);
    const previous = nextHistory[section.id] || { best: 0, attempts: 0 };
    const previousBestSeconds = Number(previous.bestSeconds) || 0;
    nextHistory[section.id] = {
      best: Math.max(Number(previous.best) || 0, score),
      attempts: (Number(previous.attempts) || 0) + 1,
      lastAt: entry.at,
      lastScore: score,
      lastSeconds: seconds,
      bestSeconds: seconds > 0
        ? (previousBestSeconds > 0 ? Math.min(previousBestSeconds, seconds) : seconds)
        : previousBestSeconds,
      total: details.length,
    };
    setRealHistory(nextHistory);
    RealPracticeMergeReading(section.id, nextHistory[section.id]);
    RealPracticeSaveReading({
      id: section.id,
      kind: section.kind,
      score,
      maxScore,
      correct,
      total: details.length,
      seconds,
      paperTitle: found.paper ? String(found.paper.title || '') : '',
      sectionTitle: ReadingRealSectionLabel(found),
      wrong: details.filter((item) => !item.correct && item.your !== '' && item.answer !== '').map((item) => ({
        key: item.key,
        question: item.context || item.label,
        kind: section.kind,
        your: item.your,
        answer: item.answer,
      })),
    })
      .then(function readingSaved() { if (props.reload) props.reload(); })
      .catch(function readingSaveFailed(error) { toast(describeError(error), 'warn'); });
    ReadingRealProgressClear(section.id);
    setReal(Object.assign({}, real, { status: 'result', result: Object.assign({}, entry, { details }) }));
    const plan = ReadingRealPlan(nextHistory);
    if (section.kind === 'careful' && plan.careful.doneToday) {
      toast(L('今日仔细阅读任务已完成 ✓', 'Today\'s careful reading is done ✓'), 'success');
    }
    if (section.kind === 'matching' && plan.matching.doneToday) {
      toast(L('今日长篇匹配任务已完成 ✓', 'Today\'s matching task is done ✓'), 'success');
    }
  }
  function realStudy(sectionId) {
    setReal((previous) => (previous ? Object.assign({}, previous, { status: 'study', sectionId }) : previous));
    setRealStudyWords(ReadingRealStudyWordsRead(sectionId));
    const cached = ReadingRealAiRead(sectionId);
    setRealAi(cached
      ? { sectionId, status: 'done', data: cached.data, at: Number(cached.at) || Date.now(), model: String(cached.model || ''), partial: false }
      : { sectionId, status: 'idle' });
  }
  function realStudyBack() {
    setReal((previous) => {
      if (!previous) return previous;
      if (previous.result) return Object.assign({}, previous, { status: 'result' });
      return Object.assign({}, previous, { status: 'list', sectionId: null, answers: {}, startedAt: null, result: null, focusBlank: null });
    });
  }
  function realStudyWordAdded(word, context) {
    const key = String(word || '').trim().toLowerCase();
    if (!key || !real || !real.sectionId) return;
    setRealStudyWords((previous) => {
      const current = previous || {};
      if (current[key]) return current;
      const next = Object.assign({}, current);
      next[key] = { word: key, context: String(context || '').trim().slice(0, 400), at: Date.now() };
      ReadingRealStudyWordsWrite(real.sectionId, next);
      return next;
    });
  }
  /** 把精读页提炼出的同义搭配一键收进生词本（多词搭配直接作为词条 key）。 */
  function realSavePhrase(item) {
    const phrase = String(item && item.phrase ? item.phrase : '').trim();
    if (phrase === '') return;
    const key = phrase.toLowerCase();
    if (realPhraseSaved[key]) return;
    const context = [item.meaning, item.usage].filter(Boolean).join(' · ').slice(0, 400);
    api.post('/words/add', { word: phrase, context })
      .then((result) => {
        setRealPhraseSaved((previous) => Object.assign({}, previous, { [key]: true }));
        toast(result && result.created === false
          ? L('该搭配已在生词本中', 'Already in your wordbook')
          : L('已收藏搭配到生词本', 'Phrase saved to wordbook'), 'success');
      })
      .catch((error) => toast(describeError(error), 'error'));
  }
  function realStudyFinish() {
    if (!real || !real.sectionId) return;
    const studySeconds = Math.max(0, Math.round((Date.now() - Number(real.startedAt || Date.now())) / 1000));
    ReadingRealReadMark(real.sectionId, studySeconds);
    setReal((previous) => (previous ? Object.assign({}, previous, { status: 'result' }) : previous));
    toast(L('精读完成，已记录', 'Intensive reading finished'), 'success');
  }
  function realAiAsk() {
    if (!real || !real.sectionId) return;
    const found = ReadingRealSections().find((entry) => entry.section.id === real.sectionId);
    if (!found) return;
    const aiInfo = props.ai || null;
    if (aiInfo && aiInfo.available === false) {
      toast(L('当前 AI 不可用，请先在 DSH 设置里配置默认模型', 'AI is unavailable; configure a model in DSH first'), 'warn');
      return;
    }
    const articleText = ReadingRealArticleText(found.section).trim();
    const chunks = ReadingRealAiChunks(articleText);
    if (!chunks.length) {
      toast(L('这篇文章没有可讲解的文本', 'No text to explain'), 'warn');
      return;
    }
    const sectionId = found.section.id;
    const label = `${found.paper.title} · ${ReadingRealSectionLabel(found)}`;
    const startedAt = Date.now();
    setRealAi({ sectionId, status: 'loading', startedAt, loaded: 0, total: chunks.length });
    const requests = chunks.map((chunk, index) => api.post('/ai/explain', {
      text: chunk,
      context: label,
      question: chunks.length > 1
        ? `这是文章的第 ${index + 1}/${chunks.length} 部分：给出整体中文翻译、逐句拆解（最多保留 5 个最难句子）和关键词（最多 8 个），保持精炼。`
        : '请帮我理解这篇文章：给出整体中文翻译、逐句拆解（最多保留 5 个最难句子）和关键词（最多 8 个），保持精炼。',
    }).then((payload) => payload || {})
      .then((data) => {
        setRealAi((previous) => {
          if (!previous || previous.sectionId !== sectionId || previous.status !== 'loading') return previous;
          return Object.assign({}, previous, { loaded: Math.min(previous.total || chunks.length, (previous.loaded || 0) + 1) });
        });
        return data;
      }));
    Promise.allSettled(requests).then((results) => {
      const ok = results.filter((item) => item.status === 'fulfilled').map((item) => item.value);
      if (!ok.length) {
        const reason = results[0] ? results[0].reason : null;
        setRealAi({ sectionId, status: 'error', error: describeError(reason) });
        return;
      }
      const data = ReadingRealAiMerge(ok);
      const at = Date.now();
      ReadingRealAiWrite(sectionId, { data, at, model: String((props.ai && props.ai.model) || '') });
      setRealAi({ sectionId, status: 'done', data, at, model: String((props.ai && props.ai.model) || ''), partial: ok.length < chunks.length });
    });
  }
  function renderRealAiCard(aiState) {
    const aiInfo = props.ai || null;
    const available = !aiInfo || aiInfo.available !== false;
    const status = aiState ? aiState.status : 'idle';
    const loading = status === 'loading';
    const elapsed = loading && aiState.startedAt
      ? Math.max(0, Math.round(((realAiNow && typeof realAiNow.getTime === 'function' ? realAiNow.getTime() : Date.now()) - aiState.startedAt) / 1000))
      : 0;
    const data = status === 'done' ? aiState.data : null;
    let body = null;
    if (!aiState || status === 'idle') {
      body = h('div', null,
        h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap', alignItems: 'center' } },
          h(Btn, { variant: 'primary', size: 'sm', icon: 'sparkles', disabled: !available, onClick: realAiAsk }, L('召唤 AI 讲解', 'Ask AI')),
          h('span', { className: 'ec-tiny ec-muted' }, available
            ? L('AI 会给出整体翻译、逐句结构/语法解析与关键词，通常需要 10–40 秒。', 'AI returns a translation, sentence analysis and key words; takes about 10-40s.')
            : L('当前 AI 不可用，请先在 DSH 设置里配置默认模型。', 'AI is unavailable; configure a model in DSH first.')),
        ),
        h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 8 } },
          L('结果缓存在本机，可随时重新生成；不会上传文章。', 'Cached locally; nothing is uploaded.')),
      );
    } else if (loading) {
      body = h('div', null,
        h('div', { className: 'ec-reading-ai-loading' },
          h('span', { className: 'ec-spinner' }),
          ` ${L('AI 正在阅读文章…', 'AI is reading…')} ${elapsed}s`),
        h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 6 } },
          `${L('已解析', 'Parsed')} ${aiState.loaded || 0}/${aiState.total || 1} ${L('部分', 'part(s)')}`),
      );
    } else if (status === 'error') {
      body = h('div', null,
        h('div', { className: 'ec-small', style: { color: 'var(--ec-bad)' } }, aiState.error || L('AI 暂时不可用', 'AI is unavailable')),
        h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 4 } }, L('若文字较长且持续失败，请重启一次 dsh web 让 AI 输出预算修复生效后重试。', 'If it keeps failing on long text, restart dsh web once to apply the AI budget fix, then retry.')),
        h('div', { className: 'ec-row', style: { gap: 8, marginTop: 8 } },
          h(Btn, { variant: 'outline', size: 'sm', icon: 'rotate', onClick: realAiAsk }, L('重试', 'Retry'))),
      );
    } else if (data) {
      const points = Array.isArray(data.points) ? data.points : [];
      const words = Array.isArray(data.keyWords) ? data.keyWords : [];
      body = h('div', null,
        aiState.partial
          ? h('div', { className: 'ec-tiny', style: { color: 'var(--ec-warn)', marginBottom: 6 } },
            L('部分段落解析失败，已展示成功部分，可重新生成。', 'Some parts failed; showing available results.'))
          : null,
        h('div', { className: 'ec-reading-ai-section' },
          h('div', { className: 'ec-reading-ai-heading' }, L('文章大意', 'Summary')),
          h('div', { className: 'ec-reading-ai-translation' }, data.translation && data.translation.length ? data.translation.join('\n\n') : '—'),
        ),
        points.length
          ? h('div', { className: 'ec-reading-ai-section' },
            h('div', { className: 'ec-reading-ai-heading' }, `${L('逐句解析', 'Sentence analysis')} · ${points.length}`),
            h('div', { className: 'ec-reading-ai-points' },
              points.map((point, index) => h('div', { key: index, className: 'ec-reading-ai-point' },
                h('div', { className: 'ec-reading-ai-sentence' }, point.sentence),
                point.analysis
                  ? h('div', { className: 'ec-small ec-muted', style: { marginTop: 4 } }, point.analysis)
                  : null,
                point.grammar && point.grammar.length
                  ? h('div', { className: 'ec-row', style: { gap: 6, flexWrap: 'wrap', marginTop: 6 } },
                    point.grammar.map((item, grammarIndex) => h(Pill, { key: grammarIndex, tone: 'brand' }, item)))
                  : null,
              ))),
          )
          : null,
        words.length
          ? h('div', { className: 'ec-reading-ai-section' },
            h('div', { className: 'ec-reading-ai-heading' }, `${L('关键词', 'Key words')} · ${words.length}`),
            h('div', null, words.map((item, index) => h('div', { key: index, className: 'ec-reading-ai-word' },
              h('span', { className: 'ec-mono', style: { fontWeight: 620 } }, item.word),
              item.note ? h('span', { className: 'ec-small ec-muted', style: { marginLeft: 8 } }, item.note) : null,
            ))),
          )
          : null,
        Array.isArray(data.paraphraseMap) && data.paraphraseMap.length
          ? h('div', { className: 'ec-reading-ai-section' },
            h('div', { className: 'ec-reading-ai-heading' },
              `${L('同义替换 / 学术搭配', 'Paraphrase map')} · ${data.paraphraseMap.length}`),
            h('div', null, data.paraphraseMap.map((item, index) => {
              const key = String(item.phrase || '').toLowerCase();
              const saved = realPhraseSaved[key] === true;
              return h('div', { key: index, className: 'ec-reading-ai-word ec-reading-ai-phrase' },
                h('div', { className: 'ec-reading-ai-phrase-main' },
                  h('span', { className: 'ec-mono', style: { fontWeight: 640 } }, String(item.phrase || '')),
                  item.meaning
                    ? h('span', { className: 'ec-small ec-muted', style: { marginLeft: 8 } }, String(item.meaning))
                    : null,
                  h(Btn, {
                    size: 'sm',
                    variant: saved ? 'ghost' : 'outline',
                    icon: saved ? 'check' : 'star',
                    className: 'ec-reading-ai-save',
                    onClick: () => realSavePhrase(item),
                  }, saved ? L('已收藏', 'Saved') : L('收藏搭配', 'Save')),
                ),
                item.usage ? h('div', { className: 'ec-tiny ec-muted' }, String(item.usage)) : null,
                item.tip ? h('div', { className: 'ec-tiny ec-faint' }, String(item.tip)) : null,
              );
            })),
          )
          : null,
        h('div', { className: 'ec-row-between', style: { gap: 8, marginTop: 10 } },
          h('span', { className: 'ec-tiny ec-faint' },
            `${aiState.model || 'AI'} · ${fmtDateTime(aiState.at || Date.now())}`),
          h('div', { className: 'ec-row', style: { gap: 8 } },
            h(Btn, { variant: 'ghost', size: 'sm', icon: 'rotate', disabled: !available, onClick: realAiAsk }, L('重新生成', 'Regenerate')),
            h(Btn, { variant: 'ghost', size: 'sm', icon: 'x', onClick: () => setRealAi({ sectionId: real.sectionId, status: 'idle' }) }, L('收起', 'Hide')),
          ),
        ),
      );
    }
    return h(Card, {
      title: L('AI 辅助理解', 'AI reading assistant'),
      subtitle: L('让 AI 梳理文章大意、逐句结构与关键词；结果缓存在本机。', 'AI explains the passage; results cached locally.'),
      className: 'ec-reading-ai-card',
    }, body);
  }
  function renderRealEntry() {
    const loaded = ReadingRealSections().length;
    const total = loaded || Number(props.realSummary && props.realSummary.readingSections) || 0;
    if (!total) return null;
    const done = loaded
      ? ReadingRealSections().filter((entry) => realHistory[entry.section.id]).length
      : Object.keys(realHistory).length;
    const plan = loaded ? ReadingRealPlan(realHistory) : null;
    const dailyTask = plan && plan.careful.due && plan.careful.item
      ? plan.careful.item
      : (plan && plan.matching.due && plan.matching.item ? plan.matching.item : null);
    const dailyLabel = dailyTask
      ? (plan && plan.careful.due && plan.careful.item && dailyTask.section.id === plan.careful.item.section.id
        ? L('开始今日仔细阅读', 'Start today\'s careful reading')
        : L('开始今日长篇匹配', 'Start matching task'))
      : L('今日任务已完成', 'Today\'s plan is done');
    return h(Card, {
      className: 'ec-reading-real-entry',
      title: L('真题阅读', 'Real exam reading'),
      subtitle: L('2018–2025 年六级阅读真题，内置题库、离线可用、逐篇判分。', 'CET-6 reading papers 2018–2025, bundled offline with instant scoring.'),
      right: h('div', { className: 'ec-row', style: { gap: 6, flexWrap: 'wrap' } },
        dailyTask
          ? h(Btn, { variant: 'primary', size: 'sm', icon: 'play', onClick: () => realStart(dailyTask.section.id) }, dailyLabel)
          : h(Pill, { tone: 'ok' }, L('今日已完成 ✓', 'Done today ✓')),
        h(Btn, { variant: 'outline', size: 'sm', icon: 'reading', onClick: openRealList }, L('进入真题', 'Open')),
      ),
    },
      h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
        h(Pill, { tone: 'brand' }, `${total} ${L('篇', 'sections')}`),
        h(Pill, { tone: 'ok' }, `${L('已练', 'Done')} ${done}`),
        dailyTask
          ? h(Pill, null, `${L('今日任务', 'Today')}：${ReadingRealSectionLabel(dailyTask)} · ${dailyTask.paper.title}`)
          : h(Pill, null, L('今日任务已完成，可以自由加练', 'Today\'s plan is done — feel free to practice more')),
        h('span', { className: 'ec-small ec-muted' },
          L('做完先核对，再精读全文查词；生词会带着原句进入生词本。', 'Check answers, then do intensive reading; words are saved with their sentences.')),
      ),
    );
  }
  function renderRealDailyPlan() {
    const plan = ReadingRealPlan(realHistory);
    const readMap = ReadingRealReadMap();
    const weekStart = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const weekCount = Object.keys(readMap).filter((id) => Number(readMap[id]) >= weekStart).length;
    const rows = [];
    const pushRow = (kind, title, cadence, state, item) => {
      const doneToday = Boolean(state.doneToday);
      const due = Boolean(state.due);
      rows.push(h('div', {
        key: kind,
        className: 'ec-reading-plan-row',
        'data-done': doneToday ? 'true' : 'false',
      },
        h(Icon, { name: kind === 'matching' ? 'list' : 'reading', size: 18 }),
        h('div', { className: 'ec-reading-plan-main' },
          h('div', { className: 'ec-row', style: { gap: 6, flexWrap: 'wrap' } },
            h('span', { className: 'ec-reading-plan-title' }, title),
            doneToday ? h(Pill, { tone: 'ok' }, L('今日已完成', 'Done today')) : null,
            !doneToday && !due ? h(Pill, {}, L('明日再练', 'Tomorrow')) : null,
          ),
          h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 2 } },
            item ? `${cadence} · ${L('下一篇', 'Next')}：${ReadingRealSectionLabel(item)}` : cadence),
        ),
        item
          ? h(Btn, {
            variant: doneToday ? 'outline' : 'primary',
            size: 'sm',
            icon: 'play',
            onClick: () => realStart(item.section.id),
          }, doneToday ? L('再练一篇', 'Practice one more') : L('开始', 'Start'))
          : null,
      ));
    };
    pushRow('careful', L('仔细阅读', 'Careful reading'), L('每天 1 篇', '1 per day'), plan.careful, plan.careful.item);
    pushRow('matching', L('长篇匹配', 'Matching'), L('每 2 天 1 篇', '1 every 2 days'), plan.matching, plan.matching.due ? plan.matching.item : null);
    return h(Card, {
      title: L('今日阅读计划', 'Today\'s reading plan'),
      subtitle: L('做完先核对对错，再进入精读查词；生词会连同原句一起进入生词本。', 'Finish → check answers → intensive reading; new words are saved together with their sentences.'),
      right: h(Pill, { tone: 'ok' }, `${L('本周精读', 'Intensive this week')} ${weekCount} ${L('篇', 'sections')}`),
    }, h('div', { className: 'ec-reading-plan' }, rows));
  }
  function renderRealList() {
    const readMap = ReadingRealReadMap();
    const filter = (real && real.filter) || 'all';
    const shown = filter === 'all'
      ? ReadingRealSections
      : ReadingRealSections().filter((entry) => entry.section.kind === filter);
    const groups = [];
    shown.forEach((entry) => {
      const last = groups[groups.length - 1];
      if (!last || last.paper.id !== entry.paper.id) groups.push({ paper: entry.paper, items: [entry] });
      else last.items.push(entry);
    });
    const done = ReadingRealSections().filter((entry) => realHistory[entry.section.id]).length;
    return h('div', null,
      h(SectionHead, {
        first: true,
        title: L('真题阅读', 'Real exam reading'),
        desc: L('题库内置在插件中，点任意一篇开始；判分与最佳成绩保存在本机。', 'The bank is bundled with the plugin; scores are kept on this device.'),
        right: h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-left', onClick: exitReal }, L('返回阅读训练', 'Back')),
      }),
      renderRealDailyPlan(),
      h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap', margin: '12px 0' } },
        h(Pill, { tone: 'brand' }, `${ReadingRealSections().length} ${L('篇', 'sections')}`),
        h(Pill, { tone: 'ok' }, `${L('已练', 'Done')} ${done}`),
        h(Pill, null, L('数据来源：astrbot_plugin_cet6（AGPL-3.0）', 'Source: astrbot_plugin_cet6 (AGPL-3.0)')),
      ),
      h('div', { style: { marginBottom: 12 } },
        h(Segmented, {
          options: [{ value: 'all', label: L('全部', 'All') }].concat(
            ReadingRealKindOrder.map((value) => ({ value, label: ReadingRealKindLabel(value) })),
          ),
          value: filter,
          onChange: realSetFilter,
        }),
      ),
      groups.length === 0
        ? h(Empty, { icon: 'reading', title: L('没有可用的真题篇目', 'No sections available') })
        : h('div', { className: 'ec-list', style: { gap: 10 } },
          groups.map((group) => h(Card, {
            key: group.paper.id,
            title: group.paper.title,
            subtitle: `${group.paper.year} · ${L('第', 'Set ')}${group.paper.setIndex}${L('套', '')}`,
          },
            h('div', { className: 'ec-list', style: { gap: 8 } },
              group.items.map((entry) => {
                const record = realHistory[entry.section.id];
                const maxScore = ReadingRealMaxScore(entry.section);
                return h('div', {
                  key: entry.section.id,
                  className: 'ec-row-between',
                  style: { gap: 10, flexWrap: 'wrap', padding: '8px 0', borderTop: '1px dashed var(--ec-border)' },
                },
                  h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
                    h(Pill, { tone: 'brand' }, ReadingRealKindLabel(entry.section.kind)),
                    h('span', { className: 'ec-small', style: { fontWeight: 560 } }, ReadingRealSectionLabel(entry)),
                    h('span', { className: 'ec-tiny ec-muted' },
                      `${ReadingRealQuestionCount(entry.section)} ${L('题', 'Q')} · ${L('满分', 'max')} ${ReadingRealScoreText(maxScore)}`
                      + ` · ${L('建议', 'target')} ${fmtDuration(ReadingRealTargetSeconds(entry.section.kind))}`
                      + (record && record.bestSeconds ? ` · ${L('最快', 'best')} ${fmtDuration(record.bestSeconds)}` : '')),
                  ),
                  h('div', { className: 'ec-row', style: { gap: 8 } },
                    record
                      ? h(Pill, { tone: 'ok' }, `${L('最佳', 'Best')} ${ReadingRealScoreText(record.best)}/${ReadingRealScoreText(maxScore)}`)
                      : null,
                    readMap[entry.section.id]
                      ? h(Pill, null, L('已精读', 'Read'))
                      : null,
                    record
                      ? h(Btn, { variant: 'ghost', size: 'sm', icon: 'search', onClick: () => realStudy(entry.section.id) }, L('精读', 'Read'))
                      : null,
                    h(Btn, { variant: 'outline', size: 'sm', onClick: () => realStart(entry.section.id) }, L('开始', 'Start')),
                  ),
                );
              }),
            ),
          )),
        ),
    );
  }
  /**
   * 平滑滚动左栏到某段（长篇匹配用）。宽屏时左栏是独立的滚动容器，
   * scrollIntoView 会连它一起滚；窄屏单栏时滚的是整页。
   * document 只在调用瞬间读取（typeof 守卫），不做任何渲染期访问。
   */
  function realScrollToParagraph(sectionId, key) {
    if (!sectionId || !key) return;
    if (typeof document === 'undefined') return;
    let node = null;
    try {
      node = document.getElementById(`ec-rp-${sectionId}-${key}`);
    } catch (error) {
      node = null;
    }
    if (!node) return;
    if (typeof node.scrollIntoView === 'function') {
      try {
        node.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } catch (error) {
        node.scrollIntoView();
      }
    }
    node.setAttribute('data-flash', 'true');
    if (typeof setTimeout === 'function') {
      setTimeout(function clearParagraphFlash() {
        if (node.getAttribute && node.getAttribute('data-flash') === 'true') node.setAttribute('data-flash', 'false');
      }, 1200);
    }
  }
  /** 点右侧「空格状态」时把原文里的那个空格滚进视野（宽屏左栏是独立滚动容器）。 */
  function realScrollToBlank(sectionId, n) {
    if (typeof document === 'undefined' || !sectionId || n == null) return;
    let node = null;
    try {
      node = document.querySelector(`.ec-reading-real-blank[data-blank="${sectionId}-${n}"]`);
    } catch (error) {
      node = null;
    }
    if (!node || typeof node.scrollIntoView !== 'function') return;
    try {
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (error) {
      node.scrollIntoView();
    }
  }
  /** 选词填空：左栏原文（含空格），右栏词库 + 空格状态。 */
  function renderRealCloze(section) {
    const parts = Array.isArray(section.parts) ? section.parts : [];
    const nums = Array.isArray(section.qnums) ? section.qnums : [];
    const bank = Array.isArray(section.wordBank) ? section.wordBank : [];
    const answers = (real && real.answers) || {};
    const focus = real ? real.focusBlank : null;
    const wordOf = (letter) => {
      const entry = bank.find((item) => item.key === letter);
      return entry ? String(entry.word || letter) : String(letter || '');
    };
    const usedCount = Object.keys(answers).filter((key) => answers[key]).length;
    const article = h(Card, {
      title: L('选词填空', 'Word bank'),
      subtitle: L('先点原文空格，再点右栏词库中的单词；10 题，每题 3.55 分，满分 35.5。', 'Tap a blank, then a word on the right. 10 items, 3.55 points each.'),
      right: focus != null ? h(Pill, { tone: 'brand' }, `${L('正在填', 'Filling')} ${focus}`) : null,
    },
      h('div', { className: 'ec-reading-real-passage' },
        parts.map((part, index) => (part.t !== undefined
          ? h('span', { key: `t-${index}` }, String(part.t))
          : h(React.Fragment, { key: `n-${part.n}` }, renderRealBlank(section.id, part.n)))),
      ),
    );
    const side = [
      h(Card, {
        key: 'bank',
        title: L('词库', 'Word bank'),
        subtitle: L('点词即填入当前空格，光标自动跳到下一空。', 'Tap a word to fill the active blank; the cursor jumps to the next one.'),
        right: h(Pill, null, `${usedCount}/${nums.length || bank.length}`),
      },
        h('div', { className: 'ec-reading-wordbank' },
          bank.map((entry) => {
            const used = Object.keys(answers).some((key) => String(answers[key]) === entry.key);
            return h('button', {
              key: entry.key,
              type: 'button',
              className: 'ec-reading-word',
              'data-used': used ? 'true' : 'false',
              onClick: () => realPickWord(entry.key),
            },
              h('span', { className: 'ec-reading-word-key' }, entry.key),
              h('span', { style: { flex: '1 1 auto', minWidth: 0 } }, String(entry.word || '')),
              used ? h(Icon, { name: 'check', size: 12, style: { color: 'var(--ec-ok)' } }) : null,
            );
          }),
        ),
      ),
      h(Card, {
        key: 'slots',
        title: L('空格状态', 'Blank status'),
        subtitle: L('点任意一格可把光标移回该空。', 'Tap a blank to move the cursor back.'),
      },
        h('div', { className: 'ec-reading-slotgrid' },
          nums.map((n) => {
            const letter = String(answers[String(n)] || '');
            return h('div', {
              key: n,
              className: 'ec-reading-slot-row',
              'data-active': focus === n ? 'true' : 'false',
              'data-filled': letter ? 'true' : 'false',
            },
              h('button', {
                type: 'button',
                className: 'ec-reading-slot',
                onClick: () => {
                  realSetFocus(n);
                  realScrollToBlank(section.id, n);
                },
              },
                h('span', { className: 'ec-reading-slot-no' }, String(n)),
                h('span', {
                  className: 'ec-small',
                  style: {
                    flex: '1 1 auto', minWidth: 0, overflow: 'hidden',
                    textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    color: letter ? 'var(--ec-text)' : 'var(--ec-text-3)',
                  },
                }, letter ? `${letter}. ${wordOf(letter)}` : L('未作答', 'Empty')),
              ),
            );
          }),
        ),
      ),
    ];
    return { article, side };
  }
  function renderRealBlank(sectionId, n) {
    const answers = (real && real.answers) || {};
    const value = answers[String(n)];
    const focused = Boolean(real) && real.focusBlank === n;
    return h('button', {
      type: 'button',
      className: 'ec-reading-real-blank',
      'data-blank': `${sectionId}-${n}`,
      'data-filled': value ? 'true' : 'false',
      'data-focus': focused ? 'true' : 'false',
      onClick: () => realSetFocus(n),
    }, value ? String(value) : `(${n})`);
  }
  /** 长篇匹配：左栏段落（带滚动锚点），右栏 10 条陈述 + 字母按钮。 */
  function renderRealMatching(section) {
    const paragraphs = Array.isArray(section.paragraphs) ? section.paragraphs : [];
    const statements = Array.isArray(section.statements) ? section.statements : [];
    const answers = (real && real.answers) || {};
    const answered = Object.keys(answers).filter((key) => answers[key]).length;
    const article = h(Card, {
      title: L('长篇匹配', 'Matching'),
      subtitle: L('在右栏点字母作答；选完左栏会自动滚到对应段落。每题 7.1 分，满分 71。', 'Pick a letter on the right; the matching paragraph scrolls into view. 7.1 points each.'),
      right: h(Pill, null, `${answered}/${statements.length}`),
    },
      h('div', { className: 'ec-list', style: { gap: 8 } },
        paragraphs.map((paragraph) => h('div', {
          key: paragraph.key,
          id: `ec-rp-${section.id}-${paragraph.key}`,
          className: 'ec-reading-para',
        },
          h('div', { style: { flex: '0 0 auto', marginTop: 1 } }, h(Pill, { tone: 'brand' }, String(paragraph.key))),
          h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
            h(RichText, { text: String(paragraph.text || ''), className: 'ec-small', style: { lineHeight: 1.8 } })),
        )),
      ),
    );
    const side = h(Card, {
      title: L('10 条陈述', 'Statements'),
      subtitle: L('点段落字母作答；再次点击同一字母可清除。', 'Tap a paragraph letter; tap again to clear.'),
    },
      h('div', null,
        statements.map((statement) => h('div', { key: statement.n, className: 'ec-reading-real-statement' },
          h('div', { style: { marginBottom: 6, lineHeight: 1.7 } }, `${statement.n}. ${statement.text}`),
          h('div', { className: 'ec-row', style: { gap: 6, flexWrap: 'wrap' } },
            paragraphs.map((paragraph) => h('button', {
              key: paragraph.key,
              type: 'button',
              className: 'ec-reading-real-letter',
              'data-active': String(answers[String(statement.n)] || '') === paragraph.key ? 'true' : 'false',
              onClick: () => {
                realSetAnswer(String(statement.n), paragraph.key);
                realScrollToParagraph(section.id, paragraph.key);
              },
            }, paragraph.key)),
          ),
        )),
      ),
    );
    return { article, side };
  }
  /** 仔细阅读：左栏原文，右栏 5 道单选。 */
  function renderRealCareful(section) {
    const questions = Array.isArray(section.questions) ? section.questions : [];
    const answers = (real && real.answers) || {};
    const answered = Object.keys(answers).filter((key) => answers[key]).length;
    const article = h(Card, {
      title: ReadingRealSectionLabel({ section }),
      subtitle: L('先读左栏原文，再到右栏作答；5 题，每题 14.2 分，满分 71。', 'Read the passage, then answer on the right. 5 questions, 14.2 points each.'),
      right: h(Pill, null, `${answered}/${questions.length}`),
    },
      h('div', { className: 'ec-reading-real-passage' }, String(section.passage || '')),
    );
    const side = h('div', { className: 'ec-list', style: { gap: 10 } },
        questions.map((question, index) => h('div', { key: question.n, className: 'ec-card' },
          h('div', { className: 'ec-row', style: { gap: 6, marginBottom: 8 } },
            h(Pill, { tone: 'brand' }, `Q${index + 1}`),
            h('span', { className: 'ec-tiny ec-muted' }, `#${question.n}`),
          ),
          h('div', { style: { fontWeight: 560, lineHeight: 1.7, marginBottom: 8 } }, String(question.stem || '')),
          h(QuestionOptions, {
            options: (question.options || []).map((option) => ({ key: option.key, text: option.text })),
            value: answers[String(question.n)] || '',
            onChange: (value) => realSetAnswer(String(question.n), value),
          }),
        )),
      );
    return { article, side };
  }
  function renderRealRunning() {
    if (!real || !real.sectionId) return null;
    const found = ReadingRealSections().find((entry) => entry.section.id === real.sectionId);
    if (!found) return null;
    const section = found.section;
    const total = ReadingRealQuestionCount(section);
    const answered = Object.keys(real.answers || {}).filter((key) => real.answers[key]).length;
    const parts = section.kind === 'cloze'
      ? renderRealCloze(section)
      : section.kind === 'matching'
        ? renderRealMatching(section)
        : renderRealCareful(section);
    return h('div', null,
      h(SectionHead, {
        first: true,
        title: found.paper.title,
        desc: ReadingRealSectionLabel(found),
        right: h('div', { className: 'ec-row', style: { gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
          h('span', {
            className: 'ec-timer',
            'data-urgent': realElapsedSeconds > realTargetSeconds ? 'true' : 'false',
            title: L('自动计时：从开始本篇起算', 'Auto timer: counted from when you started this section'),
          }, fmtClock(realElapsedSeconds)),
          h('span', { className: 'ec-tiny ec-muted' }, `${L('建议', 'Target')} ${fmtClock(realTargetSeconds)}`),
          h(Btn, {
            variant: 'ghost',
            size: 'sm',
            icon: 'arrow-left',
            onClick: requestRealBack,
          }, L('返回真题列表', 'Back')),
        ),
      }),
      h('div', { className: 'ec-reading-split' },
        h('div', { className: 'ec-reading-split-article' }, parts.article),
        h('div', { className: 'ec-reading-split-side' }, parts.side),
      ),
      h('div', { className: 'ec-reading-real-submit' },
        h(Btn, { variant: 'primary', icon: 'check', disabled: answered === 0, onClick: requestRealSubmit },
          `${L('交卷判分', 'Submit')} (${answered}/${total})`),
        h('span', { className: 'ec-tiny ec-muted' }, L('判分在本地完成，不上传数据。', 'Scoring is local; nothing is uploaded.')),
      ),
      realConfirm
        ? h(Modal, {
          title: L('还有未作答的题目', 'Some questions are unanswered'),
          subtitle: `${L('已作答', 'Answered')} ${answered}/${total}`,
          onClose: () => setRealConfirm(false),
          footer: h('div', { className: 'ec-row', style: { justifyContent: 'flex-end', gap: 8 } },
            h(Btn, { variant: 'outline', size: 'sm', onClick: () => setRealConfirm(false) }, L('继续作答', 'Keep going')),
            h(Btn, { variant: 'primary', size: 'sm', onClick: () => { setRealConfirm(false); realSubmit(); } }, L('仍然交卷', 'Submit anyway')),
          ),
        }, L('未作答的题目按错处理，确定现在交卷吗？', 'Unanswered items will be marked wrong. Submit now?'))
        : null,
    );
  }
  function requestRealSubmit() {
    if (!real || !real.sectionId) return;
    const found = ReadingRealSections().find((entry) => entry.section.id === real.sectionId);
    if (!found) return;
    const total = ReadingRealQuestionCount(found.section);
    const answered = Object.keys(real.answers || {}).filter((key) => real.answers[key]).length;
    if (answered < total) { setRealConfirm(true); return; }
    realSubmit();
  }
  function renderRealStudy() {
    if (!real || !real.sectionId) return null;
    const found = ReadingRealSections().find((entry) => entry.section.id === real.sectionId);
    if (!found) return null;
    const section = found.section;
    const words = realStudyWords || {};
    const wordList = Object.keys(words).map((key) => words[key]).sort((a, b) => a.word.localeCompare(b.word));
    const articleText = ReadingRealArticleText(section).trim();
    const plan = ReadingRealPlan(realHistory);
    const aiState = realAi && realAi.sectionId === section.id ? realAi : null;
    const nextTask = plan.careful && plan.careful.due
      ? plan.careful.item
      : (plan.matching && plan.matching.due ? plan.matching.item : null);
    return h('div', null,
      h(SectionHead, {
        first: true,
        title: L('精读全文', 'Intensive reading'),
        desc: `${found.paper.title} · ${ReadingRealSectionLabel(found)}`,
        right: h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-left', onClick: realStudyBack }, L('返回结果', 'Back')),
      }),
      h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap', marginBottom: 12 } },
        h(Pill, { tone: 'ok' }, L('① 做题', 'Step 1')),
        h(Pill, { tone: 'ok' }, L('② 核对', 'Step 2')),
        h(Pill, { tone: 'brand' }, L('③ 精读查词', 'Step 3')),
        h(Pill, null, L('④ 完成', 'Step 4')),
      ),
      h('div', { className: 'ec-reading-split' },
        h('div', { className: 'ec-reading-split-article' },
          h(Card, {
            title: L('文章原文', 'Passage'),
            subtitle: L('选中或双击单词 → 查词 → 加入生词本；系统会自动记录它所在的原句。', 'Select or double-click a word; its sentence is captured automatically.'),
          },
            articleText
              ? h(RichText, {
                text: articleText,
                lookupContext: articleText,
                onWordAdded: realStudyWordAdded,
                className: 'ec-reading-real-passage',
              })
              : h(Empty, { icon: 'reading', title: L('没有可精读的正文', 'No passage text') }),
          ),
          section.kind === 'cloze' && Array.isArray(section.wordBank)
            ? h(Card, { title: L('候选词库', 'Word bank'), subtitle: L('点击选中再查词，或直接划词。', 'Select a word to look it up.') },
              h('div', { className: 'ec-reading-cloze-bank' },
                section.wordBank.map((item) => h(Pill, { key: item.key }, `${item.key}. ${item.word}`))))
            : null,
        ),
        h('div', { className: 'ec-reading-split-side' },
          renderRealAiCard(aiState),
          h(Card, {
            title: L('本文生词', 'Words from this passage'),
            subtitle: `${wordList.length} ${L('个', 'words')} · ${L('已保存原句', 'sentences saved')}`,
            right: h(Btn, { variant: 'outline', size: 'sm', icon: 'book', onClick: () => props.go('vocabulary') }, L('去复习', 'Review')),
          },
            wordList.length
              ? h('div', null, wordList.map((item) => h('div', { key: item.word, className: 'ec-reading-word-item' },
                h('div', { className: 'ec-row-between', style: { gap: 8 } },
                  h('span', { className: 'ec-mono', style: { fontWeight: 640 } }, item.word),
                  h('span', { className: 'ec-tiny ec-faint' }, fmtDate(item.at, false)),
                ),
                item.context
                  ? h('div', { className: 'ec-small ec-muted', style: { marginTop: 4 } }, `“${item.context}”`)
                  : null,
              )))
              : h(Empty, {
                icon: 'search',
                title: L('还没有生词', 'No words yet'),
                desc: L('在左侧文章里划词/双击单词，加入生词本后会自动记录原句。', 'Select a word in the passage; the sentence is saved automatically.'),
              }),
          ),
          h('div', { className: 'ec-row', style: { gap: 8, marginTop: 12, flexWrap: 'wrap' } },
            h(Btn, { variant: 'primary', icon: 'check', onClick: realStudyFinish }, L('完成精读', 'Finish')),
            nextTask
              ? h(Btn, { variant: 'outline', icon: 'arrow-right', onClick: () => realStart(nextTask.section.id) },
                `${L('下一任务', 'Next')} · ${ReadingRealSectionLabel(nextTask)}`)
              : null,
          ),
          h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 8 } },
            L('完成精读后会记入「本周精读」，并回到结果页。', 'Finishing records it in this week\'s intensive reading and returns to the result.')),
        ),
      ),
    );
  }
  function renderRealResult() {
    const store = real || {};
    const result = store.result;
    const found = result ? ReadingRealSections().find((entry) => entry.section.id === result.sectionId) : null;
    if (!result || !found) {
      return h('div', null,
        h(SectionHead, { first: true, title: L('真题阅读结果', 'Real reading result'), desc: L('这次没有可显示的成绩。', 'No result to show for this attempt.') }),
        h(Btn, { variant: 'outline', icon: 'arrow-left', onClick: () => setReal(Object.assign({}, real || {}, { status: 'list', sectionId: null, answers: {}, startedAt: null, result: null, focusBlank: null })) }, L('返回真题列表', 'Back to list')),
      );
    }
    const section = found.section;
    const percent = Math.round(percentOf(result.correct, result.total || 1));
    const record = realHistory[section.id];
    const wordOf = (letter) => {
      const entry = (section.wordBank || []).find((item) => item.key === letter);
      return entry ? String(entry.word || letter) : letter;
    };
    const optionOf = (options, letter) => {
      const entry = (options || []).find((item) => item.key === letter);
      return entry ? `${letter}. ${entry.text}` : letter;
    };
    return h('div', null,
      h(SectionHead, {
        first: true,
        title: L('真题阅读结果', 'Real reading result'),
        desc: ReadingRealSectionLabel(found),
        right: h(Btn, {
          variant: 'ghost',
          size: 'sm',
          icon: 'arrow-left',
          onClick: () => setReal(Object.assign({}, store, { status: 'list', sectionId: null, answers: {}, result: null })),
        }, L('返回真题列表', 'Back')),
      }),
      h(Card, null,
        h('div', { className: 'ec-row-between', style: { gap: 12, flexWrap: 'wrap' } },
          h('div', null,
            h('div', { className: 'ec-small ec-muted' }, L('得分', 'Score')),
            h('div', { className: 'ec-row', style: { alignItems: 'baseline', gap: 6 } },
              h('span', { className: 'ec-mono', style: { fontSize: 28, fontWeight: 760 } }, ReadingRealScoreText(result.score)),
              h('span', { className: 'ec-small ec-muted' }, `/ ${ReadingRealScoreText(result.maxScore)}`),
            ),
          ),
          h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap' } },
            h(Pill, { tone: percent >= 60 ? 'ok' : 'warn' }, `${L('正确率', 'Accuracy')} ${percent}%`),
            h(Pill, null, `${result.correct}/${result.total}`),
            record ? h(Pill, { tone: 'ok' }, `${L('最佳', 'Best')} ${ReadingRealScoreText(record.best)}`) : null,
            result.seconds
              ? h(Pill, { tone: result.seconds <= ReadingRealTargetSeconds(section.kind) ? 'ok' : 'warn' },
                `${L('用时', 'Time')} ${fmtDuration(result.seconds)} · ${L('建议', 'target')} ${fmtDuration(ReadingRealTargetSeconds(section.kind))}`)
              : null,
            record && record.bestSeconds
              ? h(Pill, null, `${L('最快', 'Fastest')} ${fmtDuration(record.bestSeconds)}`)
              : null,
            ReadingRealReadMap()[section.id] ? h(Pill, null, L('已精读', 'Read')) : null,
          ),
        ),
        h(ProgressBar, { value: result.correct, total: result.total, tone: percent >= 60 ? 'ok' : 'warn' }),
      ),
      h('div', { className: 'ec-list', style: { gap: 8, marginTop: 12 } },
        result.details.map((detail) => h('div', {
          key: detail.key,
          className: 'ec-reading-detail',
          'data-correct': detail.correct ? 'true' : 'false',
        },
          h('div', { className: 'ec-row-between', style: { gap: 8 } },
            h('div', { className: 'ec-row', style: { gap: 6 } },
              h('span', { className: 'ec-small', style: { fontWeight: 620 } }, detail.label),
              h(Pill, { tone: detail.correct ? 'ok' : 'bad' }, detail.correct ? L('正确', 'Correct') : L('错误', 'Wrong')),
            ),
            h('div', { className: 'ec-tiny ec-muted' },
              `${L('你的答案', 'Your answer')} `,
              h('span', { className: 'ec-mono' }, detail.your || '—'),
              ' · ',
              `${L('正确答案', 'Answer')} `,
              h('span', { className: 'ec-mono' }, detail.answer || '—'),
            ),
          ),
          section.kind === 'cloze'
            ? h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 4 } },
              `${L('应填词', 'Word')}: ${wordOf(detail.answer)}`)
            : null,
          section.kind === 'matching'
            ? h('div', { className: 'ec-small ec-muted', style: { marginTop: 4 } }, String(detail.context || ''))
            : null,
          section.kind === 'careful'
            ? h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 4 } },
              `${L('正确答案', 'Answer')}: ${optionOf(detail.options, detail.answer)}`)
            : null,
        )),
      ),
      h('div', { className: 'ec-row', style: { gap: 8, marginTop: 12, flexWrap: 'wrap' } },
        h(Btn, { variant: 'primary', icon: 'search', onClick: () => realStudy(section.id) }, L('核对完成 · 精读全文', 'Check done · Intensive reading')),
        h(Btn, { variant: 'outline', icon: 'rotate', onClick: () => realStart(section.id) }, L('再做一次', 'Retry')),
        h(Btn, { variant: 'ghost', icon: 'reading', onClick: openRealList }, L('继续真题阅读', 'More')),
      ),
      h('div', { className: 'ec-small ec-muted', style: { marginTop: 8 } },
        L('精读时：划词/双击单词查词并加入生词本，原句会自动保存；复习卡里会带着这句语境出现。',
          'In intensive reading: select a word to look it up and add it; the sentence is saved and shown on review cards.')),
    );
  }
  if (real) {
    if (real.status === 'study') return renderRealStudy();
    if (real.status === 'result') return renderRealResult();
    if (real.status === 'running') return renderRealRunning();
    return renderRealList();
  }
  return renderRealEntry();
}

    // ===== views/40-writing.js ===============================================
function WritingView(props) {
  const profile = props.profile || {};
  const defaultMode = OutTrackMode(profile);
  const resumeLatest = React.useState(() => OutDraftResumeLatest('writing', ['ielts', 'cet6']))[0];
  const resumeSlot = (resumeLatest && resumeLatest.slot) || {};
  const resumeMode = (resumeLatest && resumeLatest.mode) || defaultMode;
  const initialTask = resumeMode === 'ielts'
    ? (resumeSlot.taskType === 'task1' ? 'task1' : 'task2')
    : 'essay';
  const [mode, setMode] = React.useState(resumeMode);
  const [taskType, setTaskType] = React.useState(initialTask);
  const [bankId, setBankId] = React.useState(resumeSlot.bankId || '');
  const [prompt, setPrompt] = React.useState(resumeSlot.prompt || '');
  const [promptCn, setPromptCn] = React.useState(resumeSlot.promptCn || '');
  const [essay, setEssay] = React.useState('');
  const [minutes, setMinutes] = React.useState(initialTask === 'task1' ? 20 : initialTask === 'task2' ? 40 : 30);
  const [busy, setBusy] = React.useState(false);
  const [attempt, setAttempt] = React.useState(null);
  const [historyKey, setHistoryKey] = React.useState(0);
  const timer = useTimer(minutes * 60);
  const bank = useAsync(() => api.get('/data/open-prompts?kind=writing'), []);
  const outFocus = useOutReviewFocus(attempt);
  /** 恢复草稿：回填正文，并把剩余时间扣掉离开期间走过的秒数（保持暂停）。 */
  function restoreDraft(saved) {
    const text = String((saved && saved.text) || '');
    if (text === '') return;
    const savedAt = Number(saved && saved.savedAt) || Date.now();
    const elapsed = Math.max(0, (Date.now() - savedAt) / 1000);
    const remaining = (Number(saved && saved.seconds) || 0) - elapsed;
    setEssay(text);
    timer.reset(Math.max(0, remaining));
  }
  const draft = useOutDraft({
    kind: 'writing',
    mode,
    promptId: bankId || OutDraftPromptId('', prompt),
    text: essay,
    seconds: timer.seconds,
    onRestore: restoreDraft,
    slot: { prompt, promptCn, bankId, taskType },
  });
  const words = OutWordCount(essay);
  const minWords = mode === 'ielts' ? (taskType === 'task1' ? 150 : 250) : 150;
  const maxWords = mode === 'ielts' ? 0 : 200;
  const targetBand = mode === 'ielts'
    ? roundHalf(clampNumber(Number(profile.ieltsTargetBand) || 6.5, 4, 9))
    : 'B';
  function changeMode(next) {
    const nextTask = next === 'ielts' ? 'task2' : 'essay';
    const nextMinutes = next === 'ielts' ? 40 : 30;
    setMode(next);
    setTaskType(nextTask);
    setMinutes(nextMinutes);
    timer.reset(nextMinutes * 60);
  }
  function changeTask(nextTask) {
    const nextMinutes = nextTask === 'task1' ? 20 : 40;
    setTaskType(nextTask);
    setMinutes(nextMinutes);
    timer.reset(nextMinutes * 60);
  }
  function applyPrompt(id) {
    setBankId(id);
    const items = bank.data && Array.isArray(bank.data.items) ? bank.data.items : [];
    const item = items.find((entry) => entry.id === id);
    if (!item) return;
    const nextMode = item.exam === 'ielts' ? 'ielts' : 'cet6';
    const nextTask = nextMode === 'ielts' ? (item.subtype === 'task1' ? 'task1' : 'task2') : 'essay';
    const nextMinutes = Number(item.minutes) || (nextMode === 'ielts' ? (nextTask === 'task1' ? 20 : 40) : 30);
    setMode(nextMode);
    setTaskType(nextTask);
    setMinutes(nextMinutes);
    timer.reset(nextMinutes * 60);
    setPrompt(item.prompt || '');
    setPromptCn(item.promptCn || '');
  }
  function toggleTimer() {
    if (timer.running) timer.stop();
    else timer.start();
  }
  function submit() {
    if (busy) return;
    const text = essay.trim();
    if (text === '') {
      toast(L('先写点什么再交卷', 'Write something first'), 'warn');
      return;
    }
    setBusy(true);
    const elapsedSec = timer.started ? Math.max(0, minutes * 60 - timer.seconds) : 0;
    api.post('/ai/writing', {
      mode,
      taskType: mode === 'ielts' ? taskType : 'essay',
      prompt: prompt.trim(),
      promptCn: promptCn.trim(),
      text,
      minutes,
      minWords,
      targetBand,
      elapsedSec,
    })
      .then((data) => {
        setAttempt(data && data.attempt ? data.attempt : null);
        setHistoryKey((value) => value + 1);
        draft.drop();
        toast(L('批改完成', 'Graded'), 'ok');
      })
      .catch((error) => toast(String(error && error.message ? error.message : error), 'error'))
      .finally(() => setBusy(false));
  }
  function renderConfig() {
    return h(Card, { title: L('题目与设置', 'Prompt & settings') },
      h('div', { className: 'ec-out-config' },
        h('div', { className: 'ec-out-config-row' },
          h('span', { className: 'ec-small', style: { fontWeight: 560 } }, L('评分标准', 'Standard')),
          h(Segmented, {
            options: [{ value: 'cet6', label: L('六级 15 分制', 'CET-6 / 15') }, { value: 'ielts', label: 'IELTS 9 分制' }],
            value: mode,
            onChange: changeMode,
          }),
          mode === 'ielts'
            ? h(Segmented, {
              options: [{ value: 'task1', label: 'Task 1' }, { value: 'task2', label: 'Task 2' }],
              value: taskType,
              onChange: changeTask,
              size: 'sm',
            })
            : null,
          mode === 'ielts'
            ? h(Pill, { tone: 'ok' }, L('目标 ' + targetBand, 'Target ' + targetBand))
            : null,
        ),
        h(OutputBankSelect, { bank, exam: mode, value: bankId, onChange: applyPrompt }),
        h('div', { className: 'ec-grid ec-grid-2' },
          h(Field, { label: L('英文题干', 'Question (English)') },
            h(Input, { value: prompt, onChange: setPrompt, placeholder: L('从上方真题题库选择，或粘贴任意真题题干', 'Pick a verified prompt above or paste your own') }),
          ),
          h(Field, { label: L('题干中文说明（可选）', 'Question notes (optional)') },
            h(Input, { value: promptCn, onChange: setPromptCn, placeholder: L('中文提示/翻译', 'Chinese notes') }),
          ),
        ),
        h('div', { className: 'ec-small ec-muted' },
          mode === 'ielts'
            ? L('Task 1 建议 20 分钟 / 至少 150 词；Task 2 建议 40 分钟 / 至少 250 词。评分会给出 TR、CC、LR、GRA 四维和离目标分差在哪。',
              'Task 1: 20 min / 150+ words. Task 2: 40 min / 250+ words. Scored on TR, CC, LR and GRA with a target gap.')
            : L('六级作文：30 分钟、150–200 词，15 分制；批改会给出内容/结构/语言三维分、逐句病句与升格表达。',
              'CET-6 essay: 30 minutes, 150–200 words, 15-point scale with content / organization / language dimensions.'),
        ),
      ),
    );
  }
  function renderEditor() {
    const overLimit = maxWords > 0 && words > maxWords;
    return h(Card, { title: L('作答', 'Your answer') },
      h('div', { className: 'ec-out-editor' },
        h('div', { className: 'ec-out-editor-top' },
          h(OutputTimer, { seconds: timer.seconds, running: timer.running, onToggle: toggleTimer, onReset: () => timer.reset(minutes * 60) }),
          h('div', { className: 'ec-row', style: { gap: 10, flexWrap: 'wrap', alignItems: 'center' } },
            h('span', { className: 'ec-out-counter', 'data-ok': words >= minWords && !overLimit ? 'true' : 'false' },
              words + ' ' + L('词', 'words') + ' · ' + L('建议 ≥ ' + minWords, 'min ' + minWords) + (maxWords > 0 ? ' · max ' + maxWords : '')),
            h(Btn, { size: 'sm', variant: 'ghost', icon: 'timer', onClick: () => { setMinutes(minutes); timer.reset(minutes * 60); } }, L('重置计时', 'Reset timer')),
          ),
        ),
        h(Textarea, {
          value: essay,
          onChange: setEssay,
          rows: 12,
          spellCheck: true,
          placeholder: mode === 'ielts'
            ? L('在这里写你的 IELTS 作文（英文）。交卷后 AI 按官方四维评分并逐句批改。', 'Write your IELTS essay here. The AI scores it on the four official criteria and fixes it sentence by sentence.')
            : L('在这里写你的六级作文（英文）。交卷后 AI 按 15 分制批改并给出升格表达。', 'Write your CET-6 essay here. The AI grades it on the 15-point scale and suggests upgrades.'),
        }),
        h(OutputDraftNote, {
          savedAt: draft.savedAt,
          restored: draft.restored,
          seconds: timer.seconds,
          onClear: draft.drop,
        }),
        h('div', { className: 'ec-row', style: { gap: 10, flexWrap: 'wrap' } },
          h(Btn, { variant: 'primary', icon: 'sparkles', disabled: busy, onClick: submit }, busy ? L('批改中…', 'Grading…') : L('交卷批改', 'Submit for grading')),
          h(Btn, { variant: 'ghost', icon: 'rotate', disabled: busy, onClick: () => { setEssay(''); setAttempt(null); } }, L('清空重写', 'Clear')),
          !props.ai || props.ai.available !== false
            ? null
            : h(Pill, { tone: 'warn' }, L('AI 未配置', 'AI off')),
        ),
        h(GradingHint, { active: busy, label: L('AI 正在按评分标准批改作文', 'AI is grading your essay') }),
        !props.ai || props.ai.available !== false
          ? null
          : h('div', { className: 'ec-small ec-muted' }, L('AI 未配置时无法批改：请在 DSH 设置里选择默认模型。', 'Select a default model in DSH settings to enable grading.')),
      ),
    );
  }
  function backToEditor() {
    setAttempt(null);
  }
  /** 对照复盘左栏：本次题目 + 我的原文（sticky，长文可滚动）。 */
  function renderReviewSource() {
    const source = attempt || {};
    const text = String(source.text || '');
    const words = Number(source.wordCount) || OutWordCount(text);
    const taskLabel = source.taskType === 'task1' ? 'Task 1' : source.taskType === 'task2' ? 'Task 2' : L('作文', 'Essay');
    return h('div', { className: 'ec-out-col ec-out-col-source' },
      h(Card, { title: L('本次题目', 'Prompt'), right: OutModeBadge(source) },
        source.prompt
          ? h('div', { className: 'ec-out-prompt' }, source.prompt)
          : h('div', { className: 'ec-small ec-muted' }, L('本次没有记录题目', 'No prompt was recorded')),
        source.promptCn ? h('div', { className: 'ec-out-prompt ec-out-prompt-cn' }, source.promptCn) : null,
        h('div', { className: 'ec-out-meta' },
          h(Pill, { tone: 'brand' }, taskLabel),
          source.minutes ? h('span', { className: 'ec-tiny ec-faint' }, source.minutes + ' ' + L('分钟', 'min')) : null,
        ),
      ),
      h(Card, {
        title: L('我的原文', 'Your answer'),
        subtitle: words + ' ' + L('词', 'words'),
        right: h(Btn, { size: 'sm', variant: 'outline', icon: 'pen', onClick: backToEditor }, L('返回作答', 'Edit again')),
      },
      h('div', { className: 'ec-out-attempt-text' }, text || L('（无原文记录）', '(no text recorded)'))),
    );
  }
  function renderReview() {
    return h('div', {
      className: 'ec-out-workbench ec-out-review',
      id: 'ec-out-review-writing',
      ref: outFocus.reviewRef,
    },
    renderReviewSource(),
    h('div', { className: 'ec-out-col ec-out-col-main' }, h(OutputFeedback, { attempt })),
    );
  }
  return h('div', { className: 'ec-out' },
    h('div', { className: 'ec-out-head' },
      h('div', { className: 'ec-out-eyebrow' }, h(Icon, { name: 'pen', size: 13 }), L('输出训练 · 写作', 'Output · Writing')),
      h('div', { className: 'ec-out-title' }, L('写作批改台', 'Writing grader')),
      h('div', { className: 'ec-out-sub' }, L('六级作文按 15 分制，雅思按 TR/CC/LR/GRA 四维 0–9 分；只收录可核验的真题题干，也可粘贴自备题目。', 'CET-6 on a 15-point scale, IELTS on TR/CC/LR/GRA bands 0–9; verified past prompts or your own.')),
    ),
    attempt
      ? renderReview()
      : h('div', { className: 'ec-out-workbench', ref: outFocus.workbenchRef },
        h('div', { className: 'ec-out-col ec-out-col-source' }, renderConfig()),
        h('div', { className: 'ec-out-col ec-out-col-main' }, renderEditor()),
      ),
    h(OutputHistoryPanel, {
      kind: 'writing',
      reloadKey: historyKey,
      onOpen: (item) => { setAttempt(item); timer.stop(); },
      onDeleted: (id) => setAttempt((current) => (current && current.id === id ? null : current)),
    }),
  );
}
CSS_CHUNKS.push(`
.ec-out-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
@media (max-width: 720px) { .ec-out-grid-2 { grid-template-columns: minmax(0, 1fr); } }
`);

    // ===== views/50-translation.js ===========================================
function TranslationView(props) {
  const resume = React.useState(() => OutDraftResume('translation', 'cet6'))[0];
  const resumeSlot = (resume && resume.slot) || {};
  const [bankId, setBankId] = React.useState(resumeSlot.bankId || '');
  const [sourceCn, setSourceCn] = React.useState(resumeSlot.sourceCn || '');
  const [referenceEn, setReferenceEn] = React.useState(resumeSlot.referenceEn || '');
  const [candidate, setCandidate] = React.useState('');
  const [minutes, setMinutes] = React.useState(30);
  const [busy, setBusy] = React.useState(false);
  const [attempt, setAttempt] = React.useState(null);
  const [historyKey, setHistoryKey] = React.useState(0);
  const [showReference, setShowReference] = React.useState(Boolean(resumeSlot.referenceEn));
  const timer = useTimer(30 * 60);
  const bank = useAsync(() => api.get('/data/open-prompts?kind=translation'), []);
  const outFocus = useOutReviewFocus(attempt);
  /** 恢复草稿：只回填译文与剩余时间；中文原文/参考译文由「上次槽位」在初始化时还原。 */
  function restoreDraft(saved) {
    const text = String((saved && saved.text) || '');
    if (text === '') return;
    const savedAt = Number(saved && saved.savedAt) || Date.now();
    const elapsed = Math.max(0, (Date.now() - savedAt) / 1000);
    const remaining = (Number(saved && saved.seconds) || 0) - elapsed;
    setCandidate(text);
    timer.reset(Math.max(0, remaining));
  }
  const draft = useOutDraft({
    kind: 'translation',
    mode: 'cet6',
    promptId: OutDraftPromptId('', sourceCn),
    text: candidate,
    seconds: timer.seconds,
    onRestore: restoreDraft,
    slot: { sourceCn, referenceEn, bankId },
  });
  const words = OutWordCount(candidate);
  const sourceWords = String(sourceCn || '').replace(/\s+/g, '').length;
  function applyPrompt(id) {
    setBankId(id);
    const items = bank.data && Array.isArray(bank.data.items) ? bank.data.items : [];
    const item = items.find((entry) => entry.id === id);
    if (!item) return;
    const nextMinutes = Number(item.minutes) || 30;
    setSourceCn(item.sourceCn || '');
    setReferenceEn(item.referenceEn || '');
    setMinutes(nextMinutes);
    setShowReference(Boolean(item.referenceEn));
    timer.reset(nextMinutes * 60);
  }
  function toggleTimer() {
    if (timer.running) timer.stop();
    else timer.start();
  }
  function submit() {
    if (busy) return;
    if (sourceCn.trim() === '') {
      toast(L('先填中文原文（可从题库选，也可粘贴）', 'Add the Chinese source first'), 'warn');
      return;
    }
    if (candidate.trim() === '') {
      toast(L('先写译文再交卷', 'Write your translation first'), 'warn');
      return;
    }
    setBusy(true);
    const elapsedSec = timer.started ? Math.max(0, minutes * 60 - timer.seconds) : 0;
    api.post('/ai/translation', {
      sourceCn: sourceCn.trim(),
      referenceEn: showReference ? referenceEn.trim() : '',
      text: candidate.trim(),
      minutes,
      elapsedSec,
    })
      .then((data) => {
        setAttempt(data && data.attempt ? data.attempt : null);
        setHistoryKey((value) => value + 1);
        draft.drop();
        toast(L('批改完成', 'Graded'), 'ok');
      })
      .catch((error) => toast(String(error && error.message ? error.message : error), 'error'))
      .finally(() => setBusy(false));
  }
  function renderConfig() {
    return h(Card, { title: L('原文与参考译文', 'Source & reference') },
      h('div', { className: 'ec-out-config' },
        h('div', { className: 'ec-out-config-row' },
          h('span', { className: 'ec-small', style: { fontWeight: 560 } }, L('评分标准', 'Standard')),
          h(Pill, { tone: 'ok' }, L('六级 15 分制', 'CET-6 / 15')),
          h(Pill, { tone: 'brand' }, L('30 分钟', '30 min')),
        ),
        h(OutputBankSelect, { bank, exam: 'cet6', value: bankId, onChange: applyPrompt }),
        h(Field, { label: L('中文原文（必填）', 'Chinese source (required)') },
          h(Textarea, {
            value: sourceCn,
            onChange: setSourceCn,
            rows: 5,
            placeholder: L('从上方题库选真题段落，或粘贴任意汉译英段落', 'Pick a verified paragraph above or paste your own'),
          }),
        ),
        h('div', { className: 'ec-out-config-row' },
          h(Btn, { size: 'sm', variant: showReference ? 'outline' : 'ghost', icon: 'eye', onClick: () => setShowReference((value) => !value) },
            showReference ? L('隐藏参考译文', 'Hide reference') : L('有参考译文？点此录入', 'Have a reference? Add it')),
          showReference
            ? h('span', { className: 'ec-tiny ec-faint' }, L('参考译文只用于对比，不作为评分依据。', 'The reference only informs the comparison.'))
            : null,
        ),
        showReference
          ? h(Field, { label: L('参考译文（可选）', 'Reference translation (optional)') },
            h(Textarea, { value: referenceEn, onChange: setReferenceEn, rows: 4, placeholder: L('可选：粘贴参考译文', 'Optional reference translation') }))
          : null,
        h('div', { className: 'ec-small ec-muted' },
          L('六级翻译：30 分钟、约 15 分制；批改会逐句引用你的译文，给出 suggested 译法与中文原因，并对比参考译文。',
            'CET-6 translation: 30 minutes, 15-point scale; sentence-level fixes plus a reference comparison.'),
        ),
      ),
    );
  }
  function renderEditor() {
    return h(Card, { title: L('作答', 'Your answer') },
      h('div', { className: 'ec-out-editor' },
        h('div', { className: 'ec-out-editor-top' },
          h(OutputTimer, { seconds: timer.seconds, running: timer.running, onToggle: toggleTimer, onReset: () => timer.reset(minutes * 60) }),
          h('span', { className: 'ec-out-counter' },
            words + ' ' + L('词', 'words') + ' · ' + L('原文 ' + sourceWords + ' 字', 'source ' + sourceWords + ' chars')),
        ),
        h(Textarea, {
          value: candidate,
          onChange: setCandidate,
          rows: 10,
          spellCheck: true,
          placeholder: L('在这里写你的英文译文。交卷后 AI 逐句批改并给出更好表达。', 'Write your English translation here.'),
        }),
        h(OutputDraftNote, {
          savedAt: draft.savedAt,
          restored: draft.restored,
          seconds: timer.seconds,
          onClear: draft.drop,
        }),
        h('div', { className: 'ec-row', style: { gap: 10, flexWrap: 'wrap' } },
          h(Btn, { variant: 'primary', icon: 'sparkles', disabled: busy, onClick: submit }, busy ? L('批改中…', 'Grading…') : L('交卷批改', 'Submit for grading')),
          h(Btn, { variant: 'ghost', icon: 'rotate', disabled: busy, onClick: () => { setCandidate(''); setAttempt(null); } }, L('清空重写', 'Clear')),
        ),
        h(GradingHint, { active: busy, label: L('AI 正在按六级翻译标准批改', 'AI is grading your translation') }),
      ),
    );
  }
  function backToEditor() {
    setAttempt(null);
  }
  /** 对照复盘左栏：中文原文（+ 参考译文）与我的译文，sticky。 */
  function renderReviewSource() {
    const source = attempt || {};
    const text = String(source.candidateEn || '');
    const words = OutWordCount(text);
    return h('div', { className: 'ec-out-col ec-out-col-source' },
      h(Card, { title: L('中文原文', 'Chinese source'), right: OutModeBadge(source) },
        source.sourceCn
          ? h('div', { className: 'ec-out-prompt' }, source.sourceCn)
          : h('div', { className: 'ec-small ec-muted' }, L('本次没有记录原文', 'No source was recorded')),
        source.referenceEn
          ? h('div', { className: 'ec-out-source-ref' },
            h('div', { className: 'ec-tiny ec-faint' }, L('参考译文', 'Reference')),
            h('div', { className: 'ec-out-prompt ec-out-prompt-cn' }, source.referenceEn))
          : null,
      ),
      h(Card, {
        title: L('我的译文', 'Your translation'),
        subtitle: words + ' ' + L('词', 'words'),
        right: h(Btn, { size: 'sm', variant: 'outline', icon: 'pen', onClick: backToEditor }, L('返回作答', 'Edit again')),
      },
      h('div', { className: 'ec-out-attempt-text' }, text || L('（无译文记录）', '(no text recorded)'))),
    );
  }
  function renderReview() {
    return h('div', {
      className: 'ec-out-workbench ec-out-review',
      id: 'ec-out-review-translation',
      ref: outFocus.reviewRef,
    },
    renderReviewSource(),
    h('div', { className: 'ec-out-col ec-out-col-main' }, h(OutputFeedback, { attempt })),
    );
  }
  return h('div', { className: 'ec-out' },
    h('div', { className: 'ec-out-head' },
      h('div', { className: 'ec-out-eyebrow' }, h(Icon, { name: 'languages', size: 13 }), L('输出训练 · 翻译', 'Output · Translation')),
      h('div', { className: 'ec-out-title' }, L('汉译英批改台', 'Translation grader')),
      h('div', { className: 'ec-out-sub' }, L('六级汉译英 15 分制；按句给出更好译法与中文原因，避免只给一个分数。', 'CET-6 Chinese→English, 15-point scale, with sentence-level fixes and reasons.')),
    ),
    attempt
      ? renderReview()
      : h('div', { className: 'ec-out-workbench', ref: outFocus.workbenchRef },
        h('div', { className: 'ec-out-col ec-out-col-source' }, renderConfig()),
        h('div', { className: 'ec-out-col ec-out-col-main' }, renderEditor()),
      ),
    h(OutputHistoryPanel, {
      kind: 'translation',
      reloadKey: historyKey,
      onOpen: (item) => { setAttempt(item); timer.stop(); },
      onDeleted: (id) => setAttempt((current) => (current && current.id === id ? null : current)),
    }),
  );
}

    // ===== views/60-speaking.js ==============================================
function SpeakingView(props) {
  const profile = props.profile || {};
  const defaultMode = OutTrackMode(profile);
  const resumeLatest = React.useState(() => OutDraftResumeLatest('speaking', ['cet6', 'ielts']))[0];
  const resumeSlot = (resumeLatest && resumeLatest.slot) || {};
  const resumeMode = (resumeLatest && resumeLatest.mode) || defaultMode;
  const resumePart = ['part1', 'part2', 'part3'].indexOf(resumeLatest && resumeLatest.part) >= 0
    ? resumeLatest.part
    : '';
  const initialPart = resumeMode === 'ielts' ? (resumePart || 'part2') : 'cet';
  const [mode, setMode] = React.useState(resumeMode);
  const [part, setPart] = React.useState(initialPart);
  const [bankId, setBankId] = React.useState(resumeSlot.bankId || '');
  const [prompt, setPrompt] = React.useState(resumeSlot.prompt || '');
  const [transcript, setTranscript] = React.useState('');
  const [interim, setInterim] = React.useState('');
  const [listening, setListening] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [attempt, setAttempt] = React.useState(null);
  const [historyKey, setHistoryKey] = React.useState(0);
  const recognitionRef = React.useRef(null);
  const speakSeconds = mode === 'ielts' ? (part === 'part2' ? 120 : part === 'part3' ? 300 : 240) : 180;
  const prepTimer = useTimer(60);
  const speakTimer = useTimer(speakSeconds);
  const bank = useAsync(() => api.get('/data/open-prompts?kind=speaking'), []);
  const outFocus = useOutReviewFocus(attempt);
  /**
   * 恢复草稿：回填转写稿与「作答」计时；Part 2 的 1 分钟准备计时不恢复，
   * 恢复后一律暂停，要不要继续说交给学习者决定。
   */
  function restoreDraft(saved) {
    const text = String((saved && saved.text) || '');
    if (text === '') return;
    const savedAt = Number(saved && saved.savedAt) || Date.now();
    const elapsed = Math.max(0, (Date.now() - savedAt) / 1000);
    const remaining = (Number(saved && saved.seconds) || 0) - elapsed;
    setTranscript(text);
    speakTimer.reset(Math.max(0, remaining));
  }
  const draft = useOutDraft({
    kind: 'speaking',
    mode,
    part,
    promptId: OutDraftPromptId('', prompt),
    text: transcript,
    seconds: speakTimer.seconds,
    onRestore: restoreDraft,
    slot: { prompt, bankId, part },
  });
  const words = OutWordCount(transcript);
  const targetBand = roundHalf(clampNumber(Number(profile.ieltsTargetBand) || 6.5, 4, 9));
  function stopRecognition() {
    const handle = recognitionRef.current;
    if (handle) handle.stop();
    recognitionRef.current = null;
    setListening(false);
    setInterim('');
  }
  function changeMode(next) {
    stopRecognition();
    const nextPart = next === 'ielts' ? 'part2' : 'cet';
    setMode(next);
    setPart(nextPart);
    setBankId('');
    prepTimer.reset(60);
    speakTimer.reset(next === 'ielts' ? 120 : 180);
  }
  function changePart(next) {
    stopRecognition();
    setPart(next);
    prepTimer.reset(60);
    speakTimer.reset(next === 'part2' ? 120 : next === 'part3' ? 300 : 240);
  }
  function applyPrompt(id) {
    setBankId(id);
    const items = bank.data && Array.isArray(bank.data.items) ? bank.data.items : [];
    const item = items.find((entry) => entry.id === id);
    if (!item) return;
    const nextMode = item.exam === 'ielts' ? 'ielts' : 'cet6';
    const nextPart = ['part1', 'part2', 'part3'].includes(item.subtype) ? item.subtype : (nextMode === 'ielts' ? 'part2' : 'cet');
    setMode(nextMode);
    setPart(nextPart);
    setPrompt(item.prompt || '');
    prepTimer.reset(60);
    speakTimer.reset(nextPart === 'part2' ? 120 : nextPart === 'part3' ? 300 : 240);
  }
  function readPrompt() {
    const text = prompt.trim();
    if (text === '') {
      toast(L('先选或粘贴口语题目', 'Pick or paste a topic first'), 'warn');
      return;
    }
    Speech.speak(text, { rate: 0.92, lang: 'en-US' });
  }
  function toggleRecognition() {
    if (listening) {
      stopRecognition();
      return;
    }
    if (!Speech.recognitionSupported()) {
      toast(L('当前浏览器不支持语音转写，请直接输入转写稿', 'Speech recognition is unavailable here — type the transcript'), 'warn');
      return;
    }
    if (speakTimer.running === false && speakTimer.started === false) speakTimer.start();
    const handle = Speech.startRecognition({
      lang: 'en-US',
      interim: true,
      continuous: true,
      onTranscript: (result) => {
        if (result.final) {
          const finalText = String(result.final || '').trim();
          if (finalText !== '') setTranscript((previous) => (previous ? previous + ' ' + finalText : finalText));
        }
        setInterim(result.interim || '');
      },
      onDone: () => {
        recognitionRef.current = null;
        setListening(false);
        setInterim('');
      },
      onError: (code) => {
        recognitionRef.current = null;
        setListening(false);
        setInterim('');
        toast(L('语音转写出错：' + code, 'Recognition error: ' + code), 'warn');
      },
    });
    if (handle) {
      recognitionRef.current = handle;
      setListening(true);
    }
  }
  function submit() {
    if (busy) return;
    const text = transcript.trim();
    if (text === '') {
      toast(L('先输入（或转写）你的口语作答', 'Add your spoken answer first'), 'warn');
      return;
    }
    setBusy(true);
    const durationSec = speakTimer.started ? Math.max(0, speakSeconds - speakTimer.seconds) : 0;
    api.post('/ai/speaking', {
      mode,
      part: mode === 'ielts' ? part : 'cet',
      prompt: prompt.trim(),
      transcript: text,
      minutes: Math.max(1, Math.round(speakSeconds / 60)),
      durationSec,
    })
      .then((data) => {
        stopRecognition();
        setAttempt(data && data.attempt ? data.attempt : null);
        setHistoryKey((value) => value + 1);
        draft.drop();
        toast(L('批改完成', 'Graded'), 'ok');
      })
      .catch((error) => toast(String(error && error.message ? error.message : error), 'error'))
      .finally(() => setBusy(false));
  }
  function renderConfig() {
    return h(Card, { title: L('题目与设置', 'Topic & settings') },
      h('div', { className: 'ec-out-config' },
        h('div', { className: 'ec-out-config-row' },
          h('span', { className: 'ec-small', style: { fontWeight: 560 } }, L('评分标准', 'Standard')),
          h(Segmented, {
            options: [{ value: 'cet6', label: L('六级 15 分制', 'CET-6 / 15') }, { value: 'ielts', label: 'IELTS 9 分制' }],
            value: mode,
            onChange: changeMode,
          }),
          mode === 'ielts'
            ? h(Segmented, {
              options: [{ value: 'part1', label: 'Part 1' }, { value: 'part2', label: 'Part 2' }, { value: 'part3', label: 'Part 3' }],
              value: part,
              onChange: changePart,
              size: 'sm',
            })
            : null,
          mode === 'ielts' ? h(Pill, { tone: 'ok' }, L('目标 ' + targetBand, 'Target ' + targetBand)) : null,
        ),
        h(OutputBankSelect, { bank, exam: mode, value: bankId, onChange: applyPrompt }),
        h(Field, { label: L('口语题目', 'Speaking topic') },
          h(Textarea, {
            value: prompt,
            onChange: setPrompt,
            rows: 3,
            placeholder: mode === 'ielts'
              ? L('如：Describe a place you like to visit.（可选 Part 2 话题卡）', 'e.g. Describe a place you like to visit.')
              : L('粘贴任意六级口语话题，或自己拟定题目', 'Paste any CET-6 speaking topic or write your own'),
          }),
        ),
        h('div', { className: 'ec-out-config-row' },
          h(Btn, { size: 'sm', variant: 'ghost', icon: 'volume', onClick: readPrompt }, L('朗读题目', 'Read topic')),
          h('span', { className: 'ec-tiny ec-faint' }, L('用浏览器朗读题目，方便跟读', 'Read the topic aloud in your browser')),
        ),
        h('div', { className: 'ec-small ec-muted' },
          mode === 'ielts'
            ? L('雅思口语按 FC、LR、GRA、P 四维评分；P（发音）只能依据转写稿推断，AI 会在总评里说明。Part 2 建议先准备 1 分钟、再连续说 2 分钟。',
              'IELTS speaking uses FC, LR, GRA and P; pronunciation is inferred from the transcript only. Part 2: 1 min prep, 2 min talk.')
            : L('六级口语按流利度、发音、词汇、语法四维评分；可先用语音转写，也可以直接打字。',
              'CET-6 speaking uses fluency, pronunciation, vocabulary and grammar; dictate or type.'),
        ),
      ),
    );
  }
  function renderTimer() {
    return h(Card, { title: L('计时器', 'Timer') },
      h('div', { className: 'ec-out-config-row', style: { alignItems: 'center' } },
        mode === 'ielts' && part === 'part2'
          ? h('div', { className: 'ec-row', style: { gap: 8, alignItems: 'center' } },
            h('span', { className: 'ec-small ec-muted' }, L('准备', 'Prep')),
            h(OutputTimer, {
              seconds: prepTimer.seconds,
              running: prepTimer.running,
              onToggle: () => (prepTimer.running ? prepTimer.stop() : prepTimer.start()),
              onReset: () => prepTimer.reset(60),
            }),
          )
          : null,
        h('div', { className: 'ec-row', style: { gap: 8, alignItems: 'center' } },
          h('span', { className: 'ec-small ec-muted' }, L('作答', 'Talk')),
          h(OutputTimer, {
            seconds: speakTimer.seconds,
            running: speakTimer.running,
            onToggle: () => (speakTimer.running ? speakTimer.stop() : speakTimer.start()),
            onReset: () => speakTimer.reset(speakSeconds),
          }),
          h('span', { className: 'ec-out-counter' }, L('目标时长约 ' + Math.round(speakSeconds / 60) + ' 分钟', 'about ' + Math.round(speakSeconds / 60) + ' min')),
        ),
      ),
    );
  }
  function renderTranscript() {
    return h(Card, { title: L('作答转写', 'Transcript') },
      h('div', { className: 'ec-out-editor' },
        h('div', { className: 'ec-out-config-row' },
          h(Btn, { size: 'sm', variant: listening ? 'danger' : 'outline', icon: listening ? 'pause' : 'mic', onClick: toggleRecognition },
            listening ? L('停止转写', 'Stop dictation') : L('开始语音转写', 'Start dictation')),
          Speech.recognitionSupported()
            ? null
            : h('span', { className: 'ec-tiny ec-faint' }, L('当前浏览器不支持语音识别，可直接打字。', 'No speech recognition — type instead.')),
          h('span', { className: 'ec-out-counter' }, words + ' ' + L('词', 'words')),
        ),
        h(Textarea, {
          value: transcript,
          onChange: setTranscript,
          rows: 8,
          placeholder: L('粘贴或输入你的口语转写稿；也可以点“开始语音转写”边说边识别。', 'Type or paste your spoken answer, or dictate it live.'),
        }),
        interim
          ? h('div', { className: 'ec-small ec-muted' }, L('识别中：', 'Listening: ') + interim)
          : null,
        h(OutputDraftNote, {
          savedAt: draft.savedAt,
          restored: draft.restored,
          seconds: speakTimer.seconds,
          onClear: draft.drop,
        }),
        h('div', { className: 'ec-row', style: { gap: 10, flexWrap: 'wrap' } },
          h(Btn, { variant: 'primary', icon: 'sparkles', disabled: busy, onClick: submit }, busy ? L('批改中…', 'Grading…') : L('交卷批改', 'Submit for grading')),
          h(Btn, { variant: 'ghost', icon: 'rotate', disabled: busy, onClick: () => { setTranscript(''); setAttempt(null); } }, L('清空重来', 'Clear')),
        ),
        h(GradingHint, { active: busy, label: L('AI 正在按口语评分标准批改转写稿', 'AI is grading your transcript') }),
      ),
    );
  }
  function backToEditor() {
    stopRecognition();
    setAttempt(null);
  }
  /** 对照复盘左栏：本次题目与我的转写稿，sticky。 */
  function renderReviewSource() {
    const source = attempt || {};
    const text = String(source.transcript || '');
    const words = OutWordCount(text);
    const partLabel = source.mode === 'ielts'
      ? String(source.part || 'part2').replace('part', 'Part ')
      : L('六级口语', 'CET-6 speaking');
    return h('div', { className: 'ec-out-col ec-out-col-source' },
      h(Card, { title: L('本次题目', 'Prompt'), right: OutModeBadge(source) },
        source.prompt
          ? h('div', { className: 'ec-out-prompt' }, source.prompt)
          : h('div', { className: 'ec-small ec-muted' }, L('本次没有记录题目', 'No prompt was recorded')),
        h('div', { className: 'ec-out-meta' },
          h(Pill, { tone: 'brand' }, partLabel),
          source.minutes ? h('span', { className: 'ec-tiny ec-faint' }, source.minutes + ' ' + L('分钟', 'min')) : null,
        ),
      ),
      h(Card, {
        title: L('我的转写', 'Your transcript'),
        subtitle: words + ' ' + L('词', 'words'),
        right: h(Btn, { size: 'sm', variant: 'outline', icon: 'pen', onClick: backToEditor }, L('返回作答', 'Edit again')),
      },
      h('div', { className: 'ec-out-attempt-text' }, text || L('（无转写记录）', '(no transcript recorded)'))),
    );
  }
  function renderReview() {
    return h('div', {
      className: 'ec-out-workbench ec-out-review',
      id: 'ec-out-review-speaking',
      ref: outFocus.reviewRef,
    },
    renderReviewSource(),
    h('div', { className: 'ec-out-col ec-out-col-main' }, h(OutputFeedback, { attempt })),
    );
  }
  return h('div', { className: 'ec-out' },
    h('div', { className: 'ec-out-head' },
      h('div', { className: 'ec-out-eyebrow' }, h(Icon, { name: 'mic', size: 13 }), L('输出训练 · 口语', 'Output · Speaking')),
      h('div', { className: 'ec-out-title' }, L('口语模拟与批改', 'Speaking studio')),
      h('div', { className: 'ec-out-sub' }, L('六级口语按 15 分制，雅思按 FC/LR/GRA/P 四维；支持浏览器语音转写，也可手输转写稿。', 'CET-6 / IELTS speaking, dictate live or paste a transcript.')),
    ),
    attempt
      ? renderReview()
      : h('div', { className: 'ec-out-workbench', ref: outFocus.workbenchRef },
        h('div', { className: 'ec-out-col ec-out-col-source' }, renderConfig()),
        h('div', { className: 'ec-out-col ec-out-col-main' }, renderTimer(), renderTranscript()),
      ),
    h(OutputHistoryPanel, {
      kind: 'speaking',
      reloadKey: historyKey,
      onOpen: (item) => { setAttempt(item); stopRecognition(); },
      onDeleted: (id) => setAttempt((current) => (current && current.id === id ? null : current)),
    }),
  );
}

    // ===== views/65-shadowing.js =============================================
const SHADOWING_SCRIPT_ID = 'stocks-gambling-v3';
let SHADOWING_ACTIVE_ID = SHADOWING_SCRIPT_ID;
const SHADOWING_RATE_KEY = 'shadowing-rate';
const SHADOWING_SHOW_ZH_KEY = 'shadowing-show-zh';
let SHADOWING_SCRIPT = { sections: [], counts: {} };
let SHADOWING_SECTION_META = [];
let SHADOWING_UNITS = [];
let SHADOWING_READY = false;
/** Build the per-sentence index from the Host payload (once). */
function ShadowingPrepare(script, scriptId) {
  if (!script || !Array.isArray(script.sections)) return false;
  SHADOWING_ACTIVE_ID = String(scriptId || (script && script.id) || SHADOWING_SCRIPT_ID);
  SHADOWING_SCRIPT = script;
  SHADOWING_SECTION_META = script.sections.map(function mapSection(section, sectionIndex) {
    return {
      id: section.id,
      title: section.title,
      time: section.time || '',
      index: sectionIndex,
      total: section.sentences.length,
    };
  });
  SHADOWING_UNITS = [];
  script.sections.forEach(function flattenSection(section, sectionIndex) {
    (section.sentences || []).forEach(function flattenSentence(sentence, sentenceIndex) {
      SHADOWING_UNITS.push({
        id: sentence.id,
        en: sentence.en,
        zh: sentence.zh || '',
        zhAll: sentence.zhAll || '',
        zhShared: sentence.zhShared === true,
        notes: sentence.notes || [],
        cues: sentence.cues || [],
        words: sentence.words || String(sentence.en || '').split(/\s+/).filter(Boolean).length,
        estimatedSeconds: sentence.estimatedSeconds || 0,
        sectionId: section.id,
        sectionTitle: section.title,
        sectionTime: section.time || '',
        sectionIndex,
        indexInSection: sentenceIndex,
        sectionTotal: (section.sentences || []).length,
      });
    });
  });
  SHADOWING_UNITS.forEach(function attachNav(unit, index) {
    unit.number = index + 1;
    unit.prevId = index > 0 ? SHADOWING_UNITS[index - 1].id : '';
    unit.nextId = index < SHADOWING_UNITS.length - 1 ? SHADOWING_UNITS[index + 1].id : '';
  });
  SHADOWING_READY = true;
  return true;
}
/** 把用户导入的自定义素材转成与内置稿相同的 sections 结构（无预生成音频 → TTS）。 */
function ShadowingCustomScript(item) {
  const sentences = (Array.isArray(item && item.sentences) ? item.sentences : []).map(function mapSentence(sentence, index) {
    const en = String((sentence && sentence.en) || '');
    const words = en.split(/\s+/).filter(Boolean).length;
    return {
      id: String(item.id) + '-s' + (index + 1),
      en,
      zh: String((sentence && sentence.zh) || ''),
      words,
      estimatedSeconds: Math.max(2, Math.round(words / 2.5)),
    };
  });
  return {
    id: String(item && item.id ? item.id : 'custom'),
    sections: [{ id: String(item && item.id ? item.id : 'custom') + '-sec1', title: String((item && item.title) || '自定义跟读'), sentences }],
    counts: { sentences: sentences.length, estimatedMinutes: Math.max(1, Math.round(sentences.length * 0.25)) },
  };
}
function ShadowingUnitOf(id) {
  return SHADOWING_UNITS.find(function findUnit(unit) {
    return unit.id === id;
  }) || null;
}
function ShadowingSectionOfId(sectionId) {
  return SHADOWING_SECTION_META.find(function findMeta(meta) {
    return meta.id === sectionId;
  }) || null;
}
function ShadowingDoneRead() {
  const raw = RealPracticeShadowingDone(SHADOWING_ACTIVE_ID);
  const set = new Set();
  raw.forEach(function keep(id) {
    if (SHADOWING_UNITS.some(function has(unit) { return unit.id === id; })) set.add(id);
  });
  return set;
}
function ShadowingDoneWrite(set) {
  const known = RealPracticeShadowingDone(SHADOWING_ACTIVE_ID);
  const add = Array.from(set).filter(function isNew(id) { return !known.has(id); });
  if (add.length === 0) return;
  const seconds = add.reduce(function sumSeconds(id) {
    const unit = SHADOWING_UNITS.find(function findUnit(item) { return item.id === id; });
    return sum + Math.max(4, Math.round((unit ? unit.words : 8) * 0.6));
  }, 0);
  RealPracticeSaveShadowing({ scriptId: SHADOWING_ACTIVE_ID, add, seconds })
    .catch(function ignoreSaveError() {});
}
function ShadowingNormalizeTokens(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}
/** Word-level LCS ratio between the target sentence and the ASR transcript. */
function ShadowingTranscriptionScore(target, recognized) {
  const targetTokens = ShadowingNormalizeTokens(target);
  const heardTokens = ShadowingNormalizeTokens(recognized);
  if (targetTokens.length === 0 || heardTokens.length === 0) return null;
  const rows = targetTokens.length + 1;
  const cols = heardTokens.length + 1;
  const table = new Array(rows);
  for (let row = 0; row < rows; row += 1) {
    table[row] = new Array(cols).fill(0);
  }
  for (let row = 1; row < rows; row += 1) {
    for (let col = 1; col < cols; col += 1) {
      table[row][col] =
        targetTokens[row - 1] === heardTokens[col - 1]
          ? table[row - 1][col - 1] + 1
          : Math.max(table[row - 1][col], table[row][col - 1]);
    }
  }
  const correct = table[rows - 1][cols - 1];
  const denominator = Math.max(targetTokens.length, heardTokens.length);
  return Math.round((correct / denominator) * 100);
}
function ShadowingDurationLabel(totalSeconds) {
  const value = Math.max(0, Math.round(Number(totalSeconds) || 0));
  if (value < 60) return value + ' 秒';
  const minutes = Math.floor(value / 60);
  const seconds = value % 60;
  return minutes + ' 分 ' + pad2(seconds) + ' 秒';
}
function ShadowingWordsLabel(words) {
  const value = Number(words) || 0;
  return value + ' 词';
}
const SHADOWING_AUDIO_MEDIA_BASE = API_BASE + '/media/listening/';
/** URLs of the pre-generated standard-pronunciation MP3s for a sentence, or null. */
function ShadowingLocalAudioUrls(unitId) {
  try {
    const audio = RealDataGet('shadowingAudio');
    if (!audio || !audio.units) return null;
    const entry = audio.units[unitId];
    if (!entry || !Array.isArray(entry.parts) || entry.parts.length === 0) return null;
    return entry.parts.map(function toAudioUrl(part) {
      return SHADOWING_AUDIO_MEDIA_BASE + encodeURIComponent(String(part));
    });
  } catch (error) {
    return null;
  }
}
function ShadowingView(props) {
  const { toast, L, settings } = props;
  const api = props.api;
  useLocaleRevision(props.locale);
  const customRequest = useAsync(
    () => (api && typeof api.get === 'function' ? api.get('/shadowing/custom') : Promise.resolve(null)),
    [],
  );
  const [activeScript, setActiveScript] = React.useState(SHADOWING_ACTIVE_ID);
  const [importTitle, setImportTitle] = React.useState('');
  const [importText, setImportText] = React.useState('');
  const [importing, setImporting] = React.useState(false);
  const [currentId, setCurrentId] = React.useState(SHADOWING_UNITS.length > 0 ? SHADOWING_UNITS[0].id : '');
  const [done, setDone] = React.useState(ShadowingDoneRead);
  const [rate, setRate] = React.useState(function initialRate() {
    const saved = Number(readLocal(SHADOWING_RATE_KEY, 1));
    return saved === 0.8 ? 0.8 : 1;
  });
  const [showZh, setShowZh] = React.useState(function initialZh() {
    return readLocal(SHADOWING_SHOW_ZH_KEY, true) !== false;
  });
  const [expandedSectionId, setExpandedSectionId] = React.useState(function initialExpanded() {
    return SHADOWING_SECTION_META.length > 0 ? SHADOWING_SECTION_META[0].id : '';
  });
  const [speaking, setSpeaking] = React.useState(false);
  const [recording, setRecording] = React.useState(false);
  const [recordingSeconds, setRecordingSeconds] = React.useState(0);
  const [playingMine, setPlayingMine] = React.useState(false);
  const [recognitionActive, setRecognitionActive] = React.useState(false);
  const [clips, setClips] = React.useState({});
  const [message, setMessage] = React.useState('');
  const scriptRequest = useRealData('shadowing');
  const [ready, setReady] = React.useState(SHADOWING_READY);
  useRealData('shadowingAudio');
  React.useEffect(function prepareShadowingScript() {
    if (ready || !scriptRequest.data) return;
    if (!ShadowingPrepare(scriptRequest.data, SHADOWING_SCRIPT_ID)) return;
    setActiveScript(SHADOWING_SCRIPT_ID);
    setDone(ShadowingDoneRead());
    setCurrentId(SHADOWING_UNITS.length > 0 ? SHADOWING_UNITS[0].id : '');
    setExpandedSectionId(SHADOWING_SECTION_META.length > 0 ? SHADOWING_SECTION_META[0].id : '');
    setReady(true);
  }, [scriptRequest.data, ready]);
  const mountedRef = React.useRef(true);
  const recorderRef = React.useRef(null);
  const recognitionRef = React.useRef(null);
  const startedAtRef = React.useRef(0);
  const tickRef = React.useRef(null);
  const transcriptRef = React.useRef('');
  const recordingUnitRef = React.useRef('');
  const clipUrlsRef = React.useRef({});
  const mineAudioRef = React.useRef(null);
  const standardAudioRef = React.useRef(null);
  const recordSeqRef = React.useRef(0);
  const playSeqRef = React.useRef(0);
  const setMessageSafe = React.useCallback(function setMessageSafely(text) {
    if (mountedRef.current) setMessage(text || '');
  }, []);
  React.useEffect(function trackMount() {
    mountedRef.current = true;
    return function cleanupShadowing() {
      mountedRef.current = false;
      recordSeqRef.current += 1;
      playSeqRef.current += 1;
      if (tickRef.current) {
        window.clearInterval(tickRef.current);
        tickRef.current = null;
      }
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (error) { /* ignore */ }
        recognitionRef.current = null;
      }
      if (recorderRef.current) {
        try { recorderRef.current.cancel(); } catch (error) { /* ignore */ }
        recorderRef.current = null;
      }
      if (mineAudioRef.current) {
        try { mineAudioRef.current.pause(); } catch (error) { /* ignore */ }
        mineAudioRef.current = null;
      }
      if (standardAudioRef.current) {
        try { standardAudioRef.current.pause(); } catch (error) { /* ignore */ }
        standardAudioRef.current = null;
      }
      Object.keys(clipUrlsRef.current).forEach(function revokeKey(key) {
        try { URL.revokeObjectURL(clipUrlsRef.current[key]); } catch (error) { /* ignore */ }
      });
      clipUrlsRef.current = {};
      try { Speech.stopSpeaking(); } catch (error) { /* ignore */ }
    };
  }, []);
  React.useEffect(function persistDone() {
    ShadowingDoneWrite(done);
  }, [done]);
  React.useEffect(function resetOnUnitChange() {
    recordSeqRef.current += 1;
    playSeqRef.current += 1;
    recordingUnitRef.current = '';
    setMessageSafe('');
    if (tickRef.current) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
    try { Speech.stopSpeaking(); } catch (error) { /* ignore */ }
    setSpeaking(false);
    setPlayingMine(false);
    if (mineAudioRef.current) {
      try { mineAudioRef.current.pause(); } catch (error) { /* ignore */ }
      mineAudioRef.current = null;
    }
    if (standardAudioRef.current) {
      try { standardAudioRef.current.pause(); } catch (error) { /* ignore */ }
      standardAudioRef.current = null;
    }
  }, [currentId, setMessageSafe]);
  const unit = ShadowingUnitOf(currentId) || (SHADOWING_UNITS.length > 0 ? SHADOWING_UNITS[0] : null);
  const clip = unit ? clips[unit.id] : null;
  const doneCount = done.size;
  const progressPercent = SHADOWING_UNITS.length > 0 ? Math.round((doneCount / SHADOWING_UNITS.length) * 100) : 0;
  function stopStandardAudio() {
    if (standardAudioRef.current) {
      try { standardAudioRef.current.pause(); } catch (error) { /* ignore */ }
      standardAudioRef.current = null;
    }
  }
  function stopStandard() {
    playSeqRef.current += 1; // invalidate any in-flight playback chain
    stopStandardAudio();
    try { Speech.stopSpeaking(); } catch (error) { /* ignore */ }
    setSpeaking(false);
  }
  function speakStandardFallback() {
    if (!Speech.supported()) {
      if (mountedRef.current) setSpeaking(false);
      toast(L('当前浏览器不支持语音朗读', 'Speech is not supported in this browser'), 'warn');
      return;
    }
    Speech.speak(unit.en, { rate: rate * (Number(settings && settings.ttsRate) || 1), voiceName: settings && settings.ttsVoice })
      .then(function standardDone() {
        if (mountedRef.current) setSpeaking(false);
      })
      .catch(function standardFailed() {
        if (mountedRef.current) setSpeaking(false);
      });
  }
  function playStandard() {
    if (!unit) return;
    if (recording) return; // do not record the speaker into the mic clip
    stopMine();
    stopStandard();
    const myToken = ++playSeqRef.current;
    const currentUnit = unit;
    const urls = ShadowingLocalAudioUrls(currentUnit.id);
    if (!urls) {
      setSpeaking(true);
      speakStandardFallback();
      return;
    }
    setSpeaking(true);
    let partIndex = 0;
    let fellBack = false;
    const isCurrent = () => mountedRef.current && myToken === playSeqRef.current;
    function fallbackToTts() {
      if (fellBack || !isCurrent()) return;
      fellBack = true;
      stopStandardAudio();
      speakStandardFallback();
    }
    function playNextPart() {
      if (!isCurrent() || fellBack) return;
      if (partIndex >= urls.length) {
        setSpeaking(false);
        return;
      }
      const partUrl = urls[partIndex];
      partIndex += 1;
      let audio = null;
      try {
        audio = new window.Audio(partUrl);
      } catch (error) {
        fallbackToTts();
        return;
      }
      standardAudioRef.current = audio;
      audio.playbackRate = clampNumber(rate * (Number(settings && settings.ttsRate) || 1), 0.5, 1.6);
      audio.onended = function localPartEnded() {
        if (isCurrent()) playNextPart();
      };
      audio.onerror = function localPartError() {
        if (isCurrent()) fallbackToTts();
      };
      const playing = audio.play();
      if (playing && typeof playing.catch === 'function') {
        playing.catch(function localPartRejected() {
          if (isCurrent()) fallbackToTts();
        });
      }
    }
    playNextPart();
  }
  function playMine() {
    if (!clip || !clip.url) return;
    if (recording) return;
    stopStandard();
    const myToken = ++playSeqRef.current;
    if (mineAudioRef.current) {
      try { mineAudioRef.current.pause(); } catch (error) { /* ignore */ }
      mineAudioRef.current = null;
    }
    const isCurrent = () => mountedRef.current && myToken === playSeqRef.current;
    try {
      const audio = new window.Audio(clip.url);
      mineAudioRef.current = audio;
      setPlayingMine(true);
      audio.onended = function mineEnded() {
        if (isCurrent()) setPlayingMine(false);
      };
      audio.onerror = function mineError() {
        if (isCurrent()) {
          setPlayingMine(false);
          toast(L('录音播放失败', 'Could not play your recording'), 'warn');
        }
      };
      const playing = audio.play();
      if (playing && typeof playing.catch === 'function') {
        playing.catch(function mineRejected() {
          if (isCurrent()) setPlayingMine(false);
        });
      }
    } catch (error) {
      if (isCurrent()) {
        setPlayingMine(false);
        toast(L('录音播放失败', 'Could not play your recording'), 'warn');
      }
    }
  }
  function stopMine() {
    playSeqRef.current += 1; // invalidate stale onended/onerror handlers
    if (mineAudioRef.current) {
      try { mineAudioRef.current.pause(); } catch (error) { /* ignore */ }
      mineAudioRef.current = null;
    }
    setPlayingMine(false);
  }
  function clearClip(unitId) {
    if (clipUrlsRef.current[unitId]) {
      try { URL.revokeObjectURL(clipUrlsRef.current[unitId]); } catch (error) { /* ignore */ }
      delete clipUrlsRef.current[unitId];
    }
    setClips(function removeClip(previous) {
      if (!previous[unitId]) return previous;
      const next = { ...previous };
      delete next[unitId];
      return next;
    });
    setDone(function removeDone(previous) {
      if (!previous.has(unitId)) return previous;
      const next = new Set(previous);
      next.delete(unitId);
      return next;
    });
  }
  function startRecording() {
    if (!unit || recording) return;
    if (recordingUnitRef.current) return; // a mic request is already pending
    if (!Speech.recordingSupported()) {
      toast(L('当前浏览器不支持录音（或未授权麦克风）', 'Recording is not supported in this browser'), 'warn');
      return;
    }
    stopStandard();
    stopMine();
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch (error) { /* ignore */ }
      recognitionRef.current = null;
    }
    transcriptRef.current = '';
    const myToken = ++recordSeqRef.current;
    const recordedId = unit.id;
    recordingUnitRef.current = recordedId;
    setMessage(L('正在申请麦克风权限…', 'Requesting microphone access…'));
    try { Speech.stopSpeaking(); } catch (error) { /* ignore */ }
    const abandon = (handle) => {
      if (handle) { try { handle.cancel(); } catch (error) { /* ignore */ } }
      if (recordingUnitRef.current === recordedId) recordingUnitRef.current = '';
    };
    Speech.startRecording()
      .then(function recordingStarted(handle) {
        const stale = !mountedRef.current || myToken !== recordSeqRef.current || recordingUnitRef.current !== recordedId;
        if (stale || !handle) {
          abandon(handle);
          if (mountedRef.current && myToken === recordSeqRef.current) {
            setMessage('');
            toast(L('无法开始录音，请检查麦克风权限', 'Could not start recording — check mic permission'), 'warn');
          }
          return;
        }
        recorderRef.current = handle;
        const started = Date.now();
        startedAtRef.current = started;
        setRecording(true);
        setMessage(L('正在录音…再点一次停止', 'Recording… tap again to stop'));
        setRecordingSeconds(0);
        tickRef.current = window.setInterval(function tickRecording() {
          if (!mountedRef.current || myToken !== recordSeqRef.current) return;
          setRecordingSeconds(Math.max(0, Math.round((Date.now() - started) / 1000)));
        }, 250);
        if (Speech.recognitionSupported()) {
          try {
            recognitionRef.current = Speech.startRecognition({
              lang: 'en-US',
              interim: true,
              continuous: false,
              onTranscript: function onTranscript(payload) {
                if (!payload || myToken !== recordSeqRef.current) return;
                const finalPart = String(payload.final || '');
                const interimPart = String(payload.interim || '');
                transcriptRef.current = (finalPart + ' ' + interimPart).trim();
              },
              onError: function onRecognitionError() {
                if (mountedRef.current && myToken === recordSeqRef.current) setRecognitionActive(false);
              },
              onDone: function onRecognitionDone() {
                if (mountedRef.current && myToken === recordSeqRef.current) setRecognitionActive(false);
              },
            });
            if (recognitionRef.current) setRecognitionActive(true);
          } catch (error) {
            recognitionRef.current = null;
            setRecognitionActive(false);
          }
        }
      })
      .catch(function recordingRejected() {
        abandon(null);
        if (mountedRef.current && myToken === recordSeqRef.current) {
          setMessage('');
          toast(L('无法开始录音，请检查麦克风权限', 'Could not start recording — check mic permission'), 'warn');
        }
      });
  }
  function cancelPendingRecording() {
    recordSeqRef.current += 1;
    if (recordingUnitRef.current) recordingUnitRef.current = '';
    setMessageSafe('');
  }
  function stopRecording() {
    recordSeqRef.current += 1; // stop callbacks/interval from the old take
    const handle = recorderRef.current;
    const recordedId = recordingUnitRef.current;
    const started = startedAtRef.current;
    const recognition = recognitionRef.current;
    if (tickRef.current) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
    setRecording(false);
    setRecordingSeconds(0);
    recorderRef.current = null;
    recordingUnitRef.current = '';
    if (recognition) {
      try { recognition.stop(); } catch (error) { /* ignore */ }
      recognitionRef.current = null;
    }
    if (!handle) {
      setMessage('');
      return;
    }
    const seconds = Math.max(0, Math.round((Date.now() - started) / 1000));
    setMessage(L('正在保存录音…', 'Saving recording…'));
    handle
      .stop()
      .then(function saved(blob) {
        if (!mountedRef.current) return;
        setRecognitionActive(false);
        if (!blob || !recordedId) {
          setMessage('');
          toast(L('录音失败，请重试', 'Recording failed — try again'), 'warn');
          return;
        }
        const url = URL.createObjectURL(blob);
        if (clipUrlsRef.current[recordedId]) {
          try { URL.revokeObjectURL(clipUrlsRef.current[recordedId]); } catch (error) { /* ignore */ }
        }
        clipUrlsRef.current[recordedId] = url;
        const transcript = transcriptRef.current.trim();
        const target = ShadowingUnitOf(recordedId);
        const similarity = transcript && target ? ShadowingTranscriptionScore(target.en, transcript) : null;
        setClips(function saveClip(previous) {
          return {
            ...previous,
            [recordedId]: { url, seconds, transcript, similarity, at: Date.now() },
          };
        });
        setDone(function markDone(previous) {
          const next = new Set(previous);
          next.add(recordedId);
          return next;
        });
        setMessage('');
        const labels = [L('已录制', 'Recorded') + ' ' + ShadowingDurationLabel(seconds)];
        if (similarity !== null) labels.push(L('识别相似度', 'Match') + ' ' + similarity + '%');
        toast(labels.join(' · '), similarity !== null && similarity < 60 ? 'warn' : 'success');
      })
      .catch(function saveFailed() {
        if (!mountedRef.current) return;
        setMessage('');
        toast(L('录音保存失败，请重试', 'Could not save recording'), 'warn');
      });
  }
  function toggleRecording() {
    if (recording) {
      stopRecording();
    } else if (recordingUnitRef.current) {
      cancelPendingRecording();
    } else {
      startRecording();
    }
  }
  function redoRecording() {
    if (!unit) return;
    if (recording) stopRecording();
    else if (recordingUnitRef.current) cancelPendingRecording();
    stopMine();
    clearClip(unit.id);
    setMessage('');
    startRecording();
  }
  function toggleDone() {
    if (!unit) return;
    setDone(function toggleDoneSet(previous) {
      const next = new Set(previous);
      if (next.has(unit.id)) next.delete(unit.id);
      else next.add(unit.id);
      return next;
    });
  }
  function goUnit(id) {
    if (!id) return;
    const target = ShadowingUnitOf(id);
    if (!target) return;
    if (recording) stopRecording();
    else if (recordingUnitRef.current) cancelPendingRecording();
    stopStandard();
    stopMine();
    setCurrentId(target.id);
    setExpandedSectionId(target.sectionId);
  }
  function changeRate(next) {
    setRate(next);
    writeLocal(SHADOWING_RATE_KEY, next);
  }
  function toggleShowZh() {
    setShowZh(function flip(previous) {
      const next = !previous;
      writeLocal(SHADOWING_SHOW_ZH_KEY, next);
      return next;
    });
  }
  function toggleSection(sectionId) {
    setExpandedSectionId(function toggle(current) {
      return current === sectionId ? '' : sectionId;
    });
  }
  React.useEffect(function bindShadowingKeys() {
    function isTypingTarget(target) {
      if (!target) return false;
      const tag = String(target.tagName || '').toLowerCase();
      return tag === 'input' || tag === 'textarea' || target.isContentEditable;
    }
    function onKeyDown(event) {
      if (!mountedRef.current) return;
      if (event.defaultPrevented) return;
      if (isTypingTarget(event.target)) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = String(event.key || '').toLowerCase();
      if (key === 'arrowright') {
        event.preventDefault();
        goUnit(unit && unit.nextId);
      } else if (key === 'arrowleft') {
        event.preventDefault();
        goUnit(unit && unit.prevId);
      } else if (key === 'a') {
        event.preventDefault();
        playStandard();
      } else if (key === 'r') {
        event.preventDefault();
        toggleRecording();
      } else if (key === 'p') {
        event.preventDefault();
        if (playingMine) stopMine();
        else playMine();
      } else if (key === 'm') {
        event.preventDefault();
        toggleDone();
      } else if (key === 'escape') {
        stopStandard();
        stopMine();
        if (recording) stopRecording();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return function unbindShadowingKeys() {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [unit, playingMine, recording, rate, showZh, clips, done]);
  if (!ready) {
    return h('div', null, h(Loading, { label: L('正在加载跟读稿…', 'Loading the shadowing script…'), rows: 3 }));
  }
  if (!unit) {
    return h('div', null, h(Empty, { icon: 'mic', title: L('还没有演讲稿', 'No script yet'), desc: L('运行 node scripts/build-shadowing.mjs 生成跟读数据', 'Run the build script to generate data') }));
  }
  /** 切换内置稿 / 自定义素材：重建句子索引与完成度。 */
  function activateScript(scriptId, script) {
    try { stopStandard(); } catch (error) { /* non-fatal */ }
    try { stopMine(); } catch (error) { /* non-fatal */ }
    try { Speech.stopSpeaking(); } catch (error) { /* non-fatal */ }
    if (!ShadowingPrepare(script, scriptId)) return;
    setActiveScript(String(scriptId));
    setDone(ShadowingDoneRead());
    setCurrentId(SHADOWING_UNITS.length > 0 ? SHADOWING_UNITS[0].id : '');
    setExpandedSectionId(SHADOWING_SECTION_META.length > 0 ? SHADOWING_SECTION_META[0].id : '');
  }
  function chooseBuiltin() {
    if (!scriptRequest.data) return;
    activateScript(SHADOWING_SCRIPT_ID, scriptRequest.data);
  }
  function chooseCustom(item) {
    if (!item) return;
    activateScript(String(item.id), ShadowingCustomScript(item));
  }
  function importCustom() {
    if (importing || !api || typeof api.post !== 'function') return;
    const text = importText.trim();
    if (text === '') {
      toast(L('先粘贴英文文本', 'Paste some English first'), 'warn');
      return;
    }
    setImporting(true);
    api.post('/shadowing/custom/add', { title: importTitle.trim(), text })
      .then(function imported(data) {
        customRequest.reload();
        if (data && data.item) chooseCustom(data.item);
        setImportTitle('');
        setImportText('');
        toast(L('已导入，开始逐句跟读', 'Imported — start shadowing'), 'success');
      })
      .catch(function importFailed(error) {
        toast(String(error && error.message ? error.message : error), 'error');
      })
      .finally(function importDone() { setImporting(false); });
  }
  function removeCustom(item) {
    if (!item || !api || typeof api.post !== 'function') return;
    api.post('/shadowing/custom/delete', { id: item.id })
      .then(function removed() {
        customRequest.reload();
        if (activeScript === String(item.id)) chooseBuiltin();
        toast(L('已删除自定义篇目', 'Custom script deleted'), 'success');
      })
      .catch(function removeFailed(error) {
        toast(String(error && error.message ? error.message : error), 'error');
      });
  }
  function renderCustomCard() {
    const items = customRequest.data && Array.isArray(customRequest.data.items) ? customRequest.data.items : [];
    const current = items.find(function byId(item) { return String(item.id) === activeScript; }) || null;
    return h(Card, {
      title: L('跟读素材', 'Shadowing material'),
      subtitle: L('除内置演讲稿外，可导入口语范文、播客脚本或精读段落；一行一句，需要中文时写作「English || 中文」',
        'Import your own script — one sentence per line, optional Chinese after ||'),
    },
    h('div', { className: 'ec-shadow-material' },
      h('select', {
        className: 'ec-select',
        value: activeScript,
        onChange: function onPick(event) {
          const value = String(event.target.value);
          if (value === SHADOWING_SCRIPT_ID) {
            chooseBuiltin();
            return;
          }
          const item = items.find(function find(entry) { return String(entry.id) === value; });
          if (item) chooseCustom(item);
        },
      },
      h('option', { value: SHADOWING_SCRIPT_ID }, L('内置：股市与赌博演讲稿', 'Built-in: stocks & gambling speech')),
      items.map(function option(item) {
        return h('option', { key: item.id, value: String(item.id) },
          String(item.title || L('自定义跟读', 'Custom script')) + ' · ' + (Array.isArray(item.sentences) ? item.sentences.length : 0) + L(' 句', ' sentences'));
      }),
      ),
      current
        ? h(Btn, { size: 'sm', variant: 'ghost', icon: 'trash', onClick: function onDelete() { removeCustom(current); } }, L('删除本篇', 'Delete'))
        : null,
      customRequest.loading
        ? h('span', { className: 'ec-tiny ec-muted' }, L('正在读取自定义篇目…', 'Loading custom scripts…'))
        : null,
    ),
    h('div', { className: 'ec-shadow-import' },
      h(Input, { value: importTitle, onChange: setImportTitle, placeholder: L('篇名（可选）', 'Title (optional)') }),
      h(Textarea, {
        value: importText,
        onChange: setImportText,
        rows: 5,
        placeholder: L('粘贴英文文本，一行一句。例：The city has changed a lot. || 这座城市变化很大。', 'Paste English, one sentence per line.'),
      }),
      h(Btn, { variant: 'primary', size: 'sm', icon: 'plus', disabled: importing || importText.trim() === '', onClick: importCustom },
        importing ? L('导入中…', 'Importing…') : L('导入并开始跟读', 'Import & practice')),
    ),
    );
  }
  function renderHeader() {
    return h(Card, { className: 'ec-shadow-head' },
      h('div', { className: 'ec-shadow-head-main' },
        h('div', { className: 'ec-shadow-eyebrow' }, h(Icon, { name: 'mic', size: 14 }), L('影子练习 · 逐句跟读', 'Shadowing practice')),
        h('div', { className: 'ec-shadow-title' }, SHADOWING_SCRIPT.title),
        h('div', { className: 'ec-shadow-sub' },
          (SHADOWING_SCRIPT.subtitle || L('中英对照演讲稿', 'Bilingual speech draft')) + ' · ' +
            SHADOWING_SECTION_META.length + ' 段 · ' + SHADOWING_UNITS.length + ' 句 · 约 ' +
            (SHADOWING_SCRIPT.counts && SHADOWING_SCRIPT.counts.estimatedMinutes ? SHADOWING_SCRIPT.counts.estimatedMinutes : '10') + ' 分钟'),
      ),
      h('div', { className: 'ec-shadow-progress' },
        h('div', { className: 'ec-shadow-progress-top' },
          h('div', null, h('span', { className: 'ec-shadow-progress-num' }, doneCount), h('span', { className: 'ec-shadow-progress-total' }, ' / ' + SHADOWING_UNITS.length + ' 句完成')),
          h('div', { className: 'ec-shadow-progress-pct' }, progressPercent + '%')),
        h(ProgressBar, { value: doneCount, total: SHADOWING_UNITS.length, tone: progressPercent >= 100 ? 'ok' : 'brand' }),
        h('div', { className: 'ec-shadow-toolbar' },
          h(Segmented, {
            options: [{ value: 0.8, label: '慢速 0.8x' }, { value: 1, label: '正常 1.0x' }],
            value: rate,
            onChange: function onRateChange(next) { changeRate(Number(next) === 0.8 ? 0.8 : 1); },
          }),
          h(Btn, { variant: showZh ? 'outline' : 'ghost', size: 'sm', icon: 'languages', onClick: toggleShowZh },
            showZh ? L('显示中文', 'Show Chinese') : L('隐藏中文', 'Hide Chinese')),
        ),
      ),
    );
  }
  function renderCurrent() {
    const suggestedSeconds = unit.estimatedSeconds || Math.max(1, Math.round((unit.words / 100) * 60));
    const overCue = clip ? clip.seconds > suggestedSeconds * 1.8 : false;
    return h(Card, { className: 'ec-shadow-current' },
      h('div', { className: 'ec-shadow-current-head' },
        h('div', { className: 'ec-shadow-current-meta' },
          h(Pill, { tone: 'brand' }, L('第 ' + unit.number + ' / ' + SHADOWING_UNITS.length + ' 句', 'Sentence ' + unit.number + ' of ' + SHADOWING_UNITS.length)),
          h('span', { className: 'ec-small ec-muted' }, unit.sectionTitle + (unit.sectionTime ? ' · ' + unit.sectionTime : '')),
        ),
        h('div', { className: 'ec-shadow-current-actions' },
          h(Btn, { variant: done.has(unit.id) ? 'outline' : 'ghost', size: 'sm', icon: done.has(unit.id) ? 'check' : 'target', onClick: toggleDone },
            done.has(unit.id) ? L('已完成', 'Done') : L('标记完成', 'Mark done')),
        ),
      ),
      h(RichText, { text: unit.en, className: 'ec-shadow-en', lookup: true }),
      unit.cues.length > 0
        ? h('div', { className: 'ec-shadow-cues' }, unit.cues.map(function renderCue(cue, index) {
          return h('span', { key: 'cue-' + index, className: 'ec-shadow-cue' }, '【' + cue + '】');
        }))
        : null,
      showZh && unit.zh
        ? h('div', { className: 'ec-shadow-zh' },
          unit.zh,
          unit.zhShared
            ? h('span', { className: 'ec-shadow-shared' }, L('（承接上一句译文）', ' (continues the previous sentence)'))
            : null)
        : null,
      unit.notes.length > 0
        ? h('div', { className: 'ec-shadow-notes' }, unit.notes.map(function renderNote(note, index) {
          return h('span', { key: 'note-' + index, className: 'ec-shadow-note' }, note);
        }))
        : null,
      h('div', { className: 'ec-shadow-controls' },
        h(Btn, {
          variant: speaking ? 'outline' : 'primary',
          icon: speaking ? 'pause' : 'volume',
          onClick: function onStandardClick() { if (speaking) stopStandard(); else playStandard(); },
        }, speaking ? L('停止标准音', 'Stop standard') : L('听标准发音', 'Listen standard')),
        h(Btn, {
          variant: recording ? 'danger' : 'outline',
          icon: recording ? 'pause' : 'mic',
          className: recording ? 'ec-shadow-recording' : '',
          onClick: toggleRecording,
        }, recording ? L('停止录音 ' + ShadowingDurationLabel(recordingSeconds), 'Stop recording') : L('开始录音', 'Record')),
        h(Btn, {
          variant: 'outline',
          icon: playingMine ? 'pause' : 'play',
          disabled: !clip,
          onClick: function onMineClick() { if (playingMine) stopMine(); else playMine(); },
        }, playingMine ? L('停止播放', 'Stop playback') : L('播放我的录音', 'Play my recording')),
        h(Btn, {
          variant: 'ghost',
          icon: 'rotate',
          disabled: recording || !Speech.recordingSupported(),
          onClick: redoRecording,
        }, L('重新录制', 'Re-record')),
      ),
      h('div', { className: 'ec-shadow-facts' },
        h('span', null, L('参考时长', 'Reference') + ' ~' + ShadowingDurationLabel(suggestedSeconds)),
        ShadowingLocalAudioUrls(unit.id) ? h(Pill, { tone: 'ok' }, L('本地标准音', 'Local audio')) : null,
        clip ? h('span', { className: clip.seconds > suggestedSeconds * 1.8 || clip.seconds < suggestedSeconds * 0.5 ? 'ec-shadow-fact-warn' : '' }, L('我的录音', 'Mine') + ' ' + ShadowingDurationLabel(clip.seconds)) : null,
        clip && clip.similarity !== null ? h('span', { className: clip.similarity >= 80 ? 'ec-shadow-fact-ok' : clip.similarity >= 50 ? '' : 'ec-shadow-fact-warn' }, L('识别相似度', 'Match') + ' ' + clip.similarity + '%') : null,
        recording && recognitionActive ? h('span', { className: 'ec-shadow-fact-ok' }, L('正在识别…', 'Listening…')) : null,
      ),
      clip && clip.transcript ? h('div', { className: 'ec-shadow-transcript' },
        h('span', { className: 'ec-small ec-muted' }, L('语音识别：', 'Recognized: ')),
        h('span', null, clip.transcript),
      ) : null,
      message ? h('div', { className: 'ec-small ec-muted ec-shadow-message' }, message) : null,
      !Speech.recordingSupported()
        ? h('div', { className: 'ec-small ec-muted ec-shadow-message' }, L('当前浏览器不支持录音；可只听标准音并开口跟读。', 'Recording is unavailable in this browser — listen and shadow out loud.'))
        : null,
      h('div', { className: 'ec-shadow-nav' },
        h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-left', disabled: !unit.prevId, onClick: function prev() { goUnit(unit.prevId); } }, L('上一句', 'Previous')),
        h('span', { className: 'ec-small ec-faint' }, '← → 切换 · A 听音 · R 录音 · P 回放 · M 完成'),
        h(Btn, { variant: 'ghost', size: 'sm', onClick: function next() { goUnit(unit.nextId); }, disabled: !unit.nextId },
          L('下一句', 'Next'), h(Icon, { name: 'arrow-right', size: 14 })),
      ),
    );
  }
  function renderSections() {
    return h(Card, { title: L('全部段落', 'All sections'), subtitle: L('点击句子快速跳转；已录音的句子会打勾', 'Tap a sentence to jump; recorded ones are checked') },
      h('div', { className: 'ec-shadow-sections' },
        SHADOWING_SECTION_META.map(function renderSection(meta) {
          const units = SHADOWING_UNITS.filter(function bySection(item) { return item.sectionId === meta.id; });
          const sectionDone = units.filter(function isDone(item) { return done.has(item.id); }).length;
          const expanded = expandedSectionId === meta.id;
          return h('div', { key: meta.id, className: expanded ? 'ec-shadow-section is-open' : 'ec-shadow-section' },
            h('button', {
              type: 'button',
              className: 'ec-shadow-section-head',
              'aria-expanded': expanded ? 'true' : 'false',
              onClick: function toggle() { toggleSection(meta.id); },
            },
            h('span', { className: 'ec-shadow-section-title' }, meta.title),
            h('span', { className: 'ec-shadow-section-meta' }, sectionDone + '/' + units.length),
            h(Icon, { name: expanded ? 'chevron-down' : 'chevron-right', size: 16 }),
            ),
            expanded
              ? h('div', { className: 'ec-shadow-section-body' },
                units.map(function renderRow(item) {
                  const isCurrent = item.id === unit.id;
                  const hasClip = Boolean(clips[item.id]);
                  const isDone = done.has(item.id);
                  return h('button', {
                    key: item.id,
                    type: 'button',
                    className: 'ec-shadow-row' + (isCurrent ? ' is-current' : ''),
                    onClick: function jump() { goUnit(item.id); },
                  },
                  h('span', { className: 'ec-shadow-row-idx' }, String(item.number).padStart(3, '0')),
                  h('span', { className: 'ec-shadow-row-text' }, item.en),
                  isDone ? h(Icon, { name: 'check', size: 14, className: 'ec-shadow-row-done' }) : null,
                  hasClip ? h(Icon, { name: 'volume', size: 14, className: 'ec-shadow-row-clip' }) : null,
                  );
                }),
              )
              : null,
          );
        }),
      ),
    );
  }
  function renderTips() {
    return h(Card, { title: L('怎么练', 'How to practice'), subtitle: L('建议每句 3 遍：听 → 读 → 录音比对', 'Three takes per sentence: listen → read → record & compare') },
      h(Bullets, {
        items: [
          L('先点「听标准发音」，注意重读、连读与停顿；可用 0.8x 慢速拆解。', 'Listen first, then shadow the rhythm and pausing.'),
          L('点「开始录音」开口跟读，尽量在参考时长附近完成；再点一次停止。', 'Record your take, aiming near the reference duration.'),
          L('「播放我的录音」和标准音对比；不满意就「重新录制」。', 'Play your recording against the standard, then re-record if needed.'),
          L('浏览器支持语音识别时会自动给出「识别相似度」；不支持也不影响录音。', 'If speech recognition is available you also get a word-match score.'),
          L('录音只保留在当前页面会话中，刷新或离开后会丢失；完成进度会保存。', 'Recordings live in this page session; completion is saved locally.'),
        ],
      }),
    );
  }
  return h('div', { className: 'ec-shadow' },
    renderHeader(),
    renderCustomCard(),
    renderCurrent(),
    renderSections(),
    renderTips(),
  );
}
CSS_CHUNKS.push(`
.ec-shadow { display: flex; flex-direction: column; gap: 16px; }
.ec-shadow-head { background: radial-gradient(120% 140% at 0% 0%, color-mix(in srgb, var(--ec-brand) 9%, transparent), transparent 60%), var(--ec-surface); }
.ec-shadow-head-main { display: flex; flex-direction: column; gap: 4px; margin-bottom: 14px; }
.ec-shadow-eyebrow { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; letter-spacing: .04em; color: var(--ec-brand); font-weight: 600; }
.ec-shadow-title { font-size: 20px; font-weight: 780; line-height: 1.35; color: var(--ec-text); }
.ec-shadow-sub { font-size: 12.5px; color: var(--ec-text-2); }
.ec-shadow-progress-top { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 6px; }
.ec-shadow-progress-num { font-size: 26px; font-weight: 800; color: var(--ec-text); font-variant-numeric: tabular-nums; }
.ec-shadow-progress-total { font-size: 13px; color: var(--ec-text-2); }
.ec-shadow-progress-pct { font-size: 14px; font-weight: 700; color: var(--ec-brand); }
.ec-shadow-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-top: 12px; }
.ec-shadow-current-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 10px; flex-wrap: wrap; }
.ec-shadow-current-meta { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.ec-shadow-en { font-size: 21px; line-height: 1.65; font-weight: 600; letter-spacing: .01em; color: var(--ec-text); margin: 6px 0 8px; }
.ec-shadow-cues { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
.ec-shadow-shared { margin-left: 6px; font-size: 11.5px; color: var(--ec-text-3); }
  .ec-shadow-notes { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
  .ec-shadow-note { font-size: 11px; padding: 1px 7px; border-radius: 999px; border: 1px solid var(--ec-border); color: var(--ec-text-2); }
  .ec-shadow-cue { font-size: 12px; padding: 2px 8px; border-radius: 999px; background: color-mix(in srgb, var(--ec-warn) 12%, transparent); color: var(--ec-warn); border: 1px solid color-mix(in srgb, var(--ec-warn) 28%, transparent); }
.ec-shadow-zh { font-size: 14px; line-height: 1.75; color: var(--ec-text-2); margin-bottom: 10px; }
.ec-shadow-controls { display: flex; flex-wrap: wrap; gap: 10px; margin: 14px 0 10px; }
.ec-shadow-recording { animation: ec-shadow-pulse 1.2s ease-in-out infinite; }
@keyframes ec-shadow-pulse { 0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--ec-bad) 40%, transparent); } 50% { box-shadow: 0 0 0 6px color-mix(in srgb, var(--ec-bad) 0%, transparent); } }
.ec-shadow-facts { display: flex; flex-wrap: wrap; gap: 8px 16px; font-size: 12.5px; color: var(--ec-text-2); margin-bottom: 8px; }
.ec-shadow-fact-ok { color: var(--ec-ok); font-weight: 600; }
.ec-shadow-fact-warn { color: var(--ec-warn); font-weight: 600; }
.ec-shadow-transcript { padding: 10px 12px; border-radius: 10px; background: var(--ec-surface-2); font-size: 13px; line-height: 1.6; margin-bottom: 8px; }
.ec-shadow-message { margin: 4px 0 8px; }
.ec-shadow-nav { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; border-top: 1px solid var(--ec-border); padding-top: 12px; margin-top: 6px; }
.ec-shadow-sections { display: flex; flex-direction: column; gap: 6px; }
.ec-shadow-material { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
.ec-shadow-material .ec-select { flex: 1 1 260px; min-width: 0; }
.ec-shadow-import { display: flex; flex-direction: column; gap: 8px; }
.ec-shadow-section { border: 1px solid transparent; border-radius: 12px; }
.ec-shadow-section.is-open { border-color: var(--ec-border); background: var(--ec-surface-2); }
.ec-shadow-section-head { display: flex; align-items: center; gap: 10px; width: 100%; padding: 10px 12px; background: transparent; border: 0; border-radius: 12px; cursor: pointer; text-align: left; color: var(--ec-text); font-weight: 600; font-size: 13.5px; }
.ec-shadow-section-head:hover { background: var(--ec-surface-3); }
.ec-shadow-section-title { flex: 1; }
.ec-shadow-section-meta { font-size: 12px; color: var(--ec-text-3); font-variant-numeric: tabular-nums; }
.ec-shadow-section-body { padding: 2px 8px 8px; display: flex; flex-direction: column; gap: 2px; max-height: 340px; overflow: auto; }
.ec-shadow-row { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border: 0; border-radius: 9px; background: transparent; cursor: pointer; text-align: left; color: var(--ec-text-2); font-size: 13px; line-height: 1.45; }
.ec-shadow-row:hover { background: var(--ec-surface-3); color: var(--ec-text); }
.ec-shadow-row.is-current { background: color-mix(in srgb, var(--ec-brand) 10%, transparent); color: var(--ec-text); font-weight: 600; }
.ec-shadow-row-idx { width: 30px; flex: 0 0 30px; font-size: 11px; color: var(--ec-text-3); font-variant-numeric: tabular-nums; }
.ec-shadow-row-text { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ec-shadow-row-done { color: var(--ec-ok); flex: 0 0 auto; }
.ec-shadow-row-clip { color: var(--ec-brand); flex: 0 0 auto; }
@media (max-width: 720px) {
  .ec-shadow-en { font-size: 18px; }
  .ec-shadow-title { font-size: 17px; }
  .ec-shadow-progress-num { font-size: 22px; }
  .ec-shadow-controls { gap: 8px; }
  .ec-shadow-controls .ec-btn { flex: 1 1 auto; }
}
@media (prefers-reduced-motion: reduce) {
  .ec-shadow-recording { animation: none; }
}
`);

    // ===== views/80-settings.js ==============================================
CSS_CHUNKS.push(`
.ec-settings-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  padding: 10px 0;
}
.ec-settings-row:first-child { padding-top: 0; }
.ec-settings-row + .ec-settings-row {
  border-top: 1px dashed var(--ec-border);
}
.ec-settings-toggle { flex: 1 1 auto; min-width: 0; }
.ec-settings-quick { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.ec-settings-voice-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.ec-settings-voice-row .ec-select { flex: 1 1 220px; min-width: 0; }
.ec-settings-path {
  display: block;
  margin-top: 6px;
  padding: 8px 10px;
  border: 1px solid var(--ec-border);
  border-radius: 8px;
  background: var(--ec-surface-2);
  color: var(--ec-text-2);
  font-size: 12px;
  line-height: 1.6;
  word-break: break-all;
}
.ec-settings-save-hint {
  margin-top: 10px;
  font-size: 12px;
  color: var(--ec-warn);
}
.ec-settings-about-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.ec-settings-danger-box {
  margin-top: 10px;
  padding: 10px 12px;
  border: 1px dashed color-mix(in srgb, var(--ec-bad) 45%, transparent);
  border-radius: 8px;
  background: color-mix(in srgb, var(--ec-bad) 6%, transparent);
  color: var(--ec-text-2);
  font-size: 12.5px;
  line-height: 1.7;
}
.ec-settings-summary {
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--ec-surface-2);
  color: var(--ec-text-2);
  font-size: 12.5px;
  line-height: 1.8;
}
.ec-settings-track-countdown {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px;
  margin-top: 12px;
  padding: 9px 12px;
  border: 1px dashed var(--ec-border);
  border-radius: 8px;
  background: var(--ec-surface);
  color: var(--ec-text);
  font-size: 13px;
  line-height: 1.6;
  font-variant-numeric: tabular-nums;
}
.ec-settings-track-label {
  font-size: 12px;
  color: var(--ec-text-2);
}
.ec-settings-track-item { font-weight: 560; }
.ec-settings-track-item[data-empty="true"] {
  font-weight: 500;
  color: var(--ec-text-3);
}
.ec-settings-track-sep { color: var(--ec-text-3); }
`);
const SettingsVersion = '0.1.0';
/** Human-readable client bundle build id (injected by scripts/build-client.mjs). */
function SettingsBuildLabel() {
  try {
    if (typeof window !== 'undefined' && window.__dshEnglishCoachBuild) {
      const raw = String(window.__dshEnglishCoachBuild);
      const date = new Date(raw);
      if (!Number.isNaN(date.getTime())) {
        return `${ymd(date)} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
      }
      return raw;
    }
  } catch (error) {}
  return L('开发版', 'dev');
}
const SettingsStatePath = '${DSH_HOME:-~/.dsh}/english-coach/state.json';
const SettingsRateOptions = [
  { value: 0.8, label: '0.8×' },
  { value: 0.95, label: '0.95×' },
  { value: 1.1, label: '1.1×' },
];
const SettingsExamTrackIds = ['cet6', 'ielts', 'both'];
const SettingsDefaultIeltsBand = 6.5;
const SettingsIeltsBandPresets = [6, 6.5, 7];
/** 默认考试日期：当年 12 月第二个周六（CET-6 笔试惯例），已过则顺延（与宿主端一致）。 */
function SettingsDefaultExamDate() {
  const now = new Date();
  const year = now.getFullYear();
  const key = SettingsCetExamDateOf(year);
  return ymd(now) > key ? SettingsCetExamDateOf(year + 1) : key;
}
function SettingsCetExamDateOf(year) {
  let saturdays = 0;
  for (let day = 1; day <= 31; day += 1) {
    const date = new Date(year, 11, day, 12, 0, 0);
    if (date.getMonth() !== 11) break;
    if (date.getDay() === 6) {
      saturdays += 1;
      if (saturdays === 2) return ymd(date);
    }
  }
  return `${year}-12-12`;
}
function SettingsClampInt(value, fallback, min, max) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.round(clampNumber(numeric, min, max));
}
/** 备考轨道白名单：cet6 / ielts / both，非法值回退六级。 */
function SettingsNormalizeExamTrack(value) {
  return SettingsExamTrackIds.indexOf(value) >= 0 ? value : 'cet6';
}
/** 雅思目标分：收敛到 4–9 并四舍五入到 0.5 一档，缺失/非法回退 6.5。 */
function SettingsNormalizeIeltsBand(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return SettingsDefaultIeltsBand;
  return roundHalf(clampNumber(numeric, 4, 9));
}
/** 严格 YYYY-MM-DD（含日历合法性，拒绝 02-31 这类）：空值/非法一律返回 null。 */
function SettingsParseIsoDate(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const date = new Date(`${text}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  const roundTrip = `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  return roundTrip === text ? text : null;
}
/** 表单显示用：6 → '6.0'，6.5 → '6.5'（草稿保持字符串便于受控输入）。 */
function SettingsBandText(value) {
  return SettingsNormalizeIeltsBand(value).toFixed(1);
}
function SettingsSame(a, b) {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch (error) {
    return false;
  }
}
/** 0.8 / 0.95 / 1.1 三档，非法值回退到 0.95。 */
function SettingsNormalizeSettings(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const requested = Number(source.ttsRate);
  const ttsRate = SettingsRateOptions.reduce(
    (best, option) => (Math.abs(option.value - requested) < Math.abs(best - requested) ? option.value : best),
    0.95,
  );
  return {
    ttsRate,
    ttsVoice: typeof source.ttsVoice === 'string' ? source.ttsVoice : '',
    autoPlay: source.autoPlay === true,
    showTranslation: source.showTranslation !== false,
    soundEffects: source.soundEffects !== false,
  };
}
/** 备考设置的规范化：日期必须 YYYY-MM-DD，数字按界面范围收敛。 */
function SettingsNormalizeProfile(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const requestedDate = typeof source.examDate === 'string' ? source.examDate.trim() : '';
  return {
    examDate: /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) ? requestedDate : '',
    targetScore: SettingsClampInt(source.targetScore, 500, 425, 710),
    dailyNewWords: SettingsClampInt(source.dailyNewWords, 20, 5, 60),
    dailyReviewLimit: SettingsClampInt(source.dailyReviewLimit, 200, 20, 500),
    dailyMinutes: SettingsClampInt(source.dailyMinutes, 45, 10, 180),
    examTrack: SettingsNormalizeExamTrack(source.examTrack),
    ieltsTargetBand: SettingsNormalizeIeltsBand(source.ieltsTargetBand),
    ieltsExamDate: SettingsParseIsoDate(source.ieltsExamDate),
    skipBasicWords: source.skipBasicWords === true,
  };
}
/** 表单草稿：数字字段保存为字符串，方便受控输入。 */
function SettingsDraftProfile(profile) {
  const normalized = SettingsNormalizeProfile(profile);
  return {
    examDate: normalized.examDate,
    targetScore: String(normalized.targetScore),
    dailyNewWords: String(normalized.dailyNewWords),
    dailyReviewLimit: String(normalized.dailyReviewLimit),
    dailyMinutes: String(normalized.dailyMinutes),
    examTrack: normalized.examTrack,
    ieltsTargetBand: SettingsBandText(normalized.ieltsTargetBand),
    ieltsExamDate: normalized.ieltsExamDate || '',
    skipBasicWords: normalized.skipBasicWords === true,
  };
}
function SettingsDaysLeft(today, examDate) {
  if (typeof today !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(today)) return null;
  if (typeof examDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(examDate)) return null;
  const diff = daysBetween(today, examDate);
  return Number.isFinite(diff) ? diff : null;
}
function SettingsDateAfter(days) {
  const offset = Number(days);
  const base = new Date();
  if (Number.isFinite(offset)) base.setDate(base.getDate() + offset);
  return ymd(base);
}
/** Speech.voices() 可能为空（Chromium 异步加载语音列表），全部防御性处理。 */
function SettingsVoiceOptions() {
  try {
    if (typeof Speech === 'undefined' || !Speech || typeof Speech.voices !== 'function') return [];
    const list = Speech.voices();
    if (!Array.isArray(list)) return [];
    return list.filter((voice) => voice && typeof voice.name === 'string' && voice.name);
  } catch (error) {
    return [];
  }
}
/** api.get('/data/export') 正常返回 state 本身；这里兼容信封/嵌套形式。 */
function SettingsExportState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw;
  if (raw.version !== undefined || raw.words !== undefined || raw.practice !== undefined) return raw;
  if (raw.data && typeof raw.data === 'object') return raw.data;
  if (raw.state && typeof raw.state === 'object') return raw.state;
  return raw;
}
function SettingsCountOf(state, field) {
  if (!state || typeof state !== 'object') return 0;
  const value = state[field];
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 0;
  return Object.keys(value).length;
}
const SettingsLocalKeepOnReset = new Set(['appearance', 'tab']);
function SettingsLocalSnapshot() {
  const out = {};
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key || key.indexOf(STORAGE_PREFIX) !== 0) continue;
      out[key] = window.localStorage.getItem(key) || '';
    }
  } catch (error) {
    return out;
  }
  return out;
}
function SettingsLocalRestore(map) {
  if (!map || typeof map !== 'object') return 0;
  let restored = 0;
  try {
    Object.keys(map).forEach((key) => {
      if (!key || key.indexOf(STORAGE_PREFIX) !== 0) return;
      try {
        window.localStorage.setItem(key, String(map[key]));
        restored += 1;
      } catch (error) {
      }
    });
  } catch (error) {
    return restored;
  }
  return restored;
}
function SettingsLocalClear() {
  try {
    const keys = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key || key.indexOf(STORAGE_PREFIX) !== 0) continue;
      if (SettingsLocalKeepOnReset.has(key.slice(STORAGE_PREFIX.length))) continue;
      keys.push(key);
    }
    keys.forEach((key) => window.localStorage.removeItem(key));
  } catch (error) {
  }
}
function SettingsView(props) {
  const api = props.api;
  const ai = props.ai && typeof props.ai === 'object' ? props.ai : { available: false, model: '' };
  const [draftSettings, setDraftSettings] = React.useState(() => SettingsNormalizeSettings(props.settings));
  const [draftProfile, setDraftProfile] = React.useState(() => SettingsDraftProfile(props.profile));
  const [savingSettings, setSavingSettings] = React.useState(false);
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [exporting, setExporting] = React.useState(false);
  const [exportingAnki, setExportingAnki] = React.useState(false);
  const [importing, setImporting] = React.useState(false);
  const [resetting, setResetting] = React.useState(false);
  const [pendingImport, setPendingImport] = React.useState(null);
  const [confirmReset, setConfirmReset] = React.useState(false);
  const [keepProfile, setKeepProfile] = React.useState(true);
  const [voiceNonce, setVoiceNonce] = React.useState(0);
  const fileRef = React.useRef(null);
  const settingsTouchedRef = React.useRef(false);
  const profileTouchedRef = React.useRef(false);
  const settingsEditSeqRef = React.useRef(0);
  const profileEditSeqRef = React.useRef(0);
  React.useEffect(() => {
    if (settingsTouchedRef.current) return;
    setDraftSettings(SettingsNormalizeSettings(props.settings));
  }, [props.settings]);
  React.useEffect(() => {
    if (profileTouchedRef.current) return;
    setDraftProfile(SettingsDraftProfile(props.profile));
  }, [props.profile]);
  const voices = React.useMemo(() => SettingsVoiceOptions(), [voiceNonce]);
  React.useEffect(function loadVoicesLater() {
    const first = window.setTimeout(() => setVoiceNonce((value) => value + 1), 600);
    const second = window.setTimeout(() => setVoiceNonce((value) => value + 1), 2500);
    return function cancelLoadVoices() {
      window.clearTimeout(first);
      window.clearTimeout(second);
    };
  }, []);
  const settingsDirty = !SettingsSame(SettingsNormalizeSettings(draftSettings), SettingsNormalizeSettings(props.settings));
  const profileDirty = !SettingsSame(SettingsNormalizeProfile(draftProfile), SettingsNormalizeProfile(props.profile));
  const storeSettings = props.settings && typeof props.settings === 'object' ? props.settings : {};
  function reloadBootstrap() {
    if (typeof props.reload === 'function') props.reload();
  }
  function updateSettings(patch) {
    settingsTouchedRef.current = true;
    settingsEditSeqRef.current += 1;
    setDraftSettings((previous) => ({ ...previous, ...patch }));
  }
  function updateProfile(patch) {
    profileTouchedRef.current = true;
    profileEditSeqRef.current += 1;
    setDraftProfile((previous) => ({ ...previous, ...patch }));
  }
  async function saveSettings() {
    if (savingSettings) return;
    const next = SettingsNormalizeSettings(draftSettings);
    const editSeq = settingsEditSeqRef.current;
    setSavingSettings(true);
    try {
      const result = await api.post('/settings', { settings: next });
      const applied = result && result.settings ? SettingsNormalizeSettings(result.settings) : next;
      if (editSeq === settingsEditSeqRef.current) {
        settingsTouchedRef.current = false;
        setDraftSettings(applied);
        toast(L('学习设置已保存', 'Learning settings saved'), 'success');
      } else {
        toast(L('已保存本次修改；你在保存期间的新修改尚未提交。', 'Saved, but your newer edits were not included.'), 'warn');
      }
      reloadBootstrap();
    } catch (error) {
      toast(describeError(error), 'error');
    } finally {
      setSavingSettings(false);
    }
  }
  function speakTest() {
    if (typeof Speech === 'undefined' || !Speech || typeof Speech.speak !== 'function' || !Speech.supported()) {
      toast(L('当前浏览器不支持语音合成', 'Speech synthesis is not supported in this browser'), 'warn');
      return;
    }
    const result = Speech.speak(
      L('你好，我是英语教练。这是一段语音试听。', 'Hello, this is your English Coach. This is a voice test.'),
      { rate: Number(draftSettings.ttsRate) || 0.95, voiceName: draftSettings.ttsVoice || '' },
    );
    if (result && typeof result.then === 'function') {
      result.then((value) => {
        if (value && value.ok === false) toast(L('语音试听失败', 'Voice test failed'), 'warn');
      }).catch(() => {
        toast(L('语音试听失败，请检查浏览器语音设置', 'Voice test failed; check your browser speech settings'), 'warn');
      });
    }
  }
  async function saveProfile() {
    if (savingProfile) return;
    const next = SettingsNormalizeProfile(draftProfile);
    const editSeq = profileEditSeqRef.current;
    if (!next.examDate) {
      toast(L('请选择有效的考试日期（YYYY-MM-DD）', 'Choose a valid exam date (YYYY-MM-DD)'), 'error');
      return;
    }
    setSavingProfile(true);
    try {
      const result = await api.post('/settings', { profile: next });
      const applied = result && result.profile ? SettingsDraftProfile(result.profile) : SettingsDraftProfile(next);
      if (editSeq === profileEditSeqRef.current) {
        profileTouchedRef.current = false;
        setDraftProfile(applied);
        toast(L('备考设置已保存', 'Exam plan saved'), 'success');
      } else {
        toast(L('已保存本次修改；你在保存期间的新修改尚未提交。', 'Saved, but your newer edits were not included.'), 'warn');
      }
      reloadBootstrap();
    } catch (error) {
      toast(describeError(error), 'error');
    } finally {
      setSavingProfile(false);
    }
  }
  async function exportData() {
    if (exporting) return;
    setExporting(true);
    try {
      const raw = await api.get('/data/export');
      const snapshot = SettingsExportState(raw);
      snapshot.clientLocal = SettingsLocalSnapshot();
      const text = JSON.stringify(snapshot, null, 2);
      const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `english-coach-data-${props.today || ymd(new Date())}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast(L('导出成功，已开始下载 JSON 备份。', 'Export ready — your JSON backup is downloading.'), 'success');
    } catch (error) {
      toast(describeError(error), 'error');
    } finally {
      setExporting(false);
    }
  }
  async function exportAnkiCsv() {
    if (exportingAnki) return;
    setExportingAnki(true);
    try {
      const pageSize = 200;
      const rows = [['word', 'phonetic', 'translation', 'tags']];
      let offset = 0;
      let total = Infinity;
      while (offset < total && offset < 20000) {
        const page = await api.get(`/words/list?limit=${pageSize}&offset=${offset}`);
        const items = page && Array.isArray(page.items) ? page.items : [];
        total = Number(page && page.total) || offset + items.length;
        items.forEach((item) => {
          const word = String((item && item.word) || '').trim();
          if (!word) return;
          const entry = (item && item.entry) || {};
          const phonetic = String(entry.phonetic || '').trim();
          const meaning = String(entry.translation || entry.definition || item.contextTranslation || '')
            .replace(/\s+/g, ' ')
            .trim();
          const tags = ['english-coach'].concat(
            (Array.isArray(entry.tags) ? entry.tags : []).map((tag) => String(tag || '').trim()).filter(Boolean),
          ).join(' ');
          rows.push([word, phonetic, meaning, tags]);
        });
        offset += pageSize;
        if (items.length < pageSize) break;
      }
      const csv = rows.map((row) => row.map((cell) => {
        const value = String(cell === undefined || cell === null ? '' : cell).replace(/"/g, '""');
        return /[",\n]/.test(value) ? `"${value}"` : value;
      }).join(',')).join('\n');
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `english-coach-anki-${props.today || ymd(new Date())}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast(L(`已导出 ${rows.length - 1} 个单词到 Anki CSV。`, `Exported ${rows.length - 1} words to Anki CSV.`), 'success');
    } catch (error) {
      toast(describeError(error), 'error');
    } finally {
      setExportingAnki(false);
    }
  }
  function pickImportFile() {
    const input = fileRef.current;
    if (!input) return;
    input.value = '';
    input.click();
  }
  async function handleImportFile(event) {
    const input = event && event.target;
    const file = input && input.files && input.files[0];
    if (!file) return;
    try {
      if (file.size > 2 * 1024 * 1024) {
        toast(L('备份文件超过 2MB，无法导入。', 'Backup file exceeds 2MB and cannot be imported.'), 'error');
        return;
      }
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('invalid shape');
      const state = SettingsExportState(parsed);
      const requiredKeys = ['words', 'days', 'profile', 'settings'];
      const looksLikeBackup = state && typeof state === 'object' && !Array.isArray(state)
        && requiredKeys.some((key) => Object.prototype.hasOwnProperty.call(state, key))
        && (state.version === undefined || Number(state.version) === 1);
      if (!looksLikeBackup) throw new Error('not a backup');
      const wordCount = SettingsCountOf(state, 'words');
      const dayCount = SettingsCountOf(state, 'days');
      setPendingImport({
        state,
        clientLocal: parsed && typeof parsed.clientLocal === 'object' ? parsed.clientLocal : null,
        name: file.name || 'backup.json',
        words: wordCount,
        days: dayCount,
        version: state.version !== undefined ? String(state.version) : '',
        empty: wordCount === 0 && dayCount === 0,
      });
    } catch (error) {
      toast(
        L('无法读取该文件，请确认是英语教练导出的 JSON 备份。', 'Cannot read that file — make sure it is an English Coach JSON backup.'),
        'error',
      );
    } finally {
      if (input) input.value = '';
    }
  }
  async function importData() {
    if (!pendingImport || importing) return;
    setImporting(true);
    try {
      const { clientLocal, ...stateForServer } = pendingImport.state;
      const result = await api.post('/data/import', { state: stateForServer });
      const words = Number(result && result.words) || pendingImport.words;
      SettingsLocalClear();
      const restoredLocal = SettingsLocalRestore(pendingImport.clientLocal || clientLocal);
      settingsTouchedRef.current = false;
      profileTouchedRef.current = false;
      setDraftSettings(SettingsNormalizeSettings(props.settings));
      setDraftProfile(SettingsDraftProfile(props.profile));
      setPendingImport(null);
      toast(
        restoredLocal > 0
          ? L(`导入成功：${words} 条词汇，并恢复本机真题记录`, `Imported ${words} word(s) and restored local past-paper records`)
          : L(`导入成功：${words} 条词汇`, `Imported ${words} word(s)`),
        'success',
      );
      reloadBootstrap();
    } catch (error) {
      toast(describeError(error), 'error');
    } finally {
      setImporting(false);
    }
  }
  async function resetData() {
    if (resetting) return;
    setResetting(true);
    try {
      await api.post('/data/reset', { keepProfile: keepProfile === true });
      SettingsLocalClear();
      settingsTouchedRef.current = false;
      profileTouchedRef.current = false;
      setDraftSettings(SettingsNormalizeSettings(props.settings));
      setDraftProfile(SettingsDraftProfile(props.profile));
      setConfirmReset(false);
      toast(
        keepProfile
          ? L('学习数据已重置，备考设置已保留', 'Learning data reset — exam plan kept')
          : L('全部数据已重置', 'All data has been reset'),
        'success',
      );
      reloadBootstrap();
    } catch (error) {
      toast(describeError(error), 'error');
    } finally {
      setResetting(false);
    }
  }
  function renderSaveBadge(dirty) {
    return dirty
      ? h('span', { className: 'ec-tiny', style: { color: 'var(--ec-warn)' } },
        L('未保存', 'Unsaved'))
      : h('span', { className: 'ec-tiny ec-faint' }, L('已同步', 'Saved'));
  }
  function renderToggleRow(key, title, hint) {
    return h('div', { key, className: 'ec-settings-row' },
      h('div', { className: 'ec-settings-toggle' },
        h('div', { className: 'ec-small', style: { fontWeight: 560 } }, title),
        h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 2, lineHeight: 1.6 } }, hint),
      ),
      h(Toggle, {
        checked: Boolean(draftSettings[key]),
        onChange: (value) => updateSettings({ [key]: value === true }),
      }),
    );
  }
  function renderAppearanceCard() {
    const themeOptions = [
      { value: 'system', label: L('跟随系统', 'System') },
      { value: 'light', label: L('浅色', 'Light') },
      { value: 'dark', label: L('深色', 'Dark') },
    ];
    const current = ['system', 'light', 'dark'].indexOf(props.appearance) >= 0 ? props.appearance : 'system';
    const resolved = props.effectiveAppearance === 'dark' ? L('深色', 'Dark') : L('浅色', 'Light');
    return h(Card, {
      title: L('外观主题', 'Appearance'),
      subtitle: L('默认跟随系统；也可固定浅色或深色。与顶栏切换同步，点击立即生效并保存在本机。',
        'Follow the system by default, or pin light/dark. Synced with the header toggle and saved locally.'),
    },
      h(Field, {
        label: L('主题', 'Theme'),
        hint: current === 'system'
          ? L(`跟随系统：当前解析为${resolved}`, `System: currently ${resolved}`)
          : L('已固定，不随系统变化', 'Pinned — ignores system changes'),
      },
        h(Segmented, {
          options: themeOptions,
          value: current,
          onChange: function onTheme(next) {
            if (typeof props.onAppearanceChange === 'function') props.onAppearanceChange(next);
          },
        }),
      ),
    );
  }
  function renderLearningCard() {
    const voiceHint = voices.length
      ? L('用于单词发音；优先选「本地」语音，网络语音首次发声可能等较久。可先试听再保存。', 'Used for word pronunciation. Prefer a “local” voice — network voices can be slow on first use. Test before saving.')
      : L('未检测到可用语音：Chromium 加载语音列表可能需要几秒，可点“刷新”。', 'No voices detected yet — Chromium may still be loading them. Try Refresh.');
    return h(Card, {
      title: L('学习设置', 'Learning'),
      subtitle: L('单词发音偏好，保存后立即生效', 'Word-pronunciation preferences — applied as soon as you save'),
      right: renderSaveBadge(settingsDirty),
    },
      h(Field, {
        label: L('语音语速', 'Speech rate'),
        hint: L('单词发音（查词朗读）的默认速度', 'Default speed for word pronunciation'),
      },
        h(Segmented, {
          options: SettingsRateOptions.map((option) => ({ value: option.value, label: option.label })),
          value: draftSettings.ttsRate,
          onChange: (value) => updateSettings({ ttsRate: Number(value) || 0.95 }),
        }),
      ),
      h(Field, { label: L('语音', 'Voice'), hint: voiceHint },
        h('div', { className: 'ec-settings-voice-row' },
          h('select', {
            className: 'ec-select',
            value: draftSettings.ttsVoice,
            onChange: (event) => updateSettings({ ttsVoice: event.target.value }),
          },
            h('option', { value: '' }, L('自动（系统默认）', 'Auto (system default)')),
            voices.map((voice) => h('option', { key: voice.name, value: voice.name },
              `${voice.name} · ${voice.lang || ''}${voice.localService === false ? L(' · 网络语音（较慢）', ' · network (slower)') : L(' · 本地', ' · local')}`,
            )),
          ),
          h(Btn, {
            variant: 'ghost',
            size: 'sm',
            icon: 'refresh',
            title: L('刷新语音列表', 'Refresh voice list'),
            onClick: () => setVoiceNonce((value) => value + 1),
          }, L('刷新', 'Refresh')),
          h(Btn, { variant: 'outline', size: 'sm', icon: 'volume', onClick: speakTest }, L('试听', 'Test')),
        ),
      ),
      h('div', { style: { marginTop: 12 } },
        h(Btn, {
          variant: 'primary',
          size: 'sm',
          icon: 'check',
          disabled: !settingsDirty || savingSettings,
          onClick: saveSettings,
        }, savingSettings ? L('保存中…', 'Saving…') : L('保存学习设置', 'Save learning settings')),
      ),
      settingsDirty
        ? h('div', { className: 'ec-settings-save-hint' }, L('有未保存的修改，保存后应用到全部练习。', 'You have unsaved changes — save to apply them everywhere.'))
        : null,
    );
  }
  function renderProfileCard() {
    const daysLeft = SettingsDaysLeft(props.today, draftProfile.examDate);
    const ieltsDays = SettingsDaysLeft(props.today, draftProfile.ieltsExamDate);
    const dateHint = daysLeft === null
      ? L('格式 YYYY-MM-DD · CET-6 笔试 15:00–17:25', 'Format YYYY-MM-DD · CET-6 written test 15:00–17:25')
      : `${L('距考试', 'Days to exam')} ${daysLeft} ${L('天', 'day(s)')} · CET-6 ${L('笔试 15:00–17:25', 'written test 15:00–17:25')}`;
    const ieltsDateHint = ieltsDays !== null && ieltsDays >= 0
      ? `${L('距雅思', 'IELTS in')} ${ieltsDays} ${L('天', 'day(s)')} · ${L('留空则只显示六级倒计时', 'leave empty to hide the IELTS countdown')}`
      : L('可选：留空时只显示六级倒计时', 'Optional — leave empty to show only the CET-6 countdown');
    const trackHint = draftProfile.examTrack === 'ielts'
      ? L('雅思优先：新词以雅思 / 学术高频词为主，六级真题仍可继续练。', 'IELTS first: new words lean IELTS / academic high-frequency; CET-6 papers stay available.')
      : draftProfile.examTrack === 'both'
        ? L('双轨：优先推荐六级与雅思交集的高频词，两条线同步推进。', 'Both tracks: prioritise high-frequency words shared by CET-6 and IELTS and advance both together.')
        : L('六级优先：新词以 CET-6 考纲词为主，先把六级分数稳住。', 'CET-6 first: new words follow the CET-6 syllabus so you secure that score first.');
    const trackOptions = [
      { value: 'cet6', label: L('六级', 'CET-6') },
      { value: 'ielts', label: L('雅思', 'IELTS') },
      { value: 'both', label: L('双轨', 'Both') },
    ];
    function renderTrackCountdown() {
      const entries = [
        { key: 'cet6', days: daysLeft },
        { key: 'ielts', days: ieltsDays },
      ];
      const ordered = draftProfile.examTrack === 'ielts' ? [entries[1], entries[0]] : entries;
      const children = [
        h('span', { key: 'preview-label', className: 'ec-settings-track-label' }, L('双倒计时', 'Countdowns')),
      ];
      ordered.forEach((entry, index) => {
        if (index > 0) {
          children.push(h('span', { key: `sep-${entry.key}`, className: 'ec-settings-track-sep' }, '·'));
        }
        const name = entry.key === 'cet6' ? L('六级', 'CET-6') : L('雅思', 'IELTS');
        const text = entry.days === null
          ? L(`${name}日期未设置`, `${name} date not set`)
          : entry.days < 0
            ? L(`${name}已过 ${Math.abs(entry.days)} 天`, `${name} passed ${Math.abs(entry.days)} day(s) ago`)
            : L(`距${name} ${entry.days} 天`, `${name} in ${entry.days} day(s)`);
        children.push(h('span', {
          key: entry.key,
          className: 'ec-settings-track-item',
          'data-empty': entry.days === null ? 'true' : 'false',
        }, text));
      });
      return h('div', { className: 'ec-settings-track-countdown' }, children);
    }
    return h(Card, {
      title: L('备考设置', 'Exam plan'),
      subtitle: L('CET-6 / 雅思双轨模式、考试日期与每日学习目标', 'CET-6 / IELTS tracks, exam dates and daily study goals'),
      right: renderSaveBadge(profileDirty),
    },
      h(Field, { label: L('备考模式', 'Exam track'), hint: trackHint },
        h(Segmented, {
          options: trackOptions,
          value: draftProfile.examTrack,
          onChange: (value) => updateProfile({ examTrack: SettingsNormalizeExamTrack(value) }),
        }),
      ),
      h('div', { className: 'ec-grid ec-grid-2' },
        h(Field, { label: L('六级考试日期', 'CET-6 exam date'), hint: dateHint },
          h(Input, {
            type: 'date',
            value: draftProfile.examDate,
            onChange: (value) => updateProfile({ examDate: value }),
          }),
          h('div', { className: 'ec-settings-quick' },
            [90, 120, 180].map((days) => h(Btn, {
              key: days,
              variant: 'ghost',
              size: 'sm',
              onClick: () => updateProfile({ examDate: SettingsDateAfter(days) }),
            }, L(`${days} 天后`, `In ${days} days`))),
          ),
        ),
        h(Field, { label: L('雅思考试日期', 'IELTS exam date'), hint: ieltsDateHint },
          h(Input, {
            type: 'date',
            value: draftProfile.ieltsExamDate,
            onChange: (value) => updateProfile({ ieltsExamDate: value }),
          }),
          draftProfile.ieltsExamDate
            ? h('div', { className: 'ec-settings-quick' },
              h(Btn, {
                variant: 'ghost',
                size: 'sm',
                onClick: () => updateProfile({ ieltsExamDate: '' }),
              }, L('清空日期', 'Clear date')),
            )
            : null,
        ),
        h(Field, { label: L('六级目标分数', 'CET-6 target score'), hint: L('CET-6 总分 425–710', 'CET-6 total 425–710') },
          h(Input, {
            type: 'number',
            min: 425,
            max: 710,
            value: draftProfile.targetScore,
            onChange: (value) => updateProfile({ targetScore: value }),
          }),
        ),
        h(Field, { label: L('雅思目标分', 'IELTS target band'), hint: L('4.0–9.0，0.5 一档，默认 6.5', '4.0–9.0 in 0.5 steps, default 6.5') },
          h(Input, {
            type: 'number',
            min: 4,
            max: 9,
            step: 0.5,
            inputMode: 'decimal',
            value: draftProfile.ieltsTargetBand,
            onChange: (value) => updateProfile({ ieltsTargetBand: value }),
          }),
          h('div', { className: 'ec-settings-quick' },
            SettingsIeltsBandPresets.map((band) => h(Btn, {
              key: SettingsBandText(band),
              variant: 'ghost',
              size: 'sm',
              onClick: () => updateProfile({ ieltsTargetBand: SettingsBandText(band) }),
            }, SettingsBandText(band))),
          ),
        ),
        h(Field, { label: L('每日新词', 'New words / day'), hint: L('建议 5–60 个', 'Suggested 5–60 words') },
          h(Input, {
            type: 'number',
            min: 5,
            max: 60,
            value: draftProfile.dailyNewWords,
            onChange: (value) => updateProfile({ dailyNewWords: value }),
          }),
        ),
        h(Field, { label: L('每日复习上限', 'Review limit / day'), hint: L('建议 20–500 张', 'Suggested 20–500 cards') },
          h(Input, {
            type: 'number',
            min: 20,
            max: 500,
            value: draftProfile.dailyReviewLimit,
            onChange: (value) => updateProfile({ dailyReviewLimit: value }),
          }),
        ),
        h(Field, { label: L('每日学习分钟', 'Minutes / day'), hint: L('建议 10–180 分钟', 'Suggested 10–180 minutes') },
          h(Input, {
            type: 'number',
            min: 10,
            max: 180,
            value: draftProfile.dailyMinutes,
            onChange: (value) => updateProfile({ dailyMinutes: value }),
          }),
        ),
      ),
      h('div', { className: 'ec-settings-row', style: { marginTop: 4 } },
        h('div', { className: 'ec-settings-toggle' },
          h('div', { className: 'ec-small', style: { fontWeight: 560 } }, L('推荐新词排除基础词', 'Skip basic words')),
          h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 2, lineHeight: 1.6 } },
            L(
              '开启后推荐新词会跳过 zk / gk / cet4 标签的基础词，优先给出六级与雅思词；只影响推荐顺序，不会删除已有生词。',
              'When on, new-word suggestions skip zk / gk / cet4 basics and prefer CET-6 / IELTS words; only the suggestion order changes, existing words are kept.',
            )),
        ),
        h(Toggle, {
          checked: draftProfile.skipBasicWords === true,
          onChange: (value) => updateProfile({ skipBasicWords: value === true }),
        }),
      ),
      renderTrackCountdown(),
      h('div', { style: { marginTop: 12 } },
        h(Btn, {
          variant: 'primary',
          size: 'sm',
          icon: 'check',
          disabled: !profileDirty || savingProfile,
          onClick: saveProfile,
        }, savingProfile ? L('保存中…', 'Saving…') : L('保存备考设置', 'Save exam plan')),
      ),
      profileDirty
        ? h('div', { className: 'ec-settings-save-hint' }, L('保存后首页倒计时、推荐词库与每日计划会立即更新。', 'Saving updates the countdown, word recommendations and daily plan right away.'))
        : null,
    );
  }
  function renderGuideCard() {
    const guide = [
      L('词汇：先完成今日到期复习，再学新词；搜索基于 ECDICT 词库，可随时加入生词本。', 'Vocabulary: clear due reviews first, then learn new words; search is powered by the local ECDICT dictionary.'),
      L('真题听力：题库与音频已下载到本地，离线可听；听力考试模式默认隐藏题干，题干会在音频末尾朗读。', 'Past listening: the bank and audio are stored locally for offline use; exam mode hides question stems, which are read at the end of the audio.'),
      L('真题阅读：按「每天 1 篇仔细阅读 / 每 2 天 1 篇长篇匹配」安排；做完即时判分，可看逐题解析。', 'Past reading: follows the daily plan (1 careful passage a day, 1 matching task every two days); instant scoring with per-question review.'),
      L('核对后进入精读：划词/双击查词，原句会自动保存；右侧「本文生词」可一键去复习，按句背单词。', 'After checking, open intensive reading: select words to look up; the sentence is saved automatically, and “words from this passage” can be reviewed by sentence.'),
      L('统计：学习趋势、词汇掌握、真题练习与每日明细，数据全部来自本机记录。', 'Stats: trends, vocabulary, past-paper practice and daily details, all from your local records.'),
      L('复习由间隔重复算法自动安排；所有学习记录保存在宿主 state.json，建议定期导出 JSON 备份（含本机真题记录）。', 'Reviews are scheduled by spaced repetition; records live in the host state.json — export a JSON backup (including local past-paper history) from time to time.'),
    ];
    return h(Card, {
      title: L('使用指南', 'Quick guide'),
      subtitle: L('一分钟了解英语教练的玩法', 'A one-minute overview of English Coach'),
    }, h(Bullets, { items: guide }));
  }
  function renderDataCard() {
    return h(Card, {
      title: L('数据管理', 'Data'),
      subtitle: L('导出备份、导入恢复或重置全部学习数据（含本机真题记录）', 'Back up, restore, or reset all learning data, including local past-paper records'),
    },
      h('div', { className: 'ec-settings-row' },
        h('div', { className: 'ec-settings-toggle' },
          h('div', { className: 'ec-small', style: { fontWeight: 560 } }, L('导出备份', 'Export backup')),
          h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 2, lineHeight: 1.6 } },
            L('下载完整 JSON 数据（宿主学习记录 + 本机真题历史），用于备份或换机迁移。', 'Download the full JSON (host records + local past-paper history) for backup or migration.')),
        ),
        h(Btn, {
          variant: 'outline',
          size: 'sm',
          icon: 'download',
          disabled: exporting,
          onClick: exportData,
        }, exporting ? L('导出中…', 'Exporting…') : L('导出', 'Export')),
      ),
      h('div', { className: 'ec-settings-row' },
        h('div', { className: 'ec-settings-toggle' },
          h('div', { className: 'ec-small', style: { fontWeight: 560 } }, L('导出 Anki 卡片', 'Export Anki CSV')),
          h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 2, lineHeight: 1.6 } },
            L('下载 word / phonetic / translation / tags 四列 CSV，可直接导入 Anki 或 Excel。', 'Download a word / phonetic / translation / tags CSV for Anki or Excel.')),
        ),
        h(Btn, {
          variant: 'outline',
          size: 'sm',
          icon: 'list',
          disabled: exportingAnki,
          onClick: exportAnkiCsv,
        }, exportingAnki ? L('导出中…', 'Exporting…') : L('导出 CSV', 'Export CSV')),
      ),
      h('div', { className: 'ec-settings-row' },
        h('div', { className: 'ec-settings-toggle' },
          h('div', { className: 'ec-small', style: { fontWeight: 560 } }, L('导入备份', 'Import backup')),
          h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 2, lineHeight: 1.6 } },
            L('选择之前导出的 JSON 文件，会覆盖当前数据。', 'Pick a previously exported JSON file; it overwrites current data.')),
        ),
        h(Btn, {
          variant: 'outline',
          size: 'sm',
          icon: 'upload',
          disabled: importing,
          onClick: pickImportFile,
        }, L('选择文件', 'Choose file')),
      ),
      h('div', { className: 'ec-settings-row' },
        h('div', { className: 'ec-settings-toggle' },
          h('div', { className: 'ec-small', style: { fontWeight: 560 } }, L('重置数据', 'Reset data')),
          h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 2, lineHeight: 1.6 } },
            L('清空词汇、练习记录与统计，可选择保留备考设置。', 'Clear words, practice history and stats — optionally keep the exam plan.')),
        ),
        h(Btn, {
          variant: 'danger',
          size: 'sm',
          icon: 'trash',
          disabled: resetting,
          onClick: () => { setKeepProfile(true); setConfirmReset(true); },
        }, L('重置', 'Reset')),
      ),
      h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 8, lineHeight: 1.7 } },
        L('导出文件名：english-coach-data-YYYY-MM-DD.json。', 'Export file name: english-coach-data-YYYY-MM-DD.json.')),
      h('input', {
        ref: fileRef,
        type: 'file',
        accept: '.json,application/json',
        style: { display: 'none' },
        onChange: handleImportFile,
      }),
    );
  }
  function renderAboutCard() {
    const realSummary = props.realSummary || {};
    const realReadingPapers = Number(realSummary.readingPapers) || 0;
    const realListeningPapers = Number(realSummary.listeningPapers) || 0;
    const realReadingSections = Number(realSummary.readingSections) || 0;
    const content = [
      { key: 'real-sections', zh: '真题阅读', en: 'Past reading', unitZh: '篇', unitEn: 'passages', count: realReadingSections },
      { key: 'real-papers', zh: '真题套数', en: 'Past sets', unitZh: '套', unitEn: 'sets', count: realReadingPapers },
      { key: 'real-listening', zh: '真题听力', en: 'Past listening', unitZh: '套', unitEn: 'sets', count: realListeningPapers },
    ];
    const totalWords = Number(props.wordsInfo && props.wordsInfo.total) || 0;
    const streak = props.stats && props.stats.streak ? Number(props.stats.streak.current) || 0 : 0;
    return h(Card, {
      title: L('关于', 'About'),
      subtitle: `English Coach v${SettingsVersion}`,
    },
      h('div', { className: 'ec-settings-about-row', style: { marginBottom: 10 } },
        h(Pill, { tone: 'brand' }, `English Coach v${SettingsVersion}`),
        h(Pill, { tone: 'ok' }, L('插件已加载', 'Plugin loaded')),
        h(AIBadge, { ai }),
        streak > 0 ? h(StreakPill, { current: streak }) : null,
      ),
      h('div', { className: 'ec-tiny ec-faint', style: { marginBottom: 10 } },
        L('前端构建：', 'Client build: '), SettingsBuildLabel(),
        L(' · 若界面与预期不符，请强制刷新页面', ' · hard-refresh if the UI looks stale')),
      h('div', { className: 'ec-small ec-muted', style: { lineHeight: 1.8 } },
        L('AI 功能由 DSH 默认模型提供，用于查词详解 / 长难句精讲 / 真题阅读生词解释。', 'AI features use the DSH default model for word lookup, sentence explanation and reading support.'),
        ' ',
        ai.available
          ? L('当前已连接。', 'Currently connected.')
          : L('未配置模型时会自动降级为本地统计，不影响基础练习。', 'Without a model configured, feedback falls back to local stats.'),
      ),
      ai.available && ai.model
        ? h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 4 } },
          `${L('当前模型', 'Model')}：${String(ai.model)}`)
        : null,
      h('div', { style: { marginTop: 10 } },
        h(DividerLabel, { label: `${L('生词本', 'Wordbook')} · ${totalWords} ${L('个生词', 'words')}` }),
        h('div', { className: 'ec-row', style: { gap: 6, marginTop: 8 } },
          content.map((entry) => h(Pill, {
            key: entry.key,
            tone: entry.count > 0 ? 'brand' : undefined,
          }, `${L(entry.zh, entry.en)} ${entry.count} ${L(entry.unitZh, entry.unitEn)}`)),
        ),
      ),
      h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 10, lineHeight: 1.7 } },
        L('词库来自 ECDICT（MIT 协议）；听力与阅读题目来自公开真题题库（astrbot_plugin_cet6 / CET-6 历史真题，AGPL-3.0），仅用于个人学习，版权归原出题方所有。', 'Vocabulary from ECDICT (MIT). Listening/reading items come from public past-paper banks (astrbot_plugin_cet6; AGPL-3.0) for personal study; copyright belongs to the original exam authors.'),
      ),
      h('div', { style: { marginTop: 10 } },
        h('div', { className: 'ec-tiny ec-faint' }, L('数据位置：学习记录由 DSH 宿主保存在 english-coach/state.json（纯文本）；浏览器只保留界面偏好与未交卷草稿。', 'Storage: learning records live in the host’s english-coach/state.json (plain text); the browser keeps only UI preferences and unfinished drafts.')),
      ),
    );
  }
  function renderImportModal() {
    if (!pendingImport) return null;
    return h(Modal, {
      title: L('确认导入数据', 'Confirm import'),
      subtitle: L('导入会覆盖当前全部学习数据', 'Import overwrites all current learning data'),
      onClose: () => { if (!importing) setPendingImport(null); },
      footer: [
        h(Btn, { key: 'cancel', variant: 'ghost', disabled: importing, onClick: () => setPendingImport(null) }, L('取消', 'Cancel')),
        h(Btn, {
          key: 'import',
          variant: 'danger',
          icon: 'upload',
          disabled: importing,
          onClick: importData,
        }, importing ? L('导入中…', 'Importing…') : L('覆盖并导入', 'Overwrite & import')),
      ],
    },
      h('div', { className: 'ec-settings-danger-box' },
        L('此操作不可撤销。建议先导出当前数据做备份。', 'This cannot be undone. Export a backup first if you might need the current data.')),
      h('div', { className: 'ec-settings-summary' },
        h('div', null,
          h('span', { className: 'ec-muted' }, `${L('文件', 'File')}：`),
          h('span', { className: 'ec-mono' }, pendingImport.name),
        ),
        h('div', { style: { marginTop: 4 } },
          L(
            `将导入 ${pendingImport.words} 条词汇、${pendingImport.days} 天学习记录。`,
            `Will import ${pendingImport.words} word(s) and ${pendingImport.days} day record(s).`,
          )),
        pendingImport.empty
          ? h('div', { className: 'ec-settings-danger-box', style: { marginTop: 6 } },
            L('该备份不含任何词汇或学习记录，导入后将清空当前全部数据。', 'This backup contains no words or study records — importing it will erase all current data.'))
          : null,
        pendingImport.version
          ? h('div', { style: { marginTop: 4 } }, `${L('数据版本', 'State version')}：${pendingImport.version}`)
          : null,
      ),
    );
  }
  function renderResetModal() {
    if (!confirmReset) return null;
    return h(Modal, {
      title: L('确认重置数据', 'Confirm reset'),
      subtitle: L('重置后无法恢复', 'Reset cannot be undone'),
      onClose: () => { if (!resetting) setConfirmReset(false); },
      footer: [
        h(Btn, { key: 'cancel', variant: 'ghost', disabled: resetting, onClick: () => setConfirmReset(false) }, L('取消', 'Cancel')),
        h(Btn, {
          key: 'reset',
          variant: 'danger',
          icon: 'trash',
          disabled: resetting,
          onClick: resetData,
        }, resetting ? L('重置中…', 'Resetting…') : L('确认重置', 'Reset now')),
      ],
    },
      h('div', { className: 'ec-settings-danger-box' },
        L('重置会清空词汇、练习记录、统计与活动历史，且不可撤销。建议先导出备份。', 'Reset clears words, practice records, stats and activity history. It cannot be undone — export a backup first.')),
      h('div', { className: 'ec-settings-row', style: { marginTop: 12, paddingBottom: 0 } },
        h('div', { className: 'ec-settings-toggle' },
          h('div', { className: 'ec-small', style: { fontWeight: 560 } }, L('保留备考设置', 'Keep exam plan')),
          h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 2, lineHeight: 1.6 } },
            L('保留备考模式、考试日期、目标分数、每日计划与学习设置。', 'Keep the exam track, exam dates, target score, daily goals and learning settings.')),
        ),
        h(Toggle, { checked: keepProfile, onChange: (value) => setKeepProfile(value === true) }),
      ),
    );
  }
  const examDaysLeft = props.examInfo && Number.isFinite(Number(props.examInfo.daysLeft))
    ? Number(props.examInfo.daysLeft)
    : null;
  return h('div', null,
    h(SectionHead, {
      first: true,
      title: L('设置', 'Settings'),
      desc: L(
        '调整每日计划、语音与数据。设置保存在本地 state.json，可随时导出备份。',
        'Tune your daily plan, voice and data. Settings live in the local state.json and can be exported anytime.',
      ),
      right: examDaysLeft !== null && examDaysLeft >= 0
        ? h(Pill, { tone: 'warn' }, `${L('距考试', 'Days to exam')} ${examDaysLeft} ${L('天', 'day(s)')}`)
        : null,
    }),
    renderAppearanceCard(),
    renderLearningCard(),
    renderProfileCard(),
    renderGuideCard(),
    renderDataCard(),
    renderAboutCard(),
    renderImportModal(),
    renderResetModal(),
  );
}

    // --- package stylesheet (claimed by the client module system) ----------
    // Bundle-plugin factories receive only `require`; CSS is injected here, at
    // factory materialization, so dsh-client-modules claims the <style> tag for
    // this package and removes it on unload/refresh.
    function injectPackageStyles() {
      if (typeof document === 'undefined' || !document.head) return () => {};
      const style = document.createElement('style');
      try {
        style.setAttribute('data-plugin', NS);
      } catch {
        // ignore attribute errors on exotic DOM mocks
      }
      style.textContent = CSS_CHUNKS.join('\n');
      document.head.appendChild(style);
      return () => {
        try {
          style.remove();
        } catch {
          // ignore removal races during plugin teardown
        }
      };
    }

    // Materialize the package stylesheet now, so dsh-client-modules claims the
    // tag to this package (and removes it when the Client run is unloaded).
    injectPackageStyles();

    // --- test internals (consumed by scripts/verify-client.mjs) ------------
    const TEST_VIEWS = {};
    if (typeof DashboardView === 'function') TEST_VIEWS['DashboardView'] = DashboardView;
    if (typeof StatsView === 'function') TEST_VIEWS['StatsView'] = StatsView;
    if (typeof VocabularyView === 'function') TEST_VIEWS['VocabularyView'] = VocabularyView;
    if (typeof ListeningView === 'function') TEST_VIEWS['ListeningView'] = ListeningView;
    if (typeof ReadingView === 'function') TEST_VIEWS['ReadingView'] = ReadingView;
    if (typeof WritingView === 'function') TEST_VIEWS['WritingView'] = WritingView;
    if (typeof TranslationView === 'function') TEST_VIEWS['TranslationView'] = TranslationView;
    if (typeof SpeakingView === 'function') TEST_VIEWS['SpeakingView'] = SpeakingView;
    if (typeof ShadowingView === 'function') TEST_VIEWS['ShadowingView'] = ShadowingView;
    if (typeof SettingsView === 'function') TEST_VIEWS['SettingsView'] = SettingsView;
    if (typeof window !== 'undefined') {
      window.__dshEnglishCoachInternals = {
        views: TEST_VIEWS,
        app: typeof App === 'function' ? App : null,
        charts: {
          StatsBars: typeof StatsBars === 'function' ? StatsBars : null,
          StatsHeat: typeof StatsHeat === 'function' ? StatsHeat : null,
          StatsSkillRows: typeof StatsSkillRows === 'function' ? StatsSkillRows : null,
        },
        data: {
          onDemand: typeof REAL_DATA_PATHS === 'object' && REAL_DATA_PATHS ? Object.keys(REAL_DATA_PATHS).length : 0,
        },
        realData: {
          seed: typeof RealDataSeed === 'function' ? RealDataSeed : null,
          get: typeof RealDataGet === 'function' ? RealDataGet : null,
        },
        shadowing: {
          prepare: typeof ShadowingPrepare === 'function' ? ShadowingPrepare : null,
        },
        drafts: {
          key: typeof OutDraftKey === 'function' ? OutDraftKey : null,
          promptId: typeof OutDraftPromptId === 'function' ? OutDraftPromptId : null,
          hash: typeof OutDraftHash === 'function' ? OutDraftHash : null,
          read: typeof OutDraftRead === 'function' ? OutDraftRead : null,
          write: typeof OutDraftWrite === 'function' ? OutDraftWrite : null,
          clear: typeof OutDraftClear === 'function' ? OutDraftClear : null,
          slotKey: typeof OutDraftSlotKey === 'function' ? OutDraftSlotKey : null,
          slotWrite: typeof OutDraftSlotWrite === 'function' ? OutDraftSlotWrite : null,
          slotRead: typeof OutDraftSlotRead === 'function' ? OutDraftSlotRead : null,
          resumeLatest: typeof OutDraftResumeLatest === 'function' ? OutDraftResumeLatest : null,
        },
        dailyFlow: {
          build: typeof DailyFlowBuild === 'function' ? DailyFlowBuild : null,
          cta: typeof DailyFlowCta === 'function' ? DailyFlowCta : null,
        },
      };
    }

    // --- registration ------------------------------------------------------
    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const disposers = [];
        try {
          setActiveLocale(currentLocaleId(ctx.locale));
        } catch (error) {
          console.warn('[dsh-english-coach] locale snapshot unavailable', error);
        }
        for (const [localeId, dictionary] of Object.entries(MESSAGES)) {
          try {
            disposers.push(ctx.locale.register(NS, localeId, dictionary));
          } catch (error) {
            console.warn(`[dsh-english-coach] locale dictionary "${localeId}" not registered`, error);
          }
        }
        const t = ctx.locale.bind(NS);

        try {
          disposers.push(ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
            name: 'sidebar.panellist',
            id: PANEL_ID,
            order: PANEL_ORDER,
            label: () => t('panel'),
          }, PanelGlyph)));
        } catch (error) {
          console.warn('[dsh-english-coach] sidebar registration failed', error);
        }

        try {
          disposers.push(ctx.slots.inject('main', () => ctx.slots.register({
            name: 'main',
            key: PANEL_ID,
          }, () => h(App, { locale: ctx.locale }))));
        } catch (error) {
          console.warn('[dsh-english-coach] main panel registration failed', error);
        }

        return () => {
          for (const dispose of disposers.splice(0)) {
            try {
              dispose();
            } catch {
              // ignore duplicate-disposal races during plugin reload
            }
          }
        };
      },
    };
  },
});
