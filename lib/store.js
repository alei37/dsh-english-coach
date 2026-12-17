/**
 * lib/store.js — 运行时状态持久化（state.json）
 *
 * 职责：默认 STATE、同步加载（损坏自动备份）、原子写盘（tmp + rename）、
 * 防抖保存、每日统计 / streak / 活动流、导入导出与重置。
 * STATE 形状见 docs/CONTRACT.md §2，字段名对前端与 routes 都是权威契约。
 */

import fs from 'node:fs';
import path from 'node:path';
import { createSrs } from './srs.js';

const DAY_FIELDS = [
  'reviews',
  'reviewPass',
  'reviewFail',
  'newWords',
  'listening',
  'reading',
  'writing',
  'translation',
  'speaking',
  'shadowing',
  'intensiveRead',
  'minutes',
];
const ACTIVITY_KINDS = [
  'word',
  'review',
  'reading',
  'listening',
  'writing',
  'translation',
  'speaking',
  'shadowing',
  'intensiveRead',
  'exam',
];
const GRADES = ['again', 'hard', 'good', 'easy'];
const WORD_SOURCES = ['lookup', 'practice', 'tool'];
/** 备考轨道：六级 / 雅思 / 双轨（先六级后雅思）。 */
export const EXAM_TRACKS = ['cet6', 'ielts', 'both'];
const MAX_ACTIVITY = 200;
const SAVE_DEBOUNCE_MS = 400;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_EXAM_HISTORY = 50;
export const OUTPUT_KINDS = ['writing', 'translation', 'speaking'];
const MAX_OUTPUT_PER_KIND = 30;
const OUTPUT_MODES = ['cet6', 'ielts'];
const WRITING_TASKS = ['essay', 'task1', 'task2'];
const SPEAKING_PARTS = ['cet', 'part1', 'part2', 'part3'];
export const MISTAKE_SOURCES = ['reading', 'listening'];
export const MISTAKE_CAUSES = ['词汇障碍', '同义替换未识别', '长难句误解', '定位偏差', '粗心'];
const MAX_MISTAKES = 500;
const MAX_SHADOWING_CUSTOM = 30;
const MAX_SHADOWING_SENTENCES = 200;
/** 词条 key 走普通对象属性，必须拒绝会污染原型链的名字。 */
const RESERVED_WORD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/** 词条 key 是否安全（非空、非原型链保留名，统一小写）。 */
export function isReservedWordKey(key) {
  return RESERVED_WORD_KEYS.has(String(key).toLowerCase());
}

function safeWordKey(key) {
  const normalized = String(key).trim().toLowerCase();
  if (normalized === '' || RESERVED_WORD_KEYS.has(normalized)) return null;
  return normalized;
}

function ownWord(state, key) {
  const words = state.words;
  if (words === null || typeof words !== 'object') return undefined;
  if (!Object.hasOwn(words, key)) return undefined;
  return words[key];
}

/** 可 bump 的每日计数字段（kind → days 字段）。 */
const BUMP_FIELDS = {
  review: 'reviews',
  newWords: 'newWords',
  listening: 'listening',
  reading: 'reading',
  writing: 'writing',
  translation: 'translation',
  speaking: 'speaking',
  shadowing: 'shadowing',
  intensiveRead: 'intensiveRead',
};
/** bump 活动类型映射（newWords 在活动流里显示为 word）。 */
const BUMP_ACTIVITY = {
  review: 'review',
  newWords: 'word',
  listening: 'listening',
  reading: 'reading',
  writing: 'writing',
  translation: 'translation',
  speaking: 'speaking',
  shadowing: 'shadowing',
  intensiveRead: 'reading',
};
const BUMP_LABELS = {
  review: (n) => `复习了 ${n} 个单词`,
  newWords: (n) => `学习了 ${n} 个新词`,
  listening: (n) => `完成 ${n} 组听力练习`,
  reading: (n) => `完成 ${n} 组阅读练习`,
  writing: (n) => `完成 ${n} 篇写作`,
  translation: (n) => `完成 ${n} 段翻译`,
  speaking: (n) => `完成 ${n} 次口语练习`,
  shadowing: (n) => `跟读完成 ${n} 句`,
  intensiveRead: () => '完成一篇真题精读',
};

function num(value, fallback = 0) {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function clampInt(value, min, max, fallback = 0) {
  return Math.min(max, Math.max(min, Math.round(num(value, fallback))));
}

function clamp(value, min, max, fallback = min) {
  return Math.min(max, Math.max(min, num(value, fallback)));
}

function str(value, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

function isIso(value) {
  if (typeof value !== 'string' || value === '') return false;
  return !Number.isNaN(new Date(value).getTime());
}

function isoOr(value, fallback = null) {
  return isIso(value) ? new Date(value).toISOString() : fallback;
}

/**
 * 严格 YYYY-MM-DD（拒绝 2026-02-30 这类会被 Date 滚动的日期）；非法返回 fallback。
 * @param {unknown} value
 * @param {string|null} [fallback]
 * @returns {string|null}
 */
function dateOnlyOr(value, fallback = null) {
  if (typeof value !== 'string') return fallback;
  const raw = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return fallback;
  const parsed = new Date(`${raw}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return ymd(parsed) === raw ? raw : fallback;
}

/** 雅思目标分：4.0–9.0，0.5 步长。 */
function normalizeBand(value, fallback = 6.5) {
  return Math.round(clamp(value, 4, 9, fallback) * 2) / 2;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

/** 本地时区 YYYY-MM-DD。 */
export function ymd(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return ymd(new Date());
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function yesterdayKey(todayStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(todayStr);
  const now = new Date();
  if (m === null) return ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  return ymd(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) - 1));
}

/**
 * 默认考试日期：当年 12 月的第二个周六（CET-6 笔试惯例）；若今天已过则顺延到明年。
 * 2026 年 → 2026-12-12。
 */
function defaultExamDate(now = new Date()) {
  const year = now.getFullYear();
  const key = cetExamDateOf(year);
  return ymd(now) > key ? cetExamDateOf(year + 1) : key;
}

/** 计算某年 12 月第二个周六（YYYY-MM-DD）。 */
function cetExamDateOf(year) {
  let saturdays = 0;
  for (let day = 1; day <= 31; day += 1) {
    const date = new Date(year, 11, day, 12, 0, 0);
    if (date.getMonth() !== 11) break;
    if (date.getDay() === 6) {
      saturdays += 1;
      if (saturdays === 2) return ymd(date);
    }
  }
  return `${year}-12-12`;
}

function defaultSettings() {
  return {
    ttsRate: 0.95,
    ttsVoice: '',
    autoPlay: false,
    showTranslation: true,
    soundEffects: true,
  };
}

/**
 * 默认 STATE。
 * @param {Date} [now]
 * @returns {object}
 */
export function defaultState(now = new Date()) {
  const at = now instanceof Date ? now : new Date(now);
  const iso = at.toISOString();
  return {
    version: 1,
    createdAt: iso,
    updatedAt: iso,
    profile: {
      examDate: defaultExamDate(at),
      targetScore: 500,
      dailyNewWords: 20,
      dailyReviewLimit: 200,
      dailyMinutes: 45,
      examTrack: 'cet6',
      ieltsTargetBand: 6.5,
      ieltsExamDate: null,
      skipBasicWords: false,
    },
    words: {},
    days: {},
    streak: { current: 0, best: 0, lastActiveDate: null },
    activity: [],
    practice: { reading: {}, listening: {}, writing: {}, translation: {}, speaking: {} },
    realPractice: { reading: {}, listening: {}, shadowing: {}, intensiveRead: {}, migratedAt: null },
    output: { writing: [], translation: [], speaking: [] },
    mistakes: [],
    shadowingCustom: [],
    exam: { history: [] },
    settings: defaultSettings(),
  };
}

export function defaultDay() {
  return {
    reviews: 0,
    reviewPass: 0,
    reviewFail: 0,
    newWords: 0,
    listening: 0,
    reading: 0,
    writing: 0,
    translation: 0,
    speaking: 0,
    shadowing: 0,
    intensiveRead: 0,
    minutes: 0,
  };
}

function normalizeSrs(raw, nowIso) {
  const srs = raw !== null && typeof raw === 'object' ? raw : {};
  const stateName = ['new', 'learning', 'review'].includes(srs.state) ? srs.state : 'new';
  return {
    state: stateName,
    due: isoOr(srs.due, nowIso),
    interval: clamp(srs.interval, 0, 365, 0),
    ease: clamp(srs.ease, 1.3, 3.0, 2.5),
    reps: clampInt(srs.reps, 0, 100000, 0),
    lapses: clampInt(srs.lapses, 0, 100000, 0),
    lastGrade: GRADES.includes(srs.lastGrade) ? srs.lastGrade : null,
    lastReviewedAt: isoOr(srs.lastReviewedAt, null),
    introducedAt: isoOr(srs.introducedAt, null),
  };
}

function normalizeWordCard(raw, key, nowIso) {
  const card = raw !== null && typeof raw === 'object' ? raw : {};
  return {
    word: str(card.word, key) || key,
    addedAt: isoOr(card.addedAt, nowIso),
    source: WORD_SOURCES.includes(card.source) ? card.source : 'lookup',
    context: str(card.context, ''),
    contextTranslation: str(card.contextTranslation, ''),
    collins: clampInt(card.collins, 0, 5, 0),
    frq: clampInt(card.frq, 0, 100000, 0),
    srs: normalizeSrs(card.srs, nowIso),
  };
}

function normalizeDay(raw) {
  const day = raw !== null && typeof raw === 'object' ? raw : {};
  const out = {};
  for (const field of DAY_FIELDS) out[field] = Math.max(0, num(day[field], 0));
  out.minutes = Math.round(out.minutes * 10) / 10;
  return out;
}

function normalizeActivityItem(raw, nowIso) {
  const item = raw !== null && typeof raw === 'object' ? raw : {};
  const kind = ACTIVITY_KINDS.includes(item.kind) ? item.kind : 'word';
  return {
    at: isoOr(item.at, nowIso),
    kind,
    label: str(item.label, ''),
    detail: str(item.detail, ''),
    score: typeof item.score === 'number' && Number.isFinite(item.score) ? item.score : null,
  };
}

function normalizePracticeGroup(raw, type) {
  const group = raw !== null && typeof raw === 'object' ? raw : {};
  const out = {};
  for (const [id, entryRaw] of Object.entries(group)) {
    if (entryRaw === null || typeof entryRaw !== 'object') continue;
    const entry = entryRaw;
    if (type === 'reading') {
      out[id] = {
        attempts: clampInt(entry.attempts, 0, 100000, 0),
        bestCorrect: clampInt(entry.bestCorrect, 0, 1000, 0),
        total: clampInt(entry.total, 0, 1000, 0),
        lastAt: isoOr(entry.lastAt, null),
        lastSeconds: clampInt(entry.lastSeconds, 0, 1000000, 0),
      };
    } else if (type === 'listening') {
      out[id] = {
        attempts: clampInt(entry.attempts, 0, 100000, 0),
        bestCorrect: clampInt(entry.bestCorrect, 0, 1000, 0),
        total: clampInt(entry.total, 0, 1000, 0),
        lastAt: isoOr(entry.lastAt, null),
      };
    } else if (type === 'writing' || type === 'translation') {
      out[id] = {
        attempts: clampInt(entry.attempts, 0, 100000, 0),
        lastAt: isoOr(entry.lastAt, null),
        lastScore: typeof entry.lastScore === 'number' && Number.isFinite(entry.lastScore) ? entry.lastScore : null,
        band: ['A', 'B', 'C', 'D'].includes(entry.band) ? entry.band : null,
        lastText: str(entry.lastText, ''),
        lastFeedback: entry.lastFeedback !== null && typeof entry.lastFeedback === 'object' ? entry.lastFeedback : null,
      };
    } else {
      out[id] = {
        attempts: clampInt(entry.attempts, 0, 100000, 0),
        lastAt: isoOr(entry.lastAt, null),
        lastNotes: str(entry.lastNotes, ''),
      };
    }
  }
  return out;
}

export function normalizeRealPractice(raw, nowIso) {
  const source = raw !== null && typeof raw === 'object' ? raw : {};
  const reading = {};
  for (const [id, entryRaw] of Object.entries(source.reading !== null && typeof source.reading === 'object' ? source.reading : {})) {
    if (entryRaw === null || typeof entryRaw !== 'object') continue;
    const entry = entryRaw;
    reading[id] = {
      kind: ['cloze', 'matching', 'careful'].includes(entry.kind) ? entry.kind : 'careful',
      attempts: clampInt(entry.attempts, 0, 100000, 0),
      best: clamp(entry.best, 0, 248.5, 0),
      lastScore: clamp(entry.lastScore, 0, 248.5, 0),
      maxScore: clamp(entry.maxScore, 0, 248.5, 0),
      total: clampInt(entry.total, 0, 1000, 0),
      lastAt: isoOr(entry.lastAt, null),
      lastSeconds: clampInt(entry.lastSeconds, 0, 1000000, 0),
      bestSeconds: clampInt(entry.bestSeconds, 0, 1000000, 0),
    };
  }
  const listening = {};
  for (const [id, entryRaw] of Object.entries(source.listening !== null && typeof source.listening === 'object' ? source.listening : {})) {
    if (entryRaw === null || typeof entryRaw !== 'object') continue;
    const entry = entryRaw;
    listening[id] = {
      attempts: clampInt(entry.attempts, 0, 100000, 0),
      best: clamp(entry.score !== undefined ? entry.score : entry.best, 0, 248.5, 0),
      lastScore: clamp(entry.lastScore, 0, 248.5, 0),
      correct: clampInt(entry.correct, 0, 1000, 0),
      total: clampInt(entry.total, 0, 1000, 0),
      at: isoOr(entry.at, null),
      lastAt: isoOr(entry.lastAt, null),
    };
  }
  const shadowing = {};
  for (const [id, entryRaw] of Object.entries(source.shadowing !== null && typeof source.shadowing === 'object' ? source.shadowing : {})) {
    if (entryRaw === null || typeof entryRaw !== 'object') continue;
    const entry = entryRaw;
    const done = Array.isArray(entry.done)
      ? [...new Set(entry.done.filter((unit) => typeof unit === 'string' && unit !== ''))].slice(0, 500)
      : [];
    shadowing[id] = {
      done,
      completed: clampInt(entry.completed, 0, 500, done.length),
      updatedAt: isoOr(entry.updatedAt, null),
      startedAt: isoOr(entry.startedAt, null),
    };
  }
  const intensiveRead = {};
  for (const [id, entryRaw] of Object.entries(source.intensiveRead !== null && typeof source.intensiveRead === 'object' ? source.intensiveRead : {})) {
    if (entryRaw === null || typeof entryRaw !== 'object') continue;
    const entry = entryRaw;
    const words = {};
    if (entry.words !== null && typeof entry.words === 'object' && !Array.isArray(entry.words)) {
      for (const [word, value] of Object.entries(entry.words).slice(0, 2000)) {
        if (typeof word !== 'string' || word === '') continue;
        if (typeof value === 'string') words[word] = { at: isoOr(value, nowIso), context: '' };
        else if (value !== null && typeof value === 'object') {
          words[word] = { at: isoOr(value.at, nowIso), context: str(value.context, '').slice(0, 400) };
        } else words[word] = { at: nowIso, context: '' };
      }
    }
    intensiveRead[id] = {
      readAt: isoOr(entry.readAt, null),
      updatedAt: isoOr(entry.updatedAt, null),
      seconds: clampInt(entry.seconds, 0, 1000000, 0),
      words,
    };
  }
  return {
    reading,
    listening,
    shadowing,
    intensiveRead,
    migratedAt: isoOr(source.migratedAt, null),
  };
}

function normalizeExamHistoryEntry(raw, nowIso) {
  const item = raw !== null && typeof raw === 'object' ? raw : {};
  return {
    id: str(item.id, `exam-${Date.now().toString(36)}`),
    at: isoOr(item.at, nowIso),
    title: str(item.title, ''),
    total: clampInt(item.total, 0, 710, 0),
    sections: item.sections !== null && typeof item.sections === 'object' ? item.sections : {},
    scaled: item.scaled !== null && typeof item.scaled === 'object' ? item.scaled : {},
    durationSec: clampInt(item.durationSec, 0, 1000000, 0),
  };
}

/**
 * 把反馈里的任意 JSON 收敛成可安全落盘、体积有界的数据：
 * 丢弃原型链保留名、截断超长字符串/数组/深度。
 * @param {unknown} value
 * @param {number} [depth]
 * @returns {unknown}
 */
function safeJson(value, depth = 0) {
  if (depth > 6) return null;
  if (typeof value === 'string') return value.slice(0, 2000);
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'boolean' || value === null) return value;
  if (Array.isArray(value)) return value.slice(0, 40).map((item) => safeJson(item, depth + 1));
  if (typeof value === 'object') {
    const out = {};
    let count = 0;
    for (const [key, item] of Object.entries(value)) {
      if (count >= 40) break;
      const name = String(key).slice(0, 64);
      if (name === '' || RESERVED_WORD_KEYS.has(name)) continue;
      out[name] = safeJson(item, depth + 1);
      count += 1;
    }
    return out;
  }
  return null;
}

/** 评分容器：六级 15 分制 / 雅思 9 分制，均按 0.5 步长。 */
function normalizeAttemptScore(raw) {
  const source = raw !== null && typeof raw === 'object' ? raw : {};
  const scale = source.scale === 'ielts' ? 'ielts' : 'cet6';
  const max = scale === 'ielts' ? 9 : 15;
  const total = Math.round(clamp(source.total, 0, max, 0) * 2) / 2;
  const criteria = {};
  if (source.criteria !== null && typeof source.criteria === 'object' && !Array.isArray(source.criteria)) {
    for (const [key, value] of Object.entries(source.criteria)) {
      if (Object.keys(criteria).length >= 8) break;
      const name = String(key).slice(0, 16);
      if (name === '' || RESERVED_WORD_KEYS.has(name)) continue;
      const n = Number(value);
      if (!Number.isFinite(n)) continue;
      criteria[name] = Math.round(clamp(n, 0, 15, 0) * 2) / 2;
    }
  }
  return {
    scale,
    total,
    max,
    grade: ['A', 'B', 'C', 'D'].includes(source.grade) ? source.grade : null,
    criteria,
  };
}

/** 单条批改记录（writing / translation / speaking 三选一）。 */
function normalizeOutputAttempt(kind, raw, nowIso) {
  const item = raw !== null && typeof raw === 'object' ? raw : {};
  const base = {
    id: str(item.id, ''),
    at: isoOr(item.at, nowIso),
    mode: OUTPUT_MODES.includes(item.mode) ? item.mode : 'cet6',
    scores: normalizeAttemptScore(item.scores),
    feedback: item.feedback !== null && typeof item.feedback === 'object' ? safeJson(item.feedback) : null,
  };
  if (kind === 'writing') {
    return {
      ...base,
      kind: 'writing',
      taskType: WRITING_TASKS.includes(item.taskType)
        ? item.taskType
        : (item.mode === 'ielts' ? 'task2' : 'essay'),
      prompt: str(item.prompt, '').slice(0, 2000),
      promptCn: str(item.promptCn, '').slice(0, 2000),
      text: str(item.text, '').slice(0, 8000),
      minutes: clampInt(item.minutes, 0, 240, 0),
      wordCount: clampInt(item.wordCount, 0, 5000, 0),
    };
  }
  if (kind === 'translation') {
    return {
      ...base,
      kind: 'translation',
      sourceCn: str(item.sourceCn, '').slice(0, 2500),
      referenceEn: str(item.referenceEn, '').slice(0, 2500),
      candidateEn: str(item.candidateEn, '').slice(0, 2500),
      minutes: clampInt(item.minutes, 0, 240, 0),
    };
  }
  return {
    ...base,
    kind: 'speaking',
    part: SPEAKING_PARTS.includes(item.part) ? item.part : 'cet',
    prompt: str(item.prompt, '').slice(0, 1000),
    transcript: str(item.transcript, '').slice(0, 6000),
    minutes: clampInt(item.minutes, 0, 240, 0),
    durationSec: clampInt(item.durationSec, 0, 7200, 0),
  };
}

/** `output` 归一化：每类最多保留最近 MAX_OUTPUT_PER_KIND 条。 */
export function normalizeOutput(raw, nowIso) {
  const source = raw !== null && typeof raw === 'object' ? raw : {};
  const out = {};
  for (const kind of OUTPUT_KINDS) {
    const list = Array.isArray(source[kind]) ? source[kind] : [];
    out[kind] = list
      .filter((item) => item !== null && typeof item === 'object')
      .map((item) => normalizeOutputAttempt(kind, item, nowIso))
      .slice(-MAX_OUTPUT_PER_KIND);
  }
  return out;
}

/** 单条错题：题源 + 题型 + 用户选项/正确答案 + 错因标签 + 笔记 + 复盘状态。 */
function normalizeMistake(raw, nowIso) {
  const item = raw !== null && typeof raw === 'object' ? raw : {};
  const cause = MISTAKE_CAUSES.includes(item.cause) ? item.cause : '';
  return {
    id: str(item.id, ''),
    at: isoOr(item.at, nowIso),
    source: MISTAKE_SOURCES.includes(item.source) ? item.source : 'reading',
    paperId: str(item.paperId, '').slice(0, 80),
    paperTitle: str(item.paperTitle, '').slice(0, 200),
    sectionId: str(item.sectionId, '').slice(0, 80),
    sectionTitle: str(item.sectionTitle, '').slice(0, 200),
    questionId: str(item.questionId, '').slice(0, 40),
    question: str(item.question, '').slice(0, 2000),
    kind: str(item.kind, '').slice(0, 40),
    userAnswer: str(item.userAnswer, '').slice(0, 40),
    correctAnswer: str(item.correctAnswer, '').slice(0, 40),
    cause,
    note: str(item.note, '').slice(0, 1000),
    resolved: item.resolved === true,
    resolvedAt: item.resolved === true ? isoOr(item.resolvedAt, nowIso) : null,
  };
}

/**
 * `mistakes` 归一化并做「同题去重」：同 source + questionId 只保留最新一条，
 * 最多 MAX_MISTAKES 条（最新在后）。旧 state 没有该字段时返回空数组。
 */
export function normalizeMistakes(raw, nowIso) {
  const list = Array.isArray(raw) ? raw : [];
  const byKey = new Map();
  for (const item of list) {
    if (item === null || typeof item !== 'object') continue;
    const normalized = normalizeMistake(item, nowIso);
    const key = `${normalized.source}:${normalized.questionId}`;
    byKey.set(key, normalized);
  }
  return Array.from(byKey.values()).slice(-MAX_MISTAKES);
}

/**
 * 把一段粘贴文本切成跟读句子：逐行处理，支持 `English || 中文` /
 * `English\t中文`；同一行有多句时按句末标点再切。
 */
export function splitShadowingSentences(text) {
  const lines = String(text === null || text === undefined ? '' : text).split(/\r?\n/);
  const out = [];
  for (const line of lines) {
    const value = line.trim();
    if (value === '') continue;
    const parts = value.split(/\t+|\s*\|\|\s*|\s+\|\s+/);
    const en = String(parts[0] || '').trim();
    const zh = String(parts.slice(1).join(' ') || '').trim();
    if (en === '') continue;
    const pieces = en.split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/);
    for (const piece of pieces) {
      const sentence = piece.trim();
      if (sentence === '') continue;
      out.push({ en: sentence.slice(0, 600), zh: pieces.length === 1 ? zh.slice(0, 600) : '' });
      if (out.length >= MAX_SHADOWING_SENTENCES) return out;
    }
  }
  return out;
}

function normalizeShadowingCustom(raw, nowIso) {
  const list = Array.isArray(raw) ? raw : [];
  return list
    .filter((item) => item !== null && typeof item === 'object')
    .map((item) => {
      const sentences = (Array.isArray(item.sentences) ? item.sentences : [])
        .filter((sentence) => sentence !== null && typeof sentence === 'object')
        .map((sentence) => ({ en: str(sentence.en, '').slice(0, 600), zh: str(sentence.zh, '').slice(0, 600) }))
        .filter((sentence) => sentence.en !== '')
        .slice(0, MAX_SHADOWING_SENTENCES);
      return {
        id: str(item.id, ''),
        title: str(item.title, '').slice(0, 120),
        addedAt: isoOr(item.addedAt, nowIso),
        sentences,
      };
    })
    .filter((item) => item.id !== '' && item.sentences.length > 0)
    .slice(-MAX_SHADOWING_CUSTOM);
}

/**
 * 把任意（可能来自旧版本 / 手工编辑）的对象规范化为完整 STATE。
 * @param {unknown} raw
 * @param {Date} [now]
 * @returns {object}
 */
export function normalizeState(raw, now = new Date()) {
  const at = now instanceof Date ? now : new Date(now);
  const nowIso = at.toISOString();
  const base = defaultState(at);
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const profileRaw = raw.profile !== null && typeof raw.profile === 'object' ? raw.profile : {};
  const examDate = dateOnlyOr(profileRaw.examDate, null) ?? base.profile.examDate;
  const ieltsExamDate = dateOnlyOr(profileRaw.ieltsExamDate, null);
  const words = {};
  if (raw.words !== null && typeof raw.words === 'object') {
    for (const [key, card] of Object.entries(raw.words)) {
      if (card === null || typeof card !== 'object') continue;
      const normalizedKey = safeWordKey(key);
      if (normalizedKey === null) continue;
      words[normalizedKey] = normalizeWordCard(card, normalizedKey, nowIso);
    }
  }
  const days = {};
  if (raw.days !== null && typeof raw.days === 'object') {
    for (const [key, day] of Object.entries(raw.days)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
      days[key] = normalizeDay(day);
    }
  }
  const activity = Array.isArray(raw.activity)
    ? raw.activity.filter((item) => item !== null && typeof item === 'object').map((item) => normalizeActivityItem(item, nowIso)).slice(-MAX_ACTIVITY)
    : [];
  const practiceRaw = raw.practice !== null && typeof raw.practice === 'object' ? raw.practice : {};
  const history = Array.isArray(raw.exam?.history)
    ? raw.exam.history
      .filter((item) => item !== null && typeof item === 'object')
      .map((item) => normalizeExamHistoryEntry(item, nowIso))
      .slice(-MAX_EXAM_HISTORY)
    : [];
  const streakRaw = raw.streak !== null && typeof raw.streak === 'object' ? raw.streak : {};
  const settingsRaw = raw.settings !== null && typeof raw.settings === 'object' ? raw.settings : {};
  const ttsRate = clamp(settingsRaw.ttsRate, 0.5, 2, 0.95);
  return {
    version: 1,
    createdAt: isoOr(raw.createdAt, nowIso),
    updatedAt: isoOr(raw.updatedAt, nowIso),
    profile: {
      examDate,
      targetScore: clampInt(profileRaw.targetScore, 0, 710, 500),
      dailyNewWords: clampInt(profileRaw.dailyNewWords, 0, 200, 20),
      dailyReviewLimit: clampInt(profileRaw.dailyReviewLimit, 0, 2000, 200),
      dailyMinutes: clampInt(profileRaw.dailyMinutes, 0, 1440, 45),
      examTrack: EXAM_TRACKS.includes(profileRaw.examTrack) ? profileRaw.examTrack : 'cet6',
      ieltsTargetBand: normalizeBand(profileRaw.ieltsTargetBand, 6.5),
      ieltsExamDate,
      skipBasicWords: profileRaw.skipBasicWords === true,
    },
    words,
    days,
    streak: {
      current: clampInt(streakRaw.current, 0, 100000, 0),
      best: clampInt(streakRaw.best, 0, 100000, 0),
      lastActiveDate: typeof streakRaw.lastActiveDate === 'string' ? streakRaw.lastActiveDate : null,
    },
    activity,
    practice: {
      reading: normalizePracticeGroup(practiceRaw.reading, 'reading'),
      listening: normalizePracticeGroup(practiceRaw.listening, 'listening'),
      writing: normalizePracticeGroup(practiceRaw.writing, 'writing'),
      translation: normalizePracticeGroup(practiceRaw.translation, 'translation'),
      speaking: normalizePracticeGroup(practiceRaw.speaking, 'speaking'),
    },
    realPractice: normalizeRealPractice(raw.realPractice, nowIso),
    output: normalizeOutput(raw.output, nowIso),
    mistakes: normalizeMistakes(raw.mistakes, nowIso),
    shadowingCustom: normalizeShadowingCustom(raw.shadowingCustom, nowIso),
    exam: { history },
    settings: {
      ttsRate,
      ttsVoice: str(settingsRaw.ttsVoice, ''),
      autoPlay: typeof settingsRaw.autoPlay === 'boolean' ? settingsRaw.autoPlay : false,
      showTranslation: typeof settingsRaw.showTranslation === 'boolean' ? settingsRaw.showTranslation : true,
      soundEffects: typeof settingsRaw.soundEffects === 'boolean' ? settingsRaw.soundEffects : true,
    },
  };
}

/**
 * 创建 store。
 * @param {string} dataDir 运行时数据目录（state.json 所在）。
 * @returns {object} store 实例（见 CONTRACT §2）。
 */
export function createStore(dataDir) {
  if (typeof dataDir !== 'string' || dataDir.trim() === '') {
    throw new Error('createStore: dataDir 不能为空');
  }
  const dir = path.resolve(dataDir);
  const statePath = path.join(dir, 'state.json');
  const srs = createSrs();
  // 引用恒定：所有整体替换都改成原地 mutate，避免外部持有 store.state 后失效。
  const state = defaultState(new Date());
  let saveTimer = null;
  let writeChain = Promise.resolve();
  let saveSeq = 0;
  // Set when state.json cannot be read (EACCES/EIO/...). All writes then fail
  // loudly instead of overwriting a file we could not load.
  let readOnly = false;

  function replaceState(next) {
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, next);
    return state;
  }

  function ensureDir() {
    fs.mkdirSync(dir, { recursive: true });
  }

  function backupCorrupt(reason) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const target = path.join(dir, `state.corrupt-${stamp}.json`);
    try {
      fs.renameSync(statePath, target);
    } catch {
      try {
        fs.copyFileSync(statePath, target);
        fs.rmSync(statePath, { force: true });
      } catch (copyError) {
        console.error('[dsh-english-coach] store: 备份损坏的 state.json 失败', copyError);
        return null;
      }
    }
    console.error(`[dsh-english-coach] store: state.json 无法解析（${reason}），已备份为 ${path.basename(target)} 并使用默认状态`);
    return target;
  }

  /**
   * 同步加载 state.json。文件缺失 → 默认状态；损坏 → 备份后默认状态。幂等。
   * @returns {object} store.state
   */
  function load() {
    let raw;
    try {
      raw = fs.readFileSync(statePath, 'utf8');
    } catch (err) {
      if (err?.code !== 'ENOENT') {
        // A real I/O error (EACCES/EIO/EMFILE) must not silently fall back:
        // the next persist would overwrite the unreadable real file. Back up
        // what we can and mark the store read-only so writes are rejected.
        console.error('[dsh-english-coach] store: 读取 state.json 失败', err);
        try { backupCorrupt(`读取失败 ${err?.code || ''}`); } catch { /* best-effort */ }
        readOnly = true;
      }
      replaceState(defaultState(new Date()));
      return state;
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      backupCorrupt(err instanceof Error ? err.message : String(err));
      replaceState(defaultState(new Date()));
      return state;
    }
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      backupCorrupt('根节点不是对象');
      replaceState(defaultState(new Date()));
      return state;
    }
    if (parsed.version !== undefined && parsed.version !== 1) {
      backupCorrupt(`不支持的 version ${String(parsed.version)}`);
      replaceState(defaultState(new Date()));
      return state;
    }
    replaceState(normalizeState(parsed, new Date()));
    return state;
  }

  function touch() {
    state.updatedAt = new Date().toISOString();
  }

  async function writeAtomic(text) {
    ensureDir();
    saveSeq += 1;
    const tmpPath = path.join(dir, `.state.json.tmp-${process.pid}-${saveSeq}`);
    try {
      await fs.promises.writeFile(tmpPath, text, 'utf8');
      await fs.promises.rename(tmpPath, statePath);
    } catch (err) {
      try {
        await fs.promises.rm(tmpPath, { force: true });
      } catch {
        // 清理临时文件失败可忽略，重命名会覆盖下一个临时文件。
      }
      throw err;
    }
  }

  /**
   * 立即原子写盘（serialize 到临时文件再 rename）。多次调用按顺序串行执行。
   * @returns {Promise<void>}
   */
  function save() {
    if (readOnly) {
      return Promise.reject(new Error('state.json 读取失败，已禁用写入以免覆盖真实数据；请检查文件权限或磁盘后重启。'));
    }
    touch();
    let text;
    try {
      text = JSON.stringify(state);
    } catch (err) {
      return Promise.reject(err instanceof Error ? err : new Error(String(err)));
    }
    const job = writeChain.then(() => writeAtomic(text));
    // 保持写队列存活，单个调用方失败不阻塞后续保存。
    writeChain = job.catch(() => {});
    return job;
  }

  /** 防抖保存（400ms），用于非关键路径。 */
  function scheduleSave() {
    if (saveTimer !== null) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      save().catch((err) => {
        console.error('[dsh-english-coach] store: 防抖保存失败', err);
      });
    }, SAVE_DEBOUNCE_MS);
    if (typeof saveTimer.unref === 'function') saveTimer.unref();
  }

  /** 取消未执行的防抖保存。 */
  function cancelScheduledSave() {
    if (saveTimer !== null) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
  }

  /** 立即执行未完成的防抖保存。 */
  async function flush() {
    cancelScheduledSave();
    await save();
  }

  /** 本地时区今天 'YYYY-MM-DD'。 */
  function today() {
    return ymd(new Date());
  }

  function updateStreak(todayKey) {
    const streak = state.streak;
    if (streak.lastActiveDate === todayKey) {
      streak.best = Math.max(num(streak.best, 0), num(streak.current, 0));
      return;
    }
    const current = streak.lastActiveDate === yesterdayKey(todayKey) ? clampInt(streak.current, 0, 100000, 0) + 1 : 1;
    streak.current = current;
    streak.best = Math.max(clampInt(streak.best, 0, 100000, 0), current);
    streak.lastActiveDate = todayKey;
  }

  /** 追加一条活动记录（仅保留最近 200 条）。 */
  function pushActivity(entry = {}) {
    const kind = ACTIVITY_KINDS.includes(entry?.kind) ? entry.kind : 'word';
    const score = typeof entry?.score === 'number' && Number.isFinite(entry.score) ? entry.score : null;
    const item = {
      at: new Date().toISOString(),
      kind,
      label: str(entry?.label, ''),
      detail: str(entry?.detail, ''),
      score,
    };
    state.activity.push(item);
    if (state.activity.length > MAX_ACTIVITY) state.activity.splice(0, state.activity.length - MAX_ACTIVITY);
    return item;
  }

  /**
   * 记一次学习量：更新 days[today][field] 与 minutes，首次产生当日数据时更新 streak，并写一条活动。
   * @param {'review'|'newWords'|'listening'|'reading'|'writing'|'translation'|'speaking'|'exam'} kind
   * @param {number} [count=1]
   * @param {number} [minutes=0]
   * @param {{label?:string, detail?:string, score?:number|null, activityKind?:string, silent?:boolean}} [meta]
   * @returns {object} store.state
   */
  function bump(kind, count = 1, minutes = 0, meta = {}) {
    const options = meta !== null && typeof meta === 'object' ? meta : {};
    const c = Math.max(0, Math.round(num(count, 1)));
    const mins = Math.max(0, num(minutes, 0));
    if (kind === 'exam') {
      if (options.silent !== true) {
        pushActivity({
          kind: 'exam',
          label: str(options.label, c > 0 ? `完成 ${c} 次模考` : '完成一次模考'),
          detail: str(options.detail, ''),
          score: options.score ?? null,
        });
        touch();
      }
      return state;
    }
    const field = BUMP_FIELDS[kind];
    if (field === undefined) throw new Error(`store.bump: 未知 kind ${JSON.stringify(kind)}`);
    const todayKey = ymd(new Date());
    const isFirstToday = state.days[todayKey] === undefined;
    const day = isFirstToday ? defaultDay() : { ...defaultDay(), ...state.days[todayKey] };
    day[field] = Math.max(0, num(day[field], 0) + c);
    if (kind === 'review' && typeof options.pass === 'boolean') {
      const passField = options.pass ? 'reviewPass' : 'reviewFail';
      day[passField] = Math.max(0, num(day[passField], 0) + c);
    }
    day.minutes = Math.round(Math.max(0, num(day.minutes, 0) + mins) * 10) / 10;
    state.days[todayKey] = day;
    const hasCount = DAY_FIELDS.some((name) => name !== 'minutes' && num(day[name], 0) > 0);
    if (isFirstToday && hasCount) updateStreak(todayKey);
    if (options.silent !== true) {
      const activityKind = ACTIVITY_KINDS.includes(options.activityKind) ? options.activityKind : BUMP_ACTIVITY[kind];
      const label = str(options.label) || (BUMP_LABELS[kind] ? BUMP_LABELS[kind](c) : `学习了 ${c} 次`);
      pushActivity({
        kind: activityKind,
        label,
        detail: str(options.detail, ''),
        score: options.score ?? null,
      });
    }
    touch();
    return state;
  }

  /**
   * 幂等加入生词本。
   * @param {string} word
   * @param {{entry?:object|null, context?:string, contextTranslation?:string, source?:'lookup'|'practice'|'tool'}} [options]
   * @returns {{card: object, created: boolean}}
   */
  function ensureWord(word, options = {}) {
    const raw = typeof word === 'string' ? word.trim() : '';
    if (raw === '') throw new Error('store.ensureWord: word 不能为空');
    const key = safeWordKey(raw);
    if (key === null) throw new Error('store.ensureWord: 非法的单词 key');
    const existing = ownWord(state, key);
    if (existing !== undefined) return { card: existing, created: false };
    const entry = options.entry !== null && typeof options.entry === 'object' ? options.entry : null;
    const source = WORD_SOURCES.includes(options.source) ? options.source : 'lookup';
    const card = {
      word: typeof entry?.word === 'string' && entry.word.trim() !== '' ? entry.word.trim() : raw,
      addedAt: new Date().toISOString(),
      source,
      context: str(options.context, '').slice(0, 500),
      contextTranslation: str(options.contextTranslation, '').slice(0, 500),
      collins: clampInt(entry?.collins, 0, 5, 0),
      frq: clampInt(entry?.frq, 0, 100000, 0),
      srs: srs.newCard(),
    };
    state.words[key] = card;
    touch();
    return { card, created: true };
  }

  /** 从生词本移除；返回是否真的移除了。 */
  function removeWord(word) {
    const key = typeof word === 'string' ? safeWordKey(word) : null;
    if (key === null) return false;
    if (ownWord(state, key) === undefined) return false;
    delete state.words[key];
    touch();
    return true;
  }

  /** 重置单词的 SRS（保留词条信息）；单词不存在返回 null。 */
  function resetWordSrs(word) {
    const key = typeof word === 'string' ? safeWordKey(word) : null;
    if (key === null) return null;
    const card = ownWord(state, key);
    if (card === undefined) return null;
    card.srs = srs.newCard();
    touch();
    return card.srs;
  }

  /** 生成一条批改记录的 id（kind 前缀 + 时间戳 36 进制 + 随机后缀）。 */
  function nextOutputId(kind) {
    const prefix = kind === 'writing' ? 'w' : kind === 'translation' ? 't' : 's';
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  /**
   * 追加一条输出训练批改记录（每类最多保留最近 MAX_OUTPUT_PER_KIND 条），
   * 返回最终落盘的记录（调用方直接回给前端）。
   * @param {'writing'|'translation'|'speaking'} kind
   * @param {object} attempt
   * @returns {object}
   */
  function recordOutput(kind, attempt = {}) {
    if (!OUTPUT_KINDS.includes(kind)) {
      throw new Error(`store.recordOutput: 未知 kind ${JSON.stringify(kind)}`);
    }
    const nowIso = new Date().toISOString();
    if (state.output === null || typeof state.output !== 'object' || !Array.isArray(state.output[kind])) {
      state.output = normalizeOutput(state.output, nowIso);
    }
    const source = attempt !== null && typeof attempt === 'object' ? attempt : {};
    const record = normalizeOutputAttempt(kind, {
      ...source,
      id: str(source.id, '') || nextOutputId(kind),
      at: isoOr(source.at, nowIso),
    }, nowIso);
    const list = state.output[kind];
    list.push(record);
    if (list.length > MAX_OUTPUT_PER_KIND) list.splice(0, list.length - MAX_OUTPUT_PER_KIND);
    touch();
    return record;
  }

  /** 删除一条批改记录；返回是否真的删除了。 */
  function deleteOutput(kind, id) {
    if (!OUTPUT_KINDS.includes(kind)) return false;
    const list = state.output !== null && typeof state.output === 'object' && Array.isArray(state.output[kind])
      ? state.output[kind]
      : [];
    const target = str(id, '');
    if (target === '') return false;
    const next = list.filter((item) => str(item?.id) !== target);
    if (next.length === list.length) return false;
    state.output[kind] = next;
    touch();
    return true;
  }

  /** 交卷后写入错题（同题覆盖，保留已填的错因/笔记/复盘状态）。 */
  function addMistakes(items) {
    const incoming = Array.isArray(items) ? items : [items];
    const nowIso = new Date().toISOString();
    if (!Array.isArray(state.mistakes)) state.mistakes = normalizeMistakes(state.mistakes, nowIso);
    const byKey = new Map();
    for (const entry of state.mistakes) byKey.set(`${entry.source}:${entry.questionId}`, entry);
    let touched = 0;
    for (const raw of incoming) {
      if (raw === null || typeof raw !== 'object') continue;
      const normalized = normalizeMistake(raw, nowIso);
      if (normalized.questionId === '') continue;
      if (normalized.id === '') {
        normalized.id = `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      }
      const key = `${normalized.source}:${normalized.questionId}`;
      const previous = byKey.get(key);
      if (previous) {
        normalized.id = previous.id;
        normalized.cause = previous.cause;
        normalized.note = previous.note;
        normalized.resolved = previous.resolved;
        normalized.resolvedAt = previous.resolvedAt;
        byKey.delete(key);
      }
      byKey.set(key, normalized);
      touched += 1;
    }
    state.mistakes = Array.from(byKey.values()).slice(-MAX_MISTAKES);
    if (touched > 0) touch();
    return touched;
  }

  /** 更新错因 / 笔记 / 复盘状态；返回更新后的条目或 null。 */
  function updateMistake(id, patch = {}) {
    const target = str(id, '');
    if (target === '') return null;
    const item = Array.isArray(state.mistakes) ? state.mistakes.find((entry) => str(entry.id) === target) : null;
    if (!item) return null;
    const source = patch !== null && typeof patch === 'object' ? patch : {};
    if (source.cause !== undefined) {
      item.cause = MISTAKE_CAUSES.includes(source.cause) ? source.cause : '';
    }
    if (source.note !== undefined) item.note = str(source.note, '').slice(0, 1000);
    if (source.resolved !== undefined) {
      item.resolved = source.resolved === true;
      item.resolvedAt = item.resolved ? new Date().toISOString() : null;
    }
    touch();
    return item;
  }

  /** 删除一条错题；返回是否真的删除了。 */
  function deleteMistake(id) {
    const target = str(id, '');
    const list = Array.isArray(state.mistakes) ? state.mistakes : [];
    const next = list.filter((entry) => str(entry.id) !== target);
    if (next.length === list.length) return false;
    state.mistakes = next;
    touch();
    return true;
  }

  /** 新建自定义跟读篇目：按句切分后保存，返回落盘条目。 */
  function addShadowingCustom(input) {
    const source = input !== null && typeof input === 'object' ? input : {};
    const sentences = splitShadowingSentences(source.text);
    if (sentences.length === 0) throw new Error('store.addShadowingCustom: 没有可用的英文句子');
    const item = {
      id: `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      title: str(source.title, '').trim().slice(0, 120) || '自定义跟读',
      addedAt: new Date().toISOString(),
      sentences,
    };
    const list = Array.isArray(state.shadowingCustom) ? state.shadowingCustom : [];
    state.shadowingCustom = [...list, item].slice(-MAX_SHADOWING_CUSTOM);
    touch();
    return item;
  }

  /** 删除自定义跟读篇目；返回是否真的删除了。 */
  function deleteShadowingCustom(id) {
    const target = str(id, '');
    const list = Array.isArray(state.shadowingCustom) ? state.shadowingCustom : [];
    const next = list.filter((item) => str(item.id) !== target);
    if (next.length === list.length) return false;
    state.shadowingCustom = next;
    touch();
    return true;
  }

  /** 深拷贝导出当前 STATE（JSON 安全）。 */
  function exportJson() {
    return JSON.parse(JSON.stringify(state));
  }

  /**
   * 用外部对象整体替换 STATE。校验 version（缺失视为 1，非 1 抛错）。
   * @param {unknown} obj
   * @returns {object} 新的 state
   */
  function importJson(obj) {
    if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) {
      throw new Error('state 必须是对象');
    }
    if (obj.version !== undefined && obj.version !== 1) {
      throw new Error(`不支持的 state.version: ${String(obj.version)}`);
    }
    replaceState(normalizeState(obj, new Date()));
    return state;
  }

  /**
   * 恢复默认状态。
   * @param {{keepProfile?: boolean}|boolean} [options] keepProfile=true 时保留 profile.examDate 与 settings。
   * @returns {object} 新的 state
   */
  function reset(options = {}) {
    const keepProfile = options === true || (options !== null && typeof options === 'object' && options.keepProfile === true);
    const now = new Date();
    const next = defaultState(now);
    if (keepProfile) {
      next.profile.examDate = state.profile?.examDate ?? next.profile.examDate;
      next.profile.examTrack = state.profile?.examTrack ?? next.profile.examTrack;
      next.profile.ieltsTargetBand = state.profile?.ieltsTargetBand ?? next.profile.ieltsTargetBand;
      next.profile.ieltsExamDate = state.profile?.ieltsExamDate ?? next.profile.ieltsExamDate;
      next.profile.skipBasicWords = state.profile?.skipBasicWords ?? next.profile.skipBasicWords;
      next.settings = { ...next.settings, ...(state.settings ?? {}) };
    }
    replaceState(next);
    return state;
  }

  // 契约要求显式 load()，但默认先加载一次，任何调用方忘记 load 也不会丢数据。
  load();

  return {
    state,
    load,
    save,
    scheduleSave,
    cancelScheduledSave,
    flush,
    today,
    bump,
    pushActivity,
    ensureWord,
    removeWord,
    resetWordSrs,
    recordOutput,
    deleteOutput,
    addMistakes,
    updateMistake,
    deleteMistake,
    addShadowingCustom,
    deleteShadowingCustom,
    exportJson,
    importJson,
    reset,
  };
}

export default createStore;
