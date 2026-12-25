// The instrument store: asks the worker for tones before they are needed, keeps the ones in use, forgets the rest.
import { STOPS, TEMPER, render, room, zoneFor } from './tones.js';

const LIMIT = 46e6; // bytes of samples to keep about
const AHEAD = 3; // orders at the worker at any time, so that something urgent never waits long

export class Tones {
  constructor() {
    this.map = new Map(); // 'stop/zone' -> tone
    this.queue = [];
    this.out = 0;
    this.bytes = 0;
    this.clock = 0;
    this.worker = null;
    this.rooms = new Map();
    this.keep = null; // what is being played now: never thrown away
    this.failed = false;
  }
  _hire() {
    if (this.worker || this.failed) return;
    try {
      this.worker = new Worker(new URL('./tones.worker.js', import.meta.url), { type: 'module' });
      this.worker.onmessage = (e) => this._got(e.data);
      this.worker.onerror = () => this._alone();
    } catch {
      this._alone();
    }
  }
  /** No worker to be had: make them here, one at a time, between frames. */
  _alone() {
    if (this.failed) return;
    this.failed = true;
    this.worker = null;
    this.out = 0;
    for (const [key, t] of this.map) if (!t.ch && !t.buffer) (this.map.delete(key), this.queue.unshift(key));
    this._pump();
  }
  /** Ask for tones: a set or list of 'stop/zone'. `now` puts them at the front. */
  want(keys, now = false) {
    const fresh = [];
    for (const k of keys) {
      const t = this.map.get(k);
      if (t) t.used = ++this.clock;
      else fresh.push(k);
    }
    if (!fresh.length) return;
    this._hire();
    const rest = this.queue.filter((k) => !fresh.includes(k));
    const mine = now ? fresh : fresh.filter((k) => !this.queue.includes(k));
    this.queue = now ? [...mine, ...rest] : [...this.queue, ...mine];
    this._pump();
  }
  /** Are all of these here? */
  has(keys) {
    for (const k of keys) {
      const t = this.map.get(k);
      if (!t || (!t.ch && !t.buffer)) return false;
    }
    return true;
  }
  _pump() {
    if (this.failed) {
      if (this.out || !this.queue.length) return;
      this.out = 1;
      setTimeout(() => {
        this.out = 0;
        const key = this.queue.shift();
        const [stop, zone] = key.split('/');
        this._got({ key, out: render(stop, +zone) });
      }, 30);
      return;
    }
    while (this.worker && this.out < AHEAD && this.queue.length) {
      const key = this.queue.shift();
      if (this.map.has(key)) continue;
      const [stop, zone] = key.split('/');
      this.map.set(key, { used: ++this.clock });
      this.out++;
      this.worker.postMessage({ key, stop, zone: +zone });
    }
  }
  _got({ key, room: name, out, err }) {
    if (name) return this.rooms.get(name)?.(out?.ch);
    this.out = Math.max(0, this.out - 1);
    if (err) console.warn(`No tone for "${key}": ${err}`);
    else {
      const bytes = out.ch.reduce((s, c) => s + c.length * 4, 0);
      this.map.set(key, { ...out, bytes, used: ++this.clock, buffer: null });
      this.bytes += bytes;
      if (this.bytes > LIMIT) this._forget();
    }
    this._pump();
  }
  /** Drop what has not been asked for in the longest time. */
  _forget() {
    const old = [...this.map].filter(([, t]) => t.bytes).sort((a, b) => a[1].used - b[1].used);
    for (const [k, t] of old) {
      if (this.bytes < LIMIT * 0.86) return;
      if (this.keep?.has(k)) continue;
      this.map.delete(k);
      this.bytes -= t.bytes;
    }
  }
  /** A tone ready to play on this context, or null (and it is on its way). */
  get(ctx, stop, m) {
    const zone = zoneFor(stop, m);
    const key = `${stop}/${zone}`;
    const t = this.map.get(key);
    if (!t) {
      this.want([key], true);
      return null;
    }
    if (!t.buffer) {
      if (!t.ch) return null;
      t.buffer = makeBuffer(ctx, t.ch, t.rate);
      t.ch = null;
    }
    t.zone = zone;
    t.used = ++this.clock;
    return t;
  }
  /** Impulse response for a reverb; fn(buffer) is called when it is done. */
  room(ctx, name, fn) {
    const give = (ch) => ch && fn(makeBuffer(ctx, ch, ctx.sampleRate));
    this._hire();
    if (!this.worker) return give(room(name, ctx.sampleRate));
    this.rooms.set(name, give);
    this.worker.postMessage({ room: name, rate: ctx.sampleRate });
  }
}

/** Playback speed that turns a zone's tone into this note, in the station's tuning. */
export const speed = (m, zone, cents = 0) => Math.pow(2, (m - zone) / 12 + (TEMPER[((m % 12) + 12) % 12] + cents) / 1200);

/** Every tone a compiled piece will ask for. */
export function needs(score) {
  const set = new Set();
  for (const e of score.ev) for (const s of [score.piece.tracks[e.k].i].flat()) set.add(`${s}/${zoneFor(s, STOPS[s].drum ? 60 : e.m)}`);
  return set;
}

function makeBuffer(ctx, ch, rate) {
  let b;
  try {
    b = ctx.createBuffer(ch.length, ch[0].length, rate);
  } catch {
    // some browsers refuse low sample rates
    const k = 44100 / rate;
    ch = ch.map((x) => Float32Array.from({ length: Math.floor(x.length * k) }, (_, i) => x[Math.floor(i / k)]));
    b = ctx.createBuffer(ch.length, ch[0].length, 44100);
  }
  ch.forEach((x, i) => (b.copyToChannel ? b.copyToChannel(x, i) : b.getChannelData(i).set(x)));
  return b;
}
