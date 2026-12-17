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

import { createStore, splitShadowingSentences, ymd } from '../lib/store.js';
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
  assert.deepEqual(store.state.realPractice, { reading: {}, listening: {}, shadowing: {}, intensiveRead: {}, migratedAt: null });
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

test('store: 双轨 profile 默认值与归一化边界', () => {
  assert.equal(store.state.profile.examTrack, 'cet6');
  assert.equal(store.state.profile.ieltsTargetBand, 6.5);
  assert.equal(store.state.profile.ieltsExamDate, null);
  assert.equal(store.state.profile.skipBasicWords, false);

  const dir = tmpDir('profile-track');
  const local = createStore(dir);
  local.importJson({
    version: 1,
    profile: {
      examDate: '2026-12-12',
      examTrack: 'ielts',
      ieltsTargetBand: 6.7,
      ieltsExamDate: '2027-03-06',
      skipBasicWords: true,
    },
  });
  assert.equal(local.state.profile.examTrack, 'ielts');
  assert.equal(local.state.profile.ieltsTargetBand, 6.5, '目标分应四舍五入到 0.5 步长');
  assert.equal(local.state.profile.ieltsExamDate, '2027-03-06');
  assert.equal(local.state.profile.skipBasicWords, true);

  local.importJson({
    version: 1,
    profile: {
      examDate: '2026-12-12',
      examTrack: 'toefl',
      ieltsTargetBand: 9.9,
      ieltsExamDate: '2026-02-30',
      skipBasicWords: 'yes',
    },
  });
  assert.equal(local.state.profile.examTrack, 'cet6', '非法轨道回退六级');
  assert.equal(local.state.profile.ieltsTargetBand, 9, '目标分上限 9');
  assert.equal(local.state.profile.ieltsExamDate, null, '滚动日期视为非法');
  assert.equal(local.state.profile.skipBasicWords, false, '非布尔值回退 false');

  local.importJson({ version: 1, profile: { examDate: 'not-a-date', examTrack: 'both' } });
  assert.ok(/^\d{4}-12-\d{2}$/.test(local.state.profile.examDate), '非法考试日期回退默认值');
  assert.equal(local.state.profile.examTrack, 'both');
  cleanup(dir);
});

test('store: reset(keepProfile) 保留双轨设置', () => {
  const dir = tmpDir('reset-track');
  const local = createStore(dir);
  local.state.profile.examTrack = 'both';
  local.state.profile.ieltsTargetBand = 7;
  local.state.profile.ieltsExamDate = '2027-05-15';
  local.state.profile.skipBasicWords = true;
  local.reset({ keepProfile: true });
  assert.equal(local.state.profile.examTrack, 'both');
  assert.equal(local.state.profile.ieltsTargetBand, 7);
  assert.equal(local.state.profile.ieltsExamDate, '2027-05-15');
  assert.equal(local.state.profile.skipBasicWords, true);
  local.reset({ keepProfile: false });
  assert.equal(local.state.profile.examTrack, 'cet6');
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

test('srs: stats.exam 暴露备考轨道与雅思倒计时', () => {
  const NOW = new Date(2026, 0, 15, 12, 0, 0);
  const base = {
    profile: {
      examDate: '2026-06-13',
      ieltsExamDate: '2026-03-01',
      ieltsTargetBand: 6.5,
      targetScore: 520,
    },
    days: {},
    streak: {},
    words: {},
  };
  const cet = srs.stats({ ...base, profile: { ...base.profile, examTrack: 'cet6' } }, NOW);
  assert.equal(cet.exam.track, 'cet6');
  assert.equal(cet.exam.ielts.date, '2026-03-01');
  assert.equal(cet.exam.ielts.daysLeft, 45, '1/15 → 3/1 应为 45 天');
  assert.equal(cet.exam.ielts.targetBand, 6.5);

  const both = srs.stats({ ...base, profile: { ...base.profile, examTrack: 'both', ieltsTargetBand: 7.3 } }, NOW);
  assert.equal(both.exam.track, 'both');
  assert.equal(both.exam.ielts.targetBand, 7.5, '目标分按 0.5 步长归一');

  const noDate = srs.stats({ ...base, profile: { ...base.profile, examTrack: 'ielts', ieltsExamDate: null } }, NOW);
  assert.equal(noDate.exam.track, 'ielts');
  assert.equal(noDate.exam.ielts.date, null);
  assert.equal(noDate.exam.ielts.daysLeft, null, '未设置雅思日期时倒计时为 null');

  const legacy = srs.stats({ ...base, profile: { examDate: '2026-06-13' } }, NOW);
  assert.equal(legacy.exam.track, 'cet6', '旧 state 缺 examTrack 时按六级');
  assert.equal(legacy.exam.ielts.date, null);
});

test('srs: accuracy7d 优先使用 days 的真实复习计数', () => {
  const NOW = new Date(2026, 11, 16, 12, 0, 0);
  const today = ymd(NOW);
  const yesterday = ymd(new Date(2026, 11, 15, 12, 0, 0));
  const at = (offsetMs = 0) => new Date(NOW.getTime() + offsetMs).toISOString();
  const state = {
    profile: { examDate: '2099-12-19' },
    // 真实计数：今天 3 过 1 挂、昨天 1 过 0 挂 → 4/5 = 0.8；卡片口径故意给 0 通过。
    days: {
      [today]: { reviews: 4, reviewPass: 3, reviewFail: 1, minutes: 10 },
      [yesterday]: { reviews: 1, reviewPass: 1, reviewFail: 0, minutes: 3 },
    },
    streak: { current: 2, best: 4, lastActiveDate: today },
    words: {
      a: { word: 'a', addedAt: at(), srs: { state: 'review', due: at(), interval: 3, ease: 2.5, reps: 5, lapses: 3, lastReviewedAt: at(-3600_000), lastGrade: 'again' } },
    },
  };
  const stats = srs.stats(state, NOW);
  assert.equal(stats.accuracy7d, 0.8, '4 次通过 / 5 次复习');

  // 只有卡片记录（旧 state）时回退到卡片口径。
  const legacy = srs.stats({ ...state, days: { [today]: { reviews: 2, minutes: 5 } } }, NOW);
  assert.equal(legacy.accuracy7d, 0, '卡片 lastGrade=again 时旧口径为 0');
});

test('store: bump(review, pass) 写每日 reviewPass/reviewFail', () => {
  const dir = tmpDir('accuracy-days');
  const local = createStore(dir);
  local.bump('review', 1, 0, { pass: true });
  local.bump('review', 2, 0, { pass: false });
  const today = local.state.days[ymd(new Date())];
  assert.equal(today.reviews, 3);
  assert.equal(today.reviewPass, 1);
  assert.equal(today.reviewFail, 2);
  local.bump('newWords', 1, 0, { pass: true });
  assert.equal(local.state.days[ymd(new Date())].reviewPass, 1, '非 review kind 不受 pass 影响');
  cleanup(dir);
});

// ============================================================
// 3. content（真实 data/ + 容错）
// ============================================================

test('content: 缺失/损坏文件时容错不抛异常', () => {
  const dir = tmpDir('content-bad');
  fs.writeFileSync(path.join(dir, 'real-reading.json'), '{ broken json');
  const tolerant = createContent(dir);
  const summary = tolerant.summary();
  assert.equal(summary.readingPapers, 0);
  assert.equal(summary.listeningPapers, 0);
  assert.equal(tolerant.realReading(), null);
  assert.equal(tolerant.shadowing(), null);
  const result = tolerant.validate();
  assert.equal(result.ok, false);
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
  assert.ok(summary.readingPapers >= 10);
  assert.ok(summary.readingSections >= 60);
  assert.ok(summary.listeningPapers >= 20);
  assert.ok(summary.shadowingSentences >= 100);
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
  assert.equal(feedback.scale, 'cet6');
  assert.equal(feedback.total, 10);
  assert.equal(feedback.max, 15);
  assert.equal(feedback.grade, 'B');
  assert.equal(feedback.criteria.content, 11);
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
  assert.equal(feedback.total, 15, 'score 必须 clamp 到 0-15');
  assert.equal(feedback.grade, 'A');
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

test('ai: 雅思写作四维评分、0.5 步长与 bandGap 推导', async () => {
  const payload = {
    criteria: { TR: 6, CC: 6.5, LR: 5.7, GRA: 6.2 },
    bandGap: { toTarget: ['词汇重复度高：good 出现 6 次', '例子不具体'], toNext: ['把简单句升级为从句'] },
    errors: [{ original: 'peoples', corrected: 'people', reason: 'people 本身是复数', criterion: 'LR' }],
    upgrades: [{ before: 'a lot of', after: 'a considerable number of', why: '更正式', targetBand: '7.0' }],
    highlights: ['观点明确'],
    summary: '总分 6.0，词汇是短板。',
    nextSteps: ['练习数据描述句型'],
  };
  const llm = makeFakeLlm([JSON.stringify(payload)]);
  const ai = createAi({ llm, agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm' }) } });
  const feedback = await ai.gradeWriting({
    mode: 'ielts',
    taskType: 'task2',
    prompt: 'Some people think...',
    promptCn: '有人认为……',
    essay: 'Nowadays, a lot of people think good. peoples ...',
    targetBand: 6.5,
  });
  assert.equal(feedback.scale, 'ielts');
  assert.equal(feedback.mode, 'ielts');
  assert.equal(feedback.taskType, 'task2');
  assert.equal(feedback.max, 9);
  assert.equal(feedback.grade, null);
  assert.equal(feedback.criteria.TR, 6);
  assert.equal(feedback.criteria.CC, 6.5);
  assert.equal(feedback.criteria.LR, 5.5, '5.7 应吸附到 0.5 步长 5.5');
  assert.equal(feedback.criteria.GRA, 6);
  assert.equal(feedback.total, 6, '四维均值 6.0');
  assert.equal(feedback.bandGap.target, 6.5);
  assert.equal(feedback.bandGap.next, 6.5);
  assert.equal(feedback.bandGap.toTarget.length, 2);
  assert.equal(feedback.errors[0].criterion, 'LR');
  assert.equal(feedback.upgrades[0].targetBand, '7.0');
  assert.equal(feedback.wordCount > 0, true);

  // 雅思总分按「四维均值 → 最近 0.5」推导：6.25 → 6.5，6.75 → 7.0。
  assert.equal(ai._internals.ieltsOverall({ TR: 6, CC: 6, LR: 6.5, GRA: 6.5 }, ['TR', 'CC', 'LR', 'GRA']), 6.5);
  assert.equal(ai._internals.ieltsOverall({ TR: 6.5, CC: 7, LR: 7, GRA: 7 }, ['TR', 'CC', 'LR', 'GRA']), 7);
  assert.equal(ai._internals.clampBand(6.7), 6.5);
  assert.equal(ai._internals.clampBand(9.8), 9);
});

test('ai: 雅思口语四维、地道改写与 Part 3 追问', async () => {
  const payload = {
    criteria: { FC: 6, LR: 5.5, GRA: 6, P: 6.5 },
    errors: [{ original: 'I very like it', corrected: 'I really like it', reason: '副词位置' }],
    nativeRewrite: [{ original: 'My hometown is very beautiful.', improved: 'My hometown has a lot going for it.', why: '更口语化' }],
    followUps: ['What makes a city livable?'],
    summary: '流利度尚可，词汇偏简单。',
    nextSteps: ['练习 Part 3 观点展开'],
  };
  const llm = makeFakeLlm([JSON.stringify(payload)]);
  const ai = createAi({ llm, agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm' }) } });
  const feedback = await ai.gradeSpeaking({
    mode: 'ielts',
    part: 'part2',
    prompt: 'Describe your hometown.',
    transcript: 'My hometown is very beautiful. I very like it.',
    durationSec: 95,
  });
  assert.equal(feedback.scale, 'ielts');
  assert.equal(feedback.part, 'part2');
  assert.equal(feedback.max, 9);
  assert.equal(feedback.total, 6);
  assert.equal(feedback.criteria.FC, 6);
  assert.equal(feedback.criteria.P, 6.5);
  assert.equal(feedback.nativeRewrite.length, 1);
  assert.equal(feedback.followUps.length, 1);
  assert.equal(feedback.errors[0].corrected, 'I really like it');
  assert.ok(feedback.transcript.includes('hometown'));
});

test('ai: 六级口语保持 15 分制四维；缺字段时按 0 处理', async () => {
  const payload = {
    score: 9,
    fluency: 9,
    pronunciation: 8.5,
    vocabulary: 9.5,
    grammar: 9,
    transcript: 'I like reading.',
    errors: [],
    summary: 's',
    nextSteps: [],
  };
  const llm = makeFakeLlm([JSON.stringify(payload)]);
  const ai = createAi({ llm, agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm' }) } });
  const feedback = await ai.gradeSpeaking({ mode: 'cet6', prompt: 'Talk about reading.', transcript: 'I like reading.' });
  assert.equal(feedback.scale, 'cet6');
  assert.equal(feedback.part, 'cet');
  assert.equal(feedback.total, 9);
  assert.equal(feedback.max, 15);
  assert.equal(feedback.grade, 'C');
  assert.equal(feedback.criteria.pronunciation, 8.5);
  assert.deepEqual(feedback.nativeRewrite, []);

  const sparseLlm = makeFakeLlm([JSON.stringify({ summary: '缺字段也要安全' })]);
  const sparseAi = createAi({ llm: sparseLlm, agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm' }) } });
  const sparse = await sparseAi.gradeSpeaking({ mode: 'cet6', prompt: 'x', transcript: 'y' });
  assert.equal(sparse.total, 0, '缺 score 时按 0 处理');
  assert.equal(sparse.criteria.fluency, 0);
  assert.equal(sparse.grade, 'D');
  assert.equal(sparse.transcript, 'y', '模型没给 transcript 时回退到入参');
});

test('ai: wordDetail 返回同义替换与考点，explainSentences 返回 paraphraseMap', async () => {
  const word = {
    meaning: 'v. 放弃',
    usage: 'abandon 后接名词或动名词',
    examples: [{ en: 'He abandoned the plan.', cn: '他放弃了计划。' }],
    collocations: ['abandon hope'],
    mnemonic: 'a+band+on',
    paraphrases: [
      { term: 'give up', register: '口语', usage: '最通用的替换', example: 'He gave up the plan.' },
      { term: 'forsake', register: '正式', usage: '书面语，含道义意味', example: 'They forsook their allies.' },
    ],
    examTip: '六级阅读里 abandon 常考「放弃计划/主张」，雅思写作可替换 give up。',
  };
  const explain = {
    translation: '你好世界。',
    points: [{ sentence: 'Hello world.', analysis: '主谓结构', grammar: ['简单句'] }],
    keyWords: [{ word: 'hello', note: '打招呼' }],
    paraphraseMap: [{ phrase: 'be attributed to', meaning: '归因于', usage: '阅读因果定位', tip: '替换 because of' }],
  };
  const llm = makeFakeLlm([JSON.stringify(word), JSON.stringify(explain)]);
  const ai = createAi({ llm, agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm' }) } });
  const detail = await ai.wordDetail({ word: 'abandon' });
  assert.equal(detail.paraphrases.length, 2);
  assert.equal(detail.paraphrases[0].term, 'give up');
  assert.ok(detail.examTip.includes('六级'));
  const explained = await ai.explainSentences({ text: 'Hello world.' });
  assert.equal(explained.paraphraseMap.length, 1);
  assert.equal(explained.paraphraseMap[0].phrase, 'be attributed to');
  assert.equal(explained.paraphraseMap[0].tip, '替换 because of');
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
  assert.deepEqual(data.words.counts, { cet4: 1, cet6: 2, ielts: 0, both: 0 });
  assert.equal(data.ai.available, false);
  assert.equal(data.ai.model, '');
  assert.equal(data.today, dayKey(0));
  assert.ok(Array.isArray(data.tabs));
  assert.ok(data.stats && typeof data.stats.totalWords === 'number');
  assert.equal(data.realSummary.readingPapers, 1);
  assert.equal(data.realSummary.listeningPapers, 1);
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
  assert.equal(res.json.data.background, true);
});

test('routes: 真题数据按需返回并支持 ETag 304', async () => {
  const first = await callJson(handler, 'GET', '/data/real-reading');
  assert.equal(first.status, 200);
  assert.ok(first.headers.etag, 'data response should carry an ETag');
  assert.equal(first.json.ok, true);
  assert.ok(first.json.data.papers.length >= 1);
  const req = makeReq('GET', '/english-coach/api/data/real-reading');
  req.headers['if-none-match'] = first.headers.etag;
  const res = makeRes();
  await handler(req, res);
  assert.equal(res.statusCode, 304);
  assert.equal(res.body, '');
  const manifest = await callJson(handler, 'GET', '/data/listening-answers');
  assert.equal(manifest.status, 200);
  assert.equal(typeof manifest.json.data, 'object');
  const missing = await callJson(handler, 'GET', '/data/nope');
  assert.equal(missing.status, 404);
  assert.equal(missing.json.error.code, 'NOT_FOUND');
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

test('words: 按备考轨道给出候选（雅思 / 双轨交集优先）', () => {
  const realPath = path.join(DATA_DIR, 'words.json');
  if (!fs.existsSync(realPath)) {
    console.log('    (skip: data/words.json missing)');
    return;
  }
  const realWords = loadWords(realPath);
  assert.ok(realWords.counts.ielts > 4000, `ielts 词数异常：${realWords.counts.ielts}`);
  assert.ok(realWords.counts.both > 2500, `交集词数异常：${realWords.counts.both}`);

  const ieltsPicks = realWords.newCandidates(new Set(), 10, { track: 'ielts' });
  assert.equal(ieltsPicks.length, 10);
  for (const entry of ieltsPicks) {
    assert.ok(entry.tags.includes('ielts'), `${entry.word} 应带 ielts 标签`);
  }

  const bothPicks = realWords.newCandidates(new Set(), 10, { track: 'both' });
  assert.equal(bothPicks.length, 10);
  for (const entry of bothPicks) {
    assert.ok(entry.tags.includes('cet6') || entry.tags.includes('ielts'), `${entry.word} 应属于目标词库`);
  }
  const overlap = bothPicks.filter((entry) => entry.tags.includes('cet6') && entry.tags.includes('ielts'));
  assert.ok(overlap.length >= 3, '双轨模式应优先推荐六级与雅思交集词');

  const cet6Picks = realWords.newCandidates(new Set(), 5, { track: 'cet6' });
  for (const entry of cet6Picks) assert.ok(entry.tags.includes('cet6'));

  // isStudyCandidate 可以被单独调用（供工具/测试复用）。
  const ieltsOnly = [...new Set(ieltsPicks.map((entry) => entry.word))]
    .map((word) => realWords.get(word))
    .find((entry) => entry && entry.tags.includes('ielts') && !entry.tags.includes('cet6'));
  if (ieltsOnly) {
    assert.equal(realWords.isStudyCandidate(ieltsOnly, 'ielts'), true);
    assert.equal(realWords.isStudyCandidate(ieltsOnly, 'cet6'), false);
  }
});

test('words: skipBasic 过滤 zk/gk/cet4 基础词', () => {
  const realPath = path.join(DATA_DIR, 'words.json');
  if (!fs.existsSync(realPath)) {
    console.log('    (skip: data/words.json missing)');
    return;
  }
  const realWords = loadWords(realPath);
  const picks = realWords.newCandidates(new Set(), 20, { track: 'both', skipBasic: true });
  assert.equal(picks.length, 20);
  for (const entry of picks) {
    const basic = entry.tags.filter((tag) => tag === 'zk' || tag === 'gk' || tag === 'cet4');
    assert.equal(basic.length, 0, `${entry.word} 不应带基础词标签：${basic.join(',')}`);
  }
  const countWithBasic = realWords.countNewCandidates(new Set(), { track: 'both' });
  const countWithout = realWords.countNewCandidates(new Set(), { track: 'both', skipBasic: true });
  assert.ok(countWithout < countWithBasic, '排除基础词后候选数应减少');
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

test('routes: /settings 接受双轨字段并对非法值 400', async () => {
  const dir = tmpDir('settings-track');
  const st = createStore(dir);
  const ws = makeWebServer();
  const dispose = registerRoutes({
    webServer: ws, store: st, words: fakeWords, content: fakeContent, srs, ai: () => null, dataDir: dir,
  });
  const h = ws.registered[0]?.handler;
  try {
    const ok = await callJson(h, 'POST', '/settings', {
      profile: { examTrack: 'both', ieltsTargetBand: 6.7, ieltsExamDate: '2027-05-15', skipBasicWords: true },
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.json.data.profile.examTrack, 'both');
    assert.equal(ok.json.data.profile.ieltsTargetBand, 6.5, '目标分应吸附到 0.5 步长');
    assert.equal(ok.json.data.profile.ieltsExamDate, '2027-05-15');
    assert.equal(ok.json.data.profile.skipBasicWords, true);
    assert.equal(st.state.profile.examTrack, 'both', '新字段应写入 store');

    const bootstrap = await callJson(h, 'GET', '/bootstrap');
    assert.equal(bootstrap.json.data.profile.examTrack, 'both');
    assert.equal(bootstrap.json.data.exam.track, 'both');
    assert.equal(bootstrap.json.data.exam.ielts.date, '2027-05-15');
    assert.equal(bootstrap.json.data.exam.ielts.targetBand, 6.5);
    assert.ok(bootstrap.json.data.exam.ielts.daysLeft > 0);

    const cleared = await callJson(h, 'POST', '/settings', { profile: { ieltsExamDate: null } });
    assert.equal(cleared.status, 200);
    assert.equal(cleared.json.data.profile.ieltsExamDate, null);

    const badTrack = await callJson(h, 'POST', '/settings', { profile: { examTrack: 'gre' } });
    assert.equal(badTrack.status, 400);
    assert.equal(badTrack.json.error.code, 'BAD_REQUEST');
    const badBand = await callJson(h, 'POST', '/settings', { profile: { ieltsTargetBand: 9.5 } });
    assert.equal(badBand.status, 400);
    const badDate = await callJson(h, 'POST', '/settings', { profile: { ieltsExamDate: '2026-02-30' } });
    assert.equal(badDate.status, 400);
    const badBool = await callJson(h, 'POST', '/settings', { profile: { skipBasicWords: 'yes' } });
    assert.equal(badBool.status, 400);
  } finally {
    dispose();
    cleanup(dir);
  }
});

test('routes: /review/queue 按备考轨道给出推荐来源', async () => {
  const realPath = path.join(DATA_DIR, 'words.json');
  if (!fs.existsSync(realPath)) {
    console.log('    (skip: data/words.json missing)');
    return;
  }
  const realWords = loadWords(realPath);
  const expected = {
    cet6: 'CET-6 词库推荐',
    ielts: 'IELTS 词库推荐',
    both: '双轨高频词推荐',
  };
  for (const track of ['cet6', 'ielts', 'both']) {
    const dir = tmpDir(`queue-${track}`);
    const st = createStore(dir);
    st.state.profile.examTrack = track;
    st.state.profile.dailyNewWords = 6;
    const ws = makeWebServer();
    const dispose = registerRoutes({
      webServer: ws, store: st, words: realWords, content: fakeContent, srs, ai: () => null, dataDir: dir,
    });
    const h = ws.registered[0]?.handler;
    try {
      const queue = await callJson(h, 'GET', '/review/queue');
      assert.equal(queue.status, 200);
      const suggested = queue.json.data.news.filter((item) => item.suggested === true);
      assert.ok(suggested.length > 0, `${track}: 空生词本应给出推荐`);
      for (const item of suggested) {
        assert.equal(item.source, expected[track], `${track}: 推荐来源标签不符`);
      }
      if (track === 'ielts') {
        for (const item of suggested) assert.ok(item.entry.tags.includes('ielts'));
      } else if (track === 'both') {
        for (const item of suggested) {
          assert.ok(item.entry.tags.includes('cet6') || item.entry.tags.includes('ielts'));
        }
      }
    } finally {
      dispose();
      cleanup(dir);
    }
  }
});

test('routes: /review/grade via=spelling 记录拼写听写活动', async () => {
  const dir = tmpDir('spell-grade');
  const st = createStore(dir);
  st.ensureWord('abandon', { entry: fakeWords.get('abandon'), source: 'lookup' });
  const ws = makeWebServer();
  const dispose = registerRoutes({
    webServer: ws, store: st, words: fakeWords, content: fakeContent, srs, ai: () => null, dataDir: dir,
  });
  const h = ws.registered[0]?.handler;
  try {
    const graded = await callJson(h, 'POST', '/review/grade', { word: 'abandon', grade: 'good', via: 'spelling' });
    assert.equal(graded.status, 200);
    assert.equal(graded.json.data.srs.state, 'review');
    assert.ok(String(st.state.activity.at(-1).label).startsWith('拼写听写'), '拼写模式应写专属活动文案');
    const normal = await callJson(h, 'POST', '/review/grade', { word: 'abandon', grade: 'good' });
    assert.equal(normal.status, 200);
    assert.ok(String(st.state.activity.at(-1).label).startsWith('复习'), '普通复习保持原文案');
  } finally {
    dispose();
    cleanup(dir);
  }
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
const aiLlm = makeFakeLlm([JSON.stringify(wordDetailPayload)]);
const aiModule = createAi({ llm: aiLlm, agentDefaultModel: { currentSelection: () => ({ provider: 'deepseek', model: 'deepseek-chat' }) } });
registerRoutes({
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

test('routes(AI): /ai/writing 双模式批改、写入 output 历史并支持删除', async () => {
  const dir = tmpDir('ai-writing');
  const st = createStore(dir);
  const ieltsPayload = {
    criteria: { TR: 6, CC: 6.5, LR: 5.5, GRA: 6 },
    bandGap: { toTarget: ['词汇重复', '例子空泛'], toNext: ['从句升级'] },
    errors: [{ original: 'peoples', corrected: 'people', reason: 'people 已复数', criterion: 'LR' }],
    upgrades: [{ before: 'a lot of', after: 'a considerable number of', why: '更正式', targetBand: '7.0' }],
    highlights: ['结构清楚'],
    summary: '总分 6.0',
    nextSteps: ['练习数据描述'],
  };
  const cetPayload = {
    score: 11,
    dimensions: { content: 11, organization: 11, language: 10.5 },
    errors: [{ original: 'He go', corrected: 'He goes', reason: '主谓一致' }],
    upgrades: [{ before: 'very important', after: 'of great importance', why: '更正式', targetBand: 'A' }],
    highlights: ['观点明确'],
    summary: '整体不错',
    nextSteps: ['注意时态'],
  };
  const llm = makeFakeLlm([JSON.stringify(ieltsPayload), JSON.stringify(cetPayload)]);
  const ai = createAi({ llm, agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm' }) } });
  const ws = makeWebServer();
  const dispose = registerRoutes({
    webServer: ws, store: st, words: fakeWords, content: makeFakeContent(), srs, ai: () => ai, dataDir: dir,
  });
  const h = ws.registered[0]?.handler;
  try {
    const ielts = await callJson(h, 'POST', '/ai/writing', {
      mode: 'ielts', taskType: 'task2', prompt: 'Some people think...', promptCn: '有人认为……',
      text: 'Nowadays a lot of peoples think good.', targetBand: 6.5, elapsedSec: 1500,
    });
    assert.equal(ielts.status, 200);
    const attempt = ielts.json.data.attempt;
    assert.equal(attempt.kind, 'writing');
    assert.equal(attempt.mode, 'ielts');
    assert.equal(attempt.taskType, 'task2');
    assert.equal(attempt.scores.scale, 'ielts');
    assert.equal(attempt.scores.total, 6);
    assert.equal(attempt.feedback.bandGap.target, 6.5);
    assert.ok(String(attempt.id).startsWith('w-'));
    assert.equal(st.state.output.writing.length, 1);
    assert.equal(st.state.activity.at(-1).kind, 'writing');
    assert.ok(st.state.activity.at(-1).label.includes('IELTS'));

    const cet = await callJson(h, 'POST', '/ai/writing', {
      mode: 'cet6', prompt: 'Write about study.', text: 'I study every day. He go to school.',
    });
    assert.equal(cet.status, 200);
    assert.equal(cet.json.data.attempt.scores.scale, 'cet6');
    assert.equal(cet.json.data.attempt.scores.total, 11);
    assert.equal(cet.json.data.attempt.scores.grade, 'B');
    assert.equal(st.state.output.writing.length, 2);

    const boot = await callJson(h, 'GET', '/bootstrap');
    assert.equal(boot.json.data.outputSummary.writing, 2);
    assert.ok(boot.json.data.outputSummary.lastAt);

    const history = await callJson(h, 'GET', '/output/history?kind=writing');
    assert.equal(history.json.data.total, 2);
    assert.equal(history.json.data.items[0].scores.total, 11, '历史按时间倒序，CET 一条在前');

    const removed = await callJson(h, 'POST', '/output/attempt/delete', { kind: 'writing', id: attempt.id });
    assert.equal(removed.json.data.removed, true);
    assert.equal(st.state.output.writing.length, 1);
    const again = await callJson(h, 'POST', '/output/attempt/delete', { kind: 'writing', id: attempt.id });
    assert.equal(again.json.data.removed, false);
    const badKind = await callJson(h, 'POST', '/output/attempt/delete', { kind: 'reading', id: attempt.id });
    assert.equal(badKind.status, 400);

    const empty = await callJson(h, 'POST', '/ai/writing', { mode: 'ielts', text: '' });
    assert.equal(empty.status, 400);
    assert.equal(empty.json.error.code, 'BAD_REQUEST');
  } finally {
    dispose();
    cleanup(dir);
  }
});

test('routes(AI): /ai/translation 与 /ai/speaking 返回可追溯的批改记录', async () => {
  const dir = tmpDir('ai-output');
  const st = createStore(dir);
  const translationPayload = {
    score: 12,
    errors: [{ original: 'very good', suggested: 'excellent', reason: '用词更精准' }],
    betterPhrases: [{ cn: '提升', en: 'enhance', why: '书面语' }],
    summary: '译文准确',
    nextSteps: ['积累动宾搭配'],
    referenceCompare: '时态处理较好',
  };
  const speakingPayload = {
    criteria: { FC: 6, LR: 5.5, GRA: 6, P: 6.5 },
    errors: [{ original: 'I very like', corrected: 'I really like', reason: '副词位置' }],
    nativeRewrite: [{ original: 'It is very beautiful.', improved: 'It has a lot going for it.', why: '更地道' }],
    followUps: ['What makes a city livable?'],
    summary: '流利度尚可',
    nextSteps: ['练习 Part 3 展开'],
  };
  const llm = makeFakeLlm([JSON.stringify(translationPayload), JSON.stringify(speakingPayload)]);
  const ai = createAi({ llm, agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm' }) } });
  const ws = makeWebServer();
  const dispose = registerRoutes({
    webServer: ws, store: st, words: fakeWords, content: makeFakeContent(), srs, ai: () => ai, dataDir: dir,
  });
  const h = ws.registered[0]?.handler;
  try {
    const translation = await callJson(h, 'POST', '/ai/translation', {
      sourceCn: '这座城市发展迅速。', referenceEn: 'This city develops rapidly.',
      text: 'This city develops very good.', elapsedSec: 1800,
    });
    assert.equal(translation.status, 200);
    const tAttempt = translation.json.data.attempt;
    assert.equal(tAttempt.kind, 'translation');
    assert.equal(tAttempt.scores.scale, 'cet6');
    assert.equal(tAttempt.scores.total, 12);
    assert.equal(tAttempt.scores.grade, 'B');
    assert.equal(tAttempt.feedback.errors[0].suggested, 'excellent');
    assert.ok(String(tAttempt.id).startsWith('t-'));

    const speaking = await callJson(h, 'POST', '/ai/speaking', {
      mode: 'ielts', part: 'part2', prompt: 'Describe your hometown.',
      transcript: 'It is very beautiful. I very like it.', durationSec: 95,
    });
    assert.equal(speaking.status, 200);
    const sAttempt = speaking.json.data.attempt;
    assert.equal(sAttempt.kind, 'speaking');
    assert.equal(sAttempt.mode, 'ielts');
    assert.equal(sAttempt.part, 'part2');
    assert.equal(sAttempt.scores.total, 6);
    assert.equal(sAttempt.feedback.nativeRewrite.length, 1);
    assert.equal(sAttempt.feedback.followUps.length, 1);
    assert.ok(String(sAttempt.id).startsWith('s-'));

    const missing = await callJson(h, 'POST', '/ai/speaking', { mode: 'ielts', transcript: '' });
    assert.equal(missing.status, 400);

    const all = await callJson(h, 'GET', '/output/history');
    assert.equal(all.json.data.counts.translation, 1, 'translation 计数');
    assert.equal(all.json.data.counts.speaking, 1, 'speaking 计数');
    assert.equal(all.json.data.items.length, 2, `合并历史条数：${JSON.stringify(all.json.data.items.map((item) => item.kind))}`);
  } finally {
    dispose();
    cleanup(dir);
  }
});

test('store: output 记录拒绝原型污染键并限制每类条数', () => {
  const dir = tmpDir('output-safe');
  const st = createStore(dir);
  const feedback = JSON.parse('{"__proto__":{"polluted":true},"ok":1,"summary":"s"}');
  const record = st.recordOutput('writing', {
    mode: 'ielts',
    text: 'essay body',
    scores: { scale: 'ielts', total: 6.4, criteria: { TR: 6.24, __proto__: 9, CC: 6.6 } },
    feedback,
  });
  assert.equal(record.scores.total, 6.5, '总分吸附 0.5 步长');
  assert.equal(record.scores.criteria.TR, 6);
  assert.equal(record.scores.criteria.CC, 6.5);
  assert.equal(Object.prototype.polluted, undefined, '原型链不得被污染');
  assert.equal(Object.getOwnPropertyNames(record.feedback).includes('__proto__'), false, '保留键应被丢弃');
  assert.equal(record.feedback.ok, 1, '正常字段保留');
  assert.equal(record.mode, 'ielts');

  for (let i = 0; i < 35; i += 1) {
    st.recordOutput('writing', { text: `essay ${i}` });
  }
  assert.equal(st.state.output.writing.length, 30, '每类最多保留最近 30 条');
  cleanup(dir);
});

test('store: 错题去重覆盖、保留笔记并支持复盘/删除', () => {
  const dir = tmpDir('mistakes');
  const st = createStore(dir);
  const added = st.addMistakes([
    { source: 'reading', paperId: 'p1', paperTitle: '2025.06 第2套', questionId: '26', question: '第 26 空', kind: 'cloze', userAnswer: 'B', correctAnswer: 'A' },
    { source: 'reading', paperId: 'p1', paperTitle: '2025.06 第2套', questionId: '27', question: '第 27 空', kind: 'cloze', userAnswer: 'C', correctAnswer: 'D' },
  ]);
  assert.equal(added, 2);
  assert.equal(st.state.mistakes.length, 2);
  const firstId = st.state.mistakes[0].id;
  assert.ok(String(firstId).startsWith('m-'));

  const updated = st.updateMistake(firstId, { cause: '同义替换未识别', note: '定位句在第二段' });
  assert.equal(updated.cause, '同义替换未识别');
  assert.equal(updated.note, '定位句在第二段');

  // 同题再次答错：更新作答，但保留错因/笔记/复盘状态。
  st.addMistakes([
    { source: 'reading', paperId: 'p1', questionId: '26', question: '第 26 空', userAnswer: 'C', correctAnswer: 'A' },
  ]);
  assert.equal(st.state.mistakes.length, 2, '同题只保留一条');
  const merged = st.state.mistakes.find((item) => item.questionId === '26');
  assert.equal(merged.id, firstId);
  assert.equal(merged.userAnswer, 'C');
  assert.equal(merged.cause, '同义替换未识别');
  assert.equal(merged.note, '定位句在第二段');

  const resolved = st.updateMistake(firstId, { resolved: true });
  assert.equal(resolved.resolved, true);
  assert.ok(resolved.resolvedAt);
  assert.equal(st.updateMistake('m-missing', { note: 'x' }), null, '不存在的错题返回 null');

  // 非法错因归一化为空串；超长笔记截断。
  st.addMistakes([{ source: 'listening', paperId: 'l1', questionId: '3', cause: '心情不好', note: 'x'.repeat(2000) }]);
  const listening = st.state.mistakes.find((item) => item.source === 'listening');
  assert.equal(listening.cause, '');
  assert.equal(listening.note.length, 1000);
  assert.equal(listening.source, 'listening');

  assert.equal(st.deleteMistake(firstId), true);
  assert.equal(st.deleteMistake(firstId), false);
  assert.equal(st.state.mistakes.length, 2);
  cleanup(dir);
});

test('routes: 交卷写入错题、按错因统计与复盘更新', async () => {
  const dir = tmpDir('mistakes-routes');
  const st = createStore(dir);
  const ws = makeWebServer();
  const dispose = registerRoutes({
    webServer: ws, store: st, words: fakeWords, content: makeFakeContent(), srs, ai: () => null, dataDir: dir,
  });
  const h = ws.registered[0]?.handler;
  try {
    const recorded = await callJson(h, 'POST', '/real-reading/record', {
      id: '2025_06_2_cloze',
      kind: 'cloze',
      score: 7.1,
      maxScore: 24.85,
      correct: 2,
      total: 3,
      seconds: 300,
      paperTitle: '2025.06 第2套',
      sectionTitle: '第 2 套 · 选词填空',
      wrong: [
        { key: '26', context: 'The slow progress...', your: 'B', answer: 'A' },
        { key: '27', context: 'Another blank...', your: 'C', answer: 'D' },
      ],
    });
    assert.equal(recorded.status, 200);
    assert.equal(recorded.json.data.mistakes, 2);
    assert.equal(st.state.mistakes.length, 2);
    assert.equal(st.state.mistakes[0].paperTitle, '2025.06 第2套');
    assert.equal(st.state.mistakes[0].correctAnswer, 'A');

    const listed = await callJson(h, 'GET', '/mistakes');
    assert.equal(listed.status, 200);
    assert.equal(listed.json.data.total, 2);
    assert.equal(listed.json.data.stats.open, 2);
    assert.equal(listed.json.data.items[0].source, 'reading');

    const open = await callJson(h, 'GET', '/mistakes?status=open');
    assert.equal(open.json.data.total, 2);
    const resolved = await callJson(h, 'GET', '/mistakes?status=resolved');
    assert.equal(resolved.json.data.total, 0);
    const wrongCause = await callJson(h, 'GET', '/mistakes?cause=粗心');
    assert.equal(wrongCause.json.data.total, 0);

    const id = listed.json.data.items[0].id;
    const updated = await callJson(h, 'POST', '/mistakes/update', { id, cause: '定位偏差', note: '回到第二段定位', resolved: true });
    assert.equal(updated.status, 200);
    assert.equal(updated.json.data.item.cause, '定位偏差');
    assert.equal(updated.json.data.item.resolved, true);
    const badCause = await callJson(h, 'POST', '/mistakes/update', { id, cause: '心情不好' });
    assert.equal(badCause.status, 400);
    const missing = await callJson(h, 'POST', '/mistakes/update', { id: 'm-nope', note: 'x' });
    assert.equal(missing.status, 404);

    const filtered = await callJson(h, 'GET', '/mistakes?cause=' + encodeURIComponent('定位偏差'));
    assert.equal(filtered.json.data.total, 1);
    assert.equal(filtered.json.data.stats.byCause['定位偏差'], 1);
    const resolvedList = await callJson(h, 'GET', '/mistakes?status=resolved');
    assert.equal(resolvedList.json.data.total, 1);

    const deleted = await callJson(h, 'POST', '/mistakes/delete', { id });
    assert.equal(deleted.json.data.removed, true);
    assert.equal(st.state.mistakes.length, 1);

    const listening = await callJson(h, 'POST', '/real-listening/record', {
      id: '2025_06_1',
      score: 30,
      correct: 4,
      total: 5,
      seconds: 600,
      paperTitle: '2025.06 第1套',
      wrong: [{ questionId: 25, sectionId: 's1', kind: 'conversation', userAnswer: 'B', correctAnswer: 'A' }],
    });
    assert.equal(listening.json.data.mistakes, 1);
    assert.equal(st.state.mistakes.find((item) => item.questionId === '25').source, 'listening');
  } finally {
    dispose();
    cleanup(dir);
  }
});

test('routes: /data/open-prompts 只回放合法条目并支持过滤', async () => {
  const dir = tmpDir('open-prompts');
  fs.writeFileSync(path.join(dir, 'open-prompts.json'), JSON.stringify({
    version: 2,
    updatedAt: '2026-12-17',
    items: [
      {
        id: 'cet6-w-202506-s1', exam: 'cet6', kind: 'writing', subtype: 'essay',
        title: '过度依赖 AI', prompt: 'For this part, you are allowed 30 minutes...',
        promptCn: '中文说明', minutes: 30, minWords: 150, maxWords: 200, targetBand: 'B',
        source: 'https://example.com/a',
      },
      {
        id: 'ielts-w2-c14-t1', exam: 'ielts', kind: 'writing', subtype: 'task2',
        prompt: 'Some people think that...', minutes: 40, minWords: 250, targetBand: '6.5',
        source: 'https://example.com/b',
      },
      { id: 'bad-1', exam: 'toefl', kind: 'writing', prompt: 'x', source: 's' },
      { id: 'bad-2', exam: 'cet6', kind: 'reading', prompt: 'x', source: 's' },
      { id: 'bad-3', exam: 'cet6', kind: 'writing', prompt: '', source: 's' },
      { id: 'cet6-w-202506-s1', exam: 'cet6', kind: 'writing', prompt: 'duplicate id', source: 's' },
    ],
  }));
  const st = createStore(tmpDir('open-prompts-state'));
  const ws = makeWebServer();
  const dispose = registerRoutes({
    webServer: ws, store: st, words: fakeWords, content: makeFakeContent(), srs, ai: () => null,
    dataDir: tmpDir('open-prompts-data'), assetsDir: dir,
  });
  const h = ws.registered[0]?.handler;
  try {
    const all = await callJson(h, 'GET', '/data/open-prompts');
    assert.equal(all.status, 200);
    assert.equal(all.json.data.version, 2);
    assert.equal(all.json.data.total, 2, '非法 exam/kind/空题干/重复 id 都应丢弃');
    assert.deepEqual(all.json.data.items.map((item) => item.id), ['cet6-w-202506-s1', 'ielts-w2-c14-t1']);

    const ielts = await callJson(h, 'GET', '/data/open-prompts?exam=ielts');
    assert.equal(ielts.json.data.total, 1);
    const writing = await callJson(h, 'GET', '/data/open-prompts?kind=writing');
    assert.equal(writing.json.data.total, 2);
    const speaking = await callJson(h, 'GET', '/data/open-prompts?kind=speaking');
    assert.equal(speaking.json.data.total, 0);
    assert.deepEqual(speaking.json.data.items, []);

    // 题库文件缺失时不报错，只返回空列表。
    const emptyDir = tmpDir('open-prompts-empty');
    const emptyWs = makeWebServer();
    const emptyStore = createStore(tmpDir('open-prompts-empty-state'));
    const emptyDispose = registerRoutes({
      webServer: emptyWs, store: emptyStore, words: fakeWords, content: makeFakeContent(), srs, ai: () => null,
      dataDir: emptyDir, assetsDir: emptyDir,
    });
    const emptyRes = await callJson(emptyWs.registered[0]?.handler, 'GET', '/data/open-prompts');
    assert.equal(emptyRes.status, 200);
    assert.equal(emptyRes.json.data.total, 0);
    emptyDispose();
  } finally {
    dispose();
    cleanup(dir);
  }
});

test('routes: 真实 data/open-prompts.json 能被 Host 正常读取', async () => {
  const realPath = path.join(DATA_DIR, 'open-prompts.json');
  if (!fs.existsSync(realPath)) {
    console.log('    (skip: data/open-prompts.json missing)');
    return;
  }
  const st = createStore(tmpDir('open-prompts-real-state'));
  const ws = makeWebServer();
  const dispose = registerRoutes({
    webServer: ws, store: st, words: fakeWords, content: makeFakeContent(), srs, ai: () => null,
    dataDir: DATA_DIR, assetsDir: DATA_DIR,
  });
  const h = ws.registered[0]?.handler;
  try {
    const all = await callJson(h, 'GET', '/data/open-prompts');
    assert.equal(all.status, 200);
    assert.ok(all.json.data.total >= 20, `真实题库应至少有 20 条，实际 ${all.json.data.total}`);
    const writing = await callJson(h, 'GET', '/data/open-prompts?kind=writing&exam=cet6');
    assert.ok(writing.json.data.total >= 6, `CET-6 写作题干应至少 6 条，实际 ${writing.json.data.total}`);
    const ielts = await callJson(h, 'GET', '/data/open-prompts?exam=ielts');
    assert.ok(ielts.json.data.total >= 8, `IELTS 题干应至少 8 条，实际 ${ielts.json.data.total}`);
    const translation = await callJson(h, 'GET', '/data/open-prompts?kind=translation');
    for (const item of translation.json.data.items) {
      assert.ok(item.sourceCn.length >= 10, `${item.id} 汉译英应有中文原文`);
      assert.ok(/^https:\/\//.test(item.source), `${item.id} 应有可追溯来源`);
    }
    const speaking = await callJson(h, 'GET', '/data/open-prompts?kind=speaking');
    assert.ok(speaking.json.data.total >= 1, '口语 Part 2 话题应至少 1 条');
  } finally {
    dispose();
  }
});

test('store: 自定义跟读素材按句切分并向后兼容', () => {
  const split = splitShadowingSentences;
  const one = split('The city has changed a lot. We love it here. || 城市变化很大。');
  assert.equal(one.length, 2, '一行多句按句末标点切开');
  assert.equal(one[0].en, 'The city has changed a lot.');
  assert.equal(one[0].zh, '', '多句行的中文不硬塞给每一句');

  const pairs = split('I like tea. || 我喜欢茶\nShe likes coffee.\t她喜欢咖啡');
  assert.equal(pairs.length, 2);
  assert.equal(pairs[0].zh, '我喜欢茶');
  assert.equal(pairs[1].zh, '她喜欢咖啡', 'tab 分隔也支持');

  assert.deepEqual(split(''), []);
  assert.deepEqual(split('|| 只有中文'), []);
  const many = split(Array.from({ length: 260 }, (_, index) => `Sentence number ${index}.`).join('\n'));
  assert.equal(many.length, 200, '最多 200 句');

  const dir = tmpDir('shadowing-custom');
  const st = createStore(dir);
  const item = st.addShadowingCustom({ title: '雅思 Part 2 范文', text: 'I would like to talk about my hometown. || 我想聊聊我的家乡。' });
  assert.ok(String(item.id).startsWith('custom-'));
  assert.equal(item.title, '雅思 Part 2 范文');
  assert.equal(item.sentences.length, 1);
  assert.equal(st.state.shadowingCustom.length, 1);
  assert.throws(() => st.addShadowingCustom({ text: '\n\n' }));
  assert.equal(st.deleteShadowingCustom(item.id), true);
  assert.equal(st.deleteShadowingCustom(item.id), false);

  // 旧 state 缺字段时归一化为空数组；损坏条目被丢弃。
  st.importJson({ version: 1, shadowingCustom: [{ id: '', sentences: [] }, { id: 'custom-x', sentences: [{ en: 'Hello.' }] }] });
  assert.equal(st.state.shadowingCustom.length, 1);
  assert.equal(st.state.shadowingCustom[0].id, 'custom-x');
  cleanup(dir);
});

test('routes: /shadowing/custom 增删查', async () => {
  const dir = tmpDir('shadowing-custom-routes');
  const st = createStore(dir);
  const ws = makeWebServer();
  const dispose = registerRoutes({
    webServer: ws, store: st, words: fakeWords, content: makeFakeContent(), srs, ai: () => null, dataDir: dir,
  });
  const h = ws.registered[0]?.handler;
  try {
    const empty = await callJson(h, 'GET', '/shadowing/custom');
    assert.equal(empty.status, 200);
    assert.equal(empty.json.data.total, 0);

    const added = await callJson(h, 'POST', '/shadowing/custom/add', {
      title: 'Podcast script',
      text: 'Learning a language takes time. || 学语言需要时间。\nPractice every day. || 每天练习。',
    });
    assert.equal(added.status, 200);
    const item = added.json.data.item;
    assert.equal(item.sentences.length, 2);
    assert.equal(item.title, 'Podcast script');

    const listed = await callJson(h, 'GET', '/shadowing/custom');
    assert.equal(listed.json.data.total, 1);
    assert.equal(listed.json.data.items[0].id, item.id);

    const blank = await callJson(h, 'POST', '/shadowing/custom/add', { text: '   ' });
    assert.equal(blank.status, 400);

    const removed = await callJson(h, 'POST', '/shadowing/custom/delete', { id: item.id });
    assert.equal(removed.json.data.removed, true);
    const again = await callJson(h, 'POST', '/shadowing/custom/delete', { id: item.id });
    assert.equal(again.json.data.removed, false);
    assert.equal(st.state.shadowingCustom.length, 0);
  } finally {
    dispose();
    cleanup(dir);
  }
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
