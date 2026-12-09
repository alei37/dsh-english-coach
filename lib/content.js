/**
 * lib/content.js — real CET-6 content loader.
 *
 * The plugin only ships past-paper material now: reading, listening and the
 * shadowing script (plus the pre-generated pronunciation manifest). Files are
 * built by scripts/build-*.mjs into `data/` and served on demand by the Host;
 * this module is the single reader used by routes, agent tools and validation.
 */
import fs from 'node:fs';
import path from 'node:path';

const REAL_FILES = {
  realReading: 'real-reading.json',
  realListening: 'listening-bank.json',
  listeningAnswers: 'listening-answers.json',
  listeningOverrides: 'real-listening-answers.json',
  shadowing: 'shadowing.json',
  shadowingAudio: 'shadowing-audio.json',
};

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function list(value) {
  return Array.isArray(value) ? value : [];
}

function str(value, fallback = '') {
  return typeof value === 'string' ? value : (value === null || value === undefined ? fallback : String(value));
}

export function createContent(dir) {
  const warnings = [];
  const cache = new Map();
  const warned = new Set();

  function warn(message) {
    if (warned.has(message)) return;
    warned.add(message);
    warnings.push(message);
  }

  function readReal(name) {
    if (cache.has(name)) return cache.get(name);
    const file = REAL_FILES[name];
    let value = null;
    try {
      const raw = fs.readFileSync(path.join(dir, file), 'utf8');
      const parsed = JSON.parse(raw);
      value = isRecord(parsed) || Array.isArray(parsed) ? parsed : null;
      if (value === null) warn(`${file} 不是对象/数组`);
    } catch (error) {
      warn(`${file} 读取失败（${error?.code === 'ENOENT' ? '文件不存在' : error?.message ?? error}）`);
    }
    cache.set(name, value);
    return value;
  }

  function readingPapers() {
    const data = readReal('realReading');
    return data && Array.isArray(data.papers) ? data.papers : [];
  }

  function listeningPapers() {
    const data = readReal('realListening');
    if (!isRecord(data)) return [];
    return Object.keys(data).filter((key) => key.charAt(0) !== '_');
  }

  function shadowingScript() {
    const data = readReal('shadowing');
    return isRecord(data) ? data : null;
  }

  function summary() {
    const papers = readingPapers();
    let readingSections = 0;
    for (const paper of papers) readingSections += list(paper && paper.sections).length;
    const listening = listeningPapers();
    let listeningQuestions = 0;
    for (const id of listening) {
      const paper = readReal('realListening')[id];
      for (const section of Object.values(isRecord(paper && paper.sections) ? paper.sections : {})) {
        listeningQuestions += list(section && section.questions).length;
      }
    }
    const script = shadowingScript();
    const shadowingSections = list(script && script.sections).length;
    let shadowingSentences = 0;
    for (const section of list(script && script.sections)) shadowingSentences += list(section && section.sentences).length;
    const audio = readReal('shadowingAudio');
    const shadowingAudioUnits = isRecord(audio) && isRecord(audio.units) ? Object.keys(audio.units).length : 0;
    return {
      readingPapers: papers.length,
      readingSections,
      listeningPapers: listening.length,
      listeningQuestions,
      shadowingSections,
      shadowingSentences,
      shadowingAudioUnits,
    };
  }

  function validateReading(errors) {
    const papers = readingPapers();
    if (papers.length === 0) {
      errors.push('real-reading.json: 没有真题套次');
      return;
    }
    const seen = new Set();
    for (const paper of papers) {
      const id = str(paper && paper.id);
      if (id === '') errors.push('real-reading.json: 套次缺少 id');
      if (seen.has(id)) errors.push(`real-reading.json: 重复的套次 ${id}`);
      seen.add(id);
      for (const section of list(paper && paper.sections)) {
        const sectionId = str(section && section.id);
        const kind = str(section && section.kind);
        if (sectionId === '') errors.push(`${id}: section 缺少 id`);
        if (!['cloze', 'matching', 'careful'].includes(kind)) errors.push(`${sectionId || id}: 非法 kind ${JSON.stringify(kind)}`);
        if (kind === 'cloze' && list(section.parts).length === 0) errors.push(`${sectionId}: parts 为空`);
        if (kind === 'matching' && list(section.statements).length === 0) errors.push(`${sectionId}: statements 为空`);
        if (kind === 'careful' && str(section.passage).trim() === '') errors.push(`${sectionId}: passage 为空`);
      }
    }
    if (papers.length < 10) errors.push(`real-reading.json: 套次过少（${papers.length}）`);
  }

  function validateListening(errors) {
    const ids = listeningPapers();
    if (ids.length === 0) {
      errors.push('listening-bank.json: 没有听力套次');
      return;
    }
    const bank = readReal('realListening');
    for (const id of ids) {
      const paper = bank[id];
      const sections = isRecord(paper && paper.sections) ? paper.sections : {};
      let questions = 0;
      for (const section of Object.values(sections)) questions += list(section && section.questions).length;
      if (questions !== 25) errors.push(`listening-bank.json: ${id} 题数 ${questions} ≠ 25`);
    }
    const manifest = readReal('listeningAnswers');
    if (!isRecord(manifest) || !isRecord(manifest.papers) || Object.keys(manifest.papers).length === 0) {
      errors.push('listening-answers.json: 缺少 papers 答案清单');
    }
  }

  function validateShadowing(errors) {
    const script = shadowingScript();
    if (!script || list(script.sections).length === 0) {
      errors.push('shadowing.json: 没有跟读段落');
      return;
    }
    for (const section of list(script.sections)) {
      for (const sentence of list(section && section.sentences)) {
        if (str(sentence && sentence.en).trim() === '') errors.push(`shadowing.json: ${str(section.id)} 有空句子`);
        if (str(sentence && sentence.id).trim() === '') errors.push(`shadowing.json: ${str(section.id)} 句子缺少 id`);
      }
    }
  }

  function validate() {
    const errors = [];
    validateReading(errors);
    validateListening(errors);
    validateShadowing(errors);
    return { ok: errors.length === 0, errors, counts: summary(), warnings: [...warnings] };
  }

  function reload() {
    cache.clear();
    warned.clear();
    warnings.length = 0;
    return summary();
  }

  return {
    summary,
    validate,
    reload,
    warnings: () => [...warnings],
    dataDir: dir,
    realReading: () => readReal('realReading'),
    realListening: () => readReal('realListening'),
    listeningAnswers: () => readReal('listeningAnswers'),
    listeningOverrides: () => readReal('listeningOverrides'),
    shadowing: () => readReal('shadowing'),
    shadowingAudio: () => readReal('shadowingAudio'),
  };
}

export default createContent;
