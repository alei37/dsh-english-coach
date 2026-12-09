/**
 * lib/tools.js — 注册 5 个模型可调用工具（english_*）
 *
 * 工具只操作与 HTTP 路由共享的同一份 store；写操作后落盘。
 * 工具定义形状见 docs/CONTRACT.md §7：parameters 是 JSON Schema，
 * output.schema 描述返回值，output.render 返回 ContentBlock[]（[{type:'text',text}]）。
 */

import { buildQueueWithSuggestions } from './review-queue.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const PRACTICE_KINDS = ['reading', 'listening', 'shadowing'];
const READING_SUBTYPES = ['cloze', 'matching', 'careful'];
const RETIRED_KINDS = ['writing', 'translation', 'speaking', 'exam'];

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function str(value, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function list(value) {
  return Array.isArray(value) ? value : [];
}

function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function daysOverdue(dueIso) {
  const due = Date.parse(str(dueIso));
  if (!Number.isFinite(due)) return 0;
  return Math.max(0, Math.floor((Date.now() - due) / DAY_MS));
}

function textBlock(text) {
  return [{ type: 'text', text }];
}

function renderSafe(render, args, value) {
  try {
    const blocks = render(args, value);
    if (Array.isArray(blocks) && blocks.length > 0) return blocks;
  } catch {
    // 渲染失败时回退到纯文本 JSON。
  }
  try {
    return textBlock(JSON.stringify(value, null, 2));
  } catch {
    return textBlock('（无内容）');
  }
}

// ---------- output schemas（只使用宿主支持的 JSON Schema 子集） ----------

const LOOKUP_OUTPUT = {
  type: 'object',
  properties: {
    word: { type: 'string' },
    phonetic: { type: 'string' },
    translation: { type: 'string' },
    definition: { type: 'string' },
    pos: { type: 'string' },
    collins: { type: 'number' },
    oxford: { type: 'number' },
    tags: { type: 'array', items: { type: 'string' } },
    bnc: { type: 'number' },
    frq: { type: 'number' },
    inBook: { type: 'boolean' },
    srs: { type: 'string' },
    aiAvailable: { type: 'boolean' },
    examples: {
      type: 'array',
      items: {
        type: 'object',
        properties: { en: { type: 'string' }, cn: { type: 'string' } },
        required: ['en', 'cn'],
        additionalProperties: false,
      },
    },
    collocations: { type: 'array', items: { type: 'string' } },
    mnemonic: { type: 'string' },
    nearby: {
      type: 'array',
      items: {
        type: 'object',
        properties: { word: { type: 'string' }, translation: { type: 'string' } },
        required: ['word', 'translation'],
        additionalProperties: false,
      },
    },
  },
  required: [
    'word',
    'phonetic',
    'translation',
    'definition',
    'pos',
    'collins',
    'oxford',
    'tags',
    'bnc',
    'frq',
    'inBook',
    'srs',
    'aiAvailable',
    'examples',
    'collocations',
    'mnemonic',
    'nearby',
  ],
  additionalProperties: false,
};

const VOCAB_ADD_OUTPUT = {
  type: 'object',
  properties: {
    word: { type: 'string' },
    created: { type: 'boolean' },
    due: { type: 'string' },
    totalWords: { type: 'number' },
    translation: { type: 'string' },
  },
  required: ['word', 'created', 'due', 'totalWords', 'translation'],
  additionalProperties: false,
};

const REVIEW_DUE_OUTPUT = {
  type: 'object',
  properties: {
    dueCount: { type: 'number' },
    newCount: { type: 'number' },
    reviewLimit: { type: 'number' },
    newLimit: { type: 'number' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          word: { type: 'string' },
          translation: { type: 'string' },
          due: { type: 'string' },
          daysOverdue: { type: 'number' },
        },
        required: ['word', 'translation', 'due', 'daysOverdue'],
        additionalProperties: false,
      },
    },
    newItems: {
      type: 'array',
      items: {
        type: 'object',
        properties: { word: { type: 'string' }, translation: { type: 'string' } },
        required: ['word', 'translation'],
        additionalProperties: false,
      },
    },
  },
  required: ['dueCount', 'newCount', 'reviewLimit', 'newLimit', 'items', 'newItems'],
  additionalProperties: false,
};

const PROGRESS_OUTPUT = {
  type: 'object',
  properties: {
    streak: {
      type: 'object',
      properties: { current: { type: 'number' }, best: { type: 'number' } },
      required: ['current', 'best'],
      additionalProperties: false,
    },
    today: {
      type: 'object',
      properties: {
        reviews: { type: 'number' },
        newWords: { type: 'number' },
        minutes: { type: 'number' },
      },
      required: ['reviews', 'newWords', 'minutes'],
      additionalProperties: false,
    },
    totalWords: { type: 'number' },
    dueNow: { type: 'number' },
    dueToday: { type: 'number' },
    masteredCount: { type: 'number' },
    accuracy7d: { type: 'number' },
    exam: {
      type: 'object',
      properties: {
        date: { type: 'string' },
        daysLeft: { type: 'number' },
        targetScore: { type: 'number' },
      },
      required: ['date', 'daysLeft', 'targetScore'],
      additionalProperties: false,
    },
    recentActivity: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          at: { type: 'string' },
          kind: { type: 'string' },
          label: { type: 'string' },
        },
        required: ['at', 'kind', 'label'],
        additionalProperties: false,
      },
    },
  },
  required: [
    'streak',
    'today',
    'totalWords',
    'dueNow',
    'dueToday',
    'masteredCount',
    'accuracy7d',
    'exam',
    'recentActivity',
  ],
  additionalProperties: false,
};

const PRACTICE_OUTPUT = {
  type: 'object',
  properties: {
    kind: { type: 'string' },
    id: { type: 'string' },
    title: { type: 'string' },
    instructions: { type: 'string' },
    material: { type: 'string' },
    minutes: { type: 'number' },
    audio: { type: 'string' },
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          qid: { type: 'string' },
          stem: { type: 'string' },
          options: {
            type: 'array',
            items: {
              type: 'object',
              properties: { key: { type: 'string' }, text: { type: 'string' } },
              required: ['key', 'text'],
              additionalProperties: false,
            },
          },
        },
        required: ['qid', 'stem', 'options'],
        additionalProperties: false,
      },
    },
  },
  required: ['kind', 'id', 'title', 'instructions', 'material', 'minutes', 'questions'],
  additionalProperties: false,
};

// ---------- 渲染 ----------

function renderLookup(args, value) {
  const lines = [`## ${value.word} ${value.phonetic !== '' ? `/ ${value.phonetic} /` : ''}`.trim()];
  lines.push('');
  lines.push(`- 释义：${value.translation !== '' ? value.translation.replace(/\n/g, '；') : '（词库无中文释义）'}`);
  if (value.pos !== '') lines.push(`- 词性：${value.pos}`);
  if (value.definition !== '') lines.push(`- 英文释义：${value.definition}`);
  const marks = [];
  if (value.collins > 0) marks.push(`柯林斯 ${value.collins} 星`);
  if (value.oxford === 1) marks.push('牛津 3000 核心词');
  if (value.frq > 0) marks.push(`词频 #${value.frq}`);
  if (marks.length > 0) lines.push(`- 考纲信息：${marks.join(' · ')}`);
  if (value.tags.length > 0) lines.push(`- 标签：${value.tags.join(', ')}`);
  lines.push(`- 生词本：${value.inBook ? `已收录（SRS 状态：${value.srs}）` : '未收录'}`);
  if (value.examples.length > 0) {
    lines.push('', '### 例句');
    for (const example of value.examples) lines.push(`- ${example.en}${example.cn !== '' ? `（${example.cn}）` : ''}`);
  }
  if (value.collocations.length > 0) lines.push('', `### 常见搭配`, value.collocations.map((item) => `- ${item}`).join('\n'));
  if (value.mnemonic !== '') lines.push('', `### 助记`, value.mnemonic);
  if (value.nearby.length > 0) {
    lines.push('', '### 相近词', value.nearby.map((item) => `- ${item.word}：${item.translation}`).join('\n'));
  }
  if (value.aiAvailable === false && value.examples.length === 0) {
    lines.push('', '> 提示：当前未配置 AI 模型，例句/搭配/助记来自本地词库为空；可在设置里配置默认模型后重新查询。');
  }
  return textBlock(lines.join('\n'));
}

function renderVocabAdd(args, value) {
  const head = value.created === true ? `已加入生词本：**${value.word}**` : `生词本中已有：**${value.word}**（未重复添加）`;
  const lines = [head];
  if (value.translation !== '') lines.push(`- 释义：${value.translation.replace(/\n/g, '；')}`);
  lines.push(`- 下次复习时间：${value.due}`);
  lines.push(`- 生词本总量：${value.totalWords} 词`);
  return textBlock(lines.join('\n'));
}

function renderReviewDue(args, value) {
  if (value.items.length === 0 && value.newItems.length === 0) {
    return textBlock('今天没有到期的复习任务，也没有待学新词。可以去阅读或听力里做一次真题练习。');
  }
  const lines = [`今日复习：${value.dueCount} 个到期 · ${value.newCount} 个新词（上限 ${value.reviewLimit} / ${value.newLimit}）`];
  if (value.items.length > 0) {
    lines.push('', '### 到期复习');
    for (const item of value.items) {
      const overdue = item.daysOverdue > 0 ? `，已过期 ${item.daysOverdue} 天` : '，今天到期';
      lines.push(`- **${item.word}**${item.translation !== '' ? ` — ${item.translation.replace(/\n/g, '；')}` : ''}（${overdue.replace(/^，/, '')}）`);
    }
  }
  if (value.newItems.length > 0) {
    lines.push('', '### 待学新词');
    for (const item of value.newItems) {
      lines.push(`- **${item.word}**${item.translation !== '' ? ` — ${item.translation.replace(/\n/g, '；')}` : ''}`);
    }
  }
  return textBlock(lines.join('\n'));
}

function renderProgress(args, value) {
  const examLine = value.exam.date !== '' ? `距 ${value.exam.date} 六级考试还有 **${value.exam.daysLeft}** 天` : '未设置考试日期';
  const lines = [
    `连续打卡 **${value.streak.current}** 天（历史最佳 ${value.streak.best} 天）`,
    `今日：复习 ${value.today.reviews} 词 · 新词 ${value.today.newWords} 个 · ${value.today.minutes} 分钟`,
    `生词本：${value.totalWords} 词（已掌握 ${value.masteredCount}）`,
    `待复习：${value.dueNow} 个到期 / ${value.dueToday} 个今天到期`,
    `近 7 天复习正确率：${Math.round(value.accuracy7d * 100)}%`,
    examLine,
  ];
  if (value.recentActivity.length > 0) {
    lines.push('', '### 最近活动');
    for (const item of value.recentActivity) lines.push(`- ${item.at.slice(0, 16).replace('T', ' ')} · ${item.label}`);
  }
  return textBlock(lines.join('\n'));
}

function renderPractice(args, value) {
  const lines = [`## ${value.title}`, '', `**类型**：${value.kind} · 建议用时 ${value.minutes} 分钟`, '', value.instructions, '', '### 材料', value.material];
  if (value.questions.length > 0) {
    lines.push('', '### 题目（不提供答案）');
    for (const question of value.questions) {
      lines.push('', `**${question.qid}** ${question.stem}`);
      for (const option of question.options) lines.push(`- ${option.key}. ${option.text}`);
    }
  }
  return textBlock(lines.join('\n'));
}

/**
 * 注册工具。
 * @param {{tools:object, store:object, words:object, content:object, srs:object, ai:object|Function}} deps
 * @returns {() => void} 清理函数
 */
export function registerTools({ tools, store, words, content, srs, ai } = {}) {
  if (tools === null || typeof tools !== 'object' || typeof tools.register !== 'function') {
    throw new Error('registerTools: 需要 tools 服务（tools.register）');
  }
  if (store === null || typeof store !== 'object' || !isRecord(store.state)) {
    throw new Error('registerTools: 需要 store');
  }
  const disposers = [];

  function install(definition) {
    const value = { ...definition, output: { ...definition.output, render: (args, result) => renderSafe(definition.output.render, args, result) } };
    const dispose = tools.register(value);
    if (typeof dispose === 'function') disposers.push(dispose);
    return dispose;
  }

  function state() {
    return store.state;
  }

  function getAiModule() {
    try {
      const module = typeof ai === 'function' ? ai() : ai;
      return isRecord(module) ? module : null;
    } catch {
      return null;
    }
  }

  function aiAvailable() {
    const module = getAiModule();
    if (module === null || typeof module.available !== 'function') return false;
    try {
      return module.available() === true;
    } catch {
      return false;
    }
  }

  async function saveState() {
    try {
      if (typeof store.save === 'function') await store.save();
    } catch (err) {
      console.error('[dsh-english-coach]', 'tools: 保存 state 失败', err);
    }
  }

  function wordEntry(word) {
    if (words === null || typeof words !== 'object' || typeof words.get !== 'function') return null;
    try {
      return words.get(word) ?? null;
    } catch {
      return null;
    }
  }

  function totalWords() {
    return isRecord(state().words) ? Object.keys(state().words).length : 0;
  }

  function contentItem(kind, id) {
    const group = content?.[kind];
    if (group === null || typeof group !== 'object') return null;
    if (id !== '') {
      try {
        return group.get?.(id) ?? null;
      } catch {
        return null;
      }
    }
    let items = [];
    try {
      items = list(content?.random?.(kind, 1));
    } catch {
      items = [];
    }
    if (items.length > 0) return items[0];
    try {
      const listed = list(group.list?.());
      if (listed.length === 0) return null;
      return group.get?.(listed[0].id) ?? null;
    } catch {
      return null;
    }
  }

  function firstTranslation(word) {
    const entry = wordEntry(word);
    return entry !== null ? str(entry.translation) : '';
  }

  // ---------- english_lookup ----------

  install({
    name: 'english_lookup',
    description:
      '查询一个英文单词的词典信息：音标、中文释义、英文释义、词性、柯林斯星级、四六级考纲标签、词频，并提示是否已在生词本。用户问某个单词是什么意思、怎么用、什么级别、要不要背时使用。AI 可用时附例句与助记。',
    parameters: {
      type: 'object',
      properties: {
        word: { type: 'string', description: '要查询的英文单词（大小写不敏感）' },
        context: { type: 'string', description: '可选：遇到该词的句子上下文，帮助给出更贴切的讲解' },
      },
      required: ['word'],
      additionalProperties: false,
    },
    output: {
      schema: LOOKUP_OUTPUT,
      render: renderLookup,
    },
    async execute(args) {
      const word = str(args?.word).trim();
      if (word === '') throw new Error('english_lookup: 缺少 word 参数');
      const entry = wordEntry(word);
      if (entry === null) {
        const nearby = list(words?.search?.(word, 5)).map((item) => str(item?.word)).filter((item) => item !== '');
        throw new Error(`词库中未收录 "${word}"${nearby.length > 0 ? `（相近词：${nearby.join(', ')}）` : ''}`);
      }
      const key = word.toLowerCase();
      const card = isRecord(state().words) ? state().words[key] : undefined;
      let detail = null;
      const module = getAiModule();
      if (aiAvailable() && typeof module?.wordDetail === 'function') {
        try {
          detail = await module.wordDetail({ word: str(entry.word, word), context: str(args?.context) });
        } catch (err) {
          console.error('[dsh-english-coach]', 'tools.english_lookup: AI 讲解失败，降级为本地词库', err);
        }
      }
      const examples = list(detail?.examples)
        .map((item) => ({ en: str(item?.en), cn: str(item?.cn) }))
        .filter((item) => item.en !== '');
      let nearbyWords = [];
      try {
        nearbyWords = list(words?.nearby?.(str(entry.word, word), 6)).map((item) => ({
          word: str(item?.word),
          translation: str(item?.translation),
        }));
      } catch {
        nearbyWords = [];
      }
      return {
        word: str(entry.word, word),
        phonetic: str(entry.phonetic),
        translation: str(entry.translation),
        definition: str(entry.definition),
        pos: str(entry.pos),
        collins: num(entry.collins),
        oxford: num(entry.oxford),
        tags: list(entry.tags).map((item) => str(item)),
        bnc: num(entry.bnc),
        frq: num(entry.frq),
        inBook: card !== undefined,
        srs: str(card?.srs?.state, 'none'),
        aiAvailable: detail !== null,
        examples,
        collocations: list(detail?.collocations).map((item) => str(item)),
        mnemonic: str(detail?.mnemonic),
        nearby: nearbyWords,
      };
    },
  });

  // ---------- english_vocab_add ----------

  install({
    name: 'english_vocab_add',
    description:
      '把一个英文单词加入生词本（幂等）。用户表示想记住、收藏、加入计划某个单词时使用；已存在时不会重复添加，created 为 false。',
    parameters: {
      type: 'object',
      properties: {
        word: { type: 'string', description: '要加入生词本的英文单词' },
        context: { type: 'string', description: '可选：遇到该词的句子，便于以后复习时回忆语境' },
        translation: { type: 'string', description: '可选：用户给出的中文释义' },
      },
      required: ['word'],
      additionalProperties: false,
    },
    output: {
      schema: VOCAB_ADD_OUTPUT,
      render: renderVocabAdd,
    },
    async execute(args) {
      const word = str(args?.word).trim();
      if (word === '') throw new Error('english_vocab_add: 缺少 word 参数');
      const entry = wordEntry(word);
      const result = store.ensureWord(word, {
        entry,
        context: str(args?.context).slice(0, 500),
        contextTranslation: str(args?.translation).slice(0, 500),
        source: 'tool',
      });
      if (result.created) {
        store.pushActivity({
          kind: 'word',
          label: `加入生词本：${result.card.word}`,
          detail: str(entry?.translation, str(args?.translation)),
        });
        await saveState();
      }
      return {
        word: str(result.card.word, word),
        created: result.created,
        due: str(result.card?.srs?.due),
        totalWords: totalWords(),
        translation: str(entry?.translation, str(args?.translation)),
      };
    },
  });

  // ---------- english_review_due ----------

  install({
    name: 'english_review_due',
    description:
      '查看今天到期的复习单词与待学新词，含权威释义和到期天数。用户问“今天要复习什么 / 还有多少词没复习 / 我的复习队列”时使用。',
    parameters: {
      type: 'object',
      properties: {
        limit: { type: 'integer', description: '最多返回多少个到期单词，默认 10，范围 1-50' },
      },
      additionalProperties: false,
    },
    output: {
      schema: REVIEW_DUE_OUTPUT,
      render: renderReviewDue,
    },
    execute(args) {
      const limit = clampInt(args?.limit, 1, 50, 10);
      const profile = isRecord(state().profile) ? state().profile : {};
      const queue = buildQueueWithSuggestions({ store, srs, words });
      const items = list(queue.reviews)
        .slice(0, limit)
        .map((item) => {
          const word = str(item?.word, str(item?.card?.word));
          return {
            word,
            translation: firstTranslation(word),
            due: str(item?.due, str(item?.srs?.due)),
            daysOverdue: daysOverdue(item?.due ?? item?.srs?.due),
          };
        });
      const newItems = list(queue.news)
        .slice(0, Math.min(limit, 20))
        .map((item) => {
          const word = str(item?.word, str(item?.card?.word));
          return { word, translation: firstTranslation(word) };
        });
      return {
        dueCount: list(queue.reviews).length,
        newCount: list(queue.news).length,
        reviewLimit: num(profile.dailyReviewLimit, 200),
        newLimit: num(profile.dailyNewWords, 20),
        items,
        newItems,
      };
    },
  });

  // ---------- english_progress ----------

  install({
    name: 'english_progress',
    description:
      '查看六级备考进度：连续打卡、今日完成量、生词总数、待复习数、已掌握数、近 7 天正确率、考试倒计时与最近活动。用户问学习情况、进度、打卡时使用。',
    parameters: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    output: {
      schema: PROGRESS_OUTPUT,
      render: renderProgress,
    },
    execute() {
      let stats = {};
      try {
        if (typeof srs?.stats === 'function') stats = srs.stats(state(), new Date()) ?? {};
      } catch (err) {
        console.error('[dsh-english-coach]', 'tools.english_progress: 统计失败', err);
      }
      const activity = list(state().activity)
        .slice(-5)
        .reverse()
        .map((item) => ({ at: str(item?.at), kind: str(item?.kind), label: str(item?.label) }));
      return {
        streak: {
          current: num(stats?.streak?.current),
          best: num(stats?.streak?.best),
        },
        today: {
          reviews: num(stats?.today?.reviews),
          newWords: num(stats?.today?.newWords),
          minutes: num(stats?.today?.minutes),
        },
        totalWords: num(stats?.totalWords, totalWords()),
        dueNow: num(stats?.dueNow),
        dueToday: num(stats?.dueToday),
        masteredCount: num(stats?.masteredCount),
        accuracy7d: num(stats?.accuracy7d),
        exam: {
          date: str(stats?.exam?.date, str(state().profile?.examDate)),
          daysLeft: num(stats?.exam?.daysLeft),
          targetScore: num(stats?.exam?.targetScore, 500),
        },
        recentActivity: activity,
      };
    },
  });

  // ---------- english_practice ----------

  const PRACTICE_RETIRED_HINT = '写作/翻译/口语/模考练习已下线（真题化改造后不再提供）；请改用 reading / listening / shadowing。';

  /** Flatten the real reading bank into {paper, section} pairs. */
  function realReadingSections() {
    const data = content?.realReading?.();
    const out = [];
    for (const paper of list(data?.papers)) {
      for (const section of list(paper?.sections)) {
        if (isRecord(section)) out.push({ paper, section });
      }
    }
    return out;
  }

  function pickReadingSection(subtype, id) {
    const all = realReadingSections();
    if (all.length === 0) throw new Error('english_practice: 真题阅读数据缺失（data/real-reading.json 不存在或为空）');
    if (id !== '') {
      const found = all.find((item) => str(item.section?.id) === id);
      if (!found) throw new Error(`english_practice: 没有 id=${id} 的真题阅读`);
      return found;
    }
    const pool = subtype === '' ? all : all.filter((item) => str(item.section?.kind) === subtype);
    if (pool.length === 0) throw new Error(`english_practice: 没有 ${subtype} 类型的真题阅读`);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function clozeMaterial(section) {
    const chunks = list(section?.parts);
    if (chunks.length > 0) {
      return chunks.map((part) => (part && part.n !== undefined ? `(${part.n})____` : str(part?.t))).join('');
    }
    return str(section?.text);
  }

  function readingPractice({ paper, section }) {
    const kind = str(section?.kind, 'careful');
    const title = `${str(paper?.title, str(paper?.id))} · ${kind === 'cloze' ? '选词填空' : kind === 'matching' ? '长篇匹配' : '仔细阅读'}`;
    if (kind === 'cloze') {
      const bank = list(section.wordBank).map((item) => ({ key: str(item?.key), text: str(item?.word) }));
      const questions = list(section.parts)
        .filter((part) => part && part.n !== undefined)
        .map((part) => ({
          qid: String(part.n),
          stem: `为文中第 ${String(part.n)} 个空选择正确的词`,
          options: bank,
        }));
      return {
        kind: 'reading',
        id: str(section.id),
        title,
        instructions: '选词填空：从 15 个备选词中为文中 10 个空选出正确答案（不提供答案）。',
        material: clozeMaterial(section),
        minutes: 8,
        questions,
      };
    }
    if (kind === 'matching') {
      const material = list(section.paragraphs)
        .map((paragraph) => `${str(paragraph?.key)}. ${str(paragraph?.text)}`)
        .join('\n\n');
      const questions = list(section.statements).map((statement) => ({
        qid: String(statement?.n ?? ''),
        stem: str(statement?.text),
        options: [],
      }));
      return {
        kind: 'reading',
        id: str(section.id),
        title,
        instructions: '长篇阅读匹配：把 10 条陈述与段落 A-J 一一匹配（不提供答案）。',
        material,
        minutes: 10,
        questions,
      };
    }
    const questions = list(section.questions).map((question) => ({
      qid: String(question?.n ?? ''),
      stem: str(question?.stem),
      options: list(question?.options).map((option) => ({ key: str(option?.key), text: str(option?.text) })),
    }));
    return {
      kind: 'reading',
      id: str(section.id),
      title,
      instructions: '仔细阅读：阅读文章后回答 5 道选择题（不提供答案）。',
      material: str(section.passage),
      minutes: 9,
      questions,
    };
  }

  function realListeningBank() {
    const bank = content?.realListening?.();
    return isRecord(bank) ? bank : null;
  }

  function pickListeningPaper(id) {
    const bank = realListeningBank();
    const ids = bank === null ? [] : Object.keys(bank).filter((key) => key.charAt(0) !== '_');
    if (ids.length === 0) throw new Error('english_practice: 真题听力数据缺失（data/listening-bank.json 不存在或为空）');
    const paperId = id !== '' ? id : ids[Math.floor(Math.random() * ids.length)];
    const paper = bank[paperId];
    if (!isRecord(paper)) throw new Error(`english_practice: 没有 id=${paperId} 的真题听力`);
    return { paperId, paper };
  }

  function listeningPractice({ paperId, paper }) {
    const meta = isRecord(paper.meta) ? paper.meta : {};
    const questions = [];
    for (const section of Object.values(isRecord(paper.sections) ? paper.sections : {})) {
      for (const question of list(section?.questions)) {
        const options = isRecord(question?.options) ? question.options : {};
        questions.push({
          qid: String(question?.q_num ?? questions.length + 1),
          stem: str(question?.question) !== '' ? str(question.question) : '（题目在音频中朗读）',
          options: ['A', 'B', 'C', 'D']
            .map((key) => ({ key, text: str(options[key]) }))
            .filter((option) => option.text !== ''),
        });
      }
    }
    const audio = str(meta.mp3_file);
    const stamp = `${str(meta.year)}.${str(meta.month)} 第 ${str(meta.set_num, '1')} 套`;
    return {
      kind: 'listening',
      id: paperId,
      title: `CET-6 真题听力 ${stamp}`,
      instructions: audio === ''
        ? '真题听力：题干在音频中朗读，卷面只保留选项。请先播放音频，再作答；不提供答案。'
        : `真题听力：题干在音频中朗读，卷面只保留选项。音频文件 data/listening-audio/${audio}（未下载时可用 node scripts/build-real-listening.mjs 获取）。不提供答案。`,
      material: audio === '' ? '（该套暂无音频文件）' : `音频：data/listening-audio/${audio}`,
      audio,
      minutes: 30,
      questions,
    };
  }

  function shadowingPractice(id) {
    const script = content?.shadowing?.();
    const sections = list(script?.sections);
    if (sections.length === 0) throw new Error('english_practice: 跟读数据缺失（data/shadowing.json 不存在或为空）');
    const section = id !== '' ? sections.find((item) => str(item?.id) === id) : sections[0];
    if (!section) throw new Error(`english_practice: 没有 id=${id} 的跟读段落`);
    const material = list(section.sentences)
      .map((sentence) => `${str(sentence?.en)}\n${str(sentence?.zh)}`)
      .join('\n\n');
    return {
      kind: 'shadowing',
      id: str(section.id),
      title: `${str(script?.title, '跟读')} · ${str(section.title, str(section.id))}`,
      instructions: '影子跟读：先听标准发音，再逐句跟读并录音回放对比；中英对照仅作理解。',
      material,
      minutes: Math.max(1, Math.round(num(section.sentences?.length, 0) * 0.4)),
      questions: [],
    };
  }

  install({
    name: 'english_practice',
    description:
      '获取一道六级真题练习（阅读 / 听力 / 跟读）：阅读返回真题文章与题目、听力返回音频提示与选项、跟读返回中英句段。不返回答案。用户想练一题、开始专项训练或换一道题时使用。',
    parameters: {
      type: 'object',
      properties: {
        kind: {
          type: 'string',
          enum: PRACTICE_KINDS,
          description: '练习类型：reading / listening / shadowing',
        },
        subtype: {
          type: 'string',
          enum: READING_SUBTYPES,
          description: '可选：reading 的题型 cloze / matching / careful；不传则随机',
        },
        id: { type: 'string', description: '可选：指定真题 id；不传则随机抽一道' },
      },
      required: ['kind'],
      additionalProperties: false,
    },
    output: {
      schema: PRACTICE_OUTPUT,
      render: renderPractice,
    },
    async execute(args) {
      const kind = str(args?.kind).trim().toLowerCase();
      if (RETIRED_KINDS.includes(kind)) throw new Error(PRACTICE_RETIRED_HINT);
      if (!PRACTICE_KINDS.includes(kind)) {
        throw new Error(`english_practice: kind 必须是 ${PRACTICE_KINDS.join(' / ')}`);
      }
      const id = str(args?.id).trim();
      const subtype = str(args?.subtype).trim().toLowerCase();
      if (subtype !== '' && !READING_SUBTYPES.includes(subtype)) {
        throw new Error(`english_practice: subtype 必须是 ${READING_SUBTYPES.join(' / ')}`);
      }
      if (kind === 'reading') return { ...readingPractice(pickReadingSection(subtype, id)), audio: '' };
      if (kind === 'listening') return listeningPractice(pickListeningPaper(id));
      return { ...shadowingPractice(id), audio: '' };
    },
  });

  return () => {
    for (const dispose of disposers.reverse()) {
      try {
        dispose();
      } catch (err) {
        console.error('[dsh-english-coach]', 'tools: 注销工具失败', err);
      }
    }
  };
}

export default registerTools;
