#!/usr/bin/env node
/**
 * Validate the real CET-6 content data before packaging.
 *
 * Scope (all client-inlined real data sources):
 *   - data/real-reading.json       真题阅读（papers / sections）
 *   - data/listening-bank.json     听力题库（27 套 × 25 题，A/B/C = 8/7/10）
 *   - data/listening-answers.json  听力答案合并清单（27 套 × 25 题 + provenance）
 *   - data/shadowing.json          跟读讲稿（sections / sentences / meta.wpm）
 *   - data/shadowing-audio.json    跟读标准音清单（units / parts / textHash）
 *
 * Usage: node scripts/validate-content.mjs [--dir data] [--json] [--check-disk]
 *
 * `--check-disk` additionally verifies every referenced sh-*.mp3 exists in
 * data/listening-audio/ and is >= 512 bytes, and reports orphan sh-*.mp3 files.
 *
 * Exit code 0 when `ok` is true, 1 otherwise.
 */
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const PKG_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MIN_AUDIO_BYTES = 512;

const errors = [];
const counts = {};

function fail(file, message) {
  errors.push(`${file}: ${message}`);
}

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function loadJson(dir, file) {
  let text;
  try {
    text = readFileSync(join(dir, file), 'utf8');
  } catch (error) {
    fail(file, `文件缺失或不可读 (${error && error.code})`);
    return null;
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    fail(file, `JSON 解析失败: ${error && error.message}`);
    return null;
  }
}

// ------------------------------------------------------------ real reading
function validateRealReading(dir) {
  const file = 'real-reading.json';
  const payload = loadJson(dir, file);
  if (!payload) return;
  if (!isObject(payload) || !Array.isArray(payload.papers)) {
    fail(file, '顶层必须为 { papers: [...] }');
    return;
  }
  let sections = 0;
  for (const paper of payload.papers) {
    if (!isObject(paper) || !isNonEmptyString(paper.id)) {
      fail(file, 'paper 缺少 id');
      continue;
    }
    const list = Array.isArray(paper.sections) ? paper.sections : [];
    if (list.length === 0) fail(file, `${paper.id} 没有 section`);
    for (const section of list) {
      sections += 1;
      if (!isNonEmptyString(section.id)) fail(file, `${paper.id} 存在无 id 的 section`);
      if (!['cloze', 'matching', 'careful'].includes(section.kind)) fail(file, `${paper.id}/${section.id} kind 非法`);
      if (section.kind === 'careful') {
        const questions = Array.isArray(section.questions) ? section.questions : [];
        if (questions.length === 0) fail(file, `${paper.id}/${section.id} 没有题目`);
        for (const question of questions) {
          if (!isNonEmptyString(question.answer)) fail(file, `${paper.id}/${section.id} 题目缺少答案`);
        }
      } else if (!isObject(section.answers) || Object.keys(section.answers).length === 0) {
        fail(file, `${paper.id}/${section.id} 缺少答案`);
      }
    }
  }
  counts.realReadingPapers = payload.papers.length;
  counts.realReadingSections = sections;
  if (payload.papers.length < 15) fail(file, `真题套数过少（${payload.papers.length}）`);
  if (sections < 60) fail(file, `真题 section 过少（${sections}）`);
}

// ---------------------------------------------------------------- shadowing
function validateShadowing(dir) {
  const file = 'shadowing.json';
  const payload = loadJson(dir, file);
  if (!payload) return null;
  if (!isObject(payload) || !Array.isArray(payload.sections)) {
    fail(file, '顶层必须为 { sections: [...] }');
    return null;
  }

  let wpm = null;
  if (!isObject(payload.meta)) {
    fail(file, '缺少 meta（需要 meta.wpm / meta.estimatedSeconds）');
  } else {
    wpm = Number(payload.meta.wpm);
    if (!Number.isFinite(wpm) || wpm < 100 || wpm > 120) {
      fail(file, `meta.wpm=${JSON.stringify(payload.meta.wpm)} 必须在 100-120 之间`);
      wpm = null;
    }
    if (!Number.isFinite(Number(payload.meta.estimatedSeconds)) || Number(payload.meta.estimatedSeconds) <= 0) {
      fail(file, 'meta.estimatedSeconds 必须为正数');
    }
  }
  if (!isObject(payload.counts)) fail(file, '缺少 counts');

  const sentenceMap = new Map();
  const sectionIds = new Set();
  let sentenceCount = 0;
  let wordsTotal = 0;
  let secondsTotal = 0;

  for (const section of payload.sections) {
    if (!isObject(section)) {
      fail(file, 'section 必须为对象');
      continue;
    }
    if (!isNonEmptyString(section.id)) {
      fail(file, 'section 缺少 id');
    } else if (sectionIds.has(section.id)) {
      fail(file, `重复 section id "${section.id}"`);
    } else {
      sectionIds.add(section.id);
    }
    if (!isNonEmptyString(section.title)) fail(file, `${section.id || '?'} 缺少 title`);
    const sentences = Array.isArray(section.sentences) ? section.sentences : [];
    if (sentences.length === 0) fail(file, `${section.id || '?'} 没有句子`);

    for (const sentence of sentences) {
      sentenceCount += 1;
      if (!isObject(sentence)) {
        fail(file, `${section.id || '?'} 含非法句子对象`);
        continue;
      }
      const where = sentence.id || `${section.id || '?'}#${sentenceCount}`;
      if (!isNonEmptyString(sentence.id)) {
        fail(file, `${where} 句子缺少 id`);
      } else if (sentenceMap.has(sentence.id)) {
        fail(file, `重复句子 id "${sentence.id}"`);
      }

      if (!isNonEmptyString(sentence.en)) {
        fail(file, `${where} 英文 en 为空`);
      } else if (/【[^】]*】/.test(sentence.en)) {
        fail(file, `${where} 英文残留【…】提示标记`);
      }

      const zhText = typeof sentence.zh === 'string' ? sentence.zh : '';
      if (!zhText.trim() && sentence.zhShared !== true) {
        fail(file, `${where} 中文 zh 为空（仅允许 zhShared 标记的共享句）`);
      }
      if (zhText && /【[^】]*】/.test(zhText)) fail(file, `${where} 中文残留【…】提示标记`);

      if (sentence.cues !== undefined && !Array.isArray(sentence.cues)) {
        fail(file, `${where} cues 必须为数组`);
      }
      const words = Number(sentence.words);
      if (!Number.isFinite(words) || words <= 0) {
        fail(file, `${where} words 必须为正数`);
      } else {
        wordsTotal += words;
      }
      const seconds = Number(sentence.estimatedSeconds);
      if (!Number.isFinite(seconds) || seconds <= 0) {
        fail(file, `${where} estimatedSeconds 必须为正数`);
      } else {
        secondsTotal += seconds;
        if (wpm !== null && Number.isFinite(words) && words > 0) {
          const expected = Math.max(1, Math.round((words / wpm) * 60));
          if (seconds !== expected) {
            fail(file, `${where} estimatedSeconds=${seconds} 与 meta.wpm=${wpm} 不符（应为 ${expected}）`);
          }
        }
      }

      if (isNonEmptyString(sentence.id) && !sentenceMap.has(sentence.id)) {
        sentenceMap.set(sentence.id, sentence);
      }
    }
  }

  counts.shadowingSections = payload.sections.length;
  counts.shadowingSentences = sentenceCount;
  if (payload.sections.length < 5) fail(file, `sections 过少（${payload.sections.length}，至少 5）`);
  if (sentenceCount < 50) fail(file, `sentences 过少（${sentenceCount}，至少 50）`);

  if (isObject(payload.counts)) {
    if (Number(payload.counts.sections) !== payload.sections.length) {
      fail(file, `counts.sections=${payload.counts.sections} 与实际 ${payload.sections.length} 不符`);
    }
    if (Number(payload.counts.sentences) !== sentenceCount) {
      fail(file, `counts.sentences=${payload.counts.sentences} 与实际 ${sentenceCount} 不符`);
    }
    if (Number(payload.counts.words) !== wordsTotal) {
      fail(file, `counts.words=${payload.counts.words} 与实际 ${wordsTotal} 不符`);
    }
    const expectedMinutes = Math.max(1, Math.round(secondsTotal / 60));
    if (Number(payload.counts.estimatedMinutes) !== expectedMinutes) {
      fail(file, `counts.estimatedMinutes=${payload.counts.estimatedMinutes} 与 estimatedSeconds 汇总 ${expectedMinutes} 不符`);
    }
  }
  if (isObject(payload.meta)) {
    if (Number(payload.meta.estimatedSeconds) !== secondsTotal) {
      fail(file, `meta.estimatedSeconds=${payload.meta.estimatedSeconds} 与实际汇总 ${secondsTotal} 不符`);
    }
    if (Number(payload.meta.estimatedMinutes) !== Math.max(1, Math.round(secondsTotal / 60))) {
      fail(file, `meta.estimatedMinutes 与实际汇总不符`);
    }
  }
  return sentenceMap;
}

// ------------------------------------------------------------ shadowing audio
function validateShadowingAudio(dir, sentenceMap, checkDisk) {
  const file = 'shadowing-audio.json';
  const payload = loadJson(dir, file);
  if (!payload) return;
  if (!isObject(payload) || !isObject(payload.units)) {
    fail(file, '顶层必须为 { units: { <sentenceId>: { parts, charsTotal, textHash } } }');
    return;
  }
  const units = payload.units;
  const ids = Object.keys(units);
  if (!Number.isFinite(Number(payload.count))) {
    fail(file, '缺少 count');
  } else if (Number(payload.count) !== ids.length) {
    fail(file, `count=${payload.count} 与实际 units ${ids.length} 条不符`);
  }

  let partsTotal = 0;
  const referenced = new Set();
  for (const id of ids) {
    const unit = units[id];
    if (!isObject(unit)) {
      fail(file, `${id} unit 不是对象`);
      continue;
    }
    const parts = Array.isArray(unit.parts) ? unit.parts : [];
    if (parts.length === 0) fail(file, `${id} 没有 parts`);
    if (parts.length !== 0 && !parts.every((part) => isNonEmptyString(part))) {
      fail(file, `${id} parts 含非字符串或空文件名`);
    }
    partsTotal += parts.length;
    for (const part of parts) if (isNonEmptyString(part)) referenced.add(part);

    if (!isNonEmptyString(unit.textHash)) fail(file, `${id} 缺少 textHash`);
    const sentence = sentenceMap ? sentenceMap.get(id) : null;
    if (!sentence) continue;
    if (!Number.isFinite(Number(unit.charsTotal))) {
      fail(file, `${id} 缺少 charsTotal`);
    } else if (Number(unit.charsTotal) !== (sentence.en || '').length) {
      fail(file, `${id} charsTotal=${unit.charsTotal} 与正文长度 ${(sentence.en || '').length} 不符`);
    }
  }

  if (sentenceMap) {
    if (ids.length !== sentenceMap.size) {
      fail(file, `units 数量 ${ids.length} 与 shadowing 句数 ${sentenceMap.size} 不符`);
    }
    for (const id of sentenceMap.keys()) {
      if (!units[id]) fail(file, `句子 ${id} 没有预生成标准音`);
    }
    for (const id of ids) {
      if (!sentenceMap.has(id)) fail(file, `清单 unit ${id} 在 shadowing.json 中不存在`);
    }
  }

  const audioDir = join(dir, 'listening-audio');
  if (checkDisk) {
    if (!existsSync(audioDir)) {
      fail(file, `音频目录不存在：data/listening-audio`);
    } else {
      const missing = [];
      const tooSmall = [];
      for (const name of referenced) {
        const abs = join(audioDir, name);
        if (!existsSync(abs)) missing.push(name);
        else if (statSync(abs).size < MIN_AUDIO_BYTES) tooSmall.push(name);
      }
      if (missing.length) fail(file, `清单引用但磁盘缺失 ${missing.length} 个文件（如 ${missing.slice(0, 3).join(', ')}）`);
      if (tooSmall.length) fail(file, `小于 ${MIN_AUDIO_BYTES}B 的音频 ${tooSmall.length} 个（如 ${tooSmall.slice(0, 3).join(', ')}）`);
      const orphans = readdirSync(audioDir).filter((name) => /^sh-.*\.mp3$/.test(name) && !referenced.has(name));
      if (orphans.length) fail(file, `磁盘存在 ${orphans.length} 个清单外的孤儿 sh-*.mp3（如 ${orphans.slice(0, 3).join(', ')}）`);
    }
  }

  counts.shadowingAudioUnits = ids.length;
  counts.shadowingAudioParts = partsTotal;
}

// ------------------------------------------------------------ listening bank
const BANK_SECTION_SIZES = { A: 8, B: 7, C: 10 };
const OPTION_KEYS = ['A', 'B', 'C', 'D'];
const OPTION_TEXT_MAX = 300;
const OPTION_LEAK_MARKERS = ['Section B Directions', 'Section C Directions', 'Reading Comprehension'];
const WORD_INTERNAL_UPPER_A = /[a-z]A[a-z]/;
const LISTENING_PLACEHOLDER = '[听力原题]';

function validateListeningBank(dir) {
  const file = 'listening-bank.json';
  const payload = loadJson(dir, file);
  if (!payload) return null;
  if (!isObject(payload)) {
    fail(file, '顶层必须为「套次 id → paper」对象');
    return null;
  }
  // `_meta` (and any other underscore key) carries provenance, not a paper.
  const paperIds = Object.keys(payload).filter((key) => key.charAt(0) !== '_');
  counts.listeningBankPapers = paperIds.length;
  if (paperIds.length !== 27) fail(file, `套数必须 27（实际 ${paperIds.length}）`);

  let questionTotal = 0;
  for (const paperId of paperIds) {
    const where = `${paperId}`;
    if (!/^\d{4}_\d{2}_\d+$/.test(paperId)) fail(file, `${where} 套次 id 应为 YYYY_MM_Set`);
    const paper = payload[paperId];
    if (!isObject(paper)) {
      fail(file, `${where} paper 不是对象`);
      continue;
    }

    const meta = paper.meta;
    if (!isObject(meta)) {
      fail(file, `${where} 缺少 meta`);
    } else {
      for (const field of ['year', 'month', 'set_num', 'mp3_file']) {
        if (meta[field] === undefined || meta[field] === null || meta[field] === '') {
          fail(file, `${where} meta.${field} 缺失`);
        }
      }
      if (typeof meta.has_mp3 !== 'boolean') fail(file, `${where} meta.has_mp3 必须为布尔值`);
    }

    const answers = paper.answers;
    if (!isObject(answers)) {
      fail(file, `${where} 缺少 answers`);
    } else {
      const nums = Object.keys(answers).map(Number).sort((a, b) => a - b);
      if (nums.length !== 25) fail(file, `${where} 答案数 ${nums.length}（应为 25）`);
      for (let q = 1; q <= 25; q += 1) {
        if (answers[q] === undefined) fail(file, `${where} 缺少第 ${q} 题答案`);
      }
      for (const [q, letter] of Object.entries(answers)) {
        if (!OPTION_KEYS.includes(String(letter))) {
          fail(file, `${where} 第 ${q} 题答案 "${letter}" 非法（必须是 A-D）`);
        }
      }
    }

    const sections = paper.sections;
    if (!isObject(sections)) {
      fail(file, `${where} 缺少 sections`);
      continue;
    }
    const seenQ = new Set();
    let paperQuestions = 0;
    for (const sectionKey of Object.keys(BANK_SECTION_SIZES)) {
      const section = sections[sectionKey];
      const secWhere = `${where}#${sectionKey}`;
      if (!isObject(section)) {
        fail(file, `${secWhere} 缺少 section ${sectionKey}`);
        continue;
      }
      const questions = section.questions;
      if (!Array.isArray(questions)) {
        fail(file, `${secWhere} questions 不是数组`);
        continue;
      }
      const expected = BANK_SECTION_SIZES[sectionKey];
      if (questions.length !== expected) {
        fail(file, `${secWhere} 题量 ${questions.length}（应为 ${expected}）`);
      }
      for (const question of questions) {
        if (!isObject(question)) {
          fail(file, `${secWhere} 含非法题目对象`);
          continue;
        }
        paperQuestions += 1;
        questionTotal += 1;
        const qNum = question.q_num;
        const qWhere = `${secWhere}#q${qNum}`;
        if (typeof qNum !== 'number' || !Number.isFinite(qNum)) {
          fail(file, `${qWhere} q_num 必须为数字`);
        } else if (seenQ.has(qNum)) {
          fail(file, `${qWhere} q_num 重复`);
        } else {
          seenQ.add(qNum);
        }
        if (question.question !== undefined) {
          if (typeof question.question !== 'string') {
            fail(file, `${qWhere} question 字段必须为字符串`);
          } else if (question.question.trim() === LISTENING_PLACEHOLDER) {
            fail(file, `${qWhere} question 仍是占位串 "${LISTENING_PLACEHOLDER}"`);
          }
        }
        const options = question.options;
        if (!isObject(options)) {
          fail(file, `${qWhere} 缺少 options`);
          continue;
        }
        const keys = Object.keys(options);
        if (keys.join('') !== OPTION_KEYS.join('')) {
          fail(file, `${qWhere} options 键序必须为 A,B,C,D（实际 ${JSON.stringify(keys)}）`);
        }
        for (const key of keys) {
          const text = options[key];
          if (!isNonEmptyString(text)) {
            fail(file, `${qWhere} 选项 ${key} 为空`);
            continue;
          }
          if (text.length > OPTION_TEXT_MAX) {
            fail(file, `${qWhere} 选项 ${key} 长度 ${text.length} 超过 ${OPTION_TEXT_MAX}`);
          }
          for (const marker of OPTION_LEAK_MARKERS) {
            if (text.includes(marker)) fail(file, `${qWhere} 选项 ${key} 混入泄漏标记 "${marker}"`);
          }
          if (WORD_INTERNAL_UPPER_A.test(text)) {
            fail(file, `${qWhere} 选项 ${key} 存在词内大写 A 损坏（如 debAe）`);
          }
        }
      }
    }
    if (Number(paper.total) !== paperQuestions) {
      fail(file, `${where} total=${paper.total} 与题数 ${paperQuestions} 不符`);
    }
  }

  counts.listeningBankQuestions = questionTotal;
  return { ids: new Set(paperIds), count: paperIds.length };
}

// ------------------------------------------------------------ listening answers
function validateListeningAnswers(dir, bank) {
  const file = 'listening-answers.json';
  const payload = loadJson(dir, file);
  if (!payload) return;
  if (!isObject(payload) || !isObject(payload.papers)) {
    fail(file, '顶层必须为 { papers: { <paperId>: { answers, source, confidence, questionCount } } }');
    return;
  }
  const papers = payload.papers;
  const ids = Object.keys(papers);

  if (bank) {
    if (ids.length !== bank.count) fail(file, `papers 数量 ${ids.length} 与 listening-bank 套数 ${bank.count} 不符`);
    for (const id of bank.ids) {
      if (!papers[id]) fail(file, `缺少套次 ${id} 的答案`);
    }
    for (const id of ids) {
      if (!bank.ids.has(id)) fail(file, `套次 ${id} 在 listening-bank 中不存在`);
    }
  }

  for (const paperId of ids) {
    const where = paperId;
    const paper = papers[paperId];
    if (!isObject(paper)) {
      fail(file, `${where} 不是对象`);
      continue;
    }
    if (!isNonEmptyString(paper.source)) fail(file, `${where} 缺少 source`);
    if (!isNonEmptyString(paper.confidence)) fail(file, `${where} 缺少 confidence`);
    if (Number(paper.questionCount) !== 25) {
      fail(file, `${where} questionCount=${JSON.stringify(paper.questionCount)}（应为 25）`);
    }
    const answers = paper.answers;
    if (!isObject(answers)) {
      fail(file, `${where} 缺少 answers`);
      continue;
    }
    const nums = Object.keys(answers).map(Number).sort((a, b) => a - b);
    if (nums.length !== 25) fail(file, `${where} answers 数量 ${nums.length}（应为 25）`);
    for (let q = 1; q <= 25; q += 1) {
      if (answers[q] === undefined) fail(file, `${where} 缺少第 ${q} 题答案`);
    }
    for (const [q, letter] of Object.entries(answers)) {
      if (!OPTION_KEYS.includes(String(letter))) {
        fail(file, `${where} 第 ${q} 题答案 "${letter}" 非法（必须是 A-D）`);
      }
    }
  }
}

// ---------------------------------------------------------------- main
function main() {
  const args = process.argv.slice(2);
  const dirIndex = args.indexOf('--dir');
  const dir = dirIndex !== -1 && args[dirIndex + 1]
    ? join(process.cwd(), args[dirIndex + 1])
    : join(PKG_ROOT, 'data');
  const asJson = args.includes('--json');
  const checkDisk = args.includes('--check-disk');

  validateRealReading(dir);
  const sentenceMap = validateShadowing(dir);
  validateShadowingAudio(dir, sentenceMap, checkDisk);
  const bank = validateListeningBank(dir);
  validateListeningAnswers(dir, bank);

  const result = { ok: errors.length === 0, counts, errors };
  if (asJson) {
    console.log(JSON.stringify(result, null, 2));
  } else if (result.ok) {
    console.log(`✅ content ok — ${Object.entries(counts).map(([key, value]) => `${key}:${value}`).join(' ')}`);
  } else {
    console.error(`❌ content invalid — ${errors.length} issue(s)`);
    for (const error of errors) console.error('  -', error);
    console.error(`\ncounts ${JSON.stringify(counts)}`);
  }
  process.exit(result.ok ? 0 : 1);
}

main();
