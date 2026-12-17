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
  { id: 'settings', zh: '设置', en: 'Settings' },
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
  --ec-gap: 14px;
  --ec-brand: var(--dsw-alias-brand-primary, #5b6cff);
  --ec-ok: var(--dsw-alias-state-success-primary, #22a06b);
  --ec-warn: var(--dsw-alias-state-warn-primary, #d98a00);
  --ec-bad: var(--dsw-alias-state-error-primary, #e5484d);
  --ec-idle: var(--dsw-alias-state-idle-primary, #8a8f98);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  min-height: 100%;
  height: 100%;
  color: var(--dsw-alias-label-primary, #1f2329);
  background: var(--dsw-alias-bg-base, #ffffff);
  font-size: 14px;
  line-height: 1.55;
}
.ec-root *, .ec-root *::before, .ec-root *::after { box-sizing: border-box; }
.ec-body { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 0 18px 18px; }
.ec-header {
  display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
  padding: 14px 18px 10px;
}
.ec-header-main { flex: 1 1 240px; min-width: 0; }
.ec-title { margin: 0; font-size: 17px; font-weight: 650; letter-spacing: .2px; }
.ec-subtitle { margin: 2px 0 0; font-size: 12px; color: var(--dsw-alias-label-secondary, #5c6370); }
.ec-header-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ec-tabbar {
  display: flex; gap: 4px; overflow-x: auto; padding: 0 12px 8px;
  scrollbar-width: none;
}
.ec-tabbar::-webkit-scrollbar { display: none; }
.ec-tab {
  flex: 0 0 auto; border: 0; cursor: pointer; background: transparent;
  color: var(--dsw-alias-label-secondary, #5c6370);
  font: inherit; font-size: 13px; padding: 6px 11px; border-radius: 999px;
  white-space: nowrap; transition: background .15s, color .15s;
}
.ec-tab:hover { background: var(--dsw-alias-bg-layer-2, #f2f4f7); color: var(--dsw-alias-label-primary, #1f2329); }
.ec-tab[data-active="true"] {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) 14%, transparent);
  color: var(--dsw-alias-brand-primary, #5b6cff); font-weight: 600;
}
.ec-card {
  background: var(--dsw-alias-bg-layer-1, #ffffff);
  border: 1px solid var(--dsw-alias-border-l1, #e5e8ec);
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
.ec-muted { color: var(--dsw-alias-label-secondary, #5c6370); }
.ec-faint { color: var(--dsw-alias-label-tertiary, #8a8f98); }
.ec-tiny { font-size: 11.5px; }
.ec-small { font-size: 12.5px; }
.ec-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.ec-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  border: 1px solid transparent; border-radius: var(--ec-radius-sm);
  background: var(--dsw-alias-bg-layer-2, #f2f4f7);
  color: var(--dsw-alias-label-primary, #1f2329);
  font: inherit; font-size: 13px; font-weight: 530; padding: 6px 13px;
  cursor: pointer; transition: filter .15s, background .15s, border-color .15s;
  user-select: none; white-space: nowrap;
}
.ec-btn:hover { filter: brightness(.96); }
.ec-btn:active { filter: brightness(.92); }
.ec-btn[disabled] { opacity: .5; cursor: not-allowed; filter: none; }
.ec-btn-primary { background: var(--dsw-alias-brand-primary, #5b6cff); color: #fff; }
.ec-btn-primary:hover { filter: brightness(1.05); }
.ec-btn-outline { background: transparent; border-color: var(--dsw-alias-border-l2, #cfd4da); }
.ec-btn-ghost { background: transparent; color: var(--dsw-alias-label-secondary, #5c6370); }
.ec-btn-ghost:hover { background: var(--dsw-alias-bg-layer-2, #f2f4f7); }
.ec-btn-danger { background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5484d) 12%, transparent); color: var(--dsw-alias-state-error-primary, #e5484d); }
.ec-btn-sm { padding: 3px 9px; font-size: 12px; border-radius: 7px; }
.ec-btn-block { width: 100%; }
.ec-input, .ec-textarea, .ec-select {
  width: 100%; font: inherit; font-size: 13.5px; color: inherit;
  background: var(--dsw-alias-bg-base, #fff);
  border: 1px solid var(--dsw-alias-border-l2, #cfd4da);
  border-radius: var(--ec-radius-sm); padding: 7px 10px; outline: none;
  transition: border-color .15s, box-shadow .15s;
}
.ec-input:focus, .ec-textarea:focus, .ec-select:focus {
  border-color: var(--dsw-alias-brand-primary, #5b6cff);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) 16%, transparent);
}
.ec-textarea { min-height: 120px; resize: vertical; line-height: 1.6; }
.ec-pill {
  display: inline-flex; align-items: center; gap: 4px; border-radius: 999px;
  padding: 1px 9px; font-size: 11.5px; font-weight: 560; line-height: 1.7;
  background: var(--dsw-alias-bg-layer-2, #f2f4f7); color: var(--dsw-alias-label-secondary, #5c6370);
  border: 1px solid transparent; white-space: nowrap;
}
.ec-pill-brand { background: color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) 13%, transparent); color: var(--dsw-alias-brand-primary, #5b6cff); }
.ec-pill-ok { background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #22a06b) 13%, transparent); color: var(--dsw-alias-state-success-primary, #22a06b); }
.ec-pill-warn { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #d98a00) 14%, transparent); color: var(--dsw-alias-state-warn-primary, #d98a00); }
.ec-pill-bad { background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5484d) 12%, transparent); color: var(--dsw-alias-state-error-primary, #e5484d); }
.ec-progress { height: 6px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2, #f2f4f7); overflow: hidden; }
.ec-progress > span { display: block; height: 100%; border-radius: 999px; background: var(--ec-brand); transition: width .25s; }
.ec-hr { border: 0; border-top: 1px solid var(--dsw-alias-border-l1, #e5e8ec); margin: 12px 0; }
.ec-option {
  display: flex; align-items: flex-start; gap: 9px; width: 100%; text-align: left;
  padding: 9px 12px; border-radius: var(--ec-radius-sm); cursor: pointer;
  border: 1px solid var(--dsw-alias-border-l1, #e5e8ec);
  background: var(--dsw-alias-bg-base, #fff); font: inherit; font-size: 13.5px; color: inherit;
  transition: border-color .12s, background .12s;
}
.ec-option:hover { border-color: var(--dsw-alias-border-l2, #cfd4da); }
.ec-option[data-state="selected"] { border-color: var(--dsw-alias-brand-primary, #5b6cff); background: color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) 7%, transparent); }
.ec-option[data-state="correct"] { border-color: var(--dsw-alias-state-success-primary, #22a06b); background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #22a06b) 9%, transparent); }
.ec-option[data-state="wrong"] { border-color: var(--dsw-alias-state-error-primary, #e5484d); background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5484d) 8%, transparent); }
.ec-option-key {
  flex: 0 0 20px; height: 20px; border-radius: 50%; display: inline-flex;
  align-items: center; justify-content: center; font-size: 11.5px; font-weight: 700;
  background: var(--dsw-alias-bg-layer-2, #f2f4f7); color: var(--dsw-alias-label-secondary, #5c6370);
}
.ec-option[data-state="selected"] .ec-option-key,
.ec-option[data-state="correct"] .ec-option-key { background: var(--ec-brand); color: #fff; }
.ec-option[data-state="wrong"] .ec-option-key { background: var(--ec-bad); color: #fff; }
.ec-list { display: flex; flex-direction: column; gap: 8px; }
.ec-list-item {
  display: flex; align-items: center; gap: 10px; padding: 9px 12px;
  border: 1px solid var(--dsw-alias-border-l1, #e5e8ec); border-radius: var(--ec-radius-sm);
  background: var(--dsw-alias-bg-base, #fff); cursor: pointer; text-align: left;
  font: inherit; color: inherit; width: 100%;
}
.ec-list-item:hover { border-color: var(--dsw-alias-border-l2, #cfd4da); }
.ec-list-item[data-active="true"] { border-color: var(--dsw-alias-brand-primary, #5b6cff); background: color-mix(in srgb, var(--dsw-alias-brand-primary, #5b6cff) 6%, transparent); }
.ec-scroll-x { overflow-x: auto; -webkit-overflow-scrolling: touch; }
.ec-empty { padding: 28px 16px; text-align: center; color: var(--dsw-alias-label-secondary, #5c6370); font-size: 13px; }
.ec-empty-title { font-size: 14px; font-weight: 600; color: var(--dsw-alias-label-primary, #1f2329); margin-bottom: 4px; }
.ec-split { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
@media (min-width: 1020px) {
  .ec-split-2 { grid-template-columns: minmax(0, 1.05fr) minmax(0, .95fr); }
  .ec-split-side { grid-template-columns: 280px minmax(0, 1fr); }
}
.ec-overlay {
  position: fixed; inset: 0; z-index: 60; display: flex; align-items: center;
  justify-content: center; padding: 20px;
  background: color-mix(in srgb, #000 46%, transparent);
}
.ec-modal {
  width: min(760px, 100%); max-height: min(86vh, 900px); overflow: auto;
  background: var(--dsw-alias-bg-overlay, #fff);
  border: 1px solid var(--dsw-alias-border-l1, #e5e8ec);
  border-radius: 14px; padding: 18px 20px;
  box-shadow: 0 24px 64px rgba(0, 0, 0, .28);
}
.ec-toast-wrap { position: fixed; right: 18px; bottom: 18px; z-index: 80; display: flex; flex-direction: column; gap: 8px; }
.ec-toast {
  min-width: 200px; max-width: 340px; padding: 9px 13px; border-radius: 10px;
  background: var(--dsw-alias-bg-overlay, #1f2329); color: var(--dsw-alias-label-primary, #fff);
  border: 1px solid var(--dsw-alias-border-l1, transparent);
  box-shadow: 0 8px 26px rgba(0, 0, 0, .18); font-size: 13px;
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
  background: var(--dsw-alias-bg-layer-2, #242424); border: 1px solid var(--dsw-alias-border-l1, #888);
  border-radius: 12px; padding: 12px; box-shadow: 0 16px 48px rgba(0, 0, 0, .38); }
.ec-lookup-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
.ec-lookup-word { font-family: var(--dsw-specific-mono-font-family, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 16px; font-weight: 600; color: var(--dsw-alias-label-primary, #eee); }
.ec-lookup-actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
.ec-lookup-ai { border-top: 1px dashed var(--dsw-alias-border-l1, #666); margin-top: 10px; padding-top: 8px; }
.ec-article { cursor: text; }
.ec-kbd {
  font-family: ui-monospace, Menlo, monospace; font-size: 11px; padding: 1px 5px;
  border-radius: 4px; border: 1px solid var(--dsw-alias-border-l2, #cfd4da);
  background: var(--dsw-alias-bg-layer-2, #f2f4f7);
}
.ec-badge-ai {
  display: inline-flex; align-items: center; gap: 4px; font-size: 11px;
  color: var(--dsw-alias-brand-primary, #5b6cff); font-weight: 600;
}
.ec-ring-label { font-size: 15px; font-weight: 700; fill: var(--dsw-alias-label-primary, #1f2329); }
.ec-ring-sub { font-size: 9px; fill: var(--dsw-alias-label-secondary, #5c6370); }
.ec-article { font-size: 14.5px; line-height: 1.85; color: var(--dsw-alias-label-primary, #1f2329); }
.ec-article p { margin: 0 0 .8em; }
.ec-article .ec-para-mark { color: var(--dsw-alias-brand-primary, #5b6cff); font-weight: 700; margin-right: 6px; }
.ec-blank {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 86px; height: 22px; margin: 0 3px; padding: 0 6px;
  border-bottom: 1.5px solid var(--dsw-alias-brand-primary, #5b6cff);
  font-size: 12.5px; color: var(--dsw-alias-brand-primary, #5b6cff); vertical-align: baseline;
}
.ec-script-line { display: flex; gap: 10px; padding: 4px 0; }
.ec-speaker { flex: 0 0 26px; font-size: 11.5px; font-weight: 700; color: var(--dsw-alias-label-tertiary, #8a8f98); padding-top: 2px; }
.ec-script-text { flex: 1 1 auto; min-width: 0; }
.ec-mark { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #d98a00) 26%, transparent); border-radius: 3px; padding: 0 1px; }
.ec-flame { color: var(--dsw-alias-state-warn-primary, #d98a00); }
.ec-stat-value { font-size: 22px; font-weight: 700; letter-spacing: -.3px; line-height: 1.15; }
.ec-stat-label { font-size: 11.5px; color: var(--dsw-alias-label-secondary, #5c6370); }
.ec-divider-label { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--dsw-alias-label-tertiary, #8a8f98); }
.ec-divider-label::before, .ec-divider-label::after { content: ""; flex: 1 1 auto; border-top: 1px solid var(--dsw-alias-border-l1, #e5e8ec); }
.ec-linkish { border: 0; background: none; padding: 0; font: inherit; color: var(--dsw-alias-brand-primary, #5b6cff); cursor: pointer; }
.ec-linkish:hover { text-decoration: underline; }
.ec-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
`);
