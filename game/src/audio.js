// Turkey Run — all sound is synthesised with WebAudio. No audio files, no network.
'use strict';

// A small synth: tones, noise bursts and a cheerful plucked melody loop.
const AudioSys = {
  ctx: null,
  muted: false,
  musicTimer: null,
  musicStep: 0,

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },

  tone(freq, dur, type, vol, slideTo) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  },

  noise(dur, vol, lowpass) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.15, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = lowpass || 1200;
    src.connect(filt).connect(gain).connect(ctx.destination);
    src.start(t0);
  },

  jump() { this.tone(320, 0.16, 'square', 0.08, 620); },
  doubleJump() { this.tone(420, 0.14, 'square', 0.08, 760); },
  slide() { this.noise(0.18, 0.07, 700); },
  pickup() { this.tone(880, 0.09, 'sine', 0.14, 1320); this.tone(1320, 0.12, 'sine', 0.08, 1760); },
  feather() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.14, 'triangle', 0.12), i * 70)); },
  hit() { this.noise(0.25, 0.22, 500); this.tone(140, 0.3, 'sawtooth', 0.16, 60); },
  gobble() {
    // A turkey gobble: three quick descending honks.
    [0, 130, 260].forEach((d) => setTimeout(() => {
      this.tone(520, 0.09, 'sawtooth', 0.10, 300);
      this.tone(260, 0.09, 'square', 0.06, 180);
    }, d));
  },
  stageUp() { [392, 494, 587].forEach((f, i) => setTimeout(() => this.tone(f, 0.16, 'triangle', 0.12), i * 90)); },
  caught() { [330, 262, 196, 131].forEach((f, i) => setTimeout(() => this.tone(f, 0.28, 'sawtooth', 0.12), i * 180)); },
  escaped() { [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 'triangle', 0.14), i * 120)); },
  click() { this.tone(700, 0.06, 'sine', 0.08); },

  // A light plucky loop: C major pentatonic walk, triangle wave, quiet under the action.
  startMusic() {
    if (this.musicTimer || this.muted) return;
    const notes = [523, 587, 659, 784, 880, 784, 659, 587, 523, 587, 659, 587, 494, 523, 0, 0];
    this.musicTimer = setInterval(() => {
      if (this.muted) return;
      const f = notes[this.musicStep % notes.length];
      this.musicStep += 1;
      if (f) this.tone(f, 0.22, 'triangle', 0.045);
      if (this.musicStep % 4 === 1) this.tone(131, 0.3, 'sine', 0.05);
    }, 190);
  },

  stopMusic() {
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  },
};
