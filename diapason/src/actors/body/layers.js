// Clips on top of one another. Each layer fades itself in and out, so changing one's mind half way never pops.
import { ARM, C, FEET, NC, pose, soft } from './pose.js';
import { CLIPS } from './clips.js';

export class Layers {
  constructor(b) {
    this.b = b;
    this.list = [];
    this.pool = [];
    this.Q = pose();
  }
  /** Start a clip. Returns how long it takes in seconds (0: until something else is asked for, or it is not known here). */
  play(name, o = NONE) {
    if (name === 'idle') {
      this.stop();
      return 0;
    }
    const c = CLIPS[name];
    if (!c) return 0;
    const dur = c.dur / (o.speed || 1);
    for (const l of this.list) {
      if (l.name === name && l.on && !c.dur && !!o.loop === !!l.o.loop) {
        l.o = o;
        return dur;
      }
    }
    // one way of sitting or standing at a time, and one thing for the hands to do
    for (const l of this.list) if (!!l.c.base === !!c.base || name === 'getup' || (c.base && l.c.dur)) l.on = false;
    const l = this.pool.pop() || {};
    Object.assign(l, { c, name, o, t: 0, w: 0, on: true, auto: !!o.auto });
    this.list.push(l);
    if (this.list.length > 6) this.pool.push(this.list.shift());
    return dur;
  }
  /** Fade everything out, or only what `pick` chooses. */
  stop(pick) {
    for (const l of this.list) if (!pick || pick(l)) l.on = false;
  }
  has(name) {
    for (const l of this.list) if (l.on && l.name === name) return l;
    return null;
  }
  /** Is anybody using the hands? */
  get busy() {
    for (const l of this.list) if (l.on && !l.c.base && !l.auto) return true;
    return false;
  }

  apply(P, dt) {
    const { b, Q, list } = this;
    b.feetHeld = 0;
    for (let i = 0; i < list.length; i++) {
      const l = list[i];
      const { c } = l;
      const speed = l.o.speed || 1;
      l.t += dt * speed;
      let u = 0;
      if (c.dur) {
        u = l.t / c.dur;
        if (l.o.loop && c.dur && l.name !== 'crank') u %= 1;
        else if (u >= 1) {
          u = 1;
          if (!l.o.hold && !l.o.loop) l.on = false;
        } else if (!l.o.hold && !l.o.loop && l.t > c.dur - (c.out ?? 0.22)) l.on = false;
      }
      l.w += l.on ? dt / (c.in || 0.25) : -dt / (c.fade ?? (c.base ? 0.6 : 0.28));
      if (l.w > 1) l.w = 1;
      if (l.w <= 0) {
        if (!l.on) {
          list.splice(i--, 1);
          this.pool.push(l);
        }
        continue;
      }
      this._mix(P, Q, l, u);
    }
  }
  _mix(P, Q, l, u) {
    const { b } = this;
    const { c } = l;
    const w = soft(0, 1, l.w);
    Q.set(P);
    const keepL = b.claimed[0];
    const keepR = b.claimed[1];
    b.claimed[0] = b.claimed[1] = 0;
    b.o = l.o;
    const was = { lap: b.lap, loading: b.loading, loadPull: b.loadPull, shove: b.shove };
    b.lap = b.loading = b.loadPull = b.shove = 0;
    c.fn(Q, b, l.o.loop && c.dur && l.name !== 'crank' ? u * c.dur : l.t, u);
    b.claimed[0] = keepL + (Math.max(keepL, b.claimed[0]) - keepL) * w;
    b.claimed[1] = keepR + (Math.max(keepR, b.claimed[1]) - keepR) * w;
    b.lap = c.base ? was.lap + (b.lap - was.lap) * w : was.lap;
    b.loading = was.loading + (b.loading - was.loading) * w;
    b.loadPull = was.loadPull + (b.loadPull - was.loadPull) * w;
    b.shove = was.shove + (b.shove - was.shove) * w;
    for (let i = 0; i < NC; i++) {
      if (!c.feet && i >= FEET[0] && i < FEET[1] && l.name !== 'stamp') continue;
      P[i] += (Q[i] - P[i]) * w;
    }
    if (c.feet) {
      b.feetHeld = Math.max(b.feetHeld, w);
      // feet are lifted from one place to the other, not dragged
      const up = Math.sin(Math.PI * w) * 0.05;
      P[C.footYL] += up * (l.on ? w : 1);
      P[C.footYR] += up * (l.on ? 1 : w);
    }
  }
}
const NONE = {};
export { ARM };
