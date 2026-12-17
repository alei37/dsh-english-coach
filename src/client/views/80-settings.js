// ===== SettingsView：学习设置 / 备考设置 / 使用指南 / 数据管理 / 关于 =====
// 由 scripts/build-client.mjs 拼入 Client 的单一 factory 闭包：
// 禁止 import/export/JSX/require/第三方库/顶层 await/顶层副作用；顶层只允许
// 声明与 CSS_CHUNKS.push；其它顶层标识符一律带 Settings 前缀，避免撞名。
// 网络只走 props.api；持久化设置走 POST /settings；本地数据走 /data/export、
// /data/import、/data/reset；唯一允许的 DOM 创建是导出时下载用的 <a> 标签。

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

// ---------------------------------------------------------------------------
// 常量与纯函数（全部 Settings 前缀，与其它视图共享同一闭包）
// ---------------------------------------------------------------------------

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
// 双轨备考（2026-12）：轨道白名单、雅思目标分默认值与快捷档位。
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
    // 双轨备考（后端 profile 新增 4 个字段；旧宿主缺字段时以下默认值即历史行为）。
    // ieltsExamDate 用 null 表示未设置，与 POST /settings 的契约 'YYYY-MM-DD' | null 一致。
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


// ---------------------------------------------------------------------------
// SettingsView
// ---------------------------------------------------------------------------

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
        // skip entries that cannot be written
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
    // best-effort cleanup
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

  // props 刷新后把草稿同步成服务端最新值；用户有未保存编辑时不覆盖草稿。
  React.useEffect(() => {
    if (settingsTouchedRef.current) return;
    setDraftSettings(SettingsNormalizeSettings(props.settings));
  }, [props.settings]);
  React.useEffect(() => {
    if (profileTouchedRef.current) return;
    setDraftProfile(SettingsDraftProfile(props.profile));
  }, [props.profile]);

  const voices = React.useMemo(() => SettingsVoiceOptions(), [voiceNonce]);

  // Voice lists load asynchronously in Chromium; refresh the list twice so the
  // user can pick a local voice without pressing Refresh manually.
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

  // ---- 学习设置 ----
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

  // ---- 备考设置 ----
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

  // ---- 数据管理 ----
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

  // 导出 Anki 兼容 CSV：word,phonetic,translation,tags（UTF-8 BOM，Excel/Anki 均可直接读）。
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
      // Guard against huge files freezing the main thread and against the 2MB
      // request body cap on the host import endpoint.
      if (file.size > 2 * 1024 * 1024) {
        toast(L('备份文件超过 2MB，无法导入。', 'Backup file exceeds 2MB and cannot be imported.'), 'error');
        return;
      }
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('invalid shape');
      const state = SettingsExportState(parsed);
      // Reject arbitrary JSON objects: importing {} would wipe all learning
      // data once the host normalizer fills in defaults.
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
      // Strip the browser-only snapshot before uploading; the host state
      // schema has no clientLocal field and the bundle must stay under 2MB.
      const { clientLocal, ...stateForServer } = pendingImport.state;
      const result = await api.post('/data/import', { state: stateForServer });
      const words = Number(result && result.words) || pendingImport.words;
      // Import is a full replace, so clear local records first, then restore
      // exactly what the backup carried (避免新旧本机记录混合).
      SettingsLocalClear();
      const restoredLocal = SettingsLocalRestore(pendingImport.clientLocal || clientLocal);
      // Clear unsaved drafts so the sync effect adopts the freshly imported data
      // instead of a stale old draft clobbering it on the next save.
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

  // ---- 渲染小工具 ----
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

    // 双倒计时预览：雅思轨道时雅思在前；缺日期的项显示占位。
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
