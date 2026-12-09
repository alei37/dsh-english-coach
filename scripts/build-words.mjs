/**
 * Build the offline lexicon used by the plugin's host half.
 *
 * Source: ECDICT (https://github.com/skywind3000/ECDICT, MIT) — a single
 * 66 MB CSV published on GitHub. We only keep the words tagged `cet4`/`cet6`
 * (CET-6 builds on the CET-4 vocabulary) and strip the columns the plugin
 * never renders, which shrinks ~770k rows down to a few thousand entries.
 *
 * Usage:
 *   node scripts/build-words.mjs            # cached download when present
 *   node scripts/build-words.mjs --force    # re-download ecdict.csv
 *   node scripts/build-words.mjs --csv path # use a local csv copy
 */
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, rename, stat, writeFile, rm } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const DATA = resolve(ROOT, 'data');
const CACHE = resolve(DATA, '.cache', 'ecdict.csv');
const OUT = resolve(DATA, 'words.json');
const URL_ECDICT = 'https://raw.githubusercontent.com/skywind3000/ECDICT/master/ecdict.csv';

const KEEP_TAGS = ['cet4', 'cet6', 'ky', 'ielts', 'toefl', 'gre', 'gk', 'zk'];
const TAG_SET = new Set(KEEP_TAGS);

function log(...args) {
  console.log('[build-words]', ...args);
}

interface_placeholder: {
  // (kept as a plain module — no TypeScript here)
}

/** Minimal RFC-4180 CSV parser that tolerates embedded newlines and "" escapes. */
function* parseCsv(text) {
  const length = text.length;
  let row = [];
  let field = '';
  let index = 0;
  let inQuotes = false;

  while (index < length) {
    const char = text[index];
    if (inQuotes) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 2;
          continue;
        }
        inQuotes = false;
        index += 1;
        continue;
      }
      field += char;
      index += 1;
      continue;
    }
    if (char === '"') {
      inQuotes = true;
      index += 1;
      continue;
    }
    if (char === ',') {
      row.push(field);
      field = '';
      index += 1;
      continue;
    }
    if (char === '\n' || char === '\r') {
      if (char === '\r' && text[index + 1] === '\n') index += 1;
      row.push(field);
      field = '';
      yield row;
      row = [];
      index += 1;
      continue;
    }
    field += char;
    index += 1;
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    yield row;
  }
}

async function download() {
  if (existsSync(CACHE)) {
    const info = await stat(CACHE);
    log(`cached ${CACHE} (${(info.size / 1024 / 1024).toFixed(1)} MB)`);
    return;
  }
  log(`downloading ${URL_ECDICT} …`);
  await mkdir(dirname(CACHE), { recursive: true });
  const response = await fetch(URL_ECDICT, { redirect: 'follow' });
  if (!response.ok || !response.body) {
    throw new Error(`download failed: HTTP ${response.status}`);
  }
  const temp = `${CACHE}.part`;
  await pipeline(Readable.fromWeb(response.body), createWriteStream(temp));
  await rename(temp, CACHE);
  const info = await stat(CACHE);
  log(`downloaded ${(info.size / 1024 / 1024).toFixed(1)} MB`);
}

function readAll(path) {
  return new Promise((resolvePromise, reject) => {
    const chunks = [];
    createReadStream(path, { encoding: 'utf8' })
      .on('data', (chunk) => chunks.push(chunk))
      .on('error', reject)
      .on('end', () => resolvePromise(chunks.join('')));
  });
}

function toInt(value) {
  const number = Number.parseInt(String(value ?? '').trim(), 10);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

function clean(text, max = 0) {
  let value = String(text ?? '').replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ').trim();
  if (max > 0 && value.length > max) value = `${value.slice(0, max - 1)}…`;
  return value;
}

function parseExchange(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return undefined;
  const forms = {};
  for (const segment of text.split('/')) {
    const [key, value] = segment.split(':', 2);
    if (key && value) forms[key] = value;
  }
  return Object.keys(forms).length > 0 ? forms : undefined;
}

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const csvFlag = args.indexOf('--csv');
  let csvPath = CACHE;
  if (csvFlag >= 0 && args[csvFlag + 1]) csvPath = resolve(process.cwd(), args[csvFlag + 1]);
  if (force && csvPath === CACHE && existsSync(CACHE)) await rm(CACHE, { force: true });

  if (csvPath === CACHE) await download();
  else if (!existsSync(csvPath)) throw new Error(`csv not found: ${csvPath}`);

  const startedAt = Date.now();
  log(`reading ${csvPath} …`);
  const text = await readAll(csvPath);
  log(`read ${(text.length / 1024 / 1024).toFixed(1)} MB of csv characters`);

  let header = null;
  const words = [];
  let rows = 0;
  let skipped = 0;
  for (const cells of parseCsv(text)) {
    rows += 1;
    if (!header) {
      header = cells.map((cell) => cell.trim().toLowerCase());
      continue;
    }
    if (cells.length < 5) {
      skipped += 1;
      continue;
    }
    const at = (name) => cells[header.indexOf(name)] ?? '';
    const word = clean(at('word'));
    if (!word) continue;
    const tags = String(at('tag') ?? '').toLowerCase().split(/\s+/).filter(Boolean);
    const interesting = tags.filter((tag) => TAG_SET.has(tag));
    if (interesting.length === 0) continue;

    const phonetic = clean(at('phonetic'), 80);
    const translation = clean(at('translation'), 320);
    const definition = clean(at('definition'), 240);
    if (!translation && !definition) {
      skipped += 1;
      continue;
    }
    const entry = {
      word,
      phonetic,
      translation,
      definition,
      pos: clean(at('pos'), 120),
      collins: toInt(at('collins')),
      oxford: toInt(at('oxford')),
      tags: interesting,
      bnc: toInt(at('bnc')),
      frq: toInt(at('frq')),
    };
    const exchange = parseExchange(at('exchange'));
    if (exchange) entry.exchange = exchange;
    words.push(entry);
  }

  // Deduplicate by lowercase headword; keep the entry carrying more senses.
  const byWord = new Map();
  for (const entry of words) {
    const key = entry.word.toLowerCase();
    const previous = byWord.get(key);
    if (!previous || entry.translation.length > previous.translation.length) byWord.set(key, entry);
  }
  const list = Array.from(byWord.values()).sort((a, b) => a.word.localeCompare(b.word));

  const counts = { cet4: 0, cet6: 0 };
  for (const entry of list) {
    if (entry.tags.includes('cet4')) counts.cet4 += 1;
    if (entry.tags.includes('cet6')) counts.cet6 += 1;
  }

  await mkdir(DATA, { recursive: true });
  const payload = {
    version: 1,
    source: 'ECDICT',
    sourceUrl: 'https://github.com/skywind3000/ECDICT',
    license: 'MIT',
    generatedAt: new Date().toISOString(),
    count: list.length,
    counts,
    words: list,
  };
  await writeFile(OUT, JSON.stringify(payload));
  const outInfo = await stat(OUT);
  log(`csv rows=${rows} skipped=${skipped} kept=${list.length} (cet4=${counts.cet4}, cet6=${counts.cet6})`);
  log(`wrote ${OUT} (${(outInfo.size / 1024 / 1024).toFixed(2)} MB) in ${((Date.now() - startedAt) / 1000).toFixed(1)}s`);
}

main().catch((error) => {
  console.error('[build-words] failed:', error);
  process.exitCode = 1;
});
