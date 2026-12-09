#!/usr/bin/env node
/**
 * scripts/build-shadowing.mjs
 *
 * Parse the bilingual speech draft (data/shadowing-source.md) into per-sentence
 * shadowing units and inline them into the client bundle.
 *
 *   node scripts/build-shadowing.mjs            # parse + write outputs
 *   node scripts/build-shadowing.mjs --src <file> --out <json> --part <js>
 *
 * Outputs:
 *   data/shadowing.json            — structured sentence units (reviewable)
 *   src/client/parts/17-shadowing-data.js — const SHADOWING_SCRIPT = {...} inlined
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function argValue(flag, fallback) {
  const index = process.argv.indexOf(flag);
  if (index >= 0 && process.argv[index + 1]) return process.argv[index + 1];
  return fallback;
}

const SOURCE = path.resolve(argValue('--src', path.join(ROOT, 'data', 'shadowing-source.md')));
const OUT_JSON = path.resolve(argValue('--out', path.join(ROOT, 'data', 'shadowing.json')));
const OUT_PART = path.resolve(argValue('--part', path.join(ROOT, 'src', 'client', 'parts', '17-shadowing-data.js')));

const CUE_RE = /【[^】]*】/g;

function extractCues(text) {
  const cues = [];
  const cleaned = String(text || '').replace(CUE_RE, (match) => {
    const label = match.slice(1, -1).trim();
    if (label) cues.push(label);
    return ' ';
  });
  return { text: cleaned.replace(/\s+/g, ' ').trim(), cues };
}

/** Split an English paragraph into sentences without breaking decimals. */
function splitSentencesEn(text) {
  const source = String(text || '').replace(/\s+/g, ' ').trim();
  if (!source) return [];
  const out = [];
  let start = 0;
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    if (ch !== '.' && ch !== '!' && ch !== '?') continue;
    let j = i + 1;
    while (j < source.length && /[)'"”’\]]/.test(source[j])) j += 1;
    if (j >= source.length) break;
    if (!/\s/.test(source[j])) continue;
    let k = j;
    while (k < source.length && /\s/.test(source[k])) k += 1;
    if (k >= source.length) continue;
    if (!/[A-Z0-9"'“‘(\[]/.test(source[k])) continue;
    const piece = source.slice(start, j).trim();
    if (piece) out.push(piece);
    start = j;
    i = j - 1;
  }
  const tail = source.slice(start).trim();
  if (tail) out.push(tail);
  return out.filter((sentence) => sentence.length > 0);
}

/** Split a Chinese paragraph into sentences (keeping punctuation). */
function splitSentencesZh(text) {
  const source = String(text || '').replace(/\s+/g, ' ').trim();
  if (!source) return [];
  const parts = source.match(/[^。！？!?]+[。！？!?]?/g) || [];
  return parts.map((part) => part.trim()).filter((part) => part.length > 0);
}

function countWords(text) {
  return String(text || '')
    .split(/\s+/)
    .filter(Boolean).length;
}

// ---------------------------------------------------------------------------
// English <-> Chinese sentence alignment
//
// The source draft has one English paragraph next to one Chinese paragraph,
// but both sides are split into sentences independently, so the counts rarely
// match: a Chinese sentence often covers several English sentences ("Seven
// lose money. Two break even. Only one makes money." <-> "七个人亏钱，两个人
// 保本，只有一个人赚钱。").  Mapping by index (or by ratio) shifts the whole
// paragraph, so we align with a small dynamic program instead:
//   * a Chinese sentence may cover 1..4 consecutive English sentences,
//   * an English sentence may be left without Chinese (rare),
//   * a Chinese sentence may be left without English (transitions).
// The score combines a length-plausibility term (Chinese is roughly 1.9
// characters per English word), numeric agreement and a domain glossary.
// ---------------------------------------------------------------------------

const WPM = 112; // 源稿声明 110–115 词/分钟，取中值

const ZH_CHARS_PER_EN_WORD = 1.9;

const GLOSSARY = [
  ['market', '市场'], ['money', '钱'], ['lose', '亏'], ['casino', '赌场'],
  ['stock', '股票'], ['stocks', '股票'], ['invest', '投资'], ['investing', '投资'],
  ['profit', '盈利'], ['profitability', '盈利'], ['people', '人'], ['person', '人'],
  ['investor', '投资者'], ['investors', '投资者'], ['retail', '散户'], ['retail', '零售'],
  ['rule', '规则'], ['rules', '规则'], ['risk', '风险'], ['risky', '风险'],
  ['return', '回报'], ['returns', '回报'], ['price', '价格'], ['prices', '价格'],
  ['buy', '买'], ['sell', '卖'], ['company', '公司'], ['companies', '公司'],
  ['industry', '行业'], ['economy', '经济'], ['economic', '经济'], ['growth', '增长'],
  ['decline', '下降'], ['chance', '概率'], ['luck', '运气'], ['skill', '技巧'],
  ['behaviour', '行为'], ['behavior', '行为'], ['habit', '习惯'], ['media', '媒体'],
  ['social', '社会'], ['group', '群体'], ['individual', '个人'], ['gain', '收益'],
  ['loss', '亏损'], ['index', '指数'], ['fund', '基金'], ['saving', '储蓄'],
  ['income', '收入'], ['employment', '就业'], ['training', '培训'], ['opportunity', '机会'],
  ['global', '全球'], ['environment', '环境'], ['decoration', '装饰'], ['proper', '适当'],
  ['enough', '充足'], ['professional', '专业'], ['urban', '城乡'], ['final', '最终'],
  ['express', '表达'], ['jogging', '慢跑'], ['sales agent', '销售代理'], ['garden', '花园'],
  ['kitchen', '厨房'], ['rotate', '旋转'], ['prince', '王子'], ['princess', '公主'],
  ['knight', '骑士'], ['account', '账户'], ['accounts', '账户'], ['data', '数据'],
  ['saying', '说法'], ['feel', '感觉'], ['feeling', '感觉'], ['feel', '像'],
  ['year', '年'], ['percent', '百分之'], ['data', '数据'], ['point', '指向'],
  ['speak', '说'], ['talk', '讲'], ['say', '说'], ['question', '问题'],
  ['answer', '答案'], ['example', '例子'], ['experience', '经历'], ['advice', '建议'],
  ['college', '大学'], ['university', '大学'], ['campus', '校园'], ['library', '图书馆'],
  ['lecture', '讲座'], ['report', '报告'], ['summary', '总结'], ['conclusion', '结论'],
  ['risk-taking', '冒险'], ['gambling', '赌博'], ['gamble', '赌博'], ['gambling', '赌'],
];

const EN_NUMBER_WORDS = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100,
  thousand: 1000, million: 1000000,
};

const ZH_NUMBER_CHARS = {
  零: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8,
  九: 9, 十: 10, 百: 100, 千: 1000, 万: 10000,
};

function enNumbers(text) {
  const found = new Set();
  const source = String(text || '').toLowerCase();
  for (const match of source.match(/\d+(?:\.\d+)?/g) || []) found.add(match);
  for (const match of source.match(/[a-z]+/g) || []) {
    if (EN_NUMBER_WORDS[match] !== undefined) found.add(String(EN_NUMBER_WORDS[match]));
  }
  return found;
}

function zhNumbers(text) {
  const found = new Set();
  const source = String(text || '');
  for (const match of source.match(/\d+(?:\.\d+)?/g) || []) found.add(match);
  for (const ch of source) {
    if (ZH_NUMBER_CHARS[ch] !== undefined) found.add(String(ZH_NUMBER_CHARS[ch]));
  }
  return found;
}

function glossaryHits(enText, zhText) {
  const en = String(enText || '').toLowerCase();
  const zh = String(zhText || '');
  let hits = 0;
  for (const [term, zhTerm] of GLOSSARY) {
    if (en.includes(term) && zh.includes(zhTerm)) hits += 1;
  }
  return hits;
}

/** Score how well one (or several) English sentences match a Chinese sentence. */
function pairScore(enTexts, zhText) {
  const enText = enTexts.join(' ');
  const enWords = countWords(enText);
  const zhChars = (String(zhText || '').match(/[\u4e00-\u9fff]/g) || []).length;
  const expected = Math.max(1, enWords * ZH_CHARS_PER_EN_WORD);
  const ratio = zhChars / expected;
  let score = -Math.abs(Math.log(Math.max(0.12, ratio)));
  const enNums = enNumbers(enText);
  const zhNums = zhNumbers(zhText);
  if (enNums.size && zhNums.size) {
    let shared = 0;
    for (const value of enNums) if (zhNums.has(value)) shared += 1;
    score += shared ? 2.4 : -2.0;
  } else if (!enNums.size && !zhNums.size) {
    score += 0.15;
  }
  score += Math.min(3, glossaryHits(enText, zhText) * 0.75);
  return score;
}

const SKIP_EN = -0.55;
const SKIP_ZH = -0.85;

/**
 * Align English and Chinese sentences.
 * Returns an array of { enIndex, zhIndexes } — one entry per English sentence.
 */
function alignSentences(enSentences, zhSentences) {
  const n = enSentences.length;
  const m = zhSentences.length;
  if (!n) return [];
  if (!m) return enSentences.map((_, index) => ({ enIndex: index, zhIndexes: [] }));

  const NEG = -Infinity;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(NEG));
  const back = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(null));
  dp[0][0] = 0;

  for (let i = 0; i <= n; i += 1) {
    for (let j = 0; j <= m; j += 1) {
      const current = dp[i][j];
      if (current === NEG) continue;
      // One Chinese sentence may cover several English sentences.
      for (let k = 1; k <= 4 && i + k <= n; k += 1) {
        const group = enSentences.slice(i, i + k);
        const score = current + pairScore(group, zhSentences[j]);
        if (score > dp[i + k][j + 1]) {
          dp[i + k][j + 1] = score;
          back[i + k][j + 1] = { from: [i, j], kind: 'match', k };
        }
      }
      // Skip one English sentence (no Chinese counterpart).
      if (i < n && current + SKIP_EN > dp[i + 1][j]) {
        dp[i + 1][j] = current + SKIP_EN;
        back[i + 1][j] = { from: [i, j], kind: 'skipEn' };
      }
      // Skip one Chinese sentence (transition without English counterpart).
      if (j < m && current + SKIP_ZH > dp[i][j + 1]) {
        dp[i][j + 1] = current + SKIP_ZH;
        back[i][j + 1] = { from: [i, j], kind: 'skipZh' };
      }
    }
  }

  const steps = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    const step = back[i][j];
    if (!step) break;
    steps.push(step);
    const [pi, pj] = step.from;
    i = pi;
    j = pj;
  }
  steps.reverse();

  const result = enSentences.map((_, index) => ({ enIndex: index, zhIndexes: [], shared: false }));
  let enCursor = 0;
  let zhCursor = 0;
  for (const step of steps) {
    if (step.kind === 'match') {
      const zhIndex = zhCursor;
      for (let offset = 0; offset < step.k; offset += 1) {
        const enIndex = enCursor + offset;
        if (!result[enIndex]) continue;
        result[enIndex].zhIndexes = [zhIndex];
        result[enIndex].shared = offset > 0;
      }
      enCursor += step.k;
      zhCursor += 1;
    } else if (step.kind === 'skipEn') {
      enCursor += 1;
    } else {
      zhCursor += 1;
    }
  }
  return result;
}

function makeUnit(sectionId, index, en, zh, cues, notes) {
  const words = countWords(en);
  return {
    id: `${sectionId}-s${index + 1}`,
    en,
    zh: zh || '',
    cues: Array.isArray(cues) ? cues : [],
    notes: Array.isArray(notes) ? notes : [],
    words,
    estimatedSeconds: Math.max(1, Math.round((words / WPM) * 60)),
  };
}

/** Split an English line into sentences, keeping the 【…】 hints with the sentence they follow. */
function splitEnWithCues(line) {
  const marks = [];
  const masked = String(line || '').replace(CUE_RE, (match) => {
    const label = match.slice(1, -1).trim();
    marks.push(label);
    return ` \u27e6${marks.length - 1}\u27e7 `;
  });
  const sentences = splitSentencesEn(masked);
  const out = [];
  for (const sentence of sentences) {
    const cues = [];
    const notes = [];
    const text = sentence
      .replace(/\u27e6(\d+)\u27e7/g, (match, index) => {
        const label = marks[Number(index)];
        if (!label) return ' ';
        if (/^(必留|可砍)$/.test(label)) notes.push(label);
        else cues.push(label);
        return ' ';
      })
      .replace(/\s+/g, ' ')
      .trim();
    if (text) out.push({ text, cues, notes });
  }
  return out;
}

function addParagraph(section, enLines, zhLines) {
  if (!section) return;
  const enList = enLines.map((line) => String(line || '').trim()).filter(Boolean);
  const zhList = zhLines.map((line) => String(line || '').trim()).filter(Boolean);
  enList.forEach((enLine, lineIndex) => {
    const zhInfo = extractCues(zhList[lineIndex] || '');
    const zhSentences = splitSentencesZh(zhInfo.text);
    const enSentences = splitEnWithCues(enLine);
    if (enSentences.length === 0) return;
    const alignment = alignSentences(enSentences.map((item) => item.text), zhSentences);
    alignment.forEach((entry) => {
      const source = enSentences[entry.enIndex];
      const translation = entry.zhIndexes
        .map((index) => zhSentences[index] || '')
        .filter(Boolean)
        .join(' ');
      const unit = makeUnit(
        section.id,
        section.sentences.length,
        source.text,
        translation,
        source.cues,
        source.notes,
      );
      if (entry.shared) unit.zhShared = true;
      if (!translation && zhSentences.length) unit.zhMissing = true;
      section.sentences.push(unit);
    });
  });
}

function parseMarkdown(markdown) {
  const lines = String(markdown || '').split(/\r?\n/);
  const sections = [];
  let current = null;
  let pendingEn = [];
  let pendingZh = [];
  let mode = null;
  let headingCount = 0;
  let inQa = false;

  function flushParagraph() {
    if (!current) {
      pendingEn = [];
      pendingZh = [];
      return;
    }
    if (pendingEn.length > 0 || pendingZh.length > 0) addParagraph(current, pendingEn, pendingZh);
    pendingEn = [];
    pendingZh = [];
  }

  function pushSection(title) {
    flushParagraph();
    headingCount += 1;
    const timeMatch = String(title).match(/（([^）]*\d[^）]*)）/);
    const cleanTitle = String(title).replace(/（[^）]*）\s*$/, '').trim();
    current = {
      id: `sec-${headingCount}`,
      title: cleanTitle || `Section ${headingCount}`,
      time: timeMatch ? timeMatch[1].trim() : '',
      sentences: [],
    };
    sections.push(current);
    mode = null;
    inQa = /附录|Q&A|Q&amp;A/i.test(title);
  }

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line === '') {
      // A blank line closes the Chinese translation paragraph; English paragraphs
      // are kept until their matching 中文 block arrives.
      if (mode === 'zh') {
        flushParagraph();
        mode = null;
      }
      continue;
    }
    if (line === '---' || line.startsWith('---')) {
      flushParagraph();
      continue;
    }
    if (line.startsWith('## ')) {
      pushSection(line.slice(3).trim());
      continue;
    }
    if (line.startsWith('# ')) {
      // Document title handled separately.
      continue;
    }
    if (/^\*\*EN\*\*$/.test(line)) {
      flushParagraph();
      mode = 'en';
      continue;
    }
    if (/^\*\*中文\*\*$/.test(line)) {
      mode = 'zh';
      continue;
    }
    // Q&A appendix: "**Q1：...**" starts a new section, "A: ..." is the answer.
    const questionMatch = line.match(/^\*\*(Q\d+[：:][^*]*)\*\*$/);
    if (questionMatch) {
      pushSection(questionMatch[1].trim());
      inQa = true;
      continue;
    }
    const answerMatch = line.match(/^A:\s*(.+)$/);
    if (answerMatch) {
      flushParagraph();
      pendingEn = [answerMatch[1]];
      mode = 'en';
      continue;
    }
    if (/^（.*）$/.test(line) || /^\(.*\)$/.test(line)) {
      flushParagraph();
      pendingZh = [line.replace(/^（|^\(|）$|\)$/g, '')];
      mode = 'zh';
      continue;
    }
    if (inQa) {
      if (mode === 'en') pendingEn.push(line);
      else if (mode === 'zh') pendingZh.push(line);
      continue;
    }
    if (mode === 'en') pendingEn.push(line);
    else if (mode === 'zh') pendingZh.push(line);
  }
  flushParagraph();
  return sections.filter((section) => section.sentences.length > 0);
}

function main() {
  if (!fs.existsSync(SOURCE)) {
    console.error(`[build-shadowing] source not found: ${SOURCE}`);
    process.exit(1);
  }
  const markdown = fs.readFileSync(SOURCE, 'utf8');
  const sections = parseMarkdown(markdown);
  const sentences = sections.reduce((sum, section) => sum + section.sentences.length, 0);
  const words = sections.reduce(
    (sum, section) => sum + section.sentences.reduce((inner, sentence) => inner + sentence.words, 0),
    0,
  );
  const titleLine = (markdown.match(/^#\s+(.+)$/m) || [])[1] || 'Shadowing';
  const subtitleLine = (markdown.match(/^\*\*(中英对照[^*]+)\*\*/m) || [])[1] || '';
  const estimatedSeconds = sections.reduce(
    (sum, section) => sum + section.sentences.reduce((inner, sentence) => inner + sentence.estimatedSeconds, 0),
    0,
  );
  const estimatedMinutes = Math.max(1, Math.round(estimatedSeconds / 60));
  const data = {
    version: 2,
    source: path.basename(SOURCE),
    title: titleLine.trim(),
    subtitle: subtitleLine.trim(),
    generatedAt: new Date().toISOString(),
    meta: {
      wpm: WPM,
      estimatedSeconds,
      estimatedMinutes,
      alignment: 'dp-length-glossary',
    },
    counts: { sections: sections.length, sentences, words, estimatedMinutes },
    sections,
  };

  // Sanity gate: a broken source must not silently replace good data.
  const problems = [];
  if (sections.length < 5) problems.push(`only ${sections.length} sections parsed`);
  if (sentences < 50) problems.push(`only ${sentences} sentences parsed`);
  const missingZh = sections.reduce(
    (sum, section) => sum + section.sentences.filter((sentence) => !sentence.zh).length,
    0,
  );
  if (missingZh > sentences * 0.25) problems.push(`${missingZh}/${sentences} sentences have no Chinese`);
  if (problems.length) {
    console.error(`[build-shadowing] refusing to write output: ${problems.join('; ')}`);
    process.exit(1);
  }

  fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
  fs.writeFileSync(OUT_JSON, `${JSON.stringify(data, null, 2)}\n`);

  const banner = `// AUTO-GENERATED by scripts/build-shadowing.mjs — do not edit by hand.\n// Source: data/shadowing-source.md (bilingual speech draft).\n`;
  const part = `${banner}const SHADOWING_SCRIPT = ${JSON.stringify(data)};\n`;
  fs.mkdirSync(path.dirname(OUT_PART), { recursive: true });
  fs.writeFileSync(OUT_PART, part);

  console.log(
    `[build-shadowing] ${sections.length} sections / ${sentences} sentences / ${words} words ` +
      `(~${data.counts.estimatedMinutes} min @${WPM} wpm, ${missingZh} without Chinese)`,
  );
  console.log(`[build-shadowing] wrote ${path.relative(ROOT, OUT_JSON)} and ${path.relative(ROOT, OUT_PART)}`);
}

main();
