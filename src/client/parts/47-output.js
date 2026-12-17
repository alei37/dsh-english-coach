// ===== output training shared UI (writing / translation / speaking) =====
// Three tabs share the same loop: pick a verified past-paper prompt (or paste a
// custom one) → write under a timer → send the text to the Host, which calls
// the AI grader → render the score sheet → keep the attempt in history.
// Scoring scales differ: CET-6 is 15 points, IELTS is 0–9 in 0.5 steps.

const OUT_DIM_LABELS = {
  TR: ['任务回应', 'Task Response'],
  TA: ['任务完成', 'Task Achievement'],
  CC: ['连贯与衔接', 'Coherence & Cohesion'],
  LR: ['词汇资源', 'Lexical Resource'],
  GRA: ['语法多样与准确', 'Grammatical Range'],
  FC: ['流利与连贯', 'Fluency & Coherence'],
  P: ['发音', 'Pronunciation'],
  content: ['内容', 'Content'],
  organization: ['结构', 'Organization'],
  language: ['语言', 'Language'],
  fluency: ['流利度', 'Fluency'],
  pronunciation: ['发音', 'Pronunciation'],
  vocabulary: ['词汇', 'Vocabulary'],
  grammar: ['语法', 'Grammar'],
};

const OUT_CRITERIA_KEYS = {
  'cet6:writing': ['content', 'organization', 'language'],
  'cet6:speaking': ['fluency', 'pronunciation', 'vocabulary', 'grammar'],
  'ielts:writing': ['TR', 'CC', 'LR', 'GRA'],
  'ielts:speaking': ['FC', 'LR', 'GRA', 'P'],
};

const OUT_KIND_LABELS = { writing: ['写作', 'Writing'], translation: ['翻译', 'Translation'], speaking: ['口语', 'Speaking'] };

function OutTrackMode(profile) {
  return profile && profile.examTrack === 'ielts' ? 'ielts' : 'cet6';
}

function OutScaleOf(attempt) {
  return attempt && attempt.scores && attempt.scores.scale === 'ielts' ? 'ielts' : 'cet6';
}

function OutKitOf(scale, kind) {
  return {
    keys: OUT_CRITERIA_KEYS[scale + ':' + kind] || [],
    max: scale === 'ielts' ? 9 : 15,
  };
}

function OutScoreText(attempt) {
  const scores = (attempt && attempt.scores) || {};
  const total = Number(scores.total) || 0;
  return scores.scale === 'ielts' ? 'Band ' + total.toFixed(1) : total.toFixed(1) + ' / 15';
}

function OutKindLabel(kind) {
  const labels = OUT_KIND_LABELS[kind] || ['输出', 'Output'];
  return L(labels[0], labels[1]);
}

function OutDimLabel(key) {
  const labels = OUT_DIM_LABELS[key];
  return labels ? L(labels[0], labels[1]) : String(key || '');
}

function OutWordCount(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}

/**
 * 批改完成后把复盘区滚入视野、返回作答时滚回工作台。
 * verify-client 环境没有真实 DOM（ref 上拿不到 scrollIntoView），
 * 这里只做能力检测，拿不到就静默跳过。
 */
function OutScrollIntoView(node) {
  if (!node || typeof node.scrollIntoView !== 'function') return;
  node.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * 写作 / 翻译 / 口语三页共用：批改完成 → 滚到 `.ec-out-review` 复盘区；
 * 从复盘返回作答 → 滚回 `.ec-out-workbench` 工作台。
 * 返回 { reviewRef, workbenchRef }，由视图挂到对应容器上。
 */
function useOutReviewFocus(attempt) {
  const reviewRef = React.useRef(null);
  const workbenchRef = React.useRef(null);
  const hadReviewRef = React.useRef(false);
  React.useEffect(() => {
    if (attempt) {
      hadReviewRef.current = true;
      OutScrollIntoView(reviewRef.current);
      return;
    }
    if (!hadReviewRef.current) return;
    hadReviewRef.current = false;
    OutScrollIntoView(workbenchRef.current);
  }, [attempt]);
  return { reviewRef, workbenchRef };
}

function OutScoreTone(attempt) {
  const scores = (attempt && attempt.scores) || {};
  const total = Number(scores.total) || 0;
  const max = scores.scale === 'ielts' ? 9 : 15;
  if (total >= max * 0.8) return 'ok';
  if (total >= max * 0.6) return 'brand';
  return 'warn';
}

function OutModeBadge(attempt) {
  const scores = (attempt && attempt.scores) || {};
  if (scores.scale === 'ielts') {
    const part = attempt && attempt.kind === 'speaking' && attempt.part ? attempt.part.replace('part', 'Part ') : '';
    return h(Pill, { tone: 'brand' }, ['IELTS', part].filter(Boolean).join(' · '));
  }
  const grades = { A: 'A', B: 'B', C: 'C', D: 'D' };
  return h(Pill, { tone: 'ok' }, 'CET-6' + (scores.grade ? ' · ' + (grades[scores.grade] || scores.grade) + ' 档' : ''));
}

function OutputTimer(props) {
  const urgent = Number(props.seconds) <= 60;
  return h('div', { className: 'ec-out-timer' },
    h('span', { className: 'ec-timer ec-out-timer-value', 'data-urgent': urgent ? 'true' : 'false' }, fmtClock(props.seconds)),
    h(Btn, { size: 'sm', variant: 'ghost', icon: props.running ? 'pause' : 'play', onClick: props.onToggle },
      props.running ? L('暂停', 'Pause') : L('开始计时', 'Start')),
    h(Btn, { size: 'sm', variant: 'ghost', icon: 'rotate', onClick: props.onReset }, L('重置', 'Reset')),
  );
}

function OutputCriteria(props) {
  const kit = OutKitOf(props.scale, props.kind);
  if (kit.keys.length === 0) return null;
  const criteria = props.criteria || {};
  return h('div', { className: 'ec-out-criteria' }, kit.keys.map((key) => {
    const value = Number(criteria[key]);
    const safe = Number.isFinite(value) ? Math.max(0, Math.min(kit.max, value)) : 0;
    return h('div', { key: key, className: 'ec-out-criterion' },
      h('div', { className: 'ec-out-criterion-top' },
        h('span', { className: 'ec-out-criterion-label' }, OutDimLabel(key)),
        h('span', { className: 'ec-out-criterion-value' }, safe.toFixed(1)),
      ),
      h(ProgressBar, { value: safe, total: kit.max, tone: safe >= kit.max * 0.7 ? 'ok' : safe >= kit.max * 0.5 ? 'brand' : 'warn' }),
    );
  }));
}

function OutputScoreHeader(props) {
  const attempt = props.attempt || {};
  const scores = attempt.scores || {};
  const scale = OutScaleOf(attempt);
  return h(Card, {
    className: 'ec-out-score-head',
    title: L('本次评分', 'This attempt'),
    right: h('div', { className: 'ec-row', style: { gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' } },
      OutModeBadge(attempt),
      h(Pill, { tone: OutScoreTone(attempt) }, OutScoreText(attempt)),
    ),
  },
  h('div', { className: 'ec-out-score-main' },
    h('div', { className: 'ec-out-score-num' }, scale === 'ielts' ? String((Number(scores.total) || 0).toFixed(1)) : String((Number(scores.total) || 0).toFixed(1))),
    h('div', { className: 'ec-out-score-side' },
      h('div', { className: 'ec-out-score-cap' }, scale === 'ielts' ? 'IELTS Band' : L('六级 15 分制', 'CET-6 / 15')),
      h('div', { className: 'ec-small ec-muted' }, props.subtitle || ''),
    ),
  ),
  h(OutputCriteria, { scale, kind: attempt.kind, criteria: scores.criteria }),
  attempt.feedback && attempt.feedback.bandGap ? h(OutputBandGap, { gap: attempt.feedback.bandGap }) : null,
  attempt.feedback && attempt.feedback.summary
    ? h('div', { className: 'ec-out-summary' }, h(RichText, { text: attempt.feedback.summary, className: 'ec-small' }))
    : null,
  );
}

function OutputBandGap(props) {
  const gap = props.gap || {};
  const rows = [];
  if (Array.isArray(gap.toTarget) && gap.toTarget.length > 0) {
    rows.push(h('div', { key: 'target', className: 'ec-out-gap-row' },
      h(Pill, { tone: 'warn' }, L('离目标 ' + gap.target, 'To target ' + gap.target)),
      h('ul', { className: 'ec-out-list' }, gap.toTarget.map((item, index) => h('li', { key: index }, item))),
    ));
  }
  if (Array.isArray(gap.toNext) && gap.toNext.length > 0) {
    rows.push(h('div', { key: 'next', className: 'ec-out-gap-row' },
      h(Pill, { tone: 'brand' }, L('离下一档 ' + gap.next, 'To next ' + gap.next)),
      h('ul', { className: 'ec-out-list' }, gap.toNext.map((item, index) => h('li', { key: index }, item))),
    ));
  }
  if (rows.length === 0) return null;
  return h('div', { className: 'ec-out-gap' }, rows);
}

function OutputErrorList(props) {
  const errors = Array.isArray(props.errors) ? props.errors : [];
  if (errors.length === 0) return null;
  return h(Card, { title: L('逐句修改', 'Sentence fixes'), subtitle: L('引用你的原句 → 修改后 + 原因', 'Your sentence → fixed version + reason') },
    h('div', { className: 'ec-out-errors' }, errors.map((item, index) => {
      const fixed = item.corrected !== undefined ? item.corrected : item.suggested;
      return h('div', { key: index, className: 'ec-out-error' },
        h('div', { className: 'ec-out-error-top' },
          item.criterion ? h(Pill, { tone: 'brand' }, String(item.criterion)) : null,
          h('span', { className: 'ec-out-error-origin' }, item.original || ''),
        ),
        fixed ? h('div', { className: 'ec-out-error-fixed' }, h('span', { className: 'ec-out-arrow' }, '→'), ' ', fixed) : null,
        item.reason ? h('div', { className: 'ec-small ec-muted' }, item.reason) : null,
      );
    })),
  );
}

function OutputUpgradeList(props) {
  const upgrades = Array.isArray(props.upgrades) ? props.upgrades : [];
  if (upgrades.length === 0) return null;
  return h(Card, { title: L('升格表达', 'Upgrade'), subtitle: L('把得分句升级成更高一档的写法', 'Turn a passing sentence into a higher-band one') },
    h('div', { className: 'ec-out-upgrades' }, upgrades.map((item, index) => h('div', { key: index, className: 'ec-out-upgrade' },
      h('div', { className: 'ec-out-upgrade-row' },
        h('span', { className: 'ec-out-upgrade-before' }, item.before || ''),
        h('span', { className: 'ec-out-arrow' }, '→'),
        h('span', { className: 'ec-out-upgrade-after' }, item.after || ''),
        item.targetBand ? h(Pill, { tone: 'ok' }, item.targetBand) : null,
      ),
      item.why ? h('div', { className: 'ec-small ec-muted' }, item.why) : null,
    ))),
  );
}

function OutputPhraseList(props) {
  const phrases = Array.isArray(props.phrases) ? props.phrases : [];
  if (phrases.length === 0) return null;
  return h(Card, { title: L('更好表达', 'Better phrasing') },
    h('div', { className: 'ec-out-phrases' }, phrases.map((item, index) => h('div', { key: index, className: 'ec-out-phrase' },
      h('div', { className: 'ec-out-phrase-en' }, item.en || ''),
      item.cn ? h('div', { className: 'ec-out-phrase-cn' }, item.cn) : null,
      item.why ? h('div', { className: 'ec-small ec-muted' }, item.why) : null,
    ))),
  );
}

function OutputRewriteList(props) {
  const rewrites = Array.isArray(props.rewrites) ? props.rewrites : [];
  if (rewrites.length === 0) return null;
  return h(Card, { title: L('地道改写', 'Native rewrite'), subtitle: L('中式表达 / 生硬表达 → 母语者说法', 'Chinglish → natural English') },
    h('div', { className: 'ec-out-upgrades' }, rewrites.map((item, index) => h('div', { key: index, className: 'ec-out-upgrade' },
      h('div', { className: 'ec-out-upgrade-row' },
        h('span', { className: 'ec-out-upgrade-before' }, item.original || ''),
        h('span', { className: 'ec-out-arrow' }, '→'),
        h('span', { className: 'ec-out-upgrade-after' }, item.improved || ''),
      ),
      item.why ? h('div', { className: 'ec-small ec-muted' }, item.why) : null,
    ))),
  );
}

function OutputTextList(props) {
  const items = Array.isArray(props.items) ? props.items.filter(Boolean) : [];
  if (items.length === 0) return null;
  return h(Card, { title: props.title, subtitle: props.subtitle },
    props.numbered
      ? h('ol', { className: 'ec-out-list' }, items.map((item, index) => h('li', { key: index }, item)))
      : h('ul', { className: 'ec-out-list' }, items.map((item, index) => h('li', { key: index }, item))),
  );
}

function OutputFeedback(props) {
  const attempt = props.attempt || {};
  const feedback = attempt.feedback || {};
  return h('div', { className: 'ec-out-feedback' },
    h(OutputScoreHeader, { attempt }),
    h(OutputErrorList, { errors: feedback.errors }),
    h(OutputPhraseList, { phrases: feedback.betterPhrases }),
    h(OutputRewriteList, { rewrites: feedback.nativeRewrite }),
    h(OutputUpgradeList, { upgrades: feedback.upgrades }),
    feedback.referenceCompare
      ? h(Card, { title: L('与参考译文对比', 'Against the reference') },
        h(RichText, { text: feedback.referenceCompare, className: 'ec-small' }))
      : null,
    h(OutputTextList, { title: L('可以保持的亮点', 'What worked'), items: feedback.highlights }),
    h(OutputTextList, { title: L('下一步', 'Next steps'), items: feedback.nextSteps, numbered: true }),
    Array.isArray(feedback.followUps) && feedback.followUps.length > 0
      ? h(Card, { title: L('考官可能追问', 'Possible follow-ups') },
        h(Bullets, { items: feedback.followUps }))
      : null,
  );
}

/** 最近批改记录；点击「查看」把那条记录送回反馈区。 */
function OutputHistoryPanel(props) {
  const request = useAsync(
    () => api.get('/output/history?kind=' + encodeURIComponent(props.kind) + '&limit=12'),
    [props.kind, props.reloadKey || 0],
  );
  const [busy, setBusy] = React.useState(false);

  function remove(id) {
    if (busy) return;
    setBusy(true);
    api.post('/output/attempt/delete', { kind: props.kind, id })
      .then(() => { request.reload(); if (props.onDeleted) props.onDeleted(id); })
      .catch((error) => toast(String(error && error.message ? error.message : error), 'error'))
      .finally(() => setBusy(false));
  }

  const items = request.data && Array.isArray(request.data.items) ? request.data.items : [];
  return h(Card, {
    title: L('批改历史', 'History'),
    subtitle: L('最近 12 条；可点开复盘或删除', 'Last 12 attempts; reopen or delete'),
    right: request.loading ? h('span', { className: 'ec-spinner' }) : null,
  },
  items.length === 0
    ? h(Empty, { icon: 'pen', title: L('还没有批改记录', 'No attempts yet'), desc: L('交卷后会出现在这里。', 'Graded attempts appear here.') })
    : h('div', { className: 'ec-out-history' }, items.map((item) => h('div', { key: item.id, className: 'ec-out-history-row' },
      h('div', { className: 'ec-out-history-main' },
        h('div', { className: 'ec-out-history-top' },
          OutModeBadge(item),
          h('span', { className: 'ec-out-history-score' }, OutScoreText(item)),
        ),
        h('div', { className: 'ec-small ec-muted ec-out-history-snippet' },
          (item.feedback && item.feedback.summary) || item.prompt || item.sourceCn || item.transcript || ''),
      ),
      h('div', { className: 'ec-out-history-actions' },
        h('span', { className: 'ec-tiny ec-faint' }, fmtDateTime(item.at)),
        h(Btn, { size: 'sm', variant: 'ghost', icon: 'eye', onClick: () => props.onOpen(item) }, L('查看', 'View')),
        h(Btn, { size: 'sm', variant: 'ghost', icon: 'trash', disabled: busy, onClick: () => remove(item.id) }, L('删除', 'Delete')),
      ),
    ))),
  );
}

/** 题库下拉：来自 /data/open-prompts（真实真题题干，只读）。 */
function OutputBankSelect(props) {
  const bank = props.bank;
  const all = bank && Array.isArray(bank.data && bank.data.items) ? bank.data.items : [];
  const items = props.exam ? all.filter((item) => item.exam === props.exam) : all;
  if (bank && bank.loading) {
    return h('div', { className: 'ec-small ec-muted' }, L('正在载入真题题干…', 'Loading prompt bank…'));
  }
  if (items.length === 0) {
    return h('div', { className: 'ec-small ec-muted' },
      L('题库暂不可用：可直接粘贴任意真题题干练习。', 'Bank unavailable — paste any prompt you have.'));
  }
  return h('div', { className: 'ec-out-bank' },
    h('select', {
      className: 'ec-select',
      value: props.value || '',
      onChange: (event) => props.onChange(event.target.value),
    },
    h('option', { value: '' }, L('（不选，自行粘贴题干）', '(none — paste your own)')),
    items.map((item) => h('option', { key: item.id, value: item.id },
      [item.year ? item.year + (item.month ? '.' + item.month : '') : '', item.set ? '第 ' + item.set + ' 套' : '', item.title || item.titleEn || item.prompt.slice(0, 40)].filter(Boolean).join(' · '))),
    ),
    items.length > 0 ? h('div', { className: 'ec-tiny ec-faint' }, L('共 ' + items.length + ' 道真题题干', items.length + ' verified prompts')) : null,
  );
}

CSS_CHUNKS.push(`
.ec-out { display: flex; flex-direction: column; gap: 16px; }
.ec-out-head { display: flex; flex-direction: column; gap: 4px; }
.ec-out-eyebrow { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; letter-spacing: .04em; color: var(--ec-brand); font-weight: 600; }
.ec-out-title { font-size: 20px; font-weight: 780; line-height: 1.35; color: var(--ec-text); }
.ec-out-sub { font-size: 12.5px; color: var(--ec-text-2); }
.ec-out-config { display: flex; flex-direction: column; gap: 14px; }
.ec-out-config-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.ec-out-config-grow { flex: 1 1 220px; min-width: 0; }
.ec-out-bank { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.ec-out-bank .ec-select { flex: 1 1 260px; min-width: 0; }
.ec-out-editor { display: flex; flex-direction: column; gap: 10px; }
.ec-out-editor-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.ec-out-timer { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ec-out-timer-value { font-size: 22px; letter-spacing: .02em; }
.ec-out-counter { font-size: 12px; color: var(--ec-text-3); font-variant-numeric: tabular-nums; }
.ec-out-counter[data-ok="true"] { color: var(--ec-ok); }
.ec-out-score-head { background: radial-gradient(120% 140% at 0% 0%, color-mix(in srgb, var(--ec-brand) 8%, transparent), transparent 62%), var(--ec-surface); }
.ec-out-score-main { display: flex; align-items: baseline; gap: 12px; margin: 12px 0 4px; }
.ec-out-score-num { font-size: 44px; font-weight: 820; line-height: 1; color: var(--ec-text); font-variant-numeric: tabular-nums; }
.ec-out-score-side { display: flex; flex-direction: column; gap: 2px; }
.ec-out-score-cap { font-size: 12px; letter-spacing: .06em; text-transform: uppercase; color: var(--ec-text-3); }
.ec-out-criteria { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin-top: 12px; }
.ec-out-criterion-top { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
.ec-out-criterion-label { font-size: 12px; color: var(--ec-text-2); }
.ec-out-criterion-value { font-size: 14px; font-weight: 700; color: var(--ec-text); font-variant-numeric: tabular-nums; }
.ec-out-gap { display: grid; gap: 10px; margin-top: 12px; }
.ec-out-gap-row { padding: 10px 12px; border-radius: 10px; background: var(--ec-surface-2); }
.ec-out-gap-row .ec-pill { margin-bottom: 6px; }
.ec-out-list { margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.7; color: var(--ec-text-2); }
.ec-out-summary { margin-top: 12px; padding: 10px 12px; border-radius: 10px; background: var(--ec-surface-2); line-height: 1.7; }
.ec-out-feedback { display: flex; flex-direction: column; gap: 16px; }
.ec-out-errors, .ec-out-upgrades, .ec-out-phrases { display: flex; flex-direction: column; gap: 10px; }
.ec-out-error { padding: 10px 12px; border-radius: 10px; background: var(--ec-surface-2); border-left: 3px solid color-mix(in srgb, var(--ec-warn) 55%, transparent); }
.ec-out-error-top { display: flex; align-items: flex-start; gap: 8px; margin-bottom: 4px; flex-wrap: wrap; }
.ec-out-error-origin { flex: 1; min-width: 0; font-size: 13px; line-height: 1.6; color: var(--ec-text-2); text-decoration: line-through; text-decoration-color: color-mix(in srgb, var(--ec-bad) 55%, transparent); }
.ec-out-error-fixed { font-size: 13.5px; line-height: 1.6; color: var(--ec-text); font-weight: 560; }
.ec-out-arrow { color: var(--ec-brand); font-weight: 700; }
.ec-out-upgrade { padding: 10px 12px; border-radius: 10px; background: var(--ec-surface-2); }
.ec-out-upgrade-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 13px; line-height: 1.6; }
.ec-out-upgrade-before { color: var(--ec-text-2); }
.ec-out-upgrade-after { color: var(--ec-text); font-weight: 600; }
.ec-out-phrase { padding: 10px 12px; border-radius: 10px; background: var(--ec-surface-2); }
.ec-out-phrase-en { font-size: 14px; font-weight: 620; color: var(--ec-text); }
.ec-out-phrase-cn { font-size: 12.5px; color: var(--ec-text-2); margin-top: 2px; }
.ec-out-history { display: flex; flex-direction: column; gap: 8px; }
.ec-out-history-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 10px 12px; border-radius: 10px; background: var(--ec-surface-2); flex-wrap: wrap; }
.ec-out-history-main { display: flex; flex-direction: column; gap: 4px; min-width: 0; flex: 1 1 260px; }
.ec-out-history-top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ec-out-history-score { font-size: 13px; font-weight: 700; color: var(--ec-text); font-variant-numeric: tabular-nums; }
.ec-out-history-snippet { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.ec-out-history-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.ec-out-hint { padding: 10px 12px; border-radius: 10px; background: color-mix(in srgb, var(--ec-brand) 7%, transparent); font-size: 12.5px; line-height: 1.7; color: var(--ec-text-2); }

/* ---------- 双栏工作台：左栏题干（sticky）/ 右栏作答，<980px 回落单栏 ---------- */
.ec-out-workbench { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-items: start; scroll-margin-top: 12px; }
.ec-out-col { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.ec-out-col > .ec-card { flex: 0 0 auto; }
.ec-out-col > .ec-card + .ec-card { margin-top: 0; }
.ec-out-col > .ec-out-feedback { min-width: 0; }
.ec-out-col > .ec-out-feedback > .ec-card + .ec-card { margin-top: 0; }
.ec-out-review { scroll-margin-top: 12px; }
.ec-out-prompt { font-size: 14px; line-height: 1.75; color: var(--ec-text); white-space: pre-wrap; word-break: break-word; overflow-wrap: anywhere; }
.ec-out-prompt-cn { margin-top: 6px; font-size: 13px; color: var(--ec-text-2); }
.ec-out-source-ref { margin-top: 12px; padding-top: 10px; border-top: 1px dashed var(--ec-border); }
.ec-out-attempt-text {
  padding: 12px 14px;
  border-radius: 10px;
  border-left: 3px solid color-mix(in srgb, var(--ec-brand) 55%, transparent);
  background: var(--ec-surface-2);
  color: var(--ec-text);
  font-size: 13.5px;
  line-height: 1.8;
  white-space: pre-wrap;
  word-break: break-word;
  overflow-wrap: anywhere;
  max-height: 340px;
  overflow: auto;
}
.ec-out-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
@media (max-width: 720px) {
  .ec-out-title { font-size: 17px; }
  .ec-out-score-num { font-size: 34px; }
  .ec-out-timer-value { font-size: 19px; }
  .ec-out-history-actions { width: 100%; justify-content: flex-end; }
}
@media (min-width: 980px) {
  .ec-out-workbench { grid-template-columns: minmax(280px, .86fr) minmax(0, 1.14fr); }
  .ec-out-col-source {
    position: sticky;
    top: 12px;
    max-height: calc(100vh - 200px);
    max-height: calc(100dvh - 200px);
    overflow-y: auto;
    overflow-x: hidden;
    padding-right: 4px;
    scrollbar-width: thin;
    scrollbar-color: color-mix(in srgb, var(--ec-border-strong) 80%, transparent) transparent;
  }
  .ec-out-col-source::-webkit-scrollbar { width: 6px; }
  .ec-out-col-source::-webkit-scrollbar-thumb {
    background: color-mix(in srgb, var(--ec-border-strong) 80%, transparent);
    border-radius: 999px;
  }
  .ec-out-col-source::-webkit-scrollbar-track { background: transparent; }
}
`);
