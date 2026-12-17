// ===== Writing (写作批改) =====
// CET-6: 15-point essay, 30 minutes, three dimensions (content / organization /
// language). IELTS: Academic Task 1 or Task 2 scored on TR/CC/LR/GRA in 0.5
// bands, with an explicit "what separates you from 6.5 / 7.0" gap. Prompts come
// from the verified past-paper bank, or can be pasted by the learner.

function WritingView(props) {
  const profile = props.profile || {};
  const defaultMode = OutTrackMode(profile);
  // 刷新 / 切 Tab 回来：跨轨道取「最新一次草稿」的槽位（档案默认六级、上次在雅思里写
  // 也能接着写），先按它定 mode/taskType 与题目字段，正文与剩余计时再交给 useOutDraft。
  // 槽位里的草稿已被清空或交卷 drop 掉时，OutDraftResumeLatest 返回 null。
  const resumeLatest = React.useState(() => OutDraftResumeLatest('writing', ['ielts', 'cet6']))[0];
  const resumeSlot = (resumeLatest && resumeLatest.slot) || {};
  const resumeMode = (resumeLatest && resumeLatest.mode) || defaultMode;
  const initialTask = resumeMode === 'ielts'
    ? (resumeSlot.taskType === 'task1' ? 'task1' : 'task2')
    : 'essay';
  const [mode, setMode] = React.useState(resumeMode);
  const [taskType, setTaskType] = React.useState(initialTask);
  const [bankId, setBankId] = React.useState(resumeSlot.bankId || '');
  const [prompt, setPrompt] = React.useState(resumeSlot.prompt || '');
  const [promptCn, setPromptCn] = React.useState(resumeSlot.promptCn || '');
  const [essay, setEssay] = React.useState('');
  const [minutes, setMinutes] = React.useState(initialTask === 'task1' ? 20 : initialTask === 'task2' ? 40 : 30);
  const [busy, setBusy] = React.useState(false);
  const [attempt, setAttempt] = React.useState(null);
  const [historyKey, setHistoryKey] = React.useState(0);
  const timer = useTimer(minutes * 60);
  const bank = useAsync(() => api.get('/data/open-prompts?kind=writing'), []);
  const outFocus = useOutReviewFocus(attempt);

  /** 恢复草稿：回填正文，并把剩余时间扣掉离开期间走过的秒数（保持暂停）。 */
  function restoreDraft(saved) {
    const text = String((saved && saved.text) || '');
    if (text === '') return;
    const savedAt = Number(saved && saved.savedAt) || Date.now();
    const elapsed = Math.max(0, (Date.now() - savedAt) / 1000);
    const remaining = (Number(saved && saved.seconds) || 0) - elapsed;
    setEssay(text);
    timer.reset(Math.max(0, remaining));
  }

  // 每道题 / 每个评分标准一份草稿：换题各存各的，不会互相覆盖。
  const draft = useOutDraft({
    kind: 'writing',
    mode,
    promptId: bankId || OutDraftPromptId('', prompt),
    text: essay,
    seconds: timer.seconds,
    onRestore: restoreDraft,
    slot: { prompt, promptCn, bankId, taskType },
  });

  const words = OutWordCount(essay);
  const minWords = mode === 'ielts' ? (taskType === 'task1' ? 150 : 250) : 150;
  const maxWords = mode === 'ielts' ? 0 : 200;
  const targetBand = mode === 'ielts'
    ? roundHalf(clampNumber(Number(profile.ieltsTargetBand) || 6.5, 4, 9))
    : 'B';

  function changeMode(next) {
    const nextTask = next === 'ielts' ? 'task2' : 'essay';
    const nextMinutes = next === 'ielts' ? 40 : 30;
    setMode(next);
    setTaskType(nextTask);
    setMinutes(nextMinutes);
    timer.reset(nextMinutes * 60);
  }

  function changeTask(nextTask) {
    const nextMinutes = nextTask === 'task1' ? 20 : 40;
    setTaskType(nextTask);
    setMinutes(nextMinutes);
    timer.reset(nextMinutes * 60);
  }

  function applyPrompt(id) {
    setBankId(id);
    const items = bank.data && Array.isArray(bank.data.items) ? bank.data.items : [];
    const item = items.find((entry) => entry.id === id);
    if (!item) return;
    const nextMode = item.exam === 'ielts' ? 'ielts' : 'cet6';
    const nextTask = nextMode === 'ielts' ? (item.subtype === 'task1' ? 'task1' : 'task2') : 'essay';
    const nextMinutes = Number(item.minutes) || (nextMode === 'ielts' ? (nextTask === 'task1' ? 20 : 40) : 30);
    setMode(nextMode);
    setTaskType(nextTask);
    setMinutes(nextMinutes);
    timer.reset(nextMinutes * 60);
    setPrompt(item.prompt || '');
    setPromptCn(item.promptCn || '');
  }

  function toggleTimer() {
    if (timer.running) timer.stop();
    else timer.start();
  }

  function submit() {
    if (busy) return;
    const text = essay.trim();
    if (text === '') {
      toast(L('先写点什么再交卷', 'Write something first'), 'warn');
      return;
    }
    setBusy(true);
    const elapsedSec = timer.started ? Math.max(0, minutes * 60 - timer.seconds) : 0;
    api.post('/ai/writing', {
      mode,
      taskType: mode === 'ielts' ? taskType : 'essay',
      prompt: prompt.trim(),
      promptCn: promptCn.trim(),
      text,
      minutes,
      minWords,
      targetBand,
      elapsedSec,
    })
      .then((data) => {
        setAttempt(data && data.attempt ? data.attempt : null);
        setHistoryKey((value) => value + 1);
        draft.drop();
        toast(L('批改完成', 'Graded'), 'ok');
      })
      .catch((error) => toast(String(error && error.message ? error.message : error), 'error'))
      .finally(() => setBusy(false));
  }

  function renderConfig() {
    return h(Card, { title: L('题目与设置', 'Prompt & settings') },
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
              options: [{ value: 'task1', label: 'Task 1' }, { value: 'task2', label: 'Task 2' }],
              value: taskType,
              onChange: changeTask,
              size: 'sm',
            })
            : null,
          mode === 'ielts'
            ? h(Pill, { tone: 'ok' }, L('目标 ' + targetBand, 'Target ' + targetBand))
            : null,
        ),
        h(OutputBankSelect, { bank, exam: mode, value: bankId, onChange: applyPrompt }),
        h('div', { className: 'ec-grid ec-grid-2' },
          h(Field, { label: L('英文题干', 'Question (English)') },
            h(Input, { value: prompt, onChange: setPrompt, placeholder: L('从上方真题题库选择，或粘贴任意真题题干', 'Pick a verified prompt above or paste your own') }),
          ),
          h(Field, { label: L('题干中文说明（可选）', 'Question notes (optional)') },
            h(Input, { value: promptCn, onChange: setPromptCn, placeholder: L('中文提示/翻译', 'Chinese notes') }),
          ),
        ),
        h('div', { className: 'ec-small ec-muted' },
          mode === 'ielts'
            ? L('Task 1 建议 20 分钟 / 至少 150 词；Task 2 建议 40 分钟 / 至少 250 词。评分会给出 TR、CC、LR、GRA 四维和离目标分差在哪。',
              'Task 1: 20 min / 150+ words. Task 2: 40 min / 250+ words. Scored on TR, CC, LR and GRA with a target gap.')
            : L('六级作文：30 分钟、150–200 词，15 分制；批改会给出内容/结构/语言三维分、逐句病句与升格表达。',
              'CET-6 essay: 30 minutes, 150–200 words, 15-point scale with content / organization / language dimensions.'),
        ),
      ),
    );
  }

  function renderEditor() {
    const overLimit = maxWords > 0 && words > maxWords;
    return h(Card, { title: L('作答', 'Your answer') },
      h('div', { className: 'ec-out-editor' },
        h('div', { className: 'ec-out-editor-top' },
          h(OutputTimer, { seconds: timer.seconds, running: timer.running, onToggle: toggleTimer, onReset: () => timer.reset(minutes * 60) }),
          h('div', { className: 'ec-row', style: { gap: 10, flexWrap: 'wrap', alignItems: 'center' } },
            h('span', { className: 'ec-out-counter', 'data-ok': words >= minWords && !overLimit ? 'true' : 'false' },
              words + ' ' + L('词', 'words') + ' · ' + L('建议 ≥ ' + minWords, 'min ' + minWords) + (maxWords > 0 ? ' · max ' + maxWords : '')),
            h(Btn, { size: 'sm', variant: 'ghost', icon: 'timer', onClick: () => { setMinutes(minutes); timer.reset(minutes * 60); } }, L('重置计时', 'Reset timer')),
          ),
        ),
        h(Textarea, {
          value: essay,
          onChange: setEssay,
          rows: 12,
          spellCheck: true,
          placeholder: mode === 'ielts'
            ? L('在这里写你的 IELTS 作文（英文）。交卷后 AI 按官方四维评分并逐句批改。', 'Write your IELTS essay here. The AI scores it on the four official criteria and fixes it sentence by sentence.')
            : L('在这里写你的六级作文（英文）。交卷后 AI 按 15 分制批改并给出升格表达。', 'Write your CET-6 essay here. The AI grades it on the 15-point scale and suggests upgrades.'),
        }),
        h(OutputDraftNote, {
          savedAt: draft.savedAt,
          restored: draft.restored,
          seconds: timer.seconds,
          onClear: draft.drop,
        }),
        h('div', { className: 'ec-row', style: { gap: 10, flexWrap: 'wrap' } },
          h(Btn, { variant: 'primary', icon: 'sparkles', disabled: busy, onClick: submit }, busy ? L('批改中…', 'Grading…') : L('交卷批改', 'Submit for grading')),
          h(Btn, { variant: 'ghost', icon: 'rotate', disabled: busy, onClick: () => { setEssay(''); setAttempt(null); } }, L('清空重写', 'Clear')),
          !props.ai || props.ai.available !== false
            ? null
            : h(Pill, { tone: 'warn' }, L('AI 未配置', 'AI off')),
        ),
        h(GradingHint, { active: busy, label: L('AI 正在按评分标准批改作文', 'AI is grading your essay') }),
        !props.ai || props.ai.available !== false
          ? null
          : h('div', { className: 'ec-small ec-muted' }, L('AI 未配置时无法批改：请在 DSH 设置里选择默认模型。', 'Select a default model in DSH settings to enable grading.')),
      ),
    );
  }

  function backToEditor() {
    setAttempt(null);
  }

  /** 对照复盘左栏：本次题目 + 我的原文（sticky，长文可滚动）。 */
  function renderReviewSource() {
    const source = attempt || {};
    const text = String(source.text || '');
    const words = Number(source.wordCount) || OutWordCount(text);
    const taskLabel = source.taskType === 'task1' ? 'Task 1' : source.taskType === 'task2' ? 'Task 2' : L('作文', 'Essay');
    return h('div', { className: 'ec-out-col ec-out-col-source' },
      h(Card, { title: L('本次题目', 'Prompt'), right: OutModeBadge(source) },
        source.prompt
          ? h('div', { className: 'ec-out-prompt' }, source.prompt)
          : h('div', { className: 'ec-small ec-muted' }, L('本次没有记录题目', 'No prompt was recorded')),
        source.promptCn ? h('div', { className: 'ec-out-prompt ec-out-prompt-cn' }, source.promptCn) : null,
        h('div', { className: 'ec-out-meta' },
          h(Pill, { tone: 'brand' }, taskLabel),
          source.minutes ? h('span', { className: 'ec-tiny ec-faint' }, source.minutes + ' ' + L('分钟', 'min')) : null,
        ),
      ),
      h(Card, {
        title: L('我的原文', 'Your answer'),
        subtitle: words + ' ' + L('词', 'words'),
        right: h(Btn, { size: 'sm', variant: 'outline', icon: 'pen', onClick: backToEditor }, L('返回作答', 'Edit again')),
      },
      h('div', { className: 'ec-out-attempt-text' }, text || L('（无原文记录）', '(no text recorded)'))),
    );
  }

  function renderReview() {
    return h('div', {
      className: 'ec-out-workbench ec-out-review',
      id: 'ec-out-review-writing',
      ref: outFocus.reviewRef,
    },
    renderReviewSource(),
    h('div', { className: 'ec-out-col ec-out-col-main' }, h(OutputFeedback, { attempt })),
    );
  }

  return h('div', { className: 'ec-out' },
    h('div', { className: 'ec-out-head' },
      h('div', { className: 'ec-out-eyebrow' }, h(Icon, { name: 'pen', size: 13 }), L('输出训练 · 写作', 'Output · Writing')),
      h('div', { className: 'ec-out-title' }, L('写作批改台', 'Writing grader')),
      h('div', { className: 'ec-out-sub' }, L('六级作文按 15 分制，雅思按 TR/CC/LR/GRA 四维 0–9 分；只收录可核验的真题题干，也可粘贴自备题目。', 'CET-6 on a 15-point scale, IELTS on TR/CC/LR/GRA bands 0–9; verified past prompts or your own.')),
    ),
    attempt
      ? renderReview()
      : h('div', { className: 'ec-out-workbench', ref: outFocus.workbenchRef },
        h('div', { className: 'ec-out-col ec-out-col-source' }, renderConfig()),
        h('div', { className: 'ec-out-col ec-out-col-main' }, renderEditor()),
      ),
    h(OutputHistoryPanel, {
      kind: 'writing',
      reloadKey: historyKey,
      onOpen: (item) => { setAttempt(item); timer.stop(); },
      onDeleted: (id) => setAttempt((current) => (current && current.id === id ? null : current)),
    }),
  );
}

CSS_CHUNKS.push(`
.ec-out-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
@media (max-width: 720px) { .ec-out-grid-2 { grid-template-columns: minmax(0, 1fr); } }
`);
