#!/usr/bin/env node
/**
 * scripts/smoke.mjs — 对「正在运行的 DSH Web + 已安装的 english-coach 插件」做端到端 HTTP 冒烟测试。
 *
 * 用法：
 *   node scripts/smoke.mjs            # 只读检查 + 一次短文本 AI 批改
 *   node scripts/smoke.mjs --no-ai    # 跳过 AI 调用
 *   node scripts/smoke.mjs --write    # 额外跑写操作（加词→删词、阅读提交），会写入用户数据
 *
 * 环境变量：DSH_WEB_URL（默认 http://127.0.0.1:3080）
 * 退出码：0 = 全绿；1 = 有失败。
 */

import assert from 'node:assert/strict';

const BASE = (process.env.DSH_WEB_URL || 'http://127.0.0.1:3080').replace(/\/+$/, '');
const API = `${BASE}/english-coach/api`;
const WITH_AI = !process.argv.includes('--no-ai');
const WITH_WRITE = process.argv.includes('--write');

let passed = 0;
let failed = 0;
const failures = [];

async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  ok  ${name}`);
  } catch (err) {
    failed += 1;
    failures.push({ name, err });
    console.error(`  FAIL ${name}`);
    console.error(`       ${err instanceof Error ? err.message : String(err)}`);
  }
}

/** 发请求并解包统一信封；HTTP 非 2xx 或 ok:false 都转成异常。 */
async function request(method, path, body, { timeoutMs = 180_000 } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: body === undefined ? { accept: 'application/json' } : { accept: 'application/json', 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await res.text();
  let payload;
  try {
    payload = text === '' ? null : JSON.parse(text);
  } catch {
    throw new Error(`响应不是 JSON（HTTP ${res.status}）：${text.slice(0, 160)}`);
  }
  return { status: res.status, payload };
}

/** 断言成功信封并返回 data。 */
async function getData(method, path, body) {
  const { status, payload } = await request(method, path, body);
  if (payload === null || payload.ok !== true) {
    throw new Error(`${method} ${path} 失败（HTTP ${status}）：${JSON.stringify(payload).slice(0, 240)}`);
  }
  return payload.data;
}

const isObj = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const arr = (value, name) => {
  assert.ok(Array.isArray(value), `${name} 应为数组`);
  return value;
};
const obj = (value, name) => {
  assert.ok(isObj(value), `${name} 应为对象`);
  return value;
};

async function run() {
  console.log(`smoke-live → ${API}${WITH_AI ? '' : '（跳过 AI）'}${WITH_WRITE ? '（含写操作）' : ''}\n`);

  // ---------- 基础 ----------
  await test('health: 插件在运行、词典已加载', async () => {
    const data = await getData('GET', '/health');
    assert.equal(data.ok, true);
    assert.ok(Number(data.wordsLoaded) > 14_000, `wordsLoaded=${data.wordsLoaded}`);
    assert.ok(typeof data.version === 'string' && data.version.length > 0);
  });

  await test('bootstrap: 概况/设置/内容/进度结构完整', async () => {
    const data = await getData('GET', '/bootstrap');
    const profile = obj(data.profile, 'profile');
    assert.match(String(profile.examDate), /^\d{4}-\d{2}-\d{2}$/, 'examDate 应为 YYYY-MM-DD');
    assert.ok(Number(profile.targetScore) >= 425, 'targetScore 应 >= 425');
    assert.ok(Number(profile.dailyNewWords) > 0);
    assert.ok(Number(profile.dailyReviewLimit) > 0);
    const stats = obj(data.stats, 'stats');
    assert.ok(Number.isInteger(stats.totalWords));
    obj(stats.streak, 'stats.streak');
    obj(data.settings, 'settings');
    const summary = obj(data.contentSummary, 'contentSummary');
    assert.equal(Number(summary.reading) || 0, 0, '生成阅读内容已移除');
    assert.equal(Number(summary.listening) || 0, 0, '生成听力内容已移除');
    assert.equal(Number(summary.writing) || 0, 0);
    assert.equal(Number(summary.translation) || 0, 0);
    assert.equal(Number(summary.speaking) || 0, 0);
    assert.equal(Number(summary.exam) || 0, 0);
    obj(data.ai, 'ai');
    assert.equal(typeof data.ai.available, 'boolean');
    assert.equal(arr(data.tabs, 'tabs').length, 7, '页签应为 7 个（真题听力/阅读 + 跟读 + 学习功能）');
    assert.match(String(data.today), /^\d{4}-\d{2}-\d{2}$/, 'today 应为日期字符串');
  });

  await test('health/bootstrap: aiAvailable 与 bootstrap.ai.available 一致', async () => {
    const health = await getData('GET', '/health');
    const boot = await getData('GET', '/bootstrap');
    assert.equal(health.aiAvailable, boot.ai.available);
  });

  await test('media/listening: 本地音频可下载（支持 Range）', async () => {
    const name = 'cet6_2025_06_2.mp3';
    const url = `${BASE}/english-coach/api/media/listening/${encodeURIComponent(name)}`;
    const head = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(20_000) });
    if (head.status === 404) throw new Error('本地音频不存在：先运行 node scripts/build-real-listening.mjs，再重启 dsh web');
    assert.equal(head.status, 200);
    assert.match(String(head.headers.get('content-type')), /audio\/(mpeg|mp4)/, '音频 content-type 应为 audio/mpeg 或 audio/mp4（容器嗅探）');
    assert.equal(head.headers.get('accept-ranges'), 'bytes');
    const range = await fetch(url, { headers: { range: 'bytes=0-1023' }, signal: AbortSignal.timeout(20_000) });
    assert.equal(range.status, 206);
    const buf = Buffer.from(await range.arrayBuffer());
    assert.equal(buf.length, 1024);
    assert.match(String(range.headers.get('content-range')), /^bytes 0-1023\/\d+$/);
  });

  // ---------- 词汇 ----------
  await test('words/search: 词典命中 + 释义', async () => {
    const data = await getData('GET', '/words/search?q=abandon');
    const results = arr(data.results ?? data.items, 'results');
    assert.ok(results.length > 0, 'abandon 应有搜索结果');
    const hit = results.find((item) => item.word === 'abandon');
    assert.ok(hit, '应包含 abandon');
    assert.ok(typeof hit.translation === 'string' && hit.translation.length > 0);
  });

  await test('words/search: 中文释义反查', async () => {
    const data = await getData('GET', `/words/search?q=${encodeURIComponent('放弃')}`);
    const results = arr(data.results ?? data.items, 'results');
    assert.ok(results.length > 0, '中文关键字应有结果');
  });

  await test('words/list: 生词本分页结构', async () => {
    const data = await getData('GET', '/words/list?limit=3');
    arr(data.items ?? data.words, 'items');
    assert.ok(Number.isInteger(data.total ?? data.count));
  });

  await test('review/queue: 复习队列结构', async () => {
    const data = await getData('GET', '/review/queue');
    arr(data.reviews, 'reviews');
    arr(data.news, 'news');
    obj(data.stats, 'stats');
  });

  // ---------- 阅读（生成题已移除，真题数据内联在客户端） ----------
  await test('reading/list: 生成题已移除，返回空列表', async () => {
    const data = await getData('GET', '/reading/list');
    assert.equal(arr(data.items, 'items').length, 0, '生成阅读题应为空');
    obj(data.history, 'history');
  });

  // ---------- 听力（生成题已移除，真题在真题听力模块） ----------
  await test('listening/list: 生成题已移除，返回空列表', async () => {
    const data = await getData('GET', '/listening/list');
    assert.equal(arr(data.items, 'items').length, 0, '生成听力题应为空');
    obj(data.history, 'history');
  });

  // ---------- 写作 / 翻译 / 口语（生成题已移除） ----------
  await test('writing/translation/speaking: 生成题已移除，列表为空', async () => {
    for (const path of ['/writing/list', '/translation/list', '/speaking/list']) {
      const data = await getData('GET', path);
      assert.equal(arr(data.items, 'items').length, 0, `${path} 应为空`);
      obj(data.history, 'history');
    }
  });

  // ---------- 模考（生成卷已移除） ----------
  await test('exam/list: 生成卷已移除，返回空列表', async () => {
    const data = await getData('GET', '/exam/list');
    assert.equal(arr(data.items, 'items').length, 0);
  });

  await test('exam/history: 历史结构', async () => {
    const data = await getData('GET', '/exam/history');
    arr(data.attempts ?? data.items, 'attempts');
  });

  // ---------- 统计 / 数据 ----------
  await test('stats + activity: 统计与活动流', async () => {
    const stats = await getData('GET', '/stats');
    assert.ok(Number.isInteger(stats.totalWords));
    assert.ok(Array.isArray(stats.heatmap) && stats.heatmap.length === 14);
    const activity = await getData('GET', '/activity?limit=8');
    arr(activity.items ?? activity.activities, 'activity items');
  });

  await test('settings: 读取配置', async () => {
    const data = await getData('GET', '/settings');
    obj(data.settings, 'settings');
    obj(data.profile, 'profile');
  });

  await test('data/export: 可导出完整状态', async () => {
    const data = await getData('GET', '/data/export');
    obj(data, 'export');
    assert.ok(typeof data.version === 'string' || typeof data.version === 'number');
    obj(data.profile, 'export.profile');
    obj(data.words, 'export.words');
  });

  await test('未知路由: 404 + 统一错误信封', async () => {
    const { status, payload } = await request('GET', '/nope');
    assert.ok(status === 404 || (payload && payload.ok === false), `HTTP ${status}`);
    assert.equal(payload.ok, false);
    assert.ok(payload.error && typeof payload.error.code === 'string');
  });

  // ---------- AI ----------
  if (WITH_AI) {
    await test('AI: 短文本写作批改返回结构化反馈', async () => {
      const health = await getData('GET', '/health');
      if (!health.aiAvailable) throw new Error('宿主未配置默认模型，跳过（aiAvailable=false）');
      const data = await getData('POST', '/ai/grade', {
        kind: 'writing',
        text: 'Nowadays, more and more students use short videos to relax. In my opinion, we should use them in a reasonable way and spend more time on study.',
      });
      assert.ok(Number(data.score) >= 0 && Number(data.score) <= 15, `score=${data.score}`);
      assert.ok(typeof data.band === 'string' && data.band.length > 0);
      assert.ok(Array.isArray(data.errors));
      assert.ok(typeof data.summary === 'string' && data.summary.length > 0);
    });

    await test('AI: 查词讲解返回释义与例句', async () => {
      const health = await getData('GET', '/health');
      if (!health.aiAvailable) throw new Error('宿主未配置默认模型，跳过（aiAvailable=false）');
      const data = await getData('POST', '/ai/word', { word: 'meticulous' });
      assert.ok(typeof data.meaning === 'string' && data.meaning.length > 10);
    });
  }

  // ---------- 写操作（可选，会写入用户数据） ----------
  if (WITH_WRITE) {
    // 用真实词库单词，保证 /words/search 能返回该词并携带 inBook 标记。
    const smokeWord = 'abandon';

    await test('words/add: 加入生词本并可被搜索标记 inBook', async () => {
      const added = await getData('POST', '/words/add', { word: smokeWord, context: 'smoke-live test word' });
      assert.ok(typeof added.word === 'string');
      assert.equal(added.created, true, '测试词应为新建（若已存在，先手动从生词本删除再重跑）');
      const search = await getData('GET', `/words/search?q=${smokeWord}`);
      const results = arr(search.results ?? search.items, 'results');
      assert.ok(results.some((item) => item.word === smokeWord && item.inBook), '加入后应为 inBook');
    });

    await test('review/queue: 新词进入队列并可用 /review/grade 评分', async () => {
      const queue = await getData('GET', '/review/queue');
      const news = arr(queue.news, 'news');
      const card = news.find((item) => item.word === smokeWord);
      if (!card) throw new Error('smoketestword 未进入新词队列');
      const graded = await getData('POST', '/review/grade', { word: smokeWord, grade: 'good' });
      assert.ok(obj(graded.srs, 'srs'));
      assert.ok(Number(graded.srs.reps) >= 1, '评分后 reps 应 >= 1');
    });

    await test('words/remove: 清理测试词', async () => {
      const removed = await getData('POST', '/words/remove', { word: smokeWord });
      assert.equal(removed.removed, true);
      const after = await getData('GET', `/words/search?q=${smokeWord}`);
      const results = arr(after.results ?? after.items, 'results');
      const hit = results.find((item) => item.word === smokeWord);
      assert.ok(!hit || hit.inBook === false, '删除后不应 inBook');
    });

    await test('reading/submit: 空答案得 0 分并写入历史', async () => {
      const result = await getData('POST', '/reading/submit', { kind: 'careful', id: 'rc-01', answers: {}, seconds: 5 });
      assert.ok(Number(result.score) === 0);
      assert.ok(Array.isArray(result.details));
      assert.ok(result.history || result.attempt || result.record, '应返回历史/记录');
    });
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

run().catch((err) => {
  console.error(`smoke-live 异常退出：${err instanceof Error ? err.stack : String(err)}`);
  process.exitCode = 1;
});
