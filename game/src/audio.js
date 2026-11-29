// LANTERN CLASH — all sound is synthesised in code with the WebAudio API:
// oscillators and filtered noise, no audio files, no network. Created lazily
// on the first gesture so browsers allow it; U mutes everything.

export function createAudio() {
  let context = null;
  let noiseBuffer = null;
  let muted = false;
  let failed = false;

  function ensureContext() {
    if (context) return context;
    if (failed) return null;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) { failed = true; return null; }
      context = new AudioContextClass();
      const length = Math.floor(context.sampleRate * 0.3);
      noiseBuffer = context.createBuffer(1, length, context.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    } catch {
      context = null;
      failed = true;
    }
    return context;
  }

  /** Call from any user gesture so the browser lets sound start. */
  function unlock() {
    const ctx = ensureContext();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone(freq, duration, type, volume, slideTo) {
    const ctx = ensureContext();
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function noise(duration, volume, lowpass) {
    const ctx = ensureContext();
    if (!ctx || muted || !noiseBuffer) return;
    const now = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(now);
    source.stop(now + duration + 0.02);
  }

  function playHit(strength) {
    if (strength === 'special') {
      tone(90, 0.35, 'sawtooth', 0.35, 40);
      noise(0.3, 0.3, 900);
    } else if (strength === 'heavy') {
      tone(140, 0.18, 'square', 0.28, 60);
      noise(0.14, 0.22, 1400);
    } else {
      tone(220, 0.09, 'square', 0.2, 90);
      noise(0.07, 0.14, 2400);
    }
  }

  function playBlock() {
    tone(520, 0.08, 'triangle', 0.16, 380);
    noise(0.06, 0.1, 3200);
  }

  function playWhoosh() {
    noise(0.16, 0.16, 1800);
  }

  function playSpecial() {
    tone(180, 0.5, 'sawtooth', 0.3, 720);
    tone(90, 0.5, 'triangle', 0.25, 360);
    noise(0.4, 0.2, 1200);
  }

  function playKo() {
    tone(70, 0.8, 'sawtooth', 0.4, 30);
    tone(140, 0.6, 'square', 0.2, 50);
    noise(0.7, 0.3, 600);
  }

  function playRoundStart() {
    const ctx = ensureContext();
    if (!ctx || muted) return;
    [392, 523, 659].forEach((freq, index) => {
      window.setTimeout(() => tone(freq, 0.16, 'triangle', 0.22), index * 110);
    });
  }

  function playClash() {
    tone(880, 0.12, 'square', 0.22, 440);
    tone(1320, 0.1, 'triangle', 0.14, 660);
    noise(0.12, 0.24, 4200);
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return {
    unlock, playHit, playBlock, playWhoosh, playSpecial, playKo,
    playRoundStart, playClash, toggleMute, isMuted,
  };
}
