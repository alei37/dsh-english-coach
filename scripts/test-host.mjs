#!/usr/bin/env node
/**
 * scripts/test-host.mjs — Host 半（store / srs / content / ai / routes / tools）零依赖测试。
 *
 * 运行：node scripts/test-host.mjs
 * 退出码 0 = 全绿；1 = 有失败。
 * 内容 JSON 由内容团队并行生成：缺失/半写入时打印 warning 并跳过严格断言。
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

import { createStore, ymd } from '../lib/store.js';
import { createSrs } from '../lib/srs.js';
import { createContent } from '../lib/content.js';
import { createAi, AiError } from '../lib/ai.js';
import { registerRoutes } from '../lib/routes.js';
import { loadWords } from '../lib/words.js';
import { registerTools } from '../lib/tools.js';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const DATA_DIR = path.join(ROOT, 'data');
const DAY_MS = 24 * 60 * 60 * 1000;

let passed = 0;
let failed = 0;
const failures = [];

function test(name, fn) {
  const tasks = tasksList;
  tasks.push({ name, fn });
}
const tasksList = [];

async function run() {
  for (const task of tasksList) {
    try {
      await task.fn();
      passed += 1;
      console.log(`  ok  ${task.name}`);
    } catch (err) {
      failed += 1;
      failures.push({ name: task.name, err });
      console.error(`  FAIL ${task.name}`);
      console.error(`       ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  console.log('');
  console.log(`通过 ${passed} / 失败 ${failed}（共 ${passed + failed} 项）`);
  if (failed > 0) {
    console.error('');
    for (const failure of failures) {
      console.error(`✗ ${failure.name}`);
      if (failure.err instanceof Error && failure.err.stack) {
        console.error(failure.err.stack.split('\n').slice(1, 4).join('\n'));
      }
    }
    process.exitCode = 1;
  }
}

// ---------- 小工具 ----------

function tmpDir(label) {
  return fs.mkdtempSync(path.join(os.tmpdir(), `dsh-ec-${label}-`));
}

function cleanup(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch {
    // 忽略清理失败。
  }
}

function iso(offsetMs = 0) {
  return new Date(Date.now() + offsetMs).toISOString();
}

function dayKey(offsetDays = 0) {
  const now = new Date();
  return ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays));
}

const fakeWords = (() => {
  const entries = new Map();
  const add = (entry) => entries.set(entry.word.toLowerCase(), entry);
  add({
    word: 'abandon',
    phonetic: "ə'bændən",
    translation: 'v. 放弃；抛弃',
    definition: 'to leave someone or something you are responsible for',
    pos: 'v.',
    collins: 3,
    oxford: 1,
    tags: ['cet4', 'cet6'],
    bnc: 1200,
    frq: 340,
  });
  add({
    word: 'abandoned',
    phonetic: "ə'bændənd",
    translation: 'adj. 被遗弃的',
    definition: 'left empty or no longer used',
    pos: 'adj.',
    collins: 2,
    oxford: 0,
    tags: ['cet6'],
    bnc: 5000,
    frq: 2000,
  });
  const search = (query, limit = 20) => {
    const q = String(query ?? '').toLowerCase();
    return [...entries.values()]
      .filter((entry) => entry.word.toLowerCase().includes(q))
      .sort((a, b) => a.word.length - b.word.length || a.word.localeCompare(b.word))
      .slice(0, limit);
  };
  return {
    size: entries.size,
    counts: { cet4: 1, cet6: 2 },
    has: (word) => entries.has(String(word ?? '').toLowerCase()),
    get: (word) => entries.get(String(word ?? '').toLowerCase()) ?? null,
    search,
    nearby: (word) => search(String(word ?? '').slice(0, 3), 6).filter((entry) => entry.word !== String(word ?? '').toLowerCase()),
  };
})();

function makeCarefulPassage() {
  return {
    id: 'rc-test',
    kind: 'careful',
    title: 'Test Passage',
    topic: '测试',
    difficulty: 'cet6',
    wordCount: 400,
    minutes: 10,
    text: 'First paragraph.\n\nSecond paragraph.\n\nThird paragraph.',
    sampleTranslation: '参考译文。',
    questions: [1, 2, 3, 4, 5].map((n) => ({
      id: `rc-test-q${n}`,
      stem: `Question ${n}?`,
      options: ['A', 'B', 'C', 'D'].map((key) => ({ key, text: `Option ${key}` })),
      answer: 'ABCDABCD'[n],
      explanation: `解析 ${n}`,
    })),
  };
}

function makeListeningSet() {
  return {
    id: 'l-test',
    kind: 'conversation',
    title: 'Test Listening',
    difficulty: 'cet6',
    minutes: 4,
    script: [
      { speaker: 'M', text: 'Hello there.' },
      { speaker: 'W', text: 'Hi, how can I help?' },
    ],
    translation: '全场翻译。',
    questions: [1, 2, 3, 4].map((n) => ({
      id: `l-test-q${n}`,
      stem: `Listening question ${n}?`,
      options: ['A', 'B', 'C', 'D'].map((key) => ({ key, text: `Choice ${key}` })),
      answer: 'BCDA'[n - 1],
      explanation: `听力解析 ${n}`,
    })),
  };
}

/** 假内容服务（routes/tools 测试用，不依赖 data/ 是否就绪）。 */
function makeFakeContent() {
  const careful = makeCarefulPassage();
  const listening = makeListeningSet();
  const writing = {
    id: 'w-test',
    title: 'Test Writing',
    type: 'essay',
    promptEn: 'Write an essay about testing.',
    promptCn: '写一篇关于测试的作文。',
    minutes: 30,
    minWords: 150,
    targetBand: 'B',
    outline: [{ point: 'Introduce the topic', cn: '开头引出话题' }],
    chunks: [{ en: 'It is widely acknowledged that ...', cn: '众所周知……' }],
    sampleEssay: 'Sample essay.',
    sampleScore: 11,
    analysis: '点评。',
    usefulPhrases: ['...'],
  };
  const translation = {
    id: 't-test',
    title: 'Test Translation',
    difficulty: 'cet6',
    minutes: 25,
    passageCn: '中国茶文化历史悠久。',
    referenceEn: 'Chinese tea culture has a long history.',
    segments: [{ cn: '中国茶文化历史悠久。', en: 'Chinese tea culture has a long history.', notes: '无主句' }],
    keyPoints: ['时态'],
    sampleScore: 10,
  };
  const speaking = {
    id: 's-test',
    kind: 'topic',
    title: 'Test Speaking',
    promptEn: 'Talk about your study habits.',
    promptCn: '谈谈你的学习习惯。',
    minutes: 3,
    keywords: ['habit', 'study'],
    sampleAnswer: 'Sample answer.',
    tips: ['注意停顿'],
  };
  const cloze = {
    id: 'rz-test',
    kind: 'cloze',
    title: 'Test Cloze',
    difficulty: 'cet6',
    wordCount: 300,
    minutes: 8,
    text: 'Some text (1)____ and more (2)____ even more (3)____ here (4)____ and (5)____ there (6)____ then (7)____ and (8)____ plus (9)____ last (10)____.',
    wordBank: 'ABCDEFGHIJKLMNO'.split('').map((key, index) => ({ key, word: `word${index + 1}` })),
    blanks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ n, answer: 'ABCDEFGHIJ'[n - 1], explanation: `空 ${n} 解析` })),
    sampleTranslation: '参考译文。',
  };
  const matching = {
    id: 'rm-test',
    kind: 'matching',
    title: 'Test Matching',
    difficulty: 'cet6',
    wordCount: 600,
    minutes: 15,
    paragraphs: 'ABCDEFGHIJ'.split('').map((id, index) => ({ id, text: `Paragraph ${id} content ${index}.` })),
    statements: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ n, text: `Statement ${n}.`, answer: 'ABCDEFGHIJ'[n - 1], explanation: `句 ${n} 解析` })),
  };
  const mixPaper = {
    id: 'exam-mix',
    title: 'Test Mixed Paper',
    minutes: 130,
    writingId: 'w-test',
    translationId: 't-test',
    listeningIds: ['l-test'],
    reading: { careful: [], cloze: ['rz-test'], matching: ['rm-test'] },
  };
  const buildSections = (paperDef) => ({
    writing: paperDef.writingId === 'w-test' ? writing : null,
    listening: { sets: paperDef.listeningIds.filter((id) => id === 'l-test').map(() => listening) },
    reading: {
      careful: paperDef.reading.careful.filter((id) => id === 'rc-test').map(() => careful),
      cloze: paperDef.reading.cloze.filter((id) => id === 'rz-test').map(() => cloze),
      matching: paperDef.reading.matching.filter((id) => id === 'rm-test').map(() => matching),
    },
    translation: paperDef.translationId === 't-test' ? translation : null,
  });
  const paper = {
    id: 'exam-test',
    title: 'Test Paper',
    minutes: 130,
    writingId: 'w-test',
    translationId: 't-test',
    listeningIds: ['l-test'],
    reading: { careful: ['rc-test'], cloze: [], matching: [] },
  };
  const listOf = (items) => items;
  const realReading = {
    papers: [
      {
        id: '2024_06_1',
        title: '2024.06 第1套',
        year: 2024,
        month: '06',
        setIndex: 1,
        sections: [
          {
            id: 'rc-test',
            kind: 'careful',
            passage: 'First paragraph of the test passage.',
            questions: [1, 2, 3, 4, 5].map((n) => ({
              n,
              stem: `Question ${n}?`,
              options: ['A', 'B', 'C', 'D'].map((key) => ({ key, text: `Option ${key} ${n}` })),
              answer: 'A',
            })),
          },
          {
            id: 'rz-test',
            kind: 'cloze',
            parts: [{ t: 'Some text ' }, { n: 1 }, { t: ' and more ' }, { n: 2 }],
            wordBank: 'AB'.split('').map((key) => ({ key, word: `word${key}` })),
            answers: { 1: 'A', 2: 'B' },
          },
          {
            id: 'rm-test',
            kind: 'matching',
            paragraphs: 'AB'.split('').map((key) => ({ key, text: `Paragraph ${key}` })),
            statements: [{ n: 1, text: 'Statement one.' }, { n: 2, text: 'Statement two.' }],
            answers: { 1: 'A', 2: 'B' },
          },
        ],
      },
    ],
  };
  const realListening = {
    '2024_06_1': {
      meta: { year: '2024', month: '06', set_num: '1', mp3_file: 'cet6_2024_06_1.mp3' },
      sections: {
        A: {
          questions: [1, 2, 3, 4].map((n) => ({
            q_num: n,
            options: { A: `Listen ${n} A`, B: `Listen ${n} B`, C: `Listen ${n} C`, D: `Listen ${n} D` },
          })),
        },
      },
      answers: Object.fromEntries([1, 2, 3, 4].map((n) => [n, 'A'])),
    },
  };
  const shadowing = {
    title: 'Test Shadowing Script',
    sections: [{ id: 'sec-1', title: 'Slide 1', sentences: [{ en: 'Good morning, everyone.', zh: '大家早上好。' }] }],
  };
  return {
    summary: () => ({ reading: 3, listening: 1, writing: 1, translation: 1, speaking: 1, exam: 2 }),
    realReading: () => realReading,
    realListening: () => realListening,
    listeningAnswers: () => ({ answers: {} }),
    shadowing: () => shadowing,
    shadowingAudio: () => ({ units: {} }),
    reading: {
      list: () =>
        listOf([
          { id: 'rc-test', title: careful.title, kind: 'careful', difficulty: 'cet6', wordCount: 400, minutes: 10, questionCount: 5 },
          { id: 'rz-test', title: cloze.title, kind: 'cloze', difficulty: 'cet6', wordCount: 300, minutes: 8, questionCount: 10 },
          { id: 'rm-test', title: matching.title, kind: 'matching', difficulty: 'cet6', wordCount: 600, minutes: 15, questionCount: 10 },
        ]),
      get: (id) => (id === 'rc-test' ? careful : id === 'rz-test' ? cloze : id === 'rm-test' ? matching : null),
    },
    listening: { list: () => listOf([{ id: 'l-test', title: listening.title, kind: 'conversation', minutes: 4, questionCount: 4 }]), get: (id) => (id === 'l-test' ? listening : null) },
    writing: { list: () => listOf([{ id: 'w-test', title: writing.title, type: 'essay', minutes: 30, minWords: 150, targetBand: 'B' }]), get: (id) => (id === 'w-test' ? writing : null) },
    translation: { list: () => listOf([{ id: 't-test', title: translation.title, difficulty: 'cet6', minutes: 25 }]), get: (id) => (id === 't-test' ? translation : null) },
    speaking: { list: () => listOf([{ id: 's-test', title: speaking.title, kind: 'topic', minutes: 3 }]), get: (id) => (id === 's-test' ? speaking : null) },
    exam: {
      list: () =>
        listOf([
          { id: 'exam-test', title: paper.title, minutes: 130, listeningCount: 4, readingCount: 5, questionCount: 9 },
          { id: 'exam-mix', title: mixPaper.title, minutes: 130, listeningCount: 4, readingCount: 20, questionCount: 24 },
        ]),
      get: (id) => {
        const definition = id === 'exam-test' ? paper : id === 'exam-mix' ? mixPaper : null;
        if (definition === null) return null;
        return { id: definition.id, title: definition.title, minutes: definition.minutes, sections: buildSections(definition) };
      },
    },
    random: (kind) => (kind === 'reading' ? [careful] : kind === 'listening' ? [listening] : kind === 'writing' ? [writing] : kind === 'translation' ? [translation] : kind === 'speaking' ? [speaking] : []),
    validate: () => ({ ok: true, errors: [], counts: {}, warnings: [] }),
    reload: () => ({}),
    warnings: () => [],
    dataDir: DATA_DIR,
  };
}

function makeWebServer() {
  const registered = [];
  return {
    registered,
    register(route) {
      registered.push(route);
      return () => {
        const index = registered.indexOf(route);
        if (index !== -1) registered.splice(index, 1);
      };
    },
  };
}

function makeRes() {
  const res = {
    statusCode: 0,
    headers: {},
    body: '',
    writable: true,
    destroyed: false,
    writeHead(status, headers) {
      res.statusCode = status;
      res.headers = { ...headers };
    },
    write(chunk) {
      if (chunk === undefined || chunk === null) return true;
      res.body += typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString('latin1');
      return true;
    },
    end(text) {
      if (typeof text === 'string') res.body += text;
      else if (text !== undefined && text !== null) res.body += String(text);
    },
    on() { return res; },
    once() { return res; },
    emit() { return false; },
    removeListener() { return res; },
    destroy() { res.destroyed = true; },
  };
  return res;
}

function makeReq(method, url, rawBody) {
  const chunks = rawBody === undefined ? [] : [Buffer.from(rawBody)];
  const req = Readable.from(chunks);
  req.method = method;
  req.url = url;
  req.headers = {};
  return req;
}

async function callApi(handler, method, url, body) {
  const raw = body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body);
  const req = makeReq(method, url, raw);
  const res = makeRes();
  await handler(req, res);
  let json = null;
  try {
    json = res.body === '' ? null : JSON.parse(res.body);
  } catch {
    json = null;
  }
  return { status: res.statusCode, headers: res.headers, json, body: res.body };
}

async function callJson(handler, method, pathname, body) {
  return callApi(handler, method, `/english-coach/api${pathname}`, body);
}

// ============================================================
// 1. store
// ============================================================

const storeDir = tmpDir('store');
const store = createStore(storeDir);

test('store: 默认状态形状完整', () => {
  assert.equal(store.state.version, 1);
  assert.ok(/^\d{4}-12-(0[1-9]|[12]\d|3[01])$/.test(store.state.profile.examDate));
  assert.equal(new Date(store.state.profile.examDate + 'T12:00:00').getDay(), 6, '默认考试日期应为周六');
  assert.equal(store.state.profile.targetScore, 500);
  assert.equal(store.state.profile.dailyNewWords, 20);
  assert.equal(store.state.profile.dailyReviewLimit, 200);
  assert.deepEqual(store.state.words, {});
  assert.deepEqual(store.state.streak, { current: 0, best: 0, lastActiveDate: null });
  assert.deepEqual(store.state.practice, { reading: {}, listening: {}, writing: {}, translation: {}, speaking: {} });
  assert.deepEqual(store.state.exam, { history: [] });
  assert.equal(store.state.settings.showTranslation, true);
  assert.equal(store.today(), dayKey(0));
});

test('store: bump 更新日统计、streak 与活动流', () => {
  store.bump('review', 2, 5);
  const today = store.state.days[dayKey(0)];
  assert.equal(today.reviews, 2);
  assert.equal(today.minutes, 5);
  assert.equal(store.state.streak.current, 1);
  assert.equal(store.state.streak.lastActiveDate, dayKey(0));
  assert.equal(store.state.activity.length, 1);
  assert.equal(store.state.activity[0].kind, 'review');
  store.bump('newWords', 3);
  assert.equal(store.state.days[dayKey(0)].newWords, 3);
  assert.equal(store.state.streak.current, 1, '同一天不应重复累计 streak');
  store.bump('exam', 1, 30, { label: '完成模考', score: 530 });
  assert.equal(store.state.days[dayKey(0)].minutes, 5, 'bump(exam) 不写 days（考试时长不计入学习分钟）');
  assert.equal(store.state.activity.at(-1).kind, 'exam');
  assert.throws(() => store.bump('unknown'), /未知 kind/);
});

test('store: streak 跨天递增', () => {
  const dir = tmpDir('streak');
  const local = createStore(dir);
  local.state.streak = { current: 4, best: 6, lastActiveDate: dayKey(-1) };
  local.bump('reading', 1);
  assert.equal(local.state.streak.current, 5);
  assert.equal(local.state.streak.best, 6);
  assert.equal(local.state.streak.lastActiveDate, dayKey(0));
  // 隔天中断后从 1 重新开始
  local.state.streak = { current: 9, best: 9, lastActiveDate: dayKey(-3) };
  local.state.days = {};
  local.bump('listening', 1);
  assert.equal(local.state.streak.current, 1);
  assert.equal(local.state.streak.best, 9);
  cleanup(dir);
});

test('store: save/load 往返 + 原子写不留 tmp', async () => {
  store.ensureWord('abandon', { entry: fakeWords.get('abandon'), context: 'They abandon the plan.', contextTranslation: '他们放弃了这个计划。', source: 'lookup' });
  store.bump('reading', 1, 12.5);
  await store.save();
  const files = fs.readdirSync(storeDir);
  assert.ok(files.includes('state.json'));
  assert.equal(files.filter((name) => name.includes('.tmp-')).length, 0, '原子写不应残留 tmp 文件');
  const reloaded = createStore(storeDir);
  assert.ok(reloaded.state.words.abandon, 'load 后生词本保留');
  assert.equal(reloaded.state.days[dayKey(0)].minutes, 17.5, '之前 review bump 的 5 分钟 + 本次 12.5 分钟');
  assert.equal(reloaded.state.words.abandon.srs.state, 'new');
  assert.equal(reloaded.state.words.abandon.collins, 3);
});

test('store: exportJson 为深拷贝，importJson 校验 version', () => {
  const exported = store.exportJson();
  exported.words.abandon.word = 'MUTATED';
  assert.equal(store.state.words.abandon.word, 'abandon');
  assert.equal(exported.version, 1);
  assert.throws(() => store.importJson({ version: 2 }), /version/);
  assert.throws(() => store.importJson(null), /对象/);
  const replacement = JSON.parse(JSON.stringify(exported));
  replacement.words = {};
  replacement.profile = { examDate: '2030-12-19', targetScore: 600, dailyNewWords: 30, dailyReviewLimit: 100, dailyMinutes: 60 };
  const imported = store.importJson(replacement);
  assert.equal(imported.profile.targetScore, 600);
  assert.deepEqual(imported.words, {});
  assert.ok(store.state === imported, 'state 引用保持恒定');
});

test('store: 损坏 state.json 备份后使用默认状态', () => {
  const dir = tmpDir('corrupt');
  fs.writeFileSync(path.join(dir, 'state.json'), '{ this is not json');
  const corrupted = createStore(dir);
  assert.equal(corrupted.state.version, 1);
  assert.deepEqual(corrupted.state.words, {});
  const backups = fs.readdirSync(dir).filter((name) => /^state\.corrupt-.*\.json$/.test(name));
  assert.equal(backups.length, 1, '应生成 state.corrupt-*.json 备份');
  cleanup(dir);
});

test('store: ensureWord/removeWord/resetWordSrs', async () => {
  const dir = tmpDir('words');
  const local = createStore(dir);
  const first = local.ensureWord('resilient', { entry: fakeWords.get('abandon'), source: 'tool' });
  assert.equal(first.created, true);
  const second = local.ensureWord('Resilient', {});
  assert.equal(second.created, false, '大小写不同视为同一词');
  assert.equal(Object.keys(local.state.words).length, 1);
  const nextSrs = local.resetWordSrs('resilient');
  assert.ok(nextSrs && nextSrs.state === 'new');
  assert.equal(local.removeWord('resilient'), true);
  assert.equal(local.removeWord('resilient'), false);
  await local.save();
  cleanup(dir);
});

// ============================================================
// 2. srs
// ============================================================

const srs = createSrs();

test('srs: newCard 默认值', () => {
  const card = srs.newCard(new Date('2026-01-01T00:00:00Z'));
  assert.equal(card.state, 'new');
  assert.equal(card.interval, 0);
  assert.equal(card.ease, 2.5);
  assert.equal(card.reps, 0);
  assert.equal(card.lapses, 0);
  assert.equal(card.lastGrade, null);
  assert.equal(card.due, '2026-01-01T00:00:00.000Z');
});

test('srs: grade good 的 interval/ease/due 递推', () => {
  const now = new Date('2026-01-01T00:00:00Z');
  const card = srs.newCard(now);
  const first = srs.grade(card, 'good', now);
  assert.equal(first.state, 'review');
  assert.equal(first.interval, 1);
  assert.equal(first.ease, 2.52);
  assert.equal(first.reps, 1);
  assert.equal(new Date(first.due) - new Date(now), DAY_MS);
  const second = srs.grade(first, 'good', now);
  assert.equal(second.interval, 3, '1 * 2.52 → round = 3');
  assert.ok(Math.abs(second.ease - 2.54) < 1e-9);
  assert.equal(card.interval, 0, 'grade 不得修改入参');
});

test('srs: grade again/hard/easy 规则', () => {
  const now = new Date('2026-03-01T00:00:00Z');
  const reviewCard = { state: 'review', due: now.toISOString(), interval: 10, ease: 2.5, reps: 4, lapses: 0, lastGrade: 'good', lastReviewedAt: null, introducedAt: now.toISOString() };
  const again = srs.grade(reviewCard, 'again', now);
  assert.equal(again.state, 'learning');
  assert.equal(again.interval, 0);
  assert.equal(again.lapses, 1);
  assert.equal(again.ease, 2.3);
  assert.equal(new Date(again.due) - new Date(now), 10 * 60 * 1000);
  assert.equal(again.reps, 5);
  const hard = srs.grade(reviewCard, 'hard', now);
  assert.equal(hard.state, 'review');
  assert.equal(hard.interval, 12);
  assert.ok(Math.abs(hard.ease - 2.45) < 1e-9);
  const easy = srs.grade({ ...reviewCard, interval: 0 }, 'easy', now);
  assert.equal(easy.interval, 3);
  assert.equal(easy.state, 'review');
  assert.ok(Math.abs(easy.ease - 2.58) < 1e-9);
  assert.throws(() => srs.grade(reviewCard, 'perfect', now), /非法评分/);
});

test('srs: interval 上限 365 与 ease 下限/上限', () => {
  const now = new Date('2026-03-01T00:00:00Z');
  const card = { state: 'review', due: now.toISOString(), interval: 300, ease: 2.5, reps: 10, lapses: 0, lastGrade: 'good', lastReviewedAt: null, introducedAt: null };
  assert.equal(srs.grade(card, 'good', now).interval, 365);
  let low = { ...card, ease: 1.3 };
  for (let i = 0; i < 10; i += 1) low = srs.grade(low, 'again', now);
  assert.equal(low.ease, 1.3);
  let high = { ...card, ease: 3.0, interval: 1 };
  for (let i = 0; i < 10; i += 1) high = srs.grade(high, 'easy', now);
  assert.equal(high.ease, 3.0);
  assert.equal(srs.isMastered({ reps: 5, interval: 21 }), true);
  assert.equal(srs.isMastered({ reps: 4, interval: 30 }), false);
});

test('srs: buildQueue 按限制截断并排序', () => {
  const now = new Date();
  const state = {
    profile: { dailyNewWords: 2, dailyReviewLimit: 1 },
    words: {
      a: { word: 'a', addedAt: iso(-3 * 3600_000), srs: { state: 'review', due: iso(-2 * 3600_000), interval: 2, ease: 2.5, reps: 2, lapses: 0 } },
      b: { word: 'b', addedAt: iso(-2 * 3600_000), srs: { state: 'review', due: iso(-1 * 3600_000), interval: 2, ease: 2.5, reps: 2, lapses: 0 } },
      c: { word: 'c', addedAt: iso(-1 * 3600_000), srs: { state: 'review', due: iso(10 * 3600_000), interval: 2, ease: 2.5, reps: 2, lapses: 0 } },
      n1: { word: 'n1', addedAt: iso(-2 * 3600_000), srs: { state: 'new', due: iso(), interval: 0, ease: 2.5, reps: 0, lapses: 0 } },
      n2: { word: 'n2', addedAt: iso(-3 * 3600_000), srs: { state: 'new', due: iso(), interval: 0, ease: 2.5, reps: 0, lapses: 0 } },
      n3: { word: 'n3', addedAt: iso(-1 * 3600_000), srs: { state: 'new', due: iso(), interval: 0, ease: 2.5, reps: 0, lapses: 0 } },
    },
  };
  const queue = srs.buildQueue(state, now);
  assert.equal(queue.reviews.length, 1);
  assert.equal(queue.reviews[0].word, 'a', '最早到期的复习卡优先（a 的 due 更早）');
  assert.equal(queue.news.length, 2);
  assert.deepEqual(queue.news.map((item) => item.word), ['n2', 'n1'], '新词按 addedAt 升序');
  assert.equal(queue.news[0].isNew, true);
  assert.equal(queue.news[0].entry, null);
  assert.ok(queue.news[0].due);
});

test('srs: stats 字段齐全且数值自洽', () => {
  // 固定正午时刻，避免在 23:00 之后运行时「一小时后到期」已跨天，导致 dueToday 断言抖动。
  const NOW = new Date(2026, 11, 16, 12, 0, 0);
  const today = `${NOW.getFullYear()}-${String(NOW.getMonth() + 1).padStart(2, '0')}-${String(NOW.getDate()).padStart(2, '0')}`;
  const at = (offsetMs = 0) => new Date(NOW.getTime() + offsetMs).toISOString();
  const state = {
    profile: { dailyNewWords: 20, dailyReviewLimit: 200, targetScore: 520, examDate: '2099-12-19' },
    days: { [today]: { reviews: 7, newWords: 2, minutes: 25 } },
    streak: { current: 3, best: 8, lastActiveDate: today },
    words: {
      a: { word: 'a', addedAt: at(), srs: { state: 'new', due: at(), interval: 0, ease: 2.5, reps: 0, lapses: 0, lastReviewedAt: null, lastGrade: null } },
      b: { word: 'b', addedAt: at(), srs: { state: 'review', due: at(-1000), interval: 30, ease: 2.6, reps: 6, lapses: 1, lastReviewedAt: at(-3600_000), lastGrade: 'good' } },
      c: { word: 'c', addedAt: at(), srs: { state: 'learning', due: at(3600_000), interval: 0, ease: 2.3, reps: 2, lapses: 2, lastReviewedAt: at(-2 * DAY_MS), lastGrade: 'again' } },
    },
  };
  const stats = srs.stats(state, NOW);
  assert.equal(stats.totalWords, 3);
  assert.equal(stats.newCount, 1);
  assert.equal(stats.learningCount, 1);
  assert.equal(stats.reviewingCount, 1);
  assert.equal(stats.masteredCount, 1);
  assert.equal(stats.dueNow, 1);
  assert.equal(stats.dueToday, 2, 'learning 卡一小时后到期也算今天到期');
  assert.deepEqual(stats.today, { reviews: 7, newWords: 2, minutes: 25 });
  assert.deepEqual(stats.streak, { current: 3, best: 8 });
  assert.equal(stats.exam.targetScore, 520);
  assert.ok(stats.exam.daysLeft > 0);
  assert.equal(stats.accuracy7d, 0.5, '近 7 天两次复习，1 次 again');
  assert.equal(stats.heatmap.length, 14);
  assert.equal(stats.heatmap.at(-1).date, today);
  assert.equal(stats.heatmap.at(-1).count, 9);
});

// ============================================================
// 3. content（真实 data/ + 容错）
// ============================================================

test('content: 缺失/损坏文件时容错不抛异常', () => {
  const dir = tmpDir('content-bad');
  fs.writeFileSync(path.join(dir, 'reading-careful.json'), '{ broken json');
  const tolerant = createContent(dir);
  assert.deepEqual(tolerant.summary(), { reading: 0, listening: 0, writing: 0, translation: 0, speaking: 0, exam: 0 });
  assert.deepEqual(tolerant.reading.list(), []);
  assert.equal(tolerant.reading.get('rc-01'), null);
  assert.equal(tolerant.exam.get('exam-1'), null);
  const result = tolerant.validate();
  assert.equal(typeof result.ok, 'boolean');
  assert.ok(result.warnings.length > 0, '应记录 warning');
  assert.ok(Array.isArray(result.errors));
  assert.ok(Array.isArray(tolerant.warnings()));
  cleanup(dir);
});

test('content: 真实 data/*.json 校验（缺失时打印 warning 并跳过）', () => {
  const content = createContent(DATA_DIR);
  const summary = content.summary();
  const warnings = content.warnings();
  const result = content.validate();
  console.log(`       content 概要：${JSON.stringify(summary)}`);
  if (warnings.length > 0) {
    console.warn('       [test] 内容文件尚缺失/未就绪，跳过 validate.ok 严格断言：');
    for (const warning of warnings.slice(0, 6)) console.warn(`       - ${warning}`);
    assert.equal(typeof result.ok, 'boolean');
    assert.ok(result.counts !== undefined);
    return;
  }
  if (!result.ok) {
    console.error('       content.validate() errors:');
    for (const error of result.errors.slice(0, 20)) console.error(`       - ${error}`);
  }
  assert.equal(result.ok, true, `content.validate() 失败（${result.errors.length} 个错误）`);
});

// ============================================================
// 4. ai
// ============================================================

test('ai: 无服务时不可用且抛 AI_UNAVAILABLE', async () => {
  const ai = createAi({});
  assert.equal(ai.available(), false);
  assert.equal(ai.modelLabel(), '');
  await assert.rejects(
    () => ai.gradeWriting({ prompt: 'p', essay: 'hello world', minWords: 150 }),
    (err) => err instanceof AiError && err.code === 'AI_UNAVAILABLE',
  );
  const partial = createAi({ llm: { stream: () => null } });
  assert.equal(partial.available(), false);
});

function makeFakeLlm(scripted) {
  const calls = [];
  const llm = {
    calls,
    stream(options) {
      calls.push(options);
      const text = scripted[Math.min(calls.length - 1, scripted.length - 1)];
      return (async function* generate() {
        yield { type: 'text-delta', index: 0, text };
        yield { type: 'finish', reason: { kind: 'stop' } };
      })();
    },
  };
  return llm;
}

test('ai: 正常批改并规范化输出（band 由 score 推导）', async () => {
  const payload = {
    score: 10,
    dimensions: { content: 11, organization: 12, language: 9.5 },
    errors: [{ original: 'He go', corrected: 'He goes', reason: '主谓一致' }],
    upgrades: [{ before: 'very important', after: 'of great importance', why: '更正式' }],
    highlights: ['结构清晰'],
    summary: '整体不错。',
    nextSteps: ['注意主谓一致'],
  };
  const llm = makeFakeLlm(['```json\n' + JSON.stringify(payload) + '\n```']);
  const ai = createAi({ llm, agentDefaultModel: { currentSelection: () => ({ provider: 'deepseek', model: 'deepseek-chat' }) } });
  assert.equal(ai.available(), true);
  assert.equal(ai.modelLabel(), 'deepseek/deepseek-chat');
  const feedback = await ai.gradeWriting({ prompt: 'Write about study.', promptCn: '写学习。', essay: 'I study every day. He go to school.', minWords: 150, targetBand: 'B' });
  assert.equal(feedback.score, 10);
  assert.equal(feedback.band, 'B');
  assert.equal(feedback.dimensions.content, 11);
  assert.equal(feedback.errors[0].corrected, 'He goes');
  assert.ok(Array.isArray(feedback.nextSteps));
  assert.ok(feedback.summary.length > 0);
  const firstCall = llm.calls[0];
  assert.equal(firstCall.provider, 'deepseek');
  assert.equal(firstCall.model, 'deepseek-chat');
  assert.equal(firstCall.temperature, 0.3);
  assert.ok(firstCall.maxTokens >= 2048);
  assert.ok(firstCall.signal, '应传入 AbortSignal');
  assert.ok(Array.isArray(firstCall.messages));
  assert.equal(firstCall.messages[0].role, 'user');
  assert.equal(firstCall.messages[0].content[0].type, 'text');
  assert.equal(typeof firstCall.system, 'string');
});

test('ai: score clamp、非 JSON 重试一次、仍失败抛 AI_BAD_RESPONSE', async () => {
  const llm = makeFakeLlm([JSON.stringify({ score: 20, summary: 's' })]);
  const ai = createAi({ llm, agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm' }) } });
  const feedback = await ai.gradeTranslation({ sourceCn: '中文', referenceEn: 'English', candidateEn: 'translation', minutes: 25 });
  assert.equal(feedback.score, 15, 'score 必须 clamp 到 0-15');
  assert.equal(feedback.band, 'A');
  assert.deepEqual(feedback.errors, []);
  assert.equal(feedback.referenceCompare, '');

  const badLlm = makeFakeLlm(['sorry, no json here']);
  const badAi = createAi({ badLlm, llm: badLlm, agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm' }) } });
  await assert.rejects(
    () => badAi.explainSentences({ text: 'Hello world.' }),
    (err) => err instanceof AiError && err.code === 'AI_BAD_RESPONSE',
  );
  assert.equal(badLlm.calls.length, 2, '解析失败应重试一次');
});

test('ai: explainSentences / wordDetail 输出字段齐全', async () => {
  const explain = {
    translation: '你好世界。',
    points: [{ sentence: 'Hello world.', analysis: '主谓结构', grammar: ['简单句'] }],
    keyWords: [{ word: 'hello', note: '打招呼' }],
  };
  const word = {
    meaning: 'v. 放弃',
    usage: 'abandon doing sth',
    examples: [{ en: 'He abandoned the plan.', cn: '他放弃了计划。' }],
    collocations: ['abandon hope'],
    mnemonic: 'a+band+on',
  };
  const llm = makeFakeLlm([JSON.stringify(explain), JSON.stringify(word)]);
  const ai = createAi({ llm, agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm' }) } });
  const explained = await ai.explainSentences({ text: 'Hello world.', question: '分析句子' });
  assert.equal(explained.translation, '你好世界。');
  assert.equal(explained.points[0].grammar[0], '简单句');
  assert.equal(explained.keyWords[0].word, 'hello');
  const detail = await ai.wordDetail({ word: 'abandon' });
  assert.equal(detail.meaning, 'v. 放弃');
  assert.equal(detail.examples[0].cn, '他放弃了计划。');
  assert.equal(detail.collocations[0], 'abandon hope');
});

// ============================================================
// 5. routes
// ============================================================

const routeStoreDir = tmpDir('routes');
const routeStore = createStore(routeStoreDir);
const routeMediaDir = tmpDir('media');
fs.writeFileSync(path.join(routeMediaDir, 'cet6_test.mp3'), Buffer.alloc(4096));
const routeWordAudioDir = tmpDir('word-audio');
fs.writeFileSync(path.join(routeWordAudioDir, 'abandon.mp3'), Buffer.alloc(4096));
const fakeWordAudio = {
  normalizeWord: (word) => {
    const value = String(word == null ? '' : word).trim().toLowerCase();
    return /^[a-z][a-z'-]*$/.test(value) && value.length <= 40 ? value : null;
  },
  ensureAudio: async (word) => {
    const name = fakeWordAudio.normalizeWord(word);
    if (name !== 'abandon') return null;
    return { word: name, path: path.join(routeWordAudioDir, 'abandon.mp3'), size: 4096 };
  },
  prefetch: async (words) => {
    const list = Array.isArray(words) ? words : [];
    return { requested: list.length, cached: list.filter((item) => fakeWordAudio.normalizeWord(item) === 'abandon').length, failed: 0 };
  },
};
const fakeContent = makeFakeContent();
const webServer = makeWebServer();
const disposeRoutes = registerRoutes({
  webServer,
  store: routeStore,
  words: fakeWords,
  content: fakeContent,
  srs,
  ai: () => null,
  dataDir: routeStoreDir,
  mediaDir: routeMediaDir,
  wordAudio: fakeWordAudio,
});
const handler = webServer.registered[0]?.handler;

test('routes: 注册一条前缀路由并返回清理函数', () => {
  assert.equal(webServer.registered.length, 1);
  assert.equal(webServer.registered[0].kind, 'prefix');
  assert.equal(webServer.registered[0].path, '/english-coach/api');
  assert.equal(typeof disposeRoutes, 'function');
  assert.equal(typeof handler, 'function');
});

test('routes: GET /bootstrap 返回完整数据和 JSON 响应头', async () => {
  const res = await callJson(handler, 'GET', '/bootstrap');
  assert.equal(res.status, 200);
  assert.equal(res.json.ok, true);
  assert.equal(res.headers['content-type'], 'application/json; charset=utf-8');
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.ok(Number(res.headers['content-length']) > 0);
  const data = res.json.data;
  assert.equal(data.words.total, fakeWords.size);
  assert.deepEqual(data.words.counts, { cet4: 1, cet6: 2 });
  assert.equal(data.ai.available, false);
  assert.equal(data.ai.model, '');
  assert.equal(data.today, dayKey(0));
  assert.ok(Array.isArray(data.tabs));
  assert.ok(data.stats && typeof data.stats.totalWords === 'number');
  assert.equal(data.contentSummary.reading, 3);
  assert.equal(data.profile.targetScore, 500);
  assert.equal(data.exam.date, routeStore.state.profile.examDate);
});

test('routes: 本地音频 HEAD 返回 audio/mpeg + Range 支持', async () => {
  const res = await callApi(handler, 'HEAD', '/english-coach/api/media/listening/cet6_test.mp3');
  assert.equal(res.status, 200);
  assert.equal(res.headers['content-type'], 'audio/mpeg');
  assert.equal(res.headers['accept-ranges'], 'bytes');
  assert.equal(res.headers['content-length'], '4096');
  assert.equal(res.body, '');
});

test('routes: 本地音频缺失 / 非法路径 → JSON 404 信封', async () => {
  const missing = await callApi(handler, 'HEAD', '/english-coach/api/media/listening/nope.mp3');
  assert.equal(missing.status, 404);
  assert.equal(JSON.parse(missing.body).error.code, 'NOT_FOUND');
  const traversal = await callApi(handler, 'GET', '/english-coach/api/media/listening/..%2Fstate.json');
  assert.equal(traversal.status, 404);
  assert.equal(JSON.parse(traversal.body).error.code, 'NOT_FOUND');
});

test('routes: 单词发音缓存 HEAD/GET 200 audio/mpeg', async () => {
  const head = await callApi(handler, 'HEAD', '/english-coach/api/word-audio/abandon.mp3');
  assert.equal(head.status, 200);
  assert.equal(head.headers['content-type'], 'audio/mpeg');
  assert.equal(head.headers['accept-ranges'], 'bytes');
  assert.equal(head.headers['cache-control'], 'public, max-age=604800');
  assert.equal(head.headers['content-length'], '4096');
  assert.equal(head.body, '');
  const streamReq = makeReq('GET', '/english-coach/api/word-audio/abandon');
  const streamRes = makeRes();
  await handler(streamReq, streamRes);
  for (let i = 0; i < 50 && streamRes.body.length < 4096; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  assert.equal(streamRes.statusCode, 200);
  assert.equal(streamRes.body.length, 4096);
});

test('routes: 单词发音非法/缺失 → JSON 4xx 信封', async () => {
  const bad = await callApi(handler, 'GET', '/english-coach/api/word-audio/bad..word');
  assert.equal(bad.status, 400);
  assert.equal(JSON.parse(bad.body).error.code, 'BAD_REQUEST');
  const missing = await callApi(handler, 'GET', '/english-coach/api/word-audio/unknownword');
  assert.equal(missing.status, 404);
  assert.equal(JSON.parse(missing.body).error.code, 'WORD_AUDIO_UNAVAILABLE');
});

test('routes: POST /words/audio-prefetch 返回批量预热结果', async () => {
  const res = await callJson(handler, 'POST', '/words/audio-prefetch', { words: ['abandon', 'unknownword'] });
  assert.equal(res.status, 200);
  assert.equal(res.json.data.available, true);
  assert.equal(res.json.data.requested, 2);
  assert.equal(res.json.data.cached, 1);
});

test('routes: GET /health', async () => {
  const res = await callJson(handler, 'GET', '/health');
  assert.equal(res.status, 200);
  assert.equal(res.json.ok, true);
  assert.equal(res.json.data.ok, true);
  assert.equal(typeof res.json.data.version, 'string');
  assert.equal(res.json.data.aiAvailable, false);
  assert.equal(res.json.data.wordsLoaded, fakeWords.size);
  assert.ok(res.json.data.uptimeSec >= 0);
});

test('routes: GET /words/search 前缀查询并附 inBook', async () => {
  const res = await callJson(handler, 'GET', '/words/search?q=aban&limit=5');
  assert.equal(res.status, 200);
  assert.equal(res.json.data.query, 'aban');
  assert.equal(res.json.data.results.length, 2);
  assert.equal(res.json.data.results[0].word, 'abandon');
  assert.equal(res.json.data.results[0].inBook, false);
  const empty = await callJson(handler, 'GET', '/words/search?q=');
  assert.deepEqual(empty.json.data.results, []);
});

test('routes: POST /words/add 幂等并写入 store', async () => {
  const first = await callJson(handler, 'POST', '/words/add', { word: 'abandon', context: 'They abandon the plan.', contextTranslation: '他们放弃计划。', source: 'lookup' });
  assert.equal(first.status, 200);
  assert.equal(first.json.data.created, true);
  assert.equal(first.json.data.word, 'abandon');
  assert.equal(first.json.data.entry.translation, 'v. 放弃；抛弃');
  assert.ok(routeStore.state.words.abandon);
  assert.equal(routeStore.state.words.abandon.source, 'lookup');
  const second = await callJson(handler, 'POST', '/words/add', { word: 'Abandon' });
  assert.equal(second.json.data.created, false);
  const listed = await callJson(handler, 'GET', '/words/list?limit=10');
  assert.equal(listed.json.data.total, 1);
  assert.equal(listed.json.data.items[0].word, 'abandon');
  assert.equal(listed.json.data.items[0].entry.word, 'abandon');
});

test('routes: GET /review/queue + POST /review/grade', async () => {
  const queue = await callJson(handler, 'GET', '/review/queue');
  assert.equal(queue.status, 200);
  assert.equal(queue.json.data.news.length, 1);
  assert.equal(queue.json.data.news[0].word, 'abandon');
  assert.equal(queue.json.data.news[0].entry.word, 'abandon');
  assert.equal(queue.json.data.news[0].srs.state, 'new');
  assert.equal(queue.json.data.news[0].isNew, true);
  assert.equal(queue.json.data.news[0].context, 'They abandon the plan.');
  assert.equal(queue.json.data.news[0].source, 'lookup');
  assert.equal(queue.json.data.reviews.length, 0);
  assert.ok(queue.json.data.stats.totalWords >= 1);

  const graded = await callJson(handler, 'POST', '/review/grade', { word: 'abandon', grade: 'good' });
  assert.equal(graded.status, 200);
  assert.equal(graded.json.data.word, 'abandon');
  assert.equal(graded.json.data.srs.state, 'review');
  assert.equal(graded.json.data.srs.interval, 1);
  assert.ok(graded.json.data.due);
  const today = routeStore.state.days[dayKey(0)];
  assert.equal(today.reviews, 1);
  assert.equal(today.newWords, 1, '首次学习计入新词');
  assert.equal(routeStore.state.words.abandon.srs.reps, 1);
  const after = await callJson(handler, 'GET', '/review/queue');
  assert.equal(after.json.data.news.length, 0);
  assert.equal(after.json.data.reviews.length, 0, '复习卡到期时间在未来');

  const badGrade = await callJson(handler, 'POST', '/review/grade', { word: 'abandon', grade: 'perfect' });
  assert.equal(badGrade.status, 400);
  assert.equal(badGrade.json.error.code, 'BAD_REQUEST');
  const missing = await callJson(handler, 'POST', '/review/grade', { word: 'zzz', grade: 'good' });
  assert.equal(missing.status, 404);
  assert.equal(missing.json.error.code, 'NOT_FOUND');
});

test('words: newCandidates 只给 CET-6 候选并排除已学词', () => {
  const realPath = path.join(DATA_DIR, 'words.json');
  if (!fs.existsSync(realPath)) {
    console.log('    (skip: data/words.json missing)');
    return;
  }
  const realWords = loadWords(realPath);
  assert.ok(realWords.size > 1000, '真实词库应已构建');
  const picks = realWords.newCandidates(new Set(), 6);
  assert.equal(picks.length, 6);
  for (const entry of picks) {
    assert.ok(entry.tags.includes('cet6'), `${entry.word} 应带 cet6 标签`);
    assert.ok(/^[a-z][a-z'-]*$/.test(entry.word), `${entry.word} 应是合法小写单词`);
  }
  const excluded = picks[0].word;
  const again = realWords.newCandidates(new Set([excluded]), 6);
  assert.ok(!again.some((entry) => entry.word === excluded), '排除词不应再出现');
  const availableAll = realWords.countNewCandidates(new Set());
  const availableLess = realWords.countNewCandidates(new Set(picks.map((entry) => entry.word)));
  assert.ok(availableAll > availableLess, '已学词应减少可学新词数');
});

test('routes: 空生词本时新词队列给出词库推荐，评分自动加入生词本', async () => {
  const realPath = path.join(DATA_DIR, 'words.json');
  if (!fs.existsSync(realPath)) {
    console.log('    (skip: data/words.json missing)');
    return;
  }
  const realWords = loadWords(realPath);
  const dir = tmpDir('suggest');
  const suggestStore = createStore(dir);
  const ws = makeWebServer();
  const dispose = registerRoutes({
    webServer: ws,
    store: suggestStore,
    words: realWords,
    content: fakeContent,
    srs,
    ai: () => null,
    dataDir: dir,
  });
  try {
    const suggestHandler = ws.registered[0]?.handler;
    const queue = await callJson(suggestHandler, 'GET', '/review/queue');
    assert.equal(queue.status, 200);
    assert.ok(queue.json.data.news.length > 0, '空生词本也应返回新词卡');
    const first = queue.json.data.news[0];
    assert.equal(first.suggested, true);
    assert.equal(first.isNew, true);
    assert.ok(first.entry && first.entry.word, '推荐词应带词典释义');
    assert.ok(queue.json.data.stats.availableNew > 0, 'stats.availableNew 应大于 0');
    const graded = await callJson(suggestHandler, 'POST', '/review/grade', { word: first.word, grade: 'good' });
    assert.equal(graded.status, 200);
    assert.ok(suggestStore.state.words[first.word.toLowerCase()] !== undefined, '评分后应自动加入生词本');
    assert.equal(graded.json.data.srs.state, 'review');
    const after = await callJson(suggestHandler, 'GET', '/review/queue');
    assert.ok(after.json.data.news.every((item) => item.word !== first.word), '已学词不再出现在新词队列');
  } finally {
    dispose();
    cleanup(dir);
  }
});

test('routes: GET /reading/:id 保留答案与解析', async () => {
  const res = await callJson(handler, 'GET', '/reading/rc-test');
  assert.equal(res.status, 200);
  assert.equal(res.json.data.kind, 'careful');
  assert.equal(res.json.data.questions.length, 5);
  assert.equal(res.json.data.questions[0].answer, 'ABCDABCD'[1]);
  assert.ok(res.json.data.questions[0].explanation);
  assert.equal(res.json.data.record, null);
  const missing = await callJson(handler, 'GET', '/reading/nope');
  assert.equal(missing.status, 404);
});

test('routes: POST /reading/submit 判分 + 记录 + 活动', async () => {
  const answers = {
    'rc-test-q1': 'B',
    'rc-test-q2': 'C',
    'rc-test-q3': 'D',
    'rc-test-q4': 'A',
    'rc-test-q5': 'B',
  };
  const res = await callJson(handler, 'POST', '/reading/submit', { id: 'rc-test', answers, seconds: 300 });
  assert.equal(res.status, 200);
  assert.equal(res.json.data.total, 5);
  assert.equal(res.json.data.correct, 5);
  assert.equal(res.json.data.score, 100);
  assert.equal(res.json.data.details.length, 5);
  assert.equal(res.json.data.details[0].qid, 'rc-test-q1');
  assert.equal(res.json.data.details[0].correct, true);
  assert.equal(res.json.data.details[0].your, 'B');
  assert.ok(res.json.data.details[0].answer);
  assert.ok(res.json.data.details[0].explanation);
  assert.equal(res.json.data.record.attempts, 1);
  assert.equal(res.json.data.record.bestCorrect, 5);
  assert.equal(routeStore.state.practice.reading['rc-test'].bestCorrect, 5);
  const partial = await callJson(handler, 'POST', '/reading/submit', { id: 'rc-test', answers: { 'rc-test-q1': 'B' }, seconds: 60 });
  assert.equal(partial.json.data.correct, 1, '只答对 q1');
  assert.equal(partial.json.data.score, 20);
  assert.equal(partial.json.data.record.attempts, 2);
});

test('routes: 模考 start/submit（含 wire key 约定）与历史', async () => {
  const start = await callJson(handler, 'POST', '/exam/start', { paperId: 'exam-test' });
  assert.equal(start.status, 200);
  assert.equal(start.json.data.id, 'exam-test');
  assert.equal(start.json.data.sections.writing.sampleEssay, undefined, '卷面不得下发范文');
  assert.equal(start.json.data.sections.reading.careful[0].questions[0].answer, undefined, '卷面不得下发答案');
  assert.equal(start.json.data.sections.reading.careful[0].questions[0].explanation, undefined);
  assert.ok(start.json.data.sections.listening.sets[0].script.length > 0);
  assert.equal(start.json.data.sections.translation.referenceEn, undefined);
  const submit = await callJson(handler, 'POST', '/exam/submit', {
    paperId: 'exam-test',
    answers: {
      writingText: 'Testing is important. It helps us learn. We should test often. '.repeat(20),
      translationText: 'Chinese tea culture has a long history in China. '.repeat(8),
      listening: { 'l-test-q1': 'B', 'l-test-q2': 'C', 'l-test-q3': 'D', 'l-test-q4': 'A' },
      reading: { 'rc-test-q1': 'B', 'rc-test-q2': 'C', 'rc-test-q3': 'D', 'rc-test-q4': 'A', 'rc-test-q5': 'B' },
    },
    seconds: 1800,
  });
  assert.equal(submit.status, 200);
  const data = submit.json.data;
  assert.equal(typeof data.total, 'number');
  assert.equal(data.sections.listening, 4);
  assert.equal(data.sections.reading, 5);
  assert.equal(data.details.reading.length, 5);
  assert.equal(data.details.reading[0].qid, 'rc-test-q1');
  assert.ok(data.scaled.writing >= 0);
  assert.ok(data.historyItem.id.startsWith('exam-'));
  assert.equal(data.total, Math.round(data.scaled.writing + data.scaled.translation + data.scaled.listening + data.scaled.reading));
  const history = await callJson(handler, 'GET', '/exam/history');
  assert.equal(history.json.data.items.length, 1);
  assert.equal(history.json.data.items[0].total, data.total);
});

test('routes: GET /stats /activity /settings /data/export', async () => {
  const stats = await callJson(handler, 'GET', '/stats');
  assert.equal(stats.status, 200);
  assert.ok(typeof stats.json.data.totalWords === 'number');
  assert.ok(Array.isArray(stats.json.data.heatmap));
  const activity = await callJson(handler, 'GET', '/activity?limit=3');
  assert.equal(activity.status, 200);
  assert.ok(activity.json.data.items.length >= 1);
  assert.ok(activity.json.data.items.length <= 3);
  const settings = await callJson(handler, 'GET', '/settings');
  assert.equal(settings.json.data.profile.targetScore, 500);
  const updated = await callJson(handler, 'POST', '/settings', { profile: { targetScore: 550, dailyNewWords: 25 }, settings: { autoPlay: true } });
  assert.equal(updated.json.data.profile.targetScore, 550);
  assert.equal(updated.json.data.settings.autoPlay, true);
  const exported = await callJson(handler, 'GET', '/data/export');
  assert.equal(exported.status, 200);
  assert.equal(exported.json.data.version, 1);
  assert.ok(exported.json.data.words.abandon);
  assert.equal(exported.json.data.profile.targetScore, 550);
});

test('routes: 404 / 405 / BAD_JSON / AI 503', async () => {
  const notFound = await callJson(handler, 'GET', '/nope');
  assert.equal(notFound.status, 404);
  assert.equal(notFound.json.ok, false);
  assert.equal(notFound.json.error.code, 'NOT_FOUND');

  const methodNotAllowed = await callJson(handler, 'POST', '/bootstrap', {});
  assert.equal(methodNotAllowed.status, 405);
  assert.equal(methodNotAllowed.json.error.code, 'METHOD_NOT_ALLOWED');

  const badJson = await callApi(handler, 'POST', '/english-coach/api/words/add', '{not valid json');
  assert.equal(badJson.status, 400);
  assert.equal(badJson.json.error.code, 'BAD_JSON');

  const aiWord = await callJson(handler, 'POST', '/ai/word', { word: 'abandon' });
  assert.equal(aiWord.status, 503);
  assert.equal(aiWord.json.error.code, 'AI_UNAVAILABLE');

  const noPaper = await callJson(handler, 'POST', '/exam/start', {});
  assert.equal(noPaper.status, 200, '有模考卷时随机抽卷');
});

test('routes: /data/import 与 /data/reset', async () => {
  const snapshot = routeStore.exportJson();
  const imported = await callJson(handler, 'POST', '/data/import', { state: { ...snapshot, version: 1, words: {} } });
  assert.equal(imported.status, 200);
  assert.equal(imported.json.data.imported, true);
  assert.equal(imported.json.data.words, 0);
  const bad = await callJson(handler, 'POST', '/data/import', { state: { version: 9 } });
  assert.equal(bad.status, 400);
  const reset = await callJson(handler, 'POST', '/data/reset', { keepProfile: true });
  assert.equal(reset.json.data.reset, true);
  assert.equal(routeStore.state.words && Object.keys(routeStore.state.words).length, 0);
  assert.ok(/^\d{4}-12-(0[1-9]|[12]\d|3[01])$/.test(routeStore.state.profile.examDate));
  assert.equal(new Date(routeStore.state.profile.examDate + 'T12:00:00').getDay(), 6, '默认考试日期应为周六');
});


test('routes: POST /listening/submit 判分', async () => {
  const res = await callJson(handler, 'POST', '/listening/submit', {
    id: 'l-test',
    answers: { 'l-test-q1': 'B', 'l-test-q2': 'C', 'l-test-q3': 'D', 'l-test-q4': 'A' },
    seconds: 240,
  });
  assert.equal(res.status, 200);
  assert.equal(res.json.data.total, 4);
  assert.equal(res.json.data.correct, 4);
  assert.equal(res.json.data.score, 100);
  assert.equal(res.json.data.record.bestCorrect, 4);
  assert.equal(res.json.data.record.lastSeconds, undefined, '听力记录不含 lastSeconds');
  assert.equal(routeStore.state.practice.listening['l-test'].bestCorrect, 4);
});

test('routes: 真题记录写入 realPractice 并生成统计与活动', async () => {
  const dir = tmpDir('real-practice');
  const st = createStore(dir);
  const ws = makeWebServer();
  const dispose = registerRoutes({ webServer: ws, store: st, words: fakeWords, content: fakeContent, srs, ai: () => null, dataDir: dir });
  const localHandler = ws.registered[0]?.handler;
  try {
    const reading = await callJson(localHandler, 'POST', '/real-reading/record', { id: 'rc-test', kind: 'careful', score: 56.8, maxScore: 71, correct: 4, total: 5, seconds: 540 });
    assert.equal(reading.status, 200);
    assert.equal(st.state.realPractice.reading['rc-test'].attempts, 1);
    assert.equal(st.state.realPractice.reading['rc-test'].best, 56.8);
    assert.equal(st.state.realPractice.reading['rc-test'].maxScore, 71);
    const again = await callJson(localHandler, 'POST', '/real-reading/record', { id: 'rc-test', kind: 'careful', score: 42.6, maxScore: 71, correct: 3, total: 5, seconds: 300 });
    assert.equal(again.json.data.record.attempts, 2);
    assert.equal(again.json.data.record.best, 56.8, 'best keeps the higher score');

    const listening = await callJson(localHandler, 'POST', '/real-listening/record', { id: '2024_06_1', score: 210.5, correct: 21, total: 25, seconds: 1800 });
    assert.equal(listening.status, 200);
    assert.equal(st.state.realPractice.listening['2024_06_1'].best, 210.5);

    const shadowing = await callJson(localHandler, 'POST', '/shadowing/progress', { scriptId: 'stocks-gambling-v3', add: ['sec-1-s1', 'sec-1-s2'], seconds: 60 });
    assert.equal(shadowing.status, 200);
    assert.equal(shadowing.json.data.added, 2);
    const repeat = await callJson(localHandler, 'POST', '/shadowing/progress', { scriptId: 'stocks-gambling-v3', add: ['sec-1-s1'], seconds: 0 });
    assert.equal(repeat.json.data.added, 0, 'duplicate sentences are ignored');

    const intensive = await callJson(localHandler, 'POST', '/real-reading/intensive', { id: 'rc-test', words: ['abandon', 'context'], seconds: 600 });
    assert.equal(intensive.status, 200);
    assert.ok(st.state.realPractice.intensiveRead['rc-test'].words.abandon);

    const day = st.state.days[st.today()];
    assert.ok(day.minutes > 0, 'minutes should be aggregated');
    assert.equal(day.reading, 2);
    assert.equal(day.listening, 1);
    assert.equal(day.shadowing, 2);
    assert.ok(st.state.activity.some((item) => item.kind === 'reading'));
    assert.ok(st.state.activity.some((item) => item.kind === 'shadowing'));

    const boot = await callJson(localHandler, 'GET', '/bootstrap');
    assert.equal(boot.json.data.realPractice.reading['rc-test'].attempts, 2);

    const migrated = await callJson(localHandler, 'POST', '/real-practice/migrate', {
      reading: { 'rm-legacy': { best: 71, attempts: 1, total: 10, kind: 'matching' } },
      listening: { '2019_06_1': { score: 180, correct: 18, total: 25, attempts: 1, at: new Date().toISOString() } },
      shadowing: { legacy: { done: ['a', 'b'] } },
      intensiveRead: { 'rz-legacy': { readAt: new Date().toISOString(), words: { test: { at: new Date().toISOString(), context: 'ctx' } } } },
    });
    assert.equal(migrated.status, 200);
    assert.equal(migrated.json.data.migrated, true);
    assert.equal(st.state.realPractice.reading['rm-legacy'].best, 71);
    assert.equal(st.state.realPractice.listening['2019_06_1'].best, 180);
    assert.deepEqual(st.state.realPractice.shadowing.legacy.done.sort(), ['a', 'b']);
    assert.equal(st.state.realPractice.intensiveRead['rz-legacy'].words.test.context, 'ctx');
    const second = await callJson(localHandler, 'POST', '/real-practice/migrate', { reading: {} });
    assert.equal(second.json.data.already, true, 'migration is one-shot');
  } finally {
    dispose();
  }
});

test('routes: cloze/matching 单组练习用序号 1..10 判分', async () => {
  const clozeAnswers = Object.fromEntries('ABCDEFGHIJ'.split('').map((letter, index) => [String(index + 1), letter]));
  const cloze = await callJson(handler, 'POST', '/reading/submit', { id: 'rz-test', answers: clozeAnswers, seconds: 120 });
  assert.equal(cloze.status, 200);
  assert.equal(cloze.json.data.total, 10);
  assert.equal(cloze.json.data.correct, 10);
  assert.equal(cloze.json.data.details[0].qid, '1');
  assert.equal(cloze.json.data.details[0].answer, 'A');
  const matching = await callJson(handler, 'POST', '/reading/submit', { id: 'rm-test', answers: clozeAnswers, seconds: 300 });
  assert.equal(matching.status, 200);
  assert.equal(matching.json.data.correct, 10);
  assert.equal(matching.json.data.details[9].qid, '10');
  assert.equal(matching.json.data.details[9].your, 'J');
});

test('routes: writing/translation submit 无 AI 时 feedback=null + 本地统计', async () => {
  const essay = 'Testing is very important for students. It helps them learn new knowledge and find their weaknesses. We should test ourselves often.';
  const writing = await callJson(handler, 'POST', '/writing/submit', { id: 'w-test', text: essay, seconds: 900 });
  assert.equal(writing.status, 200);
  assert.equal(writing.json.data.feedback, null);
  assert.equal(writing.json.data.ai, false);
  assert.equal(typeof writing.json.data.local.words, 'number');
  assert.equal(writing.json.data.local.words, essay.split(/\s+/).length);
  assert.equal(writing.json.data.local.chars, essay.length);
  assert.ok(writing.json.data.local.sentences >= 2);
  assert.equal(writing.json.data.record.lastText, essay);
  assert.ok(routeStore.state.practice.writing['w-test']);

  const cn = '中国茶文化历史悠久，深受人们喜爱。';
  const translation = await callJson(handler, 'POST', '/translation/submit', { id: 't-test', text: 'Chinese tea culture has a long history.', seconds: 1200 });
  assert.equal(translation.status, 200);
  assert.equal(translation.json.data.feedback, null);
  assert.equal(translation.json.data.ai, false);
  assert.equal(translation.json.data.local.words, 7);
  assert.equal(typeof translation.json.data.local.chars, 'number');
  assert.ok(cn.length > 0);
});

test('routes: 混合模考 cloze/matching wire key 约定（passageId:n）', async () => {
  const start = await callJson(handler, 'POST', '/exam/start', { paperId: 'exam-mix' });
  assert.equal(start.status, 200);
  const sections = start.json.data.sections;
  assert.equal(sections.reading.careful.length, 0);
  assert.equal(sections.reading.cloze.length, 1);
  assert.equal(sections.reading.matching.length, 1);
  assert.deepEqual(sections.reading.cloze[0].blanks[0], { n: 1 }, '卷面 cloze 只保留空号');
  assert.equal(sections.reading.matching[0].statements[0].answer, undefined, '卷面不下发匹配答案');
  const reading = {};
  for (const letter of 'ABCDEFGHIJ') {
    reading[`rz-test:${'ABCDEFGHIJ'.indexOf(letter) + 1}`] = letter;
    reading[`rm-test:${'ABCDEFGHIJ'.indexOf(letter) + 1}`] = letter;
  }
  const submit = await callJson(handler, 'POST', '/exam/submit', { paperId: 'exam-mix', answers: { reading, listening: {}, writingText: 'A short essay about tests. '.repeat(8), translationText: 'Chinese tea culture has a long history. '.repeat(6) }, seconds: 900 });
  assert.equal(submit.status, 200);
  assert.equal(submit.json.data.sections.reading, 20);
  assert.equal(submit.json.data.details.reading.length, 20);
  const qids = submit.json.data.details.reading.map((detail) => detail.qid);
  assert.ok(qids.includes('rz-test:1'));
  assert.ok(qids.includes('rm-test:10'));
});

// ============================================================
// 5b. routes with AI
// ============================================================

const aiStoreDir = tmpDir('routes-ai');
const aiStore = createStore(aiStoreDir);
const aiWebServer = makeWebServer();
const wordDetailPayload = {
  meaning: 'v. 放弃',
  usage: 'abandon sth / abandon doing sth',
  examples: [{ en: 'He abandoned the plan.', cn: '他放弃了计划。' }],
  collocations: ['abandon hope'],
  mnemonic: 'a+band+on',
};
const writingFeedbackPayload = {
  score: 11,
  dimensions: { content: 12, organization: 11, language: 10 },
  errors: [{ original: 'He go', corrected: 'He goes', reason: '主谓一致' }],
  upgrades: [],
  highlights: ['结构清晰'],
  summary: '整体不错。',
  nextSteps: ['注意主谓一致'],
};
const aiLlm = makeFakeLlm([JSON.stringify(wordDetailPayload), JSON.stringify(writingFeedbackPayload), JSON.stringify(writingFeedbackPayload)]);
const aiModule = createAi({ llm: aiLlm, agentDefaultModel: { currentSelection: () => ({ provider: 'deepseek', model: 'deepseek-chat' }) } });
const disposeAiRoutes = registerRoutes({
  webServer: aiWebServer,
  store: aiStore,
  words: fakeWords,
  content: makeFakeContent(),
  srs,
  ai: () => aiModule,
  dataDir: aiStoreDir,
});
const aiHandler = aiWebServer.registered[0]?.handler;

test('routes(AI): bootstrap 报告 AI 可用，/ai/word 返回讲解', async () => {
  const boot = await callJson(aiHandler, 'GET', '/bootstrap');
  assert.equal(boot.json.data.ai.available, true);
  assert.equal(boot.json.data.ai.model, 'deepseek/deepseek-chat');
  const word = await callJson(aiHandler, 'POST', '/ai/word', { word: 'abandon', context: 'They abandon it.' });
  assert.equal(word.status, 200);
  assert.equal(word.json.data.meaning, 'v. 放弃');
  assert.equal(word.json.data.examples[0].en, 'He abandoned the plan.');
  assert.equal(aiLlm.calls.length, 1);
});

test('routes(AI): writing/submit 返回 AI 批改 + 记录 + /ai/grade', async () => {
  const essay = 'Testing is important. He go to school every day. We should learn from tests. '.repeat(5);
  const writing = await callJson(aiHandler, 'POST', '/writing/submit', { id: 'w-test', text: essay, seconds: 900 });
  assert.equal(writing.status, 200);
  assert.equal(writing.json.data.ai, true);
  assert.equal(writing.json.data.feedback.score, 11);
  assert.equal(writing.json.data.feedback.band, 'B');
  assert.equal(writing.json.data.feedback.errors[0].corrected, 'He goes');
  assert.equal(writing.json.data.record.lastScore, 11);
  assert.equal(writing.json.data.record.band, 'B');
  assert.equal(aiStore.state.practice.writing['w-test'].lastScore, 11);
  const graded = await callJson(aiHandler, 'POST', '/ai/grade', { kind: 'writing', text: essay });
  assert.equal(graded.status, 200);
  assert.equal(graded.json.data.band, 'B');
  assert.equal(aiLlm.calls.length, 3);
});

test('routes(AI): /ai/grade 缺文本 400；注销后清理', async () => {
  const bad = await callJson(aiHandler, 'POST', '/ai/grade', { kind: 'writing' });
  assert.equal(bad.status, 400);
  assert.equal(bad.json.error.code, 'BAD_REQUEST');
  const badKind = await callJson(aiHandler, 'POST', '/ai/grade', { kind: 'listening', text: 'x' });
  assert.equal(badKind.status, 400);
  disposeAiRoutes();
  assert.equal(aiWebServer.registered.length, 0);
});

// ============================================================
// 6. tools
// ============================================================

const toolsDir = tmpDir('tools');
const toolsStore = createStore(toolsDir);
const toolContent = makeFakeContent();
const toolRegistry = {
  definitions: [],
  register(definition) {
    toolRegistry.definitions.push(definition);
    return () => {
      const index = toolRegistry.definitions.indexOf(definition);
      if (index !== -1) toolRegistry.definitions.splice(index, 1);
    };
  },
};
const disposeTools = registerTools({ tools: toolRegistry, store: toolsStore, words: fakeWords, content: toolContent, srs, ai: () => null });

function toolByName(name) {
  return toolRegistry.definitions.find((definition) => definition.name === name);
}

test('tools: 注册 5 个 english_* 工具且 schema 可 JSON 序列化', () => {
  assert.equal(typeof disposeTools, 'function');
  const names = toolRegistry.definitions.map((definition) => definition.name).sort();
  assert.deepEqual(names, ['english_lookup', 'english_practice', 'english_progress', 'english_review_due', 'english_vocab_add']);
  for (const definition of toolRegistry.definitions) {
    assert.equal(typeof definition.description, 'string');
    assert.ok(definition.description.length > 10);
    assert.doesNotThrow(() => JSON.stringify(definition.parameters));
    assert.doesNotThrow(() => JSON.stringify(definition.output.schema));
    assert.equal(definition.parameters.type, 'object');
    assert.equal(typeof definition.output.render, 'function');
    assert.equal(typeof definition.execute, 'function');
  }
});

test('tools: english_lookup 正常返回 + render 非空', async () => {
  const definition = toolByName('english_lookup');
  const value = await definition.execute({ word: 'abandon', context: 'They abandon it.' });
  assert.equal(value.word, 'abandon');
  assert.equal(value.inBook, false);
  assert.equal(value.aiAvailable, false);
  assert.deepEqual(value.examples, []);
  assert.ok(value.tags.includes('cet6'));
  assert.deepEqual(JSON.parse(JSON.stringify(value)), value, '输出必须是 lossless JSON');
  const blocks = definition.output.render({ word: 'abandon' }, value);
  assert.ok(Array.isArray(blocks) && blocks.length > 0);
  assert.equal(blocks[0].type, 'text');
  assert.ok(blocks[0].text.includes('abandon'));
  await assert.rejects(() => definition.execute({ word: 'zzzz' }), /未收录/);
});

test('tools: english_vocab_add 幂等并报 totalWords', async () => {
  const definition = toolByName('english_vocab_add');
  const first = await definition.execute({ word: 'abandon', context: 'They abandon it.', translation: '放弃' });
  assert.equal(first.created, true);
  assert.ok(first.due);
  assert.ok(first.totalWords >= 1);
  const second = await definition.execute({ word: 'abandon' });
  assert.equal(second.created, false);
  await toolsStore.save();
  assert.ok(toolsStore.state.words.abandon);
  const blocks = definition.output.render({}, first);
  assert.ok(blocks[0].text.includes('生词本'));
});

test('tools: english_review_due / english_progress 返回结构与渲染', async () => {
  const due = toolByName('english_review_due');
  const dueValue = await due.execute({ limit: 5 });
  assert.ok(typeof dueValue.dueCount === 'number');
  assert.ok(Array.isArray(dueValue.items));
  assert.ok(Array.isArray(dueValue.newItems));
  assert.ok(dueValue.newItems.some((item) => item.word === 'abandon'));
  assert.deepEqual(JSON.parse(JSON.stringify(dueValue)), dueValue);
  assert.ok(due.output.render({}, dueValue)[0].text.length > 0);

  const progress = toolByName('english_progress');
  const progressValue = await progress.execute({});
  assert.ok(typeof progressValue.totalWords === 'number');
  assert.ok(typeof progressValue.streak.current === 'number');
  assert.equal(typeof progressValue.exam.daysLeft, 'number');
  assert.ok(Array.isArray(progressValue.recentActivity));
  assert.deepEqual(JSON.parse(JSON.stringify(progressValue)), progressValue);
  assert.ok(progress.output.render({}, progressValue)[0].text.length > 0);
});

test('tools: english_practice 返回练习且不含答案', async () => {
  const definition = toolByName('english_practice');
  const value = await definition.execute({ kind: 'reading', subtype: 'careful' });
  assert.equal(value.kind, 'reading');
  assert.equal(value.id, 'rc-test');
  assert.equal(value.questions.length, 5);
  assert.equal(value.questions[0].options.length, 4);
  assert.equal(value.questions[0].answer, undefined);
  assert.ok(value.material.includes('First paragraph'));
  assert.deepEqual(JSON.parse(JSON.stringify(value)), value);
  const blocks = definition.output.render({ kind: 'reading' }, value);
  assert.ok(blocks[0].text.includes('2024.06'));

  const cloze = await definition.execute({ kind: 'reading', id: 'rz-test' });
  assert.equal(cloze.questions.length, 2);
  assert.ok(cloze.material.includes('(1)____'));

  await assert.rejects(() => definition.execute({ kind: 'math' }), /kind 必须是/);
  await assert.rejects(() => definition.execute({ kind: 'writing' }), /已下线/);

  const listening = await definition.execute({ kind: 'listening' });
  assert.equal(listening.kind, 'listening');
  assert.equal(listening.questions.length, 4);
  assert.equal(listening.audio, 'cet6_2024_06_1.mp3');
  assert.equal(JSON.stringify(listening).includes('answers'), false);

  const shadowing = await definition.execute({ kind: 'shadowing' });
  assert.equal(shadowing.kind, 'shadowing');
  assert.ok(shadowing.material.includes('Good morning'));
  assert.ok(shadowing.material.includes('大家早上好'));
});

// ============================================================
// 收尾
// ============================================================

test('routes/tools: 注销后注册表清空', () => {
  disposeRoutes();
  assert.equal(webServer.registered.length, 0);
  disposeTools();
  assert.equal(toolRegistry.definitions.length, 0);
});

try {
  await run();
} finally {
  cleanup(storeDir);
  cleanup(routeStoreDir);
  cleanup(toolsDir);
  cleanup(aiStoreDir);
}
