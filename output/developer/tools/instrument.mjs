// Build verification tool (not part of the game). Page-side instrumentation injected before load.
// AUDIO_SPY records AudioContext creation/resume and every oscillator/noise source start with its type,
// frequency and filter, into window.__audioLog. FAKE_SPEECH replaces speechSynthesis with a logged fake
// that has two English voices and "speaks" for 400 ms + 40 ms per character (headless Chrome on macOS has
// real system voices that would otherwise speak aloud). NO_SPEECH removes speechSynthesis; NO_VOICES keeps
// it but with an empty voice list. SPY_SPEECH wraps the real speechSynthesis to count speak() calls.

export const AUDIO_SPY = `(() => {
  const log = window.__audioLog = [];
  window.__ctxCount = 0;
  const now = () => performance.now();
  const Orig = window.AudioContext;
  window.AudioContext = class extends Orig {
    constructor(...a) { super(...a); window.__ctxCount++; log.push({ t: now(), ev: 'ctx' }); }
  };
  const resume = Orig.prototype.resume;
  Orig.prototype.resume = function () { log.push({ t: now(), ev: 'resume' }); return resume.call(this); };
  const edges = new WeakMap();
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dest, ...rest) {
    if (!edges.has(this)) edges.set(this, []);
    edges.get(this).push(dest);
    return connect.call(this, dest, ...rest);
  };
  const filterOf = (n) => (edges.get(n) || []).find((d) => d instanceof BiquadFilterNode);
  const oStart = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (when) {
    const f = filterOf(this);
    log.push({ t: now(), ev: 'osc', type: this.type, freq: this.frequency.value, filter: f ? f.type : null, at: when - this.context.currentTime });
    return oStart.apply(this, arguments);
  };
  const bStart = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (when) {
    const f = filterOf(this);
    log.push({ t: now(), ev: 'noise', filter: f ? f.type : null, freq: f ? f.frequency.value : null, loop: this.loop, at: when - this.context.currentTime });
    return bStart.apply(this, arguments);
  };
})();`;

const fakeSpeech = (voices) => `(() => {
  const log = window.__audioLog || (window.__audioLog = []);
  const now = () => performance.now();
  const voices = ${JSON.stringify(voices)};
  class FakeUtterance {
    constructor(text) { this.text = text; this.voice = null; this.pitch = 1; this.rate = 1; this.volume = 1; this.onend = null; this.onerror = null; }
  }
  let current = null;
  const fake = {
    speaking: false,
    getVoices: () => voices,
    addEventListener() {}, removeEventListener() {},
    speak(u) {
      log.push({ t: now(), ev: 'speak', text: u.text, voice: u.voice && u.voice.name, pitch: u.pitch, rate: u.rate });
      fake.speaking = true;
      current = u;
      u._timer = setTimeout(() => { fake.speaking = false; current = null; log.push({ t: now(), ev: 'speech-end', text: u.text }); if (u.onend) u.onend(); }, 400 + 40 * u.text.length);
    },
    cancel() {
      log.push({ t: now(), ev: 'cancel' });
      if (current) { const u = current; clearTimeout(u._timer); current = null; fake.speaking = false; if (u.onend) u.onend(); }
    },
  };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = FakeUtterance;
})();`;

export const FAKE_SPEECH = fakeSpeech([
  { name: 'Fake Engineer', lang: 'en-US', voiceURI: 'fake-engineer' },
  { name: 'Fake Driver', lang: 'en-GB', voiceURI: 'fake-driver' },
]);
export const NO_VOICES = fakeSpeech([]);
export const NO_SPEECH = `delete window.speechSynthesis;`;
export const SPY_SPEECH = `(() => {
  window.__speakCalls = 0;
  const speak = speechSynthesis.speak.bind(speechSynthesis);
  speechSynthesis.speak = (u) => { window.__speakCalls++; return speak(u); };
})();`;
