# 内容数据 schema（只保留真题）

插件只发布历年真题与跟读稿。除 `data/words.json` 外，运行时数据都放在 `data/`
并由 Host 按需返回（`/english-coach/api/data/*`，ETag + 内存缓存），不再内联进
`client.js`。所有文件由 `scripts/build-*.mjs` 生成，不要手改。

## 1. `data/real-reading.json`

```js
{
  version: 2,
  counts: { papers, sections, cloze, matching, careful },
  skipped: [{ paperId, type, reason }],
  papers: [{
    id: '2024_06_1', title: '2024.06 第1套', year, month, setIndex,
    sections: [
      // 选词填空
      { id, kind: 'cloze', qnums: [26..35], parts: [{ t } | { n }], wordBank: [{ key, word }], answers: { [n]: 'A' } },
      // 长篇匹配（intro 可为空）
      { id, kind: 'matching', intro, qnums, paragraphs: [{ key, text }], statements: [{ n, text }], answers: { [n]: 'A' } },
      // 仔细阅读（passageNo = 1|2）
      { id, kind: 'careful', passageNo, passage, qnums, questions: [{ n, stem, options: [{ key, text }], answer }] }
    ]
  }]
}
```

生成：`node scripts/build-real-reading.mjs`（源 `CET6_Perfect_Verified.json` +
`CET6_Answer.json`，见脚本顶部说明）。

## 2. `data/listening-bank.json`

```js
{
  '2024_06_1': {
    meta: { year, month, set_num, mp3_file, has_mp3, meta_source },
    total: 25,
    answers: { [q_num]: 'A' },       // 题库自带答案（可能与覆盖答案冲突）
    sections: {
      A: { type, questions: [{ q_num, question?, options: { A, B, C, D } }] },
      B: { ... }, C: { ... }
    }
  },
  _meta: { source, license, generatedAt, schemaVersion, papers, questions }
}
```

生成：`node scripts/build-real-listening.mjs`（题库 + 音频下载；音频在
`data/listening-audio/*.mp3`，默认不要求已下载）。

## 3. `data/listening-answers.json`

合并后的权威答案清单：

```js
{
  version: 1,
  sources: { bank, override },
  counts: { papers, fromBank, fromOverride, unavailable, conflicting, incomplete, conflictQuestions },
  papers: {
    '2024_06_1': {
      answers: { [q_num]: 'A' },
      confidence: 'ok' | 'conflicting' | 'unverified',
      conflictCount, source, notes
    }
  }
}
```

生成：`node scripts/build-listening-answers.mjs`（必须先有前两个文件）。

## 4. `data/real-listening-answers.json`

外部覆盖答案（`Drhm1224/cet6-all-in-one`）：`{ version, count, answers: { [paperId]: { [q_num]: 'A' } } }`。
仅作为构建 `listening-answers.json` 的输入，也通过 `/data/listening-overrides` 暴露给客户端兜底。

## 5. `data/shadowing.json`

```js
{
  version, title, subtitle, counts: { sections, sentences, words, estimatedMinutes },
  sections: [{
    id, title, time,
    sentences: [{ id, en, zh, cues: [], notes: [], words, estimatedSeconds }]
  }]
}
```

生成：`node scripts/build-shadowing.mjs`（源 `data/shadowing-source.md`）。

## 6. `data/shadowing-audio.json`

```js
{ version: 2, source: 'google-translate-tts', count, units: { [sentenceId]: { parts: ['sh-*.mp3'] } } }
```

生成：`node scripts/build-shadowing-audio.mjs`；mp3 存 `data/listening-audio/sh-*.mp3`，
由 `/english-coach/api/media/listening/<file>` 提供。

## 7. 校验

- `node scripts/validate-content.mjs`：结构与题数语义校验。
- `node scripts/validate-real-data.mjs`：元数据/答案冲突/音频体检；`--require-audio`
  要求所有 mp3 已下载。
- `node scripts/verify-client.mjs --strict`：客户端渲染与按需数据文件存在性。
