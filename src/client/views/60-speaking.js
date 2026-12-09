// ===== SpeakingView：口语训练（列表 → 题目/提示 → 示范朗读 → 录音/识别 → 提交 → 反馈） =====
// 本文件会被 scripts/build-client.mjs 拼进 Client 的单一 factory 闭包：
// 禁止 import/export/JSX/require/第三方库/顶层 await；顶层只允许声明与
// CSS_CHUNKS.push；其它顶层标识符一律带 Speaking 前缀，避免与别的视图撞名。
// 网络只走 props.api；语音/录音只走 Speech.*；本地偏好只走 readLocal/writeLocal。

CSS_CHUNKS.push(`
.ec-speaking-passage {
  font-size: 15.5px;
  line-height: 1.85;
}
.ec-speaking-keywords {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ec-speaking-rec {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin-top: 8px;
  font-size: 12.5px;
  font-weight: 560;
  color: var(--dsw-alias-state-error-primary, #e5484d);
}
.ec-speaking-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--dsw-alias-state-error-primary, #e5484d);
  animation: ec-speaking-pulse 1.1s ease-in-out infinite;
}
@keyframes ec-speaking-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: .35; transform: scale(.82); }
}
.ec-speaking-interim {
  min-height: 20px;
  margin-top: 6px;
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px dashed var(--dsw-alias-border-l2, #cfd4da);
  background: var(--dsw-alias-bg-layer-2, #f2f4f7);
  color: var(--dsw-alias-label-secondary, #5c6370);
  font-size: 12.5px;
  font-style: italic;
  line-height: 1.6;
}
.ec-speaking-sample {
  font-size: 14px;
  line-height: 1.8;
}
`);

// ---------------------------------------------------------------------------
// Top-level helpers (Speaking-prefixed so other view files cannot collide)
// ---------------------------------------------------------------------------

const SpeakingKindMeta = {
  'read-aloud': { zh: '朗读', en: 'Read aloud' },
  topic: { zh: '话题', en: 'Topic' },
  dialogue: { zh: '对话', en: 'Dialogue' },
};

const SpeakingKindOrder = ['read-aloud', 'topic', 'dialogue'];

const SpeakingDimensionDefs = [
  { key: 'fluency', zh: '流利度', en: 'Fluency' },
  { key: 'pronunciation', zh: '发音', en: 'Pronunciation' },
  { key: 'vocabulary', zh: '词汇', en: 'Vocabulary' },
  { key: 'grammar', zh: '语法', en: 'Grammar' },
];

const SpeakingSelfEvalOptions = [
  { value: 'weak', zh: '需要加强', en: 'Needs work' },
  { value: 'ok', zh: '一般', en: 'Fair' },
  { value: 'good', zh: '不错', en: 'Good' },
];

function SpeakingKindLabel(kind) {
  const meta = SpeakingKindMeta[kind];
  if (meta) return L(meta.zh, meta.en);
  return kind ? String(kind) : L('其它', 'Other');
}

/** practice.speaking[id] -> { attempts, lastAt } | null */
function SpeakingHistoryOf(history, id) {
  if (!history || typeof history !== 'object' || !id) return null;
  const record = history[id];
  if (!record || typeof record !== 'object') return null;
  const attempts = Number(record.attempts) || 0;
  if (attempts <= 0) return null;
  return { attempts, lastAt: record.lastAt || '' };
}

// ---------------------------------------------------------------------------
// SpeakingView
// ---------------------------------------------------------------------------

/** 口语回答草稿：切 tab / 刷新后可以恢复未提交的回答。 */
function SpeakingDraftKey(id) {
  return 'speaking-draft:' + String(id);
}

function SpeakingDraftRead(id) {
  try {
    const draft = readLocal(SpeakingDraftKey(id));
    if (!draft || typeof draft !== 'object') return null;
    const text = typeof draft.text === 'string' ? draft.text : '';
    const notes = typeof draft.notes === 'string' ? draft.notes : '';
    if (!text.trim() && !notes.trim()) return null;
    return { text: text, notes: notes, seconds: Number(draft.seconds) || 0, at: Number(draft.at) || 0 };
  } catch {
    return null;
  }
}

function SpeakingDraftClear(id) {
  try {
    writeLocal(SpeakingDraftKey(id), {});
  } catch {
    // ignore
  }
}

function SpeakingView(props) {
  const api = props.api;
  const settings = props.settings || {};
  const reload = props.reload || (() => {});
  const aiAvailable = Boolean(props.ai && props.ai.available);

  const mountedRef = React.useRef(true);
  const recorderRef = React.useRef(null);
  const recognitionRef = React.useRef(null);
  const audioUrlRef = React.useRef(null);
  const demoTokenRef = React.useRef(0);
  const topicTokenRef = React.useRef(0);

  const [selectedId, setSelectedId] = React.useState(null);
  const [kindFilter, setKindFilter] = React.useState('all');
  const [transcript, setTranscript] = React.useState('');
  const [notes, setNotes] = React.useState('');
  const [interim, setInterim] = React.useState('');
  const [result, setResult] = React.useState(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [submittedKey, setSubmittedKey] = React.useState('');
  const submittedKeyRef = React.useRef('');
  submittedKeyRef.current = submittedKey;
  const [grading, setGrading] = React.useState(false);
  const [selfEval, setSelfEval] = React.useState('');
  const [audioUrl, setAudioUrl] = React.useState('');
  const [recState, setRecState] = React.useState('idle');
  const [recognizing, setRecognizing] = React.useState(false);
  const [demoPlaying, setDemoPlaying] = React.useState(false);
  const [showSample, setShowSample] = React.useState(false);

  // Unmount: stop every media pipeline and release the object URL.
  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      demoTokenRef.current += 1;
      try {
        if (recognitionRef.current) recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
      try {
        if (recorderRef.current) recorderRef.current.cancel();
      } catch {
        // ignore
      }
      recorderRef.current = null;
      if (audioUrlRef.current) {
        try {
          URL.revokeObjectURL(audioUrlRef.current);
        } catch {
          // ignore
        }
        audioUrlRef.current = null;
      }
      Speech.stopSpeaking();
    };
  }, []);

  const listRequest = useApi('/speaking/list', []);
  const detailPath = selectedId ? `/speaking/${encodeURIComponent(selectedId)}` : null;
  const detailRequest = useApi(detailPath, [selectedId]);
  const rawDetail = selectedId ? detailRequest.data : null;
  const detail = rawDetail && String(rawDetail.id) === String(selectedId) ? rawDetail : null;

  const keywords = React.useMemo(
    () => (detail && Array.isArray(detail.keywords) ? detail.keywords.filter(Boolean).map((word) => String(word)) : []),
    [detail],
  );
  const tips = React.useMemo(
    () => (detail && Array.isArray(detail.tips) ? detail.tips.filter(Boolean).map((tip) => String(tip)) : []),
    [detail],
  );
  const totalSeconds = detail ? Math.max(60, (Number(detail.minutes) || 3) * 60) : 0;
  const timer = useTimer(0);
  const demoText = detail ? String(detail.text || detail.sampleAnswer || '').trim() : '';
  const recordingSupported = Speech.recordingSupported();
  const recognitionSupported = Speech.recognitionSupported();
  const speechReady = Speech.supported();

  // Reset the attempt UI whenever a different topic is opened / detail closes.
  // The cleanup also stops media when navigating away (and on unmount).
  React.useEffect(() => {
    setTranscript('');
    setNotes('');
    setInterim('');
    setResult(null);
    setSubmittedKey('');
    setSelfEval('');
    setShowSample(false);
    setDemoPlaying(false);
    setRecognizing(false);
    setRecState('idle');
    if (audioUrlRef.current) {
      try {
        URL.revokeObjectURL(audioUrlRef.current);
      } catch {
        // ignore
      }
      audioUrlRef.current = null;
    }
    setAudioUrl('');
    if (selectedId) {
      const draft = SpeakingDraftRead(selectedId);
      if (draft) {
        setTranscript(draft.text);
        setNotes(draft.notes);
        toast(L('已恢复上次未提交的回答', 'Restored your unsaved answer'), 'info');
      }
    }
    topicTokenRef.current += 1;
    return () => {
      demoTokenRef.current += 1;
      topicTokenRef.current += 1;
      try {
        if (recognitionRef.current) recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
      try {
        if (recorderRef.current) recorderRef.current.cancel();
      } catch {
        // ignore
      }
      recorderRef.current = null;
      Speech.stopSpeaking();
      if (audioUrlRef.current) {
        try {
          URL.revokeObjectURL(audioUrlRef.current);
        } catch {
          // ignore
        }
        audioUrlRef.current = null;
      }
    };
  }, [selectedId]);

  // 草稿自动保存（500ms 防抖），并在切 tab 卸载前 flush 最后一次输入。
  React.useEffect(function saveSpeakingDraft() {
    if (!selectedId) return undefined;
    const timeout = setTimeout(function persist() {
      const text = transcript.trim();
      const noteText = notes.trim();
      if (!text && !noteText) return;
      try {
        writeLocal(SpeakingDraftKey(selectedId), {
          text: transcript,
          notes: notes,
          seconds: timer.seconds,
          at: Date.now(),
        });
      } catch {
        // storage may be unavailable
      }
    }, 500);
    return () => clearTimeout(timeout);
  }, [selectedId, transcript, notes, timer.seconds]);

  const speakingFlushRef = React.useRef(null);
  speakingFlushRef.current = selectedId ? { id: selectedId, text: transcript, notes: notes, seconds: timer.seconds } : null;
  React.useEffect(function flushSpeakingDraftOnUnmount() {
    return function onUnmount() {
      const pending = speakingFlushRef.current;
      if (!pending || !pending.id) return;
      if (!pending.text.trim() && !pending.notes.trim()) return;
      const submitted = submittedKeyRef.current;
      if (submitted && submitted === (pending.text.trim() + '\u0000' + pending.notes.trim())) return;
      try {
        writeLocal(SpeakingDraftKey(pending.id), {
          text: pending.text,
          notes: pending.notes,
          seconds: pending.seconds,
          at: Date.now(),
        });
      } catch {
        // ignore
      }
    };
  }, []);

  // Start (or restart) the countdown once a topic payload is available.
  React.useEffect(() => {
    if (!detail) return undefined;
    const total = Math.max(60, (Number(detail.minutes) || 3) * 60);
    timer.reset(total);
    timer.start(total);
    return () => timer.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail && detail.id]);

  // --- speech synthesis (demo reading) ------------------------------------

  const stopDemo = React.useCallback(() => {
    demoTokenRef.current += 1;
    Speech.stopSpeaking();
    setDemoPlaying(false);
  }, []);

  // --- speech recognition (dictation) -------------------------------------

  const stopRecognition = React.useCallback(() => {
    const handle = recognitionRef.current;
    recognitionRef.current = null;
    if (handle) {
      try {
        handle.stop();
      } catch {
        // ignore
      }
    }
    setRecognizing(false);
    setInterim('');
  }, []);

  // --- microphone recording (MediaRecorder) -------------------------------

  const cancelRecording = React.useCallback(() => {
    const handle = recorderRef.current;
    recorderRef.current = null;
    setRecState('idle');
    if (handle) {
      try {
        handle.cancel();
      } catch {
        // ignore
      }
    }
  }, []);

  const stopRecording = React.useCallback(() => {
    const handle = recorderRef.current;
    recorderRef.current = null;
    setRecState('idle');
    if (!handle) return;
    const topicToken = topicTokenRef.current;
    handle.stop().then((blob) => {
      if (!mountedRef.current) return;
      if (topicTokenRef.current !== topicToken) {
        return;
      }
      if (!blob) {
        toast(L('没有录到声音，请检查麦克风后重试。', 'No audio was captured. Check the microphone and retry.'), 'warn');
        return;
      }
      if (audioUrlRef.current) {
        try {
          URL.revokeObjectURL(audioUrlRef.current);
        } catch {
          // ignore
        }
      }
      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;
      setAudioUrl(url);
      toast(L('录音完成，可以回放。', 'Recording ready. Play it back.'), 'success');
    }).catch(() => {
      if (mountedRef.current && topicTokenRef.current === topicToken) toast(L('录音失败，请重试。', 'Recording failed. Please retry.'), 'error');
    });
  }, []);

  const beginRecognition = React.useCallback(() => {
    if (!Speech.recognitionSupported()) {
      toast(L('当前浏览器不支持语音识别，请手写或粘贴转写。', 'Speech recognition is unavailable in this browser; type your transcript.'), 'warn');
      return;
    }
    if (recognitionRef.current) return;
    if (recorderRef.current) cancelRecording();
    setInterim('');
    const handle = Speech.startRecognition({
      lang: 'en-US',
      interim: true,
      continuous: false,
      onTranscript: (payload) => {
        if (!mountedRef.current) return;
        const finalPart = String((payload && payload.final) || '').trim();
        const interimPart = String((payload && payload.interim) || '');
        if (finalPart) {
          setTranscript((previous) => {
            const trimmed = previous.trim();
            return trimmed ? `${trimmed} ${finalPart}` : finalPart;
          });
        }
        setInterim(interimPart);
      },
      onDone: () => {
        recognitionRef.current = null;
        if (!mountedRef.current) return;
        setRecognizing(false);
        setInterim('');
      },
      onError: (code) => {
        recognitionRef.current = null;
        if (!mountedRef.current) return;
        setRecognizing(false);
        setInterim('');
        const denied = code === 'not-allowed' || code === 'service-not-allowed' || code === 'audio-capture';
        toast(denied
          ? L('麦克风不可用或权限被拒绝，可以直接手写转写。', 'Microphone unavailable or permission denied; type your transcript instead.')
          : L('语音识别失败，请重试或手动输入。', 'Speech recognition failed; retry or type your transcript.'), 'warn');
      },
    });
    if (!handle) {
      toast(L('当前浏览器不支持语音识别，请手写转写。', 'Speech recognition is unavailable; type your transcript.'), 'warn');
      return;
    }
    recognitionRef.current = handle;
    setRecognizing(true);
  }, [cancelRecording]);

  const beginRecording = React.useCallback(async () => {
    if (!Speech.recordingSupported()) {
      toast(L('当前浏览器不支持录音，可以只填写转写文本。', 'Recording is not supported in this browser; type your transcript instead.'), 'warn');
      return;
    }
    if (recorderRef.current) return;
    if (recognitionRef.current) stopRecognition();
    stopDemo();
    setRecState('starting');
    const topicToken = topicTokenRef.current;
    let handle = null;
    try {
      handle = await Speech.startRecording();
    } catch {
      handle = null;
    }
    if (!mountedRef.current || topicTokenRef.current !== topicToken) {
      if (handle) {
        try {
          handle.cancel();
        } catch {
          // ignore
        }
      }
      return;
    }
    if (!handle) {
      setRecState('idle');
      toast(L('麦克风不可用或权限被拒绝，可以手写转写。', 'Microphone unavailable or permission denied; type your transcript instead.'), 'warn');
      return;
    }
    recorderRef.current = handle;
    setRecState('recording');
  }, [stopRecognition, stopDemo]);

  const beginDemo = React.useCallback(() => {
    if (!demoText) {
      toast(L('这题还没有可朗读的文本。', 'This topic has no text to read yet.'), 'warn');
      return;
    }
    if (!Speech.supported()) {
      toast(L('当前浏览器不支持朗读，可以自己朗读并录音。', 'Speech synthesis is unavailable; read it aloud yourself.'), 'warn');
      return;
    }
    if (recognitionRef.current) stopRecognition();
    if (recorderRef.current) cancelRecording();
    demoTokenRef.current += 1;
    const token = demoTokenRef.current;
    Speech.stopSpeaking();
    setDemoPlaying(true);
    Speech.speak(demoText, {
      rate: Number(settings.ttsRate) || 0.95,
      voiceName: settings.ttsVoice || '',
    }).then(() => {
      if (!mountedRef.current || demoTokenRef.current !== token) return;
      setDemoPlaying(false);
    }).catch(() => {
      if (!mountedRef.current || demoTokenRef.current !== token) return;
      setDemoPlaying(false);
      toast(L('朗读失败，请检查浏览器语音设置。', 'Playback failed; check your browser speech settings.'), 'warn');
    });
  }, [demoText, settings.ttsRate, settings.ttsVoice, stopRecognition, cancelRecording]);

  // --- selection / attempt lifecycle --------------------------------------

  const resetSession = React.useCallback(() => {
    if (selectedId) SpeakingDraftClear(selectedId);
    stopRecognition();
    cancelRecording();
    stopDemo();
    setTranscript('');
    setNotes('');
    setInterim('');
    setResult(null);
    setSelfEval('');
    if (audioUrlRef.current) {
      try {
        URL.revokeObjectURL(audioUrlRef.current);
      } catch {
        // ignore
      }
      audioUrlRef.current = null;
    }
    setAudioUrl('');
    const total = detail ? Math.max(60, (Number(detail.minutes) || 3) * 60) : 0;
    timer.reset(total);
    timer.start(total);
    toast(L('已清空，重新开始。', 'Cleared. Start again.'), 'info');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail, selectedId, stopRecognition, cancelRecording, stopDemo]);

  const submitAttempt = React.useCallback(async () => {
    if (!detail || submitting) return;
    const text = transcript.trim();
    const noteText = notes.trim();
    if (!text && !noteText) {
      toast(L('请先录音转写或写下你的回答，再提交。', 'Record/transcribe or type your answer before submitting.'), 'warn');
      return;
    }
    setSubmitting(true);
    timer.stop();
    const total = Math.max(60, (Number(detail.minutes) || 3) * 60);
    const seconds = clampNumber(total - timer.seconds, 0, total);
    try {
      const data = await api.post('/speaking/submit', { id: detail.id, transcript: text, notes: noteText, seconds });
      if (!mountedRef.current) return;
      setResult(data || {});
      setSubmittedKey(text + '\u0000' + noteText);
      SpeakingDraftClear(detail.id);
      toast(L('已提交。', 'Submitted.'), 'success');
      if (reload) reload();
      if (listRequest.reload) listRequest.reload();
    } catch (error) {
      if (mountedRef.current) {
        toast(describeError(error), 'error');
        // 提交失败：恢复计时器，避免练习时间停在提交那一刻。
        if (timer.started) timer.start(timer.seconds);
      }
    } finally {
      if (mountedRef.current) setSubmitting(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail, submitting, transcript, notes, timer.seconds, api]);

  const regradeAttempt = React.useCallback(async () => {
    if (!detail || grading || !aiAvailable) return;
    const text = transcript.trim();
    if (!text) {
      toast(L('需要先有转写文本才能让 AI 批改。', 'A transcript is required for AI grading.'), 'warn');
      return;
    }
    setGrading(true);
    try {
      const feedback = await api.post('/ai/grade', { kind: 'speaking', id: detail.id, text });
      if (!mountedRef.current) return;
      setResult((previous) => ({ ...(previous || {}), feedback: feedback || null, ai: true }));
      toast(L('AI 批改完成。', 'AI feedback ready.'), 'success');
    } catch (error) {
      if (mountedRef.current) toast(describeError(error), 'error');
    } finally {
      if (mountedRef.current) setGrading(false);
    }
  }, [detail, grading, aiAvailable, transcript, api]);

  const openTopic = React.useCallback((id) => {
    setSelectedId(id);
    setShowSample(false);
  }, []);

  const backToList = React.useCallback(() => setSelectedId(null), []);

  // -------------------------------------------------------------------------
  // List / detail rendering
  // -------------------------------------------------------------------------

  const renderList = () => {
    if (listRequest.loading && !listRequest.data) {
      return h(Loading, { label: L('正在加载口语题目…', 'Loading speaking topics…'), rows: 4 });
    }
    if (listRequest.error) {
      return h(ErrorNotice, { error: listRequest.error, onRetry: listRequest.reload });
    }
    const payload = listRequest.data || {};
    const allItems = Array.isArray(payload.items) ? payload.items : [];
    const history = payload.history || {};
    if (allItems.length === 0) {
      return h(Empty, {
        icon: 'mic',
        title: L('暂无口语练习', 'No speaking topics yet'),
        desc: L('内容包尚未生成，稍后刷新再试。', 'The content pack has not been generated yet. Refresh later.'),
        action: h(Btn, { variant: 'outline', icon: 'refresh', onClick: listRequest.reload }, L('刷新', 'Refresh')),
      });
    }

    const visible = kindFilter === 'all' ? allItems : allItems.filter((item) => item.kind === kindFilter);
    const groups = SpeakingKindOrder.map((kind) => ({
      kind,
      items: visible.filter((item) => item.kind === kind),
    }));
    const otherItems = visible.filter((item) => SpeakingKindOrder.indexOf(item.kind) < 0);
    if (otherItems.length > 0) groups.push({ kind: '__other', items: otherItems });
    const nonEmptyGroups = groups.filter((group) => group.items.length > 0);

    return h('div', null,
      h(SectionHead, {
        first: true,
        title: L('口语训练', 'Speaking practice'),
        desc: L('朗读、话题与对话：先听示范，再录音或语音转写，提交后看反馈。', 'Read aloud, topic and dialogue drills with demo audio, recording and feedback.'),
        right: h(Segmented, {
          options: [{ value: 'all', label: L('全部', 'All') }]
            .concat(SpeakingKindOrder.map((kind) => ({ value: kind, label: SpeakingKindLabel(kind) }))),
          value: kindFilter,
          onChange: setKindFilter,
          size: 'sm',
        }),
      }),
      nonEmptyGroups.length === 0
        ? h(Empty, {
          icon: 'mic',
          title: L('该分类暂无内容', 'Nothing in this category'),
          desc: L('内容包尚未生成，稍后刷新再试。', 'The content pack has not been generated yet. Refresh later.'),
        })
        : nonEmptyGroups.map((group) => h('div', { key: group.kind },
          h(DividerLabel, {
            label: group.kind === '__other' ? L('其它', 'Other') : SpeakingKindLabel(group.kind),
            style: { margin: '14px 0 8px' },
          }),
          h('div', { className: 'ec-list' },
            group.items.map((item) => {
              const historyInfo = SpeakingHistoryOf(history, item.id);
              const meta = [
                SpeakingKindLabel(item.kind),
                `${Number(item.minutes) || 0} ${L('分钟', 'min')}`,
              ];
              if (historyInfo && historyInfo.lastAt) {
                meta.push(`${L('上次', 'Last')} ${fmtDate(historyInfo.lastAt)}`);
              }
              return h('button', {
                key: item.id,
                type: 'button',
                className: 'ec-list-item',
                onClick: () => openTopic(item.id),
              },
                h('span', { style: { flex: '0 0 auto', color: 'var(--dsw-alias-brand-primary, #5b6cff)' } },
                  h(Icon, { name: 'mic', size: 18 })),
                h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
                  h('div', { className: 'ec-h3', style: { margin: 0 } }, item.title || item.id),
                  h('div', { className: 'ec-tiny ec-muted' }, meta.join(' · ')),
                ),
                historyInfo
                  ? h(Pill, { tone: 'brand' }, L(`练过 ${historyInfo.attempts} 次`, `${historyInfo.attempts} attempts`))
                  : null,
                h(Icon, { name: 'chevron-right', size: 15, style: { color: 'var(--dsw-alias-label-tertiary, #8a8f98)' } }),
              );
            }),
          ),
        )),
    );
  };

  const renderPrompt = () => h(Card, { title: L('题目', 'Prompt') },
    detail.promptEn
      ? h('div', { className: 'ec-article', style: { fontSize: 14, marginBottom: 8, lineHeight: 1.7 } }, String(detail.promptEn))
      : null,
    detail.promptCn
      ? h('div', { className: 'ec-small ec-muted' }, String(detail.promptCn))
      : null,
  );

  const renderPassage = () => {
    if (!detail.text) return null;
    return h(Card, { title: L('朗读文本', 'Passage to read') },
      h(RichText, { text: String(detail.text), className: 'ec-article ec-speaking-passage' }),
      !speechReady
        ? h('div', { style: { marginTop: 8 } },
          h(Pill, { tone: 'warn' },
            h(Icon, { name: 'volume-off', size: 12 }),
            L('浏览器不支持朗读，可自己朗读并录音。', 'Speech synthesis is unavailable; read it aloud yourself.')))
        : null,
    );
  };

  const renderKeywords = () => {
    if (keywords.length === 0) return null;
    return h(Card, {
      title: L('提示词', 'Keywords'),
      subtitle: L('尽量把这些词用进你的回答。', 'Try to use these words in your answer.'),
    },
      h('div', { className: 'ec-speaking-keywords' },
        keywords.map((word, index) => h(Pill, { key: index, tone: 'brand' }, word))),
    );
  };

  const renderTips = () => {
    if (tips.length === 0) return null;
    return h(Card, { title: L('表达提示', 'Tips') }, h(Bullets, { items: tips }));
  };

  const renderSample = () => {
    const sample = detail && detail.sampleAnswer ? String(detail.sampleAnswer) : '';
    if (!sample) return null;
    return h(Card, {
      title: L('示范回答', 'Sample answer'),
      right: h(Btn, {
        variant: 'ghost',
        size: 'sm',
        icon: showSample ? 'chevron-down' : 'chevron-right',
        onClick: () => setShowSample(!showSample),
      }, showSample ? L('收起', 'Hide') : L('看示范', 'Show')),
    },
      showSample
        ? h(RichText, { text: sample, className: 'ec-article ec-speaking-sample' })
        : h('div', { className: 'ec-small ec-muted' }, L('先自己说一遍，再看示范对照。', 'Try your own answer first, then compare with the sample.')),
    );
  };

  const renderPractice = () => {
    const recording = recState === 'recording';
    return h(Card, {
      title: L('练习与录音', 'Practice & record'),
      subtitle: L('先听示范，再录下自己的回答；也可以只填写转写。', 'Listen to the demo, then record your own answer, or just type a transcript.'),
    },
      h('div', { className: 'ec-row', style: { marginBottom: 8 } },
        demoPlaying
          ? h(Btn, { variant: 'outline', icon: 'volume-off', onClick: stopDemo }, L('停止示范', 'Stop demo'))
          : h(Btn, {
            variant: 'outline',
            icon: 'volume',
            disabled: !speechReady || !demoText,
            title: demoText ? undefined : L('这题还没有可朗读的文本', 'No text to read yet'),
            onClick: beginDemo,
          }, L('示范朗读', 'Play demo')),
        recording
          ? h(Btn, { variant: 'danger', icon: 'pause', onClick: stopRecording }, L('停止录音', 'Stop recording'))
          : h(Btn, {
            variant: 'primary',
            icon: 'mic',
            disabled: !recordingSupported || recState === 'starting',
            onClick: beginRecording,
          }, recState === 'starting' ? L('正在打开麦克风…', 'Opening mic…') : L('开始录音', 'Record')),
        recognizing
          ? h(Btn, { variant: 'danger', icon: 'pause', onClick: stopRecognition }, L('停止识别', 'Stop dictation'))
          : h(Btn, {
            variant: 'outline',
            icon: 'mic',
            disabled: !recognitionSupported,
            onClick: beginRecognition,
          }, L('语音转写', 'Dictate')),
      ),
      recording
        ? h('div', { className: 'ec-speaking-rec' },
          h('span', { className: 'ec-speaking-dot' }),
          L('录音中… 再次点击「停止录音」结束', 'Recording… click "Stop recording" when done'))
        : null,
      !speechReady
        ? h('div', { className: 'ec-tiny ec-faint', style: { marginBottom: 4 } },
          L('浏览器不支持朗读，仍可自己朗读、录音并提交转写。', 'Speech synthesis unavailable; you can still read aloud, record and submit a transcript.'))
        : null,
      !recordingSupported
        ? h('div', { className: 'ec-tiny ec-faint', style: { marginBottom: 4 } },
          L('当前浏览器不支持录音，可以只填写转写文本。', 'Recording is not supported; type your transcript instead.'))
        : null,
      !recognitionSupported
        ? h('div', { className: 'ec-tiny ec-faint', style: { marginBottom: 4 } },
          L('当前浏览器不支持语音识别，请手写或粘贴转写。', 'Speech recognition is unavailable; type or paste your transcript.'))
        : null,
      audioUrl
        ? h('div', { style: { margin: '8px 0 10px' } },
          h('div', { className: 'ec-small ec-muted', style: { marginBottom: 4 } }, L('我的录音回放', 'Play back my recording')),
          h('audio', { src: audioUrl, controls: true, style: { width: '100%' } }))
        : null,
      h(Field, {
        label: L('我的转写（可手动修改）', 'My transcript (editable)'),
        hint: recognitionSupported
          ? L('点「语音转写」自动识别，结果可手动修正。', 'Use "Dictate" to transcribe, then fix any mistakes.')
          : L('当前浏览器不支持语音识别，请手写或粘贴你的回答。', 'Speech recognition is unavailable; type or paste your answer.'),
      },
        h(Textarea, {
          value: transcript,
          rows: 5,
          spellCheck: true,
          placeholder: L('说出/粘贴你的英文回答…', 'Type or paste your English answer…'),
          onChange: setTranscript,
        })),
      recognizing && interim
        ? h('div', { className: 'ec-speaking-interim' }, interim)
        : null,
      h(Field, {
        label: L('备注（可选）', 'Notes (optional)'),
        hint: L('只随练习记录保存，不参与评分。', 'Saved with the attempt; not graded.'),
        style: { marginTop: 8 },
      },
        h(Input, {
          value: notes,
          placeholder: L('想说但没说的要点、自评…', 'Points you missed, quick self-review…'),
          onChange: setNotes,
        })),
      h(GradingHint, {
        active: submitting,
        label: aiAvailable ? L('AI 正在点评口语', 'AI is grading your speaking') : L('正在提交练习', 'Submitting your attempt'),
      }),
      h('div', { className: 'ec-row', style: { marginTop: 12, justifyContent: 'flex-end' } },
        h(Btn, { variant: 'primary', icon: 'check', onClick: submitAttempt, disabled: submitting || submittedKey === transcript.trim() + '\u0000' + notes.trim() },
          submitting ? L('提交中…', 'Submitting…') : L('提交练习', 'Submit attempt'))),
    );
  };

  const renderResult = () => {
    const resultData = result || {};
    const record = resultData.record && typeof resultData.record === 'object' ? resultData.record : null;
    const feedback = resultData.feedback && typeof resultData.feedback === 'object' ? resultData.feedback : null;
    const score = feedback ? Number(feedback.score) || 0 : 0;
    const band = feedback && feedback.band ? String(feedback.band) : '';
    const errors = feedback && Array.isArray(feedback.errors) ? feedback.errors : [];
    const nextSteps = feedback && Array.isArray(feedback.nextSteps) ? feedback.nextSteps : [];
    return h(Card, {
      title: L('本次结果', 'This attempt'),
      right: record && Number(record.attempts) > 0
        ? h(Pill, { tone: 'brand' }, L(`第 ${Number(record.attempts)} 次`, `Attempt ${Number(record.attempts)}`))
        : null,
    },
      feedback
        ? h('div', null,
          h('div', { className: 'ec-row', style: { gap: 12, alignItems: 'baseline', marginBottom: 10 } },
            h('span', { className: 'ec-stat-value ec-mono', style: { fontSize: 26 } }, `${roundHalf(score)} / 15`),
            band ? h(Pill, { tone: 'ok' }, `Band ${band}`) : null,
            h(AIBadge, { ai: props.ai || { available: false, model: '' } }),
          ),
          h('div', { className: 'ec-grid ec-grid-2' },
            SpeakingDimensionDefs.map((dimension) => h(ScoreBar, {
              key: dimension.key,
              label: L(dimension.zh, dimension.en),
              value: Number(feedback[dimension.key]) || 0,
              max: 15,
            }))),
          errors.length > 0
            ? h('div', { style: { marginTop: 10 } },
              h('div', { className: 'ec-h3' }, L('需要修正', 'Errors')),
              h('div', { className: 'ec-list', style: { marginTop: 6 } },
                errors.map((error, index) => h('div', { key: index, className: 'ec-small', style: { lineHeight: 1.65 } },
                  h('span', { className: 'ec-mark' }, String(error && error.original !== undefined ? error.original : '')),
                  h('span', { className: 'ec-faint' }, ' → '),
                  h('span', null, String(error && error.corrected !== undefined ? error.corrected : '')),
                  error && error.reason
                    ? h('div', { className: 'ec-tiny ec-faint' }, String(error.reason))
                    : null,
                ))))
            : null,
          feedback.transcript
            ? h('div', { style: { marginTop: 10 } },
              h('div', { className: 'ec-h3' }, L('AI 收到的转写', 'Transcript sent to AI')),
              h('div', { className: 'ec-speaking-interim', style: { fontStyle: 'normal' } }, String(feedback.transcript)))
            : null,
          feedback.summary
            ? h('div', { className: 'ec-small ec-muted', style: { marginTop: 10, lineHeight: 1.7 } }, String(feedback.summary))
            : null,
          nextSteps.length > 0
            ? h('div', { style: { marginTop: 10 } },
              h('div', { className: 'ec-h3' }, L('下一步', 'Next steps')),
              h(Bullets, { items: nextSteps.map((step) => String(step)) }))
            : null,
        )
        : h('div', null,
          h('div', { className: 'ec-row', style: { gap: 8 } },
            h(Pill, { tone: 'warn' },
              h(Icon, { name: 'sparkles', size: 12 }),
              result && result.aiError
                ? L('AI 批改失败，暂无评分', 'AI grading failed — no score')
                : L('AI 未配置，暂无评分', 'AI off — no score')),
            h('span', { className: 'ec-small ec-muted' },
              L('对照示范回答与提示自评一下。', 'Compare with the sample answer and tips to self-evaluate.'))),
          result && result.aiError && result.aiError.message
            ? h('div', { className: 'ec-small ec-warn-text', style: { marginTop: 6 } }, String(result.aiError.message))
            : null,
          h('div', { style: { marginTop: 10 } },
            h('div', { className: 'ec-small ec-muted', style: { marginBottom: 6 } },
              L('自评（仅本地记录，不上传）', 'Self-evaluation (local only)')),
            h(Segmented, {
              options: SpeakingSelfEvalOptions.map((option) => ({ value: option.value, label: L(option.zh, option.en) })),
              value: selfEval,
              onChange: setSelfEval,
              size: 'sm',
            })),
          !showSample && detail && detail.sampleAnswer
            ? h('div', { style: { marginTop: 8 } },
              h(Btn, { variant: 'ghost', size: 'sm', icon: 'chevron-right', onClick: () => setShowSample(true) },
                L('展开示范回答', 'Show sample answer')))
            : null,
        ),
      h('div', { className: 'ec-row', style: { marginTop: 12 } },
        h(Btn, {
          variant: 'outline',
          size: 'sm',
          icon: 'sparkles',
          disabled: !aiAvailable || grading,
          title: aiAvailable ? undefined : L('在 DSH 设置里配置默认模型后可用', 'Configure a default model in DSH settings'),
          onClick: regradeAttempt,
        }, grading ? L('AI 批改中…', 'Grading…') : L('AI 重新批改', 'AI re-grade')),
        h(Btn, { variant: 'ghost', size: 'sm', icon: 'rotate', onClick: resetSession }, L('重来', 'Start over')),
      ),
    );
  };

  const renderDetail = () => {
    const backRow = h('div', { className: 'ec-row', style: { marginBottom: 10 } },
      h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-left', disabled: submitting || grading, onClick: backToList }, L('返回列表', 'Back')),
    );
    if (!detail && detailRequest.loading) {
      return h('div', null, backRow, h(Loading, { label: L('正在加载口语题目…', 'Loading topic…'), rows: 3 }));
    }
    if (detailRequest.error) {
      return h('div', null, backRow, h(ErrorNotice, { error: detailRequest.error, onRetry: detailRequest.reload }));
    }
    if (!detail) {
      return h('div', null, backRow, h(Empty, {
        icon: 'mic',
        title: L('未找到这道口语题', 'Topic not found'),
        desc: L('它可能已被移除，返回列表重新选择。', 'It may have been removed. Go back and pick another topic.'),
        action: h(Btn, { variant: 'outline', onClick: backToList }, L('返回列表', 'Back')),
      }));
    }

    return h('div', null,
      h('div', { className: 'ec-row-between', style: { marginBottom: 8 } },
        h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-left', disabled: submitting || grading, onClick: backToList }, L('返回列表', 'Back')),
        h('div', { className: 'ec-row', style: { gap: 8 } },
          h(Pill, { className: 'ec-mono', tone: timer.seconds <= 60 ? 'bad' : undefined, title: L('剩余时间', 'Time left') },
            h(Icon, { name: 'timer', size: 12 }),
            fmtClock(timer.seconds)),
          h(Pill, { tone: 'brand' }, SpeakingKindLabel(detail.kind)),
        ),
      ),
      h('div', { className: 'ec-h2', style: { margin: '0 0 2px', fontSize: 18 } }, detail.title || detail.id),
      h('div', { className: 'ec-small ec-muted', style: { marginBottom: 12 } },
        `${L('建议', 'Suggested')} ${Number(detail.minutes) || 0} ${L('分钟', 'min')} · ${L('先看提示，再示范跟读、录音并提交。', 'Review, listen to the demo, record and submit.')}`),
      result ? renderResult() : null,
      h('div', { className: 'ec-split ec-split-2', style: { marginTop: result ? 12 : 0 } },
        h('div', null, renderPrompt(), renderPassage(), renderKeywords(), renderTips(), renderSample()),
        h('div', null, renderPractice()),
      ),
    );
  };

  return selectedId ? renderDetail() : renderList();
}
