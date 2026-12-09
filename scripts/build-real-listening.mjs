#!/usr/bin/env node
/**
 * Build the offline listening paper bank + audio files.
 *
 * - Downloads `listening_questions_v3.json` (27 real CET-6 listening papers,
 *   2019–2025) from the public `astrbot_plugin_cet6` repository.
 * - Downloads the 27 companion mp3 files into `data/listening-audio/`.
 * - Emits `src/client/parts/16-listening-data.js`, which is bundled into
 *   `client.js` by `build-client.mjs` (the Client half never fetches the bank
 *   from the network at runtime).
 * - The audio files are served locally by the Host half from
 *   `data/listening-audio/` under `/english-coach/api/media/listening/<file>`.
 *
 * Usage:
 *   node scripts/build-real-listening.mjs            # download what is missing
 *   node scripts/build-real-listening.mjs --force    # re-download everything
 *   node scripts/build-real-listening.mjs --bank-only
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = join(ROOT, 'data');
const CACHE_DIR = join(DATA_DIR, '.cache');
const AUDIO_DIR = join(DATA_DIR, 'listening-audio');
const BANK_PATH = join(DATA_DIR, 'listening-bank.json');
const OVERRIDE_PATH = join(DATA_DIR, 'real-listening-answers.json');
const DATA_PART_PATH = join(ROOT, 'src/client/parts/16-listening-data.js');

const REPO = '202704948-design/astrbot_plugin_cet6';
const BRANCH = 'master';
const BANK_URLS = [
  `https://cdn.jsdelivr.net/gh/${REPO}@${BRANCH}/listening_questions_v3.json`,
  `https://raw.githubusercontent.com/${REPO}/${BRANCH}/listening_questions_v3.json`,
];
const AUDIO_URLS = [
  (file) => `https://cdn.jsdelivr.net/gh/${REPO}@${BRANCH}/CET-6%E5%90%AC%E5%8A%9B/${encodeURIComponent(file)}`,
  (file) => `https://raw.githubusercontent.com/${REPO}/${BRANCH}/CET-6%E5%90%AC%E5%8A%9B/${encodeURIComponent(file)}`,
];

const args = new Set(process.argv.slice(2));
const FORCE = args.has('--force');
const BANK_ONLY = args.has('--bank-only');

function log(...a) {
  console.log('[build-real-listening]', ...a);
}

async function fetchBuffer(url, { timeoutMs = 180_000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, redirect: 'follow' });
    if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText} — ${url}`);
    return Buffer.from(await res.arrayBuffer());
  } finally {
    clearTimeout(timer);
  }
}

async function fetchWithFallback(urls, kind) {
  let lastError = null;
  for (const url of urls) {
    try {
      const buffer = await fetchBuffer(url);
      log(`${kind}: ok (${(buffer.length / 1024).toFixed(1)} KiB)`, url.slice(0, 90));
      return buffer;
    } catch (err) {
      lastError = err;
      log(`${kind}: failed — ${err.message}`);
    }
  }
  throw lastError ?? new Error(`${kind}: no source available`);
}

const OPTION_MAX_CHARS = 300;
const LEAK_MARKERS = [
  'Section B Directions',
  'Section C Directions',
  'Part I Reading Comprehension',
  'Part II Reading Comprehension',
  'Reading Comprehension',
];
const PLACEHOLDER_QUESTION = '[听力原题]';

/**
 * Upstream replaced the letter `t` with an uppercase `A` inside words for a few
 * papers (debAe, stAes, progrAming ...). Real English never contains an
 * uppercase letter in the middle of a word, so restore it.
 */
function restoreAccidentalUppercaseA(text) {
  return String(text)
    .replace(/([a-z])A([a-z])/g, '$1t$2')
    .replace(/([a-z])A(?![a-zA-Z])/g, '$1t');
}

/** Trim option text that leaked the following section or the reading passage. */
function cleanOptionText(text) {
  let value = String(text == null ? '' : text);
  for (const marker of LEAK_MARKERS) {
    const index = value.indexOf(marker);
    if (index >= 0) value = value.slice(0, index);
  }
  value = value.replace(/\u3002/g, '.').trim();
  if (value.length > OPTION_MAX_CHARS) value = value.slice(0, OPTION_MAX_CHARS).trim();
  return restoreAccidentalUppercaseA(value);
}

function countPaperQuestions(paper) {
  let total = 0;
  for (const section of Object.values(paper.sections || {})) {
    total += Array.isArray(section.questions) ? section.questions.length : 0;
  }
  return total;
}

/**
 * Clean one paper: option order, option text, placeholder stems, totals and the
 * answer key (upstream ships 30 garbage letters in three papers).
 */
function sanitizePaper(id, paper, overrides) {
  let fixedAnswers = 0;
  let fixedOptions = 0;
  let fixedStems = 0;
  let repaired = false;
  for (const section of Object.values(paper.sections || {})) {
    for (const question of section.questions || []) {
      const source = question.options && typeof question.options === 'object' ? question.options : {};
      const ordered = {};
      for (const key of ['A', 'B', 'C', 'D']) {
        if (source[key] === undefined) continue;
        ordered[key] = cleanOptionText(source[key]);
        if (ordered[key] !== String(source[key])) fixedOptions += 1;
      }
      question.options = ordered;
      if (typeof question.question === 'string' && question.question.trim() === PLACEHOLDER_QUESTION) {
        question.question = '';
        fixedStems += 1;
      }
    }
  }
  const questions = countPaperQuestions(paper);
  if (paper.total !== questions) paper.total = questions;
  const answers = paper.answers && typeof paper.answers === 'object' ? paper.answers : {};
  const invalid = Object.values(answers).filter((letter) => !'ABCD'.includes(String(letter)));
  if (invalid.length > 0) {
    const override = overrides && overrides[id] && typeof overrides[id] === 'object' ? overrides[id] : null;
    if (override && Object.keys(override).length >= questions) {
      paper.answers = { ...override };
      paper.meta = { ...(paper.meta || {}), answers_source: 'override' };
      fixedAnswers = invalid.length;
      repaired = true;
    }
  }
  return { fixedAnswers, fixedOptions, fixedStems, repaired, questions };
}

function normalizeMeta(id, paper) {
  const match = /^(\d{4})_(\d{2})_(\d+)$/.exec(id) || [];
  const meta = paper.meta && typeof paper.meta === 'object' ? paper.meta : {};
  const year = String(meta.year || match[1] || '');
  const month = String(meta.month || match[2] || '');
  const setNum = String(meta.set_num || match[3] || '1');
  const inferred = `cet6_${year}_${month}_${setNum}.mp3`;
  const upstreamHadMeta = Boolean(paper.meta && typeof paper.meta === 'object' && Object.keys(paper.meta).length);
  const file = typeof meta.mp3_file === 'string' && meta.mp3_file.endsWith('.mp3') ? meta.mp3_file : inferred;
  paper.meta = {
    ...meta,
    year,
    month,
    set_num: setNum,
    mp3_file: file,
    has_mp3: existsSync(join(AUDIO_DIR, file)),
    meta_source: upstreamHadMeta ? 'upstream' : 'derived-from-id',
  };
  return paper;
}

function parseBank(buffer, overrides) {
  const bank = JSON.parse(buffer.toString('utf8'));
  const ids = Object.keys(bank);
  if (ids.length < 10) throw new Error(`listening bank looks empty (${ids.length} papers)`);
  let questions = 0;
  const stats = { fixedAnswers: 0, fixedOptions: 0, fixedStems: 0, repairedPapers: [] };
  for (const id of ids) {
    const paper = normalizeMeta(id, bank[id] || {});
    if (!String(paper.meta.mp3_file).endsWith('.mp3')) throw new Error(`paper ${id} has no mp3_file`);
    if (!Array.isArray(paper.sections ? Object.values(paper.sections) : null)) throw new Error(`paper ${id} has no sections`);
    const report = sanitizePaper(id, paper, overrides);
    stats.fixedAnswers += report.fixedAnswers;
    stats.fixedOptions += report.fixedOptions;
    stats.fixedStems += report.fixedStems;
    if (report.repaired) stats.repairedPapers.push(id);
    questions += report.questions;
  }
  bank._meta = {
    source: `https://github.com/${REPO}`,
    license: 'AGPL-3.0',
    generatedAt: new Date().toISOString(),
    schemaVersion: 2,
    papers: ids.length,
    questions,
    notes: 'Upstream option text is sanitised; answer keys with letters outside A-D are repaired from the public override list.',
  };
  return { bank, ids, questions, stats };
}

function emitDataPart(bank) {
  const body = [
    '// Generated by scripts/build-real-listening.mjs — do not edit by hand.',
    '// Offline copy of the real CET-6 listening bank (27 papers, 2019–2025).',
    `const REAL_LISTENING_BANK = ${JSON.stringify(bank)};`,
    '',
  ].join('\n');
  writeFileSync(DATA_PART_PATH, body, 'utf8');
  log(`data part written (${(Buffer.byteLength(body) / 1024).toFixed(1)} KiB):`, DATA_PART_PATH);
}

async function downloadAudio(ids, bank) {
  mkdirSync(AUDIO_DIR, { recursive: true });
  const manifest = [];
  for (const id of ids) {
    const paper = bank[id] || {};
    const file = String(paper.meta?.mp3_file || '');
    if (!file || !/^[A-Za-z0-9._-]+\.mp3$/.test(file)) {
      log(`skip invalid mp3_file for ${id}: ${file}`);
      continue;
    }
    const target = join(AUDIO_DIR, file);
    if (!FORCE && existsSync(target) && statSync(target).size > 1024 * 1024) {
      manifest.push({ id, file, bytes: statSync(target).size });
      log(`audio: cached ${file} (${(statSync(target).size / 1024 / 1024).toFixed(1)} MB)`);
      continue;
    }
    const buffer = await fetchWithFallback(AUDIO_URLS.map((build) => build(file)), `audio ${file}`);
    if (buffer.length < 1024 * 512) throw new Error(`audio ${file} too small (${buffer.length} bytes)`);
    writeFileSync(target, buffer);
    manifest.push({ id, file, bytes: buffer.length });
    log(`audio: saved ${file} (${(buffer.length / 1024 / 1024).toFixed(1)} MB)`);
  }
  const manifestPath = join(AUDIO_DIR, 'manifest.json');
  writeFileSync(manifestPath, JSON.stringify({
    source: `https://github.com/${REPO}`,
    license: 'AGPL-3.0',
    generatedAt: new Date().toISOString(),
    files: manifest,
  }, null, 2) + '\n', 'utf8');
  log(`audio manifest written: ${manifest.length} file(s), ${(manifest.reduce((n, m) => n + m.bytes, 0) / 1024 / 1024).toFixed(1)} MB total`);
}

async function main() {
  mkdirSync(CACHE_DIR, { recursive: true });
  const cachedBank = join(CACHE_DIR, 'listening_questions_v3.json');
  let buffer;
  if (!FORCE && existsSync(cachedBank)) {
    buffer = readFileSync(cachedBank);
    log('bank: using cache', cachedBank);
  } else {
    buffer = await fetchWithFallback(BANK_URLS, 'bank');
    writeFileSync(cachedBank, buffer);
  }
  let overrides = null;
  if (existsSync(OVERRIDE_PATH)) {
    try {
      const parsed = JSON.parse(readFileSync(OVERRIDE_PATH, 'utf8'));
      overrides = parsed && parsed.answers && typeof parsed.answers === 'object' ? parsed.answers : null;
      log(`override answers: ${overrides ? Object.keys(overrides).length : 0} paper(s)`);
    } catch (err) {
      log(`override answers unreadable (${err.message}); skipping repair`);
    }
  }
  const { bank, ids, questions, stats } = parseBank(buffer, overrides);
  writeFileSync(BANK_PATH, JSON.stringify(bank, null, 2) + '\n', 'utf8');
  log(`bank saved: ${BANK_PATH} (${ids.length} papers, ${questions} questions)`);
  log(`sanitised: ${stats.fixedOptions} option texts, ${stats.fixedStems} placeholder stems, ${stats.fixedAnswers} answer letters repaired in ${stats.repairedPapers.join(', ') || 'no paper'}`);
  emitDataPart(bank);
  if (BANK_ONLY) return;
  await downloadAudio(ids, bank);
}

main().catch((err) => {
  console.error('[build-real-listening] FAILED:', err);
  process.exitCode = 1;
});
