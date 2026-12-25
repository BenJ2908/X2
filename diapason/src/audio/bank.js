// Turns recipes into sound. Each effect is rendered a few times over ("takes") with an OfflineAudioContext, off the main
// thread, one at a time while the game is idle, the most needed first. Asking for one that is not ready moves it to the front.
import { Patch } from './synth.js';
import { finishing } from './measure.js';

export const RATE = 44100;
const Offline = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
export const canRender = !!Offline && typeof AudioBuffer === 'function';

/** Roughly how much work a recipe is: seconds of sound, twice over in stereo. */
export const weight = (d) => d.dur * (d.ch || 1);
const HEAVY = 2.2;
/** Phones and small tablets get everything they ask for, but not everything in advance. */
const SMALL = globalThis.navigator?.deviceMemory <= 4 || (globalThis.matchMedia?.('(pointer: coarse)').matches && !(navigator.deviceMemory > 4));
const ROOM = SMALL ? 36e6 : 140e6;

const idle = (ms) =>
  new Promise((ok) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(() => ok(), { timeout: ms }) : setTimeout(ok, 12)));

/** Render an OfflineAudioContext, old Safari included. */
export function startRendering(ctx) {
  return new Promise((ok, no) => {
    ctx.oncomplete = (e) => ok(e.renderedBuffer);
    const p = ctx.startRendering();
    p?.then?.(ok, no);
  });
}

/** One take of one recipe, finished and ready to play. `gentle` spreads the arithmetic over idle moments. */
export async function renderTake(name, def, i = 0, gentle = false) {
  const sr = def.rate || RATE;
  const lap = def.loop ? (def.lap ?? Math.min(0.6, def.dur * 0.25)) : 0;
  const ctx = new Offline(def.ch || 1, Math.ceil((def.dur + lap) * sr), sr);
  def.make(new Patch(ctx, `${name}/${i}`), i);
  const raw = await startRendering(ctx);
  const it = finishing(raw, { loud: def.loud, loop: lap, keep: def.keep });
  const slow = gentle && raw.duration > 1.6;
  for (;;) {
    const r = it.next();
    if (r.done) return r.value;
    if (slow) await idle(120);
  }
}

export class Bank {
  /** defs: { name: { make(p, i), dur, n, loud, … } } */
  constructor(defs) {
    this.defs = defs;
    this.map = new Map();
    this.queue = [];
    this.busy = 0;
    this.bytes = 0;
    this.on = false;
    this.calm = true; // nobody is shooting
    this.failed = new Set();
  }
  entry(name) {
    let e = this.map.get(name);
    if (!e && this.defs[name]) {
      e = { name, def: this.defs[name], takes: [], last: -1, wait: [], at: -1e9, run: 0 };
      this.map.set(name, e);
    }
    return e;
  }
  /** Is there at least one take of this to play? */
  ready(name) {
    return !!this.map.get(name)?.takes.length;
  }
  /** Resolves with the entry as soon as its first take exists. Jumps the queue; `all` brings the other takes along with it. */
  want(name, all = false) {
    const e = this.entry(name);
    if (!e || !canRender) return Promise.reject(new Error(`no sound "${name}"`));
    if (all && !e.all) {
      e.all = true;
      for (let i = (e.def.n || 1) - 1; i > 0; i--) if (!e.takes[i]) this.queue.unshift([e, i, true]);
      this._pump();
    }
    if (e.takes.length) return Promise.resolve(e);
    return new Promise((ok, no) => {
      e.wait.push([ok, no]);
      if (!e.busy) this._render(e, 0);
    });
  }
  /** Make these before anything else that is waiting, but one at a time and between frames: what a level knows it will want. */
  soon(names) {
    if (!canRender) return;
    const first = [];
    const more = [];
    for (const n of names) {
      const e = this.entry(n);
      if (!e || e.all) continue;
      e.all = true;
      for (let i = 0; i < (e.def.n || 1); i++) if (!e.takes[i]) (i ? more : first).push([e, i, true]);
    }
    this.queue.unshift(...first, ...more);
    this._pump();
  }
  /**
   * What is worth having from now on, the most wanted first: one take of each, then the variations. Everything else is let go
   * (whatever is sounding keeps its own copy until it ends).
   */
  fill(names) {
    if (!canRender) return;
    const want = new Set(names.filter((n) => this.defs[n]));
    for (const e of this.map.values()) if (!want.has(e.name) && !e.busy && !e.wait.length) this._drop(e);
    const first = [];
    const more = [];
    for (const n of want) {
      const e = this.entry(n);
      for (let i = 0; i < (e.def.n || 1); i++) if (!e.takes[i]) (i ? more : first).push([e, i]);
    }
    this.queue = [...first, ...more];
    this._pump();
  }
  _drop(e) {
    for (const b of e.takes) if (b) this.bytes -= b.length * b.numberOfChannels * 4;
    e.takes = [];
    e.last = -1;
    e.all = false;
  }
  /** The next job. In a fight, or at a desk, the heavy ones wait until it is over, unless somebody asked for them. */
  _next() {
    if (this.hurry) return this.queue.shift();
    const i = this.queue.findIndex((q) => q[2] || this.calm || weight(q[0].def) < HEAVY);
    return i < 0 ? null : this.queue.splice(i, 1)[0];
  }
  async _pump() {
    if (this.on) return;
    this.on = true;
    while (this.queue.length) {
      const q = this._next();
      if (!q) {
        await new Promise((ok) => setTimeout(ok, 700));
        continue;
      }
      const [e, i, asked] = q;
      if (e.takes[i] || (i === 0 && e.busy) || (!asked && this.bytes > ROOM)) continue;
      await idle(this.hurry ? 30 : 250);
      await this._render(e, i, true);
    }
    this.on = false;
    this.done?.();
  }
  async _render(e, i, gentle = false) {
    e.busy = true;
    try {
      const b = await renderTake(e.name, e.def, i, gentle);
      if (!e.takes[i]) {
        e.takes[i] = b;
        this.bytes += b.length * b.numberOfChannels * 4;
      }
      for (const [ok] of e.wait.splice(0)) ok(e);
    } catch (err) {
      if (!this.failed.has(e.name)) console.warn(`Sound "${e.name}" could not be made`, err);
      this.failed.add(e.name);
      for (const [, no] of e.wait.splice(0)) no(err);
    }
    e.busy = false;
  }
}
