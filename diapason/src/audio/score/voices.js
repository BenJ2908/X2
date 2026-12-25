// Sounding notes. Each is one buffer player and one gain. The list is swept once per update, so nothing here needs a
// callback, and it never grows past what a small machine can mix.
import { STOPS } from './tones.js';
import { speed } from './bank.js';

export const MOST = 60;

export class Voices {
  constructor(tones) {
    this.tones = tones;
    this.list = [];
    this.ctx = null;
    this.peak = 0; // most at once so far, for the tools
    this.lost = 0; // notes given up because there were too many
  }
  /** How many are sounding at a moment. */
  at(t) {
    let n = 0;
    for (const v of this.list) if (v.t0 <= t && v.end > t) n++;
    return n;
  }
  /**
   * Start a note. o: { stop, m, t (context time), d (seconds, Infinity to hold), v (0..1), out (node), a, r, cents, offset, owner }
   * Returns the voice, null if it was not worth playing, or undefined if its tone has not been made yet.
   */
  play(o) {
    const def = STOPS[o.stop];
    const { ctx } = this;
    const tone = this.tones.get(ctx, o.stop, def.drum ? 60 : o.m);
    if (!tone) return undefined;
    if (o.v <= 0.001) return null;
    if (this.list.length >= MOST && this._full(o)) return null;
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    src.buffer = tone.buffer;
    const rate = def.drum ? 2 ** (((o.m || 60) - 60) / 12) : speed(o.m, tone.zone, o.cents);
    src.playbackRate.value = rate;
    const t0 = Math.max(o.t, ctx.currentTime);
    const a = o.a || 0;
    if (tone.loop) {
      src.loop = true;
      src.loopStart = tone.loop[0];
      src.loopEnd = tone.loop[1];
    }
    if (a) {
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(o.v, t0 + a);
    } else g.gain.setValueAtTime(o.v, t0);
    src.connect(g).connect(o.out);
    src.start(t0, o.offset || 0);
    const v = { src, g, t0, a, v: o.v, end: Infinity, off: Infinity, r: o.r ?? 0.14, owner: o.owner, lung: !!o.lung, drum: !!def.drum };
    if (!tone.loop) v.end = t0 + (tone.buffer.duration - (o.offset || 0)) / rate;
    if (o.d !== Infinity && !def.drum) this.release(v, t0 + o.d);
    this.list.push(v);
    return v;
  }
  /** Let go of a note at time t. r: seconds to die away. */
  release(v, t, r = v.r) {
    if (t >= v.off && r >= v.r) return;
    const { gain } = v.g;
    t = Math.max(t, this.ctx.currentTime);
    if (v.off !== Infinity) gain.cancelScheduledValues(v.t0 + v.a + 1e-4);
    if (t < v.t0 + v.a) {
      // let go while still swelling
      gain.cancelScheduledValues(0);
      gain.setValueAtTime(v.v * Math.max(0.001, (t - v.t0) / (v.a || 1)), t);
    } else gain.setValueAtTime(v.v, t);
    gain.setTargetAtTime(0, t, Math.max(0.004, r / 4));
    v.off = t;
    v.r = r;
    const end = Math.min(v.end, t + r * 1.5 + 0.02);
    v.src.stop(end);
    v.end = end;
  }
  /** Take back a note that has not started, or cut one short. */
  cancel(v, t = 0, r = 0.02) {
    if (v.t0 >= t) this._drop(v);
    else this.release(v, t, r);
  }
  _drop(v) {
    try {
      v.src.stop();
    } catch {
      /* it had stopped already */
    }
    v.src.disconnect();
    v.g.disconnect();
    v.end = -1;
  }
  /** Too many at once: quiet newcomers wait outside, loud ones push out the faintest. */
  _full(o) {
    let n = 0;
    let faint = null;
    for (const v of this.list) {
      if (v.t0 > o.t || v.end <= o.t) continue;
      n++;
      const left = v.off < o.t ? v.v * 0.3 : v.v;
      if (!faint || left < faint.left) faint = { v, left };
    }
    if (n < MOST) return false;
    this.lost++;
    if (faint.left > o.v) return true;
    this.release(faint.v, o.t, 0.02);
    return false;
  }
  sweep(now) {
    let k = 0;
    for (const v of this.list) {
      if (v.end + 0.08 > now) this.list[k++] = v;
      else if (v.end !== -1) {
        v.src.disconnect();
        v.g.disconnect();
      }
    }
    this.list.length = k;
    this.peak = Math.max(this.peak, this.at(now));
  }
  clear() {
    for (const v of this.list) if (v.end !== -1) this._drop(v);
    this.list.length = 0;
  }
}
