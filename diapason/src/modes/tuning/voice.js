// What you hear while you tune: the note it should be and the note it is, side by side, beating against each other.
// Made straight from oscillators. Silent and harmless when there is no sound to be had.
const PART = [0, 1, 0.55, 0.34, 0.24, 0.12, 0.08, 0.04];

export class Voice {
  /** hz: the note. */
  constructor(G, hz) {
    this.G = G;
    this.hz = hz;
    this.vol = 0;
    this.off = G.events.on('state', (e) => this._hush(e.now !== 'play'));
  }
  _open() {
    const A = this.G.audio;
    const mix = A?.mix_;
    const ctx = A?.live ? A.ctx : null;
    if (!ctx || !mix?.bus?.own) return false;
    const wave = ctx.createPeriodicWave(new Float32Array(PART.length), Float32Array.from(PART));
    this.lp = ctx.createBiquadFilter();
    this.lp.type = 'lowpass';
    this.lp.frequency.value = 420;
    this.lp.Q.value = 0.4;
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.osc = [0, 1].map((i) => {
      const o = ctx.createOscillator();
      o.setPeriodicWave(wave);
      o.frequency.value = this.hz;
      const g = ctx.createGain();
      g.gain.value = i ? 0.55 : 0.45;
      o.connect(g).connect(this.lp);
      o.start();
      return o;
    });
    this.lp.connect(this.out).connect(mix.bus.own);
    if (mix.send) {
      this.wet = ctx.createGain();
      this.wet.gain.value = 0.3;
      this.out.connect(this.wet).connect(mix.send);
    }
    this.ctx = ctx;
    return true;
  }
  _hush(on) {
    this.hushed = on;
    if (this.ctx) this.out.gain.setTargetAtTime(on ? 0 : this.vol, this.ctx.currentTime, 0.03);
  }
  /** Every frame. apart: how far the string is from the note, in hertz. bright: 0 dull, 1 every partial. */
  set(apart, vol, bright) {
    if (this.dead || (!this.ctx && !this._open())) return;
    this.vol = vol;
    if (this.hushed) return;
    const t = this.ctx.currentTime;
    this.osc[1].frequency.setTargetAtTime(Math.max(20, this.hz + apart), t, 0.03);
    this.lp.frequency.setTargetAtTime(260 + 1500 * bright, t, 0.12);
    this.out.gain.setTargetAtTime(vol, t, 0.09);
  }
  dispose() {
    this.off();
    if (this.dead) return;
    this.dead = true;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.out.gain.cancelScheduledValues(t);
    this.out.gain.setTargetAtTime(0, t, 0.05);
    for (const o of this.osc) o.stop(t + 0.4);
    this.osc[0].onended = () => [this.lp, this.out, this.wet].forEach((n) => n?.disconnect());
  }
}

const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** 'F#3' -> 185. A number is left as it is. */
export function hertz(note, or = 110) {
  if (typeof note === 'number') return note;
  const m = /^([A-G])([#b]?)(\d)$/.exec(note || '');
  if (!m) return or;
  const n = STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) - 4) * 12 - 9;
  return 440 * Math.pow(2, n / 12);
}
/** The station's scale has no third in it. String 1 is the longest and lowest. */
const SCALE = ['A2', 'B2', 'D3', 'E3', 'F#3', 'A3', 'B3', 'D4', 'E4'];
export const noteFor = (n) => hertz(SCALE[(Math.max(1, n | 0) - 1) % SCALE.length]);
