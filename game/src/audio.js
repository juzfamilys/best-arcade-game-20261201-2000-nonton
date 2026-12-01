// Tiny synthesized sound effects: no audio files, everything is made with WebAudio
// oscillators and filtered noise. The context is created on the first user gesture
// (browsers block audio before that) and stays silent until then.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + dur);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noise(dur, gain, cutoff) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null) return;
    const now = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    source.connect(filter).connect(amp).connect(ctx.destination);
    source.start(now);
  }

  return {
    /** Call from any user gesture so later sounds are allowed to play. */
    unlock() { ensure(); },
    shoot() { tone(880, 0.08, 'square', 0.05, 440); },
    pickup(combo) { tone(520 + combo * 90, 0.12, 'sine', 0.09, 780 + combo * 90); },
    burst() { noise(0.22, 0.16, 1200); tone(220, 0.18, 'triangle', 0.08, 60); },
    hit() { noise(0.3, 0.2, 500); tone(160, 0.3, 'sawtooth', 0.12, 50); },
    wave() { tone(392, 0.12, 'sine', 0.08); setTimeout(() => tone(523, 0.16, 'sine', 0.08), 120); },
    powerup() { tone(660, 0.1, 'sine', 0.09, 990); setTimeout(() => tone(990, 0.14, 'sine', 0.09), 100); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
