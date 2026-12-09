// ===== word pronunciation audio cache =====
// The browser's built-in speech synthesis can take seconds before the first
// syllable (voice list loading, network voices). To make word pronunciation
// feel instant we fetch a short mp3 once on the host, cache it under the user
// data directory and serve it from our own route. Everything here is optional:
// when the network is unavailable the client simply falls back to TTS.

import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const MAX_WORD_LENGTH = 40;
const MIN_AUDIO_BYTES = 512;
const FETCH_TIMEOUT_MS = 8000;
const MAX_FILE_AGE_MS = 365 * 24 * 60 * 60 * 1000;
// A failed upstream must not blacklist a word forever: retry after a short TTL,
// and cap the map so a long offline session cannot grow it without bound.
const UNSUPPORTED_TTL_MS = 5 * 60 * 1000;
const MAX_UNSUPPORTED = 500;
// Prefetch is a warm-up hint, never a reason to stall a request: bounded
// concurrency plus a wall-clock budget.
const PREFETCH_CONCURRENCY = 4;
const PREFETCH_BUDGET_MS = 15 * 1000;

const WORD_PATTERN = /^[a-z][a-z'-]*$/i;

/** Return a safe lowercase dictionary key for a pronunciation request. */
export function normalizeWordAudioName(value) {
  const raw = String(value == null ? '' : value)
    .trim()
    .toLowerCase();
  if (!raw || raw.length > MAX_WORD_LENGTH) return null;
  if (!WORD_PATTERN.test(raw)) return null;
  return raw;
}

function makeSources(word) {
  const encoded = encodeURIComponent(word);
  return [
    // Youdao dictionary voice (short mp3, works well from mainland China).
    `https://dict.youdao.com/dictvoice?audio=${encoded}&type=1`,
    // Google translate TTS as a fallback.
    `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q=${encoded}`,
  ];
}

/**
 * @param {{dir?: string, logger?: {warn?: Function, info?: Function}, fetchImpl?: typeof fetch}} options
 */
export function createWordAudio({ dir, logger, fetchImpl } = {}) {
  const fetchFn = typeof fetchImpl === 'function' ? fetchImpl : globalThis.fetch;
  const cacheDir = dir ? String(dir) : '';
  const inflight = new Map();
  /** word -> timestamp of the failed attempt; expired entries are retried. */
  const unsupported = new Map();
  let diskReady = false;

  function isUnsupported(word) {
    const at = unsupported.get(word);
    if (at === undefined) return false;
    if (Date.now() - at > UNSUPPORTED_TTL_MS) {
      unsupported.delete(word);
      return false;
    }
    return true;
  }

  function markUnsupported(word) {
    unsupported.set(word, Date.now());
    if (unsupported.size > MAX_UNSUPPORTED) {
      const oldest = unsupported.keys().next().value;
      if (oldest !== undefined) unsupported.delete(oldest);
    }
  }

  function ensureDir() {
    if (diskReady || !cacheDir) return diskReady;
    try {
      mkdirSync(cacheDir, { recursive: true });
      diskReady = true;
    } catch (error) {
      logger?.warn?.('[dsh-english-coach] word-audio: 无法创建缓存目录', error);
    }
    return diskReady;
  }

  function fileOf(word) {
    return join(cacheDir, `${word}.mp3`);
  }

  function existing(word) {
    if (!cacheDir) return null;
    try {
      const file = fileOf(word);
      const stat = statSync(file);
      if (!stat.isFile() || stat.size < MIN_AUDIO_BYTES) return null;
      if (Date.now() - stat.mtimeMs > MAX_FILE_AGE_MS) return null;
      return { word, path: file, size: stat.size };
    } catch {
      return null;
    }
  }

  async function fetchBytes(word) {
    if (typeof fetchFn !== 'function' || isUnsupported(word)) return null;
    for (const url of makeSources(word)) {
      let timer = null;
      try {
        const controller = new AbortController();
        timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
        const response = await fetchFn(url, {
          signal: controller.signal,
          redirect: 'follow',
          headers: { accept: 'audio/mpeg,audio/*' },
        });
        if (!response || !response.ok) continue;
        const type = String((response.headers && response.headers.get && response.headers.get('content-type')) || '');
        if (type && !/audio\//i.test(type)) continue;
        const buffer = Buffer.from(await response.arrayBuffer());
        if (buffer.length < MIN_AUDIO_BYTES) continue;
        return buffer;
      } catch (error) {
        // Try the next source; remember permanent misses so repeated clicks do
        // not keep paying for the same failing upstream request.
        if (error && error.name === 'AbortError') continue;
        continue;
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
    return null;
  }

  async function download(word) {
    const existingFile = existing(word);
    if (existingFile) return existingFile;
    if (!ensureDir()) return null;
    const bytes = await fetchBytes(word);
    if (!bytes) {
      markUnsupported(word);
      return null;
    }
    try {
      const target = fileOf(word);
      const temp = `${target}.tmp-${process.pid}`;
      writeFileSync(temp, bytes);
      renameSync(temp, target);
      const stat = statSync(target);
      return { word, path: target, size: stat.size };
    } catch (error) {
      logger?.warn?.('[dsh-english-coach] word-audio: 写入缓存失败', error);
      return null;
    }
  }

  /** Ensure `word` has a local pronunciation file. Resolves to null on failure. */
  async function ensureAudio(word) {
    const key = normalizeWordAudioName(word);
    if (!key) return null;
    const cached = existing(key);
    if (cached) return cached;
    if (inflight.has(key)) return inflight.get(key);
    const task = download(key)
      .then((result) => {
        inflight.delete(key);
        return result;
      })
      .catch((error) => {
        inflight.delete(key);
        logger?.warn?.('[dsh-english-coach] word-audio: 下载失败', error);
        return null;
      });
    inflight.set(key, task);
    return task;
  }

  /** Warm the cache for a batch of words; never throws and never blocks past the budget. */
  async function prefetch(words, limit = 200) {
    const list = Array.isArray(words) ? words : [];
    const cap = Math.max(1, Math.min(500, Number(limit) || 200));
    const unique = [];
    const seen = new Set();
    for (const raw of list) {
      const key = normalizeWordAudioName(raw);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      unique.push(key);
      if (unique.length >= cap) break;
    }
    const deadline = Date.now() + PREFETCH_BUDGET_MS;
    let cursor = 0;
    let cached = 0;
    let failed = 0;
    async function worker() {
      while (cursor < unique.length) {
        if (Date.now() >= deadline) return;
        const word = unique[cursor];
        cursor += 1;
        if (existing(word)) {
          cached += 1;
          continue;
        }
        const result = await ensureAudio(word);
        if (result) cached += 1;
        else failed += 1;
      }
    }
    const workers = Array.from({ length: Math.min(PREFETCH_CONCURRENCY, unique.length) }, () => worker());
    await Promise.all(workers);
    return { requested: unique.length, cached, failed, skipped: Math.max(0, unique.length - cached - failed) };
  }

  function readBytes(word) {
    const key = normalizeWordAudioName(word);
    if (!key) return null;
    const cached = existing(key);
    if (!cached) return null;
    try {
      return { word: key, path: cached.path, buffer: readFileSync(cached.path), size: cached.size };
    } catch {
      return null;
    }
  }

  return {
    dir: cacheDir,
    normalizeWord: normalizeWordAudioName,
    ensureAudio,
    prefetch,
    readBytes,
    exists: (word) => Boolean(existing(String(word || '').toLowerCase())),
    hasFile: (word) => existsSync(fileOf(String(word || '').toLowerCase())),
  };
}

export default createWordAudio;
