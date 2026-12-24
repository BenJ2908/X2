// Raw material for the score's instruments. No Web Audio in here, only arithmetic on arrays, so it runs in a worker
// (and in Node, which is how it gets measured). A Strip is a stereo strip of samples: an attack, then a stretch that
// repeats exactly. Everything put on the strip completes a whole number of turns in that stretch, so the loop has no seam.
import { makeRng } from '../../core/util.js';

export const TAU = Math.PI * 2;
export const dB = (x) => Math.pow(10, x / 20);
export const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
const TABLE = 2048;
const BLOCK = 32; // pitch and level are worked out this often and glide in between

/** One turn of a harmonic series. amps are linear, first partial first. */
export function cycle(amps, rng, spread = 1) {
  const t = new Float32Array(TABLE + 1);
  for (let h = 0; h < amps.length; h++) {
    const a = amps[h];
    if (!a) continue;
    const w = (TAU * (h + 1)) / TABLE;
    const p = rng() * TAU * spread;
    const k = 2 * Math.cos(w);
    let s1 = Math.sin(p - w);
    let s2 = Math.sin(p - 2 * w);
    for (let i = 0; i < TABLE; i++) {
      const s = k * s1 - s2;
      s2 = s1;
      s1 = s;
      t[i] += a * s;
    }
  }
  t[TABLE] = t[0];
  return t;
}

/** Second-order filter, coefficients [b0, b1, b2, a1, a2]. */
export function filter(type, f, q, sr) {
  const w = TAU * Math.min(0.49, f / sr);
  const c = Math.cos(w);
  const al = Math.sin(w) / (2 * q);
  const b = { lp: [(1 - c) / 2, 1 - c, (1 - c) / 2], hp: [(1 + c) / 2, -(1 + c), (1 + c) / 2], bp: [al, 0, -al] }[type];
  const a0 = 1 + al;
  return [b[0] / a0, b[1] / a0, b[2] / a0, (-2 * c) / a0, (1 - al) / a0];
}
/** Run a filter over x in place. `round`: go round twice so a loop stays a loop. */
export function run(x, [b0, b1, b2, a1, a2], round = false) {
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  if (round) {
    for (let i = Math.max(0, x.length - 6000); i < x.length; i++) {
      const v = x[i];
      const y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1;
      x1 = v;
      y2 = y1;
      y1 = y;
    }
  }
  for (let i = 0; i < x.length; i++) {
    const v = x[i];
    const y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = v;
    y2 = y1;
    y1 = y;
    x[i] = y;
  }
  return x;
}
export function hiss(n, rng) {
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = rng() * 2 - 1;
  return x;
}

export class Strip {
  /** o: { rate, attack, loop (seconds, 0 = plays once), len (seconds, when it plays once), seed } */
  constructor(o) {
    this.rate = o.rate || 32000;
    const snap = (s) => Math.round((s * this.rate) / BLOCK) * BLOCK;
    this.A = o.loop ? snap(o.attack ?? 0.25) : 0;
    this.N = snap(o.loop || o.len);
    this.looped = !!o.loop;
    this.n = this.A + this.N;
    this.L = new Float32Array(this.n);
    this.R = new Float32Array(this.n);
    this.rng = makeRng(o.seed || 1);
  }
  /**
   * A steady source: one pipe, one player, one singer.
   * o: { f, cents, table | amps, start (partials at the very beginning), bloom (seconds from start to full), rise (seconds),
   *      gain, pan, vib: [rate, cents], trem: [rate, depth], drift (cents), scoop (cents flat at the start), wait (seconds late) }
   */
  wave(o) {
    const { A, N, n, rate, rng } = this;
    const f = o.f * Math.pow(2, (o.cents || 0) / 1200);
    const turns = this.looped ? Math.max(1, Math.round((f * N) / rate)) : (f * N) / rate;
    const full = o.table || cycle(o.amps, rng);
    const first = o.start ? cycle(o.start, rng) : null;
    const g = o.gain ?? 1;
    const pan = ((o.pan || 0) + 1) * 0.25 * Math.PI;
    const gl = g * Math.cos(pan) * Math.SQRT2;
    const gr = g * Math.sin(pan) * Math.SQRT2;
    const span = N / rate;
    const lap = (r) => Math.max(1, Math.round(r * span));
    // wobble in turns of the wave: a sine of so many cents at so many turns per loop
    const wob = [];
    const wobble = (r, c) => wob.push([TAU * lap(r), (f * c * 0.0005776 * span) / (TAU * lap(r)), rng() * TAU]);
    if (o.vib) wobble(o.vib[0], o.vib[1]);
    if (o.drift) {
      wobble(1 / span, o.drift);
      wobble(2 / span, o.drift * 0.7);
      wobble(3.1 / span, o.drift * 0.5);
    }
    const trem = o.trem ? [TAU * lap(o.trem[0]), o.trem[1], rng() * TAU] : null;
    const p0 = rng();
    const rise = o.rise ?? 0.04;
    const wait = o.wait || 0;
    const scoop = o.scoop ? (f * o.scoop * 0.0005776) / 1 : 0;
    // whatever only happens at the start has to be over, completely, by the time the loop begins
    const young = this.looped ? (i) => Math.sqrt(Math.max(0, 1 - i / A)) : () => 1;
    const phase = (i) => {
      const u = (i - A) / N;
      const t = i / rate - wait;
      let p = turns * u + p0;
      const ease = this.looped ? Math.min(1, i / A) : 1;
      for (const w of wob) p += w[1] * ease * Math.sin(w[0] * u + w[2]);
      if (scoop) p += scoop * 0.09 * Math.exp(-Math.max(0, t) / 0.09) * young(i);
      return p * TABLE;
    };
    const level = (i) => {
      const t = i / rate - wait;
      if (t <= 0) return 0;
      let v = rise ? 1 - Math.exp((-3.2 * t) / rise) * young(i) : 1;
      if (trem) v *= 1 + trem[1] * Math.sin((trem[0] * (i - A)) / N + trem[2]);
      return v;
    };
    let ph = phase(0);
    let lv = level(0);
    for (let i = 0; i < n; i += BLOCK) {
      const ph2 = phase(i + BLOCK);
      const lv2 = level(i + BLOCK);
      const dp = (ph2 - ph) / BLOCK;
      const dl = (lv2 - lv) / BLOCK;
      const mix = first ? Math.exp(-Math.max(0, i / rate - wait) / (o.bloom || 0.05)) * young(i) : 0;
      this._read(i, ph, dp, lv, dl, gl, gr, full, mix > 0.002 ? first : null, mix);
      ph = ph2;
      lv = lv2;
    }
    return this;
  }
  _read(i, ph, dp, lv, dl, gl, gr, full, first, mix) {
    const { L, R } = this;
    const M = TABLE - 1;
    for (let k = i; k < i + BLOCK; k++) {
      const fl = Math.floor(ph);
      const fr = ph - fl;
      const j = fl & M;
      let v = full[j] + (full[j + 1] - full[j]) * fr;
      if (first) v = v * (1 - mix) + (first[j] + (first[j + 1] - first[j]) * fr) * mix;
      v *= lv;
      L[k] += v * gl;
      R[k] += v * gr;
      ph += dp;
      lv += dl;
    }
  }
  /** Air. bands: [[centre Hz, Q, gain], …]; it loops with everything else. o: { gain, rise, wide (0..1) } */
  air(bands, o = {}) {
    const { A, N, n, rate, rng } = this;
    const rise = o.rise || 0.05;
    for (const side of [this.L, this.R]) {
      const src = hiss(N, rng);
      for (const [f, q, g] of bands) {
        const x = run(src.slice(), filter('bp', f, q, rate), true);
        const k = g * (o.gain ?? 1);
        for (let i = 0; i < n; i++) {
          const v = x[(i - A + N * 4) % N] * k;
          side[i] += i < A ? v * (1 - Math.exp((-3 * i) / rate / rise) * (1 - i / A)) : v;
        }
      }
    }
    return this;
  }
  /** A puff at the beginning that is gone before the loop starts. o: { f, q, gain, dec (seconds), at } */
  puff({ f, q = 2, gain, dec = 0.03, at = 0, pan = 0, type = 'bp', rise = 0.002 }) {
    const { rate, rng } = this;
    const a = Math.floor(at * rate);
    const len = Math.min((this.looped ? this.A : this.n) - a, Math.ceil(dec * 9 * rate));
    if (len < 8) return this;
    const x = run(hiss(len, rng), filter(type, f, q, rate));
    const fade = Math.min(len, 200);
    for (let i = 0; i < len; i++) {
      const t = i / rate;
      let v = x[i] * gain * Math.exp(-t / dec) * (1 - Math.exp(-t / rise));
      if (i > len - fade) v *= (len - i) / fade;
      this.L[a + i] += v * (1 - Math.max(0, pan));
      this.R[a + i] += v * (1 + Math.min(0, pan));
    }
    return this;
  }
  /**
   * Something struck: a list of ringing partials [Hz, gain, seconds to fall 60 dB, pan?], from `at` on.
   * o: { at, gain, soft (seconds of rounding at the front), bend: [ratio, seconds] }
   */
  ring(parts, o = {}) {
    const { rate, rng, n } = this;
    const a = Math.floor((o.at || 0) * rate);
    const soft = (o.soft ?? 0.001) * rate;
    for (const [f, g, t60, pan = 0] of parts) {
      if (f > rate * 0.46 || !g) continue;
      const len = Math.min(n - a, Math.ceil(t60 * 1.15 * rate));
      const r = Math.exp(-6.91 / (t60 * rate));
      const w = (TAU * f) / rate;
      const p = o.phase ?? rng() * TAU;
      const amp = g * (o.gain ?? 1);
      const gl = amp * Math.min(1, 1 - pan);
      const gr = amp * Math.min(1, 1 + pan);
      const k = 2 * r * Math.cos(w);
      const rr = r * r;
      let y1 = Math.sin(p - w) / r;
      let y2 = Math.sin(p - 2 * w) / rr;
      for (let i = 0; i < len; i++) {
        const y = k * y1 - rr * y2;
        y2 = y1;
        y1 = y;
        const v = i < soft ? y * (0.5 - 0.5 * Math.cos((Math.PI * i) / soft)) : y;
        this.L[a + i] += v * gl;
        this.R[a + i] += v * gr;
      }
    }
    return this;
  }
  /** A tone that falls in pitch: drums, pistons. */
  drop({ from, to, fall, dec, gain = 1, at = 0, pan = 0 }) {
    const { rate, n } = this;
    const a = Math.floor(at * rate);
    let p = 0;
    for (let i = a; i < n; i++) {
      const t = (i - a) / rate;
      const e = Math.exp((-6.91 * t) / dec);
      if (e < 0.0008) break;
      p += (TAU * (to + (from - to) * Math.exp(-t / fall))) / rate;
      const v = Math.sin(p) * e * gain * (1 - Math.exp(-t / 0.0012));
      this.L[i] += v * (1 - Math.max(0, pan));
      this.R[i] += v * (1 + Math.min(0, pan));
    }
    return this;
  }
  /** Multiply everything by a function of time. */
  shape(fn) {
    for (let i = 0; i < this.n; i += 8) {
      const g = fn(i / this.rate);
      for (let k = i; k < Math.min(this.n, i + 8); k++) {
        this.L[k] *= g;
        this.R[k] *= g;
      }
    }
    return this;
  }
  /** Filter the whole strip (keeps the loop seamless because the filter settles during the attack). */
  through(type, f, q = 0.71) {
    const c = filter(type, f, q, this.rate);
    for (const x of [this.L, this.R]) {
      if (!this.looped) run(x, c);
      else {
        // filter the loop as a loop, and the attack as the way into it
        const tail = run(x.slice(this.A), c, true);
        run(x, c);
        const blend = Math.min(this.A, 1024);
        for (let i = 0; i < blend; i++) {
          const u = i / blend;
          const j = this.A - blend + i;
          x[j] = x[j] * (1 - u) + tail[(this.N - blend + i) % this.N] * u;
        }
        x.set(tail, this.A);
      }
    }
    return this;
  }
  /** Bring to a standard loudness (LUFS) and hand over. */
  done(loud = -20, o = {}) {
    const from = this.looped ? this.A : 0;
    const l = this.looped
      ? level([this.L.subarray(from), this.R.subarray(from)], this.rate)
      : loudest([this.L, this.R], this.rate, o.window || 0.125);
    let g = dB(loud - l);
    const top = Math.max(peak(this.L), peak(this.R)) * g;
    if (top > 0.95) g *= 0.95 / top; // never clip the buffer itself
    for (let i = 0; i < this.n; i++) {
      this.L[i] *= g;
      this.R[i] *= g;
    }
    if (!this.looped) fadeOut(this, o.fade ?? 0.02);
    const ch = o.mono ? [mono(this)] : [this.L, this.R];
    return { ch, rate: this.rate, loop: this.looped ? [this.A / this.rate, this.n / this.rate] : null, trim: g };
  }
}
function fadeOut(s, sec) {
  const k = Math.min(s.n, Math.floor(sec * s.rate));
  for (let i = 0; i < k; i++) {
    const u = 0.5 - 0.5 * Math.cos((Math.PI * i) / k);
    s.L[s.n - 1 - i] *= u;
    s.R[s.n - 1 - i] *= u;
  }
}
function mono(s) {
  const m = new Float32Array(s.n);
  for (let i = 0; i < s.n; i++) m[i] = (s.L[i] + s.R[i]) * 0.5;
  return m;
}
export function peak(x) {
  let m = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i] < 0 ? -x[i] : x[i];
    if (v > m) m = v;
  }
  return m;
}

// ---- loudness, the way an ear hears it (ITU-R BS.1770 weighting) ------------------------------------------------------
export function weigh(x, sr) {
  const y = Float32Array.from(x);
  const k = Math.tan((Math.PI * 1681.97445) / sr);
  const q = 0.7071752;
  const vh = Math.pow(10, 3.99984385 / 20);
  const vb = Math.pow(vh, 0.499666774);
  const a = 1 + k / q + k * k;
  run(y, [(vh + (vb * k) / q + k * k) / a, (2 * (k * k - vh)) / a, (vh - (vb * k) / q + k * k) / a, (2 * (k * k - 1)) / a, (1 - k / q + k * k) / a]);
  const k2 = Math.tan((Math.PI * 38.1354709) / sr);
  const q2 = 0.500327037;
  const a2 = 1 + k2 / q2 + k2 * k2;
  return run(y, [1, -2, 1, (2 * (k2 * k2 - 1)) / a2, (1 - k2 / q2 + k2 * k2) / a2]);
}
const lufs = (p) => (p > 1e-12 ? -0.691 + 10 * Math.log10(p) : -120);
/** Average loudness of a stretch. */
export function level(ch, sr) {
  let p = 0;
  for (const c of ch) for (const v of weigh(c, sr)) p += v * v;
  return lufs(p / ch[0].length);
}
/** Loudness of the loudest moment of `win` seconds. */
export function loudest(ch, sr, win = 0.125) {
  const hop = Math.floor((win * sr) / 8);
  const bins = new Float64Array(Math.ceil(ch[0].length / hop) + 8);
  for (const c of ch) weigh(c, sr).forEach((v, i) => (bins[(i / hop) | 0] += v * v));
  let best = 0;
  let sum = 0;
  for (let i = 0; i < bins.length; i++) {
    sum += bins[i] - (i >= 8 ? bins[i - 8] : 0);
    best = Math.max(best, sum);
  }
  return lufs(best / (hop * 8));
}
