#!/usr/bin/env node
/**
 * scripts/validate-real-data.mjs
 *
 * Metadata / integrity audit for the real-exam datasets shipped with the plugin:
 *
 *   data/listening-bank.json          27 CET-6 listening papers (2019–2025)
 *   data/real-listening-answers.json  authoritative answer overrides
 *   data/real-reading.json            27 papers / 82 reading sections
 *   data/shadowing.json               parsed bilingual shadowing script
 *   data/shadowing-audio.json         pre-generated pronunciation manifest
 *   data/listening-audio/             local mp3 files (cet6_*.mp3 + sh-*.mp3)
 *
 * Usage:
 *   node scripts/validate-real-data.mjs            # human readable report
 *   node scripts/validate-real-data.mjs --json     # machine readable JSON
 *   node scripts/validate-real-data.mjs --strict   # warnings also fail the run
 *   node scripts/validate-real-data.mjs --require-audio  # missing mp3s are errors
 *
 * Exit code is 1 when any error (or, with --strict, any warning) is found.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA = path.join(ROOT, 'data');
const AUDIO_DIR = path.join(DATA, 'listening-audio');

const JSON_OUT = process.argv.includes('--json');
const STRICT = process.argv.includes('--strict');
// Audio is a large optional download (127MB): default runs tolerate missing
// mp3s and only report them; --require-audio makes a complete checkout strict.
const REQUIRE_AUDIO = process.argv.includes('--require-audio');

const errors = [];
const warnings = [];
const notes = [];
const missingAudio = [];

function error(code, message, where) {
  errors.push({ code, message, where: where || '' });
}
function warn(code, message, where) {
  warnings.push({ code, message, where: where || '' });
}
function note(code, message) {
  notes.push({ code, message });
}
function optionalAudio(code, message, where) {
  missingAudio.push({ code, message, where: where || '' });
  if (REQUIRE_AUDIO) error(code, message, where);
}

function readJson(rel) {
  const file = path.join(DATA, rel);
  if (!fs.existsSync(file)) {
    error('FILE_MISSING', `缺少数据文件 ${rel}`, rel);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (cause) {
    error('JSON_INVALID', `无法解析 ${rel}: ${cause.message}`, rel);
    return null;
  }
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function hasControlChars(text) {
  return /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(String(text || ''));
}

/* ------------------------------------------------------------------ */
/* listening bank                                                      */
/* ------------------------------------------------------------------ */

function auditListeningBank(bank) {
  const summary = { papers: 0, answers: 0, questions: 0, sections: {} };
  if (!isPlainObject(bank)) {
    error('BANK_INVALID', 'listening-bank.json 顶层应为「套次 id → paper」对象', 'data/listening-bank.json');
    return summary;
  }

  // `_meta` carries provenance; it is not a paper.
  const ids = Object.keys(bank).filter((key) => key.charAt(0) !== '_');
  summary.papers = ids.length;
  if (ids.length === 0) error('BANK_EMPTY', 'listening-bank.json 没有任何套次', 'data/listening-bank.json');

  const seenIds = new Set();
  const audioFiles = new Set(
    fs.existsSync(AUDIO_DIR) ? fs.readdirSync(AUDIO_DIR).filter((name) => name.endsWith('.mp3')) : [],
  );
  const referencedAudio = new Set();

  for (const id of ids) {
    const paper = bank[id];
    const where = `listening-bank.json:${id}`;
    if (seenIds.has(id)) error('DUP_PAPER_ID', `套次 id 重复：${id}`, where);
    seenIds.add(id);

    if (!isPlainObject(paper)) {
      error('PAPER_INVALID', `套次 ${id} 不是对象`, where);
      continue;
    }

    const idMatch = /^(\d{4})_(\d{2})_(\d+)$/.exec(id);
    if (!idMatch) {
      error('PAPER_ID_FORMAT', `套次 id 不符合 YYYY_MM_Set：${id}`, where);
    }

    const meta = paper.meta;
    if (!isPlainObject(meta)) {
      error('META_MISSING', `套次 ${id} 缺少 meta`, where);
    } else {
      for (const field of ['year', 'month', 'set_num', 'mp3_file', 'has_mp3']) {
        if (meta[field] === undefined || meta[field] === null || meta[field] === '') {
          error('META_FIELD_MISSING', `套次 ${id} 的 meta.${field} 缺失`, where);
        }
      }
      if (idMatch) {
        const [, year, month, set] = idMatch;
        if (String(meta.year) !== year) error('META_YEAR_MISMATCH', `套次 ${id} 的 meta.year=${meta.year} 与 id 不符`, where);
        if (String(meta.month) !== month) error('META_MONTH_MISMATCH', `套次 ${id} 的 meta.month=${meta.month} 与 id 不符`, where);
        if (String(meta.set_num) !== set) error('META_SET_MISMATCH', `套次 ${id} 的 meta.set_num=${meta.set_num} 与 id 不符`, where);
      }
      if (typeof meta.mp3_file === 'string' && meta.mp3_file) {
        referencedAudio.add(meta.mp3_file);
        const exists = audioFiles.has(meta.mp3_file);
        if (!exists) optionalAudio('AUDIO_FILE_MISSING', `套次 ${id} 引用的音频 ${meta.mp3_file} 未下载（可选，运行 build-real-listening.mjs 补齐）`, where);
        if (meta.has_mp3 !== exists && !(exists === false && meta.has_mp3 === true)) {
          error('AUDIO_FLAG_MISMATCH', `套次 ${id} 的 meta.has_mp3=${meta.has_mp3} 与文件实际存在性(${exists})不符`, where);
        }
        if (!/^cet6_\d{4}_\d{2}_\d+\.mp3$/.test(meta.mp3_file)) {
          warn('AUDIO_NAME_PATTERN', `套次 ${id} 的音频文件名不符合 cet6_YYYY_MM_Set.mp3：${meta.mp3_file}`, where);
        }
      }
    }

    const answers = paper.answers;
    if (!isPlainObject(answers)) {
      error('ANSWERS_MISSING', `套次 ${id} 缺少 answers`, where);
    } else {
      const nums = Object.keys(answers).map(Number).sort((a, b) => a - b);
      summary.answers += nums.length;
      if (nums.length !== 25) error('ANSWERS_COUNT', `套次 ${id} 答案数 ${nums.length}（应为 25）`, where);
      for (let q = 1; q <= 25; q += 1) {
        if (!answers[q] && answers[q] !== 0) error('ANSWER_MISSING_Q', `套次 ${id} 缺少第 ${q} 题答案`, where);
      }
      for (const [q, letter] of Object.entries(answers)) {
        if (!/^[A-Z]$/.test(String(letter))) {
          error('ANSWER_NOT_LETTER', `套次 ${id} 第 ${q} 题答案不是单个字母：${letter}`, where);
        }
      }
    }

    if (paper.total !== undefined && Number(paper.total) !== 25) {
      warn('PAPER_TOTAL', `套次 ${id} 的 total=${paper.total}（真题应为 25）`, where);
    }

    const sections = paper.sections;
    if (!isPlainObject(sections)) {
      error('SECTIONS_MISSING', `套次 ${id} 缺少 sections`, where);
      continue;
    }
    const sectionKeys = Object.keys(sections);
    if (sectionKeys.length !== 3) {
      warn('SECTION_COUNT', `套次 ${id} 只有 ${sectionKeys.length} 个 section（应为 A/B/C）`, where);
    }
    let qTotal = 0;
    const seenQ = new Set();
    for (const key of sectionKeys) {
      const section = sections[key];
      const secWhere = `${where}#${key}`;
      if (!isPlainObject(section)) {
        error('SECTION_INVALID', `套次 ${id} 的 section ${key} 不是对象`, secWhere);
        continue;
      }
      if (typeof section.type !== 'string' || !section.type.trim()) {
        error('SECTION_TYPE_MISSING', `套次 ${id} 的 section ${key} 缺少 type`, secWhere);
      }
      const questions = section.questions;
      if (!Array.isArray(questions) || questions.length === 0) {
        error('SECTION_QUESTIONS_EMPTY', `套次 ${id} 的 section ${key} 没有题目`, secWhere);
        continue;
      }
      qTotal += questions.length;
      summary.sections[key] = (summary.sections[key] || 0) + questions.length;
      for (const question of questions) {
        const qWhere = `${secWhere}#q${question && question.q_num}`;
        if (!isPlainObject(question)) {
          error('QUESTION_INVALID', `套次 ${id} 的 section ${key} 含非法题目对象`, secWhere);
          continue;
        }
        summary.questions += 1;
        if (typeof question.q_num !== 'number') error('QUESTION_NO_NUMBER', `套次 ${id} 的题目缺少数字 q_num`, qWhere);
        if (seenQ.has(question.q_num)) error('QUESTION_DUP_NO', `套次 ${id} 的题号 ${question.q_num} 重复`, qWhere);
        seenQ.add(question.q_num);
        const options = question.options;
        if (!isPlainObject(options)) {
          error('QUESTION_OPTIONS_MISSING', `套次 ${id} 第 ${question.q_num} 题缺少 options`, qWhere);
        } else {
          const keys = Object.keys(options);
          if (keys.length !== 4) {
            warn('QUESTION_OPTION_COUNT', `套次 ${id} 第 ${question.q_num} 题选项数 ${keys.length}（应为 4）`, qWhere);
          }
          for (const key of keys) {
            if (typeof options[key] !== 'string' || !options[key].trim()) {
              error('QUESTION_OPTION_EMPTY', `套次 ${id} 第 ${question.q_num} 题选项 ${key} 为空`, qWhere);
            }
          }
          const answer = isPlainObject(answers) ? answers[question.q_num] : undefined;
          if (answer && !keys.includes(answer)) {
            error('ANSWER_OUT_OF_RANGE', `套次 ${id} 第 ${question.q_num} 题答案 ${answer} 不在选项 ${keys.join('/')} 中`, qWhere);
          }
        }
        if (question.question !== undefined && typeof question.question !== 'string') {
          error('QUESTION_STEM_TYPE', `套次 ${id} 第 ${question.q_num} 题的 question 字段不是字符串`, qWhere);
        }
      }
    }
    if (qTotal !== 25) {
      warn('PAPER_QUESTION_TOTAL', `套次 ${id} 题目合计 ${qTotal}（真题为 25）`, where);
    }
  }

  for (const file of audioFiles) {
    if (file.startsWith('sh-')) continue;
    if (!referencedAudio.has(file)) {
      warn('ORPHAN_AUDIO', `data/listening-audio/${file} 没有被任何套次引用`, 'data/listening-audio/');
    }
  }

  note('LISTENING_BANK', `${summary.papers} 套 / ${summary.questions} 题 / 答案 ${summary.answers} 条`);
  return summary;
}

/* ------------------------------------------------------------------ */
/* listening answer overrides                                           */
/* ------------------------------------------------------------------ */

function auditListeningAnswers(overrides, bank) {
  const summary = { sets: 0, conflicts: [] };
  if (!isPlainObject(overrides)) {
    error('OVERRIDES_INVALID', 'real-listening-answers.json 顶层结构异常', 'data/real-listening-answers.json');
    return summary;
  }
  const answers = isPlainObject(overrides.answers) ? overrides.answers : overrides;
  const ids = Object.keys(answers);
  summary.sets = ids.length;
  for (const id of ids) {
    const where = `real-listening-answers.json:${id}`;
    const set = answers[id];
    const flat = isPlainObject(set) && isPlainObject(set.answers) ? set.answers : set;
    if (!isPlainObject(flat)) {
      error('OVERRIDE_INVALID', `答案覆盖 ${id} 不是对象`, where);
      continue;
    }
    const nums = Object.keys(flat).map(Number).sort((a, b) => a - b);
    if (nums.length !== 25) error('OVERRIDE_COUNT', `答案覆盖 ${id} 共 ${nums.length} 题（应为 25）`, where);
    for (let q = 1; q <= 25; q += 1) {
      if (flat[q] === undefined) error('OVERRIDE_MISSING_Q', `答案覆盖 ${id} 缺少第 ${q} 题`, where);
    }
    if (!bank || !bank[id]) {
      warn('OVERRIDE_UNKNOWN_PAPER', `答案覆盖 ${id} 在 listening-bank 中没有对应套次`, where);
      continue;
    }
    const bankAnswers = bank[id].answers || {};
    for (const [q, letter] of Object.entries(flat)) {
      const bankLetter = bankAnswers[q];
      if (bankLetter && bankLetter !== letter) {
        summary.conflicts.push({ id, q, bank: bankLetter, override: letter });
        // Two independent public answer sources disagree. The manifest now
        // records this per paper and the client shows a「答案存疑」badge, so
        // it is a known limitation, not a data-integrity failure.
        warn('OVERRIDE_CONFLICT', `套次 ${id} 第 ${q} 题：题库答案 ${bankLetter} 与覆盖答案 ${letter} 冲突（已在清单标注存疑）`, where);
      }
    }
  }
  note('LISTENING_OVERRIDES', `${summary.sets} 套覆盖 / 冲突 ${summary.conflicts.length} 处`);
  return summary;
}

/* ------------------------------------------------------------------ */
/* reading bank                                                        */
/* ------------------------------------------------------------------ */

const READING_WEIGHT = { cloze: 3.55, matching: 7.1, careful: 14.2 };

function auditReading(reading) {
  const summary = { papers: 0, sections: 0, byKind: {}, maxScore: { cloze: 0, matching: 0, careful: 0 } };
  if (!isPlainObject(reading) || !Array.isArray(reading.papers)) {
    error('READING_INVALID', 'real-reading.json 缺少 papers 数组', 'data/real-reading.json');
    return summary;
  }
  for (const field of ['version', 'source', 'sourceUrl', 'license', 'generatedAt', 'counts']) {
    if (reading[field] === undefined) error('READING_HEADER_MISSING', `real-reading.json 缺少顶层字段 ${field}`, 'data/real-reading.json');
  }
  if (!Array.isArray(reading.skipped) && !isPlainObject(reading.skipped)) {
    warn('READING_SKIPPED_NOT_RECORDED', 'real-reading.json 未记录被跳过的套次/段落（skipped 清单），无法追溯缺题原因', 'data/real-reading.json');
  }

  const seenPapers = new Set();
  const seenSections = new Set();

  for (const paper of reading.papers) {
    const where = `real-reading.json:${(paper && paper.id) || '?'}`;
    summary.papers += 1;
    if (!isPlainObject(paper)) {
      error('PAPER_INVALID', 'real-reading.json 含非法 paper 对象', where);
      continue;
    }
    for (const field of ['id', 'title', 'year', 'month', 'setIndex']) {
      if (paper[field] === undefined || paper[field] === null || paper[field] === '') {
        error('PAPER_FIELD_MISSING', `paper 缺少 ${field}`, where);
      }
    }
    if (seenPapers.has(paper.id)) error('PAPER_DUP_ID', `paper id 重复：${paper.id}`, where);
    seenPapers.add(paper.id);
    if (/^\d{4}\.\d{2} 第\d+套$/.test(String(paper.title || '')) === false) {
      warn('PAPER_TITLE_FORMAT', `paper 标题格式异常：${paper.title}`, where);
    }
    if (!Array.isArray(paper.sections) || paper.sections.length === 0) {
      error('PAPER_NO_SECTIONS', `paper ${paper.id} 没有 section`, where);
      continue;
    }
    for (const section of paper.sections) {
      const secWhere = `${where}#${(section && section.id) || '?'}`;
      summary.sections += 1;
      if (!isPlainObject(section)) {
        error('SECTION_INVALID', 'paper 含非法 section', secWhere);
        continue;
      }
      if (seenSections.has(section.id)) error('SECTION_DUP_ID', `section id 重复：${section.id}`, secWhere);
      seenSections.add(section.id);
      const kind = section.kind;
      if (!READING_WEIGHT[kind]) {
        error('SECTION_KIND_UNKNOWN', `section ${section.id} 的 kind=${kind} 未知`, secWhere);
        continue;
      }
      summary.byKind[kind] = (summary.byKind[kind] || 0) + 1;

      const qnums = Array.isArray(section.qnums) ? section.qnums : [];
      const answers = isPlainObject(section.answers) ? section.answers : {};
      const qCount = qnums.length;
      const expected = kind === 'cloze' ? 10 : kind === 'matching' ? 10 : 5;
      if (qCount !== expected) {
        error('SECTION_QUESTION_COUNT', `section ${section.id}(${kind}) 题数 ${qCount}，应为 ${expected}`, secWhere);
      }
      // Careful reading stores its answer on each `question.answer`; only
      // cloze/matching keep a flat `section.answers` map.
      if (kind === 'careful') {
        const questions = Array.isArray(section.questions) ? section.questions : [];
        const answered = questions.filter((q) => q && q.answer).length;
        if (answered !== qCount) {
          error('SECTION_ANSWER_COUNT', `section ${section.id} 已作答 ${answered} 与题数 ${qCount} 不一致`, secWhere);
        }
      } else if (Object.keys(answers).length !== qCount) {
        error('SECTION_ANSWER_COUNT', `section ${section.id} 答案数 ${Object.keys(answers).length} 与题数 ${qCount} 不一致`, secWhere);
      }

      if (kind === 'cloze') {
        const parts = Array.isArray(section.parts) ? section.parts : [];
        const blanks = parts.filter((part) => part && part.n !== undefined);
        const texts = parts.filter((part) => part && part.t !== undefined);
        if (blanks.length !== 10) error('CLOZE_BLANK_COUNT', `section ${section.id} 空位数 ${blanks.length}（应为 10）`, secWhere);
        if (texts.length !== 11) error('CLOZE_TEXT_COUNT', `section ${section.id} 文本段数 ${texts.length}（应为 11 = 10+1）`, secWhere);
        const bank = Array.isArray(section.wordBank) ? section.wordBank : [];
        if (bank.length !== 15) error('CLOZE_BANK_COUNT', `section ${section.id} 词库 ${bank.length} 项（应为 15）`, secWhere);
        const keys = bank.map((entry) => entry && entry.key);
        const expectedKeys = 'ABCDEFGHIJKLMNO'.split('');
        for (const key of expectedKeys) {
          if (!keys.includes(key)) error('CLOZE_BANK_KEY_MISSING', `section ${section.id} 词库缺少 ${key}`, secWhere);
        }
        if (new Set(keys).size !== keys.length) error('CLOZE_BANK_DUP_KEY', `section ${section.id} 词库 key 重复`, secWhere);
        for (const entry of bank) {
          if (!entry || typeof entry.word !== 'string' || !entry.word.trim()) {
            error('CLOZE_BANK_ENTRY_INVALID', `section ${section.id} 词库条目无效`, secWhere);
          }
        }
        for (const [q, letter] of Object.entries(answers)) {
          if (!keys.includes(letter)) error('CLOZE_ANSWER_OUT_OF_BANK', `section ${section.id} 第 ${q} 题答案 ${letter} 不在词库中`, secWhere);
        }
        for (const part of texts) {
          if (hasControlChars(part.t)) error('TEXT_CONTROL_CHARS', `section ${section.id} 正文含控制字符`, secWhere);
          if (/【[^】]*】/.test(part.t)) error('TEXT_RESIDUE_MARK', `section ${section.id} 正文残留【…】提示标记`, secWhere);
        }
        summary.maxScore.cloze = Math.round(10 * READING_WEIGHT.cloze * 100) / 100;
      } else if (kind === 'matching') {
        const paragraphs = Array.isArray(section.paragraphs) ? section.paragraphs : [];
        const statements = Array.isArray(section.statements) ? section.statements : [];
        if (paragraphs.length < 10) error('MATCHING_PARAGRAPH_COUNT', `section ${section.id} 段落 ${paragraphs.length}（应 ≥10）`, secWhere);
        if (statements.length !== 10) error('MATCHING_STATEMENT_COUNT', `section ${section.id} 陈述 ${statements.length}（应为 10）`, secWhere);
        const pKeys = paragraphs.map((item) => item && item.key);
        if (new Set(pKeys).size !== pKeys.length) error('MATCHING_PARAGRAPH_DUP', `section ${section.id} 段落 key 重复`, secWhere);
        for (const [q, letter] of Object.entries(answers)) {
          if (!pKeys.includes(letter)) error('MATCHING_ANSWER_OUT_OF_RANGE', `section ${section.id} 第 ${q} 题答案 ${letter} 不在段落 ${pKeys.join('/')} 中`, secWhere);
        }
        for (const paragraph of paragraphs) {
          if (!paragraph || typeof paragraph.text !== 'string' || !paragraph.text.trim()) {
            error('MATCHING_PARAGRAPH_EMPTY', `section ${section.id} 段落文本为空`, secWhere);
          } else if (/【\s*[A-O]\s*】|\[\s*[A-O]\s*\]/.test(paragraph.text)) {
            error('MATCHING_RESIDUE_MARK', `section ${section.id} 段落文本残留段落标记`, secWhere);
          }
        }
        for (const statement of statements) {
          if (!statement || typeof statement.text !== 'string' || !statement.text.trim()) {
            error('MATCHING_STATEMENT_EMPTY', `section ${section.id} 陈述文本为空`, secWhere);
          }
        }
        summary.maxScore.matching = Math.round(10 * READING_WEIGHT.matching * 100) / 100;
      } else {
        const questions = Array.isArray(section.questions) ? section.questions : [];
        if (questions.length !== 5) error('CAREFUL_QUESTION_COUNT', `section ${section.id} 题数 ${questions.length}（应为 5）`, secWhere);
        if (typeof section.passage !== 'string' || !section.passage.trim()) {
          error('CAREFUL_PASSAGE_EMPTY', `section ${section.id} 缺少 passage`, secWhere);
        } else if (hasControlChars(section.passage)) {
          error('TEXT_CONTROL_CHARS', `section ${section.id} passage 含控制字符`, secWhere);
        }
        for (const question of questions) {
          const qWhere = `${secWhere}#q${question && question.n}`;
          if (!isPlainObject(question)) {
            error('QUESTION_INVALID', 'careful 题含非法对象', qWhere);
            continue;
          }
          const options = Array.isArray(question.options) ? question.options : [];
          const keys = options.map((option) => option && option.key);
          if (options.length !== 4) error('CAREFUL_OPTION_COUNT', `section ${section.id} 第 ${question.n} 题选项 ${options.length} 个（应为 4）`, qWhere);
          for (const key of ['A', 'B', 'C', 'D']) {
            if (!keys.includes(key)) error('CAREFUL_OPTION_KEY_MISSING', `section ${section.id} 第 ${question.n} 题缺少选项 ${key}`, qWhere);
          }
          for (const option of options) {
            if (!option || typeof option.text !== 'string' || !option.text.trim()) {
              error('CAREFUL_OPTION_EMPTY', `section ${section.id} 第 ${question.n} 题选项文本为空`, qWhere);
            }
          }
          if (question.answer && !keys.includes(question.answer)) {
            error('CAREFUL_ANSWER_OUT_OF_RANGE', `section ${section.id} 第 ${question.n} 题答案 ${question.answer} 不在选项中`, qWhere);
          }
        }
        summary.maxScore.careful = Math.round(5 * READING_WEIGHT.careful * 100) / 100;
      }
    }
  }

  if (reading.counts && isPlainObject(reading.counts)) {
    if (Number(reading.counts.papers) !== summary.papers) {
      error('COUNTS_PAPERS_MISMATCH', `counts.papers=${reading.counts.papers} 与实际 ${summary.papers} 不符`, 'data/real-reading.json');
    }
    if (Number(reading.counts.sections) !== summary.sections) {
      error('COUNTS_SECTIONS_MISMATCH', `counts.sections=${reading.counts.sections} 与实际 ${summary.sections} 不符`, 'data/real-reading.json');
    }
  }
  note('READING', `${summary.papers} 套 / ${summary.sections} 篇（${Object.entries(summary.byKind).map(([k, v]) => `${k}:${v}`).join(' ')}）`);
  return summary;
}

/* ------------------------------------------------------------------ */
/* shadowing script + generated audio                                   */
/* ------------------------------------------------------------------ */

function auditShadowing(script, manifest) {
  const summary = { sections: 0, sentences: 0, units: 0, parts: 0, orphans: [] };
  if (!isPlainObject(script) || !Array.isArray(script.sections)) {
    error('SHADOWING_INVALID', 'shadowing.json 缺少 sections 数组', 'data/shadowing.json');
    return summary;
  }
  for (const field of ['version', 'source', 'title', 'generatedAt', 'counts']) {
    if (script[field] === undefined) error('SHADOWING_HEADER_MISSING', `shadowing.json 缺少 ${field}`, 'data/shadowing.json');
  }

  const sentenceIds = new Set();
  for (const section of script.sections) {
    const where = `shadowing.json:${(section && section.id) || '?'}`;
    summary.sections += 1;
    if (!isPlainObject(section)) {
      error('SHADOWING_SECTION_INVALID', '含非法 section', where);
      continue;
    }
    if (!section.id || !section.title) error('SHADOWING_SECTION_META', 'section 缺少 id/title', where);
    const sentences = Array.isArray(section.sentences) ? section.sentences : [];
    if (sentences.length === 0) error('SHADOWING_SECTION_EMPTY', `section ${section.id} 没有句子`, where);
    for (const sentence of sentences) {
      const sWhere = `${where}#${(sentence && sentence.id) || '?'}`;
      summary.sentences += 1;
      if (!isPlainObject(sentence)) {
        error('SHADOWING_SENTENCE_INVALID', '含非法句子对象', sWhere);
        continue;
      }
      if (!sentence.id) error('SHADOWING_SENTENCE_ID', '句子缺少 id', sWhere);
      if (sentenceIds.has(sentence.id)) error('SHADOWING_SENTENCE_DUP', `句子 id 重复：${sentence.id}`, sWhere);
      sentenceIds.add(sentence.id);
      if (typeof sentence.en !== 'string' || !sentence.en.trim()) {
        error('SHADOWING_EN_EMPTY', `句子 ${sentence.id} 英文为空`, sWhere);
      } else {
        if (/【[^】]*】/.test(sentence.en)) error('SHADOWING_EN_RESIDUE_MARK', `句子 ${sentence.id} 英文残留【…】提示`, sWhere);
        if (hasControlChars(sentence.en)) error('SHADOWING_EN_CONTROL_CHARS', `句子 ${sentence.id} 英文含控制字符`, sWhere);
      }
      if (typeof sentence.zh !== 'string' || !sentence.zh.trim()) {
        warn('SHADOWING_ZH_MISSING', `句子 ${sentence.id} 没有中文对照`, sWhere);
      }
      if (sentence.cues !== undefined && !Array.isArray(sentence.cues)) {
        error('SHADOWING_CUES_TYPE', `句子 ${sentence.id} 的 cues 不是数组`, sWhere);
      }
      const words = Number(sentence.words || 0);
      const seconds = Number(sentence.estimatedSeconds || 0);
      if (!words) error('SHADOWING_WORDS_MISSING', `句子 ${sentence.id} 缺少 words`, sWhere);
      if (!seconds) error('SHADOWING_SECONDS_MISSING', `句子 ${sentence.id} 缺少 estimatedSeconds`, sWhere);
      if (words && seconds) {
        const wpm = (words / seconds) * 60;
        if (wpm < 70 || wpm > 170) {
          warn('SHADOWING_WPM_OFF', `句子 ${sentence.id} 语速 ${wpm.toFixed(0)} wpm 偏离 110–115 词/分钟`, sWhere);
        }
      }
    }
  }

  if (!isPlainObject(manifest)) {
    error('SHADOWING_MANIFEST_INVALID', 'shadowing-audio.json 结构异常', 'data/shadowing-audio.json');
    return summary;
  }
  const units = isPlainObject(manifest.units) ? manifest.units : {};
  const unitIds = Object.keys(units);
  summary.units = unitIds.length;
  if (manifest.count !== undefined && Number(manifest.count) !== unitIds.length) {
    error('SHADOWING_MANIFEST_COUNT', `manifest.count=${manifest.count} 与实际 ${unitIds.length} 句不符`, 'data/shadowing-audio.json');
  }
  for (const id of sentenceIds) {
    if (!units[id]) error('SHADOWING_AUDIO_MISSING', `句子 ${id} 没有预生成的标准音`, 'data/shadowing-audio.json');
  }
  for (const id of unitIds) {
    if (!sentenceIds.has(id)) warn('SHADOWING_AUDIO_ORPHAN_UNIT', `音频清单里的 ${id} 在稿件中不存在`, 'data/shadowing-audio.json');
  }
  const referenced = new Set();
  for (const [id, unit] of Object.entries(units)) {
    const parts = Array.isArray(unit.parts) ? unit.parts : [];
    if (parts.length === 0) error('SHADOWING_AUDIO_NO_PARTS', `句子 ${id} 的音频清单为空`, 'data/shadowing-audio.json');
    parts.forEach((part, index) => {
      summary.parts += 1;
      const file = typeof part === 'string' ? part : part && (part.file || part.name);
      if (!file) {
        error('SHADOWING_AUDIO_PART_INVALID', `句子 ${id} 的第 ${index + 1} 段文件名字段缺失`, 'data/shadowing-audio.json');
        return;
      }
      referenced.add(file);
      const abs = path.join(AUDIO_DIR, file);
      if (!fs.existsSync(abs)) {
        optionalAudio('SHADOWING_AUDIO_FILE_MISSING', `句子 ${id} 的音频文件 ${file} 未下载（可选）`, 'data/shadowing-audio.json');
      } else if (fs.statSync(abs).size < 512) {
        error('SHADOWING_AUDIO_FILE_TOO_SMALL', `句子 ${id} 的音频文件 ${file} 体积过小`, 'data/shadowing-audio.json');
      }
    });
  }
  if (fs.existsSync(AUDIO_DIR)) {
    for (const name of fs.readdirSync(AUDIO_DIR)) {
      if (!name.startsWith('sh-') || !name.endsWith('.mp3')) continue;
      if (!referenced.has(name)) summary.orphans.push(name);
    }
  }
  if (summary.orphans.length) {
    warn('SHADOWING_AUDIO_ORPHAN_FILES', `data/listening-audio 下有 ${summary.orphans.length} 个未被清单引用的 sh-*.mp3`, 'data/listening-audio/');
  }
  note('SHADOWING', `${summary.sections} 段 / ${summary.sentences} 句 / 音频 ${summary.units} 句 ${summary.parts} 段`);
  return summary;
}

/* ------------------------------------------------------------------ */

/** 输出训练开放题库：只校验「结构合法 + 可追溯来源」，不判定题目本身对错。 */
function auditOpenPrompts(prompts) {
  const file = 'open-prompts.json';
  if (!isPlainObject(prompts)) {
    error('OPEN_PROMPTS_SHAPE', 'open-prompts.json 必须是对象', file);
    return null;
  }
  const items = Array.isArray(prompts.items) ? prompts.items : null;
  if (items === null) {
    error('OPEN_PROMPTS_ITEMS', 'open-prompts.json 缺少 items 数组', file);
    return null;
  }
  const exams = new Set(['cet6', 'ielts']);
  const kinds = new Set(['writing', 'translation', 'speaking']);
  const ids = new Set();
  const counts = { total: items.length, byExam: {}, byKind: {} };
  items.forEach((item, index) => {
    const where = `${file}#${index}`;
    if (!isPlainObject(item)) {
      error('OPEN_PROMPTS_ITEM', '条目必须是对象', where);
      return;
    }
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    if (id === '') error('OPEN_PROMPTS_ID', '条目缺少 id', where);
    else if (ids.has(id)) error('OPEN_PROMPTS_DUP_ID', `重复 id：${id}`, where);
    else ids.add(id);
    if (!exams.has(item.exam)) error('OPEN_PROMPTS_EXAM', `exam 非法：${String(item.exam)}`, where);
    else counts.byExam[item.exam] = (counts.byExam[item.exam] || 0) + 1;
    if (!kinds.has(item.kind)) error('OPEN_PROMPTS_KIND', `kind 非法：${String(item.kind)}`, where);
    else counts.byKind[item.kind] = (counts.byKind[item.kind] || 0) + 1;
    const prompt = typeof item.prompt === 'string' ? item.prompt.trim() : '';
    if (prompt.length < 10) error('OPEN_PROMPTS_PROMPT', 'prompt 缺失或过短', where);
    if (item.kind === 'translation') {
      if (typeof item.sourceCn !== 'string' || item.sourceCn.trim().length < 10) {
        error('OPEN_PROMPTS_SOURCE_CN', '汉译英条目缺少中文原文', where);
      }
    }
    const source = typeof item.source === 'string' ? item.source.trim() : '';
    if (!/^https:\/\//.test(source)) error('OPEN_PROMPTS_SOURCE', 'source 必须是 https 链接', where);
    if (item.verified !== true) warn('OPEN_PROMPTS_UNVERIFIED', `条目未标记 verified：${id || where}`, where);
    if (hasControlChars(prompt)) error('OPEN_PROMPTS_CONTROL', 'prompt 含控制字符', where);
  });
  return counts;
}

function main() {
  const bank = readJson('listening-bank.json');
  const overrides = readJson('real-listening-answers.json');
  const reading = readJson('real-reading.json');
  const script = readJson('shadowing.json');
  const manifest = readJson('shadowing-audio.json');
  const promptsFile = path.join(DATA, 'open-prompts.json');
  const prompts = fs.existsSync(promptsFile) ? readJson('open-prompts.json') : null;

  const openPrompts = prompts ? auditOpenPrompts(prompts) : null;
  if (openPrompts) {
    notes.push({ code: 'OPEN_PROMPTS', message: `开放题库 ${openPrompts.total} 条（${Object.entries(openPrompts.byExam).map(([key, value]) => `${key}:${value}`).join(' ')}；${Object.entries(openPrompts.byKind).map(([key, value]) => `${key}:${value}`).join(' ')}）` });
  } else if (!fs.existsSync(promptsFile)) {
    notes.push({ code: 'OPEN_PROMPTS_MISSING', message: '未找到 open-prompts.json：输出训练台只能自粘贴题干' });
  }

  const summary = {
    listeningBank: bank ? auditListeningBank(bank) : null,
    listeningAnswers: bank && overrides ? auditListeningAnswers(overrides, bank) : null,
    reading: reading ? auditReading(reading) : null,
    shadowing: script ? auditShadowing(script, manifest) : null,
    openPrompts,
  };

  const ok = errors.length === 0 && (!STRICT || warnings.length === 0);
  const report = {
    ok,
    strict: STRICT,
    requireAudio: REQUIRE_AUDIO,
    audio: { required: REQUIRE_AUDIO, missing: missingAudio.length },
    errors,
    warnings,
    notes,
    summary,
  };

  if (JSON_OUT) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log('真题数据体检报告');
    console.log('================');
    for (const item of notes) console.log(`  · ${item.message}`);
    if (missingAudio.length > 0) {
      console.log(`  · 可选音频缺失 ${missingAudio.length} 个：${REQUIRE_AUDIO ? '--require-audio 下视为错误' : '默认跳过（完整离线校验请加 --require-audio）'}`);
    }
    console.log('');
    if (errors.length) {
      console.log(`错误 ${errors.length} 条：`);
      for (const item of errors) console.log(`  ✗ [${item.code}] ${item.where ? item.where + ' · ' : ''}${item.message}`);
      console.log('');
    }
    if (warnings.length) {
      console.log(`警告 ${warnings.length} 条${STRICT ? '（--strict 下视为失败）' : ''}：`);
      for (const item of warnings) console.log(`  ! [${item.code}] ${item.where ? item.where + ' · ' : ''}${item.message}`);
      console.log('');
    }
    console.log(ok ? '✅ 真题数据元数据完整' : '❌ 真题数据存在元数据问题');
  }

  process.exit(ok ? 0 : 1);
}

main();
