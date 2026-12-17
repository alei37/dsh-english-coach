/**
 * lib/routes.js — HTTP API（前缀路由 /english-coach/api）
 *
 * 只注册一条前缀路由，统一 JSON 信封：{ ok:true, data } / { ok:false, error:{ code, message } }。
 * 端点、入参、出参见 docs/CONTRACT.md §6；所有写操作后落盘。
 */

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { AiError } from './ai.js';
import { EXAM_TRACKS, MISTAKE_CAUSES, OUTPUT_KINDS, isReservedWordKey, normalizeRealPractice } from './store.js';
import { buildQueueWithSuggestions } from './review-queue.js';

const PREFIX = '/english-coach/api';
const MEDIA_PREFIX = PREFIX + '/media/listening';
const WORD_MEDIA_PREFIX = PREFIX + '/word-audio';
const MAX_BODY_BYTES = 2 * 1024 * 1024;
const AI_STATUS = {
  AI_UNAVAILABLE: 503,
  AI_TIMEOUT: 504,
  AI_RATE_LIMITED: 429,
  AI_BAD_RESPONSE: 502,
  AI_FAILED: 502,
};
const DEFAULT_TABS = [
  'dashboard',
  'stats',
  'vocabulary',
  'listening',
  'reading',
  'writing',
  'translation',
  'speaking',
  'shadowing',
  'settings',
];
const MAX_ESSAY_SAVE = 8000;
const MAX_HISTORY = 50;

/** HTTP 层错误：携带状态码与业务错误码。 */
class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
  }
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function str(value, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

function list(value) {
  return Array.isArray(value) ? value : [];
}

function nowIso() {
  return new Date().toISOString();
}

/** 严格 YYYY-MM-DD（2026-02-30 这类滚动日期视为非法）。 */
function isDateOnly(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return false;
  const normalized = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
  return normalized === value;
}

function roundHalf(value) {
  return Math.round(value * 2) / 2;
}

function clampNumber(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function clampInt(value, min, max, fallback) {
  return Math.round(clampNumber(value, min, max, fallback));
}

function secondsOf(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 172800) return 0;
  return Math.round(n);
}

function minutesOf(seconds) {
  return Math.round((seconds / 60) * 10) / 10;
}

function requireString(value, field, maxLength = 200) {
  if (typeof value !== 'string') throw new HttpError(400, 'BAD_REQUEST', `${field} 必须是字符串`);
  const trimmed = value.trim();
  if (trimmed === '') throw new HttpError(400, 'BAD_REQUEST', `${field} 不能为空`);
  if (trimmed.length > maxLength) throw new HttpError(400, 'BAD_REQUEST', `${field} 过长（上限 ${maxLength} 字符）`);
  return trimmed;
}

/** 词条 key 只允许普通词典词，禁止原型链保留名。 */
function requireWord(value, field = 'word') {
  const word = requireString(value, field, 64);
  if (isReservedWordKey(word)) throw new HttpError(400, 'BAD_REQUEST', `${field} 不是合法单词`);
  return word;
}

/** 可选长文本：缺省返回空串，非字符串或超长报 400。 */
function optionalLongText(value, field, maxLength) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') throw new HttpError(400, 'BAD_REQUEST', `${field} 必须是字符串`);
  if (value.length > maxLength) throw new HttpError(400, 'BAD_REQUEST', `${field} 过长（上限 ${maxLength} 字符）`);
  return value;
}

function requireText(value, field, maxLength) {
  if (typeof value !== 'string') throw new HttpError(400, 'BAD_REQUEST', `${field} 必须是字符串`);
  if (value.trim() === '') throw new HttpError(400, 'BAD_REQUEST', `${field} 不能为空`);
  if (value.length > maxLength) throw new HttpError(400, 'BAD_REQUEST', `${field} 过长（上限 ${maxLength} 字符）`);
  return value;
}

function answerMap(value) {
  if (value === undefined || value === null) return {};
  if (!isRecord(value)) throw new HttpError(400, 'BAD_REQUEST', 'answers 必须是对象');
  const out = {};
  for (const [key, raw] of Object.entries(value)) {
    if (typeof raw === 'string') out[key] = raw;
    else if (raw === null || raw === undefined) out[key] = '';
    else out[key] = String(raw);
  }
  return out;
}

function compareQueueCards(a, b) {
  const aNew = a?.card?.srs?.state === 'new' ? 1 : 0;
  const bNew = b?.card?.srs?.state === 'new' ? 1 : 0;
  if (aNew !== bNew) return aNew - bNew;
  if (aNew === 0) {
    const da = Date.parse(str(a?.card?.srs?.due));
    const db = Date.parse(str(b?.card?.srs?.due));
    if (Number.isFinite(da) && Number.isFinite(db) && da !== db) return da - db;
  } else {
    const da = Date.parse(str(a?.card?.addedAt));
    const db = Date.parse(str(b?.card?.addedAt));
    if (Number.isFinite(da) && Number.isFinite(db) && da !== db) return da - db;
  }
  return str(a?.card?.word).localeCompare(str(b?.card?.word));
}

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/** Prefix match on a path boundary: `/word-audio` must not swallow `/word-audioX`. */
function matchesPathPrefix(rawUrl, prefix) {
  const url = str(rawUrl, '');
  if (!url.startsWith(prefix)) return false;
  const next = url.charAt(prefix.length);
  return next === '' || next === '/' || next === '?';
}

/**
 * 写接口的同源 / CSRF 防护。
 * DSH host-webserver 不做全局鉴权，若不在插件层校验，任意网页都能用 no-cors
 * simple request 触发 POST（例如 /data/reset 清空学习数据）。规则：
 *  - 有 Origin/Referer 时必须与 Host 同源；
 *  - 有 Sec-Fetch-Site 时必须为 same-origin/none；
 *  - 必须声明 Content-Type: application/json（no-cors 请求无法设置该头）。
 * 兼容测试/宿主预解析场景：headers 为空对象时视为内部调用，跳过。
 */
function assertWriteRequest(req) {
  const headers = req && req.headers;
  if (!headers || typeof headers !== 'object' || Object.keys(headers).length === 0) return;
  const host = str(headers['x-forwarded-host']) || str(headers.host);
  const site = str(headers['sec-fetch-site']).toLowerCase();
  const origin = str(headers.origin);
  const referer = str(headers.referer);
  let sourceHost = '';
  if (origin !== '') {
    try {
      sourceHost = new URL(origin).host;
    } catch {
      throw new HttpError(403, 'FORBIDDEN', '跨站请求被拒绝');
    }
  } else if (referer !== '') {
    try {
      sourceHost = new URL(referer).host;
    } catch {
      throw new HttpError(403, 'FORBIDDEN', '跨站请求被拒绝');
    }
  }
  if (sourceHost !== '') {
    if (host === '' || sourceHost !== host) throw new HttpError(403, 'FORBIDDEN', '跨站请求被拒绝');
  } else if (site !== '' && site !== 'same-origin' && site !== 'none') {
    throw new HttpError(403, 'FORBIDDEN', '跨站请求被拒绝');
  }
  const contentType = str(headers['content-type']).toLowerCase();
  if (!contentType.startsWith('application/json')) {
    throw new HttpError(415, 'UNSUPPORTED_MEDIA_TYPE', '写接口需要 Content-Type: application/json');
  }
}

/** 读取并解析 JSON 请求体（上限 2MB）。 */
async function readJsonBody(req) {
  // 兼容宿主/测试框架预解析的 body。
  if (req.body !== undefined && req.body !== null && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === 'string') {
    try {
      const parsed = JSON.parse(req.body);
      if (!isRecord(parsed)) throw new HttpError(400, 'BAD_JSON', '请求体必须是 JSON 对象');
      return parsed;
    } catch (err) {
      if (err instanceof HttpError) throw err;
      throw new HttpError(400, 'BAD_JSON', '请求体不是合法 JSON');
    }
  }
  if (Buffer.isBuffer(req.body)) {
    try {
      const parsed = JSON.parse(req.body.toString('utf8'));
      if (!isRecord(parsed)) throw new HttpError(400, 'BAD_JSON', '请求体必须是 JSON 对象');
      return parsed;
    } catch (err) {
      if (err instanceof HttpError) throw err;
      throw new HttpError(400, 'BAD_JSON', '请求体不是合法 JSON');
    }
  }
  const chunks = [];
  let size = 0;
  try {
    for await (const chunk of req) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      size += buf.length;
      if (size > MAX_BODY_BYTES) {
        throw new HttpError(413, 'PAYLOAD_TOO_LARGE', '请求体超过 2MB 上限');
      }
      chunks.push(buf);
    }
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(400, 'BAD_REQUEST', '读取请求体失败');
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (raw.trim() === '') return {};
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new HttpError(400, 'BAD_JSON', '请求体不是合法 JSON');
  }
  if (!isRecord(parsed)) throw new HttpError(400, 'BAD_JSON', '请求体必须是 JSON 对象');
  return parsed;
}

/** 写响应（统一响应头）。 */
function sendJson(res, status, payload) {
  let text;
  try {
    text = JSON.stringify(payload);
  } catch (err) {
    console.error('[dsh-english-coach] routes: 序列化响应失败', err);
    text = JSON.stringify({ ok: false, error: { code: 'INTERNAL', message: '响应序列化失败' } });
    status = 500;
  }
  const headers = {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(text),
  };
  if (typeof res.writeHead === 'function') {
    res.writeHead(status, headers);
  } else if (typeof res.setHeader === 'function') {
    res.statusCode = status;
    for (const [name, value] of Object.entries(headers)) res.setHeader(name, value);
  }
  if (typeof res.end === 'function') res.end(text);
}

function sendOk(res, data) {
  sendJson(res, 200, { ok: true, data });
}

function sendError(res, status, code, message) {
  sendJson(res, status, { ok: false, error: { code, message } });
}

function errorPayload(err) {
  if (err instanceof AiError) {
    return { status: AI_STATUS[err.code] ?? 502, code: err.code, message: err.message || 'AI 调用失败' };
  }
  if (isRecord(err) && typeof err.code === 'string' && Object.prototype.hasOwnProperty.call(AI_STATUS, err.code)) {
    return { status: AI_STATUS[err.code], code: err.code, message: str(err.message, 'AI 调用失败') };
  }
  return null;
}

/**
 * 注册 HTTP 路由。
 * @param {{webServer:object, store:object, words:object, content:object, srs:object, ai:Function|object, dataDir:string, logger?:object}} deps
 * @returns {() => void} 清理函数
 */
export function registerRoutes({ webServer, store, words, content, srs, ai, dataDir, assetsDir, mediaDir, wordAudio, logger } = {}) {
  if (webServer === null || typeof webServer !== 'object' || typeof webServer.register !== 'function') {
    throw new Error('registerRoutes: 需要 webServer 服务（webServer.register）');
  }
  if (store === null || typeof store !== 'object') throw new Error('registerRoutes: 需要 store');
  void dataDir;
  void logger;

  const startedAt = Date.now();
  const getAi = typeof ai === 'function' ? ai : () => ai;
  const packageJsonPath = fileURLToPath(new URL('../package.json', import.meta.url));
  let cachedVersion = null;

  // ---------- open prompt bank (static asset, read-only) ----------

  const OPEN_PROMPT_EXAMS = ['cet6', 'ielts'];
  const OPEN_PROMPT_KINDS = ['writing', 'translation', 'speaking'];
  const openPromptsFile = typeof assetsDir === 'string' && assetsDir !== ''
    ? path.join(assetsDir, 'open-prompts.json')
    : '';
  let openPromptsCache = { key: '', data: null };

  /** 只保留题库必需的字段，且长度有界；非法条目直接丢弃。 */
  function normalizeOpenPrompts(raw) {
    const source = isRecord(raw) ? raw : {};
    const items = Array.isArray(source.items) ? source.items : [];
    const seen = new Set();
    const out = [];
    for (const item of items) {
      if (!isRecord(item)) continue;
      const id = str(item.id).slice(0, 64);
      const exam = str(item.exam).toLowerCase();
      const kind = str(item.kind).toLowerCase();
      const prompt = str(item.prompt).trim().slice(0, 4000);
      if (id === '' || seen.has(id) || !OPEN_PROMPT_EXAMS.includes(exam) || !OPEN_PROMPT_KINDS.includes(kind) || prompt === '') continue;
      seen.add(id);
      out.push({
        id,
        exam,
        kind,
        subtype: str(item.subtype).slice(0, 24),
        year: clampInt(item.year, 0, 2100, 0),
        month: clampInt(item.month, 0, 12, 0),
        set: clampInt(item.set, 0, 20, 0),
        title: str(item.title).slice(0, 200),
        titleEn: str(item.titleEn).slice(0, 200),
        prompt,
        promptCn: str(item.promptCn).slice(0, 2000),
        sourceCn: str(item.sourceCn).slice(0, 2500),
        referenceEn: str(item.referenceEn).slice(0, 2500),
        minutes: clampInt(item.minutes, 0, 240, 0),
        minWords: clampInt(item.minWords, 0, 1000, 0),
        maxWords: clampInt(item.maxWords, 0, 1000, 0),
        targetBand: str(item.targetBand).slice(0, 16),
        parts: Array.isArray(item.parts) ? item.parts.map((part) => str(part).slice(0, 300)).filter((part) => part !== '').slice(0, 6) : [],
        source: str(item.source).slice(0, 500),
      });
    }
    return {
      version: clampInt(source.version, 0, 1000, 1),
      updatedAt: str(source.updatedAt).slice(0, 40) || null,
      total: out.length,
      items: out,
    };
  }

  function loadOpenPrompts() {
    if (openPromptsFile === '') return { version: 1, updatedAt: null, total: 0, items: [] };
    try {
      const stat = fs.statSync(openPromptsFile);
      const key = `${stat.mtimeMs}:${stat.size}`;
      if (openPromptsCache.key === key && openPromptsCache.data !== null) return openPromptsCache.data;
      const data = normalizeOpenPrompts(JSON.parse(fs.readFileSync(openPromptsFile, 'utf8')));
      openPromptsCache = { key, data };
      return data;
    } catch (error) {
      return { version: 1, updatedAt: null, total: 0, items: [] };
    }
  }

  function openPrompts({ query }) {
    const bank = loadOpenPrompts();
    const exam = str(query.get('exam')).trim();
    const kind = str(query.get('kind')).trim();
    const items = bank.items.filter((item) =>
      (exam === '' || item.exam === exam) && (kind === '' || item.kind === kind));
    return { version: bank.version, updatedAt: bank.updatedAt, total: items.length, items };
  }

  function version() {
    if (cachedVersion !== null) return cachedVersion;
    try {
      const parsed = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
      cachedVersion = str(parsed.version);
    } catch {
      cachedVersion = '';
    }
    return cachedVersion;
  }

  function getAiModule() {
    try {
      const module = getAi();
      return isRecord(module) ? module : null;
    } catch {
      return null;
    }
  }

  function aiAvailable() {
    const module = getAiModule();
    if (module === null || typeof module.available !== 'function') return false;
    try {
      return module.available() === true;
    } catch {
      return false;
    }
  }

  function aiLabel() {
    const module = getAiModule();
    if (module === null || typeof module.modelLabel !== 'function') return '';
    try {
      return str(module.modelLabel());
    } catch {
      return '';
    }
  }

  function requireAi() {
    const module = getAiModule();
    if (module === null || !aiAvailable()) {
      throw new HttpError(503, 'AI_UNAVAILABLE', 'AI 服务不可用：请先在设置中配置默认模型');
    }
    return module;
  }

  function aiFailure(err) {
    console.error('[dsh-english-coach] routes: AI 调用失败', err);
    const mapped = errorPayload(err);
    if (mapped !== null) return { code: mapped.code, message: mapped.message };
    return { code: 'AI_FAILED', message: err instanceof Error ? err.message : 'AI 调用失败' };
  }

  async function persist() {
    try {
      if (typeof store.save === 'function') await store.save();
    } catch (err) {
      console.error('[dsh-english-coach] routes: 保存 state 失败', err);
      // 写请求必须让用户/客户端知道没有落盘，否则会误以为已保存。
      throw new HttpError(500, 'SAVE_FAILED', '学习数据保存失败，请检查磁盘空间或权限后重试');
    }
  }

  function state() {
    return store.state;
  }

  function wordEntry(word) {
    if (words === null || typeof words !== 'object' || typeof words.get !== 'function') return null;
    try {
      return words.get(word) ?? null;
    } catch {
      return null;
    }
  }

  function inBook(word) {
    const key = str(word).trim().toLowerCase();
    return key !== '' && isRecord(state().words) && state().words[key] !== undefined;
  }

  function practiceGroup(name) {
    const practice = state().practice;
    if (!isRecord(practice)) state().practice = {};
    if (!isRecord(state().practice[name])) state().practice[name] = {};
    return state().practice[name];
  }

  /** Cheap counts for the UI cards; the full payloads stay behind /data/*. */
  function realSummary() {
    try {
      const reading = content?.realReading?.() || null;
      const listening = content?.realListening?.() || null;
      const shadowing = content?.shadowing?.() || null;
      const readingPapers = list(reading && reading.papers);
      let readingSections = 0;
      for (const paper of readingPapers) readingSections += list(paper && paper.sections).length;
      const listeningPapers = listening === null
        ? 0
        : Object.keys(listening).filter((key) => key.charAt(0) !== '_').length;
      const shadowingSections = list(shadowing && shadowing.sections).length;
      let shadowingSentences = 0;
      for (const section of list(shadowing && shadowing.sections)) shadowingSentences += list(section && section.sentences).length;
      return { readingPapers: readingPapers.length, readingSections, listeningPapers, shadowingSections, shadowingSentences };
    } catch (err) {
      console.error('[dsh-english-coach] routes: realSummary 失败', err);
      return { readingPapers: 0, readingSections: 0, listeningPapers: 0, shadowingSections: 0, shadowingSentences: 0 };
    }
  }

  function wordsInfo() {
    const size = clampInt(words?.size, 0, 10_000_000, 0);
    const counts = isRecord(words?.counts) ? words.counts : {};
    return {
      total: size,
      counts: {
        cet4: clampInt(counts.cet4, 0, 10_000_000, 0),
        cet6: clampInt(counts.cet6, 0, 10_000_000, 0),
        ielts: clampInt(counts.ielts, 0, 10_000_000, 0),
        both: clampInt(counts.both, 0, 10_000_000, 0),
      },
    };
  }

  /** profile.examTrack → 合法轨道（旧 state 缺字段时按六级）。 */
  function examTrackOf(profile) {
    return EXAM_TRACKS.includes(profile?.examTrack) ? profile.examTrack : 'cet6';
  }

  function statsOf() {
    let base = {};
    try {
      base = typeof srs?.stats === 'function' ? srs.stats(state(), new Date()) : {};
    } catch (err) {
      console.error('[dsh-english-coach] routes: srs.stats 失败', err);
      base = {};
    }
    try {
      if (typeof words?.countNewCandidates === 'function') {
        const book = isRecord(state().words) ? state().words : {};
        const profile = isRecord(state().profile) ? state().profile : {};
        base.availableNew = words.countNewCandidates(Object.keys(book), {
          track: examTrackOf(profile),
          skipBasic: profile.skipBasicWords === true,
        });
      }
    } catch (err) {
      console.error('[dsh-english-coach] routes: 统计可学新词失败', err);
    }
    return base;
  }

  // ---------- bootstrap / health ----------

  function bootstrap() {
    const profile = state().profile;
    const stats = statsOf();
    return {
      profile,
      stats,
      settings: state().settings,
      realPractice: state().realPractice,
      realSummary: realSummary(),
      outputSummary: outputSummary(),
      words: wordsInfo(),
      ai: { available: aiAvailable(), model: aiLabel() },
      today: typeof store.today === 'function' ? store.today() : nowIso().slice(0, 10),
      tabs: [...DEFAULT_TABS],
      exam: {
        date: str(profile?.examDate),
        daysLeft: clampInt(stats?.exam?.daysLeft, 0, 10000, 0),
        track: examTrackOf(profile),
        ielts: {
          date: str(profile?.ieltsExamDate) || null,
          daysLeft: Number.isFinite(Number(stats?.exam?.ielts?.daysLeft))
            ? Number(stats.exam.ielts.daysLeft)
            : null,
          targetBand: clampNumber(profile?.ieltsTargetBand, 4, 9, 6.5),
        },
      },
    };
  }

  function health() {
    return {
      ok: true,
      version: version(),
      uptimeSec: Math.max(0, Math.round((Date.now() - startedAt) / 1000)),
      wordsLoaded: clampInt(words?.size, 0, 10_000_000, 0),
      aiAvailable: aiAvailable(),
    };
  }

  // ---------- words ----------

  function searchWords({ query }) {
    const q = str(query.get('q')).trim().slice(0, 64);
    const limit = clampInt(query.get('limit'), 1, 50, 20);
    if (q === '') return { query: '', results: [] };
    let results = [];
    if (typeof words?.search === 'function') {
      try {
        results = list(words.search(q, limit)).filter(isRecord);
      } catch (err) {
        console.error('[dsh-english-coach] routes: words.search 失败', err);
      }
    }
    return {
      query: q,
      results: results.map((entry) => ({ ...entry, inBook: inBook(entry.word) })),
    };
  }

  function listWords({ query }) {
    const q = str(query.get('query')).trim().toLowerCase();
    const tag = str(query.get('tag')).trim().toLowerCase();
    const limit = clampInt(query.get('limit'), 1, 200, 50);
    const offset = clampInt(query.get('offset'), 0, 1_000_000, 0);
    const cards = Object.entries(isRecord(state().words) ? state().words : {}).map(([key, card]) => ({ key, card }));
    const filtered = cards.filter(({ card }) => {
      if (!isRecord(card)) return false;
      if (q !== '') {
        const entry = wordEntry(card.word);
        const haystack = `${str(card.word)} ${str(entry?.translation)}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (tag !== '') {
        const entry = wordEntry(card.word);
        const tags = list(entry?.tags).map((item) => str(item).toLowerCase());
        if (!tags.includes(tag)) return false;
      }
      return true;
    });
    filtered.sort(compareQueueCards);
    return {
      total: filtered.length,
      items: filtered.slice(offset, offset + limit).map(({ card }) => {
        const entry = wordEntry(card.word);
        return {
          word: card.word,
          entry,
          addedAt: card.addedAt,
          source: card.source,
          context: card.context,
          contextTranslation: card.contextTranslation,
          collins: card.collins,
          frq: card.frq,
          srs: card.srs,
        };
      }),
    };
  }

  async function prefetchWordAudio({ body }) {
    if (!wordAudio || typeof wordAudio.prefetch !== 'function') {
      return { requested: 0, cached: 0, failed: 0, available: false };
    }
    const words = list(body.words);
    const limit = clampInt(body.limit, 1, 500, 200);
    // Warm the cache in the background: the client fire-and-forgets this call,
    // and an offline host must never hold the HTTP request open for the budget.
    void Promise.resolve(wordAudio.prefetch(words, limit)).catch((error) => {
      console.error('[dsh-english-coach] routes: 发音预热失败', error);
    });
    return { requested: Math.min(words.length, limit), cached: 0, failed: 0, skipped: 0, background: true, available: true };
  }

  async function addWord({ body }) {
    const word = requireWord(body.word);
    const entry = wordEntry(word);
    const result = store.ensureWord(word, {
      entry,
      context: str(body.context).slice(0, 500),
      contextTranslation: str(body.contextTranslation).slice(0, 500),
      source: ['lookup', 'practice', 'tool'].includes(body.source) ? body.source : 'lookup',
    });
    if (result.created) {
      store.pushActivity({
        kind: 'word',
        label: `加入生词本：${result.card.word}`,
        detail: wordEntry(result.card.word)?.translation ?? '',
      });
    }
    await persist();
    if (wordAudio && typeof wordAudio.ensureAudio === 'function') {
      try {
        Promise.resolve(wordAudio.ensureAudio(word)).catch(() => {});
      } catch {
        // non-fatal
      }
    }
    return { word: result.card.word, entry, created: result.created };
  }

  async function removeWord({ body }) {
    const word = requireWord(body.word);
    const removed = store.removeWord(word);
    await persist();
    return { removed };
  }

  async function resetWordSrs({ body }) {
    const word = requireWord(body.word);
    const next = store.resetWordSrs(word);
    if (next === null) throw new HttpError(404, 'NOT_FOUND', `生词本中没有 ${word}`);
    await persist();
    return { word: word.trim(), srs: next };
  }

  // ---------- review / stats / activity ----------

  function reviewQueue() {
    const current = state();
    const queue = buildQueueWithSuggestions({ store, srs, words });
    const newsItems = queue.news;
    const toCard = (item) => {
      const word = str(item?.word, str(item?.card?.word));
      const card = isRecord(state().words) && word ? state().words[word.toLowerCase()] : undefined;
      const suggested = Boolean(item?.suggested);
      return {
        word,
        entry: item?.entry && isRecord(item.entry) ? item.entry : wordEntry(word),
        srs: item?.srs ?? item?.card?.srs ?? card?.srs ?? null,
        context: str(card?.context),
        contextTranslation: str(card?.contextTranslation),
        source: suggested ? (str(item?.source) || 'CET-6 词库推荐') : str(card?.source),
        addedAt: str(card?.addedAt),
        isNew: Boolean(item?.isNew ?? (card?.srs?.state === 'new')),
        suggested,
      };
    };
    return {
      reviews: list(queue.reviews).map(toCard),
      news: newsItems.map(toCard),
      stats: statsOf(),
    };
  }

  async function gradeReview({ body }) {
    const word = requireWord(body.word);
    const grade = requireString(body.grade, 'grade', 16);
    if (!['again', 'hard', 'good', 'easy'].includes(grade)) {
      throw new HttpError(400, 'BAD_REQUEST', "grade 必须是 'again' | 'hard' | 'good' | 'easy'");
    }
    const key = word.toLowerCase();
    let card = isRecord(state().words) ? state().words[key] : undefined;
    // A graded card may be a dictionary suggestion that was never added to the
    // notebook (the queue proposes CET-6 words). Auto-add it first so grading
    // works end-to-end.
    if (!isRecord(card)) {
      const entry = typeof words?.get === 'function' ? words.get(word) : null;
      if (!entry) throw new HttpError(404, 'NOT_FOUND', `生词本中没有 ${word}`);
      card = store.ensureWord(card?.word ?? word, { entry, source: 'lookup' }).card;
    }
    if (typeof srs?.grade !== 'function') throw new HttpError(500, 'INTERNAL', 'SRS 服务不可用');
    const wasNew = card.srs?.state === 'new' || card.srs?.state === undefined;
    const next = srs.grade(card.srs ?? {}, grade, new Date());
    card.srs = next;
    const viaSpelling = body.via === 'spelling';
    store.bump('review', 1, 0, {
      label: viaSpelling ? `拼写听写：${card.word}（${grade}）` : `复习 ${card.word}（${grade}）`,
      detail: wordEntry(card.word)?.translation ?? '',
      pass: grade !== 'again',
    });
    if (wasNew) store.bump('newWords', 1, 0, { silent: true });
    await persist();
    return { word: card.word, srs: next, due: next.due };
  }

  function activity({ query }) {
    const limit = clampInt(query.get('limit'), 1, 200, 20);
    const items = list(state().activity);
    return { items: items.slice(Math.max(0, items.length - limit)).reverse() };
  }

  // ---------- AI ----------

  async function aiExplain({ body }) {
    const text = requireText(body.text, 'text', 6000);
    const module = requireAi();
    return module.explainSentences({
      text,
      context: str(body.context).slice(0, 2000),
      question: str(body.question).slice(0, 1000),
    });
  }

  async function aiWord({ body }) {
    const word = requireWord(body.word);
    const module = requireAi();
    return module.wordDetail({ word, context: str(body.context).slice(0, 2000) });
  }

  // ---------- output training (writing / translation / speaking) ----------

  /** 输出训练模式：显式传入优先；缺省时跟随备考轨道（双轨按六级口径起步）。 */
  function outputMode(value) {
    if (value === 'ielts') return 'ielts';
    if (value === 'cet6') return 'cet6';
    return examTrackOf(state().profile) === 'ielts' ? 'ielts' : 'cet6';
  }

  function elapsedMinutes(body) {
    const seconds = secondsOf(body.elapsedSec);
    if (seconds > 0) return Math.min(240, minutesOf(seconds));
    const duration = secondsOf(body.durationSec);
    if (duration > 0) return Math.min(240, minutesOf(duration));
    return 0;
  }

  /** 输出训练历史摘要（bootstrap 卡片用，避免整份历史下发）。 */
  function outputSummary() {
    const output = isRecord(state().output) ? state().output : {};
    const summary = { writing: 0, translation: 0, speaking: 0, lastAt: null };
    for (const kind of OUTPUT_KINDS) {
      const list = Array.isArray(output[kind]) ? output[kind] : [];
      summary[kind] = list.length;
      const last = list.length > 0 ? list[list.length - 1] : null;
      const at = str(last?.at);
      if (at !== '' && (summary.lastAt === null || at > summary.lastAt)) summary.lastAt = at;
    }
    return summary;
  }

  async function aiWriting({ body }) {
    const module = requireAi();
    const mode = outputMode(body.mode);
    const taskType = mode === 'ielts' ? (body.taskType === 'task1' ? 'task1' : 'task2') : 'essay';
    const essay = requireText(body.text, 'text', MAX_ESSAY_SAVE);
    const prompt = optionalLongText(body.prompt, 'prompt', 2000);
    const promptCn = optionalLongText(body.promptCn, 'promptCn', 2000);
    const minutes = clampInt(body.minutes, 0, 240, mode === 'ielts' ? (taskType === 'task1' ? 20 : 40) : 30);
    const targetBand = mode === 'ielts'
      ? clampNumber(body.targetBand, 4, 9, clampNumber(state().profile?.ieltsTargetBand, 4, 9, 6.5))
      : str(body.targetBand, 'B');
    const feedback = await module.gradeWriting({
      mode,
      taskType,
      essay,
      prompt,
      promptCn,
      minutes,
      minWords: clampInt(body.minWords, 0, 1000, mode === 'ielts' ? (taskType === 'task1' ? 150 : 250) : 150),
      targetBand,
    });
    const record = store.recordOutput('writing', {
      mode,
      taskType,
      prompt,
      promptCn,
      minutes,
      text: essay,
      wordCount: feedback.wordCount,
      scores: feedback,
      feedback,
    });
    const label = mode === 'ielts'
      ? `写作批改：IELTS ${taskType === 'task1' ? 'Task 1' : 'Task 2'} Band ${feedback.total}`
      : `作文批改：六级 ${feedback.total} / 15`;
    store.bump('writing', 1, elapsedMinutes(body), { label, detail: prompt.slice(0, 120), score: feedback.total });
    await persist();
    return { attempt: record };
  }

  async function aiTranslation({ body }) {
    const module = requireAi();
    const sourceCn = requireText(body.sourceCn, 'sourceCn', 2500);
    const candidateEn = requireText(body.text, 'text', 2500);
    const referenceEn = optionalLongText(body.referenceEn, 'referenceEn', 2500);
    const minutes = clampInt(body.minutes, 0, 240, 30);
    const feedback = await module.gradeTranslation({
      mode: 'cet6',
      sourceCn,
      referenceEn,
      candidateEn,
      minutes,
    });
    const record = store.recordOutput('translation', {
      mode: 'cet6',
      sourceCn,
      referenceEn,
      candidateEn,
      minutes,
      scores: feedback,
      feedback,
    });
    store.bump('translation', 1, elapsedMinutes(body), {
      label: `翻译批改：六级 ${feedback.total} / 15`,
      detail: sourceCn.slice(0, 120),
      score: feedback.total,
    });
    await persist();
    return { attempt: record };
  }

  async function aiSpeaking({ body }) {
    const module = requireAi();
    const mode = outputMode(body.mode);
    const part = ['cet', 'part1', 'part2', 'part3'].includes(body.part)
      ? body.part
      : (mode === 'ielts' ? 'part2' : 'cet');
    const transcript = requireText(body.transcript, 'transcript', 6000);
    const prompt = optionalLongText(body.prompt, 'prompt', 1000);
    const minutes = clampInt(body.minutes, 0, 120, mode === 'ielts' ? 4 : 3);
    const durationSec = secondsOf(body.durationSec);
    const feedback = await module.gradeSpeaking({
      mode,
      part,
      prompt,
      transcript,
      minutes,
      durationSec,
    });
    const record = store.recordOutput('speaking', {
      mode,
      part,
      prompt,
      transcript: feedback.transcript || transcript,
      minutes,
      durationSec,
      scores: feedback,
      feedback,
    });
    const label = mode === 'ielts'
      ? `口语批改：IELTS ${part.replace('part', 'Part ')} Band ${feedback.total}`
      : `口语批改：六级 ${feedback.total} / 15`;
    store.bump('speaking', 1, elapsedMinutes(body) || Math.round(minutes / 4), {
      label,
      detail: prompt.slice(0, 120),
      score: feedback.total,
    });
    await persist();
    return { attempt: record };
  }

  function outputHistory({ query }) {
    const requested = str(query.get('kind')).trim();
    const kind = OUTPUT_KINDS.includes(requested) ? requested : '';
    const rawLimit = query.get('limit');
    const limit = rawLimit === null || rawLimit === '' ? 20 : clampInt(rawLimit, 1, 30, 20);
    const output = isRecord(state().output) ? state().output : {};
    if (kind !== '') {
      const list = Array.isArray(output[kind]) ? output[kind] : [];
      return { kind, total: list.length, items: list.slice(-limit).reverse() };
    }
    const items = [];
    for (const name of OUTPUT_KINDS) {
      const list = Array.isArray(output[name]) ? output[name] : [];
      items.push(...list.slice(-limit));
    }
    items.sort((a, b) => str(b?.at).localeCompare(str(a?.at)));
    return { kind: '', total: items.length, items: items.slice(0, limit), counts: outputSummary() };
  }

  async function deleteOutputAttempt({ body }) {
    const kind = str(body.kind).trim();
    if (!OUTPUT_KINDS.includes(kind)) {
      throw new HttpError(400, 'BAD_REQUEST', "kind 必须是 'writing' | 'translation' | 'speaking'");
    }
    const id = requireString(body.id, 'id', 80);
    const removed = store.deleteOutput(kind, id);
    await persist();
    return { removed };
  }

  // ---------- real past-paper records (single source of truth) ----------

  function realPracticeGroup(name) {
    const current = state();
    if (!isRecord(current.realPractice)) {
      current.realPractice = { reading: {}, listening: {}, shadowing: {}, intensiveRead: {}, migratedAt: null };
    }
    if (!isRecord(current.realPractice[name])) current.realPractice[name] = {};
    return current.realPractice[name];
  }

  function realRecordId(body, field = 'id') {
    return requireString(body[field], field, 120);
  }

  /** Kind / full score for a real reading section (used for legacy records). */
  // ---------- mistakes (错题本) ----------

  /** 交卷 payload 里的 wrong[] → state.mistakes（同题覆盖，保留笔记与复盘状态）。 */
  function ingestMistakes(body, source) {
    const items = Array.isArray(body.wrong) ? body.wrong : [];
    if (items.length === 0) return 0;
    const paperId = str(body.id);
    const paperTitle = str(body.paperTitle).slice(0, 200);
    const sectionTitle = str(body.sectionTitle).slice(0, 200);
    const text = (value) => (typeof value === 'string'
      ? value
      : (typeof value === 'number' && Number.isFinite(value) ? String(value) : ''));
    const list = items
      .filter((item) => isRecord(item))
      .map((item) => ({
        source,
        paperId,
        paperTitle,
        sectionId: str(item.sectionId) || paperId,
        sectionTitle,
        questionId: text(item.questionId !== undefined ? item.questionId : (item.key !== undefined ? item.key : item.n)),
        question: text(item.question !== undefined ? item.question : item.context),
        kind: text(item.kind !== undefined ? item.kind : body.kind),
        userAnswer: text(item.userAnswer !== undefined ? item.userAnswer : item.your),
        correctAnswer: text(item.correctAnswer !== undefined ? item.correctAnswer : item.answer),
      }))
      .filter((item) => item.questionId !== '');
    return store.addMistakes(list);
  }

  function listMistakes({ query }) {
    const source = str(query.get('source'));
    const cause = str(query.get('cause'));
    const status = str(query.get('status'));
    const rawLimit = query.get('limit');
    const limit = rawLimit === null || rawLimit === '' ? 100 : clampInt(rawLimit, 1, 500, 100);
    const all = Array.isArray(state().mistakes) ? state().mistakes : [];
    const stats = { total: all.length, open: 0, resolved: 0, byCause: {} };
    for (const item of all) {
      if (item.resolved) stats.resolved += 1;
      else stats.open += 1;
      if (item.cause) stats.byCause[item.cause] = (stats.byCause[item.cause] || 0) + 1;
    }
    const items = all.filter((item) =>
      (source === '' || item.source === source)
      && (cause === '' || item.cause === cause)
      && (status === '' || status === 'all' || (status === 'resolved' ? item.resolved : !item.resolved)));
    return { total: items.length, items: items.slice(-limit).reverse(), stats };
  }

  async function updateMistakeRoute({ body }) {
    const id = requireString(body.id, 'id', 80);
    const patch = {};
    if (body.cause !== undefined) {
      if (body.cause !== '' && !MISTAKE_CAUSES.includes(body.cause)) {
        throw new HttpError(400, 'BAD_REQUEST', `cause 必须是空字符串或 ${MISTAKE_CAUSES.join(' / ')}`);
      }
      patch.cause = body.cause;
    }
    if (body.note !== undefined) patch.note = optionalLongText(body.note, 'note', 1000);
    if (body.resolved !== undefined) {
      if (typeof body.resolved !== 'boolean') throw new HttpError(400, 'BAD_REQUEST', 'resolved 必须是布尔值');
      patch.resolved = body.resolved;
    }
    const item = store.updateMistake(id, patch);
    if (!item) throw new HttpError(404, 'NOT_FOUND', '错题不存在或已删除');
    await persist();
    return { item };
  }

  async function deleteMistakeRoute({ body }) {
    const id = requireString(body.id, 'id', 80);
    const removed = store.deleteMistake(id);
    await persist();
    return { removed };
  }

  function realReadingMeta(id) {
    try {
      const data = content && typeof content.realReading === 'function' ? content.realReading() : null;
      for (const paper of list(data && data.papers)) {
        for (const section of list(paper && paper.sections)) {
          if (str(section && section.id) !== id) continue;
          const kind = ['cloze', 'matching', 'careful'].includes(section.kind) ? section.kind : 'careful';
          const weight = kind === 'cloze' ? 3.55 : kind === 'matching' ? 7.1 : 14.2;
          const count = kind === 'cloze'
            ? list(section.qnums).length
            : kind === 'matching'
              ? list(section.statements).length
              : list(section.questions).length;
          return { kind, maxScore: Math.round(weight * Math.max(1, count) * 2) / 2 };
        }
      }
    } catch {
      // fall through
    }
    return { kind: '', maxScore: 0 };
  }

  async function recordRealReading({ body }) {
    const id = realRecordId(body);
    const group = realPracticeGroup('reading');
    const previous = isRecord(group[id]) ? group[id] : {};
    const score = clampNumber(body.score, 0, 248.5, 0);
    const total = clampInt(body.total, 0, 1000, 0);
    const correct = clampInt(body.correct, 0, total, 0);
    const seconds = secondsOf(body.seconds);
    const meta = realReadingMeta(id);
    const kind = ['cloze', 'matching', 'careful'].includes(body.kind) ? body.kind : (meta.kind || 'careful');
    const maxScore = Number(body.maxScore) > 0 ? clampNumber(body.maxScore, 0, 248.5, 0) : meta.maxScore;
    const previousBestSeconds = clampInt(previous.bestSeconds, 0, 1000000, 0);
    const record = {
      kind,
      attempts: clampInt(previous.attempts, 0, 100000, 0) + 1,
      best: Math.max(clampNumber(previous.best, 0, 248.5, 0), score),
      lastScore: score,
      maxScore,
      total,
      lastAt: nowIso(),
      lastSeconds: seconds,
      bestSeconds: seconds > 0
        ? (previousBestSeconds > 0 ? Math.min(previousBestSeconds, seconds) : seconds)
        : previousBestSeconds,
    };
    group[id] = record;
    const mistakeCount = ingestMistakes(body, 'reading');
    store.bump('reading', 1, minutesOf(seconds), {
      label: `真题阅读：${id}`,
      detail: `答对 ${correct}/${total}（${Math.round(score * 10) / 10} 分）`,
      score,
    });
    await persist();
    return { record, mistakes: mistakeCount };
  }

  async function recordRealListening({ body }) {
    const id = realRecordId(body);
    const group = realPracticeGroup('listening');
    const previous = isRecord(group[id]) ? group[id] : {};
    const score = clampNumber(body.score, 0, 248.5, 0);
    const total = clampInt(body.total, 0, 1000, 0);
    const correct = clampInt(body.correct, 0, total, 0);
    const seconds = secondsOf(body.seconds);
    const record = {
      attempts: clampInt(previous.attempts, 0, 100000, 0) + 1,
      best: Math.max(clampNumber(previous.score !== undefined ? previous.score : previous.best, 0, 248.5, 0), score),
      lastScore: score,
      correct,
      total,
      at: nowIso(),
      lastAt: nowIso(),
    };
    group[id] = record;
    const mistakeCount = ingestMistakes(body, 'listening');
    store.bump('listening', 1, minutesOf(seconds), {
      label: `真题听力：${id}`,
      detail: `答对 ${correct}/${total}（${Math.round(score * 10) / 10} / 248.5）`,
      score,
    });
    await persist();
    return { record, mistakes: mistakeCount };
  }

  function listShadowingCustom() {
    const list = Array.isArray(state().shadowingCustom) ? state().shadowingCustom : [];
    return { total: list.length, items: list };
  }

  async function addShadowingCustom({ body }) {
    const text = requireText(body.text, 'text', 20000);
    const title = optionalLongText(body.title, 'title', 120);
    let item = null;
    try {
      item = store.addShadowingCustom({ title, text });
    } catch (error) {
      throw new HttpError(400, 'BAD_REQUEST', '没有可用的英文句子：请检查粘贴内容（一行一句，可用 || 分隔中文）');
    }
    await persist();
    return { item };
  }

  async function deleteShadowingCustomRoute({ body }) {
    const id = requireString(body.id, 'id', 120);
    const removed = store.deleteShadowingCustom(id);
    await persist();
    return { removed };
  }

  async function recordShadowing({ body }) {
    const scriptId = str(body.scriptId, str(body.id)).trim();
    if (scriptId === '') throw new HttpError(400, 'BAD_REQUEST', 'scriptId 不能为空');
    const added = Array.isArray(body.add) ? body.add : [];
    const group = realPracticeGroup('shadowing');
    const previous = isRecord(group[scriptId]) ? group[scriptId] : {};
    const done = new Set(Array.isArray(previous.done) ? previous.done.filter((unit) => typeof unit === 'string') : []);
    let newly = 0;
    for (const raw of added.slice(0, 200)) {
      const unit = typeof raw === 'string' ? raw.trim().slice(0, 80) : '';
      if (unit === '' || done.has(unit)) continue;
      done.add(unit);
      newly += 1;
    }
    const seconds = secondsOf(body.seconds);
    const record = {
      done: [...done].slice(0, 500),
      completed: Math.min(500, done.size),
      updatedAt: nowIso(),
      startedAt: isRecord(previous) && previous.startedAt ? previous.startedAt : nowIso(),
    };
    group[scriptId] = record;
    if (newly > 0) {
      store.bump('shadowing', newly, minutesOf(seconds), {
        label: `跟读：完成 ${newly} 句`,
      });
    }
    await persist();
    return { record, added: newly };
  }

  async function recordIntensiveRead({ body }) {
    const id = realRecordId(body);
    const group = realPracticeGroup('intensiveRead');
    const previous = isRecord(group[id]) ? group[id] : {};
    const words = isRecord(previous.words) ? { ...previous.words } : {};
    const incoming = Array.isArray(body.words) ? body.words : Object.keys(isRecord(body.words) ? body.words : {});
    for (const raw of incoming.slice(0, 500)) {
      const word = str(raw).trim().toLowerCase().slice(0, 64);
      if (word === '' || isReservedWordKey(word)) continue;
      if (words[word] === undefined) words[word] = nowIso();
    }
    const seconds = secondsOf(body.seconds);
    const record = {
      readAt: nowIso(),
      updatedAt: nowIso(),
      seconds: clampInt(previous.seconds, 0, 1000000, 0) + seconds,
      words,
    };
    group[id] = record;
    store.bump('intensiveRead', 1, minutesOf(seconds), {
      label: `精读：${id}`,
      detail: `生词 ${Object.keys(words).length} 个`,
    });
    await persist();
    return { record };
  }

  async function migrateRealPractice({ body }) {
    if (!isRecord(state().realPractice)) {
      state().realPractice = { reading: {}, listening: {}, shadowing: {}, intensiveRead: {}, migratedAt: null };
    }
    const current = state().realPractice;
    if (current.migratedAt) {
      return { migrated: false, already: true, realPractice: current };
    }
    const incoming = normalizeRealPractice(body, nowIso());
    for (const groupName of ['reading', 'listening', 'shadowing', 'intensiveRead']) {
      const target = realPracticeGroup(groupName);
      for (const [id, entry] of Object.entries(incoming[groupName])) {
        if (groupName === 'reading' && !(Number(entry.maxScore) > 0)) {
          const meta = realReadingMeta(id);
          entry.maxScore = meta.maxScore;
          if (!entry.kind || entry.kind === 'careful') entry.kind = meta.kind || entry.kind;
        }
        if (!isRecord(target[id])) {
          target[id] = entry;
          continue;
        }
        // Never lose host records: merge the two alongside instead of replacing.
        const existing = target[id];
        if (groupName === 'reading' || groupName === 'listening') {
          target[id] = {
            ...entry,
            attempts: Math.max(clampInt(existing.attempts, 0, 100000, 0), clampInt(entry.attempts, 0, 100000, 0)),
            best: Math.max(clampNumber(existing.best, 0, 248.5, 0), clampNumber(entry.best, 0, 248.5, 0)),
          };
        } else if (groupName === 'shadowing') {
          const done = new Set([...(existing.done || []), ...(entry.done || [])]);
          target[id] = { ...entry, done: [...done].slice(0, 500), completed: Math.min(500, done.size) };
        } else {
          target[id] = {
            ...entry,
            words: { ...(entry.words || {}), ...(existing.words || {}) },
            seconds: Math.max(clampInt(existing.seconds, 0, 1000000, 0), clampInt(entry.seconds, 0, 1000000, 0)),
          };
        }
      }
    }
    state().realPractice.migratedAt = nowIso();
    await persist();
    return { migrated: true, realPractice: state().realPractice };
  }

  // ---------- settings / data ----------

  function getSettings() {
    return { settings: state().settings, profile: state().profile };
  }

  async function updateSettings({ body }) {
    const profile = state().profile;
    const settings = state().settings;
    if (isRecord(body.settings)) {
      const input = body.settings;
      if (input.ttsRate !== undefined) settings.ttsRate = clampNumber(input.ttsRate, 0.5, 2, 0.95);
      if (input.ttsVoice !== undefined) settings.ttsVoice = str(input.ttsVoice).slice(0, 200);
      for (const field of ['autoPlay', 'showTranslation', 'soundEffects']) {
        if (input[field] === undefined) continue;
        if (typeof input[field] !== 'boolean') throw new HttpError(400, 'BAD_REQUEST', `settings.${field} 必须是布尔值`);
        settings[field] = input[field];
      }
    }
    if (isRecord(body.profile)) {
      const input = body.profile;
      if (input.examDate !== undefined) {
        const value = str(input.examDate);
        if (!isDateOnly(value)) throw new HttpError(400, 'BAD_REQUEST', 'profile.examDate 必须是合法的 YYYY-MM-DD 日期');
        profile.examDate = value;
      }
      if (input.examTrack !== undefined) {
        if (!EXAM_TRACKS.includes(input.examTrack)) {
          throw new HttpError(400, 'BAD_REQUEST', "profile.examTrack 必须是 'cet6' | 'ielts' | 'both'");
        }
        profile.examTrack = input.examTrack;
      }
      if (input.ieltsTargetBand !== undefined) {
        const band = Number(input.ieltsTargetBand);
        if (!Number.isFinite(band) || band < 4 || band > 9) {
          throw new HttpError(400, 'BAD_REQUEST', 'profile.ieltsTargetBand 必须是 4–9 之间的分数');
        }
        profile.ieltsTargetBand = Math.round(band * 2) / 2;
      }
      if (input.ieltsExamDate !== undefined) {
        if (input.ieltsExamDate === null || input.ieltsExamDate === '') {
          profile.ieltsExamDate = null;
        } else {
          const value = str(input.ieltsExamDate);
          if (!isDateOnly(value)) throw new HttpError(400, 'BAD_REQUEST', 'profile.ieltsExamDate 必须是合法的 YYYY-MM-DD 日期或留空');
          profile.ieltsExamDate = value;
        }
      }
      if (input.skipBasicWords !== undefined) {
        if (typeof input.skipBasicWords !== 'boolean') {
          throw new HttpError(400, 'BAD_REQUEST', 'profile.skipBasicWords 必须是布尔值');
        }
        profile.skipBasicWords = input.skipBasicWords;
      }
      if (input.targetScore !== undefined) profile.targetScore = clampInt(input.targetScore, 0, 710, 500);
      if (input.dailyNewWords !== undefined) profile.dailyNewWords = clampInt(input.dailyNewWords, 0, 200, 20);
      if (input.dailyReviewLimit !== undefined) profile.dailyReviewLimit = clampInt(input.dailyReviewLimit, 0, 2000, 200);
      if (input.dailyMinutes !== undefined) profile.dailyMinutes = clampInt(input.dailyMinutes, 0, 1440, 45);
    }
    await persist();
    return { settings, profile };
  }

  async function importData({ body }) {
    if (!isRecord(body.state)) throw new HttpError(400, 'BAD_REQUEST', 'state 必须是 JSON 对象');
    try {
      store.importJson(body.state);
    } catch (err) {
      throw new HttpError(400, 'BAD_REQUEST', err instanceof Error ? err.message : 'state 格式不合法');
    }
    await persist();
    return { imported: true, words: Object.keys(isRecord(state().words) ? state().words : {}).length };
  }

  async function resetData({ body }) {
    store.reset({ keepProfile: body.keepProfile === true });
    await persist();
    return { reset: true };
  }

  // ---------- on-demand data payloads (ETag + in-memory cache) ----------

  const DATA_LOADERS = {
    'real-reading': () => content?.realReading?.(),
    'listening-bank': () => content?.realListening?.(),
    'listening-answers': () => content?.listeningAnswers?.(),
    'listening-overrides': () => content?.listeningOverrides?.(),
    shadowing: () => content?.shadowing?.(),
    'shadowing-audio': () => content?.shadowingAudio?.(),
  };
  const dataCache = new Map();

  function dataPayload(name) {
    if (dataCache.has(name)) return dataCache.get(name);
    let entry = null;
    try {
      const loader = DATA_LOADERS[name];
      const value = loader ? loader() : null;
      if (value !== null && value !== undefined) {
        const body = JSON.stringify({ ok: true, data: value });
        const etag = `"${createHash('sha1').update(body).digest('hex').slice(0, 20)}"`;
        entry = { body, etag };
      }
    } catch (err) {
      console.error(`[dsh-english-coach] routes: 序列化数据 ${name} 失败`, err);
    }
    dataCache.set(name, entry);
    return entry;
  }

  function serveData(req, res, name) {
    const entry = dataPayload(name);
    if (entry === null) {
      sendError(res, 404, 'NOT_FOUND', `数据 ${name} 不存在，请先运行对应的构建脚本`);
      return;
    }
    const inm = str(req && req.headers && req.headers['if-none-match']);
    if (inm !== '' && inm.split(/\s*,\s*/).includes(entry.etag)) {
      res.writeHead(304, { etag: entry.etag, 'cache-control': 'private, max-age=0, must-revalidate' });
      res.end();
      return;
    }
    const headers = {
      'content-type': 'application/json; charset=utf-8',
      etag: entry.etag,
      'cache-control': 'private, max-age=0, must-revalidate',
      'content-length': Buffer.byteLength(entry.body),
    };
    res.writeHead(200, headers);
    res.end(entry.body);
  }

  // ---------- 路由表 ----------

  // --- offline listening audio -------------------------------------------------
  // The real listening papers are downloaded into `data/listening-audio/` at
  // build time; the Client half plays them from here instead of streaming from
  // a CDN every time. Supports HTTP Range so the browser can seek in audio.
  function sendMediaError(res, status, code, message) {
    sendError(res, status, code, message);
  }

  async function serveWordAudio(req, res) {
    const method = str(req && req.method, 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      sendMediaError(res, 405, 'METHOD_NOT_ALLOWED', '发音接口只支持 GET/HEAD');
      return;
    }
    const rawUrl = str(req && req.url, '');
    const questionIndex = rawUrl.indexOf('?');
    const rawPath = questionIndex >= 0 ? rawUrl.slice(0, questionIndex) : rawUrl;
    let decodedPath = rawPath;
    try {
      decodedPath = decodeURIComponent(rawPath);
    } catch {
      sendMediaError(res, 400, 'BAD_REQUEST', '发音路径编码非法');
      return;
    }
    if (!decodedPath.startsWith(WORD_MEDIA_PREFIX + '/')) {
      sendMediaError(res, 404, 'NOT_FOUND', '未知发音');
      return;
    }
    const rawName = decodedPath.slice(WORD_MEDIA_PREFIX.length + 1).replace(/\.mp3$/i, '');
    const word = wordAudio && typeof wordAudio.normalizeWord === 'function' ? wordAudio.normalizeWord(rawName) : null;
    if (!word) {
      sendMediaError(res, 400, 'BAD_REQUEST', '单词发音参数非法');
      return;
    }
    let file = null;
    try {
      const result = wordAudio && typeof wordAudio.ensureAudio === 'function' ? await wordAudio.ensureAudio(word) : null;
      if (result && result.path) file = result.path;
    } catch (error) {
      logger?.warn?.('[dsh-english-coach] routes: 获取单词发音失败', error);
    }
    if (!file) {
      sendMediaError(res, 404, 'WORD_AUDIO_UNAVAILABLE', '本地暂无该词发音，且在线合成失败；浏览器会自动回退到系统朗读');
      return;
    }
    let total = 0;
    try {
      total = fs.statSync(file).size;
    } catch {
      sendMediaError(res, 404, 'WORD_AUDIO_UNAVAILABLE', '本地发音文件不可用');
      return;
    }
    const headers = {
      'content-type': 'audio/mpeg',
      'accept-ranges': 'bytes',
      'cache-control': 'public, max-age=604800',
      'content-length': String(total),
    };
    res.writeHead(200, headers);
    if (method === 'HEAD') {
      res.end();
      return;
    }
    const stream = fs.createReadStream(file);
    stream.on('error', (err) => {
      logger?.warn?.('[dsh-english-coach] routes: 读取单词发音失败', err);
      try {
        res.destroy(err);
      } catch {
        // ignore
      }
    });
    stream.pipe(res);
  }

  function serveListeningMedia(req, res) {
    const method = str(req && req.method, 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      sendMediaError(res, 405, 'METHOD_NOT_ALLOWED', '音频接口只支持 GET/HEAD');
      return;
    }
    if (!mediaDir) {
      sendMediaError(res, 404, 'NOT_FOUND', '未配置本地音频目录');
      return;
    }
    const rawUrl = str(req && req.url, '');
    const questionIndex = rawUrl.indexOf('?');
    const rawPath = questionIndex >= 0 ? rawUrl.slice(0, questionIndex) : rawUrl;
    let decodedPath = rawPath;
    try {
      decodedPath = decodeURIComponent(rawPath);
    } catch {
      sendMediaError(res, 400, 'BAD_REQUEST', '音频路径编码非法');
      return;
    }
    if (!decodedPath.startsWith(MEDIA_PREFIX + '/')) {
      sendMediaError(res, 404, 'NOT_FOUND', '未知音频');
      return;
    }
    const name = decodedPath.slice(MEDIA_PREFIX.length + 1);
    if (!/^[A-Za-z0-9._-]+\.mp3$/.test(name)) {
      sendMediaError(res, 404, 'NOT_FOUND', '未知音频');
      return;
    }
    const file = path.join(mediaDir, name);
    let stat;
    try {
      stat = fs.statSync(file);
    } catch {
      sendMediaError(res, 404, 'NOT_FOUND', '本地暂无该音频，请运行 node scripts/build-real-listening.mjs 下载');
      return;
    }
    if (!stat.isFile()) {
      sendMediaError(res, 404, 'NOT_FOUND', '本地暂无该音频');
      return;
    }
    const total = stat.size;
    // The upstream files are named *.mp3 but often use an MP4/M4A container
    // (AAC). Sniff the first bytes so the browser picks the right demuxer.
    let contentType = 'audio/mpeg';
    try {
      const fd = fs.openSync(file, 'r');
      const head = Buffer.alloc(12);
      fs.readSync(fd, head, 0, 12, 0);
      fs.closeSync(fd);
      if (head.slice(4, 8).toString('latin1') === 'ftyp') contentType = 'audio/mp4';
    } catch {
      // keep the mp3 default
    }
    const headers = {
      'content-type': contentType,
      'accept-ranges': 'bytes',
      'cache-control': 'public, max-age=31536000, immutable',
    };
    const rangeHeader = str(req && req.headers && req.headers.range, '').trim();
    let start = 0;
    let end = total - 1;
    let status = 200;
    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
      if (match === null) {
        sendMediaError(res, 416, 'RANGE_NOT_SATISFIABLE', '音频 Range 请求非法');
        return;
      }
      const hasStart = match[1] !== '';
      const hasEnd = match[2] !== '';
      if (!hasStart && !hasEnd) {
        sendMediaError(res, 416, 'RANGE_NOT_SATISFIABLE', '音频 Range 请求非法');
        return;
      }
      if (!hasStart) {
        const suffix = Number(match[2]);
        if (!Number.isFinite(suffix) || suffix <= 0) {
          sendMediaError(res, 416, 'RANGE_NOT_SATISFIABLE', '音频 Range 请求非法');
          return;
        }
        start = Math.max(0, total - suffix);
      } else {
        start = Number(match[1]);
        if (hasEnd) end = Number(match[2]);
      }
      if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= total) {
        sendMediaError(res, 416, 'RANGE_NOT_SATISFIABLE', '音频 Range 超出范围');
        return;
      }
      end = Math.min(end, total - 1);
      status = 206;
      headers['content-range'] = 'bytes ' + start + '-' + end + '/' + total;
    }
    headers['content-length'] = String(end - start + 1);
    res.writeHead(status, headers);
    if (method === 'HEAD') {
      res.end();
      return;
    }
    const stream = fs.createReadStream(file, { start, end });
    stream.on('error', (err) => {
      console.error('[dsh-english-coach] routes: 读取音频失败', err);
      try {
        res.destroy(err);
      } catch {
        // ignore
      }
    });
    stream.pipe(res);
  }

  const routes = [];
  const add = (method, pattern, handler) => {
    routes.push({ method, segments: pattern.split('/').filter(Boolean), handler });
  };

  add('GET', 'bootstrap', () => bootstrap());
  add('GET', 'health', () => health());
  add('GET', 'words/search', searchWords);
  add('GET', 'words/list', listWords);
  add('POST', 'words/add', addWord);
  add('POST', 'words/remove', removeWord);
  add('POST', 'words/audio-prefetch', prefetchWordAudio);
  add('POST', 'words/reset-srs', resetWordSrs);
  add('GET', 'review/queue', () => reviewQueue());
  add('POST', 'review/grade', gradeReview);
  add('GET', 'stats', () => statsOf());
  add('GET', 'activity', activity);
  add('POST', 'ai/explain', aiExplain);
  add('POST', 'ai/word', aiWord);
  add('POST', 'ai/writing', aiWriting);
  add('POST', 'ai/translation', aiTranslation);
  add('POST', 'ai/speaking', aiSpeaking);
  add('GET', 'output/history', outputHistory);
  add('POST', 'output/attempt/delete', deleteOutputAttempt);
  add('GET', 'data/open-prompts', openPrompts);
  add('POST', 'real-reading/record', recordRealReading);
  add('POST', 'real-reading/intensive', recordIntensiveRead);
  add('POST', 'real-listening/record', recordRealListening);
  add('GET', 'mistakes', listMistakes);
  add('POST', 'mistakes/update', updateMistakeRoute);
  add('POST', 'mistakes/delete', deleteMistakeRoute);
  add('POST', 'shadowing/progress', recordShadowing);
  add('GET', 'shadowing/custom', listShadowingCustom);
  add('POST', 'shadowing/custom/add', addShadowingCustom);
  add('POST', 'shadowing/custom/delete', deleteShadowingCustomRoute);
  add('POST', 'real-practice/migrate', migrateRealPractice);
  add('GET', 'settings', () => getSettings());
  add('POST', 'settings', updateSettings);
  add('GET', 'data/export', () => store.exportJson());
  add('POST', 'data/import', importData);
  add('POST', 'data/reset', resetData);

  function matchSegments(segments, routeSegments) {
    if (segments.length !== routeSegments.length) return null;
    const params = {};
    for (let i = 0; i < segments.length; i += 1) {
      const pattern = routeSegments[i];
      if (pattern.startsWith(':')) {
        try {
          params[pattern.slice(1)] = decodeURIComponent(segments[i]);
        } catch {
          throw new HttpError(400, 'BAD_REQUEST', '路径参数编码非法');
        }
      } else if (pattern !== segments[i]) {
        return null;
      }
    }
    return params;
  }

  async function handler(req, res) {
    const requestUrl = str(req && req.url, '');
    if (matchesPathPrefix(requestUrl, WORD_MEDIA_PREFIX)) {
      return await serveWordAudio(req, res);
    }
    if (matchesPathPrefix(requestUrl, MEDIA_PREFIX)) {
      serveListeningMedia(req, res);
      return;
    }
    let url;
    try {
      url = new URL(str(req?.url, '/'), 'http://local');
    } catch {
      sendError(res, 400, 'BAD_REQUEST', '非法请求 URL');
      return;
    }
    const method = str(req?.method, 'GET').toUpperCase();
    if (WRITE_METHODS.has(method)) {
      try {
        assertWriteRequest(req);
      } catch (err) {
        if (err instanceof HttpError) sendError(res, err.status, err.code, err.message);
        else sendError(res, 403, 'FORBIDDEN', '跨站请求被拒绝');
        return;
      }
    }
    let pathname = url.pathname;
    if (pathname.startsWith(PREFIX)) pathname = pathname.slice(PREFIX.length);
    const dataMatch = /^\/data\/([a-z-]+)$/.exec(pathname.replace(/\/+$/, ''));
    if (dataMatch !== null && Object.prototype.hasOwnProperty.call(DATA_LOADERS, dataMatch[1])) {
      if (method !== 'GET' && method !== 'HEAD') {
        sendError(res, 405, 'METHOD_NOT_ALLOWED', '数据接口只支持 GET/HEAD');
        return;
      }
      serveData(req, res, dataMatch[1]);
      return;
    }
    pathname = pathname.replace(/\/+$/, '');
    const segments = pathname.split('/').filter(Boolean);
    const query = url.searchParams;
    let matched = null;
    let matchedParams = null;
    let literalPathMatched = false;
    let pathMatched = false;
    try {
      // Literal routes win over parameterised ones so that a POST-only literal
      // endpoint (e.g. reading/submit) answers 405 instead of falling through
      // to the GET reading/:id route and reporting "not found".
      for (const route of routes) {
        if (route.segments.some((segment) => segment.startsWith(':'))) continue;
        const params = matchSegments(segments, route.segments);
        if (params === null) continue;
        literalPathMatched = true;
        pathMatched = true;
        if (route.method === method) {
          matched = route;
          matchedParams = params;
          break;
        }
      }
      if (matched === null && !literalPathMatched) {
        for (const route of routes) {
          const params = matchSegments(segments, route.segments);
          if (params === null) continue;
          pathMatched = true;
          if (route.method === method) {
            matched = route;
            matchedParams = params;
            break;
          }
        }
      }
    } catch (err) {
      if (err instanceof HttpError) {
        sendError(res, err.status, err.code, err.message);
        return;
      }
      sendError(res, 400, 'BAD_REQUEST', '非法路径参数');
      return;
    }
    if (matched === null) {
      if (pathMatched) sendError(res, 405, 'METHOD_NOT_ALLOWED', `${method} 不适用于 ${pathname || PREFIX}`);
      else sendError(res, 404, 'NOT_FOUND', `未知接口 ${method} ${pathname || PREFIX}`);
      return;
    }
    let body = {};
    try {
      if (method === 'POST' || method === 'PUT' || method === 'PATCH') body = await readJsonBody(req);
      const data = await matched.handler({ params: matchedParams ?? {}, query, body, req, res });
      sendOk(res, data === undefined ? null : data);
    } catch (err) {
      if (err instanceof HttpError) {
        sendError(res, err.status, err.code, err.message);
        return;
      }
      const mapped = errorPayload(err);
      if (mapped !== null) {
        sendError(res, mapped.status, mapped.code, mapped.message);
        return;
      }
      console.error('[dsh-english-coach] routes: 未处理异常', err);
      sendError(res, 500, 'INTERNAL', '服务器内部错误');
    }
  }

  const dispose = webServer.register({ kind: 'prefix', path: PREFIX, handler });
  return () => {
    try {
      if (typeof dispose === 'function') dispose();
    } catch (err) {
      console.error('[dsh-english-coach] routes: 注销路由失败', err);
    }
  };
}

export { HttpError, PREFIX as ROUTE_PREFIX };
export default registerRoutes;
