// Turns recipes into sound. Each effect is rendered a few times over ("takes") with an OfflineAudioContext, off the main
// thread, one at a time while the game is idle, the most needed first. Asking for one that is not ready moves it to the front.
import { Patch } from './synth.js';
import { finishing } from './measure.js';

export const RATE = 44100;
const Offline = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
export const canRender = !!Offline && typeof AudioBuffer === 'function';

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
    this.failed = new Set();
  }
  entry(name) {
    let e = this.map.get(name);
    if (!e && this.defs[name]) {
      e = { name, def: this.defs[name], takes: [], last: -1, asked: false, wait: [], n: 0, at: -1e9 };
      this.map.set(name, e);
    }
    return e;
  }
  /** Is there at least one take of this to play? */
  ready(name) {
    return !!this.map.get(name)?.takes.length;
  }
  /** Resolves with the entry as soon as its first take exists. Jumps the queue. */
  want(name) {
    const e = this.entry(name);
    if (!e || !canRender) return Promise.reject(new Error(`no sound "${name}"`));
    if (e.takes.length) return Promise.resolve(e);
    return new Promise((ok, no) => {
      e.wait.push([ok, no]);
      if (!e.busy) this._render(e, 0);
    });
  }
  /** Work through these in the background, first things first: one take of everything, then the variations. */
  fill(names) {
    if (!canRender) return;
    const more = [];
    for (const n of names) {
      const e = this.entry(n);
      if (!e || e.asked) continue;
      e.asked = true;
      const count = e.def.n || 1;
      this.queue.push([e, 0]);
      for (let i = 1; i < count; i++) more.push([e, i]);
    }
    this.queue.push(...more);
    this._pump();
  }
  async _pump() {
    if (this.on) return;
    this.on = true;
    while (this.queue.length) {
      const [e, i] = this.queue.shift();
      if (e.takes[i] || (i === 0 && e.busy)) continue;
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
        e.n++;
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
