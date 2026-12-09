#!/usr/bin/env node
// Build real CET-6 reading data (真题阅读) for dsh-english-coach.
//
// Source (AGPL-3.0): https://github.com/202704948-design/astrbot_plugin_cet6
//   - CET6_Perfect_Verified.json  (96 reading sections, 2018-2025)
//   - CET6_Answer.json            (answer keys for 44 papers)
// Data-quality fixes reused from the user's earlier project
//   https://github.com/alei37/dsh-cet6-tutor (docs/data-fixes):
//   * normalize "Section C - Passage N" -> "Section C1/C2" (answer key alignment)
//   * patch month / set_index from meta.filename (upstream uses "未知")
//   * clean answer strings: keep A-Z only, slice to question count
//   * listening answer overrides (Drhm1224 / cet6-all-in-one) for 2023-06 ~ 2025-12
//
// Outputs:
//   data/real-reading.json                     (debug/inspect artifact)
//   src/client/parts/15-real-data.js           (inlined into client.js bundle)
//
// Usage: node scripts/build-real-reading.mjs [--force] [--src <dir>]
//   --force   re-download sources even if cached
//   --src     use local directory containing CET6_Perfect_Verified.json etc.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = join(ROOT, 'data', '.cache');
const READING_OUT = join(ROOT, 'data', 'real-reading.json');
const CLIENT_PART = join(ROOT, 'src', 'client', 'parts', '15-real-data.js');

const SOURCES = [
  'https://cdn.jsdelivr.net/gh/202704948-design/astrbot_plugin_cet6@master',
  'https://raw.githubusercontent.com/202704948-design/astrbot_plugin_cet6/master',
];
const TUTOR_SOURCES = [
  'https://cdn.jsdelivr.net/gh/alei37/dsh-cet6-tutor@master/src/host.js',
  'https://raw.githubusercontent.com/alei37/dsh-cet6-tutor/master/src/host.js',
];

const args = process.argv.slice(2);
const force = args.includes('--force');
const srcDirArg = args.indexOf('--src');
const localSrcDir = srcDirArg >= 0 ? args[srcDirArg + 1] : null;

function log(...parts) {
  console.log(...parts);
}

async function fetchText(url, timeoutMs = 60000) {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return res.text();
}

async function readSource(name) {
  if (localSrcDir) {
    const p = join(localSrcDir, name);
    if (existsSync(p)) return readFile(p, 'utf8');
  }
  const cachePath = join(CACHE, name);
  if (!force && existsSync(cachePath)) {
    return readFile(cachePath, 'utf8');
  }
  let lastError = null;
  for (const base of SOURCES) {
    try {
      const text = await fetchText(`${base}/${encodeURIComponent(name)}`);
      await mkdir(CACHE, { recursive: true });
      await writeFile(cachePath, text);
      log(`· downloaded ${name} (${text.length} chars)`);
      return text;
    } catch (err) {
      lastError = err;
    }
  }
  throw new Error(`无法下载 ${name}: ${lastError && lastError.message}`);
}

async function readTutorHost() {
  const cachePath = join(CACHE, 'dsh-cet6-tutor-host.js');
  if (!force && existsSync(cachePath)) return readFile(cachePath, 'utf8');
  let lastError = null;
  for (const url of TUTOR_SOURCES) {
    try {
      const text = await fetchText(url);
      await mkdir(CACHE, { recursive: true });
      await writeFile(cachePath, text);
      log(`· downloaded dsh-cet6-tutor host.js (${text.length} chars)`);
      return text;
    } catch (err) {
      lastError = err;
    }
  }
  log(`! 无法下载 dsh-cet6-tutor host.js（跳过听力答案覆盖）: ${lastError && lastError.message}`);
  return null;
}

// ---------------------------------------------------------------------------
// normalization helpers
// ---------------------------------------------------------------------------

const TYPE_MAP = {
  'Section A': { kind: 'cloze', ansKey: 'Section A' },
  'Section B': { kind: 'matching', ansKey: 'Section B' },
  'Section C - Passage 1': { kind: 'careful', ansKey: 'Section C1', passageNo: 1 },
  'Section C - Passage 2': { kind: 'careful', ansKey: 'Section C2', passageNo: 2 },
};

function normMonth(value) {
  const s = String(value ?? '').trim();
  if (/^\d+$/.test(s)) return s.padStart(2, '0');
  return s;
}

function patchMeta(meta) {
  const m = { ...(meta || {}) };
  const fname = String(m.filename || '');
  if (!m.month || String(m.month) === '未知' || String(m.month) === 'x') {
    const mm = fname.match(/(\d{4})\s*年\s*(\d{1,2})\s*月/);
    if (mm) m.month = mm[2];
  }
  if (!m.set_index || String(m.set_index) === 'x' || String(m.set_index) === '1') {
    const zhDigits = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
    const ms = fname.match(/第\s*(\d+)\s*套/) || fname.match(/全\s*(\d+)\s*套/);
    if (ms) {
      m.set_index = ms[1];
    } else {
      const zh = fname.match(/第\s*([一二三四五六七八九十]+)\s*套/);
      if (zh) {
        const digits = zh[1].split('').map((ch) => zhDigits[ch]);
        if (digits.every((value) => value !== undefined)) {
          // 单字数字直接映射；"十X" 这类组合按 10+X 处理。
          if (digits.length === 1) m.set_index = digits[0];
          else if (digits[0] === 10) m.set_index = 10 + (digits[1] || 0);
          else if (digits[1] === 10) m.set_index = digits[0] * 10;
        }
      }
    }
  }
  return m;
}

function paperKeyOf(meta) {
  return `${meta.year}_${normMonth(meta.month)}_${meta.set_index}`;
}

function stripInstruction(text) {
  return String(text || '')
    .replace(/^\s*Questions\s+\d+\s+to\s+\d+\s+are\s+based\s+on\s+the\s+following\s+passage\.?\s*/i, '')
    .replace(/^\s*Directions:.*?\n/i, '')
    .trim();
}

function cleanAnswerLetters(raw, expected, alphabet) {
  const letters = String(raw || '').toUpperCase().replace(/[^A-Z]/g, '');
  if (!letters) return null;
  const allowed = new Set(alphabet.split(''));
  for (const ch of letters) {
    if (!allowed.has(ch)) return null;
  }
  if (expected && letters.length < expected) return null;
  return expected ? letters.slice(0, expected) : letters;
}

// ---------------------------------------------------------------------------
// section parsers
// ---------------------------------------------------------------------------

/**
 * The upstream docx export sometimes keeps the word bank heading or a stray
 * candidate-pool line inside the passage body. Strip them.
 */
function stripClozeNoise(text) {
  return String(text || '')
    .split('\n')
    .filter((line) => {
      const trimmed = line.trim();
      if (!trimmed) return true;
      if (/候选词汇池|候选词|词汇池|word bank/i.test(trimmed)) return false;
      if (/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(trimmed)) return false;
      // a bank-ish line: "A) word  I) word"
      if (/^(?:[A-O]|0)\s*[).、）]/.test(trimmed) && /\s(?:[A-O]|0)\s*[).、）]/.test(trimmed)) return false;
      return true;
    })
    .join('\n')
    .replace(/【\s*候选词汇池\s*】/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseCloze(content, answers) {
  // word bank: letter -> single word, tolerant to "0)" (zero for O), full-width
  // parens, two-column layout and "【 候选词汇池 】" separators.
  const bank = new Map();
  const bankRe = /(?:^|[\s(（:：])([A-O]|0)\s*[).、）:：]\s*([A-Za-z][A-Za-z'’-]{1,24})/g;
  let match;
  while ((match = bankRe.exec(content)) !== null) {
    const letter = match[1] === '0' ? 'O' : match[1];
    if (!bank.has(letter)) bank.set(letter, match[2].replace(/[’‘]/g, "'"));
  }
  const letters = 'ABCDEFGHIJKLMNO'.split('');
  if (!letters.every((l) => bank.has(l))) return null;

  // passage = content before the word bank. Locate the first bank line start.
  const startRe = /(?:^|\n)\s*(?:[A-O]|0)\s*[).、）]\s*[A-Za-z]/g;
  let bankStart = -1;
  let startMatch;
  while ((startMatch = startRe.exec(content)) !== null) {
    const letter = (startMatch[0].match(/[A-O0]/) || [''])[0];
    const normalized = letter === '0' ? 'O' : letter;
    if (normalized === 'A' && bankStart < 0) bankStart = startMatch.index;
  }
  if (bankStart < 0) return null;
  let passage = stripClozeNoise(content.slice(0, bankStart).trim());
  passage = stripInstruction(passage);
  // Drop trailing "候选词汇池" heading noise (before passage usually absent).
  const qnums = [];
  for (let n = 26; n <= 35; n += 1) qnums.push(n);

  // Mark each blank occurrence in order; each number must appear exactly once.
  const parts = [];
  let cursor = 0;
  let marked = passage;
  const missing = [];
  let searchFrom = 0;
  for (const n of qnums) {
    // Blanks are often glued to the following word (e.g. "26stress") and the
    // docx extraction may also put the digits in odd places, so match a bare
    // number (digits only, no letters around) in document order instead of
    // requiring whitespace on both sides.
    const re = new RegExp(`(?<!\\d)${n}(?!\\d)`);
    const hit = re.exec(marked.slice(searchFrom));
    if (!hit) {
      missing.push(n);
      continue;
    }
    const index = searchFrom + hit.index;
    const insert = `\u0000${n}\u0000`;
    marked = marked.slice(0, index) + insert + marked.slice(index + String(n).length);
    searchFrom = index + insert.length;
  }
  if (missing.length) { if (process.env.DEBUG_CLOZE) console.error('cloze missing', missing); return null; }
  while (cursor < marked.length) {
    const next = marked.indexOf('\u0000', cursor);
    if (next < 0) {
      parts.push({ t: marked.slice(cursor) });
      break;
    }
    if (next > cursor) parts.push({ t: marked.slice(cursor, next) });
    const end = marked.indexOf('\u0000', next + 1);
    const n = marked.slice(next + 1, end);
    parts.push({ n: Number(n) });
    cursor = end + 1;
  }
  const compactParts = parts.filter((p) => (p.t === undefined ? true : p.t.trim() !== ''));
  const blankCount = compactParts.filter((p) => p.n !== undefined).length;
  const textCount = compactParts.length - blankCount;
  if (blankCount !== 10 || textCount !== 11) { if (process.env.DEBUG_CLOZE) console.error('cloze parts', blankCount, textCount); return null; }
  const answerLetters = cleanAnswerLetters(answers, 10, 'ABCDEFGHIJKLMNO');
  if (!answerLetters) { if (process.env.DEBUG_CLOZE) console.error('cloze answers bad', answers); return null; }
  const wordBank = letters.map((key) => ({ key, word: bank.get(key) }));
  return {
    qnums,
    parts: compactParts,
    wordBank,
    answers: Object.fromEntries(qnums.map((n, i) => [String(n), answerLetters[i]])),
  };
}

function parseMatching(content, answers) {
  const markerRe = /(?:【\s*([A-O])\s*】|\[\s*([A-O])\s*\])/g;
  const rawMarkers = [];
  let m;
  while ((m = markerRe.exec(content)) !== null) {
    rawMarkers.push({ key: (m[1] || m[2] || '').toUpperCase(), start: m.index, end: markerRe.lastIndex });
  }
  // Some docx extractions contain duplicate or out-of-order markers (e.g. a
  // stray 【 H 】 in the middle of the passage). Keep the longest
  // monotonically increasing subsequence of markers so paragraph letters stay
  // in the intended A->... order while dropping duplicates / stray markers.
  const lisIndices = (() => {
    const tails = [];
    const tailIndex = [];
    const previous = new Array(rawMarkers.length).fill(-1);
    for (let i = 0; i < rawMarkers.length; i += 1) {
      const value = rawMarkers[i].key.charCodeAt(0);
      let low = 0;
      let high = tails.length;
      while (low < high) {
        const mid = (low + high) >> 1;
        if (tails[mid] < value) low = mid + 1;
        else high = mid;
      }
      if (low > 0) previous[i] = tailIndex[low - 1];
      tails[low] = value;
      tailIndex[low] = i;
    }
    const out = [];
    let cursor = tails.length ? tailIndex[tails.length - 1] : -1;
    while (cursor >= 0) {
      out.push(rawMarkers[cursor]);
      cursor = previous[cursor];
    }
    return out.reverse();
  })();
  const markers = lisIndices;
  if (markers.length < 10) return null;
  const intro = stripInstruction(content.slice(0, markers[0].start));
  const paragraphs = [];
  for (let i = 0; i < markers.length; i += 1) {
    const from = markers[i].end;
    const to = i + 1 < markers.length ? markers[i + 1].start : content.length;
    let rawText = content.slice(from, to);
    if (i + 1 === markers.length) {
      // Statements usually follow the last paragraph: cut them off.
      const cut = findStatementStart(rawText);
      if (cut >= 0) rawText = rawText.slice(0, cut);
    }
    const text = rawText
      .replace(/【\s*[A-O]\s*】/g, ' ')
      .replace(/\[\s*[A-O]\s*\]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (text) paragraphs.push({ key: markers[i].key, text });
  }
  // statements 36-45
  const lastMarker = markers[markers.length - 1];
  const tail = content.slice(lastMarker.end);
  const statements = parseNumberedStatements(tail, 36, 45);
  if (statements.length !== 10) return null;
  const answerLetters = cleanAnswerLetters(answers, 10, 'ABCDEFGHIJKLMNO');
  if (!answerLetters) return null;
  const paragraphKeys = new Set(paragraphs.map((paragraph) => paragraph.key));
  if (answerLetters.split('').some((letter) => !paragraphKeys.has(letter))) return null;
  return {
    intro,
    paragraphs,
    statements,
    qnums: statements.map((s) => s.n),
    answers: Object.fromEntries(statements.map((s, i) => [String(s.n), answerLetters[i]])),
  };
}

function findStatementStart(text) {
  const m = /\n\s*36\s*[).、．]/.exec(text);
  return m ? m.index : -1;
}

function parseNumberedStatements(text, start, end) {
  const re = /(?:^|\n)\s*(\d{1,2})\s*[).、．)]\s*/g;
  const hits = [];
  let m;
  while ((m = re.exec(text)) !== null) {
    const n = Number(m[1]);
    if (n >= start && n <= end) hits.push({ n, start: m.index, contentStart: re.lastIndex });
  }
  const out = [];
  for (let i = 0; i < hits.length; i += 1) {
    const from = hits[i].contentStart;
    const to = i + 1 < hits.length ? hits[i + 1].start : text.length;
    const body = text.slice(from, to).replace(/\s+/g, ' ').trim();
    if (body && !/^(?:Section|Questions|Directions)/i.test(body)) out.push({ n: hits[i].n, text: body });
  }
  // de-duplicate by number, keep first
  const seen = new Set();
  return out.filter((s) => (seen.has(s.n) ? false : (seen.add(s.n), true)));
}

function parseCareful(content, answers, passageNo) {
  const startNum = passageNo === 1 ? 46 : 51;
  const qStartRe = new RegExp(`(?:^|\\n)\\s*(${startNum}|${startNum + 1}|${startNum + 2}|${startNum + 3}|${startNum + 4})\\s*[).、．]`, 'g');
  const starts = [];
  let m;
  while ((m = qStartRe.exec(content)) !== null) {
    const number = Number(m[1]);
    if (starts.some((item) => item.number === number)) continue;
    starts.push({ number, at: m.index, contentStart: qStartRe.lastIndex });
  }
  if (!starts.length) return null;
  starts.sort((left, right) => left.at - right.at);
  const passage = stripInstruction(content.slice(0, starts[0].at));
  const questions = [];
  for (let index = 0; index < starts.length; index += 1) {
    const start = starts[index];
    const chunkEnd = index + 1 < starts.length ? starts[index + 1].at : content.length;
    const chunk = content.slice(start.contentStart, chunkEnd);
    const optionRe = /(?:^|\n)\s*([A-D])\s*[).、．）]\s*/g;
    const optionHits = [];
    let hit;
    while ((hit = optionRe.exec(chunk)) !== null) {
      optionHits.push({ key: hit[1], textStart: optionRe.lastIndex, at: hit.index });
    }
    if (optionHits.length < 4) continue;
    const options = [];
    for (let i = 0; i < optionHits.length; i += 1) {
      const from = optionHits[i].textStart;
      const to = i + 1 < optionHits.length ? optionHits[i + 1].at : chunk.length;
      const text = chunk.slice(from, to).replace(/\s+/g, ' ').trim();
      if (!options.some((option) => option.key === optionHits[i].key)) {
        options.push({ key: optionHits[i].key, text });
      }
    }
    const keys = options.map((option) => option.key).sort().join('');
    if (keys !== 'ABCD') continue;
    const stem = chunk.slice(0, optionHits[0].at).replace(/\s+/g, ' ').trim();
    if (!stem) continue;
    const expected = startNum + questions.length;
    if (start.number !== expected) continue;
    questions.push({
      n: start.number,
      stem,
      options: options.sort((left, right) => left.key.localeCompare(right.key)),
    });
  }
  if (questions.length !== 5) return null;
  const answerLetters = cleanAnswerLetters(answers, 5, 'ABCD');
  if (!answerLetters) return null;
  return {
    passage,
    questions: questions.map((question, index) => ({
      n: question.n,
      stem: question.stem,
      options: question.options.map((option) => ({ key: option.key, text: option.text })),
      answer: answerLetters[index],
    })),
    qnums: questions.map((question) => question.n),
  };
}

// ---------------------------------------------------------------------------
// listening answer overrides (from user's earlier project)
// ---------------------------------------------------------------------------

function extractListeningOverrides(hostJs) {
  const out = {};
  if (!hostJs) return out;
  const re = /LISTENING_ANSWER_OVERRIDES\['([^']+)'\]\s*=\s*(\{[\s\S]*?\});/g;
  let m;
  while ((m = re.exec(hostJs)) !== null) {
    try {
      const value = JSON.parse(m[2].replace(/'/g, '"').replace(/,(\s*})/g, '$1'));
      if (value && Object.keys(value).length === 25) out[m[1]] = value;
    } catch {
      /* ignore malformed override */
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// main
// ---------------------------------------------------------------------------

async function main() {
  const verifiedRaw = await readSource('CET6_Perfect_Verified.json');
  const answersRaw = await readSource('CET6_Answer.json');
  const verified = JSON.parse(verifiedRaw);
  const answerMap = JSON.parse(answersRaw);

  const tutorHost = await readTutorHost();
  const listeningOverrides = extractListeningOverrides(tutorHost || '');
  log(`· listening overrides: ${Object.keys(listeningOverrides).length} 套`);

  const skipped = [];
  const papersByKey = new Map();
  for (const item of verified) {
    const typeInfo = TYPE_MAP[item.type];
    if (!typeInfo) {
      skipped.push({ paperId: String((item.meta && item.meta.filename) || ''), type: item.type, reason: `unknown type: ${item.type}` });
      continue;
    }
    const meta = patchMeta(item.meta);
    const key = paperKeyOf(meta);
    if (String(meta.month) === '未知' || !meta.month || !meta.year) {
      skipped.push({ paperId: key, type: typeInfo.kind, reason: `unmapped month: ${key}` });
      continue;
    }
    const answerEntry = answerMap[key];
    const rawAnswer = answerEntry && answerEntry.answers ? answerEntry.answers[typeInfo.ansKey] : null;
    const section = { key, meta, kind: typeInfo.kind, passageNo: typeInfo.passageNo || 0, content: item.content || '', rawAnswer };
    if (!papersByKey.has(key)) papersByKey.set(key, []);
    papersByKey.get(key).push(section);
  }

  const papers = [];
  for (const [key, sections] of [...papersByKey.entries()]) {
    const meta = sections[0].meta;
    const title = `${meta.year}.${normMonth(meta.month)} 第${meta.set_index}套`;
    const outSections = [];
    for (const sec of sections) {
      let parsed = null;
      if (sec.kind === 'cloze') parsed = parseCloze(sec.content, sec.rawAnswer);
      else if (sec.kind === 'matching') parsed = parseMatching(sec.content, sec.rawAnswer);
      else parsed = parseCareful(sec.content, sec.rawAnswer, sec.passageNo || 1);
      if (!parsed) {
        skipped.push({ paperId: key, type: sec.kind, reason: `parse failed: ${key} ${sec.kind}` });
        continue;
      }
      outSections.push({
        id: `${key}_${sec.kind}${sec.kind === 'careful' ? sec.passageNo || '' : ''}`,
        kind: sec.kind,
        ...(sec.kind === 'careful' ? { passageNo: sec.passageNo } : {}),
        ...parsed,
      });
    }
    if (!outSections.length) continue;
    papers.push({
      id: key,
      title,
      year: Number(meta.year),
      month: normMonth(meta.month),
      setIndex: Number(meta.set_index) || 1,
      sections: outSections,
    });
  }

  papers.sort((a, b) => (b.year - a.year) || (b.month - a.month) || (b.setIndex - a.setIndex));
  const counts = { papers: papers.length, sections: 0, cloze: 0, matching: 0, careful: 0 };
  for (const p of papers) {
    for (const s of p.sections) {
      counts.sections += 1;
      counts[s.kind] += 1;
    }
  }

  const payload = {
    version: 2,
    source: 'astrbot_plugin_cet6 (CET6_Perfect_Verified.json + CET6_Answer.json)',
    sourceUrl: 'https://github.com/202704948-design/astrbot_plugin_cet6',
    dataFixesFrom: 'https://github.com/alei37/dsh-cet6-tutor',
    license: 'AGPL-3.0',
    generatedAt: new Date().toISOString(),
    counts,
    skipped,
    papers,
  };
  payload._meta = {
    source: payload.sourceUrl,
    license: payload.license,
    generatedAt: payload.generatedAt,
    schemaVersion: 2,
    papers: counts.papers,
    sections: counts.sections,
    skipped: skipped.length,
  };
  await mkdir(dirname(READING_OUT), { recursive: true });
  await writeFile(READING_OUT, JSON.stringify(payload, null, 0));

  const listeningPayload = {
    version: 1,
    source: 'Drhm1224/cet6-all-in-one (via alei37/dsh-cet6-tutor)',
    sourceUrl: 'https://github.com/Drhm1224/cet6-all-in-one',
    license: 'AGPL-3.0',
    generatedAt: new Date().toISOString(),
    count: Object.keys(listeningOverrides).length,
    answers: listeningOverrides,
  };
  await writeFile(join(ROOT, 'data', 'real-listening-answers.json'), JSON.stringify(listeningPayload, null, 0));

  const clientCode = `// AUTO-GENERATED by scripts/build-real-reading.mjs — do not edit by hand.
// Real CET-6 reading data (AGPL-3.0, astrbot_plugin_cet6 + dsh-cet6-tutor data fixes)
// and authoritative listening answers (Drhm1224/cet6-all-in-one).
const REAL_READING_DATA = ${JSON.stringify(payload)};
const REAL_LISTENING_ANSWERS = ${JSON.stringify(listeningPayload)};
`;
  await mkdir(dirname(CLIENT_PART), { recursive: true });
  await writeFile(CLIENT_PART, clientCode);

  log('');
  log(`· skipped entries: ${skipped.length}`);
  log(`✅ real reading: ${counts.papers} papers / ${counts.sections} sections ` +
    `(cloze ${counts.cloze}, matching ${counts.matching}, careful ${counts.careful})`);
  log(`   reading json: ${READING_OUT} (${(await readFile(READING_OUT)).length} B)`);
  log(`   client part : ${CLIENT_PART} (${(await readFile(CLIENT_PART)).length} B)`);
  if (skipped.length) {
    log(`   skipped ${skipped.length} items:`);
    for (const item of skipped.slice(0, 20)) log(`   - ${item.reason}`);
  }
}

main().catch((err) => {
  console.error('build-real-reading failed:', err);
  process.exit(1);
});
