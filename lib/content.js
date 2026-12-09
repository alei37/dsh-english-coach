/**
 * lib/content.js — data/*.json 练习内容读取（懒加载 + 缓存 + 容错）
 *
 * 文件缺失、半写入或 JSON 损坏时：告警一次、按空集合处理，绝不让插件激活失败。
 * schema 见 docs/CONTENT-SCHEMA.md。
 */

import fs from 'node:fs';
import path from 'node:path';

const CONTENT_FILES = {
  readingCareful: 'reading-careful.json',
  readingCloze: 'reading-cloze.json',
  readingMatching: 'reading-matching.json',
  listening: 'listening.json',
  listeningLectures: 'listening-lectures.json',
  writing: 'writing.json',
  translation: 'translation.json',
  speaking: 'speaking.json',
  exam: 'exam.json',
};

const READING_KINDS = ['careful', 'cloze', 'matching'];
const LISTENING_KINDS = ['conversation', 'passage', 'lecture'];
const SPEAKING_KINDS = ['read-aloud', 'topic', 'dialogue'];
const WRITING_TYPES = ['essay', 'letter', 'report'];
const RANDOM_KINDS = ['reading', 'listening', 'writing', 'translation', 'speaking'];

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function str(value, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

function arr(value) {
  return Array.isArray(value) ? value : [];
}

function questionCount(passage, kind) {
  if (kind === 'cloze') return arr(passage.blanks).length;
  if (kind === 'matching') return arr(passage.statements).length;
  return arr(passage.questions).length;
}

function listeningQuestionCount(set) {
  return arr(set.questions).length;
}

function shuffle(list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * 创建内容服务。
 * @param {string} dataDir 包内 data 目录绝对路径。
 * @returns {object} 见 CONTRACT §4。
 */
export function createContent(dataDir) {
  if (typeof dataDir !== 'string' || dataDir.trim() === '') {
    throw new Error('createContent: dataDir 不能为空');
  }
  const dir = path.resolve(dataDir);
  let cache = null;
  const warnings = [];
  const warned = new Set();

  function warn(message) {
    if (warned.has(message)) return;
    warned.add(message);
    warnings.push(message);
    console.warn('[dsh-english-coach]', `content: ${message}`);
  }

  function readCollection(file, key) {
    const full = path.join(dir, file);
    let raw;
    try {
      raw = fs.readFileSync(full, 'utf8');
    } catch (err) {
      if (err?.code === 'ENOENT') warn(`缺少内容文件 ${file}，按空集合处理`);
      else warn(`读取内容文件 ${file} 失败（${err?.message ?? err}），按空集合处理`);
      return [];
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      warn(`内容文件 ${file} JSON 解析失败（${err?.message ?? err}），按空集合处理`);
      return [];
    }
    if (Array.isArray(parsed)) return parsed.filter(isRecord);
    if (!isRecord(parsed)) {
      warn(`内容文件 ${file} 根节点不是对象，按空集合处理`);
      return [];
    }
    const list = parsed[key];
    if (!Array.isArray(list)) {
      warn(`内容文件 ${file} 缺少数组字段 ${key}，按空集合处理`);
      return [];
    }
    return list.filter(isRecord);
  }

  // Real CET-6 data used by the agent tools and the `/data/*` routes. These
  // files are produced by scripts/build-*.mjs and may be absent in a slim
  // checkout; callers must tolerate null.
  const REAL_FILES = {
    realReading: 'real-reading.json',
    realListening: 'listening-bank.json',
    listeningAnswers: 'listening-answers.json',
    shadowing: 'shadowing.json',
    shadowingAudio: 'shadowing-audio.json',
  };
  const realCache = new Map();

  function readReal(name) {
    if (realCache.has(name)) return realCache.get(name);
    const file = REAL_FILES[name];
    let value = null;
    try {
      const raw = fs.readFileSync(path.join(dir, file), 'utf8');
      const parsed = JSON.parse(raw);
      value = isRecord(parsed) || Array.isArray(parsed) ? parsed : null;
    } catch (err) {
      if (err?.code !== 'ENOENT') warn(`读取真实数据 ${file} 失败（${err?.message ?? err}）`);
    }
    realCache.set(name, value);
    return value;
  }

  function loadAll() {
    const reading = {
      careful: readCollection(CONTENT_FILES.readingCareful, 'passages').map((p) => ({ ...p, kind: 'careful' })),
      cloze: readCollection(CONTENT_FILES.readingCloze, 'passages').map((p) => ({ ...p, kind: 'cloze' })),
      matching: readCollection(CONTENT_FILES.readingMatching, 'passages').map((p) => ({ ...p, kind: 'matching' })),
    };
    const listening = [
      ...readCollection(CONTENT_FILES.listening, 'sets').map((s) => ({
        ...s,
        kind: LISTENING_KINDS.includes(s.kind) ? s.kind : 'conversation',
      })),
      ...readCollection(CONTENT_FILES.listeningLectures, 'sets').map((s) => ({
        ...s,
        kind: LISTENING_KINDS.includes(s.kind) ? s.kind : 'lecture',
      })),
    ];
    return {
      reading,
      listening,
      writing: readCollection(CONTENT_FILES.writing, 'prompts'),
      translation: readCollection(CONTENT_FILES.translation, 'items'),
      speaking: readCollection(CONTENT_FILES.speaking, 'topics'),
      exam: readCollection(CONTENT_FILES.exam, 'papers'),
    };
  }

  function ensure() {
    if (cache === null) cache = loadAll();
    return cache;
  }

  function readingList() {
    const { reading } = ensure();
    const out = [];
    for (const kind of READING_KINDS) {
      for (const passage of reading[kind]) {
        out.push({
          id: passage.id,
          title: passage.title,
          kind,
          difficulty: passage.difficulty,
          wordCount: passage.wordCount,
          minutes: passage.minutes,
          questionCount: questionCount(passage, kind),
        });
      }
    }
    return out;
  }

  function readingGet(id) {
    if (typeof id !== 'string' || id === '') return null;
    const { reading } = ensure();
    for (const kind of READING_KINDS) {
      const found = reading[kind].find((passage) => passage.id === id);
      if (found !== undefined) return found;
    }
    return null;
  }

  function listeningList() {
    return ensure().listening.map((set) => ({
      id: set.id,
      title: set.title,
      kind: set.kind,
      difficulty: set.difficulty,
      minutes: set.minutes,
      questionCount: listeningQuestionCount(set),
    }));
  }

  function findById(list, id) {
    if (typeof id !== 'string' || id === '') return null;
    return list.find((item) => item.id === id) ?? null;
  }

  function writingList() {
    return ensure().writing.map((prompt) => ({
      id: prompt.id,
      title: prompt.title,
      type: prompt.type,
      minutes: prompt.minutes,
      minWords: prompt.minWords,
      targetBand: prompt.targetBand,
    }));
  }

  function translationList() {
    return ensure().translation.map((item) => ({
      id: item.id,
      title: item.title,
      difficulty: item.difficulty,
      minutes: item.minutes,
    }));
  }

  function speakingList() {
    return ensure().speaking.map((topic) => ({
      id: topic.id,
      title: topic.title,
      kind: topic.kind,
      minutes: topic.minutes,
    }));
  }

  function paperQuestionCounts(paper) {
    const { listening, writing, translation } = ensure();
    const listeningSets = arr(paper.listeningIds)
      .map((id) => findById(listening, id))
      .filter((set) => set !== null);
    const reading = isRecord(paper.reading) ? paper.reading : {};
    const careful = arr(reading.careful).map((id) => findById(ensure().reading.careful, id)).filter(Boolean);
    const cloze = arr(reading.cloze).map((id) => findById(ensure().reading.cloze, id)).filter(Boolean);
    const matching = arr(reading.matching).map((id) => findById(ensure().reading.matching, id)).filter(Boolean);
    return {
      writing: findById(writing, paper.writingId) !== null,
      translation: findById(translation, paper.translationId) !== null,
      listeningQuestions: listeningSets.reduce((sum, set) => sum + listeningQuestionCount(set), 0),
      readingQuestions:
        careful.reduce((sum, p) => sum + arr(p.questions).length, 0) +
        cloze.reduce((sum, p) => sum + arr(p.blanks).length, 0) +
        matching.reduce((sum, p) => sum + arr(p.statements).length, 0),
    };
  }

  function examList() {
    return ensure().exam.map((paper) => {
      const counts = paperQuestionCounts(paper);
      return {
        id: paper.id,
        title: paper.title,
        minutes: paper.minutes,
        listeningCount: counts.listeningQuestions,
        readingCount: counts.readingQuestions,
        questionCount: counts.listeningQuestions + counts.readingQuestions,
      };
    });
  }

  /** 把 paper 的引用展开成完整卷面。 */
  function examGet(id) {
    if (typeof id !== 'string' || id === '') return null;
    const data = ensure();
    const paper = findById(data.exam, id);
    if (paper === null) return null;
    const readingRefs = isRecord(paper.reading) ? paper.reading : {};
    return {
      id: paper.id,
      title: paper.title,
      minutes: paper.minutes,
      sections: {
        writing: findById(data.writing, paper.writingId),
        listening: {
          sets: arr(paper.listeningIds)
            .map((setId) => findById(data.listening, setId))
            .filter((set) => set !== null),
        },
        reading: {
          careful: arr(readingRefs.careful)
            .map((passageId) => findById(data.reading.careful, passageId))
            .filter((p) => p !== null),
          cloze: arr(readingRefs.cloze)
            .map((passageId) => findById(data.reading.cloze, passageId))
            .filter((p) => p !== null),
          matching: arr(readingRefs.matching)
            .map((passageId) => findById(data.reading.matching, passageId))
            .filter((p) => p !== null),
        },
        translation: findById(data.translation, paper.translationId),
      },
    };
  }

  function random(kind, n = 1) {
    const count = Number.isFinite(Number(n)) ? Math.max(1, Math.floor(Number(n))) : 1;
    let pool = [];
    if (kind === 'reading') pool = readingList().map((item) => readingGet(item.id)).filter(Boolean);
    else if (kind === 'listening') pool = ensure().listening;
    else if (kind === 'writing') pool = ensure().writing;
    else if (kind === 'translation') pool = ensure().translation;
    else if (kind === 'speaking') pool = ensure().speaking;
    else return [];
    return shuffle(pool).slice(0, count);
  }

  function summary() {
    const data = ensure();
    return {
      reading: data.reading.careful.length + data.reading.cloze.length + data.reading.matching.length,
      listening: data.listening.length,
      writing: data.writing.length,
      translation: data.translation.length,
      speaking: data.speaking.length,
      exam: data.exam.length,
    };
  }

  // ---------- validate ----------

  function validateReading(errors) {
    const { reading } = ensure();
    const seen = new Set();
    const checkOptions = (label, question) => {
      const options = arr(question.options);
      if (options.length !== 4) errors.push(`${label}: 选项数应为 4，实际 ${options.length}`);
      const keys = options.map((o) => o?.key);
      if (new Set(keys).size !== keys.length) errors.push(`${label}: 选项 key 重复`);
      for (const option of options) {
        if (!['A', 'B', 'C', 'D'].includes(option?.key)) errors.push(`${label}: 非法选项 key ${JSON.stringify(option?.key)}`);
        if (str(option?.text).trim() === '') errors.push(`${label}: 选项 ${String(option?.key)} 文本为空`);
      }
      if (!keys.includes(question.answer)) errors.push(`${label}: answer ${JSON.stringify(question.answer)} 不在选项内`);
      if (str(question.explanation).trim() === '') errors.push(`${label}: 缺少中文解析`);
    };
    for (const passage of reading.careful) {
      const id = str(passage.id);
      if (!id.startsWith('rc-')) errors.push(`仔细阅读 id 非法：${id}`);
      if (seen.has(id)) errors.push(`重复的阅读 id：${id}`);
      seen.add(id);
      if (str(passage.title).trim() === '') errors.push(`${id}: 缺少 title`);
      if (str(passage.text).trim() === '') errors.push(`${id}: 缺少 text`);
      const questions = arr(passage.questions);
      if (questions.length !== 5) errors.push(`${id}: 仔细阅读应有 5 题，实际 ${questions.length}`);
      for (const question of questions) checkOptions(`${id}/${str(question.id, '?')}`, question);
    }
    for (const passage of reading.cloze) {
      const id = str(passage.id);
      if (!id.startsWith('rz-')) errors.push(`选词填空 id 非法：${id}`);
      if (seen.has(id)) errors.push(`重复的阅读 id：${id}`);
      seen.add(id);
      const blankMarks = (str(passage.text).match(/\(\d{1,2}\)_{2,}/g) ?? []).length;
      if (blankMarks !== 10) errors.push(`${id}: 原文应有 10 个 (n)____ 空，实际 ${blankMarks}`);
      const wordBank = arr(passage.wordBank);
      if (wordBank.length !== 15) errors.push(`${id}: wordBank 应有 15 项，实际 ${wordBank.length}`);
      const bankKeys = wordBank.map((w) => w?.key);
      if (new Set(bankKeys).size !== bankKeys.length) errors.push(`${id}: wordBank key 重复`);
      const blanks = arr(passage.blanks);
      if (blanks.length !== 10) errors.push(`${id}: blanks 应有 10 条，实际 ${blanks.length}`);
      const ns = new Set();
      for (const blank of blanks) {
        if (!Number.isInteger(blank?.n) || blank.n < 1 || blank.n > 10) errors.push(`${id}: blank.n 非法 ${JSON.stringify(blank?.n)}`);
        if (ns.has(blank?.n)) errors.push(`${id}: blank.n 重复 ${String(blank?.n)}`);
        ns.add(blank?.n);
        if (!bankKeys.includes(blank?.answer)) errors.push(`${id}: blank ${String(blank?.n)} 的 answer ${JSON.stringify(blank?.answer)} 不在 wordBank 内`);
        if (str(blank?.explanation).trim() === '') errors.push(`${id}: blank ${String(blank?.n)} 缺少中文解析`);
      }
    }
    for (const passage of reading.matching) {
      const id = str(passage.id);
      if (!id.startsWith('rm-')) errors.push(`长篇匹配 id 非法：${id}`);
      if (seen.has(id)) errors.push(`重复的阅读 id：${id}`);
      seen.add(id);
      const paragraphs = arr(passage.paragraphs);
      if (paragraphs.length !== 10) errors.push(`${id}: paragraphs 应有 10 段，实际 ${paragraphs.length}`);
      const paragraphIds = paragraphs.map((p) => p?.id);
      const expected = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
      if (paragraphIds.length === 10 && [...paragraphIds].sort().join('') !== expected.join('')) {
        errors.push(`${id}: paragraphs 的 id 应为 A-J`);
      }
      const statements = arr(passage.statements);
      if (statements.length !== 10) errors.push(`${id}: statements 应有 10 条，实际 ${statements.length}`);
      const answers = statements.map((s) => s?.answer);
      if (answers.length === 10 && [...answers].sort().join('') !== expected.join('')) {
        errors.push(`${id}: statements 的 answer 必须是 A-J 的排列（每段恰好匹配一次）`);
      }
      for (const statement of statements) {
        if (str(statement?.text).trim() === '') errors.push(`${id}: statement ${String(statement?.n)} 文本为空`);
        if (str(statement?.explanation).trim() === '') errors.push(`${id}: statement ${String(statement?.n)} 缺少中文解析`);
      }
    }
  }

  function validateListening(errors) {
    const { listening } = ensure();
    const seen = new Set();
    let totalQuestions = 0;
    for (const set of listening) {
      const id = str(set.id);
      if (!id.startsWith('l-')) errors.push(`听力 id 非法：${id}`);
      if (seen.has(id)) errors.push(`重复的听力 id：${id}`);
      seen.add(id);
      if (!LISTENING_KINDS.includes(set.kind)) errors.push(`${id}: 非法 kind ${JSON.stringify(set.kind)}`);
      if (arr(set.script).length === 0) errors.push(`${id}: script 为空`);
      const questions = arr(set.questions);
      totalQuestions += questions.length;
      for (const question of questions) {
        const options = arr(question.options);
        if (options.length !== 4) errors.push(`${id}/${str(question.id, '?')}: 选项数应为 4`);
        const keys = options.map((o) => o?.key);
        if (!keys.includes(question.answer)) errors.push(`${id}/${str(question.id, '?')}: answer 不在选项内`);
        if (str(question.explanation).trim() === '') errors.push(`${id}/${str(question.id, '?')}: 缺少中文解析`);
      }
    }
    if (listening.length > 0 && totalQuestions !== 25) {
      errors.push(`听力总题数应为 25（8+7+10），实际 ${totalQuestions}`);
    }
  }

  function validateWriting(errors) {
    const seen = new Set();
    for (const prompt of ensure().writing) {
      const id = str(prompt.id);
      if (!id.startsWith('w-')) errors.push(`写作 id 非法：${id}`);
      if (seen.has(id)) errors.push(`重复的写作 id：${id}`);
      seen.add(id);
      if (str(prompt.promptEn).trim() === '') errors.push(`${id}: 缺少 promptEn`);
      if (str(prompt.promptCn).trim() === '') errors.push(`${id}: 缺少 promptCn`);
      if (!WRITING_TYPES.includes(prompt.type)) errors.push(`${id}: 非法 type ${JSON.stringify(prompt.type)}`);
      if (arr(prompt.outline).length === 0) errors.push(`${id}: outline 为空`);
      if (arr(prompt.chunks).length === 0) errors.push(`${id}: chunks 为空`);
      if (str(prompt.sampleEssay).trim() === '') errors.push(`${id}: 缺少 sampleEssay`);
      if (typeof prompt.minWords !== 'number') errors.push(`${id}: minWords 必须是数字`);
    }
  }

  function validateTranslation(errors) {
    const seen = new Set();
    for (const item of ensure().translation) {
      const id = str(item.id);
      if (!id.startsWith('t-')) errors.push(`翻译 id 非法：${id}`);
      if (seen.has(id)) errors.push(`重复的翻译 id：${id}`);
      seen.add(id);
      if (str(item.passageCn).trim() === '') errors.push(`${id}: 缺少 passageCn`);
      if (str(item.referenceEn).trim() === '') errors.push(`${id}: 缺少 referenceEn`);
      if (arr(item.segments).length === 0) errors.push(`${id}: segments 为空`);
    }
  }

  function validateSpeaking(errors) {
    const seen = new Set();
    for (const topic of ensure().speaking) {
      const id = str(topic.id);
      if (!id.startsWith('s-')) errors.push(`口语 id 非法：${id}`);
      if (seen.has(id)) errors.push(`重复的口语 id：${id}`);
      seen.add(id);
      if (!SPEAKING_KINDS.includes(topic.kind)) errors.push(`${id}: 非法 kind ${JSON.stringify(topic.kind)}`);
      if (str(topic.title).trim() === '') errors.push(`${id}: 缺少 title`);
      if (str(topic.promptEn).trim() === '') errors.push(`${id}: 缺少 promptEn`);
      if (topic.kind === 'read-aloud' && str(topic.text).trim() === '') errors.push(`${id}: read-aloud 必须提供 text`);
    }
  }

  function validateExam(errors) {
    const data = ensure();
    const paperIds = new Set();
    const writingIds = new Set(data.writing.map((p) => p.id));
    const translationIds = new Set(data.translation.map((item) => item.id));
    const listeningIds = new Set(data.listening.map((set) => set.id));
    const carefulIds = new Set(data.reading.careful.map((p) => p.id));
    const clozeIds = new Set(data.reading.cloze.map((p) => p.id));
    const matchingIds = new Set(data.reading.matching.map((p) => p.id));
    if (data.exam.length > 0 && data.exam.length !== 3) errors.push(`模考卷应为 3 套，实际 ${data.exam.length}`);
    for (const paper of data.exam) {
      const id = str(paper.id);
      if (paperIds.has(id)) errors.push(`重复的模考 id：${id}`);
      paperIds.add(id);
      if (str(paper.title).trim() === '') errors.push(`${id}: 缺少 title`);
      if (!Number.isFinite(Number(paper.minutes))) errors.push(`${id}: minutes 必须是数字`);
      if (!writingIds.has(paper.writingId)) errors.push(`${id}: writingId ${JSON.stringify(paper.writingId)} 不存在`);
      if (!translationIds.has(paper.translationId)) errors.push(`${id}: translationId ${JSON.stringify(paper.translationId)} 不存在`);
      const ids = arr(paper.listeningIds);
      if (ids.length !== 7) errors.push(`${id}: listeningIds 应有 7 个，实际 ${ids.length}`);
      for (const setId of ids) if (!listeningIds.has(setId)) errors.push(`${id}: 听力 ${JSON.stringify(setId)} 不存在`);
      const reading = isRecord(paper.reading) ? paper.reading : {};
      const groups = [
        ['careful', carefulIds, 2],
        ['cloze', clozeIds, 1],
        ['matching', matchingIds, 1],
      ];
      for (const [name, known, expectedCount] of groups) {
        const refs = arr(reading[name]);
        if (refs.length !== expectedCount) errors.push(`${id}: reading.${name} 应有 ${expectedCount} 个，实际 ${refs.length}`);
        for (const passageId of refs) if (!known.has(passageId)) errors.push(`${id}: reading.${name} 引用 ${JSON.stringify(passageId)} 不存在`);
      }
      const counts = paperQuestionCounts(paper);
      if (counts.listeningQuestions !== 25) errors.push(`${id}: 听力题数应为 25，实际 ${counts.listeningQuestions}`);
      if (counts.readingQuestions !== 30) errors.push(`${id}: 阅读题数应为 30，实际 ${counts.readingQuestions}`);
    }
  }

  /** 校验全部内容（不抛异常）。 */
  function validate() {
    const errors = [];
    validateReading(errors);
    validateListening(errors);
    validateWriting(errors);
    validateTranslation(errors);
    validateSpeaking(errors);
    validateExam(errors);
    return { ok: errors.length === 0, errors, counts: summary(), warnings: [...warnings] };
  }

  /** 强制重新读取 data 目录（开发/测试用）。 */
  function reload() {
    cache = null;
    realCache.clear();
    warned.clear();
    warnings.length = 0;
    return summary();
  }

  return {
    summary,
    realReading: () => readReal('realReading'),
    realListening: () => readReal('realListening'),
    listeningAnswers: () => readReal('listeningAnswers'),
    shadowing: () => readReal('shadowing'),
    shadowingAudio: () => readReal('shadowingAudio'),
    reading: { list: readingList, get: readingGet },
    listening: { list: listeningList, get: (id) => findById(ensure().listening, id) },
    writing: { list: writingList, get: (id) => findById(ensure().writing, id) },
    translation: { list: translationList, get: (id) => findById(ensure().translation, id) },
    speaking: { list: speakingList, get: (id) => findById(ensure().speaking, id) },
    exam: { list: examList, get: examGet },
    random,
    validate,
    reload,
    warnings: () => [...warnings],
    dataDir: dir,
  };
}

export default createContent;
