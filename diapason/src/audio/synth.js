// The workbench every sound is built on. A Patch wraps one OfflineAudioContext and offers a few physical ideas
// (an oscillator with a contour, a breath of noise, a struck object, a plucked string, things that rattle).
// Times are seconds from the start of the sound, `d` is always the time to fall by 60 dB, `g` is linear gain.
import { makeRng, clamp } from '../core/util.js';

/** The station's A. Everything aboard is tuned to it. */
export const A = 55;
/** Semitones above low A to Hz. */
export const note = (semi, base = A) => base * Math.pow(2, semi / 12);
/** The station's own scale: A B D E F#. There is no third in it, on purpose: that note belongs to the answer. */
export const SCALE = [0, 2, 5, 7, 9];
/** nth step of that scale, any octave. */
export const step = (n, base = A) => note(SCALE[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5), base);

// Harmonic recipes, loudness of partials 1, 2, 3…
export const WAVES = {
  flue: [1, 0.55, 0.28, 0.16, 0.09, 0.05, 0.03, 0.015],
  stopped: [1, 0.03, 0.24, 0.015, 0.08, 0.01, 0.03],
  reed: [0.7, 0.85, 1, 0.9, 0.72, 0.6, 0.48, 0.36, 0.3, 0.22, 0.17, 0.12, 0.1, 0.07, 0.05, 0.04],
  brass: [0.8, 1, 0.92, 0.78, 0.6, 0.45, 0.32, 0.24, 0.17, 0.12, 0.08, 0.06, 0.04],
  clarinet: [1, 0.05, 0.6, 0.07, 0.36, 0.09, 0.2, 0.08, 0.1, 0.05, 0.04],
  bassoon: [0.45, 1, 0.85, 0.9, 0.6, 0.36, 0.24, 0.14, 0.1, 0.07, 0.05],
  oboe: [0.5, 0.85, 1, 0.92, 0.62, 0.4, 0.34, 0.22, 0.13, 0.08, 0.05],
  bowed: [1, 0.82, 0.7, 0.5, 0.52, 0.34, 0.26, 0.24, 0.16, 0.12, 0.1, 0.08, 0.06, 0.05],
  free: [0.8, 1, 0.7, 0.75, 0.5, 0.52, 0.35, 0.36, 0.24, 0.2, 0.16, 0.12, 0.1, 0.08],
  whistle: [1, 0.12, 0.035, 0.01],
  hollow: [1, 0, 0.5, 0, 0.3, 0, 0.2, 0, 0.14, 0, 0.1],
  vox: [1, 0.7, 0.42, 0.3, 0.26, 0.2, 0.14, 0.1, 0.08, 0.06, 0.04],
};

// Struck things: [ratio, loudness, decay seconds, beat in Hz]
export const MODES = {
  /** Church bell without its minor third, so it agrees with the station. */
  bell: [
    [0.5, 0.55, 1.5, 0.7],
    [1, 1, 1.0, 0.9],
    [1.5, 0.42, 0.62, 1.4],
    [2, 0.9, 0.6, 1.1],
    [2.67, 0.3, 0.4],
    [3, 0.4, 0.36, 2.1],
    [4.02, 0.32, 0.26],
    [5.43, 0.24, 0.18],
    [6.8, 0.17, 0.12],
    [8.21, 0.12, 0.09],
  ],
  plate: [
    [1, 1, 1],
    [1.58, 0.7, 0.8],
    [2.41, 0.62, 0.62],
    [3.16, 0.5, 0.5],
    [4.02, 0.42, 0.4],
    [5.28, 0.34, 0.3],
    [6.63, 0.26, 0.22],
    [8.45, 0.2, 0.15],
  ],
  bar: [
    [1, 1, 1],
    [2.76, 0.55, 0.5],
    [5.4, 0.35, 0.24],
    [8.93, 0.2, 0.12],
  ],
  wood: [
    [1, 1, 1],
    [1.62, 0.6, 0.72],
    [2.44, 0.42, 0.5],
    [3.61, 0.26, 0.36],
    [4.9, 0.14, 0.24],
  ],
  drum: [
    [1, 1, 1],
    [1.5, 0.62, 0.8],
    [1.99, 0.44, 0.66],
    [2.44, 0.3, 0.5],
    [2.9, 0.2, 0.36],
  ],
  fork: [
    [1, 1, 1],
    [6.27, 0.34, 0.12],
    [17.55, 0.1, 0.03],
  ],
  glass: [
    [1, 1, 1],
    [2.32, 0.55, 0.62],
    [4.25, 0.36, 0.38],
    [6.63, 0.22, 0.24],
    [9.38, 0.14, 0.14],
  ],
  tin: [
    [1, 1, 1],
    [1.34, 0.8, 0.7],
    [1.83, 0.7, 0.8],
    [2.51, 0.62, 0.5],
    [3.17, 0.5, 0.42],
    [4.3, 0.42, 0.3],
    [5.9, 0.3, 0.2],
  ],
};

// ---- raw material -------------------------------------------------------------------------------------
const noises = new Map();
/** Shared noise loops: white pink brown crackle cloth. */
export function noiseBuffer(kind, sr) {
  const key = `${kind}|${sr}`;
  let b = noises.get(key);
  if (b) return b;
  const n = Math.floor(sr * (kind === 'white' ? 2.1 : 3.7));
  b = new AudioBuffer({ length: n, numberOfChannels: 1, sampleRate: sr });
  NOISE[kind](b.getChannelData(0), makeRng(key), sr);
  noises.set(key, b);
  return b;
}
const NOISE = {
  white(d, r) {
    for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
  },
  pink(d, r) {
    let a = 0;
    let b = 0;
    let c = 0;
    for (let i = 0; i < d.length; i++) {
      const w = r() * 2 - 1;
      a = 0.99765 * a + w * 0.099046;
      b = 0.963 * b + w * 0.2965164;
      c = 0.57 * c + w * 1.0526913;
      d[i] = (a + b + c + w * 0.1848) * 0.22;
    }
  },
  brown(d, r) {
    let a = 0;
    for (let i = 0; i < d.length; i++) {
      a = a * 0.996 + (r() * 2 - 1) * 0.06;
      d[i] = a * 1.6;
    }
  },
  /** Sparse ticks of every size: gravel, sparks, old records. */
  crackle(d, r, sr) {
    d.fill(0);
    const n = Math.floor((d.length / sr) * 900);
    for (let k = 0; k < n; k++) {
      const i = Math.floor(r() * (d.length - 40));
      const g = Math.pow(r(), 5) * (r() < 0.5 ? -1 : 1);
      const len = 3 + Math.floor(r() * 26);
      for (let j = 0; j < len; j++) d[i + j] += g * (1 - j / len) * (r() * 1.4 - 0.4);
    }
  },
  /** Fibres dragging over fibres: noise that keeps catching. */
  cloth(d, r, sr) {
    let a = 0;
    let b = 0;
    let grab = 0;
    let want = 0;
    for (let i = 0; i < d.length; i++) {
      if (r() < 90 / sr) want = Math.pow(r(), 2.2);
      grab += (want - grab) * 0.012;
      const w = r() * 2 - 1;
      a = 0.93 * a + w * 0.3;
      b = 0.995 * b + w * 0.05;
      d[i] = (a - b) * grab * 1.5;
    }
  },
};

const curves = new Map();
function driveCurve(k) {
  const key = k.toFixed(2);
  let c = curves.get(key);
  if (!c) {
    c = new Float32Array(1025);
    const m = Math.tanh(k);
    for (let i = 0; i < c.length; i++) c[i] = Math.tanh(((i - 512) / 512) * k) / m;
    curves.set(key, c);
  }
  return c;
}

const pair = (v) => (Array.isArray(v) ? v : [v, v]);

export class Patch {
  /** seed: every variation of a sound gets its own, so it differs but is always the same take. */
  constructor(ctx, seed = 1) {
    this.ctx = ctx;
    this.sr = ctx.sampleRate;
    this.len = ctx.length / ctx.sampleRate;
    this.rng = makeRng(seed);
    this.waves = new Map();
    this.out = ctx.createGain();
    this.out.connect(ctx.destination);
  }

  // ---- plumbing: each returns something to pass as `to` -------------------------------------------------
  gain(g = 1, to = this.out) {
    const n = this.ctx.createGain();
    n.gain.value = g;
    n.connect(to);
    return n;
  }
  /** f may be a list to sweep through, starting at `at` and lasting `sec`. */
  filter(type, f, q = 0.7, to = this.out, { db = 0, at = 0, sec = 1 } = {}) {
    const n = this.ctx.createBiquadFilter();
    n.type = type;
    n.Q.value = q;
    n.gain.value = db;
    this.sweep(n.frequency, f, at, sec);
    n.connect(to);
    return n;
  }
  /** Several filters in a row: [['highpass', 300], ['lowpass', 3000, 1.2]] */
  chain(list, to = this.out) {
    for (const [type, f, q, db] of [...list].reverse()) to = this.filter(type, f, q, to, { db });
    return to;
  }
  /** Tape-like saturation. k around 1 is warm, 4 is rude. */
  drive(k = 1.5, to = this.out, g = 1) {
    const s = this.ctx.createWaveShaper();
    s.curve = driveCurve(k);
    s.oversample = '2x';
    s.connect(this.gain(g, to));
    return this.gain(0.7, s);
  }
  pan(v, to = this.out) {
    const n = this.ctx.createStereoPanner();
    n.pan.value = v;
    n.connect(to);
    return n;
  }
  /** Repeating echo down a pipe or shaft. Returns the input; the dry sound is not included. */
  echo(time, back = 0.4, lp = 2500, to = this.out, g = 1) {
    const d = this.ctx.createDelay(2);
    const f = this.ctx.createBiquadFilter();
    const k = this.ctx.createGain();
    d.delayTime.value = time;
    f.type = 'lowpass';
    f.frequency.value = lp;
    k.gain.value = back;
    d.connect(f).connect(k).connect(d);
    f.connect(this.gain(g, to));
    return d;
  }
  /** A short room baked into the sound itself. */
  tail({ t = 0.6, lp = 4000, hp = 120, pre = 0.004, g = 0.4, to = this.out, stereo = false } = {}) {
    const n = Math.floor(this.sr * Math.min(t * 1.1, this.len));
    const ch = stereo ? 2 : 1;
    const b = new AudioBuffer({ length: n, numberOfChannels: ch, sampleRate: this.sr });
    const from = Math.floor(pre * this.sr);
    for (let c = 0; c < ch; c++)
      dying(b.getChannelData(c), from, Math.exp(-6.91 / (t * this.sr)), lp / this.sr, noiseBuffer('white', this.sr).getChannelData(0), this.rng());
    const c = this.ctx.createConvolver();
    c.normalize = false;
    c.buffer = b;
    c.connect(this.filter('highpass', hp, 0.5, this.gain(g, to)));
    return c;
  }

  // ---- contours ---------------------------------------------------------------------------------------------
  /** Move a parameter through a list of values over `sec` seconds, by equal ratios. */
  sweep(param, v, at, sec) {
    const l = Array.isArray(v) ? v : [v];
    param.setValueAtTime(l[0], at);
    for (let i = 1; i < l.length; i++) param.exponentialRampToValueAtTime(Math.max(1e-4, l[i]), at + (sec * i) / (l.length - 1));
  }
  /** Gain that rises over a, stays for hold, then falls 60 dB over d. */
  env({ at = 0, a = 0.001, hold = 0, d = 0.2, g = 1, to = this.out }) {
    const n = this.ctx.createGain();
    const v = n.gain;
    const top = at + a;
    const end = top + hold + d;
    v.setValueAtTime(0, 0);
    v.setValueAtTime(0, at);
    v.linearRampToValueAtTime(g, top);
    if (hold) v.setValueAtTime(g, top + hold);
    v.exponentialRampToValueAtTime(g * 0.001, end);
    v.linearRampToValueAtTime(0, end + 0.004);
    n.connect(to);
    n.end = end + 0.01;
    return n;
  }
  /** Gain that follows a drawn curve: [[t, v], …], straight lines between. */
  shape(points, to = this.out) {
    const n = this.ctx.createGain();
    n.gain.setValueAtTime(points[0][1], 0);
    for (const [t, v] of points) n.gain.linearRampToValueAtTime(v, t);
    n.connect(to);
    return n;
  }
  /** Wobble any parameter. */
  lfo(param, rate, depth, { type = 'sine', at = 0, fade = 0 } = {}) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = rate;
    g.gain.setValueAtTime(fade ? 0 : depth, at);
    if (fade) g.gain.linearRampToValueAtTime(depth, at + fade);
    o.connect(g).connect(param);
    o.start(at);
    return o;
  }

  // ---- sources ------------------------------------------------------------------------------------------------
  wave(name) {
    let w = this.waves.get(name);
    if (!w) {
      const h = WAVES[name];
      const im = new Float32Array(h.length + 1);
      im.set(h, 1);
      w = this.ctx.createPeriodicWave(new Float32Array(im.length), im);
      this.waves.set(name, w);
    }
    return w;
  }
  /**
   * One pitched voice. f: Hz, or a list to glide through. o: { type (sine… or a WAVES name), at, a, hold, d, g, glide (seconds),
   * det (cents), vib:[rate, cents, fadeIn], trem:[rate, depth], to }
   */
  tone(f, o = {}) {
    const { type = 'sine', at = 0, a = 0.002, hold = 0, d = 0.2, det = 0 } = o;
    const e = this.env({ ...o, at, a, hold, d });
    const n = this.ctx.createOscillator();
    if (WAVES[type]) n.setPeriodicWave(this.wave(type));
    else n.type = type;
    n.detune.value = det;
    this.sweep(n.frequency, f, at, o.glide ?? a + hold + d * 0.6);
    if (o.vib) this.lfo(n.detune, o.vib[0], o.vib[1], { at, fade: o.vib[2] || 0 });
    if (o.trem) {
      const t = this.ctx.createGain();
      t.gain.value = 1 - o.trem[1] / 2;
      this.lfo(t.gain, o.trem[0], o.trem[1] / 2, { at });
      n.connect(t).connect(e);
    } else n.connect(e);
    n.start(at);
    n.stop(e.end);
    return e;
  }
  /**
   * Moving air, friction, fizz. o: { color, at, a, hold, d, g, lp, hp, bp, q, glide, rate, to }; filters take Hz or a list to sweep.
   */
  noise(o = {}) {
    const { color = 'white', at = 0, a = 0.001, hold = 0, d = 0.1, q = 1 } = o;
    const e = this.env({ ...o, at, a, hold, d });
    const sec = o.glide ?? a + hold + d * 0.5;
    let to = e;
    for (const [k, type] of [
      ['lp', 'lowpass'],
      ['hp', 'highpass'],
      ['bp', 'bandpass'],
    ]) {
      if (o[k] === undefined) continue;
      const f = this.ctx.createBiquadFilter();
      f.type = type;
      f.Q.value = k === 'bp' ? q : 0.6;
      this.sweep(f.frequency, o[k], at, sec);
      f.connect(to);
      to = f;
    }
    const s = this.ctx.createBufferSource();
    s.buffer = noiseBuffer(color, this.sr);
    s.loop = true;
    s.playbackRate.value = o.rate || 1;
    s.connect(to);
    s.start(at, this.rng() * (s.buffer.duration - 0.1));
    s.stop(e.end);
    return e;
  }
  /** Play samples that were worked out by hand. bend: [[t, rate], …] slides the pitch as it plays. */
  data(x, { at = 0, g = 1, to = this.out, bend = null } = {}) {
    if (!x.length) return null;
    const b = new AudioBuffer({ length: x.length, numberOfChannels: 1, sampleRate: this.sr });
    b.copyToChannel(x, 0);
    const s = this.ctx.createBufferSource();
    s.buffer = b;
    s.connect(this.gain(g, to));
    if (bend) {
      s.playbackRate.setValueAtTime(bend[0][1], 0);
      for (const [t, r] of bend) s.playbackRate.linearRampToValueAtTime(r, at + t);
    }
    s.start(at);
    return s;
  }
  /**
   * Something struck: a set of modes that each ring and die. o: { at, g, d (scales every decay), soft (seconds of contact: longer
   * is duller), jitter (how much each strike differs), bend (see data), to }
   */
  hit(f, modes, o = {}) {
    const { at = 0, d = 1, soft = 0.0002, jitter = 0.3 } = o;
    const m = typeof modes === 'string' ? MODES[modes] : modes;
    const top = Math.max(...m.map((x) => x[2])) * d;
    const n = Math.min(Math.ceil(top * 1.1 * this.sr), Math.ceil((this.len - at) * this.sr));
    if (n <= 0) return null;
    const x = new Float32Array(n);
    for (const [r, g, t, beat] of m) {
      const hz = f * r * (1 + (this.rng() - 0.5) * 0.004 * jitter);
      const k = (g * (1 - jitter * this.rng())) / (1 + Math.pow(hz * soft, 2));
      if (beat) {
        ringInto(x, this.sr, hz - beat / 2, k * 0.55, t * d);
        ringInto(x, this.sr, hz + beat / 2, k * 0.45, t * d);
      } else ringInto(x, this.sr, hz, k, t * d);
    }
    return this.data(x, o);
  }
  /**
   * The same body struck again and again: ratchets, chains, rolling helmets, creaking hinges.
   * times: [t | [t, loudness], …]; modes: [[Hz, loudness, decay], …]. o: { at, g, wander (0..1 how much each strike differs), to }
   */
  rattle(times, modes, o = {}) {
    const { at = 0, wander = 0.5 } = o;
    const ev = times.map((t) => (Array.isArray(t) ? t : [t, 1])).filter((t) => at + t[0] < this.len);
    if (!ev.length) return null;
    const last = Math.max(...ev.map((e) => e[0]));
    const n = Math.min(Math.ceil((last + Math.max(...modes.map((m) => m[2])) * 1.1) * this.sr), Math.ceil((this.len - at) * this.sr));
    const x = new Float32Array(Math.max(1, n));
    for (const [t, k] of ev) {
      const shift = 1 + (this.rng() - 0.5) * 0.12 * wander;
      for (const [f, g, dec] of modes) {
        const v = k * g * (1 - wander * this.rng());
        ringInto(x, this.sr, f * shift * (1 + (this.rng() - 0.5) * 0.02 * wander), v, dec, Math.floor(t * this.sr));
      }
    }
    return this.data(x, o);
  }
  /**
   * A cloud of tiny events. o: { at, dur, n, f:[low, high], d:[short, long], g, when (0..1 -> 0..1 places them), size (0..1 -> loudness),
   * dirt (0..1 noise in each grain), to }
   */
  grains(o = {}) {
    const { at = 0, dur = 0.5, n = 40, f = [800, 4000], d = [0.004, 0.02], dirt = 0.3 } = o;
    const r = this.rng;
    const total = Math.min(dur + d[1] * 1.2, this.len - at);
    const x = new Float32Array(Math.max(1, Math.ceil(total * this.sr)));
    for (let i = 0; i < n; i++) {
      const u = o.when ? o.when(r()) : r();
      const t = Math.floor(u * dur * this.sr);
      const k = Math.pow(r(), 2.2) * (o.size ? o.size(u) : 1) * (r() < 0.5 ? -1 : 1);
      const hz = f[0] * Math.pow(f[1] / f[0], r());
      const dec = d[0] * Math.pow(d[1] / d[0], r());
      if (dirt < 1) ringInto(x, this.sr, hz, k * (1 - dirt), dec, t);
      if (dirt > 0) dustInto(x, this.sr, hz, k * dirt * 1.6, dec, t, r);
    }
    return this.data(x, o);
  }
  /**
   * A string under tension. o: { at, g, d, bright (0..1), pick (0..0.5 where it is struck), stiff (0..0.9 turns the wave into a chirp), to }
   */
  string(f, o = {}) {
    const { at = 0, d = 2, bright = 0.6, pick = 0.18, stiff = 0 } = o;
    const x = pluck(this.sr, f, Math.min(d * 1.1, this.len - at), d, bright, pick, stiff, this.rng);
    return this.data(x, o);
  }
  /** Stick-slip: something dragged that squeals. rate: catches per second (list to glide), modes as in rattle. */
  squeak({ at = 0, dur = 0.4, rate = [90, 60], rough = 0.25, modes, g = 1, swell = 0.3, to = this.out }) {
    const [r0, r1] = pair(rate);
    const times = [];
    for (let t = 0; t < dur;) {
      const u = t / dur;
      const env = Math.min(1, u / swell, (1 - u) / 0.25);
      times.push([t, env * (1 - rough * this.rng())]);
      t += (1 / (r0 * Math.pow(r1 / r0, u))) * (1 + (this.rng() - 0.5) * rough);
    }
    return this.rattle(times, modes, { at, g, wander: 0.12 + rough * 0.3, to });
  }
  /** Deep push of air: a falling sine with a little of its own octave so small speakers hear it too. */
  thump(f = 60, { at = 0, d = 0.25, g = 1, from = 2.6, drop = 0.05, to = this.out } = {}) {
    const bus = this.drive(1.8, to, 1);
    this.tone([f * from, f], { at, a: 0.0015, d, g, glide: drop, to: bus });
    this.tone([f * from * 2, f * 2], { at, a: 0.001, d: d * 0.6, g: g * 0.35, glide: drop * 0.8, to: bus });
  }
  rand(a, b) {
    return a + (b - a) * this.rng();
  }
}

// ---- sums done by hand ----------------------------------------------------------------------------------------
/** Add one decaying sine to x, starting at sample `from`. */
export function ringInto(x, sr, f, g, t60, from = 0) {
  if (f <= 0 || f > sr * 0.46 || Math.abs(g) < 1e-6) return;
  const w = (2 * Math.PI * f) / sr;
  const r = Math.exp(-6.908 / (t60 * sr));
  const c = 2 * r * Math.cos(w);
  const q = r * r;
  const n = Math.min(x.length, from + Math.ceil(t60 * sr * 1.05));
  let a = 0;
  let b = g * Math.sin(w) * r;
  for (let i = from; i < n; i++) {
    x[i] += a;
    const y = c * b - q * a;
    a = b;
    b = y;
  }
}
/** Fill d with noise that fades by k a sample and gets duller as it goes, at unit energy. Reads its noise from `src`, a few at a time. */
function dying(d, from, k, dull, src, start) {
  const n = d.length;
  const RUN = 64;
  const kr = Math.pow(k, RUN);
  let j = Math.floor(start * src.length);
  let e = 1;
  let y = 0;
  let p = 0;
  for (let a = from; a < n; a += RUN) {
    const s = clamp(Math.min(1, dull) * (3 - 1.6 * (a / n)), 0.02, 1);
    const end = Math.min(n, a + RUN);
    if (j + RUN >= src.length) j = (j * 7 + 13) % 4001; // not the same join twice
    let g = e;
    for (let i = a; i < end; i++) {
      y += (src[j++] - y) * s;
      const v = y * g;
      d[i] = v;
      p += v * v;
      g *= k;
    }
    e *= kr;
  }
  const m = 1 / Math.sqrt(p || 1);
  for (let i = from; i < n; i++) d[i] *= m;
}
/** Add one puff of band-limited noise. */
function dustInto(x, sr, f, g, t60, from, r) {
  const n = Math.min(x.length, from + Math.ceil(t60 * sr));
  const k = Math.exp(-6.908 / (t60 * sr));
  const s = clamp((6.28 * f) / sr, 0.02, 1);
  let e = g;
  let y = 0;
  let z = 0;
  for (let i = from; i < n; i++) {
    y += (r() * 2 - 1 - y) * s;
    z += (y - z) * s * 0.25;
    x[i] += (y - z) * e;
    e *= k;
  }
}
/** Karplus-Strong string: a noise-filled delay line, a loss filter, and all-passes for stiffness. */
function pluck(sr, f, sec, t60, bright, pick, stiff, rng) {
  const n = Math.ceil(sec * sr);
  const out = new Float32Array(Math.max(1, n));
  const loss = 0.5 * (1 - bright) * 0.9;
  const ap = stiff ? 4 : 0;
  const apDelay = (ap * (1 + stiff)) / (1 - stiff); // what the all-passes add to low notes
  let period = sr / f - loss - apDelay;
  if (period < 4) period = 4;
  const N = Math.floor(period);
  const frac = period - N;
  const line = new Float32Array(N + 1);
  let lp = 0;
  const hard = 0.15 + bright * 0.8;
  for (let i = 0; i <= N; i++) {
    lp += (rng() * 2 - 1 - lp) * hard;
    line[i] = lp;
  }
  const cut = Math.max(1, Math.floor(pick * N));
  const src = line.slice();
  for (let i = 0; i <= N; i++) line[i] = src[i] - src[(i + cut) % (N + 1)];
  const g = Math.pow(0.001, 1 / (f * t60));
  const sx = new Float32Array(ap);
  const sy = new Float32Array(ap);
  let p = 0;
  let prev = 0;
  let last = 0;
  for (let i = 0; i < n; i++) {
    const v = line[p];
    const u = v * (1 - frac) + last * frac;
    last = v;
    let y = (u * (1 - loss) + prev * loss) * g;
    prev = u;
    for (let k = 0; k < ap; k++) {
      const z = -stiff * y + sx[k] + stiff * sy[k];
      sx[k] = y;
      sy[k] = z;
      y = z;
    }
    line[p] = y;
    out[i] = u;
    if (++p > N) p = 0;
  }
  return out;
}
