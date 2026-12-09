// ===== speech helpers (Web Speech API, all optional / feature-detected) =====
// The panel must stay usable when the browser has no speech synthesis or the
// user denies microphone access, so every entry point here is failure-safe and
// never throws synchronously.

const Speech = (function createSpeechHelpers() {
  let voicesCache = null;
  let currentUtterance = null;
  let sequenceToken = 0;
  // The 60ms deferred start (Chromium cancel+speak workaround) is cancellable:
  // stopSpeaking() clears it and start() refuses to fire a stale utterance.
  let pendingStartTimer = null;
  let activeStartTimer = null;

  function synth() {
    try {
      return typeof window !== 'undefined' && window.speechSynthesis ? window.speechSynthesis : null;
    } catch {
      return null;
    }
  }

  function supported() {
    return Boolean(synth());
  }

  function allVoices() {
    const engine = synth();
    if (!engine) return [];
    try {
      if (voicesCache === null) voicesCache = engine.getVoices() || [];
      return voicesCache;
    } catch {
      return [];
    }
  }

  // Voice lists arrive asynchronously in Chromium; refresh the cache once.
  let voicePickCache = null;
  if (supported()) {
    try {
      const engine = synth();
      // Trigger the async voice download as early as possible.
      try { engine.getVoices(); } catch { /* non-fatal */ }
      if (typeof engine.addEventListener === 'function') {
        engine.addEventListener('voiceschanged', () => {
          voicesCache = engine.getVoices() || [];
          voicePickCache = null;
        });
      }
      setTimeout(() => {
        try {
          voicesCache = engine.getVoices() || voicesCache;
          voicePickCache = null;
        } catch { /* non-fatal */ }
      }, 800);
    } catch {
      // non-fatal
    }
  }

  /** Pre-load the voice list so the first utterance does not wait for it. */
  function warmUp() {
    try {
      if (synth()) allVoices();
    } catch {
      // non-fatal
    }
  }

  function englishVoices() {
    return allVoices().filter((voice) => /^en[-_]/i.test(String(voice.lang || '')));
  }

  function pickVoice(preferredName) {
    const key = String(preferredName || '');
    if (voicePickCache && voicePickCache.key === key) return voicePickCache.voice;
    const candidates = englishVoices();
    if (candidates.length === 0) return null;
    if (key) {
      const named = candidates.find((voice) => voice.name === key);
      if (named) {
        voicePickCache = { key, voice: named };
        return named;
      }
    }
    // Prefer voices bundled with the OS/browser: network "natural" voices can
    // add seconds of latency before the first syllable.
    const local = candidates.filter((voice) => voice.localService !== false);
    const pool = local.length > 0 ? local : candidates;
    const preferred = pool.find((voice) => /en[-_]US/i.test(voice.lang)) || pool[0];
    voicePickCache = { key, voice: preferred };
    return preferred;
  }

  function pickAlternateVoice(mainVoice) {
    const candidates = englishVoices().filter((voice) => !mainVoice || voice.name !== mainVoice.name);
    return candidates[0] || mainVoice || null;
  }

  function stopSpeaking() {
    // Cancel any deferred start AND any in-flight utterance. The token check
    // in speak() prevents a stale 60ms timer from speaking after stop.
    sequenceToken += 1;
    if (pendingStartTimer !== null) {
      try { window.clearTimeout(pendingStartTimer); } catch { /* non-fatal */ }
      pendingStartTimer = null;
    }
    const engine = synth();
    if (engine) {
      try {
        engine.cancel();
      } catch {
        // non-fatal
      }
    }
    currentUtterance = null;
  }

  /**
   * Speak one chunk of text. Resolves when playback ends (or immediately when
   * speech synthesis is unavailable). Never rejects.
   * options: { rate, pitch, lang, voiceName, onStart, onEnd, onBoundary, _sequence }
   */
  function speak(text, options) {
    const settings = options || {};
    const content = String(text || '').trim();
    if (!content) return Promise.resolve({ ok: false, reason: 'empty' });
    const engine = synth();
    if (!engine) return Promise.resolve({ ok: false, reason: 'unsupported' });
    warmUp();
    // A standalone speak() supersedes any previous speech; sequence items keep
    // the shared token so stopSpeaking()/cancel() can end the whole chain.
    const myToken = settings._sequence ? sequenceToken : ++sequenceToken;

    return new Promise((resolve) => {
      let done = false;
      let watchdogTimer = null;
      let startTimer = null;
      const clearTimers = () => {
        if (watchdogTimer !== null) {
          try { window.clearTimeout(watchdogTimer); } catch { /* non-fatal */ }
          watchdogTimer = null;
        }
        if (startTimer !== null) {
          try { window.clearTimeout(startTimer); } catch { /* non-fatal */ }
          startTimer = null;
          if (pendingStartTimer === startTimer) pendingStartTimer = null;
        }
      };
      const finish = (result) => {
        if (done) return;
        done = true;
        clearTimers();
        if (currentUtterance && myToken === sequenceToken) currentUtterance = null;
        if (settings.onEnd) {
          try {
            settings.onEnd(result);
          } catch {
            // ignore handler errors
          }
        }
        resolve(result);
      };
      const start = () => {
        startTimer = null;
        if (pendingStartTimer !== null) pendingStartTimer = null;
        if (done || myToken !== sequenceToken) {
          finish({ ok: false, reason: 'cancelled' });
          return;
        }
        try {
          const utterance = new window.SpeechSynthesisUtterance(content);
          const voice = pickVoice(settings.voiceName);
          if (voice) utterance.voice = voice;
          utterance.lang = settings.lang || (voice && voice.lang) || 'en-US';
          utterance.rate = clampNumber(Number(settings.rate) || 0.95, 0.5, 1.6);
          utterance.pitch = clampNumber(Number(settings.pitch) || 1, 0.5, 2);
          utterance.onstart = () => {
            if (myToken !== sequenceToken) return;
            if (settings.onStart) {
              try { settings.onStart(); } catch { /* ignore */ }
            }
          };
          utterance.onboundary = (event) => {
            if (myToken !== sequenceToken) return;
            if (settings.onBoundary) {
              try { settings.onBoundary(event); } catch { /* ignore */ }
            }
          };
          utterance.onend = () => finish({ ok: true });
          utterance.onerror = (event) => finish({ ok: false, reason: (event && event.error) || 'speech-error' });
          currentUtterance = utterance;
          engine.speak(utterance);
          // Absolute watchdog: some Chromium builds leave speaking=true forever
          // and never fire onend, so resolve unconditionally at the deadline.
          const estimatedMs = 1200 + content.length * 90;
          watchdogTimer = window.setTimeout(() => {
            finish({ ok: false, reason: 'watchdog' });
          }, Math.min(estimatedMs, 60000));
        } catch (error) {
          finish({ ok: false, reason: String(error && error.message) });
        }
      };
      try {
        const busy = Boolean(engine.speaking || engine.pending);
        if (busy) {
          // Chromium ignores speak() issued in the same task as cancel(), so
          // cancel and start the new utterance on the next tick.
          engine.cancel();
          startTimer = window.setTimeout(start, 60);
          pendingStartTimer = startTimer;
        } else {
          start();
        }
      } catch (error) {
        finish({ ok: false, reason: String(error && error.message) });
      }
    });
  }

  /**
   * Play a list of { speaker?, text } lines back-to-back (listening scripts).
   * Returns { cancel, done } where done resolves when playback stops/ends.
   * options: { rate, pauseMs, voiceName, voiceMap: {M: name, W: name}, onLine(index) }
   */
  function speakSequence(lines, options) {
    const settings = options || {};
    const token = ++sequenceToken;
    const list = Array.isArray(lines) ? lines.filter((line) => line && String(line.text || '').trim()) : [];
    let cancelled = false;
    const cancel = () => {
      cancelled = true;
      if (token === sequenceToken) stopSpeaking();
    };
    const done = (async () => {
      for (let index = 0; index < list.length; index += 1) {
        if (cancelled || token !== sequenceToken) break;
        const line = list[index];
        if (settings.onLine) {
          try {
            settings.onLine(index);
          } catch {
            // ignore
          }
        }
        const voiceMap = settings.voiceMap || {};
        await speak(line.text, {
          rate: settings.rate,
          voiceName: voiceMap[line.speaker] || settings.voiceName,
          _sequence: true,
        });
        if (cancelled || token !== sequenceToken) break;
        await new Promise((resolve) => setTimeout(resolve, clampNumber(Number(settings.pauseMs) || 350, 0, 5000)));
      }
      return { ok: !cancelled };
    })();
    return { cancel, done };
  }

  // ---- speech recognition (optional; Chromium-only in most browsers) ----

  function recognitionSupported() {
    try {
      return typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
    } catch {
      return false;
    }
  }

  /**
   * Start dictation. options: { lang, interim, continuous, onTranscript, onDone, onError }
   * Returns { stop, abort } or null when unsupported.
   */
  function startRecognition(options) {
    const settings = options || {};
    let Recognizer = null;
    try {
      Recognizer = window.SpeechRecognition || window.webkitSpeechRecognition || null;
    } catch {
      Recognizer = null;
    }
    if (!Recognizer) return null;
    const recognition = new Recognizer();
    recognition.lang = settings.lang || 'en-US';
    recognition.interimResults = settings.interim !== false;
    recognition.continuous = Boolean(settings.continuous);
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      if (!settings.onTranscript) return;
      let finalText = '';
      let interimText = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result[0] && result[0].transcript ? result[0].transcript : '';
        if (result.isFinal) finalText += transcript;
        else interimText += transcript;
      }
      try {
        settings.onTranscript({ final: finalText, interim: interimText });
      } catch {
        // ignore
      }
    };
    recognition.onerror = (event) => {
      if (settings.onError) {
        try {
          settings.onError((event && event.error) || 'recognition-error');
        } catch {
          // ignore
        }
      }
    };
    recognition.onend = () => {
      if (settings.onDone) {
        try {
          settings.onDone();
        } catch {
          // ignore
        }
      }
    };
    try {
      recognition.start();
    } catch (error) {
      if (settings.onError) settings.onError(String(error && error.message));
      return null;
    }
    return {
      stop() {
        try {
          recognition.stop();
        } catch {
          // ignore
        }
      },
      abort() {
        try {
          recognition.abort();
        } catch {
          // ignore
        }
      },
    };
  }

  // ---- microphone recording (for shadowing / self-listen) ----

  function recordingSupported() {
    try {
      return typeof window !== 'undefined'
        && typeof window.MediaRecorder !== 'undefined'
        && Boolean(navigator && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    } catch {
      return false;
    }
  }

  /**
   * Start recording; resolves to { stop(): Promise<Blob|null>, cancel() }.
   * Resolves null when unsupported or permission is denied.
   */
  function startRecording() {
    if (!recordingSupported()) return Promise.resolve(null);
    return navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
      let recorder = null;
      const chunks = [];
      try {
        recorder = new window.MediaRecorder(stream);
      } catch {
        stream.getTracks().forEach((track) => track.stop());
        return null;
      }
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) chunks.push(event.data);
      };
      const stopped = new Promise((resolve) => {
        recorder.onstop = () => {
          stream.getTracks().forEach((track) => track.stop());
          resolve(chunks.length ? new Blob(chunks, { type: chunks[0].type || 'audio/webm' }) : null);
        };
      });
      try {
        recorder.start();
      } catch {
        stream.getTracks().forEach((track) => track.stop());
        return null;
      }
      return {
        stop() {
          try {
            if (recorder.state !== 'inactive') recorder.stop();
          } catch {
            // ignore
          }
          return stopped;
        },
        cancel() {
          try {
            recorder.stop();
          } catch {
            // ignore
          }
          stream.getTracks().forEach((track) => track.stop());
        },
      };
    }).catch(() => null);
  }

  return {
    supported,
    warmUp,
    stopSpeaking,
    speak,
    speakSequence,
    voices: englishVoices,
    pickVoice,
    pickAlternateVoice,
    recognitionSupported,
    startRecognition,
    recordingSupported,
    startRecording,
  };
})();
