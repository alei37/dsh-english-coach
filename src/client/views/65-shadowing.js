// ===== Shadowing (鹦鹉学舌) =====
// Practice the bilingual speech draft sentence by sentence: listen to the
// standard TTS pronunciation, record your own take, replay it, compare the
// duration (and transcription similarity when the browser supports speech
// recognition), then move on. Recordings live in this page session only;
// completion progress is saved in localStorage.

const SHADOWING_SCRIPT_ID = 'stocks-gambling-v3';
let SHADOWING_ACTIVE_ID = SHADOWING_SCRIPT_ID;
const SHADOWING_RATE_KEY = 'shadowing-rate';
const SHADOWING_SHOW_ZH_KEY = 'shadowing-show-zh';

let SHADOWING_SCRIPT = { sections: [], counts: {} };
let SHADOWING_SECTION_META = [];
let SHADOWING_UNITS = [];
let SHADOWING_READY = false;

/** Build the per-sentence index from the Host payload (once). */
function ShadowingPrepare(script, scriptId) {
  if (!script || !Array.isArray(script.sections)) return false;
  SHADOWING_ACTIVE_ID = String(scriptId || (script && script.id) || SHADOWING_SCRIPT_ID);
  SHADOWING_SCRIPT = script;
  SHADOWING_SECTION_META = script.sections.map(function mapSection(section, sectionIndex) {
    return {
      id: section.id,
      title: section.title,
      time: section.time || '',
      index: sectionIndex,
      total: section.sentences.length,
    };
  });
  SHADOWING_UNITS = [];
  script.sections.forEach(function flattenSection(section, sectionIndex) {
    (section.sentences || []).forEach(function flattenSentence(sentence, sentenceIndex) {
      SHADOWING_UNITS.push({
        id: sentence.id,
        en: sentence.en,
        zh: sentence.zh || '',
        zhAll: sentence.zhAll || '',
        zhShared: sentence.zhShared === true,
        notes: sentence.notes || [],
        cues: sentence.cues || [],
        words: sentence.words || String(sentence.en || '').split(/\s+/).filter(Boolean).length,
        estimatedSeconds: sentence.estimatedSeconds || 0,
        sectionId: section.id,
        sectionTitle: section.title,
        sectionTime: section.time || '',
        sectionIndex,
        indexInSection: sentenceIndex,
        sectionTotal: (section.sentences || []).length,
      });
    });
  });
  SHADOWING_UNITS.forEach(function attachNav(unit, index) {
    unit.number = index + 1;
    unit.prevId = index > 0 ? SHADOWING_UNITS[index - 1].id : '';
    unit.nextId = index < SHADOWING_UNITS.length - 1 ? SHADOWING_UNITS[index + 1].id : '';
  });
  SHADOWING_READY = true;
  return true;
}

/** 把用户导入的自定义素材转成与内置稿相同的 sections 结构（无预生成音频 → TTS）。 */
function ShadowingCustomScript(item) {
  const sentences = (Array.isArray(item && item.sentences) ? item.sentences : []).map(function mapSentence(sentence, index) {
    const en = String((sentence && sentence.en) || '');
    const words = en.split(/\s+/).filter(Boolean).length;
    return {
      id: String(item.id) + '-s' + (index + 1),
      en,
      zh: String((sentence && sentence.zh) || ''),
      words,
      estimatedSeconds: Math.max(2, Math.round(words / 2.5)),
    };
  });
  return {
    id: String(item && item.id ? item.id : 'custom'),
    sections: [{ id: String(item && item.id ? item.id : 'custom') + '-sec1', title: String((item && item.title) || '自定义跟读'), sentences }],
    counts: { sentences: sentences.length, estimatedMinutes: Math.max(1, Math.round(sentences.length * 0.25)) },
  };
}

function ShadowingUnitOf(id) {
  return SHADOWING_UNITS.find(function findUnit(unit) {
    return unit.id === id;
  }) || null;
}

function ShadowingSectionOfId(sectionId) {
  return SHADOWING_SECTION_META.find(function findMeta(meta) {
    return meta.id === sectionId;
  }) || null;
}

function ShadowingDoneRead() {
  const raw = RealPracticeShadowingDone(SHADOWING_ACTIVE_ID);
  const set = new Set();
  raw.forEach(function keep(id) {
    if (SHADOWING_UNITS.some(function has(unit) { return unit.id === id; })) set.add(id);
  });
  return set;
}

function ShadowingDoneWrite(set) {
  const known = RealPracticeShadowingDone(SHADOWING_ACTIVE_ID);
  const add = Array.from(set).filter(function isNew(id) { return !known.has(id); });
  if (add.length === 0) return;
  const seconds = add.reduce(function sumSeconds(id) {
    const unit = SHADOWING_UNITS.find(function findUnit(item) { return item.id === id; });
    return sum + Math.max(4, Math.round((unit ? unit.words : 8) * 0.6));
  }, 0);
  RealPracticeSaveShadowing({ scriptId: SHADOWING_ACTIVE_ID, add, seconds })
    .catch(function ignoreSaveError() {});
}

function ShadowingNormalizeTokens(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

/** Word-level LCS ratio between the target sentence and the ASR transcript. */
function ShadowingTranscriptionScore(target, recognized) {
  const targetTokens = ShadowingNormalizeTokens(target);
  const heardTokens = ShadowingNormalizeTokens(recognized);
  if (targetTokens.length === 0 || heardTokens.length === 0) return null;
  const rows = targetTokens.length + 1;
  const cols = heardTokens.length + 1;
  const table = new Array(rows);
  for (let row = 0; row < rows; row += 1) {
    table[row] = new Array(cols).fill(0);
  }
  for (let row = 1; row < rows; row += 1) {
    for (let col = 1; col < cols; col += 1) {
      table[row][col] =
        targetTokens[row - 1] === heardTokens[col - 1]
          ? table[row - 1][col - 1] + 1
          : Math.max(table[row - 1][col], table[row][col - 1]);
    }
  }
  const correct = table[rows - 1][cols - 1];
  const denominator = Math.max(targetTokens.length, heardTokens.length);
  return Math.round((correct / denominator) * 100);
}

function ShadowingDurationLabel(totalSeconds) {
  const value = Math.max(0, Math.round(Number(totalSeconds) || 0));
  if (value < 60) return value + ' 秒';
  const minutes = Math.floor(value / 60);
  const seconds = value % 60;
  return minutes + ' 分 ' + pad2(seconds) + ' 秒';
}

function ShadowingWordsLabel(words) {
  const value = Number(words) || 0;
  return value + ' 词';
}

const SHADOWING_AUDIO_MEDIA_BASE = API_BASE + '/media/listening/';

/** URLs of the pre-generated standard-pronunciation MP3s for a sentence, or null. */
function ShadowingLocalAudioUrls(unitId) {
  try {
    const audio = RealDataGet('shadowingAudio');
    if (!audio || !audio.units) return null;
    const entry = audio.units[unitId];
    if (!entry || !Array.isArray(entry.parts) || entry.parts.length === 0) return null;
    return entry.parts.map(function toAudioUrl(part) {
      return SHADOWING_AUDIO_MEDIA_BASE + encodeURIComponent(String(part));
    });
  } catch (error) {
    return null;
  }
}

function ShadowingView(props) {
  const { toast, L, settings } = props;
  const api = props.api;
  useLocaleRevision(props.locale);

  const customRequest = useAsync(
    () => (api && typeof api.get === 'function' ? api.get('/shadowing/custom') : Promise.resolve(null)),
    [],
  );
  const [activeScript, setActiveScript] = React.useState(SHADOWING_ACTIVE_ID);
  const [importTitle, setImportTitle] = React.useState('');
  const [importText, setImportText] = React.useState('');
  const [importing, setImporting] = React.useState(false);
  const [currentId, setCurrentId] = React.useState(SHADOWING_UNITS.length > 0 ? SHADOWING_UNITS[0].id : '');
  const [done, setDone] = React.useState(ShadowingDoneRead);
  const [rate, setRate] = React.useState(function initialRate() {
    const saved = Number(readLocal(SHADOWING_RATE_KEY, 1));
    return saved === 0.8 ? 0.8 : 1;
  });
  const [showZh, setShowZh] = React.useState(function initialZh() {
    return readLocal(SHADOWING_SHOW_ZH_KEY, true) !== false;
  });
  const [expandedSectionId, setExpandedSectionId] = React.useState(function initialExpanded() {
    return SHADOWING_SECTION_META.length > 0 ? SHADOWING_SECTION_META[0].id : '';
  });
  const [speaking, setSpeaking] = React.useState(false);
  const [recording, setRecording] = React.useState(false);
  const [recordingSeconds, setRecordingSeconds] = React.useState(0);
  const [playingMine, setPlayingMine] = React.useState(false);
  const [recognitionActive, setRecognitionActive] = React.useState(false);
  const [clips, setClips] = React.useState({});
  const [message, setMessage] = React.useState('');

  // The script and pre-generated audio are fetched from the Host on first use.
  const scriptRequest = useRealData('shadowing');
  const [ready, setReady] = React.useState(SHADOWING_READY);
  useRealData('shadowingAudio');
  React.useEffect(function prepareShadowingScript() {
    if (ready || !scriptRequest.data) return;
    if (!ShadowingPrepare(scriptRequest.data, SHADOWING_SCRIPT_ID)) return;
    setActiveScript(SHADOWING_SCRIPT_ID);
    setDone(ShadowingDoneRead());
    setCurrentId(SHADOWING_UNITS.length > 0 ? SHADOWING_UNITS[0].id : '');
    setExpandedSectionId(SHADOWING_SECTION_META.length > 0 ? SHADOWING_SECTION_META[0].id : '');
    setReady(true);
  }, [scriptRequest.data, ready]);

  const mountedRef = React.useRef(true);
  const recorderRef = React.useRef(null);
  const recognitionRef = React.useRef(null);
  const startedAtRef = React.useRef(0);
  const tickRef = React.useRef(null);
  const transcriptRef = React.useRef('');
  const recordingUnitRef = React.useRef('');
  const clipUrlsRef = React.useRef({});
  const mineAudioRef = React.useRef(null);
  const standardAudioRef = React.useRef(null);
  // Generation tokens: invalidating them makes any pending mic authorization
  // or in-flight audio chain a no-op, preventing stale closures from acting
  // on a different sentence after the user navigated or hit stop.
  const recordSeqRef = React.useRef(0);
  const playSeqRef = React.useRef(0);
  const setMessageSafe = React.useCallback(function setMessageSafely(text) {
    if (mountedRef.current) setMessage(text || '');
  }, []);

  React.useEffect(function trackMount() {
    mountedRef.current = true;
    return function cleanupShadowing() {
      mountedRef.current = false;
      recordSeqRef.current += 1;
      playSeqRef.current += 1;
      if (tickRef.current) {
        window.clearInterval(tickRef.current);
        tickRef.current = null;
      }
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (error) { /* ignore */ }
        recognitionRef.current = null;
      }
      if (recorderRef.current) {
        try { recorderRef.current.cancel(); } catch (error) { /* ignore */ }
        recorderRef.current = null;
      }
      if (mineAudioRef.current) {
        try { mineAudioRef.current.pause(); } catch (error) { /* ignore */ }
        mineAudioRef.current = null;
      }
      if (standardAudioRef.current) {
        try { standardAudioRef.current.pause(); } catch (error) { /* ignore */ }
        standardAudioRef.current = null;
      }
      Object.keys(clipUrlsRef.current).forEach(function revokeKey(key) {
        try { URL.revokeObjectURL(clipUrlsRef.current[key]); } catch (error) { /* ignore */ }
      });
      clipUrlsRef.current = {};
      try { Speech.stopSpeaking(); } catch (error) { /* ignore */ }
    };
  }, []);

  React.useEffect(function persistDone() {
    ShadowingDoneWrite(done);
  }, [done]);

  React.useEffect(function resetOnUnitChange() {
    // Any pending mic authorization belongs to the previous sentence; abandon it.
    recordSeqRef.current += 1;
    playSeqRef.current += 1;
    recordingUnitRef.current = '';
    setMessageSafe('');
    if (tickRef.current) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
    try { Speech.stopSpeaking(); } catch (error) { /* ignore */ }
    setSpeaking(false);
    setPlayingMine(false);
    if (mineAudioRef.current) {
      try { mineAudioRef.current.pause(); } catch (error) { /* ignore */ }
      mineAudioRef.current = null;
    }
    if (standardAudioRef.current) {
      try { standardAudioRef.current.pause(); } catch (error) { /* ignore */ }
      standardAudioRef.current = null;
    }
  }, [currentId, setMessageSafe]);

  const unit = ShadowingUnitOf(currentId) || (SHADOWING_UNITS.length > 0 ? SHADOWING_UNITS[0] : null);
  const clip = unit ? clips[unit.id] : null;
  const doneCount = done.size;
  const progressPercent = SHADOWING_UNITS.length > 0 ? Math.round((doneCount / SHADOWING_UNITS.length) * 100) : 0;

  function stopStandardAudio() {
    if (standardAudioRef.current) {
      try { standardAudioRef.current.pause(); } catch (error) { /* ignore */ }
      standardAudioRef.current = null;
    }
  }

  function stopStandard() {
    playSeqRef.current += 1; // invalidate any in-flight playback chain
    stopStandardAudio();
    try { Speech.stopSpeaking(); } catch (error) { /* ignore */ }
    setSpeaking(false);
  }

  function speakStandardFallback() {
    if (!Speech.supported()) {
      if (mountedRef.current) setSpeaking(false);
      toast(L('当前浏览器不支持语音朗读', 'Speech is not supported in this browser'), 'warn');
      return;
    }
    Speech.speak(unit.en, { rate: rate * (Number(settings && settings.ttsRate) || 1), voiceName: settings && settings.ttsVoice })
      .then(function standardDone() {
        if (mountedRef.current) setSpeaking(false);
      })
      .catch(function standardFailed() {
        if (mountedRef.current) setSpeaking(false);
      });
  }

  function playStandard() {
    if (!unit) return;
    if (recording) return; // do not record the speaker into the mic clip
    stopMine();
    stopStandard();
    const myToken = ++playSeqRef.current;
    const currentUnit = unit;
    const urls = ShadowingLocalAudioUrls(currentUnit.id);
    if (!urls) {
      setSpeaking(true);
      speakStandardFallback();
      return;
    }
    setSpeaking(true);
    let partIndex = 0;
    let fellBack = false;
    const isCurrent = () => mountedRef.current && myToken === playSeqRef.current;
    function fallbackToTts() {
      if (fellBack || !isCurrent()) return;
      fellBack = true;
      stopStandardAudio();
      speakStandardFallback();
    }
    function playNextPart() {
      if (!isCurrent() || fellBack) return;
      if (partIndex >= urls.length) {
        setSpeaking(false);
        return;
      }
      const partUrl = urls[partIndex];
      partIndex += 1;
      let audio = null;
      try {
        audio = new window.Audio(partUrl);
      } catch (error) {
        fallbackToTts();
        return;
      }
      standardAudioRef.current = audio;
      audio.playbackRate = clampNumber(rate * (Number(settings && settings.ttsRate) || 1), 0.5, 1.6);
      audio.onended = function localPartEnded() {
        if (isCurrent()) playNextPart();
      };
      audio.onerror = function localPartError() {
        if (isCurrent()) fallbackToTts();
      };
      const playing = audio.play();
      if (playing && typeof playing.catch === 'function') {
        playing.catch(function localPartRejected() {
          if (isCurrent()) fallbackToTts();
        });
      }
    }
    playNextPart();
  }

  function playMine() {
    if (!clip || !clip.url) return;
    if (recording) return;
    stopStandard();
    const myToken = ++playSeqRef.current;
    if (mineAudioRef.current) {
      try { mineAudioRef.current.pause(); } catch (error) { /* ignore */ }
      mineAudioRef.current = null;
    }
    const isCurrent = () => mountedRef.current && myToken === playSeqRef.current;
    try {
      const audio = new window.Audio(clip.url);
      mineAudioRef.current = audio;
      setPlayingMine(true);
      audio.onended = function mineEnded() {
        if (isCurrent()) setPlayingMine(false);
      };
      audio.onerror = function mineError() {
        if (isCurrent()) {
          setPlayingMine(false);
          toast(L('录音播放失败', 'Could not play your recording'), 'warn');
        }
      };
      const playing = audio.play();
      if (playing && typeof playing.catch === 'function') {
        playing.catch(function mineRejected() {
          if (isCurrent()) setPlayingMine(false);
        });
      }
    } catch (error) {
      if (isCurrent()) {
        setPlayingMine(false);
        toast(L('录音播放失败', 'Could not play your recording'), 'warn');
      }
    }
  }

  function stopMine() {
    playSeqRef.current += 1; // invalidate stale onended/onerror handlers
    if (mineAudioRef.current) {
      try { mineAudioRef.current.pause(); } catch (error) { /* ignore */ }
      mineAudioRef.current = null;
    }
    setPlayingMine(false);
  }

  function clearClip(unitId) {
    if (clipUrlsRef.current[unitId]) {
      try { URL.revokeObjectURL(clipUrlsRef.current[unitId]); } catch (error) { /* ignore */ }
      delete clipUrlsRef.current[unitId];
    }
    setClips(function removeClip(previous) {
      if (!previous[unitId]) return previous;
      const next = { ...previous };
      delete next[unitId];
      return next;
    });
    setDone(function removeDone(previous) {
      if (!previous.has(unitId)) return previous;
      const next = new Set(previous);
      next.delete(unitId);
      return next;
    });
  }

  function startRecording() {
    if (!unit || recording) return;
    if (recordingUnitRef.current) return; // a mic request is already pending
    if (!Speech.recordingSupported()) {
      toast(L('当前浏览器不支持录音（或未授权麦克风）', 'Recording is not supported in this browser'), 'warn');
      return;
    }
    stopStandard();
    stopMine();
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch (error) { /* ignore */ }
      recognitionRef.current = null;
    }
    transcriptRef.current = '';
    const myToken = ++recordSeqRef.current;
    const recordedId = unit.id;
    recordingUnitRef.current = recordedId;
    setMessage(L('正在申请麦克风权限…', 'Requesting microphone access…'));
    try { Speech.stopSpeaking(); } catch (error) { /* ignore */ }
    const abandon = (handle) => {
      if (handle) { try { handle.cancel(); } catch (error) { /* ignore */ } }
      if (recordingUnitRef.current === recordedId) recordingUnitRef.current = '';
    };
    Speech.startRecording()
      .then(function recordingStarted(handle) {
        const stale = !mountedRef.current || myToken !== recordSeqRef.current || recordingUnitRef.current !== recordedId;
        if (stale || !handle) {
          abandon(handle);
          if (mountedRef.current && myToken === recordSeqRef.current) {
            setMessage('');
            toast(L('无法开始录音，请检查麦克风权限', 'Could not start recording — check mic permission'), 'warn');
          }
          return;
        }
        recorderRef.current = handle;
        const started = Date.now();
        startedAtRef.current = started;
        setRecording(true);
        setMessage(L('正在录音…再点一次停止', 'Recording… tap again to stop'));
        setRecordingSeconds(0);
        tickRef.current = window.setInterval(function tickRecording() {
          if (!mountedRef.current || myToken !== recordSeqRef.current) return;
          setRecordingSeconds(Math.max(0, Math.round((Date.now() - started) / 1000)));
        }, 250);
        if (Speech.recognitionSupported()) {
          try {
            recognitionRef.current = Speech.startRecognition({
              lang: 'en-US',
              interim: true,
              continuous: false,
              onTranscript: function onTranscript(payload) {
                if (!payload || myToken !== recordSeqRef.current) return;
                const finalPart = String(payload.final || '');
                const interimPart = String(payload.interim || '');
                transcriptRef.current = (finalPart + ' ' + interimPart).trim();
              },
              onError: function onRecognitionError() {
                if (mountedRef.current && myToken === recordSeqRef.current) setRecognitionActive(false);
              },
              onDone: function onRecognitionDone() {
                if (mountedRef.current && myToken === recordSeqRef.current) setRecognitionActive(false);
              },
            });
            if (recognitionRef.current) setRecognitionActive(true);
          } catch (error) {
            recognitionRef.current = null;
            setRecognitionActive(false);
          }
        }
      })
      .catch(function recordingRejected() {
        abandon(null);
        if (mountedRef.current && myToken === recordSeqRef.current) {
          setMessage('');
          toast(L('无法开始录音，请检查麦克风权限', 'Could not start recording — check mic permission'), 'warn');
        }
      });
  }

  function cancelPendingRecording() {
    // Abandon a mic request still awaiting user authorization.
    recordSeqRef.current += 1;
    if (recordingUnitRef.current) recordingUnitRef.current = '';
    setMessageSafe('');
  }

  function stopRecording() {
    recordSeqRef.current += 1; // stop callbacks/interval from the old take
    const handle = recorderRef.current;
    const recordedId = recordingUnitRef.current;
    const started = startedAtRef.current;
    const recognition = recognitionRef.current;
    if (tickRef.current) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
    setRecording(false);
    setRecordingSeconds(0);
    recorderRef.current = null;
    recordingUnitRef.current = '';
    if (recognition) {
      try { recognition.stop(); } catch (error) { /* ignore */ }
      recognitionRef.current = null;
    }
    if (!handle) {
      setMessage('');
      return;
    }
    const seconds = Math.max(0, Math.round((Date.now() - started) / 1000));
    setMessage(L('正在保存录音…', 'Saving recording…'));
    handle
      .stop()
      .then(function saved(blob) {
        if (!mountedRef.current) return;
        setRecognitionActive(false);
        if (!blob || !recordedId) {
          setMessage('');
          toast(L('录音失败，请重试', 'Recording failed — try again'), 'warn');
          return;
        }
        const url = URL.createObjectURL(blob);
        if (clipUrlsRef.current[recordedId]) {
          try { URL.revokeObjectURL(clipUrlsRef.current[recordedId]); } catch (error) { /* ignore */ }
        }
        clipUrlsRef.current[recordedId] = url;
        const transcript = transcriptRef.current.trim();
        const target = ShadowingUnitOf(recordedId);
        const similarity = transcript && target ? ShadowingTranscriptionScore(target.en, transcript) : null;
        setClips(function saveClip(previous) {
          return {
            ...previous,
            [recordedId]: { url, seconds, transcript, similarity, at: Date.now() },
          };
        });
        setDone(function markDone(previous) {
          const next = new Set(previous);
          next.add(recordedId);
          return next;
        });
        setMessage('');
        const labels = [L('已录制', 'Recorded') + ' ' + ShadowingDurationLabel(seconds)];
        if (similarity !== null) labels.push(L('识别相似度', 'Match') + ' ' + similarity + '%');
        toast(labels.join(' · '), similarity !== null && similarity < 60 ? 'warn' : 'success');
      })
      .catch(function saveFailed() {
        if (!mountedRef.current) return;
        setMessage('');
        toast(L('录音保存失败，请重试', 'Could not save recording'), 'warn');
      });
  }

  function toggleRecording() {
    if (recording) {
      stopRecording();
    } else if (recordingUnitRef.current) {
      // A mic authorization is pending: treat this tap as a cancel.
      cancelPendingRecording();
    } else {
      startRecording();
    }
  }

  function redoRecording() {
    if (!unit) return;
    if (recording) stopRecording();
    else if (recordingUnitRef.current) cancelPendingRecording();
    stopMine();
    clearClip(unit.id);
    setMessage('');
    startRecording();
  }

  function toggleDone() {
    if (!unit) return;
    setDone(function toggleDoneSet(previous) {
      const next = new Set(previous);
      if (next.has(unit.id)) next.delete(unit.id);
      else next.add(unit.id);
      return next;
    });
  }

  function goUnit(id) {
    if (!id) return;
    const target = ShadowingUnitOf(id);
    if (!target) return;
    if (recording) stopRecording();
    else if (recordingUnitRef.current) cancelPendingRecording();
    stopStandard();
    stopMine();
    setCurrentId(target.id);
    setExpandedSectionId(target.sectionId);
  }

  function changeRate(next) {
    setRate(next);
    writeLocal(SHADOWING_RATE_KEY, next);
  }

  function toggleShowZh() {
    setShowZh(function flip(previous) {
      const next = !previous;
      writeLocal(SHADOWING_SHOW_ZH_KEY, next);
      return next;
    });
  }

  function toggleSection(sectionId) {
    setExpandedSectionId(function toggle(current) {
      return current === sectionId ? '' : sectionId;
    });
  }

  React.useEffect(function bindShadowingKeys() {
    function isTypingTarget(target) {
      if (!target) return false;
      const tag = String(target.tagName || '').toLowerCase();
      return tag === 'input' || tag === 'textarea' || target.isContentEditable;
    }
    function onKeyDown(event) {
      if (!mountedRef.current) return;
      if (event.defaultPrevented) return;
      if (isTypingTarget(event.target)) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = String(event.key || '').toLowerCase();
      if (key === 'arrowright') {
        event.preventDefault();
        goUnit(unit && unit.nextId);
      } else if (key === 'arrowleft') {
        event.preventDefault();
        goUnit(unit && unit.prevId);
      } else if (key === 'a') {
        event.preventDefault();
        playStandard();
      } else if (key === 'r') {
        event.preventDefault();
        toggleRecording();
      } else if (key === 'p') {
        event.preventDefault();
        if (playingMine) stopMine();
        else playMine();
      } else if (key === 'm') {
        event.preventDefault();
        toggleDone();
      } else if (key === 'escape') {
        stopStandard();
        stopMine();
        if (recording) stopRecording();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return function unbindShadowingKeys() {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [unit, playingMine, recording, rate, showZh, clips, done]);

  if (!ready) {
    return h('div', null, h(Loading, { label: L('正在加载跟读稿…', 'Loading the shadowing script…'), rows: 3 }));
  }

  if (!unit) {
    return h('div', null, h(Empty, { icon: 'mic', title: L('还没有演讲稿', 'No script yet'), desc: L('运行 node scripts/build-shadowing.mjs 生成跟读数据', 'Run the build script to generate data') }));
  }

  /** 切换内置稿 / 自定义素材：重建句子索引与完成度。 */
  function activateScript(scriptId, script) {
    try { stopStandard(); } catch (error) { /* non-fatal */ }
    try { stopMine(); } catch (error) { /* non-fatal */ }
    try { Speech.stopSpeaking(); } catch (error) { /* non-fatal */ }
    if (!ShadowingPrepare(script, scriptId)) return;
    setActiveScript(String(scriptId));
    setDone(ShadowingDoneRead());
    setCurrentId(SHADOWING_UNITS.length > 0 ? SHADOWING_UNITS[0].id : '');
    setExpandedSectionId(SHADOWING_SECTION_META.length > 0 ? SHADOWING_SECTION_META[0].id : '');
  }

  function chooseBuiltin() {
    if (!scriptRequest.data) return;
    activateScript(SHADOWING_SCRIPT_ID, scriptRequest.data);
  }

  function chooseCustom(item) {
    if (!item) return;
    activateScript(String(item.id), ShadowingCustomScript(item));
  }

  function importCustom() {
    if (importing || !api || typeof api.post !== 'function') return;
    const text = importText.trim();
    if (text === '') {
      toast(L('先粘贴英文文本', 'Paste some English first'), 'warn');
      return;
    }
    setImporting(true);
    api.post('/shadowing/custom/add', { title: importTitle.trim(), text })
      .then(function imported(data) {
        customRequest.reload();
        if (data && data.item) chooseCustom(data.item);
        setImportTitle('');
        setImportText('');
        toast(L('已导入，开始逐句跟读', 'Imported — start shadowing'), 'success');
      })
      .catch(function importFailed(error) {
        toast(String(error && error.message ? error.message : error), 'error');
      })
      .finally(function importDone() { setImporting(false); });
  }

  function removeCustom(item) {
    if (!item || !api || typeof api.post !== 'function') return;
    api.post('/shadowing/custom/delete', { id: item.id })
      .then(function removed() {
        customRequest.reload();
        if (activeScript === String(item.id)) chooseBuiltin();
        toast(L('已删除自定义篇目', 'Custom script deleted'), 'success');
      })
      .catch(function removeFailed(error) {
        toast(String(error && error.message ? error.message : error), 'error');
      });
  }

  function renderCustomCard() {
    const items = customRequest.data && Array.isArray(customRequest.data.items) ? customRequest.data.items : [];
    const current = items.find(function byId(item) { return String(item.id) === activeScript; }) || null;
    return h(Card, {
      title: L('跟读素材', 'Shadowing material'),
      subtitle: L('除内置演讲稿外，可导入口语范文、播客脚本或精读段落；一行一句，需要中文时写作「English || 中文」',
        'Import your own script — one sentence per line, optional Chinese after ||'),
    },
    h('div', { className: 'ec-shadow-material' },
      h('select', {
        className: 'ec-select',
        value: activeScript,
        onChange: function onPick(event) {
          const value = String(event.target.value);
          if (value === SHADOWING_SCRIPT_ID) {
            chooseBuiltin();
            return;
          }
          const item = items.find(function find(entry) { return String(entry.id) === value; });
          if (item) chooseCustom(item);
        },
      },
      h('option', { value: SHADOWING_SCRIPT_ID }, L('内置：股市与赌博演讲稿', 'Built-in: stocks & gambling speech')),
      items.map(function option(item) {
        return h('option', { key: item.id, value: String(item.id) },
          String(item.title || L('自定义跟读', 'Custom script')) + ' · ' + (Array.isArray(item.sentences) ? item.sentences.length : 0) + L(' 句', ' sentences'));
      }),
      ),
      current
        ? h(Btn, { size: 'sm', variant: 'ghost', icon: 'trash', onClick: function onDelete() { removeCustom(current); } }, L('删除本篇', 'Delete'))
        : null,
      customRequest.loading
        ? h('span', { className: 'ec-tiny ec-muted' }, L('正在读取自定义篇目…', 'Loading custom scripts…'))
        : null,
    ),
    h('div', { className: 'ec-shadow-import' },
      h(Input, { value: importTitle, onChange: setImportTitle, placeholder: L('篇名（可选）', 'Title (optional)') }),
      h(Textarea, {
        value: importText,
        onChange: setImportText,
        rows: 5,
        placeholder: L('粘贴英文文本，一行一句。例：The city has changed a lot. || 这座城市变化很大。', 'Paste English, one sentence per line.'),
      }),
      h(Btn, { variant: 'primary', size: 'sm', icon: 'plus', disabled: importing || importText.trim() === '', onClick: importCustom },
        importing ? L('导入中…', 'Importing…') : L('导入并开始跟读', 'Import & practice')),
    ),
    );
  }

  function renderHeader() {
    return h(Card, { className: 'ec-shadow-head' },
      h('div', { className: 'ec-shadow-head-main' },
        h('div', { className: 'ec-shadow-eyebrow' }, h(Icon, { name: 'mic', size: 14 }), L('影子练习 · 逐句跟读', 'Shadowing practice')),
        h('div', { className: 'ec-shadow-title' }, SHADOWING_SCRIPT.title),
        h('div', { className: 'ec-shadow-sub' },
          (SHADOWING_SCRIPT.subtitle || L('中英对照演讲稿', 'Bilingual speech draft')) + ' · ' +
            SHADOWING_SECTION_META.length + ' 段 · ' + SHADOWING_UNITS.length + ' 句 · 约 ' +
            (SHADOWING_SCRIPT.counts && SHADOWING_SCRIPT.counts.estimatedMinutes ? SHADOWING_SCRIPT.counts.estimatedMinutes : '10') + ' 分钟'),
      ),
      h('div', { className: 'ec-shadow-progress' },
        h('div', { className: 'ec-shadow-progress-top' },
          h('div', null, h('span', { className: 'ec-shadow-progress-num' }, doneCount), h('span', { className: 'ec-shadow-progress-total' }, ' / ' + SHADOWING_UNITS.length + ' 句完成')),
          h('div', { className: 'ec-shadow-progress-pct' }, progressPercent + '%')),
        h(ProgressBar, { value: doneCount, total: SHADOWING_UNITS.length, tone: progressPercent >= 100 ? 'ok' : 'brand' }),
        h('div', { className: 'ec-shadow-toolbar' },
          h(Segmented, {
            options: [{ value: 0.8, label: '慢速 0.8x' }, { value: 1, label: '正常 1.0x' }],
            value: rate,
            onChange: function onRateChange(next) { changeRate(Number(next) === 0.8 ? 0.8 : 1); },
          }),
          h(Btn, { variant: showZh ? 'outline' : 'ghost', size: 'sm', icon: 'languages', onClick: toggleShowZh },
            showZh ? L('显示中文', 'Show Chinese') : L('隐藏中文', 'Hide Chinese')),
        ),
      ),
    );
  }

  function renderCurrent() {
    const suggestedSeconds = unit.estimatedSeconds || Math.max(1, Math.round((unit.words / 100) * 60));
    const overCue = clip ? clip.seconds > suggestedSeconds * 1.8 : false;
    return h(Card, { className: 'ec-shadow-current' },
      h('div', { className: 'ec-shadow-current-head' },
        h('div', { className: 'ec-shadow-current-meta' },
          h(Pill, { tone: 'brand' }, L('第 ' + unit.number + ' / ' + SHADOWING_UNITS.length + ' 句', 'Sentence ' + unit.number + ' of ' + SHADOWING_UNITS.length)),
          h('span', { className: 'ec-small ec-muted' }, unit.sectionTitle + (unit.sectionTime ? ' · ' + unit.sectionTime : '')),
        ),
        h('div', { className: 'ec-shadow-current-actions' },
          h(Btn, { variant: done.has(unit.id) ? 'outline' : 'ghost', size: 'sm', icon: done.has(unit.id) ? 'check' : 'target', onClick: toggleDone },
            done.has(unit.id) ? L('已完成', 'Done') : L('标记完成', 'Mark done')),
        ),
      ),
      h(RichText, { text: unit.en, className: 'ec-shadow-en', lookup: true }),
      unit.cues.length > 0
        ? h('div', { className: 'ec-shadow-cues' }, unit.cues.map(function renderCue(cue, index) {
          return h('span', { key: 'cue-' + index, className: 'ec-shadow-cue' }, '【' + cue + '】');
        }))
        : null,
      showZh && unit.zh
        ? h('div', { className: 'ec-shadow-zh' },
          unit.zh,
          unit.zhShared
            ? h('span', { className: 'ec-shadow-shared' }, L('（承接上一句译文）', ' (continues the previous sentence)'))
            : null)
        : null,
      unit.notes.length > 0
        ? h('div', { className: 'ec-shadow-notes' }, unit.notes.map(function renderNote(note, index) {
          return h('span', { key: 'note-' + index, className: 'ec-shadow-note' }, note);
        }))
        : null,
      h('div', { className: 'ec-shadow-controls' },
        h(Btn, {
          variant: speaking ? 'outline' : 'primary',
          icon: speaking ? 'pause' : 'volume',
          onClick: function onStandardClick() { if (speaking) stopStandard(); else playStandard(); },
        }, speaking ? L('停止标准音', 'Stop standard') : L('听标准发音', 'Listen standard')),
        h(Btn, {
          variant: recording ? 'danger' : 'outline',
          icon: recording ? 'pause' : 'mic',
          className: recording ? 'ec-shadow-recording' : '',
          onClick: toggleRecording,
        }, recording ? L('停止录音 ' + ShadowingDurationLabel(recordingSeconds), 'Stop recording') : L('开始录音', 'Record')),
        h(Btn, {
          variant: 'outline',
          icon: playingMine ? 'pause' : 'play',
          disabled: !clip,
          onClick: function onMineClick() { if (playingMine) stopMine(); else playMine(); },
        }, playingMine ? L('停止播放', 'Stop playback') : L('播放我的录音', 'Play my recording')),
        h(Btn, {
          variant: 'ghost',
          icon: 'rotate',
          disabled: recording || !Speech.recordingSupported(),
          onClick: redoRecording,
        }, L('重新录制', 'Re-record')),
      ),
      h('div', { className: 'ec-shadow-facts' },
        h('span', null, L('参考时长', 'Reference') + ' ~' + ShadowingDurationLabel(suggestedSeconds)),
        ShadowingLocalAudioUrls(unit.id) ? h(Pill, { tone: 'ok' }, L('本地标准音', 'Local audio')) : null,
        clip ? h('span', { className: clip.seconds > suggestedSeconds * 1.8 || clip.seconds < suggestedSeconds * 0.5 ? 'ec-shadow-fact-warn' : '' }, L('我的录音', 'Mine') + ' ' + ShadowingDurationLabel(clip.seconds)) : null,
        clip && clip.similarity !== null ? h('span', { className: clip.similarity >= 80 ? 'ec-shadow-fact-ok' : clip.similarity >= 50 ? '' : 'ec-shadow-fact-warn' }, L('识别相似度', 'Match') + ' ' + clip.similarity + '%') : null,
        recording && recognitionActive ? h('span', { className: 'ec-shadow-fact-ok' }, L('正在识别…', 'Listening…')) : null,
      ),
      clip && clip.transcript ? h('div', { className: 'ec-shadow-transcript' },
        h('span', { className: 'ec-small ec-muted' }, L('语音识别：', 'Recognized: ')),
        h('span', null, clip.transcript),
      ) : null,
      message ? h('div', { className: 'ec-small ec-muted ec-shadow-message' }, message) : null,
      !Speech.recordingSupported()
        ? h('div', { className: 'ec-small ec-muted ec-shadow-message' }, L('当前浏览器不支持录音；可只听标准音并开口跟读。', 'Recording is unavailable in this browser — listen and shadow out loud.'))
        : null,
      h('div', { className: 'ec-shadow-nav' },
        h(Btn, { variant: 'ghost', size: 'sm', icon: 'arrow-left', disabled: !unit.prevId, onClick: function prev() { goUnit(unit.prevId); } }, L('上一句', 'Previous')),
        h('span', { className: 'ec-small ec-faint' }, '← → 切换 · A 听音 · R 录音 · P 回放 · M 完成'),
        h(Btn, { variant: 'ghost', size: 'sm', onClick: function next() { goUnit(unit.nextId); }, disabled: !unit.nextId },
          L('下一句', 'Next'), h(Icon, { name: 'arrow-right', size: 14 })),
      ),
    );
  }

  function renderSections() {
    return h(Card, { title: L('全部段落', 'All sections'), subtitle: L('点击句子快速跳转；已录音的句子会打勾', 'Tap a sentence to jump; recorded ones are checked') },
      h('div', { className: 'ec-shadow-sections' },
        SHADOWING_SECTION_META.map(function renderSection(meta) {
          const units = SHADOWING_UNITS.filter(function bySection(item) { return item.sectionId === meta.id; });
          const sectionDone = units.filter(function isDone(item) { return done.has(item.id); }).length;
          const expanded = expandedSectionId === meta.id;
          return h('div', { key: meta.id, className: expanded ? 'ec-shadow-section is-open' : 'ec-shadow-section' },
            h('button', {
              type: 'button',
              className: 'ec-shadow-section-head',
              'aria-expanded': expanded ? 'true' : 'false',
              onClick: function toggle() { toggleSection(meta.id); },
            },
            h('span', { className: 'ec-shadow-section-title' }, meta.title),
            h('span', { className: 'ec-shadow-section-meta' }, sectionDone + '/' + units.length),
            h(Icon, { name: expanded ? 'chevron-down' : 'chevron-right', size: 16 }),
            ),
            expanded
              ? h('div', { className: 'ec-shadow-section-body' },
                units.map(function renderRow(item) {
                  const isCurrent = item.id === unit.id;
                  const hasClip = Boolean(clips[item.id]);
                  const isDone = done.has(item.id);
                  return h('button', {
                    key: item.id,
                    type: 'button',
                    className: 'ec-shadow-row' + (isCurrent ? ' is-current' : ''),
                    onClick: function jump() { goUnit(item.id); },
                  },
                  h('span', { className: 'ec-shadow-row-idx' }, String(item.number).padStart(3, '0')),
                  h('span', { className: 'ec-shadow-row-text' }, item.en),
                  isDone ? h(Icon, { name: 'check', size: 14, className: 'ec-shadow-row-done' }) : null,
                  hasClip ? h(Icon, { name: 'volume', size: 14, className: 'ec-shadow-row-clip' }) : null,
                  );
                }),
              )
              : null,
          );
        }),
      ),
    );
  }

  function renderTips() {
    return h(Card, { title: L('怎么练', 'How to practice'), subtitle: L('建议每句 3 遍：听 → 读 → 录音比对', 'Three takes per sentence: listen → read → record & compare') },
      h(Bullets, {
        items: [
          L('先点「听标准发音」，注意重读、连读与停顿；可用 0.8x 慢速拆解。', 'Listen first, then shadow the rhythm and pausing.'),
          L('点「开始录音」开口跟读，尽量在参考时长附近完成；再点一次停止。', 'Record your take, aiming near the reference duration.'),
          L('「播放我的录音」和标准音对比；不满意就「重新录制」。', 'Play your recording against the standard, then re-record if needed.'),
          L('浏览器支持语音识别时会自动给出「识别相似度」；不支持也不影响录音。', 'If speech recognition is available you also get a word-match score.'),
          L('录音只保留在当前页面会话中，刷新或离开后会丢失；完成进度会保存。', 'Recordings live in this page session; completion is saved locally.'),
        ],
      }),
    );
  }

  return h('div', { className: 'ec-shadow' },
    renderHeader(),
    renderCustomCard(),
    renderCurrent(),
    renderSections(),
    renderTips(),
  );
}

CSS_CHUNKS.push(`
.ec-shadow { display: flex; flex-direction: column; gap: 16px; }
.ec-shadow-head { background: radial-gradient(120% 140% at 0% 0%, color-mix(in srgb, var(--ec-brand) 9%, transparent), transparent 60%), var(--ec-surface); }
.ec-shadow-head-main { display: flex; flex-direction: column; gap: 4px; margin-bottom: 14px; }
.ec-shadow-eyebrow { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; letter-spacing: .04em; color: var(--dsw-alias-brand-primary, #3f5ae8); font-weight: 600; }
.ec-shadow-title { font-size: 20px; font-weight: 780; line-height: 1.35; color: var(--ec-text); }
.ec-shadow-sub { font-size: 12.5px; color: var(--ec-text-2); }
.ec-shadow-progress-top { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 6px; }
.ec-shadow-progress-num { font-size: 26px; font-weight: 800; color: var(--ec-text); font-variant-numeric: tabular-nums; }
.ec-shadow-progress-total { font-size: 13px; color: var(--ec-text-2); }
.ec-shadow-progress-pct { font-size: 14px; font-weight: 700; color: var(--ec-brand); }
.ec-shadow-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-top: 12px; }
.ec-shadow-current-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 10px; flex-wrap: wrap; }
.ec-shadow-current-meta { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.ec-shadow-en { font-size: 21px; line-height: 1.65; font-weight: 600; letter-spacing: .01em; color: var(--ec-text); margin: 6px 0 8px; }
.ec-shadow-cues { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
.ec-shadow-shared { margin-left: 6px; font-size: 11.5px; color: var(--dsw-alias-label-tertiary, #8a8f98); }
  .ec-shadow-notes { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
  .ec-shadow-note { font-size: 11px; padding: 1px 7px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1, #d8dae0); color: var(--dsw-alias-label-secondary, #5b6472); }
  .ec-shadow-cue { font-size: 12px; padding: 2px 8px; border-radius: 999px; background: color-mix(in srgb, var(--ec-warn) 12%, transparent); color: var(--ec-warn); border: 1px solid color-mix(in srgb, var(--ec-warn) 28%, transparent); }
.ec-shadow-zh { font-size: 14px; line-height: 1.75; color: var(--ec-text-2); margin-bottom: 10px; }
.ec-shadow-controls { display: flex; flex-wrap: wrap; gap: 10px; margin: 14px 0 10px; }
.ec-shadow-recording { animation: ec-shadow-pulse 1.2s ease-in-out infinite; }
@keyframes ec-shadow-pulse { 0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--ec-bad) 40%, transparent); } 50% { box-shadow: 0 0 0 6px color-mix(in srgb, var(--ec-bad) 0%, transparent); } }
.ec-shadow-facts { display: flex; flex-wrap: wrap; gap: 8px 16px; font-size: 12.5px; color: var(--ec-text-2); margin-bottom: 8px; }
.ec-shadow-fact-ok { color: var(--ec-ok); font-weight: 600; }
.ec-shadow-fact-warn { color: var(--ec-warn); font-weight: 600; }
.ec-shadow-transcript { padding: 10px 12px; border-radius: 10px; background: var(--ec-surface-2); font-size: 13px; line-height: 1.6; margin-bottom: 8px; }
.ec-shadow-message { margin: 4px 0 8px; }
.ec-shadow-nav { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; border-top: 1px solid var(--ec-border); padding-top: 12px; margin-top: 6px; }
.ec-shadow-sections { display: flex; flex-direction: column; gap: 6px; }
.ec-shadow-material { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
.ec-shadow-material .ec-select { flex: 1 1 260px; min-width: 0; }
.ec-shadow-import { display: flex; flex-direction: column; gap: 8px; }
.ec-shadow-section { border: 1px solid transparent; border-radius: 12px; }
.ec-shadow-section.is-open { border-color: var(--ec-border); background: var(--ec-surface-2); }
.ec-shadow-section-head { display: flex; align-items: center; gap: 10px; width: 100%; padding: 10px 12px; background: transparent; border: 0; border-radius: 12px; cursor: pointer; text-align: left; color: var(--ec-text); font-weight: 600; font-size: 13.5px; }
.ec-shadow-section-head:hover { background: var(--ec-surface-3); }
.ec-shadow-section-title { flex: 1; }
.ec-shadow-section-meta { font-size: 12px; color: var(--ec-text-3); font-variant-numeric: tabular-nums; }
.ec-shadow-section-body { padding: 2px 8px 8px; display: flex; flex-direction: column; gap: 2px; max-height: 340px; overflow: auto; }
.ec-shadow-row { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border: 0; border-radius: 9px; background: transparent; cursor: pointer; text-align: left; color: var(--ec-text-2); font-size: 13px; line-height: 1.45; }
.ec-shadow-row:hover { background: var(--ec-surface-3); color: var(--ec-text); }
.ec-shadow-row.is-current { background: color-mix(in srgb, var(--ec-brand) 10%, transparent); color: var(--ec-text); font-weight: 600; }
.ec-shadow-row-idx { width: 30px; flex: 0 0 30px; font-size: 11px; color: var(--ec-text-3); font-variant-numeric: tabular-nums; }
.ec-shadow-row-text { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ec-shadow-row-done { color: var(--ec-ok); flex: 0 0 auto; }
.ec-shadow-row-clip { color: var(--ec-brand); flex: 0 0 auto; }
@media (max-width: 720px) {
  .ec-shadow-en { font-size: 18px; }
  .ec-shadow-title { font-size: 17px; }
  .ec-shadow-progress-num { font-size: 22px; }
  .ec-shadow-controls { gap: 8px; }
  .ec-shadow-controls .ec-btn { flex: 1 1 auto; }
}
@media (prefers-reduced-motion: reduce) {
  .ec-shadow-recording { animation: none; }
}
`);
