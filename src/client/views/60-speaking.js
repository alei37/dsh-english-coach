// ===== Speaking (口语批改) =====
// CET-6: free talk, 15-point scale. IELTS: Part 1 / Part 2 (1 min prep + 2 min
// talk) / Part 3, scored on FC/LR/GRA/P in 0.5 bands, with Chinglish rewrites
// and possible follow-up questions. The learner types a transcript or dictates
// it with the browser's speech recognition.

function SpeakingView(props) {
  const profile = props.profile || {};
  const defaultMode = OutTrackMode(profile);
  // 刷新 / 切 Tab 回来：跨轨道取「最新一次草稿」的槽位，mode 与 part 都按它回填，
  // 转写稿与作答计时由 useOutDraft 按同一把 key（含 part）取回。
  const resumeLatest = React.useState(() => OutDraftResumeLatest('speaking', ['cet6', 'ielts']))[0];
  const resumeSlot = (resumeLatest && resumeLatest.slot) || {};
  const resumeMode = (resumeLatest && resumeLatest.mode) || defaultMode;
  const resumePart = ['part1', 'part2', 'part3'].indexOf(resumeLatest && resumeLatest.part) >= 0
    ? resumeLatest.part
    : '';
  const initialPart = resumeMode === 'ielts' ? (resumePart || 'part2') : 'cet';
  const [mode, setMode] = React.useState(resumeMode);
  const [part, setPart] = React.useState(initialPart);
  const [bankId, setBankId] = React.useState(resumeSlot.bankId || '');
  const [prompt, setPrompt] = React.useState(resumeSlot.prompt || '');
  const [transcript, setTranscript] = React.useState('');
  const [interim, setInterim] = React.useState('');
  const [listening, setListening] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [attempt, setAttempt] = React.useState(null);
  const [historyKey, setHistoryKey] = React.useState(0);
  const recognitionRef = React.useRef(null);
  const speakSeconds = mode === 'ielts' ? (part === 'part2' ? 120 : part === 'part3' ? 300 : 240) : 180;
  const prepTimer = useTimer(60);
  const speakTimer = useTimer(speakSeconds);
  const bank = useAsync(() => api.get('/data/open-prompts?kind=speaking'), []);
  const outFocus = useOutReviewFocus(attempt);

  /**
   * 恢复草稿：回填转写稿与「作答」计时；Part 2 的 1 分钟准备计时不恢复，
   * 恢复后一律暂停，要不要继续说交给学习者决定。
   */
  function restoreDraft(saved) {
    const text = String((saved && saved.text) || '');
    if (text === '') return;
    const savedAt = Number(saved && saved.savedAt) || Date.now();
    const elapsed = Math.max(0, (Date.now() - savedAt) / 1000);
    const remaining = (Number(saved && saved.seconds) || 0) - elapsed;
    setTranscript(text);
    speakTimer.reset(Math.max(0, remaining));
  }

  // 每个 mode / part / 题目一份草稿：切 part 时 key 变化，天然互不干扰。
  // 六级口语没有 part 概念，part 恒为 'cet'，与雅思的 part1/2/3 不会撞 key。
  const draft = useOutDraft({
    kind: 'speaking',
    mode,
    part,
    promptId: OutDraftPromptId('', prompt),
    text: transcript,
    seconds: speakTimer.seconds,
    onRestore: restoreDraft,
    slot: { prompt, bankId, part },
  });

  const words = OutWordCount(transcript);
  const targetBand = roundHalf(clampNumber(Number(profile.ieltsTargetBand) || 6.5, 4, 9));

  function stopRecognition() {
    const handle = recognitionRef.current;
    if (handle) handle.stop();
    recognitionRef.current = null;
    setListening(false);
    setInterim('');
  }

  function changeMode(next) {
    stopRecognition();
    const nextPart = next === 'ielts' ? 'part2' : 'cet';
    setMode(next);
    setPart(nextPart);
    setBankId('');
    prepTimer.reset(60);
    speakTimer.reset(next === 'ielts' ? 120 : 180);
  }

  function changePart(next) {
    stopRecognition();
    setPart(next);
    prepTimer.reset(60);
    speakTimer.reset(next === 'part2' ? 120 : next === 'part3' ? 300 : 240);
  }

  function applyPrompt(id) {
    setBankId(id);
    const items = bank.data && Array.isArray(bank.data.items) ? bank.data.items : [];
    const item = items.find((entry) => entry.id === id);
    if (!item) return;
    const nextMode = item.exam === 'ielts' ? 'ielts' : 'cet6';
    const nextPart = ['part1', 'part2', 'part3'].includes(item.subtype) ? item.subtype : (nextMode === 'ielts' ? 'part2' : 'cet');
    setMode(nextMode);
    setPart(nextPart);
    setPrompt(item.prompt || '');
    prepTimer.reset(60);
    speakTimer.reset(nextPart === 'part2' ? 120 : nextPart === 'part3' ? 300 : 240);
  }

  function readPrompt() {
    const text = prompt.trim();
    if (text === '') {
      toast(L('先选或粘贴口语题目', 'Pick or paste a topic first'), 'warn');
      return;
    }
    Speech.speak(text, { rate: 0.92, lang: 'en-US' });
  }

  function toggleRecognition() {
    if (listening) {
      stopRecognition();
      return;
    }
    if (!Speech.recognitionSupported()) {
      toast(L('当前浏览器不支持语音转写，请直接输入转写稿', 'Speech recognition is unavailable here — type the transcript'), 'warn');
      return;
    }
    if (speakTimer.running === false && speakTimer.started === false) speakTimer.start();
    const handle = Speech.startRecognition({
      lang: 'en-US',
      interim: true,
      continuous: true,
      onTranscript: (result) => {
        if (result.final) {
          const finalText = String(result.final || '').trim();
          if (finalText !== '') setTranscript((previous) => (previous ? previous + ' ' + finalText : finalText));
        }
        setInterim(result.interim || '');
      },
      onDone: () => {
        recognitionRef.current = null;
        setListening(false);
        setInterim('');
      },
      onError: (code) => {
        recognitionRef.current = null;
        setListening(false);
        setInterim('');
        toast(L('语音转写出错：' + code, 'Recognition error: ' + code), 'warn');
      },
    });
    if (handle) {
      recognitionRef.current = handle;
      setListening(true);
    }
  }

  function submit() {
    if (busy) return;
    const text = transcript.trim();
    if (text === '') {
      toast(L('先输入（或转写）你的口语作答', 'Add your spoken answer first'), 'warn');
      return;
    }
    setBusy(true);
    const durationSec = speakTimer.started ? Math.max(0, speakSeconds - speakTimer.seconds) : 0;
    api.post('/ai/speaking', {
      mode,
      part: mode === 'ielts' ? part : 'cet',
      prompt: prompt.trim(),
      transcript: text,
      minutes: Math.max(1, Math.round(speakSeconds / 60)),
      durationSec,
    })
      .then((data) => {
        stopRecognition();
        setAttempt(data && data.attempt ? data.attempt : null);
        setHistoryKey((value) => value + 1);
        draft.drop();
        toast(L('批改完成', 'Graded'), 'ok');
      })
      .catch((error) => toast(String(error && error.message ? error.message : error), 'error'))
      .finally(() => setBusy(false));
  }

  function renderConfig() {
    return h(Card, { title: L('题目与设置', 'Topic & settings') },
      h('div', { className: 'ec-out-config' },
        h('div', { className: 'ec-out-config-row' },
          h('span', { className: 'ec-small', style: { fontWeight: 560 } }, L('评分标准', 'Standard')),
          h(Segmented, {
            options: [{ value: 'cet6', label: L('六级 15 分制', 'CET-6 / 15') }, { value: 'ielts', label: 'IELTS 9 分制' }],
            value: mode,
            onChange: changeMode,
          }),
          mode === 'ielts'
            ? h(Segmented, {
              options: [{ value: 'part1', label: 'Part 1' }, { value: 'part2', label: 'Part 2' }, { value: 'part3', label: 'Part 3' }],
              value: part,
              onChange: changePart,
              size: 'sm',
            })
            : null,
          mode === 'ielts' ? h(Pill, { tone: 'ok' }, L('目标 ' + targetBand, 'Target ' + targetBand)) : null,
        ),
        h(OutputBankSelect, { bank, exam: mode, value: bankId, onChange: applyPrompt }),
        h(Field, { label: L('口语题目', 'Speaking topic') },
          h(Textarea, {
            value: prompt,
            onChange: setPrompt,
            rows: 3,
            placeholder: mode === 'ielts'
              ? L('如：Describe a place you like to visit.（可选 Part 2 话题卡）', 'e.g. Describe a place you like to visit.')
              : L('粘贴任意六级口语话题，或自己拟定题目', 'Paste any CET-6 speaking topic or write your own'),
          }),
        ),
        h('div', { className: 'ec-out-config-row' },
          h(Btn, { size: 'sm', variant: 'ghost', icon: 'volume', onClick: readPrompt }, L('朗读题目', 'Read topic')),
          h('span', { className: 'ec-tiny ec-faint' }, L('用浏览器朗读题目，方便跟读', 'Read the topic aloud in your browser')),
        ),
        h('div', { className: 'ec-small ec-muted' },
          mode === 'ielts'
            ? L('雅思口语按 FC、LR、GRA、P 四维评分；P（发音）只能依据转写稿推断，AI 会在总评里说明。Part 2 建议先准备 1 分钟、再连续说 2 分钟。',
              'IELTS speaking uses FC, LR, GRA and P; pronunciation is inferred from the transcript only. Part 2: 1 min prep, 2 min talk.')
            : L('六级口语按流利度、发音、词汇、语法四维评分；可先用语音转写，也可以直接打字。',
              'CET-6 speaking uses fluency, pronunciation, vocabulary and grammar; dictate or type.'),
        ),
      ),
    );
  }

  function renderTimer() {
    return h(Card, { title: L('计时器', 'Timer') },
      h('div', { className: 'ec-out-config-row', style: { alignItems: 'center' } },
        mode === 'ielts' && part === 'part2'
          ? h('div', { className: 'ec-row', style: { gap: 8, alignItems: 'center' } },
            h('span', { className: 'ec-small ec-muted' }, L('准备', 'Prep')),
            h(OutputTimer, {
              seconds: prepTimer.seconds,
              running: prepTimer.running,
              onToggle: () => (prepTimer.running ? prepTimer.stop() : prepTimer.start()),
              onReset: () => prepTimer.reset(60),
            }),
          )
          : null,
        h('div', { className: 'ec-row', style: { gap: 8, alignItems: 'center' } },
          h('span', { className: 'ec-small ec-muted' }, L('作答', 'Talk')),
          h(OutputTimer, {
            seconds: speakTimer.seconds,
            running: speakTimer.running,
            onToggle: () => (speakTimer.running ? speakTimer.stop() : speakTimer.start()),
            onReset: () => speakTimer.reset(speakSeconds),
          }),
          h('span', { className: 'ec-out-counter' }, L('目标时长约 ' + Math.round(speakSeconds / 60) + ' 分钟', 'about ' + Math.round(speakSeconds / 60) + ' min')),
        ),
      ),
    );
  }

  function renderTranscript() {
    return h(Card, { title: L('作答转写', 'Transcript') },
      h('div', { className: 'ec-out-editor' },
        h('div', { className: 'ec-out-config-row' },
          h(Btn, { size: 'sm', variant: listening ? 'danger' : 'outline', icon: listening ? 'pause' : 'mic', onClick: toggleRecognition },
            listening ? L('停止转写', 'Stop dictation') : L('开始语音转写', 'Start dictation')),
          Speech.recognitionSupported()
            ? null
            : h('span', { className: 'ec-tiny ec-faint' }, L('当前浏览器不支持语音识别，可直接打字。', 'No speech recognition — type instead.')),
          h('span', { className: 'ec-out-counter' }, words + ' ' + L('词', 'words')),
        ),
        h(Textarea, {
          value: transcript,
          onChange: setTranscript,
          rows: 8,
          placeholder: L('粘贴或输入你的口语转写稿；也可以点“开始语音转写”边说边识别。', 'Type or paste your spoken answer, or dictate it live.'),
        }),
        interim
          ? h('div', { className: 'ec-small ec-muted' }, L('识别中：', 'Listening: ') + interim)
          : null,
        h(OutputDraftNote, {
          savedAt: draft.savedAt,
          restored: draft.restored,
          seconds: speakTimer.seconds,
          onClear: draft.drop,
        }),
        h('div', { className: 'ec-row', style: { gap: 10, flexWrap: 'wrap' } },
          h(Btn, { variant: 'primary', icon: 'sparkles', disabled: busy, onClick: submit }, busy ? L('批改中…', 'Grading…') : L('交卷批改', 'Submit for grading')),
          h(Btn, { variant: 'ghost', icon: 'rotate', disabled: busy, onClick: () => { setTranscript(''); setAttempt(null); } }, L('清空重来', 'Clear')),
        ),
        h(GradingHint, { active: busy, label: L('AI 正在按口语评分标准批改转写稿', 'AI is grading your transcript') }),
      ),
    );
  }

  function backToEditor() {
    stopRecognition();
    setAttempt(null);
  }

  /** 对照复盘左栏：本次题目与我的转写稿，sticky。 */
  function renderReviewSource() {
    const source = attempt || {};
    const text = String(source.transcript || '');
    const words = OutWordCount(text);
    const partLabel = source.mode === 'ielts'
      ? String(source.part || 'part2').replace('part', 'Part ')
      : L('六级口语', 'CET-6 speaking');
    return h('div', { className: 'ec-out-col ec-out-col-source' },
      h(Card, { title: L('本次题目', 'Prompt'), right: OutModeBadge(source) },
        source.prompt
          ? h('div', { className: 'ec-out-prompt' }, source.prompt)
          : h('div', { className: 'ec-small ec-muted' }, L('本次没有记录题目', 'No prompt was recorded')),
        h('div', { className: 'ec-out-meta' },
          h(Pill, { tone: 'brand' }, partLabel),
          source.minutes ? h('span', { className: 'ec-tiny ec-faint' }, source.minutes + ' ' + L('分钟', 'min')) : null,
        ),
      ),
      h(Card, {
        title: L('我的转写', 'Your transcript'),
        subtitle: words + ' ' + L('词', 'words'),
        right: h(Btn, { size: 'sm', variant: 'outline', icon: 'pen', onClick: backToEditor }, L('返回作答', 'Edit again')),
      },
      h('div', { className: 'ec-out-attempt-text' }, text || L('（无转写记录）', '(no transcript recorded)'))),
    );
  }

  function renderReview() {
    return h('div', {
      className: 'ec-out-workbench ec-out-review',
      id: 'ec-out-review-speaking',
      ref: outFocus.reviewRef,
    },
    renderReviewSource(),
    h('div', { className: 'ec-out-col ec-out-col-main' }, h(OutputFeedback, { attempt })),
    );
  }

  return h('div', { className: 'ec-out' },
    h('div', { className: 'ec-out-head' },
      h('div', { className: 'ec-out-eyebrow' }, h(Icon, { name: 'mic', size: 13 }), L('输出训练 · 口语', 'Output · Speaking')),
      h('div', { className: 'ec-out-title' }, L('口语模拟与批改', 'Speaking studio')),
      h('div', { className: 'ec-out-sub' }, L('六级口语按 15 分制，雅思按 FC/LR/GRA/P 四维；支持浏览器语音转写，也可手输转写稿。', 'CET-6 / IELTS speaking, dictate live or paste a transcript.')),
    ),
    attempt
      ? renderReview()
      : h('div', { className: 'ec-out-workbench', ref: outFocus.workbenchRef },
        h('div', { className: 'ec-out-col ec-out-col-source' }, renderConfig()),
        h('div', { className: 'ec-out-col ec-out-col-main' }, renderTimer(), renderTranscript()),
      ),
    h(OutputHistoryPanel, {
      kind: 'speaking',
      reloadKey: historyKey,
      onOpen: (item) => { setAttempt(item); stopRecognition(); },
      onDeleted: (id) => setAttempt((current) => (current && current.id === id ? null : current)),
    }),
  );
}
