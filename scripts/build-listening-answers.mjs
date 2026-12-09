#!/usr/bin/env node
/**
 * Build the merged CET-6 listening answer manifest.
 *
 * Two independent answer sources exist for the 27 real listening papers:
 *   1. bank     — the `answers` map shipped inside
 *                 `202704948-design/astrbot_plugin_cet6/listening_questions_v3.json`
 *                 (paired with the very option lists we display).
 *   2. override — answer letters published by `Drhm1224/cet6-all-in-one`
 *                 (letters only, no question text), mirrored by
 *                 `alei37/dsh-cet6-tutor` as LISTENING_ANSWER_OVERRIDES.
 *
 * The two disagree on 5–24 of 25 questions for every paper they share, and
 * there is no consistent letter permutation, so they cannot be reconciled
 * offline.  Policy (documented in docs/DATA-AUDIT.md):
 *
 *   - Prefer the bank answer when every letter is inside that question's own
 *     option list and all 25 questions are present.  It is the only key that
 *     is guaranteed to refer to the option order we render.
 *   - Fall back to the override key when the bank key is structurally broken
 *     (letters outside A–D, missing questions).  Such papers are flagged
 *     `source: "override"` / `confidence: "unverified"`.
 *   - When both keys exist and disagree the paper is flagged
 *     `confidence: "conflicting"` with the number of differing answers so the
 *     UI can warn the user that the score may be off.
 *   - When neither key is usable the paper is flagged `confidence:
 *     "unavailable"` and the client scores nothing for it.
 *
 * Usage: node scripts/build-listening-answers.mjs [--json]
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PKG_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BANK_PATH = join(PKG_ROOT, 'data', 'listening-bank.json');
const OVERRIDE_PATH = join(PKG_ROOT, 'data', 'real-listening-answers.json');
const OUT_PATH = join(PKG_ROOT, 'data', 'listening-answers.json');
const PART_PATH = join(PKG_ROOT, 'src', 'client', 'parts', '19-listening-answers.js');

const BANK_SOURCE = {
  name: '202704948-design/astrbot_plugin_cet6 (listening_questions_v3.json)',
  url: 'https://github.com/202704948-design/astrbot_plugin_cet6',
  license: 'AGPL-3.0',
};

const OVERRIDE_SOURCE = {
  name: 'Drhm1224/cet6-all-in-one (via alei37/dsh-cet6-tutor LISTENING_ANSWER_OVERRIDES)',
  url: 'https://github.com/Drhm1224/cet6-all-in-one',
  license: 'AGPL-3.0',
};

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function questionOptionKeys(paper) {
  const keys = new Map();
  const sections = paper && paper.sections ? Object.values(paper.sections) : [];
  for (const section of sections) {
    for (const question of section.questions || []) {
      const num = Number(question.q_num);
      if (!Number.isFinite(num)) continue;
      const optionKeys = Object.keys(question.options || {}).sort();
      keys.set(num, optionKeys);
    }
  }
  return keys;
}

function normalizeLetters(raw) {
  const out = {};
  for (const [key, value] of Object.entries(raw || {})) {
    const letter = String(value || '').trim().toUpperCase();
    if (!/^[A-Z]$/.test(letter)) continue;
    out[String(Number(key))] = letter;
  }
  return out;
}

function evaluateKey(letters, optionKeys, expectedCount) {
  const problems = [];
  const present = Object.keys(letters);
  if (present.length !== expectedCount) {
    problems.push(`answers ${present.length}/${expectedCount}`);
  }
  const missing = [];
  for (let n = 1; n <= expectedCount; n += 1) {
    if (!letters[n]) missing.push(n);
  }
  if (missing.length) problems.push(`missing ${missing.join(',')}`);
  const outOfRange = [];
  for (const [num, letter] of Object.entries(letters)) {
    const keys = optionKeys.get(Number(num));
    if (keys && keys.length && !keys.includes(letter)) outOfRange.push(`${num}:${letter}`);
  }
  if (outOfRange.length) problems.push(`out-of-range ${outOfRange.join(',')}`);
  return { usable: problems.length === 0, problems, missing, outOfRange };
}

function main() {
  const bank = readJson(BANK_PATH);
  const overrideDoc = readJson(OVERRIDE_PATH);
  const overrideMap = overrideDoc.answers || overrideDoc;

  const papers = {};
  const counts = {
    papers: 0,
    fromBank: 0,
    fromOverride: 0,
    unavailable: 0,
    conflicting: 0,
    incomplete: 0,
    conflictQuestions: 0,
  };

  for (const [paperId, paper] of Object.entries(bank)) {
    if (paperId.charAt(0) === '_') continue; // metadata keys are not papers
    const optionKeys = questionOptionKeys(paper);
    const questionCount = Math.max(25, optionKeys.size);
    const bankLetters = normalizeLetters(paper.answers);
    const overrideLetters = normalizeLetters(overrideMap[paperId]);
    const bankEval = evaluateKey(bankLetters, optionKeys, questionCount);
    const overrideEval = evaluateKey(overrideLetters, new Map(), questionCount);

    let source = 'none';
    let answers = null;
    if (bankEval.usable) {
      source = 'bank';
      answers = bankLetters;
    } else if (overrideEval.usable) {
      source = 'override';
      answers = overrideLetters;
    }

    let conflictCount = 0;
    if (source !== 'none') {
      const other = source === 'bank' ? overrideLetters : bankLetters;
      for (let n = 1; n <= questionCount; n += 1) {
        if (answers[n] && other[n] && answers[n] !== other[n]) conflictCount += 1;
      }
    }

    const missingQuestions = [];
    for (let n = 1; n <= questionCount; n += 1) {
      if (!optionKeys.has(n)) missingQuestions.push(n);
    }

    let confidence = 'ok';
    if (source === 'none') confidence = 'unavailable';
    else if (source === 'override') confidence = 'unverified';
    else if (conflictCount > 0) confidence = 'conflicting';

    const notes = [];
    if (bankEval.problems.length) notes.push(`题库答案：${bankEval.problems.join('; ')}`);
    if (overrideLetters && Object.keys(overrideLetters).length && !overrideEval.usable) {
      notes.push(`外部答案：${overrideEval.problems.join('; ')}`);
    }
    if (conflictCount > 0) notes.push(`两个来源有 ${conflictCount} 题不一致，判分可能与官方答案不同`);
    if (missingQuestions.length) notes.push(`题库缺少第 ${missingQuestions.join(',')} 题`);

    papers[paperId] = {
      answers: answers || {},
      source,
      confidence,
      conflictCount,
      questionCount,
      missingQuestions,
      notes,
    };

    counts.papers += 1;
    if (source === 'bank') counts.fromBank += 1;
    else if (source === 'override') counts.fromOverride += 1;
    else counts.unavailable += 1;
    if (conflictCount > 0) counts.conflicting += 1;
    if (missingQuestions.length) counts.incomplete += 1;
    counts.conflictQuestions += conflictCount;
  }

  const manifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    sources: { bank: BANK_SOURCE, override: OVERRIDE_SOURCE },
    policy: '优先使用与选项同源的题库答案；题库答案结构损坏时回退外部答案库；两个来源不一致的套次标记 conflicting，由界面提示。',
    counts,
    papers,
  };

  writeFileSync(OUT_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  const part = [
    '// Generated by scripts/build-listening-answers.mjs — do not edit by hand.',
    '// Merged listening answer manifest: per paper answer key + provenance/confidence.',
    `const REAL_LISTENING_ANSWER_MANIFEST = ${JSON.stringify(manifest)};`,
    '',
  ].join('\n');
  writeFileSync(PART_PATH, part, 'utf8');

  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(manifest, null, 2));
    return;
  }
  console.log(`[build-listening-answers] papers=${counts.papers} bank=${counts.fromBank} override=${counts.fromOverride} unavailable=${counts.unavailable} conflicting=${counts.conflicting} (${counts.conflictQuestions} questions)`);
  console.log(`[build-listening-answers] wrote ${OUT_PATH}`);
  console.log(`[build-listening-answers] wrote ${PART_PATH}`);
}

main();
