#!/usr/bin/env node
/**
 * Build pre-generated standard-pronunciation audio for the shadowing (跟读) script.
 *
 * For every sentence of data/shadowing.json we synthesise a short MP3 with the
 * Google Translate TTS endpoint (same public source used for word audio), save it
 * under data/listening-audio/ (served by the already-live Host media route
 * /english-coach/api/media/listening/<file>) and emit a small client-side manifest
 * (src/client/parts/18-shadowing-audio.js) so the shadowing view can play the
 * local file instead of waiting for browser TTS.
 *
 * Usage:
 *   node scripts/build-shadowing-audio.mjs            # incremental (skip existing)
 *   node scripts/build-shadowing-audio.mjs --force    # regenerate everything
 *   node scripts/build-shadowing-audio.mjs --only sec-1-s1,sec-1-s2
 *   node scripts/build-shadowing-audio.mjs --limit 20 # first N sentences (debug)
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = join(ROOT, 'data');
const AUDIO_DIR = join(DATA_DIR, 'listening-audio');
const MANIFEST_PATH = join(DATA_DIR, 'shadowing-audio.json');
const CLIENT_PART_PATH = join(ROOT, 'src', 'client', 'parts', '18-shadowing-audio.js');

const MAX_CHARS = 180;
const MIN_BYTES = 512;
const FETCH_TIMEOUT_MS = 15000;
const RETRY_DELAYS = [600, 1500, 3200];
const STEP_DELAY_MS = 120;

/** Manifest entries of the previous run, used to decide cache reuse. */
let manifestUnits = {};

function parseArgs(argv) {
  const args = { force: false, only: null, limit: 0, allowPartial: false };
  for (let i = 0; i < argv.length; i += 1) {
    const item = argv[i];
    if (item === '--force') args.force = true;
    else if (item === '--allow-partial') args.allowPartial = true;
    else if (item === '--only') { args.only = new Set(String(argv[i + 1] || '').split(',').map((v) => v.trim()).filter(Boolean)); i += 1; }
    else if (item === '--limit') { args.limit = Number.parseInt(argv[i + 1], 10) || 0; i += 1; }
    else if (item === '--help' || item === '-h') { console.log('usage: node scripts/build-shadowing-audio.mjs [--force] [--only id,id] [--limit N] [--allow-partial]'); process.exit(0); }
  }
  return args;
}

function textHash(text) {
  return createHash('sha1').update(String(text || ''), 'utf8').digest('hex').slice(0, 16);
}

function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

function splitForTts(text, maxChars = MAX_CHARS) {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (!words.length) return [];
  const parts = [];
  let current = '';
  for (const word of words) {
    if (!current) current = word;
    else if ((current + ' ' + word).length <= maxChars) current += ' ' + word;
    else { parts.push(current); current = word; }
  }
  if (current) parts.push(current);
  return parts;
}

function safeUnitId(value) {
  const text = String(value || '').trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return text || 'unit';
}

function audioFileName(unitId, partIndex) {
  return 'sh-' + safeUnitId(unitId) + '-p' + partIndex + '.mp3';
}

function readUsableFile(file, force) {
  try {
    if (!existsSync(file)) return false;
    if (force) return false;
    return statSync(file).size >= MIN_BYTES;
  } catch {
    return false;
  }
}

/**
 * A cached file may only be reused when it was generated from the very same
 * sentence text — otherwise an edited draft would silently keep the old
 * pronunciation while the manifest claims the new text.
 */
function canReuse(unitId, hash, file, force) {
  if (force) return false;
  if (!readUsableFile(file, false)) return false;
  const manifestEntry = manifestUnits[unitId];
  if (!manifestEntry || manifestEntry.textHash !== hash) return false;
  const parts = Array.isArray(manifestEntry.parts) ? manifestEntry.parts : [];
  if (!parts.includes(file.split('/').pop())) return false;
  return true;
}

async function fetchTts(text) {
  const url = 'https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q=' + encodeURIComponent(text);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36' },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length < MIN_BYTES) throw new Error('audio too small (' + buffer.length + 'B)');
    return buffer;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchWithRetry(text) {
  let lastError = null;
  for (let attempt = 0; attempt <= RETRY_DELAYS.length; attempt += 1) {
    try {
      return await fetchTts(text);
    } catch (error) {
      lastError = error;
      if (attempt < RETRY_DELAYS.length) await sleep(RETRY_DELAYS[attempt]);
    }
  }
  throw lastError || new Error('unknown error');
}

function collectUnits(script) {
  const units = [];
  const sections = Array.isArray(script && script.sections) ? script.sections : [];
  for (const section of sections) {
    const sentences = Array.isArray(section && section.sentences) ? section.sentences : [];
    for (const sentence of sentences) {
      if (!sentence || typeof sentence.en !== 'string' || !sentence.en.trim()) continue;
      units.push({ id: String(sentence.id || 'unit-' + (units.length + 1)), en: sentence.en });
    }
  }
  return units;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const scriptPath = join(DATA_DIR, 'shadowing.json');
  if (!existsSync(scriptPath)) {
    console.error('[shadowing-audio] missing data/shadowing.json — run node scripts/build-shadowing.mjs first');
    process.exit(1);
  }
  const script = JSON.parse(readFileSync(scriptPath, 'utf8'));
  let units = collectUnits(script);
  if (args.only) units = units.filter((unit) => args.only.has(unit.id));
  if (args.limit > 0) units = units.slice(0, args.limit);
  if (!units.length) {
    console.error('[shadowing-audio] no sentences to process');
    process.exit(1);
  }

  mkdirSync(AUDIO_DIR, { recursive: true });

  const manifestPath = MANIFEST_PATH;
  const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : null;
  manifestUnits = (manifest && manifest.units && typeof manifest.units === 'object') ? manifest.units : {};
  const partialRun = Boolean(args.only || args.limit > 0);
  // A full run rebuilds the manifest from the current script so that sentences
  // that were merged or dropped do not linger as dangling entries.
  const unitsMap = partialRun ? { ...manifestUnits } : {};
  if (args.force && !partialRun) for (const id of Object.keys(unitsMap)) delete unitsMap[id];

  let generated = 0;
  let cached = 0;
  let failed = 0;
  let bytes = 0;
  const failures = [];

  for (let index = 0; index < units.length; index += 1) {
    const unit = units[index];
    const hash = textHash(unit.en);
    const parts = splitForTts(unit.en);
    if (!parts.length) continue;
    const entries = [];
    let unitOk = true;
    for (let partIndex = 0; partIndex < parts.length; partIndex += 1) {
      const file = audioFileName(unit.id, partIndex + 1);
      const target = join(AUDIO_DIR, file);
      if (canReuse(unit.id, hash, target, args.force)) {
        cached += 1;
        bytes += statSync(target).size;
        entries.push(file);
        continue;
      }
      try {
        const buffer = await fetchWithRetry(parts[partIndex]);
        const temporary = target + '.tmp-' + process.pid;
        writeFileSync(temporary, buffer);
        renameSync(temporary, target);
        generated += 1;
        bytes += buffer.length;
        entries.push(file);
      } catch (error) {
        unitOk = false;
        failed += 1;
        failures.push(unit.id + ' part ' + (partIndex + 1) + ': ' + (error && error.message ? error.message : String(error)));
        break;
      }
      await sleep(STEP_DELAY_MS);
    }
    if (unitOk && entries.length) {
      const previous = manifestUnits[unit.id];
      unitsMap[unit.id] = {
        parts: entries,
        charsTotal: unit.en.length,
        textHash: hash,
        generatedAt: previous && previous.textHash === hash && previous.generatedAt
          ? previous.generatedAt
          : new Date().toISOString(),
      };
    }
    process.stdout.write('\r[shadowing-audio] ' + (index + 1) + '/' + units.length + '  generated=' + generated + '  cached=' + cached + '  failed=' + failed + '   ');
  }
  process.stdout.write('\n');

  // Remove orphan audio files (sentences that were merged, renamed or dropped).
  if (!partialRun) {
    const referenced = new Set();
    for (const entry of Object.values(unitsMap)) {
      for (const file of entry.parts || []) referenced.add(file);
    }
    for (const file of readdirSync(AUDIO_DIR)) {
      if (!file.startsWith('sh-') || !file.endsWith('.mp3')) continue;
      if (referenced.has(file)) continue;
      try {
        unlinkSync(join(AUDIO_DIR, file));
        console.log('[shadowing-audio] removed orphan ' + file);
      } catch { /* ignore */ }
    }
  }

  const output = {
    version: 2,
    source: 'google-translate-tts',
    sourceUrl: 'https://translate.googleapis.com/translate_tts',
    generatedAt: new Date().toISOString(),
    count: Object.keys(unitsMap).length,
    units: unitsMap,
  };
  const clientData = { version: 2, source: output.source, generatedAt: output.generatedAt, count: output.count, units: output.units };
  const clientSource = '// generated by scripts/build-shadowing-audio.mjs — do not edit by hand\n'
    + 'const SHADOWING_AUDIO = ' + JSON.stringify(clientData) + ';\n';

  if (partialRun && !args.allowPartial) {
    writeFileSync(MANIFEST_PATH + '.partial', JSON.stringify(output, null, 2) + '\n');
    writeFileSync(CLIENT_PART_PATH + '.partial', clientSource);
    console.log('[shadowing-audio] partial run — wrote ' + MANIFEST_PATH + '.partial and ' + CLIENT_PART_PATH + '.partial (production files untouched)');
  } else {
    writeFileSync(MANIFEST_PATH, JSON.stringify(output, null, 2) + '\n');
    writeFileSync(CLIENT_PART_PATH, clientSource);
    console.log('[shadowing-audio] manifest  ' + MANIFEST_PATH);
    console.log('[shadowing-audio] client    ' + CLIENT_PART_PATH);
  }
  console.log('[shadowing-audio] audio dir ' + AUDIO_DIR + '  (' + (bytes / (1024 * 1024)).toFixed(2) + ' MB touched)');
  console.log('[shadowing-audio] done: generated=' + generated + ' cached=' + cached + ' failed=' + failed + ' units=' + output.count);
  if (failures.length) {
    console.log('[shadowing-audio] failures (client will fall back to browser TTS for these):');
    for (const line of failures.slice(0, 12)) console.log('  - ' + line);
    if (failures.length > 12) console.log('  ... and ' + (failures.length - 12) + ' more');
    if (!args.allowPartial) {
      console.error('[shadowing-audio] failed units: ' + failures.length + ' — the manifest is incomplete');
      process.exitCode = 1;
    }
  }
}

main().catch((error) => {
  console.error('[shadowing-audio] fatal:', error);
  process.exit(1);
});
