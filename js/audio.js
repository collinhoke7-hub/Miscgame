// Tiny WebAudio synth: no assets, just squishes, dings and tiny fanfares.

export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.noiseBuffer = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.55;
      this.master.connect(this.ctx.destination);
      const len = Math.floor(this.ctx.sampleRate * 0.5);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    } catch { this.ctx = null; }
  }

  setMuted(muted) {
    this.muted = !!muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.55, this.ctx.currentTime, 0.015);
    }
  }

  tone({ freq = 440, freq2 = null, dur = 0.1, type = 'square', vol = 0.08, when = 0, attack = 0.004, release = null }) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + when;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (freq2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq2), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(dur, attack + 0.02));
      if (release) g.gain.setTargetAtTime(0.0001, t0 + dur, release);
      osc.connect(g); g.connect(this.master);
      osc.start(t0); osc.stop(t0 + dur + 0.08);
    } catch {}
  }

  noise({ dur = 0.08, vol = 0.08, freq = 1800, q = 0.8, when = 0 }) {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    try {
      const t0 = this.ctx.currentTime + when;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass'; filt.frequency.value = freq; filt.Q.value = q;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filt); filt.connect(g); g.connect(this.master);
      src.start(t0); src.stop(t0 + dur + 0.03);
    } catch {}
  }

  seq(notes, { type = 'triangle', vol = 0.08, gap = 0.08, dur = 0.14 } = {}) {
    notes.forEach((freq, i) => this.tone({ freq, dur, type, vol, when: i * gap }));
  }

  ui() { this.tone({ freq: 520, freq2: 700, dur: 0.055, type: 'triangle', vol: 0.07 }); }
  intro() { this.tone({ freq: 440, freq2: 620, dur: 0.11, type: 'triangle', vol: 0.07 }); this.tone({ freq: 660, dur: 0.08, type: 'triangle', vol: 0.05, when: 0.1 }); }
  go() { this.seq([660, 880], { type: 'square', vol: 0.045, gap: 0.075, dur: 0.07 }); }
  good() { this.seq([784, 1046], { type: 'triangle', vol: 0.08, gap: 0.06, dur: 0.1 }); }
  keyOk(step = 0) { const notes = [660, 784, 988, 1175]; this.tone({ freq: notes[Math.min(step, 3)], dur: 0.1, type: 'triangle', vol: 0.09 }); }
  memoryNote(step = 0) { const notes = [523, 659, 784, 988]; this.tone({ freq: notes[Math.min(step, 3)], dur: 0.16, type: 'triangle', vol: 0.08 }); this.tone({ freq: notes[Math.min(step, 3)] * 2, dur: 0.09, type: 'sine', vol: 0.035 }); }
  catch() { this.tone({ freq: 420, freq2: 760, dur: 0.09, type: 'triangle', vol: 0.1 }); }
  pop() {
    this.tone({ freq: 300 + Math.random() * 180, freq2: 1100 + Math.random() * 400, dur: 0.055, type: 'sine', vol: 0.14 });
    this.noise({ dur: 0.035, vol: 0.05, freq: 2600, q: 0.6 });
  }
  stamp() {
    this.tone({ freq: 150, freq2: 58, dur: 0.14, type: 'sine', vol: 0.22 });
    this.noise({ dur: 0.06, vol: 0.1, freq: 700, q: 0.7 });
  }
  badSoft() {
    this.tone({ freq: 220, freq2: 160, dur: 0.15, type: 'sawtooth', vol: 0.05 });
  }
  bad() {
    this.seq([260, 210, 160], { type: 'sawtooth', vol: 0.06, gap: 0.075, dur: 0.11 });
  }
  ring() {
    this.tone({ freq: 1040, dur: 0.075, type: 'square', vol: 0.035 });
    this.tone({ freq: 1320, dur: 0.075, type: 'square', vol: 0.035 });
    this.tone({ freq: 1040, dur: 0.075, type: 'square', vol: 0.035, when: 0.14 });
    this.tone({ freq: 1320, dur: 0.075, type: 'square', vol: 0.035, when: 0.14 });
  }
  drip() {
    this.tone({ freq: 900 + Math.random() * 300, freq2: 1500, dur: 0.045, type: 'sine', vol: 0.04 });
  }
  start() { this.seq([392, 523, 659, 784], { type: 'triangle', vol: 0.075, gap: 0.07, dur: 0.12 }); }
  success() {
    this.seq([523, 659, 784, 1046], { type: 'triangle', vol: 0.09, gap: 0.065, dur: 0.14 });
    this.tone({ freq: 1318, dur: 0.2, type: 'triangle', vol: 0.065, when: 0.26 });
  }
  promote() {
    this.seq([523, 659, 784, 1046, 1318], { type: 'square', vol: 0.045, gap: 0.075, dur: 0.11 });
    this.seq([784, 1046], { type: 'triangle', vol: 0.08, gap: 0.12, dur: 0.18 });
  }
  fail() {
    this.seq([330, 262, 196], { type: 'sawtooth', vol: 0.06, gap: 0.09, dur: 0.13 });
    this.tone({ freq: 98, dur: 0.28, type: 'sine', vol: 0.14, when: 0.18 });
  }
  gameover() {
    this.seq([392, 349, 330, 262, 196], { type: 'triangle', vol: 0.085, gap: 0.13, dur: 0.22 });
    this.tone({ freq: 131, dur: 0.5, type: 'sine', vol: 0.1, when: 0.65 });
  }
}
