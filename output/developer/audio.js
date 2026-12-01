// Pit Wall — synthesized audio and radio calls. Web Audio + speechSynthesis only; no audio files.
// Built from: tasks/in-progress/16-developer-build-broadcast.md,
//   output/game-designer/design-doc-v4.md §9 (gating, sound recipes, call sequence, mute/voice,
//   voice choice and fallback, pre-empt + single waiting slot + drop), §3.9 (call priorities).
// Randomness here uses Math.random only; the sim's seeded generator is never touched.
(function () {
  'use strict';

  // §9 recipe constants (display/audio design values, not physics).
  const MASTER_GAIN = 0.8;
  const ATTACK_S = 0.005;
  const RELEASE_S = 0.010;
  const OPEN_BEEP = { freq: 1400, ms: 70, gain: 0.25 };
  const CLOSE_BEEP = { freq: 1000, ms: 60, gain: 0.25 };
  const STATIC = { freq: 1800, q: 0.8, gain: 0.12, openMs: 180, closeMs: 150, pairMs: 120, bedGain: 0.03 };
  const SPEECH = { rate: 1.1, volume: 1, engineerPitch: 1.0, driverPitch: 0.85, stallMs: 8000 };
  const SILENT_HOLD = { perChar: 0.06, min: 1.2, max: 4.0 };
  const VOICE_WAIT_MS = 2000;
  const STALE_LAPS = 1;

  const store = {
    get(key) {
      try { return localStorage.getItem(key); } catch (e) { return null; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); } catch (e) { /* defaults apply */ }
    },
  };

  const S = {
    locked: true,
    ctx: null,
    master: null,
    noise: null,
    sound: store.get('pitwall.sound') !== 'off',
    voice: store.get('pitwall.voice') !== 'off',
    hasSpeech: 'speechSynthesis' in window,
    voices: null, // { engineer, driver } once known
    voiceUnavailable: !('speechSynthesis' in window),
    nodes: new Set(),
    call: null,
    waiting: null,
    currentLap: () => 0,
    listeners: [],
  };

  function emit(type, detail) {
    for (const fn of S.listeners) fn(type, detail);
  }

  // ---------- Unlock (§9.1) ----------
  function unlock(e) {
    if (!S.locked || !e.isTrusted) return;
    S.locked = false;
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('keydown', unlock, true);
    const Ctx = window.AudioContext || window.webkitAudioContext;
    S.ctx = new Ctx();
    S.ctx.resume();
    S.master = S.ctx.createGain();
    S.master.gain.value = S.sound ? MASTER_GAIN : 0;
    S.master.connect(S.ctx.destination);
    const buffer = S.ctx.createBuffer(1, S.ctx.sampleRate, S.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    S.noise = buffer;
    if (S.hasSpeech) {
      pickVoices();
      speechSynthesis.addEventListener('voiceschanged', pickVoices);
      setTimeout(() => {
        if (!S.voices) {
          S.voiceUnavailable = true;
          emit('settings');
        }
      }, VOICE_WAIT_MS);
    }
    emit('settings');
  }
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);

  // ---------- Voices (§9.5) ----------
  function pickVoices() {
    const all = speechSynthesis.getVoices();
    if (!all.length) return;
    const en = all.filter((v) => (v.lang || '').toLowerCase().startsWith('en'));
    const pool = en.length ? en : [all[0]];
    S.voices = { engineer: pool[0], driver: pool[1] || pool[0] };
    S.voiceUnavailable = false;
    emit('settings');
  }

  // ---------- Sound building blocks ----------
  // Gain node with a 5 ms attack and 10 ms release around `peak`, starting at t0 for durS seconds.
  function envelope(peak, t0, durS) {
    const g = S.ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + ATTACK_S);
    g.gain.setValueAtTime(peak, Math.max(t0 + ATTACK_S, t0 + durS - RELEASE_S));
    g.gain.linearRampToValueAtTime(0, t0 + durS);
    g.connect(S.master);
    return g;
  }

  function canPlay() {
    return !S.locked && S.sound;
  }

  function tone(type, freq, ms, peak, delayS = 0, endFreq = null, filter = null) {
    if (!canPlay()) return;
    const t0 = S.ctx.currentTime + delayS;
    const dur = ms / 1000;
    const osc = S.ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) osc.frequency.linearRampToValueAtTime(endFreq, t0 + dur);
    const g = envelope(peak, t0, dur);
    if (filter) {
      const f = S.ctx.createBiquadFilter();
      f.type = filter.type;
      f.frequency.value = filter.freq;
      osc.connect(f);
      f.connect(g);
    } else {
      osc.connect(g);
    }
    S.nodes.add(osc);
    osc.onended = () => S.nodes.delete(osc);
    osc.start(t0);
    osc.stop(t0 + dur);
  }

  // Noise through a filter. `loop` sources run until stopped (static bed).
  function noise(filter, ms, peak, delayS = 0, loop = false, sweep = null) {
    if (!canPlay()) return null;
    const t0 = S.ctx.currentTime + delayS;
    const src = S.ctx.createBufferSource();
    src.buffer = S.noise;
    src.loop = loop;
    const f = S.ctx.createBiquadFilter();
    f.type = filter.type;
    f.frequency.value = filter.freq;
    f.frequency.setValueAtTime(filter.freq, t0);
    if (filter.q !== undefined) f.Q.value = filter.q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t0 + ms / 1000);
    let g;
    if (loop) {
      g = S.ctx.createGain();
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + ATTACK_S);
      g.connect(S.master);
    } else {
      g = envelope(peak, t0, ms / 1000);
    }
    src.connect(f);
    f.connect(g);
    S.nodes.add(src);
    src.onended = () => S.nodes.delete(src);
    src.start(t0);
    if (!loop) src.stop(t0 + ms / 1000);
    return { src, gain: g };
  }

  function stopBed(bed) {
    if (!bed || !S.ctx) return;
    const t = S.ctx.currentTime;
    bed.gain.gain.cancelScheduledValues(t);
    bed.gain.gain.setValueAtTime(bed.gain.gain.value, t);
    bed.gain.gain.linearRampToValueAtTime(0, t + RELEASE_S);
    try { bed.src.stop(t + RELEASE_S); } catch (e) { /* already stopped */ }
  }

  function stopAllNodes() {
    for (const n of S.nodes) {
      try { n.stop(); } catch (e) { /* already stopped */ }
    }
    S.nodes.clear();
  }

  const bandpass = { type: 'bandpass', freq: STATIC.freq, q: STATIC.q };
  const beep = (b) => tone('sine', b.freq, b.ms, b.gain);
  const staticBurst = (ms) => noise(bandpass, ms, STATIC.gain);

  // ---------- Sound effects (§9.2) ----------
  const sfx = {
    lightsOut() {
      if (!canPlay()) return;
      for (let i = 0; i < 5; i++) tone('square', 660, 100, 0.15, i * 0.2);
      noise({ type: 'lowpass', freq: 400 }, 300, 0.2, 0.9 + 0.15, false, 2000);
    },
    pitStop() {
      if (!canPlay()) return;
      for (let i = 0; i < 4; i++) noise({ type: 'highpass', freq: 3000 }, 40, 0.2, i * 0.06);
      tone('sawtooth', 110, 400, 0.08, 0.22, 220, { type: 'lowpass', freq: 900 });
    },
  };

  // ---------- Radio calls (§9.3, §9.6) ----------
  // call = { priority, lines: [{ speaker: 'ENGINEER'|'DRIVER', text, spoken }] }
  function wait(call, ms) {
    return new Promise((resolve) => {
      const id = setTimeout(() => { call.pending = null; resolve(); }, ms);
      call.pending = () => { clearTimeout(id); call.pending = null; resolve(); };
    });
  }

  function holdMs(text) {
    return Math.min(SILENT_HOLD.max, Math.max(SILENT_HOLD.min, SILENT_HOLD.perChar * text.length)) * 1000;
  }

  function voiceUsable() {
    return S.sound && S.voice && S.hasSpeech && !S.voiceUnavailable && S.voices !== null;
  }

  function speakLine(call, line) {
    if (!voiceUsable()) return wait(call, holdMs(line.text));
    return new Promise((resolve) => {
      const u = new SpeechSynthesisUtterance(line.spoken);
      const driver = line.speaker === 'DRIVER';
      u.voice = driver ? S.voices.driver : S.voices.engineer;
      u.pitch = driver ? SPEECH.driverPitch : SPEECH.engineerPitch;
      u.rate = SPEECH.rate;
      u.volume = SPEECH.volume;
      const bed = noise(bandpass, 0, STATIC.bedGain, 0, true);
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(stall);
        stopBed(bed);
        call.pending = null;
        call.utterance = null;
        resolve();
      };
      const stall = setTimeout(() => { speechSynthesis.cancel(); finish(); }, SPEECH.stallMs);
      u.onend = finish;
      u.onerror = finish;
      call.pending = () => { speechSynthesis.cancel(); finish(); };
      call.utterance = u;
      speechSynthesis.speak(u);
    });
  }

  async function runCall(call) {
    emit('call-start', { line: call.lines[0], call });
    beep(OPEN_BEEP);
    await wait(call, OPEN_BEEP.ms);
    if (call.cut) return;
    staticBurst(STATIC.openMs);
    await wait(call, STATIC.openMs);
    for (let i = 0; i < call.lines.length && !call.cut && !call.skipToEnd; i++) {
      if (i > 0) {
        staticBurst(STATIC.pairMs);
        await wait(call, STATIC.pairMs);
        if (call.cut || call.skipToEnd) break;
      }
      emit('call-line', { line: call.lines[i], call });
      await speakLine(call, call.lines[i]);
    }
    if (call.cut) return;
    staticBurst(STATIC.closeMs);
    await wait(call, STATIC.closeMs);
    if (call.cut) return;
    beep(CLOSE_BEEP);
    await wait(call, CLOSE_BEEP.ms);
    if (call.cut) return;
    endCall(call);
  }

  function endCall(call) {
    if (S.call !== call) return;
    S.call = null;
    emit('call-end', { call });
    if (S.waiting) {
      const next = S.waiting;
      S.waiting = null;
      if (S.currentLap() - next.lap > STALE_LAPS) {
        emit('call-dropped', { call: next, reason: 'stale' });
        return;
      }
      startCall(next);
    }
  }

  // Cut short: cancel speech, stop the static, play the close beep (unless muted).
  function cutShort(call, closeBeep = true) {
    if (!call || call.cut) return;
    call.cut = true;
    if (call.utterance) speechSynthesis.cancel();
    if (call.pending) call.pending();
    if (closeBeep) beep(CLOSE_BEEP);
    if (S.call === call) {
      S.call = null;
      emit('call-end', { call, cut: true });
    }
  }

  function startCall(call) {
    S.call = call;
    runCall(call);
  }

  function request(call) {
    if (S.locked) {
      emit('call-dropped', { call, reason: 'locked' });
      return;
    }
    call.lap = S.currentLap();
    if (!S.call) {
      startCall(call);
    } else if (call.priority < S.call.priority) {
      cutShort(S.call);
      startCall(call);
    } else if (!S.waiting || S.waiting.priority >= call.priority) {
      if (S.waiting) emit('call-dropped', { call: S.waiting, reason: 'replaced' });
      S.waiting = call;
    } else {
      emit('call-dropped', { call, reason: 'lower priority' });
    }
  }

  // Pause: cut the current call short and clear the waiting slot (§9.4).
  function pause() {
    S.waiting = null;
    cutShort(S.call);
  }

  // ABANDON / result screen: stop all audio and clear the queue.
  function stopAll() {
    S.waiting = null;
    if (S.call) cutShort(S.call, false);
    if (S.hasSpeech && !S.locked) speechSynthesis.cancel();
    stopAllNodes();
  }

  // ---------- Settings (§9.4) ----------
  function setSound(on) {
    S.sound = on;
    store.set('pitwall.sound', on ? 'on' : 'off');
    if (!on) {
      if (S.hasSpeech && !S.locked) speechSynthesis.cancel();
      if (S.call && S.call.utterance && S.call.pending) S.call.pending();
      stopAllNodes();
    }
    if (S.master) S.master.gain.value = on ? MASTER_GAIN : 0;
    emit('settings');
  }

  function setVoice(on) {
    S.voice = on;
    store.set('pitwall.voice', on ? 'on' : 'off');
    if (!on && S.call && S.call.utterance) {
      // Stop the current utterance and continue with step 4 (static, close beep).
      S.call.skipToEnd = true;
      S.call.pending();
    }
    emit('settings');
  }

  window.PitWallAudio = {
    get state() { return S.locked ? 'locked' : S.ctx.state; },
    get sound() { return S.sound; },
    get voice() { return S.voice; },
    get voiceUnavailable() { return S.voiceUnavailable; },
    get calling() { return S.call !== null; },
    setSound, setVoice, sfx, request, pause, stopAll,
    setLapProvider(fn) { S.currentLap = fn; },
    on(fn) { S.listeners.push(fn); },
  };
})();
