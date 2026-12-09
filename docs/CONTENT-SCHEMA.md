> **已弃用（2026-11）**：生成练习内容已移除，以下 schema 仅作历史参考；当前真题数据见 `docs/CONTRACT.md` 与 `scripts/build-real-reading.mjs`。

# dsh-english-coach — 练习内容 schema（v1）

所有内容文件放在包内 `data/` 目录，UTF-8 JSON，**原创**（CET-6 风格仿真材料，不得使用历年真题原文或他人版权材料）。
难度目标：CET-6（约 6000 词量），语篇真实、有信息量，避免空话套话；题目要有干扰项与解析。
`sampleTranslation` / `translation` / `explanation` / `analysis` 等解释性文字用**中文**；题干/选项/文章用英文。

---

## 1. `data/reading-careful.json` — 仔细阅读（4 篇，每篇 5 题）

```jsonc
{
  "passages": [
    {
      "id": "rc-01",                       // rc-01 … rc-04
      "title": "The Hidden Cost of Convenience",
      "topic": "科技与社会",                // 中文标签
      "difficulty": "cet6",
      "wordCount": 420,                    // 实际词数 ±20
      "minutes": 10,
      "text": "第一段……\n\n第二段……\n\n第三段……",   // 3–5 段，350–450 词，\n\n 分段
      "sampleTranslation": "全文参考译文，段落之间用 \n\n 分隔。",
      "questions": [
        {
          "id": "rc-01-q1",
          "stem": "What does the author suggest about the convenience economy?",
          "options": [
            { "key": "A", "text": "..." },
            { "key": "B", "text": "..." },
            { "key": "C", "text": "..." },
            { "key": "D", "text": "..." }
          ],
          "answer": "B",
          "explanation": "中文解析：定位第 2 段第 3 句……B 项是原文的同义改写；A 项……，C 项偷换概念……"
        }
      ]
    }
  ]
}
```

每篇 5 题（分布：主旨 1、细节 2、推断 1、词义/态度 1），答案分布 A–D 尽量均匀。

---

## 2. `data/reading-cloze.json` — 选词填空（3 篇，每篇 10 空）

```jsonc
{
  "passages": [
    {
      "id": "rz-01",                       // rz-01 … rz-03
      "title": "Why Cities Need More Trees",
      "difficulty": "cet6",
      "wordCount": 260,                    // 200–280 词
      "minutes": 8,
      "text": "……but the (1)____ effect of urban trees is often ignored. …… urban planners must (10)____ ……",
      // 文中恰好 10 个空，写作 (1)____ … (10)____（括号+数字+下划线）
      "wordBank": [
        { "key": "A", "word": "sustainable" },
        { "key": "B", "word": "……" }
        // 恰好 15 个备选词（10 正确 + 5 干扰）；按词性分组标注可省略
      ],
      "blanks": [
        { "n": 1, "answer": "A", "explanation": "中文解析：此处需要形容词修饰 effect；根据下文……" }
        // 恰好 10 条，n=1..10，answer 为 A–O 字母
      ],
      "sampleTranslation": "全文中文参考译文"
    }
  ]
}
```

同一篇内 15 个选项的字母 A–O 与原文 10 个空的对应关系必须自洽：`blanks[n].answer` 指向 `wordBank` 的 key。

---

## 3. `data/reading-matching.json` — 长篇阅读匹配（2 篇，每篇 10 段 + 10 句）

```jsonc
{
  "passages": [
    {
      "id": "rm-01",                       // rm-01 … rm-02
      "title": "How Sleep Shapes Learning",
      "difficulty": "cet6",
      "wordCount": 980,                    // 850–1100 词
      "minutes": 15,
      "paragraphs": [
        { "id": "A", "text": "……" }
        // 恰好 10 段 A–J，每段 80–110 词
      ],
      "statements": [
        { "n": 1, "text": "……", "answer": "D", "explanation": "中文解析：D 段第 2 句提到……" }
        // 恰好 10 条；每段恰好被匹配一次（answer 是 A–J 的排列）
      ]
    }
  ]
}
```

---

## 4. `data/listening.json` — 听力（长对话 2 组 + 篇章 2 组）

```jsonc
{
  "sets": [
    {
      "id": "l-lc-01",                     // l-lc-01, l-lc-02, l-pa-01, l-pa-02
      "kind": "conversation",              // conversation | passage
      "title": "Conversation 1",
      "difficulty": "cet6",
      "minutes": 4,
      "script": [                          // 对话交替；篇章可整段或多段
        { "speaker": "M", "text": "..." },
        { "speaker": "W", "text": "..." },
        { "speaker": "M", "text": "..." }
      ],
      "translation": "全文中文翻译（与 script 对应，可用 \n 分段）",
      "questions": [
        { "id": "l-lc-01-q1", "stem": "...", "options": [ { "key": "A", "text": "..." } ], "answer": "C", "explanation": "中文解析" }
      ]
    }
  ]
}
```

题量：`l-lc-01`/`l-lc-02` 各 4 题；`l-pa-01` 3 题、`l-pa-02` 4 题。对话 350–450 词，篇章 300–400 词。
选项必须 4 个，答案 A–D；解析要点明"听到什么信号词/同义替换"。

---

## 5. `data/listening-lectures.json` — 听力讲座（3 组，共 10 题）

结构同上，`kind: "lecture"`，id 为 `l-lec-01`、`l-lec-02`、`l-lec-03`，题量分别 3、3、4。
讲座稿 550–750 词，学术但可听懂（含 first/another/one more thing 等结构信号词）。

---

## 6. `data/writing.json` — 写作（8 题）

```jsonc
{
  "prompts": [
    {
      "id": "w-01",                        // w-01 … w-08
      "title": "The Value of Learning by Teaching",
      "type": "essay",                     // essay | letter | report
      "promptEn": "Directions: For this part, you are allowed 30 minutes to write an essay on ... You should write at least 150 words but no more than 200 words.",
      "promptCn": "题目中文说明：要求就……写作，不少于 150 词。",
      "minutes": 30,
      "minWords": 150,
      "targetBand": "B",                   // 目标档位
      "outline": [
        { "point": "Introduce the phenomenon", "cn": "开头：提出……现象并给出观点" }
      ],
      "chunks": [
        { "en": "It is widely acknowledged that ...", "cn": "众所周知……" }
        // 4–6 个可复用词块
      ],
      "sampleEssay": "……",                  // 180–230 词，六级高分范文
      "sampleScore": 11.5,                 // 0–15 档（半分）
      "analysis": "中文点评：结构、语言、内容三方面为什么给这个分，范文的亮点句式……",
      "usefulPhrases": ["…", "…"]
    }
  ]
}
```

8 题体裁分布：6 篇 essay（现象解释/观点论证/问题解决各 2），1 篇 letter，1 篇 report。

---

## 7. `data/translation.json` — 汉译英（8 题）

```jsonc
{
  "items": [
    {
      "id": "t-01",                        // t-01 … t-08
      "title": "中国茶文化",
      "difficulty": "cet6",
      "minutes": 25,
      "passageCn": "……5–7 句，140–160 字，文化/社会/科技/教育主题……",
      "referenceEn": "……参考译文，140–180 词……",
      "segments": [
        { "cn": "第一句中文", "en": "参考英译", "notes": "难点：无主句处理 / 四字格 / 文化负载词译法" }
        // 每句一条
      ],
      "keyPoints": ["时间顺序", "定语从句处理", "……"],
      "sampleScore": 10.5
    }
  ]
}
```

8 题主题互不重复：传统文化、城市化、数字生活、终身学习、公共卫生、环境保护、乡村振兴、航天/科技。

---

## 8. `data/speaking.json` — 口语（10 题）

```jsonc
{
  "topics": [
    {
      "id": "s-01",                        // s-01 … s-10
      "kind": "read-aloud",                // read-aloud | topic | dialogue
      "title": "Campus Life: A Short Passage",
      "promptEn": "Read the passage aloud with clear pronunciation and proper intonation.",
      "promptCn": "朗读下面的段落，注意连读、重音与语调。",
      "minutes": 3,
      "text": "……80–120 词短文（read-aloud 必填；topic/dialogue 可省略）……",
      "keywords": ["……", "……"],            // topic 类给 4–6 个提示词
      "sampleAnswer": "……60–120 词示范回答或示范朗读要点……",
      "tips": ["注意 th 音 / 意群停顿 / ……"]
    }
  ]
}
```

分布：4 个 read-aloud、4 个 topic（如"科技对学习的影响""要不要 gap year"等六级口语常见话题）、2 个 dialogue（给场景与角色提示）。

---

## 9. `data/exam.json` — 模考卷面（3 套）

```jsonc
{
  "papers": [
    {
      "id": "exam-1",
      "title": "CET-6 全真模考 · 卷一",
      "minutes": 130,
      "writingId": "w-01",
      "translationId": "t-01",
      "listeningIds": ["l-lc-01", "l-lc-02", "l-pa-01", "l-pa-02", "l-lec-01", "l-lec-02", "l-lec-03"],
      "reading": {
        "careful": ["rc-01", "rc-02"],
        "cloze": ["rz-01"],
        "matching": ["rm-01"]
      }
    }
    // exam-2 / exam-3 用不同 id 组合（避免与卷一重题）
  ]
}
```

3 套卷各引用不同组合：exam-2 用 `w-02/t-02/rc-03+rc-04/rz-02/rm-02` 等；exam-3 复用未被占用的 id 或允许少量重复，但尽量覆盖全部内容。
`content.exam.get(id)` 负责把引用展开成完整卷面（写作题、翻译题、听力 sets、阅读 passages 全量内联）；`reading` 的 careful 必须是 2 篇（10 题）、cloze 1 篇（10 题）、matching 1 篇（10 题），保证阅读共 30 题、听力 25 题（8+7+10 = 25）。

---

## 10. 校验

生成后运行 `node scripts/validate-content.mjs`，必须 `ok: true`。校验内容：
JSON 可解析；id 唯一且符合前缀约定；题量/空数/段数/选项数/答案合法；`listeningIds` 与 `reading` 引用的 id 都存在；`exam` 3 套卷结构完整；`wordBank` 15 项；`blanks` 10 条且 answer 在 wordBank key 内。

**不要**修改 `data/words.json`（词库，Lead 生成）。
