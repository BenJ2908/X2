// What rooms do to a sound. Each reverb is an impulse response worked out from a short description: how soon the first wall
// answers, how long the room goes on, how dull it gets, whether it has parallel walls that argue with each other, and which
// notes it likes. The String Hall likes A.
import { makeRng } from '../core/util.js';

/**
 * rt: seconds to fall 60 dB. pre: ms before anything answers. lp: tone of the tail in Hz, dying to `dull` of that. early: ms of
 * first reflections. build: seconds the tail takes to gather. slaps: [[ms, gain], …]. flutter: [ms between walls, gain].
 * notes: [[Hz, gain, seconds], …] the room rings at: gain is what the room does to a steady tone there, and since the whole station
 * is in A that adds up fast, so keep it small. wet: how much of it we hear, in dB.
 */
export const REVERBS = {
  room: { rt: 0.42, pre: 3, lp: 4200, dull: 0.5, early: 24, wet: -15 },
  hall: {
    rt: 1.9,
    pre: 20,
    lp: 4600,
    dull: 0.36,
    early: 70,
    build: 0.03,
    wet: -12,
    notes: [
      [110, 2, 2.2],
      [220, 1.6, 2],
      [329.6, 1.2, 1.7],
    ],
  },
  corridor: { rt: 0.85, pre: 5, lp: 4800, dull: 0.4, early: 34, flutter: [13.1, 0.5], wet: -13 },
  hangar: {
    rt: 3.3,
    pre: 42,
    lp: 3000,
    dull: 0.3,
    early: 120,
    build: 0.09,
    slaps: [
      [94, 0.5],
      [171, 0.36],
      [262, 0.2],
    ],
    wet: -11.5,
  },
  vast: {
    rt: 5.6,
    pre: 66,
    lp: 2300,
    dull: 0.3,
    early: 200,
    build: 0.24,
    slaps: [
      [210, 0.22],
      [430, 0.16],
    ],
    wet: -11,
    notes: [
      [55, 2.4, 6],
      [110, 2, 5],
      [164.8, 1.2, 4],
    ],
  },
  booth: { rt: 0.16, pre: 1.5, lp: 3000, dull: 0.7, early: 12, wet: -15 },
  cabin: { rt: 0.26, pre: 2, lp: 3400, dull: 0.6, early: 16, wet: -14, notes: [[180, 2, 0.2], [310, 1.6, 0.15]] }, // prettier-ignore
  hull: { rt: 0.75, pre: 0, lp: 420, dull: 0.7, early: 30, wet: -9, notes: [[73.4, 4, 0.9], [116, 3.2, 0.7], [187, 2.6, 0.5]] }, // prettier-ignore
  echo: null, // foam wedges: nothing comes back, and that is the point
};

const SLICE = 24000;

/** Generator that yields between slices and returns a stereo AudioBuffer. Each ear is given unit energy. */
export function* impulse(name, sr) {
  const o = REVERBS[name];
  const pre = Math.floor((o.pre / 1000) * sr);
  const n = pre + Math.ceil(o.rt * 1.15 * sr);
  const out = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: sr });
  for (let c = 0; c < 2; c++) {
    const x = out.getChannelData(c);
    const rng = makeRng(`${name}/${c}`);
    yield* tail(x, o, pre, sr, rng);
    early(x, o, pre, sr, rng, c);
    yield;
    level(x);
    yield;
    for (const [f, g, sec] of o.notes || []) hum(x, f * (c ? 1.0015 : 0.9985), g, sec, pre, sr, rng);
    yield;
  }
  return out;
}
function* tail(x, o, pre, sr, rng) {
  const n = x.length;
  const k = Math.exp(-6.908 / (o.rt * sr));
  const build = Math.max(1, (o.build || 0.004) * sr);
  let e = 1;
  let y = 0;
  let z = 0;
  for (let i = pre; i < n; i++) {
    const t = (i - pre) / (n - pre);
    const cut = o.lp * Math.pow(o.dull, t * 2);
    const s = 1 - Math.exp((-6.283 * cut) / sr);
    y += (rng() * 2 - 1 - y) * s;
    z += (y - z) * s;
    x[i] = z * e * Math.min(1, (i - pre) / build);
    e *= k;
    if (i % SLICE === 0) yield;
  }
}
/** The first few walls, one by one. */
function early(x, o, pre, sr, rng, c) {
  let p = 0;
  for (let i = 0; i < x.length; i++) p += x[i] * x[i];
  const unit = Math.sqrt(p || 1);
  const put = (ms, g) => {
    const at = pre + Math.floor((ms / 1000) * sr);
    const soft = 6;
    for (let j = 0; j < soft && at + j < x.length; j++) x[at + j] += (g * unit * (1 - j / soft)) / 2.2;
  };
  for (let i = 0; i < 9; i++) put(1 + o.early * Math.pow((i + rng() * 0.9) / 9, 1.4), (0.34 * (rng() < 0.5 ? -1 : 1)) / (1 + i * 0.45));
  for (const [ms, g] of o.slaps || []) put(ms * (1 + (c ? 0.031 : -0.02)), g);
  if (o.flutter) {
    const [ms, g] = o.flutter;
    for (let i = 0; i < 26; i++) if (i % 2 === c) put(ms * (i + 1), g * Math.pow(0.86, i));
  }
}
function hum(x, f, g, sec, pre, sr, rng) {
  const w = (2 * Math.PI * f) / sr;
  const r = Math.exp(-6.908 / (sec * sr));
  const ph = rng() * 6.28;
  let e = (g * 2 * 6.908) / (sec * sr); // a decaying sine, scaled by what it does to a tone of its own pitch
  for (let i = pre; i < x.length; i++) {
    x[i] += Math.sin(ph + w * (i - pre)) * e * Math.min(1, (i - pre) / 800);
    e *= r;
  }
}
function level(x) {
  let p = 0;
  for (let i = 0; i < x.length; i++) p += x[i] * x[i];
  const g = 1 / Math.sqrt(p || 1);
  const f = Math.min(x.length, 400);
  for (let i = 0; i < x.length; i++) x[i] *= g;
  for (let i = 0; i < f; i++) x[x.length - 1 - i] *= i / f;
}

/** Holds the convolvers and fades between them as the listener walks from room to room. */
export class Space {
  /** input: node everything sends to. out: node the rooms answer into. */
  constructor(ctx, input, out) {
    this.ctx = ctx;
    this.input = input;
    this.out = out;
    this.rooms = new Map();
    this.now = null;
    this.jobs = [];
  }
  _room(name) {
    let r = this.rooms.get(name);
    if (r) return r;
    r = { name, buf: null, conv: null, in: null, out: null, idle: 0 };
    this.rooms.set(name, r);
    if (REVERBS[name]) this.jobs.push([r, impulse(name, this.ctx.sampleRate)]);
    return r;
  }
  /** Do a little arithmetic. Returns true while there is more. */
  work() {
    const j = this.jobs[0];
    if (!j) return false;
    const s = j[1].next();
    if (s.done) {
      j[0].buf = s.value;
      this.jobs.shift();
      if (this.now === j[0]) this._plug(j[0], 0.05);
    }
    return this.jobs.length > 0;
  }
  /** Finish one now, however long it takes (tests, and the first room of all). */
  force(name) {
    const r = this._room(name);
    const i = this.jobs.findIndex((j) => j[0] === r);
    if (i > 0) this.jobs.unshift(...this.jobs.splice(i, 1));
    while (!r.buf && REVERBS[name]) this.work();
  }
  /** Get these ready in the background. */
  prepare(names) {
    for (const n of names) if (n in REVERBS) this._room(n);
  }
  _plug(r, sec) {
    if (!r.buf) return;
    const c = this.ctx;
    if (!r.conv) {
      r.in = c.createGain();
      r.in.gain.value = 0;
      r.conv = c.createConvolver();
      r.conv.normalize = false;
      r.conv.buffer = r.buf;
      r.out = c.createGain();
      r.out.gain.value = Math.pow(10, REVERBS[r.name].wet / 20);
      r.in.connect(r.conv).connect(r.out);
    }
    if (!r.on) {
      this.input.connect(r.in);
      r.out.connect(this.out);
      r.on = true;
    }
    r.in.gain.setTargetAtTime(1, c.currentTime, sec);
    r.idle = 0;
  }
  /** Step into a room. */
  enter(name, sec = 0.12) {
    if (!(name in REVERBS)) name = 'room';
    if (this.now?.name === name) return;
    const was = this.now;
    if (was?.on) {
      was.in.gain.setTargetAtTime(0, this.ctx.currentTime, sec);
      was.idle = this.ctx.currentTime + sec * 5 + REVERBS[was.name].rt * 1.2;
    }
    this.now = this._room(name);
    this._plug(this.now, sec);
  }
  /** Unplug rooms whose last echo has died, so nobody pays for them. */
  sweep() {
    for (const r of this.rooms.values())
      if (r.on && r !== this.now && r.idle && this.ctx.currentTime > r.idle) {
        this.input.disconnect(r.in);
        r.out.disconnect();
        r.on = false;
      }
  }
}
