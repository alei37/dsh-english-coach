// ===== Translation (汉译英批改) =====
// CET-6 paragraph translation: 15-point scale, 30 minutes. The grader returns
// sentence-level fixes (original / suggested / reason), better phrasings and a
// comparison against the reference translation when the prompt bank has one.

function TranslationView(props) {
  // 刷新 / 切 Tab 回来：先用「上次槽位」还原中文原文与参考译文，草稿正文由
  // useOutDraft 按同一把 key（sourceCn 的 hash）取回。
  const resume = React.useState(() => OutDraftResume('translation', 'cet6'))[0];
  const resumeSlot = (resume && resume.slot) || {};
  const [bankId, setBankId] = React.useState(resumeSlot.bankId || '');
  const [sourceCn, setSourceCn] = React.useState(resumeSlot.sourceCn || '');
  const [referenceEn, setReferenceEn] = React.useState(resumeSlot.referenceEn || '');
  const [candidate, setCandidate] = React.useState('');
  const [minutes, setMinutes] = React.useState(30);
  const [busy, setBusy] = React.useState(false);
  const [attempt, setAttempt] = React.useState(null);
  const [historyKey, setHistoryKey] = React.useState(0);
  const [showReference, setShowReference] = React.useState(Boolean(resumeSlot.referenceEn));
  const timer = useTimer(30 * 60);
  const bank = useAsync(() => api.get('/data/open-prompts?kind=translation'), []);
  const outFocus = useOutReviewFocus(attempt);

  /** 恢复草稿：只回填译文与剩余时间；中文原文/参考译文由「上次槽位」在初始化时还原。 */
  function restoreDraft(saved) {
    const text = String((saved && saved.text) || '');
    if (text === '') return;
    const savedAt = Number(saved && saved.savedAt) || Date.now();
    const elapsed = Math.max(0, (Date.now() - savedAt) / 1000);
    const remaining = (Number(saved && saved.seconds) || 0) - elapsed;
    setCandidate(text);
    timer.reset(Math.max(0, remaining));
  }

  // 每段中文原文一份草稿：换段落不会覆盖另一段未交卷的译文。
  const draft = useOutDraft({
    kind: 'translation',
    mode: 'cet6',
    promptId: OutDraftPromptId('', sourceCn),
    text: candidate,
    seconds: timer.seconds,
    onRestore: restoreDraft,
    slot: { sourceCn, referenceEn, bankId },
  });

  const words = OutWordCount(candidate);
  const sourceWords = String(sourceCn || '').replace(/\s+/g, '').length;

  function applyPrompt(id) {
    setBankId(id);
    const items = bank.data && Array.isArray(bank.data.items) ? bank.data.items : [];
    const item = items.find((entry) => entry.id === id);
    if (!item) return;
    const nextMinutes = Number(item.minutes) || 30;
    setSourceCn(item.sourceCn || '');
    setReferenceEn(item.referenceEn || '');
    setMinutes(nextMinutes);
    setShowReference(Boolean(item.referenceEn));
    timer.reset(nextMinutes * 60);
  }

  function toggleTimer() {
    if (timer.running) timer.stop();
    else timer.start();
  }

  function submit() {
    if (busy) return;
    if (sourceCn.trim() === '') {
      toast(L('先填中文原文（可从题库选，也可粘贴）', 'Add the Chinese source first'), 'warn');
      return;
    }
    if (candidate.trim() === '') {
      toast(L('先写译文再交卷', 'Write your translation first'), 'warn');
      return;
    }
    setBusy(true);
    const elapsedSec = timer.started ? Math.max(0, minutes * 60 - timer.seconds) : 0;
    api.post('/ai/translation', {
      sourceCn: sourceCn.trim(),
      referenceEn: showReference ? referenceEn.trim() : '',
      text: candidate.trim(),
      minutes,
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
    return h(Card, { title: L('原文与参考译文', 'Source & reference') },
      h('div', { className: 'ec-out-config' },
        h('div', { className: 'ec-out-config-row' },
          h('span', { className: 'ec-small', style: { fontWeight: 560 } }, L('评分标准', 'Standard')),
          h(Pill, { tone: 'ok' }, L('六级 15 分制', 'CET-6 / 15')),
          h(Pill, { tone: 'brand' }, L('30 分钟', '30 min')),
        ),
        h(OutputBankSelect, { bank, exam: 'cet6', value: bankId, onChange: applyPrompt }),
        h(Field, { label: L('中文原文（必填）', 'Chinese source (required)') },
          h(Textarea, {
            value: sourceCn,
            onChange: setSourceCn,
            rows: 5,
            placeholder: L('从上方题库选真题段落，或粘贴任意汉译英段落', 'Pick a verified paragraph above or paste your own'),
          }),
        ),
        h('div', { className: 'ec-out-config-row' },
          h(Btn, { size: 'sm', variant: showReference ? 'outline' : 'ghost', icon: 'eye', onClick: () => setShowReference((value) => !value) },
            showReference ? L('隐藏参考译文', 'Hide reference') : L('有参考译文？点此录入', 'Have a reference? Add it')),
          showReference
            ? h('span', { className: 'ec-tiny ec-faint' }, L('参考译文只用于对比，不作为评分依据。', 'The reference only informs the comparison.'))
            : null,
        ),
        showReference
          ? h(Field, { label: L('参考译文（可选）', 'Reference translation (optional)') },
            h(Textarea, { value: referenceEn, onChange: setReferenceEn, rows: 4, placeholder: L('可选：粘贴参考译文', 'Optional reference translation') }))
          : null,
        h('div', { className: 'ec-small ec-muted' },
          L('六级翻译：30 分钟、约 15 分制；批改会逐句引用你的译文，给出 suggested 译法与中文原因，并对比参考译文。',
            'CET-6 translation: 30 minutes, 15-point scale; sentence-level fixes plus a reference comparison.'),
        ),
      ),
    );
  }

  function renderEditor() {
    return h(Card, { title: L('作答', 'Your answer') },
      h('div', { className: 'ec-out-editor' },
        h('div', { className: 'ec-out-editor-top' },
          h(OutputTimer, { seconds: timer.seconds, running: timer.running, onToggle: toggleTimer, onReset: () => timer.reset(minutes * 60) }),
          h('span', { className: 'ec-out-counter' },
            words + ' ' + L('词', 'words') + ' · ' + L('原文 ' + sourceWords + ' 字', 'source ' + sourceWords + ' chars')),
        ),
        h(Textarea, {
          value: candidate,
          onChange: setCandidate,
          rows: 10,
          spellCheck: true,
          placeholder: L('在这里写你的英文译文。交卷后 AI 逐句批改并给出更好表达。', 'Write your English translation here.'),
        }),
        h(OutputDraftNote, {
          savedAt: draft.savedAt,
          restored: draft.restored,
          seconds: timer.seconds,
          onClear: draft.drop,
        }),
        h('div', { className: 'ec-row', style: { gap: 10, flexWrap: 'wrap' } },
          h(Btn, { variant: 'primary', icon: 'sparkles', disabled: busy, onClick: submit }, busy ? L('批改中…', 'Grading…') : L('交卷批改', 'Submit for grading')),
          h(Btn, { variant: 'ghost', icon: 'rotate', disabled: busy, onClick: () => { setCandidate(''); setAttempt(null); } }, L('清空重写', 'Clear')),
        ),
        h(GradingHint, { active: busy, label: L('AI 正在按六级翻译标准批改', 'AI is grading your translation') }),
      ),
    );
  }

  function backToEditor() {
    setAttempt(null);
  }

  /** 对照复盘左栏：中文原文（+ 参考译文）与我的译文，sticky。 */
  function renderReviewSource() {
    const source = attempt || {};
    const text = String(source.candidateEn || '');
    const words = OutWordCount(text);
    return h('div', { className: 'ec-out-col ec-out-col-source' },
      h(Card, { title: L('中文原文', 'Chinese source'), right: OutModeBadge(source) },
        source.sourceCn
          ? h('div', { className: 'ec-out-prompt' }, source.sourceCn)
          : h('div', { className: 'ec-small ec-muted' }, L('本次没有记录原文', 'No source was recorded')),
        source.referenceEn
          ? h('div', { className: 'ec-out-source-ref' },
            h('div', { className: 'ec-tiny ec-faint' }, L('参考译文', 'Reference')),
            h('div', { className: 'ec-out-prompt ec-out-prompt-cn' }, source.referenceEn))
          : null,
      ),
      h(Card, {
        title: L('我的译文', 'Your translation'),
        subtitle: words + ' ' + L('词', 'words'),
        right: h(Btn, { size: 'sm', variant: 'outline', icon: 'pen', onClick: backToEditor }, L('返回作答', 'Edit again')),
      },
      h('div', { className: 'ec-out-attempt-text' }, text || L('（无译文记录）', '(no text recorded)'))),
    );
  }

  function renderReview() {
    return h('div', {
      className: 'ec-out-workbench ec-out-review',
      id: 'ec-out-review-translation',
      ref: outFocus.reviewRef,
    },
    renderReviewSource(),
    h('div', { className: 'ec-out-col ec-out-col-main' }, h(OutputFeedback, { attempt })),
    );
  }

  return h('div', { className: 'ec-out' },
    h('div', { className: 'ec-out-head' },
      h('div', { className: 'ec-out-eyebrow' }, h(Icon, { name: 'languages', size: 13 }), L('输出训练 · 翻译', 'Output · Translation')),
      h('div', { className: 'ec-out-title' }, L('汉译英批改台', 'Translation grader')),
      h('div', { className: 'ec-out-sub' }, L('六级汉译英 15 分制；按句给出更好译法与中文原因，避免只给一个分数。', 'CET-6 Chinese→English, 15-point scale, with sentence-level fixes and reasons.')),
    ),
    attempt
      ? renderReview()
      : h('div', { className: 'ec-out-workbench', ref: outFocus.workbenchRef },
        h('div', { className: 'ec-out-col ec-out-col-source' }, renderConfig()),
        h('div', { className: 'ec-out-col ec-out-col-main' }, renderEditor()),
      ),
    h(OutputHistoryPanel, {
      kind: 'translation',
      reloadKey: historyKey,
      onOpen: (item) => { setAttempt(item); timer.stop(); },
      onDeleted: (id) => setAttempt((current) => (current && current.id === id ? null : current)),
    }),
  );
}
