// ===== shared UI primitives & icons =====
// Views compose these instead of reaching for DOM/iframes. Every style comes
// from the classes in 10-shared.js / this file; inline style is only for
// one-off layout tweaks (grid columns, widths, spacing).

CSS_CHUNKS.push(`
@keyframes ec-spin { to { transform: rotate(360deg); } }
.ec-spinner {
  width: 18px; height: 18px; border-radius: 50%;
  border: 2px solid color-mix(in srgb, var(--dsw-alias-border-l2, #cfd4da) 70%, transparent);
  border-top-color: var(--dsw-alias-brand-primary, #5b6cff);
  animation: ec-spin .8s linear infinite; flex: 0 0 auto;
}
.ec-skeleton {
  height: 14px; border-radius: 6px;
  background: linear-gradient(90deg,
    color-mix(in srgb, var(--dsw-alias-border-l1, #e5e8ec) 45%, transparent),
    color-mix(in srgb, var(--dsw-alias-border-l1, #e5e8ec) 90%, transparent),
    color-mix(in srgb, var(--dsw-alias-border-l1, #e5e8ec) 45%, transparent));
  background-size: 200% 100%;
  animation: ec-skeleton 1.1s ease-in-out infinite;
}
@keyframes ec-skeleton { 0% { background-position: 120% 0; } 100% { background-position: -20% 0; } }
.ec-flip-card {
  perspective: 1200px; width: 100%;
}
.ec-flip-inner {
  position: relative; transform-style: preserve-3d;
  transition: transform .45s cubic-bezier(.2,.7,.2,1);
  min-height: 190px;
}
.ec-flip-inner[data-flipped="true"] { transform: rotateY(180deg); }
.ec-flip-face {
  position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  padding: 20px; border-radius: var(--ec-radius);
  border: 1px solid var(--dsw-alias-border-l1, #e5e8ec);
  background: var(--dsw-alias-bg-layer-1, #fff);
}
.ec-flip-back { transform: rotateY(180deg); }
.ec-body::-webkit-scrollbar { width: 8px; height: 8px; }
.ec-body::-webkit-scrollbar-thumb {
  background: color-mix(in srgb, var(--dsw-alias-border-l2, #cfd4da) 80%, transparent);
  border-radius: 999px;
}
.ec-body::-webkit-scrollbar-track { background: transparent; }
.ec-heat { display: flex; gap: 3px; flex-wrap: wrap; }
.ec-heat-cell { width: 13px; height: 13px; border-radius: 3px; background: var(--dsw-alias-bg-layer-2, #f2f4f7); }
.ec-timer { font-variant-numeric: tabular-nums; font-family: ui-monospace, Menlo, monospace; font-weight: 650; }
.ec-timer[data-urgent="true"] { color: var(--dsw-alias-state-error-primary, #e5484d); }
.ec-lookup-sentence { max-width: 380px; max-height: 66vh; overflow: auto; }
.ec-lookup-quote {
  margin-top: 6px; padding: 8px 10px; border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2, #f2f4f7);
  font-size: 12.5px; line-height: 1.65; color: var(--dsw-alias-label-secondary, #5c6370);
}
.ec-lookup-point { margin-top: 8px; padding-top: 8px; border-top: 1px dashed var(--dsw-alias-border-l1, #e5e8ec); }
.ec-lookup-grammar { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
`);

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

function Card(props) {
  return h('div', {
    className: ['ec-card', props.className || ''].join(' ').trim(),
    style: props.style,
  },
    (props.title || props.subtitle || props.right)
      ? h('div', { className: 'ec-row-between', style: { marginBottom: props.children ? 10 : 0 } },
        h('div', { style: { minWidth: 0 } },
          props.title ? h('div', { className: 'ec-h2' }, props.title) : null,
          props.subtitle ? h('div', { className: 'ec-small ec-muted' }, props.subtitle) : null,
        ),
        props.right || null,
      )
      : null,
    props.children || null,
  );
}

function SectionHead(props) {
  return h('div', { className: 'ec-row-between', style: st({ margin: props.first ? '0 0 10px' : '18px 0 10px' }, props.style) },
    h('div', { style: { minWidth: 0 } },
      h('div', { className: 'ec-h2' }, props.title),
      props.desc ? h('div', { className: 'ec-small ec-muted', style: { marginTop: 2 } }, props.desc) : null,
    ),
    props.right || null,
  );
}

function Btn(props) {
  const variant = props.variant || 'default';
  const className = [
    'ec-btn',
    variant === 'primary' ? 'ec-btn-primary' : '',
    variant === 'outline' ? 'ec-btn-outline' : '',
    variant === 'ghost' ? 'ec-btn-ghost' : '',
    variant === 'danger' ? 'ec-btn-danger' : '',
    props.size === 'sm' ? 'ec-btn-sm' : '',
    props.block ? 'ec-btn-block' : '',
    props.className || '',
  ].filter(Boolean).join(' ');
  return h('button', {
    type: 'button',
    className,
    style: props.style,
    disabled: Boolean(props.disabled),
    title: props.title,
    onClick: props.disabled ? undefined : props.onClick,
  },
    props.icon ? h(Icon, { name: props.icon, size: props.size === 'sm' ? 13 : 15 }) : null,
    props.children || null,
  );
}

function Pill(props) {
  const tone = props.tone ? `ec-pill-${props.tone}` : '';
  return h('span', { className: ['ec-pill', tone, props.className || ''].filter(Boolean).join(' '), style: props.style, title: props.title }, props.children);
}

function ProgressBar(props) {
  const percent = percentOf(props.value, props.total === undefined ? 100 : props.total);
  const color = props.tone === 'ok' ? 'var(--ec-ok)'
    : props.tone === 'bad' ? 'var(--ec-bad)'
      : props.tone === 'warn' ? 'var(--ec-warn)'
        : undefined;
  return h('div', {
    className: 'ec-progress',
    style: props.style,
    role: 'progressbar',
    'aria-valuemin': 0,
    'aria-valuemax': 100,
    'aria-valuenow': Math.round(percent),
    'aria-valuetext': props.label ? `${props.label} ${Math.round(percent)}%` : `${Math.round(percent)}%`,
  },
    h('span', { style: { width: `${percent}%`, background: color } }),
  );
}

function Ring(props) {
  const size = props.size || 66;
  const stroke = props.stroke || 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const percent = clampNumber(percentOf(props.value, props.total === undefined ? 100 : props.total), 0, 100);
  const done = circumference * (percent / 100);
  const tone = props.tone === 'ok' ? 'var(--ec-ok)' : props.tone === 'warn' ? 'var(--ec-warn)' : props.tone === 'bad' ? 'var(--ec-bad)' : 'var(--ec-brand)';
  return h('svg', { width: size, height: size, viewBox: `0 0 ${size} ${size}`, role: 'img', 'aria-label': `${Math.round(percent)}%` },
    h('circle', { cx: size / 2, cy: size / 2, r: radius, fill: 'none', stroke: 'var(--dsw-alias-bg-layer-2, #f2f4f7)', strokeWidth: stroke }),
    h('circle', {
      cx: size / 2,
      cy: size / 2,
      r: radius,
      fill: 'none',
      stroke: tone,
      strokeWidth: stroke,
      strokeLinecap: 'round',
      strokeDasharray: `${done} ${circumference - done}`,
      transform: `rotate(-90 ${size / 2} ${size / 2})`,
      style: { transition: 'stroke-dasharray .4s ease' },
    }),
    props.label !== undefined
      ? h('text', { x: '50%', y: props.sub ? '46%' : '52%', textAnchor: 'middle', dominantBaseline: 'middle', className: 'ec-ring-label' }, props.label)
      : null,
    props.sub
      ? h('text', { x: '50%', y: '64%', textAnchor: 'middle', dominantBaseline: 'middle', className: 'ec-ring-sub' }, props.sub)
      : null,
  );
}

function Stat(props) {
  return h('div', { style: st({ minWidth: 0 }, props.style) },
    h('div', { className: 'ec-stat-value', style: props.tone ? { color: `var(--ec-${props.tone})` } : undefined }, props.value),
    h('div', { className: 'ec-stat-label' }, props.label),
    props.hint ? h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 2 } }, props.hint) : null,
  );
}

function ScoreBar(props) {
  const max = props.max === undefined ? 15 : props.max;
  const percent = clampNumber(percentOf(props.value, max), 0, 100);
  const tone = percent >= 80 ? 'ok' : percent >= 60 ? 'brand' : percent >= 40 ? 'warn' : 'bad';
  return h('div', { style: { marginBottom: 8 } },
    h('div', { className: 'ec-row-between', style: { marginBottom: 3 } },
      h('span', { className: 'ec-small' }, props.label),
      h('span', { className: 'ec-small ec-muted ec-mono' }, props.display || `${roundHalf(props.value)} / ${max}`),
    ),
    h(ProgressBar, { value: props.value, total: max, tone }),
  );
}

function Empty(props) {
  return h('div', { className: 'ec-empty', style: props.style },
    props.icon ? h(Icon, { name: props.icon, size: 26, style: { color: 'var(--dsw-alias-label-tertiary, #8a8f98)' } }) : null,
    h('div', { className: 'ec-empty-title' }, props.title || L('暂无数据', 'Nothing here yet')),
    props.desc ? h('div', null, props.desc) : null,
    props.action ? h('div', { style: { marginTop: 10 } }, props.action) : null,
  );
}

function Loading(props) {
  return h('div', { className: 'ec-empty', style: props.style },
    h('div', { className: 'ec-row', style: { justifyContent: 'center', gap: 10 } },
      h('span', { className: 'ec-spinner' }),
      h('span', { className: 'ec-small ec-muted' }, props.label || L('加载中…', 'Loading…')),
    ),
    props.rows
      ? h('div', { style: { marginTop: 14, display: 'grid', gap: 8 } },
        Array.from({ length: props.rows }).map((_, index) => h('div', { key: index, className: 'ec-skeleton', style: { width: `${70 + (index % 3) * 10}%`, margin: '0 auto' } })),
      )
      : null,
  );
}

/** Inline "AI is grading… Ns elapsed" strip for long AI requests. */
function GradingHint(props) {
  const seconds = useElapsed(!!props.active);
  if (!props.active) return null;
  const slow = seconds >= 20;
  const base = props.label || L('AI 正在批改', 'AI is grading');
  const tail = slow
    ? L(`长文本可能需要 20–60 秒（已等待 ${Math.round(seconds)} 秒）`, `Long texts can take 20–60s (${Math.round(seconds)}s elapsed)`)
    : L(`已等待 ${Math.round(seconds)} 秒`, `${Math.round(seconds)}s elapsed`);
  return h('div', { className: 'ec-row', style: { gap: 8, marginTop: 8, alignItems: 'center', flexWrap: 'wrap' } },
    h('span', { className: 'ec-spinner' }),
    h('span', { className: 'ec-tiny ec-muted' }, `${base}… ${tail}`),
  );
}

function ErrorNotice(props) {
  const message = props.error ? describeError(props.error) : (props.message || L('加载失败', 'Failed to load'));
  return h('div', {
    className: 'ec-card',
    style: { borderColor: 'color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5484d) 38%, transparent)' },
  },
    h('div', { className: 'ec-row', style: { gap: 8 } },
      h(Icon, { name: 'alert', size: 16, style: { color: 'var(--ec-bad)' } }),
      h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
        h('div', { className: 'ec-h3' }, props.title || L('出错了', 'Something went wrong')),
        h('div', { className: 'ec-small ec-muted' }, message),
      ),
      props.onRetry ? h(Btn, { size: 'sm', variant: 'outline', onClick: props.onRetry }, L('重试', 'Retry')) : null,
    ),
  );
}

function Segmented(props) {
  const options = props.options || [];
  return h('div', { className: 'ec-segmented', style: st({ display: 'flex', alignItems: 'center', flexWrap: 'nowrap', gap: 4, padding: 3, borderRadius: 999, background: 'var(--dsw-alias-bg-layer-2, #f2f4f7)', width: 'fit-content', maxWidth: '100%', overflowX: 'auto' }, props.style) },
    options.map((option) => {
      const value = typeof option === 'string' ? option : option.value;
      const label = typeof option === 'string' ? option : option.label;
      const active = value === props.value;
      return h('button', {
        key: value,
        type: 'button',
        className: 'ec-tab',
        'data-active': active ? 'true' : 'false',
        'aria-pressed': active ? 'true' : 'false',
        style: st({ padding: '4px 12px', background: active ? 'var(--dsw-alias-bg-base, #fff)' : 'transparent', boxShadow: active ? '0 1px 3px rgba(0,0,0,.12)' : 'none' }, props.size === 'sm' ? { fontSize: 12, padding: '2px 9px' } : null),
        onClick: () => props.onChange(value),
      }, label);
    }),
  );
}

function Field(props) {
  return h('label', { style: st({ display: 'block', marginBottom: props.inline ? 0 : 12 }, props.style) },
    props.label ? h('div', { className: 'ec-small', style: { fontWeight: 560, marginBottom: 4 } }, props.label) : null,
    props.children,
    props.hint ? h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 4 } }, props.hint) : null,
  );
}

function Input(props) {
  return h('input', {
    className: 'ec-input',
    type: props.type || 'text',
    value: props.value === undefined ? '' : props.value,
    placeholder: props.placeholder,
    inputMode: props.inputMode,
    min: props.min,
    max: props.max,
    style: props.style,
    onChange: (event) => props.onChange && props.onChange(event.target.value),
    onKeyDown: props.onKeyDown,
    disabled: props.disabled,
  });
}

function Textarea(props) {
  return h('textarea', {
    className: 'ec-textarea',
    value: props.value === undefined ? '' : props.value,
    placeholder: props.placeholder,
    rows: props.rows || 8,
    style: props.style,
    spellCheck: props.spellCheck === undefined ? false : props.spellCheck,
    onChange: (event) => props.onChange && props.onChange(event.target.value),
    disabled: props.disabled,
  });
}

function Toggle(props) {
  const on = Boolean(props.checked);
  return h('button', {
    type: 'button',
    role: 'switch',
    'aria-checked': on,
    'aria-label': props.title || props.ariaLabel || props.label || undefined,
    disabled: Boolean(props.disabled),
    onClick: () => { if (props.disabled) return; props.onChange(!on); },
    style: {
      width: 38, height: 22, borderRadius: 999, border: 0, cursor: props.disabled ? 'not-allowed' : 'pointer', opacity: props.disabled ? 0.55 : 1, padding: 2,
      background: on ? 'var(--dsw-alias-brand-primary, #5b6cff)' : 'var(--dsw-alias-border-l2, #cfd4da)',
      display: 'inline-flex', alignItems: 'center', justifyContent: on ? 'flex-end' : 'flex-start',
      transition: 'background .15s', flex: '0 0 auto',
    },
  }, h('span', { style: { width: 18, height: 18, borderRadius: '50%', background: '#fff', boxShadow: '0 1px 2px rgba(0,0,0,.25)' } }));
}

// ---------------------------------------------------------------------------
// Question options
// ---------------------------------------------------------------------------

/**
 * Render a radio list for a multiple-choice question.
 * props: { options:[{key,text}], value, onChange, revealed, answer, disabled }
 */
function QuestionOptions(props) {
  return h('div', { className: 'ec-list' },
    (props.options || []).map((option) => {
      let state = props.value === option.key ? 'selected' : 'default';
      if (props.revealed) {
        if (option.key === props.answer) state = 'correct';
        else if (props.value === option.key) state = 'wrong';
        else state = 'default';
      }
      return h('button', {
        key: option.key,
        type: 'button',
        className: 'ec-option',
        'data-state': state,
        disabled: props.disabled || props.revealed,
        onClick: () => props.onChange && props.onChange(option.key),
      },
        h('span', { className: 'ec-option-key' }, option.key),
        h('span', { style: { flex: '1 1 auto' } }, option.text),
        props.revealed && option.key === props.answer ? h(Icon, { name: 'check', size: 15, style: { color: 'var(--ec-ok)', marginTop: 2 } }) : null,
        props.revealed && props.value === option.key && option.key !== props.answer ? h(Icon, { name: 'x', size: 15, style: { color: 'var(--ec-bad)', marginTop: 2 } }) : null,
      );
    }),
  );
}

// ---------------------------------------------------------------------------
// Text rendering
// ---------------------------------------------------------------------------

/**
 * Select or double-click an English word inside any article text to look it up.
 * Uses the same /words/search dictionary as the vocabulary tab; the card is
 * fixed to the bottom-right so it works inside scrolled articles without
 * needing portal/positioning maths.
 */
function richTextSentenceAt(selection) {
  try {
    if (!selection || selection.isCollapsed || !selection.anchorNode) return '';
    const node = selection.anchorNode;
    const textNode = node.nodeType === 3
      ? node
      : (node.firstChild && node.firstChild.nodeType === 3 ? node.firstChild : null);
    if (!textNode) return '';
    const paragraphEl = textNode.parentElement;
    if (!paragraphEl) return '';
    const paragraph = String(paragraphEl.textContent || '');
    if (paragraph.length < 12) return '';
    let offset = Number(selection.anchorOffset) || 0;
    if (node.nodeType !== 3) offset = 0;
    offset = Math.max(0, Math.min(offset, paragraph.length));
    const boundary = /[.!?;。！？；]/;
    let start = offset;
    while (start > 0 && !boundary.test(paragraph[start - 1])) start -= 1;
    while (start < paragraph.length && /\s/.test(paragraph[start])) start += 1;
    let end = offset;
    while (end < paragraph.length && !boundary.test(paragraph[end])) end += 1;
    if (end < paragraph.length) end += 1;
    const sentence = paragraph.slice(start, end).replace(/\s+/g, ' ').trim();
    return sentence.length >= 12 ? sentence.slice(0, 400) : '';
  } catch (error) {
    return '';
  }
}

function RichText(props) {
  const text = String(props.text || '');
  const paragraphs = text.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
  const className = props.className || 'ec-article';

  const [lookup, setLookup] = React.useState(null);
  const lookupRef = React.useRef(null);
  lookupRef.current = lookup;
  const [lookupPos, setLookupPos] = React.useState(null);
  const lookupDragRef = React.useRef(null);

  const closeLookup = React.useCallback(() => {
    setLookup(null);
    setLookupPos(null);
  }, []);

  const onLookupDragStart = React.useCallback((event) => {
    if (event.button !== undefined && event.button !== 0) return;
    if (event.target && event.target.closest && event.target.closest('button')) return;
    const card = event.currentTarget && event.currentTarget.closest ? event.currentTarget.closest('.ec-lookup') : null;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    lookupDragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    };
    event.preventDefault();
    const move = (moveEvent) => {
      const drag = lookupDragRef.current;
      if (!drag) return;
      const maxLeft = Math.max(8, window.innerWidth - (drag.width || 260) - 8);
      const maxTop = Math.max(8, window.innerHeight - (drag.height || 180) - 8);
      const left = Math.min(maxLeft, Math.max(8, drag.left + (moveEvent.clientX - drag.startX)));
      const top = Math.min(maxTop, Math.max(8, drag.top + (moveEvent.clientY - drag.startY)));
      setLookupPos({ left, top });
    };
    const stop = () => {
      lookupDragRef.current = null;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  }, []);

  const lookupPosStyle = lookupPos
    ? { left: lookupPos.left, top: lookupPos.top, right: 'auto', bottom: 'auto' }
    : undefined;
  const lookupHeadProps = {
    onPointerDown: onLookupDragStart,
    title: L('拖动标题可移动查词窗口', 'Drag the title to move this lookup window'),
    style: { cursor: 'move', userSelect: 'none', touchAction: 'none' },
  };

  React.useEffect(() => {
    if (!lookup) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setLookup(null);
        setLookupPos(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lookup]);

  const chooseWord = React.useCallback((raw, context) => {
    const match = /^[A-Za-z][A-Za-z'-]{1,32}$/.exec(String(raw || '').trim());
    if (!match) return;
    const word = match[0].toLowerCase();
    setLookup({
      kind: 'word',
      word,
      context: String(context || '').replace(/\s+/g, ' ').trim().slice(0, 400),
      status: 'loading',
      result: null,
      error: null,
      adding: false,
      aiStatus: 'idle',
      ai: null,
      aiError: null,
    });
    api.get('/words/search?q=' + encodeURIComponent(word))
      .then((result) => {
        setLookup((previous) => (previous && previous.word === word
          ? { ...previous, status: 'ready', result }
          : previous));
      })
      .catch((error) => {
        setLookup((previous) => (previous && previous.word === word
          ? { ...previous, status: 'error', error }
          : previous));
      });
  }, []);

  const chooseSentence = React.useCallback((raw) => {
    const sentence = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 500);
    if (sentence.length < 12) return;
    setLookup({ kind: 'sentence', sentence, status: 'ready', aiStatus: 'loading', ai: null, aiError: null });
    api.post('/ai/explain', { text: sentence, context: props.lookupContext || '' })
      .then((result) => {
        setLookup((previous) => (previous && previous.sentence === sentence
          ? { ...previous, aiStatus: 'ready', ai: result }
          : previous));
      })
      .catch((error) => {
        setLookup((previous) => (previous && previous.sentence === sentence
          ? { ...previous, aiStatus: 'error', aiError: describeError(error) }
          : previous));
      });
  }, [props.lookupContext]);

  const lastPickRef = React.useRef({ text: '', at: 0 });
  const pickSelection = React.useCallback((raw, context) => {
    const text = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!text) return;
    const now = Date.now();
    // A double-click fires both mouseup and dblclick; de-dupe the same pick.
    if (lastPickRef.current.text === text && now - lastPickRef.current.at < 700) return;
    lastPickRef.current = { text, at: now };
    if (/^[A-Za-z][A-Za-z'-]{1,32}$/.test(text)) chooseWord(text, context);
    else if (text.length >= 12) chooseSentence(text);
  }, [chooseWord, chooseSentence]);

  const onPickWord = React.useCallback(() => {
    if (props.lookup === false) return;
    try {
      const selection = window.getSelection ? window.getSelection() : null;
      if (selection && selection.isCollapsed === false) pickSelection(selection.toString(), richTextSentenceAt(selection));
    } catch {
      // selection APIs are best-effort; never break article rendering
    }
  }, [pickSelection, props.lookup]);

  const onDoubleClickWord = React.useCallback((event) => {
    if (props.lookup === false) return;
    try {
      const selection = window.getSelection ? window.getSelection() : null;
      if (selection && selection.isCollapsed === false) pickSelection(selection.toString(), richTextSentenceAt(selection));
      else if (event && event.target && typeof event.target.textContent === 'string') {
        // 双击但浏览器未选中时，退回按所在段落取句（避免把 Selection 对象转成字符串）。
        pickSelection(event.target.textContent);
      }
    } catch {
      // ignore
    }
  }, [pickSelection, props.lookup]);

  const addLookupWord = React.useCallback(() => {
    const current = lookupRef.current;
    if (!current || current.adding) return;
    setLookup((previous) => (previous ? { ...previous, adding: true } : previous));
    const context = String(current.context || props.lookupContext || '').replace(/\s+/g, ' ').trim().slice(0, 400);
    api.post('/words/add', { word: current.word, context })
      .then((result) => {
        toast(result && result.created === false
          ? L('该词已在生词本中', 'Already in your wordbook')
          : (context ? L('已加入生词本，并记录原句', 'Added with the original sentence') : L('已加入生词本', 'Added to your wordbook')), 'success');
        if (typeof props.onWordAdded === 'function') props.onWordAdded(current.word, context);
        setLookup((previous) => (previous ? { ...previous, adding: false } : previous));
      })
      .catch((error) => {
        toast(describeError(error), 'error');
        setLookup((previous) => (previous ? { ...previous, adding: false } : previous));
      });
  }, [props.lookupContext, props.onWordAdded]);

  const explainLookupWord = React.useCallback(() => {
    const current = lookupRef.current;
    if (!current || current.aiStatus === 'loading') return;
    setLookup((previous) => (previous ? { ...previous, aiStatus: 'loading', aiError: null } : previous));
    api.post('/ai/word', { word: current.word })
      .then((result) => {
        setLookup((previous) => (previous && previous.word === current.word
          ? { ...previous, aiStatus: 'ready', ai: result }
          : previous));
      })
      .catch((error) => {
        setLookup((previous) => (previous && previous.word === current.word
          ? { ...previous, aiStatus: 'error', aiError: describeError(error) }
          : previous));
      });
  }, []);

  const handlers = {
    onMouseUp: onPickWord,
    onDoubleClick: onDoubleClickWord,
    onTouchEnd: onPickWord,
  };

  const closeLookupButton = h(Btn, { variant: 'ghost', size: 'sm', icon: 'x', title: L('关闭', 'Close'), onClick: closeLookup });
  let card = null;
  if (lookup && lookup.kind === 'sentence') {
    const explanation = lookup.ai || null;
    card = h('div', { className: 'ec-lookup ec-lookup-sentence', role: 'dialog', 'aria-label': L('AI 句子精讲', 'AI sentence explain'), style: lookupPosStyle },
      h('div', Object.assign({ className: 'ec-lookup-head' }, lookupHeadProps),
        h('span', { className: 'ec-lookup-word' }, L('AI 句子精讲', 'AI sentence explain')),
        closeLookupButton,
      ),
      h('div', { className: 'ec-lookup-quote' }, lookup.sentence),
      lookup.aiStatus === 'loading'
        ? h('div', { className: 'ec-small ec-muted', style: { marginTop: 8 } }, L('AI 正在拆解句子…', 'AI is explaining the sentence…'))
        : null,
      lookup.aiStatus === 'error'
        ? h('div', { className: 'ec-small', style: { color: 'var(--ec-warn)', marginTop: 8 } },
          describeError(lookup.aiError),
          h(Btn, {
            size: 'sm', variant: 'outline', icon: 'refresh', style: { marginLeft: 8 },
            onClick: () => chooseSentence(lookup.sentence),
          }, L('重试', 'Retry')))
        : null,
      explanation && explanation.translation
        ? h('div', { className: 'ec-small', style: { marginTop: 8 } }, String(explanation.translation))
        : null,
      explanation && Array.isArray(explanation.points) && explanation.points.length > 0
        ? h('div', null, explanation.points.slice(0, 4).map((point, index) =>
          h('div', { key: index, className: 'ec-lookup-point' },
            point.sentence ? h('div', { className: 'ec-small ec-muted' }, String(point.sentence)) : null,
            point.analysis ? h('div', { className: 'ec-small', style: { marginTop: 2 } }, String(point.analysis)) : null,
            Array.isArray(point.grammar) && point.grammar.length > 0
              ? h('div', { className: 'ec-lookup-grammar' },
                point.grammar.slice(0, 4).map((grammar, grammarIndex) => h(Pill, { key: grammarIndex }, String(grammar))))
              : null,
          )))
        : null,
      explanation && Array.isArray(explanation.keyWords) && explanation.keyWords.length > 0
        ? h('div', { className: 'ec-lookup-ai' }, explanation.keyWords.slice(0, 6).map((item, index) =>
          h('div', { key: index, className: 'ec-small', style: { marginTop: 4 } },
            h('span', { className: 'ec-mono', style: { fontWeight: 600 } }, String(item.word || '')),
            item.note ? h('span', { className: 'ec-muted' }, ' — ' + String(item.note)) : null)))
        : null,
      explanation && Array.isArray(explanation.paraphraseMap) && explanation.paraphraseMap.length > 0
        ? h('div', { className: 'ec-lookup-ai' },
          h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 8 } }, L('同义替换（可迁移到写作）', 'Paraphrases')),
          explanation.paraphraseMap.slice(0, 6).map((item, index) =>
            h('div', { key: index, className: 'ec-lookup-point' },
              h('span', { className: 'ec-mono', style: { fontWeight: 620 } }, String(item.phrase || '')),
              item.meaning ? h('span', { className: 'ec-small ec-muted' }, ' — ' + String(item.meaning)) : null,
              item.usage ? h('div', { className: 'ec-tiny ec-muted', style: { marginTop: 2 } }, String(item.usage)) : null,
              item.tip ? h('div', { className: 'ec-tiny ec-faint', style: { marginTop: 2 } }, String(item.tip)) : null,
            )))
        : null,
    );
  } else if (lookup) {
    card = h('div', { className: 'ec-lookup', role: 'dialog', 'aria-label': L('查词', 'Word lookup'), style: lookupPosStyle },
      h('div', Object.assign({ className: 'ec-lookup-head' }, lookupHeadProps),
        h('span', { className: 'ec-lookup-word' }, lookup.word),
        closeLookupButton,
      ),
      lookup.context
        ? h('div', { className: 'ec-lookup-quote', style: { marginTop: 6, fontSize: 12 } }, lookup.context)
        : null,
      lookup.status === 'loading' ? h('div', { className: 'ec-small ec-muted' }, L('正在查词…', 'Looking up…')) : null,
      lookup.status === 'error' ? h('div', { className: 'ec-small', style: { color: 'var(--ec-bad)' } }, describeError(lookup.error)) : null,
      lookup.status === 'ready'
        ? h('div', null, (function renderEntry() {
          const result = lookup.result || {};
          const first = Array.isArray(result.results) && result.results.length > 0 ? result.results[0] : null;
          if (!first) {
            return h('div', { className: 'ec-small ec-muted' }, L('词典未收录这个词，可直接加入生词本。', 'Not in the dictionary — add it to your wordbook instead.'));
          }
          const phon = first.phonetic ? String(first.phonetic) : '';
          const lines = String(first.translation || first.definition || '').split(/\n+/).slice(0, 3);
          return h('div', null,
            phon ? h('div', { className: 'ec-small ec-faint' }, phon) : null,
            lines.map((line, index) => h('div', { key: index, className: 'ec-small', style: { marginTop: 2 } }, line)),
          );
        })())
        : null,
      lookup.status === 'ready'
        ? h('div', { className: 'ec-lookup-actions' },
          h(Btn, { size: 'sm', variant: 'primary', icon: 'plus', disabled: lookup.adding, onClick: addLookupWord },
            lookup.adding ? L('加入中…', 'Adding…') : L('加入生词本', 'Add to wordbook')),
          h(Btn, { size: 'sm', variant: 'outline', icon: 'sparkles', disabled: lookup.aiStatus === 'loading', onClick: explainLookupWord },
            lookup.aiStatus === 'loading' ? L('AI 解析中…', 'AI explaining…') : L('AI 详解', 'AI explain')),
        )
        : null,
      lookup.aiStatus === 'error' ? h('div', { className: 'ec-small', style: { color: 'var(--ec-warn)', marginTop: 8 } }, lookup.aiError) : null,
      lookup.aiStatus === 'ready' && lookup.ai
        ? h('div', { className: 'ec-lookup-ai' },
          lookup.ai.meaning ? h('div', { className: 'ec-small', style: { marginTop: 6 } }, String(lookup.ai.meaning)) : null,
          lookup.ai.translation ? h('div', { className: 'ec-small', style: { marginTop: 6 } }, String(lookup.ai.translation)) : null,
          lookup.ai.usage ? h('div', { className: 'ec-small ec-muted', style: { marginTop: 4 } }, String(lookup.ai.usage)) : null,
          Array.isArray(lookup.ai.examples) && lookup.ai.examples.length > 0
            ? h('div', { style: { marginTop: 6 } },
              lookup.ai.examples.slice(0, 3).map((example, index) => h('div', { key: index, className: 'ec-small ec-muted' },
                typeof example === 'string' ? example : `${example.en || ''}${example.zh ? ' — ' + example.zh : ''}`,
              )))
            : null,
          Array.isArray(lookup.ai.paraphrases) && lookup.ai.paraphrases.length > 0
            ? h('div', { style: { marginTop: 8 } },
              h('div', { className: 'ec-tiny ec-faint' }, L('同义替换', 'Paraphrases')),
              lookup.ai.paraphrases.slice(0, 4).map((item, index) => h('div', { key: index, className: 'ec-small', style: { marginTop: 3 } },
                h('span', { className: 'ec-mono', style: { fontWeight: 620 } }, String(item.term || '')),
                item.register ? h('span', { className: 'ec-tiny ec-faint' }, ' · ' + String(item.register)) : null,
                item.usage ? h('span', { className: 'ec-muted' }, ' — ' + String(item.usage)) : null,
              )))
            : null,
          lookup.ai.examTip
            ? h('div', { className: 'ec-small', style: { marginTop: 8, color: 'var(--ec-warn)' } },
              L('考点：', 'Exam tip: ') + String(lookup.ai.examTip))
            : null,
        )
        : null,
    );
  }

  if (paragraphs.length <= 1) {
    return h('div', { className, style: props.style, ...handlers }, text.replace(/\n/g, ' '), card);
  }
  return h('div', { className, style: props.style, ...handlers },
    paragraphs.map((paragraph, index) => h('p', { key: index }, paragraph.replace(/\n/g, ' '))),
    card,
  );
}

function Bullets(props) {
  return h('ul', { style: st({ margin: 0, paddingLeft: 18 }, props.style) },
    (props.items || []).map((item, index) => h('li', { key: index, style: { marginBottom: 4 } },
      typeof item === 'string' ? item : h(RichText, { text: String(item), className: 'ec-small' }),
    )),
  );
}

function DividerLabel(props) {
  return h('div', { className: 'ec-divider-label', style: props.style }, props.children || props.label || '');
}

// ---------------------------------------------------------------------------
// Overlays
// ---------------------------------------------------------------------------

const ecModalStack = [];
let ecModalSeq = 0;
let ecModalBodyOverflow = null;

function Modal(props) {
  const modalRef = React.useRef(null);
  const onCloseRef = React.useRef(props.onClose);
  onCloseRef.current = props.onClose;
  const titleIdRef = React.useRef(null);
  if (!titleIdRef.current) {
    ecModalSeq += 1;
    titleIdRef.current = `ec-modal-title-${ecModalSeq}`;
  }
  const titleId = titleIdRef.current;
  const [dragOffset, setDragOffset] = React.useState(null);
  const draggable = props.draggable === true;
  const onHeaderPointerDown = (event) => {
    if (!draggable || !modalRef.current) return;
    if (event.button !== undefined && event.button !== 0) return;
    if (event.target && event.target.closest && event.target.closest('button')) return;
    const startX = event.clientX;
    const startY = event.clientY;
    const limitX = Math.max(0, window.innerWidth / 2 - 120);
    const limitY = Math.max(0, window.innerHeight / 2 - 80);
    event.preventDefault();
    const move = (moveEvent) => {
      const nextX = Math.max(-limitX, Math.min(limitX, moveEvent.clientX - startX));
      const nextY = Math.max(-limitY, Math.min(limitY, moveEvent.clientY - startY));
      setDragOffset({ x: nextX, y: nextY });
    };
    const stop = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  };
  React.useEffect(() => {
    const previous = document.activeElement;
    const entry = {
      close: () => {
        const handler = onCloseRef.current;
        if (typeof handler === 'function') handler();
      },
    };
    ecModalStack.push(entry);
    if (ecModalStack.length === 1) {
      try {
        ecModalBodyOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
      } catch {
        // ignore
      }
    }
    const node = modalRef.current;
    if (node && typeof node.focus === 'function') {
      try {
        node.focus();
      } catch {
        // ignore
      }
    }
    const onKey = (event) => {
      const top = ecModalStack[ecModalStack.length - 1];
      if (event.key === 'Escape') {
        if (top === entry) {
          event.preventDefault();
          entry.close();
        }
        return;
      }
      if (event.key !== 'Tab' || top !== entry || !modalRef.current) return;
      const focusables = modalRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      const list = Array.prototype.filter.call(focusables, (element) => !element.disabled && element.offsetParent !== null);
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      const index = ecModalStack.indexOf(entry);
      if (index >= 0) ecModalStack.splice(index, 1);
      if (ecModalStack.length === 0) {
        try {
          document.body.style.overflow = ecModalBodyOverflow || '';
        } catch {
          // ignore
        }
        ecModalBodyOverflow = null;
      }
      if (previous && typeof previous.focus === 'function') {
        try {
          previous.focus();
        } catch {
          // ignore
        }
      }
    };
  }, []);
  return h('div', {
    className: 'ec-overlay',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': titleId,
    onMouseDown: (event) => {
      if (event.target === event.currentTarget && props.onClose) props.onClose();
    },
  },
    h('div', {
      ref: modalRef,
      className: 'ec-modal',
      tabIndex: -1,
      style: Object.assign(
        {},
        props.width ? { width: `min(${props.width}px, 100%)` } : null,
        dragOffset ? { transform: `translate(${dragOffset.x}px, ${dragOffset.y}px)` } : null,
      ),
    },
      h('div', {
        className: 'ec-row-between',
        onPointerDown: onHeaderPointerDown,
        title: draggable ? L('拖动标题可移动窗口', 'Drag the title to move the window') : undefined,
        style: {
          marginBottom: 12,
          cursor: draggable ? 'move' : undefined,
          userSelect: draggable ? 'none' : undefined,
          touchAction: draggable ? 'none' : undefined,
        },
      },
        h('div', null,
          h('div', { className: 'ec-h2', id: titleId }, props.title),
          props.subtitle ? h('div', { className: 'ec-small ec-muted' }, props.subtitle) : null,
        ),
        h(Btn, { variant: 'ghost', size: 'sm', icon: 'x', onClick: props.onClose }, L('关闭', 'Close')),
      ),
      props.children,
      props.footer ? h('div', { className: 'ec-row', style: { marginTop: 14, justifyContent: 'flex-end' } }, props.footer) : null,
    ),
  );
}

function ToastHost(props) {
  const items = props.items || [];
  if (items.length === 0) return null;
  return h('div', { className: 'ec-toast-wrap', 'aria-live': 'polite' },
    items.map((item) => h('div', {
      key: item.id,
      className: 'ec-toast',
      'data-kind': item.kind,
      role: item.kind === 'error' ? 'alert' : 'status',
      tabIndex: 0,
      title: L('点击关闭', 'Click to dismiss'),
      onClick: () => {
        if (props.onDismiss) props.onDismiss(item.id);
      },
      onKeyDown: (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        if (props.onDismiss) props.onDismiss(item.id);
      },
    }, item.message)),
  );
}

// ---------------------------------------------------------------------------
// Badges
// ---------------------------------------------------------------------------

function AIBadge(props) {
  const ai = props.ai || {};
  if (ai.available) {
    return h(Pill, { tone: 'brand', title: ai.model ? `${ai.model}` : undefined },
      h(Icon, { name: 'sparkles', size: 12 }),
      L('AI 已连接', 'AI ready'),
      ai.model ? h('span', { className: 'ec-tiny ec-faint' }, `· ${String(ai.model).split('/').pop()}`) : null,
    );
  }
  return h(Pill, { tone: 'warn', title: L('在 DSH 中配置默认模型后可用', 'Configure a default model in DSH') },
    h(Icon, { name: 'sparkles', size: 12 }),
    L('AI 未配置', 'AI off'),
  );
}

function StreakPill(props) {
  return h(Pill, { tone: 'warn' },
    h(Icon, { name: 'flame', size: 12 }),
    `${L('连续', 'Streak')} ${props.current || 0} ${L('天', 'd')}`,
  );
}

// ---------------------------------------------------------------------------
// Icons (24x24 stroke glyphs; PanelGlyph is 16x16 like the host sidebar icons)
// ---------------------------------------------------------------------------

const ICON_SHAPES = {
  grid: [['rect', { x: 3.5, y: 3.5, width: 7, height: 7, rx: 1.5 }], ['rect', { x: 13.5, y: 3.5, width: 7, height: 4.5, rx: 1.5 }], ['rect', { x: 13.5, y: 10.5, width: 7, height: 10, rx: 1.5 }], ['rect', { x: 3.5, y: 13.5, width: 7, height: 7, rx: 1.5 }]],
  book: [['path', { d: 'M4 19.5V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z' }], ['path', { d: 'M19 15H6a2 2 0 0 0-2 2' }]],
  headphones: [['path', { d: 'M4 14v-2a8 8 0 0 1 16 0v2' }], ['rect', { x: 2.5, y: 13.5, width: 4, height: 6.5, rx: 1.6 }], ['rect', { x: 17.5, y: 13.5, width: 4, height: 6.5, rx: 1.6 }]],
  reading: [['path', { d: 'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z' }], ['path', { d: 'M14 3v6h6' }], ['path', { d: 'M8 13h8' }], ['path', { d: 'M8 17h5' }]],
  pen: [['path', { d: 'M12 20h9' }], ['path', { d: 'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z' }]],
  languages: [['path', { d: 'M4 5h9' }], ['path', { d: 'M8 3v2' }], ['path', { d: 'M11 5c0 4.5-3.2 7.4-7 8.5' }], ['path', { d: 'M6 9c1.2 2.2 3 3.7 5 4.5' }], ['path', { d: 'M13.5 20l4-10 4 10' }], ['path', { d: 'M15 16.5h5' }]],
  mic: [['rect', { x: 9, y: 2.5, width: 6, height: 11, rx: 3 }], ['path', { d: 'M5.5 11a6.5 6.5 0 0 0 13 0' }], ['path', { d: 'M12 17.5V21' }], ['path', { d: 'M8.5 21h7' }]],
  timer: [['circle', { cx: 12, cy: 13, r: 8 }], ['path', { d: 'M12 9v4l2.5 1.5' }], ['path', { d: 'M9 2.5h6' }]],
  settings: [['path', { d: 'M4 7h16' }], ['path', { d: 'M4 12h16' }], ['path', { d: 'M4 17h16' }], ['circle', { cx: 9, cy: 7, r: 2 }], ['circle', { cx: 15, cy: 12, r: 2 }], ['circle', { cx: 8, cy: 17, r: 2 }]],
  search: [['circle', { cx: 11, cy: 11, r: 6.5 }], ['path', { d: 'M20 20l-3.8-3.8' }]],
  plus: [['path', { d: 'M12 5v14' }], ['path', { d: 'M5 12h14' }]],
  x: [['path', { d: 'M6 6l12 12' }], ['path', { d: 'M18 6L6 18' }]],
  check: [['path', { d: 'M4.5 12.5l5 5 10-11' }]],
  play: [['path', { d: 'M8 5.5v13l10-6.5z', fill: 'currentColor' }]],
  pause: [['path', { d: 'M9 5v14' }], ['path', { d: 'M15 5v14' }]],
  refresh: [['path', { d: 'M20 12a8 8 0 1 1-2.4-5.7' }], ['path', { d: 'M20 4v5h-5' }]],
  trash: [['path', { d: 'M4 7h16' }], ['path', { d: 'M9 7V4.5h6V7' }], ['path', { d: 'M6.5 7l1 13h9l1-13' }], ['path', { d: 'M10 11v6' }], ['path', { d: 'M14 11v6' }]],
  volume: [['path', { d: 'M4 9.5h4l5-4v13l-5-4H4z' }], ['path', { d: 'M16.5 8.5a5 5 0 0 1 0 7' }], ['path', { d: 'M19 6a8.5 8.5 0 0 1 0 12' }]],
  'volume-off': [['path', { d: 'M4 9.5h4l5-4v13l-5-4H4z' }], ['path', { d: 'M17 9.5l5 5' }], ['path', { d: 'M22 9.5l-5 5' }]],
  star: [['path', { d: 'M12 3.5l2.7 5.6 6 .8-4.4 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.3 9.9l6-.8z' }]],
  flame: [['path', { d: 'M12 21c4 0 6.5-2.6 6.5-6 0-4-3-6.3-3.5-9.5-2 1.8-3 3.9-3 5.5-1-1-1.5-2-1.7-3.5C8 10 5.5 12 5.5 15c0 3.4 2.5 6 6.5 6z' }]],
  clock: [['circle', { cx: 12, cy: 12, r: 8.5 }], ['path', { d: 'M12 7.5V12l3 2' }]],
  download: [['path', { d: 'M12 3.5v11' }], ['path', { d: 'M7.5 10.5L12 15l4.5-4.5' }], ['path', { d: 'M5 19.5h14' }]],
  upload: [['path', { d: 'M12 20V8.5' }], ['path', { d: 'M7.5 13L12 8.5l4.5 4.5' }], ['path', { d: 'M5 4.5h14' }]],
  sparkles: [['path', { d: 'M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z' }], ['path', { d: 'M18.5 14.5l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z' }]],
  'arrow-right': [['path', { d: 'M4.5 12h14' }], ['path', { d: 'M13.5 7l5 5-5 5' }]],
  'arrow-left': [['path', { d: 'M19.5 12h-14' }], ['path', { d: 'M10.5 7l-5 5 5 5' }]],
  'chevron-right': [['path', { d: 'M9 5l7 7-7 7' }]],
  'chevron-down': [['path', { d: 'M6 9l6 6 6-6' }]],
  eye: [['path', { d: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z' }], ['circle', { cx: 12, cy: 12, r: 3 }]],
  'eye-off': [['path', { d: 'M4 4l16 16' }], ['path', { d: 'M9.9 5.9A9.8 9.8 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.6' }], ['path', { d: 'M6.1 7.7A17.4 17.4 0 0 0 2.5 12S6 18.5 12 18.5a9.6 9.6 0 0 0 4-.9' }]],
  copy: [['rect', { x: 9, y: 9, width: 11, height: 11, rx: 2 }], ['path', { d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' }]],
  external: [['path', { d: 'M14 4h6v6' }], ['path', { d: 'M20 4l-9 9' }], ['path', { d: 'M18 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5' }]],
  info: [['circle', { cx: 12, cy: 12, r: 8.5 }], ['path', { d: 'M12 11v5' }], ['circle', { cx: 12, cy: 8, r: 0.9, fill: 'currentColor', stroke: 'none' }]],
  alert: [['path', { d: 'M12 4l9 16H3z' }], ['path', { d: 'M12 10v4' }], ['circle', { cx: 12, cy: 17.2, r: 0.9, fill: 'currentColor', stroke: 'none' }]],
  list: [['path', { d: 'M8 6h13' }], ['path', { d: 'M8 12h13' }], ['path', { d: 'M8 18h13' }], ['circle', { cx: 3.8, cy: 6, r: 1.1, fill: 'currentColor', stroke: 'none' }], ['circle', { cx: 3.8, cy: 12, r: 1.1, fill: 'currentColor', stroke: 'none' }], ['circle', { cx: 3.8, cy: 18, r: 1.1, fill: 'currentColor', stroke: 'none' }]],
  target: [['circle', { cx: 12, cy: 12, r: 8.5 }], ['circle', { cx: 12, cy: 12, r: 4.5 }], ['circle', { cx: 12, cy: 12, r: 1.1, fill: 'currentColor', stroke: 'none' }]],
  translate: [['path', { d: 'M4 5h9' }], ['path', { d: 'M8 3v2' }], ['path', { d: 'M11 5c0 4.5-3.2 7.4-7 8.5' }], ['path', { d: 'M6 9c1.2 2.2 3 3.7 5 4.5' }], ['path', { d: 'M13.5 20l4-10 4 10' }], ['path', { d: 'M15 16.5h5' }]],
  bolt: [['path', { d: 'M13 3L5 13.5h5.5L11 21l8-10.5h-5.5z' }]],
  chart: [
    ['path', { d: 'M4 20V10' }],
    ['path', { d: 'M10 20V4' }],
    ['path', { d: 'M16 20v-7' }],
    ['path', { d: 'M22 20H2' }],
  ],
  rotate: [['path', { d: 'M20 12a8 8 0 1 1-2.4-5.7' }], ['path', { d: 'M20 4v5h-5' }]],
  sun: [['circle', { cx: 12, cy: 12, r: 4.2 }], ['path', { d: 'M12 2.6v2.1M12 19.3v2.1M2.6 12h2.1M19.3 12h2.1M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M18.7 5.3l-1.5 1.5M6.8 17.2l-1.5 1.5' }]],
  moon: [['path', { d: 'M20.2 14.3A8.6 8.6 0 1 1 9.7 3.8a6.9 6.9 0 0 0 10.5 10.5z' }]],
  auto: [['rect', { x: 3, y: 4.5, width: 18, height: 12, rx: 2 }], ['path', { d: 'M8.5 20h7' }], ['path', { d: 'M12 16.5V20' }]],
};

function Icon(props) {
  const size = props.size || 16;
  const shapes = ICON_SHAPES[props.name] || ICON_SHAPES.info;
  return h('svg', {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: props.strokeWidth || 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
    focusable: 'false',
    style: props.style,
    className: props.className,
  }, shapes.map((shape, index) => h(shape[0], { key: index, ...shape[1] })));
}

function PanelGlyph(props) {
  const size = Number.isFinite(Number(props.size)) ? Number(props.size) : 18;
  return h('svg', {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
    focusable: 'false',
  },
    h('path', { d: 'M2.7 3.6c1.8-.8 3.6-.8 5.3.1v8.5c-1.7-.9-3.5-.9-5.3-.1z' }),
    h('path', { d: 'M13.3 3.6c-1.8-.8-3.6-.8-5.3.1v8.5c1.7-.9 3.5-.9 5.3-.1z' }),
    h('path', { d: 'M11.4 11.7c1 .4 1.7 1 2.1 1.8' }),
  );
}

// ---------------------------------------------------------------------------
// Visual refresh (light-first). Loaded after the base sheet so these rules win
// on equal specificity; every colour still routes through theme tokens, so the
// dark theme keeps working through the token fallbacks.
// ---------------------------------------------------------------------------

CSS_CHUNKS.push(`
.ec-root {
  --ec-radius: 16px;
  --ec-radius-sm: 10px;
  --ec-radius-xs: 8px;
  --ec-gap: 16px;
  --ec-brand-strong: color-mix(in srgb, var(--ec-brand) 76%, #1c2140);
  --ec-brand-soft: color-mix(in srgb, var(--ec-brand) 11%, transparent);
  --ec-surface: var(--dsw-alias-bg-layer-1, #ffffff);
  --ec-surface-2: var(--dsw-alias-bg-layer-2, #eef1f7);
  --ec-surface-3: color-mix(in srgb, var(--ec-surface-2) 55%, var(--ec-surface));
  --ec-border: var(--dsw-alias-border-l1, #e4e8f0);
  --ec-border-strong: var(--dsw-alias-border-l2, #ccd4e1);
  --ec-text: var(--dsw-alias-label-primary, #1a1f2b);
  --ec-text-2: var(--dsw-alias-label-secondary, #5b6474);
  --ec-text-3: var(--dsw-alias-label-tertiary, #8b93a3);
  --ec-shadow-xs: 0 1px 2px rgba(16, 24, 40, .05);
  --ec-shadow-sm: 0 1px 2px rgba(16, 24, 40, .04), 0 10px 28px -20px rgba(16, 24, 40, .22);
  --ec-shadow-md: 0 2px 6px rgba(16, 24, 40, .05), 0 20px 46px -24px rgba(16, 24, 40, .30);
  --ec-shadow-lg: 0 2px 8px rgba(16, 24, 40, .06), 0 36px 84px -34px rgba(16, 24, 40, .38);
  --ec-ring: 0 0 0 3px color-mix(in srgb, var(--ec-brand) 24%, transparent);
  --ec-font: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif;
  background:
    radial-gradient(1100px 420px at 6% -12%, color-mix(in srgb, var(--ec-brand) 10%, transparent), transparent 62%),
    radial-gradient(860px 380px at 102% -8%, color-mix(in srgb, var(--ec-ok) 7%, transparent), transparent 58%),
    color-mix(in srgb, var(--dsw-alias-bg-base, #f5f7fb) 86%, var(--dsw-alias-bg-layer-2, #e9eef7));
  color: var(--ec-text);
  font-family: var(--ec-font);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
.ec-root ::selection { background: color-mix(in srgb, var(--ec-brand) 24%, transparent); }
.ec-root ::-webkit-scrollbar { width: 9px; height: 9px; }
.ec-root ::-webkit-scrollbar-thumb {
  background: color-mix(in srgb, var(--ec-text-3) 42%, transparent);
  border-radius: 999px; border: 2px solid transparent; background-clip: padding-box;
}
.ec-root ::-webkit-scrollbar-track { background: transparent; }

/* ---------- header ---------- */
.ec-root {
  --ec-header-h: 78px;
  height: 100%; min-height: 0; display: flex; flex-direction: column;
}
.ec-header {
  position: relative; flex: 0 0 auto; display: flex; align-items: center; gap: 14px; flex-wrap: nowrap;
  height: 78px; box-sizing: border-box; padding: 0 22px;
  border-bottom: 1px solid color-mix(in srgb, var(--ec-border) 55%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-bg-base, #f5f7fb) 74%, transparent);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}
.ec-header-main { display: flex; align-items: center; gap: 13px; flex: 1 1 260px; min-width: 0; }
.ec-brand {
  width: 44px; height: 44px; flex: 0 0 auto; border-radius: 14px;
  display: grid; place-items: center; color: #fff;
  background: linear-gradient(140deg, #7b8cff 0%, var(--ec-brand) 52%, #6a4dff 100%);
  box-shadow: 0 10px 24px -12px color-mix(in srgb, var(--ec-brand) 75%, transparent), inset 0 1px 0 rgba(255, 255, 255, .35);
}
.ec-title { margin: 0; font-size: 20px; font-weight: 760; letter-spacing: -.4px; line-height: 1.2; }
.ec-subtitle { margin: 3px 0 0; font-size: 12.5px; color: var(--ec-text-2); display: flex; align-items: center; gap: 8px; flex-wrap: nowrap; min-width: 0; overflow: hidden; }
.ec-subtitle .ec-faint { margin: 0 !important; }
.ec-subtitle .ec-dot { width: 3px; height: 3px; border-radius: 50%; background: var(--ec-text-3); display: inline-block; }
.ec-header-meta { display: flex; align-items: center; gap: 9px; flex-wrap: nowrap; flex: 0 0 auto; }
.ec-countdown {
  display: flex; align-items: baseline; gap: 7px; padding: 8px 13px;
  border-radius: 13px; border: 1px solid color-mix(in srgb, var(--ec-brand) 20%, var(--ec-border));
  background: linear-gradient(160deg, color-mix(in srgb, var(--ec-brand) 9%, var(--ec-surface)), var(--ec-surface) 72%);
  box-shadow: var(--ec-shadow-xs);
}
.ec-countdown-num {
  font-size: 22px; font-weight: 800; line-height: 1; letter-spacing: -.6px;
  font-variant-numeric: tabular-nums;
  background: linear-gradient(135deg, var(--ec-brand), color-mix(in srgb, var(--ec-brand) 48%, #8f5bff));
  -webkit-background-clip: text; background-clip: text; color: var(--ec-brand);
}
@supports ((-webkit-background-clip: text) or (background-clip: text)) {
  .ec-countdown-num { color: transparent; }
}
.ec-countdown-unit { font-size: 11px; font-weight: 560; color: var(--ec-text-2); }

/* ---------- tabs ---------- */
.ec-tabbar {
  position: relative; flex: 0 0 auto; z-index: 6;
  display: flex; align-items: center; gap: 6px; overflow-x: auto; overflow-y: hidden;
  height: 58px; box-sizing: border-box; padding: 0 16px;
  justify-content: center;
  border-bottom: 1px solid color-mix(in srgb, var(--ec-border) 50%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-bg-base, #f5f7fb) 80%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  scrollbar-width: none;
}
.ec-tabbar::-webkit-scrollbar { display: none; }
.ec-tab {
  display: inline-flex; align-items: center; justify-content: center; gap: 7px;
  flex: 1 1 0; min-width: 68px; max-width: 168px; border: 1px solid transparent; cursor: pointer; background: transparent;
  color: var(--ec-text-2); font: inherit; font-size: 13px; font-weight: 600; line-height: 1;
  height: 36px; box-sizing: border-box; padding: 0 10px; border-radius: 999px; white-space: nowrap;
  overflow: hidden;
  user-select: none; -webkit-tap-highlight-color: transparent;
  transition: background .16s ease, color .16s ease, border-color .16s ease, box-shadow .16s ease;
}
.ec-tab:hover {
  background: color-mix(in srgb, var(--ec-surface) 62%, transparent);
  border-color: color-mix(in srgb, var(--ec-border) 72%, transparent);
  color: var(--ec-text);
}
.ec-tab:active {
  background: color-mix(in srgb, var(--ec-brand) 12%, transparent);
  border-color: color-mix(in srgb, var(--ec-brand) 26%, transparent);
}
.ec-tab[data-active="true"] {
  color: var(--ec-brand);
  background: color-mix(in srgb, var(--ec-brand) 13%, transparent);
  border-color: color-mix(in srgb, var(--ec-brand) 30%, transparent);
  box-shadow: none;
}
.ec-tab[data-active="true"]:hover {
  background: color-mix(in srgb, var(--ec-brand) 18%, transparent);
}
.ec-tab svg { opacity: .82; }
.ec-tab[data-active="true"] svg { opacity: 1; }
.ec-tab:focus-visible { outline: none; box-shadow: var(--ec-ring); }

/* ---------- body & cards ---------- */
.ec-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden; padding: 18px 22px 32px; }
.ec-card {
  background: var(--ec-surface);
  border: 1px solid var(--ec-border);
  border-radius: var(--ec-radius);
  padding: 17px 19px;
  box-shadow: var(--ec-shadow-sm);
  transition: box-shadow .22s ease, border-color .22s ease, transform .22s ease;
}
.ec-card + .ec-card { margin-top: 15px; }
.ec-card:hover { box-shadow: var(--ec-shadow-md); border-color: color-mix(in srgb, var(--ec-border-strong) 70%, transparent); }
.ec-grid .ec-card:hover { transform: translateY(-1px); }
.ec-card .ec-h2 { font-size: 15.5px; font-weight: 670; letter-spacing: -.15px; }
.ec-card .ec-h3 { font-size: 13.5px; font-weight: 640; }
.ec-h2 { font-size: 15.5px; font-weight: 670; letter-spacing: -.15px; }
.ec-h3 { font-size: 13.5px; font-weight: 640; }
.ec-small { font-size: 12.5px; }
.ec-tiny { font-size: 11.5px; }
.ec-muted { color: var(--ec-text-2); }
.ec-faint { color: var(--ec-text-3); }

/* ---------- buttons ---------- */
.ec-btn {
  border-radius: var(--ec-radius-sm); font-weight: 590; padding: 7px 14px;
  background: var(--ec-surface-2); color: var(--ec-text);
  transition: background .16s ease, border-color .16s ease, color .16s ease, box-shadow .16s ease, transform .16s ease, filter .16s ease;
}
.ec-btn:hover { filter: none; background: color-mix(in srgb, var(--ec-surface-2) 78%, var(--ec-text-3) 8%); }
.ec-btn:active { transform: translateY(.5px); filter: none; }
.ec-btn-primary {
  background: linear-gradient(140deg, color-mix(in srgb, var(--ec-brand) 82%, #fff) 0%, var(--ec-brand) 48%, color-mix(in srgb, var(--ec-brand) 80%, #3e2bff) 100%);
  color: #fff; border-color: transparent;
  box-shadow: 0 10px 22px -12px color-mix(in srgb, var(--ec-brand) 65%, transparent), inset 0 1px 0 rgba(255, 255, 255, .28);
}
.ec-btn-primary:hover {
  filter: brightness(1.04);
  box-shadow: 0 14px 28px -14px color-mix(in srgb, var(--ec-brand) 72%, transparent), inset 0 1px 0 rgba(255, 255, 255, .28);
  transform: translateY(-1px);
}
.ec-btn-outline { background: var(--ec-surface); border-color: var(--ec-border-strong); color: var(--ec-text); }
.ec-btn-outline:hover { border-color: color-mix(in srgb, var(--ec-brand) 55%, var(--ec-border-strong)); color: var(--ec-brand); background: color-mix(in srgb, var(--ec-brand) 5%, var(--ec-surface)); }
.ec-btn-ghost { background: transparent; color: var(--ec-text-2); }
.ec-btn-ghost:hover { background: var(--ec-surface-2); color: var(--ec-text); }
.ec-btn-danger { background: color-mix(in srgb, var(--ec-bad) 10%, transparent); color: var(--ec-bad); border-color: transparent; }
.ec-btn-danger:hover { background: color-mix(in srgb, var(--ec-bad) 16%, transparent); }
.ec-btn-sm { padding: 4px 10px; font-size: 12px; border-radius: 9px; gap: 5px; }
.ec-btn:focus-visible { outline: none; box-shadow: var(--ec-ring); }
.ec-btn[disabled] { opacity: .45; box-shadow: none; transform: none; }

/* ---------- inputs ---------- */
.ec-input, .ec-textarea, .ec-select {
  color: var(--ec-text);
  background: var(--ec-surface);
  border: 1px solid var(--ec-border-strong);
  border-radius: var(--ec-radius-sm);
  padding: 8px 12px;
  transition: border-color .16s ease, box-shadow .16s ease, background .16s ease;
}
.ec-input:hover, .ec-textarea:hover, .ec-select:hover { border-color: color-mix(in srgb, var(--ec-border-strong) 60%, var(--ec-text-3)); }
.ec-input:focus, .ec-textarea:focus, .ec-select:focus { border-color: var(--ec-brand); box-shadow: var(--ec-ring); }
.ec-input::placeholder, .ec-textarea::placeholder { color: var(--ec-text-3); }
.ec-textarea { min-height: 140px; }

/* ---------- pills / progress / stats ---------- */
.ec-pill { padding: 2px 9px; border: 1px solid transparent; background: var(--ec-surface-2); color: var(--ec-text-2); font-weight: 580; }
.ec-pill-brand { background: var(--ec-brand-soft); color: var(--ec-brand); border-color: color-mix(in srgb, var(--ec-brand) 16%, transparent); }
.ec-pill-ok { background: color-mix(in srgb, var(--ec-ok) 11%, transparent); color: var(--ec-ok); border-color: color-mix(in srgb, var(--ec-ok) 18%, transparent); }
.ec-pill-warn { background: color-mix(in srgb, var(--ec-warn) 12%, transparent); color: var(--ec-warn); border-color: color-mix(in srgb, var(--ec-warn) 20%, transparent); }
.ec-pill-bad { background: color-mix(in srgb, var(--ec-bad) 10%, transparent); color: var(--ec-bad); border-color: color-mix(in srgb, var(--ec-bad) 18%, transparent); }
.ec-progress { height: 8px; background: var(--ec-surface-2); box-shadow: inset 0 1px 2px rgba(16, 24, 40, .05); }
.ec-progress > span { background: linear-gradient(90deg, color-mix(in srgb, var(--ec-brand) 58%, #fff), var(--ec-brand)); }
.ec-stat-value { font-size: 24px; font-weight: 780; letter-spacing: -.5px; }
.ec-stat-label { font-size: 11.5px; font-weight: 540; color: var(--ec-text-2); }

/* ---------- option rows & lists ---------- */
.ec-option {
  border-radius: 12px; padding: 10px 13px;
  background: var(--ec-surface); border-color: var(--ec-border);
  transition: border-color .14s ease, background .14s ease, box-shadow .14s ease;
}
.ec-option:hover { border-color: color-mix(in srgb, var(--ec-brand) 42%, var(--ec-border)); background: color-mix(in srgb, var(--ec-brand) 3%, var(--ec-surface)); box-shadow: var(--ec-shadow-xs); }
.ec-option-key { width: 22px; height: 22px; flex-basis: 22px; font-weight: 700; background: var(--ec-surface-2); }
.ec-list-item { border-radius: 12px; padding: 10px 13px; background: var(--ec-surface); border-color: var(--ec-border); transition: border-color .14s ease, box-shadow .14s ease, transform .14s ease; }
.ec-list-item:hover { border-color: color-mix(in srgb, var(--ec-brand) 40%, var(--ec-border)); box-shadow: var(--ec-shadow-xs); transform: translateY(-1px); }
.ec-list-item[data-active="true"] { border-color: color-mix(in srgb, var(--ec-brand) 50%, var(--ec-border)); background: color-mix(in srgb, var(--ec-brand) 5%, var(--ec-surface)); }

/* ---------- empty / loading ---------- */
.ec-empty {
  padding: 34px 18px; border-radius: var(--ec-radius);
  border: 1px dashed color-mix(in srgb, var(--ec-border-strong) 72%, transparent);
  background: color-mix(in srgb, var(--ec-surface-2) 30%, transparent);
}
.ec-empty svg { padding: 11px; box-sizing: content-box; border-radius: 50%; background: var(--ec-surface); box-shadow: var(--ec-shadow-xs); }
.ec-empty-title { font-size: 14.5px; font-weight: 660; color: var(--ec-text); }
.ec-spinner { width: 20px; height: 20px; border-width: 2.5px; }

/* ---------- overlays ---------- */
.ec-overlay { background: color-mix(in srgb, #0b1020 44%, transparent); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); animation: ec-fade-in .16s ease-out; }
.ec-modal {
  background: var(--ec-surface);
  border: 1px solid color-mix(in srgb, var(--ec-border) 78%, transparent);
  border-radius: 20px; padding: 22px 24px;
  box-shadow: var(--ec-shadow-lg);
  animation: ec-pop-in .22s cubic-bezier(.16, 1, .3, 1);
}
.ec-modal .ec-h2 { font-size: 17px; font-weight: 720; letter-spacing: -.2px; }
.ec-modal .ec-small.ec-muted { margin-top: 3px; }
.ec-toast-wrap { right: 20px; bottom: 20px; gap: 10px; }
.ec-toast {
  min-width: 220px; max-width: 360px; padding: 10px 14px; border-radius: 13px;
  background: color-mix(in srgb, var(--ec-surface) 94%, transparent);
  color: var(--ec-text);
  border: 1px solid var(--ec-border);
  box-shadow: var(--ec-shadow-md);
  backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
}
.ec-toast[data-kind="success"] { border-left: 3px solid var(--ec-ok); }
.ec-toast[data-kind="error"] { border-left: 3px solid var(--ec-bad); }
.ec-toast[data-kind="warn"] { border-left: 3px solid var(--ec-warn); }
.ec-toast[data-kind="info"] { border-left: 3px solid var(--ec-brand); }
.ec-lookup {
  background: var(--ec-surface);
  border: 1px solid var(--ec-border);
  border-radius: 16px; padding: 14px 16px;
  box-shadow: var(--ec-shadow-lg);
}
.ec-lookup-word { font-size: 17px; font-weight: 720; color: var(--ec-text); letter-spacing: -.2px; }

/* ---------- article / script / misc ---------- */
.ec-article { font-size: 15px; line-height: 1.9; }
.ec-article p { margin: 0 0 .85em; }
.ec-script-line { padding: 6px 9px; border-radius: 10px; transition: background .14s ease; }
.ec-script-line:hover { background: color-mix(in srgb, var(--ec-surface-2) 55%, transparent); }
.ec-speaker { font-weight: 720; letter-spacing: .2px; }
.ec-blank {
  min-width: 92px; height: 26px; padding: 0 8px; border-radius: 7px;
  border: 1.5px dashed color-mix(in srgb, var(--ec-brand) 55%, transparent);
  background: color-mix(in srgb, var(--ec-brand) 5%, transparent);
  font-weight: 600;
}
.ec-kbd { border-radius: 6px; padding: 1.5px 6px; background: var(--ec-surface); box-shadow: var(--ec-shadow-xs); }
.ec-flip-face { border-radius: var(--ec-radius); box-shadow: var(--ec-shadow-sm); }
.ec-heat-cell { border-radius: 4px; box-shadow: inset 0 0 0 1px rgba(16, 24, 40, .04); transition: transform .14s ease; }
.ec-heat-cell:hover { transform: scale(1.16); }
.ec-ring-label { font-size: 17px; font-weight: 780; }
.ec-ring-sub { font-size: 9.5px; font-weight: 560; }
.ec-divider-label { font-weight: 540; }
.ec-hr { margin: 14px 0; }

/* ---------- dashboard hero ---------- */
.ec-hero {
  position: relative; overflow: hidden;
  display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 22px; align-items: center;
  padding: 24px 26px; border-radius: calc(var(--ec-radius) + 2px);
  border: 1px solid color-mix(in srgb, var(--ec-brand) 20%, var(--ec-border));
  background:
    radial-gradient(620px 260px at 0% 0%, color-mix(in srgb, var(--ec-brand) 17%, transparent), transparent 68%),
    radial-gradient(420px 220px at 100% 100%, color-mix(in srgb, var(--ec-ok) 10%, transparent), transparent 70%),
    linear-gradient(135deg, color-mix(in srgb, var(--ec-brand) 7%, var(--ec-surface)), var(--ec-surface) 58%);
  box-shadow: var(--ec-shadow-md);
}
.ec-hero::after {
  content: ""; position: absolute; right: -70px; top: -90px; width: 280px; height: 280px; border-radius: 50%;
  background: radial-gradient(circle, color-mix(in srgb, var(--ec-brand) 20%, transparent), transparent 68%);
  pointer-events: none;
}
.ec-hero-main { position: relative; z-index: 1; min-width: 0; }
.ec-hero-eyebrow {
  display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px 3px 8px;
  border-radius: 999px; background: color-mix(in srgb, var(--ec-brand) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--ec-brand) 16%, transparent);
  color: var(--ec-brand); font-size: 11.5px; font-weight: 650; letter-spacing: .2px;
}
.ec-hero-title { margin: 10px 0 7px; font-size: 25px; line-height: 1.24; font-weight: 790; letter-spacing: -.7px; color: var(--ec-text); }
.ec-hero-sub { font-size: 13px; line-height: 1.65; color: var(--ec-text-2); max-width: 620px; }
.ec-hero-stats { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; }
.ec-hero-stat {
  display: flex; flex-direction: column; gap: 2px; min-width: 104px;
  padding: 9px 13px; border-radius: 13px;
  background: color-mix(in srgb, var(--ec-surface) 76%, transparent);
  border: 1px solid color-mix(in srgb, var(--ec-brand) 12%, var(--ec-border));
  box-shadow: var(--ec-shadow-xs);
}
.ec-hero-stat-value { font-size: 18px; font-weight: 750; line-height: 1.2; font-variant-numeric: tabular-nums; }
.ec-hero-stat-label { font-size: 11px; font-weight: 540; color: var(--ec-text-2); }
.ec-hero-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }
.ec-hero-side { position: relative; z-index: 1; display: flex; align-items: center; gap: 16px; }
.ec-hero-ring {
  display: grid; place-items: center; padding: 12px; border-radius: 22px;
  background: color-mix(in srgb, var(--ec-surface) 80%, transparent);
  border: 1px solid color-mix(in srgb, var(--ec-brand) 14%, var(--ec-border));
  box-shadow: var(--ec-shadow-sm);
}
@media (max-width: 820px) {
  /* 顶部高度恒定：窄屏只压缩/收起次要元素，不换行、不增高，避免缩放时布局跳变 */
  .ec-header { gap: 9px; padding: 0 14px; flex-wrap: nowrap; overflow: hidden; }
  .ec-header-main { flex: 1 1 0; min-width: 0; gap: 9px; }
  .ec-header-meta { flex: 0 1 auto; min-width: 0; }
  .ec-header-meta .ec-pill { display: none; }
  .ec-subtitle { display: none; }
  .ec-title { font-size: 18px; }
  .ec-brand { width: 38px; height: 38px; border-radius: 12px; }
  .ec-body { padding: 15px 16px 26px; }
  .ec-hero { grid-template-columns: minmax(0, 1fr); padding: 20px 18px; }
  .ec-hero-title { font-size: 21px; }
  .ec-hero-side { justify-content: flex-start; }
}
@media (prefers-reduced-motion: reduce) {
  .ec-hero, .ec-card, .ec-btn, .ec-tab, .ec-heat-cell { transition: none; }
  .ec-overlay, .ec-modal, .ec-toast { animation: none; }
  .ec-spinner { animation-duration: 2.4s; }
  .ec-skeleton { animation: none; }
}
@keyframes ec-fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes ec-pop-in { from { opacity: 0; transform: translateY(10px) scale(.985); } to { opacity: 1; transform: none; } }
`);

// Visual refresh follow-ups (grids, centred content column, type scale).
CSS_CHUNKS.push(`
.ec-body > div { width: 100%; max-width: 1200px; margin-left: auto; margin-right: auto; }
.ec-grid > .ec-card + .ec-card { margin-top: 0; }
.ec-hero-title { font-size: 24px; }
.ec-hero-sub { font-size: 13.5px; }
.ec-header-cta { white-space: nowrap; }
.ec-countdown + .ec-pill { white-space: nowrap; }
@media (max-width: 560px) {
  .ec-hero-title { font-size: 20px; }
  .ec-hero-stat { min-width: 88px; padding: 8px 11px; }
}
`);

// Component polish: KPI card icons, tags, segmented/option fine-tuning.
CSS_CHUNKS.push(`
.ec-grid .ec-card > .ec-row-between:first-child > svg:last-child {
  padding: 7px; box-sizing: content-box; border-radius: 10px;
  background: color-mix(in srgb, var(--ec-brand) 9%, transparent);
  color: var(--ec-brand);
}
.ec-dash-skill-card > svg:first-child {
  color: var(--ec-brand);
  padding: 9px; box-sizing: content-box; border-radius: 12px;
  background: color-mix(in srgb, var(--ec-brand) 9%, transparent);
}
.ec-kbd { color: var(--ec-text-2); }
.ec-option { box-shadow: none; }
.ec-option[data-state="selected"] { border-color: var(--ec-brand); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ec-brand) 12%, transparent); }
.ec-option[data-state="correct"] { border-color: var(--ec-ok); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ec-ok) 12%, transparent); }
.ec-option[data-state="wrong"] { border-color: var(--ec-bad); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ec-bad) 10%, transparent); }
`);

CSS_CHUNKS.push(`
/* ---------- panel-local appearance (independent of the shell theme) ---------- */
.ec-root[data-appearance="light"] {
  color-scheme: light;
  --dsw-alias-bg-base: #f4f6fb;
  --dsw-alias-bg-layer-1: #ffffff;
  --dsw-alias-bg-layer-2: #eef1f7;
  --dsw-alias-bg-overlay: #ffffff;
  --dsw-alias-border-l1: #e4e8f0;
  --dsw-alias-border-l2: #ccd4e1;
  --dsw-alias-brand-primary: #3f5ae8;
  --dsw-alias-label-primary: #1a1f2b;
  --dsw-alias-label-secondary: #5b6474;
  --dsw-alias-label-tertiary: #667085;
  --dsw-alias-state-error-primary: #e5484d;
  --dsw-alias-state-idle-primary: #8a90a0;
  --dsw-alias-state-success-primary: #0b7f55;
  --dsw-alias-state-warn-primary: #92600a;
  --dsw-specific-sidebar-fill: #f0f2f8;
}
.ec-root[data-appearance="dark"] {
  color-scheme: dark;
  --dsw-alias-bg-base: #0e1116;
  --dsw-alias-bg-layer-1: #161b24;
  --dsw-alias-bg-layer-2: #1c222d;
  --dsw-alias-bg-overlay: #1b2130;
  --dsw-alias-border-l1: #242c39;
  --dsw-alias-border-l2: #323c4c;
  --dsw-alias-brand-primary: #4f6ae8;
  --dsw-alias-label-primary: #e8ebf3;
  --dsw-alias-label-secondary: #a8b1c2;
  --dsw-alias-label-tertiary: #7f8899;
  --dsw-alias-state-error-primary: #f0626a;
  --dsw-alias-state-idle-primary: #8b93a3;
  --dsw-alias-state-success-primary: #2ecb86;
  --dsw-alias-state-warn-primary: #e5a32b;
  --dsw-specific-sidebar-fill: #141a23;
}
.ec-root[data-appearance="dark"] .ec-hero {
  border-color: color-mix(in srgb, var(--ec-brand) 26%, transparent);
}
`);
