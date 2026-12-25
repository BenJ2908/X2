// Sounds that go on: machines, engines, alarms, a drill coming through a wall. A loop only takes up a channel while it could be
// heard; out of range it is just a note of where it would be.
import { whereIs, quiet, hold } from './strips.js';
import { clamp } from '../core/util.js';

const SOUND = 343; // metres a second, for engines going past

export class Loop {
  constructor(A, id, name, def, pos, o) {
    this.A = A;
    this.id = id;
    this.name = name;
    this.def = def;
    this.pos = pos ? whereIs(pos, { x: 0, y: 0, z: 0 }) : null;
    this.vol = o.vol ?? o.gain ?? 1;
    this.rate = o.rate || 1;
    this.range = o.range || def.range || 40;
    this.ref = o.ref || Math.min(def.ref || 3, this.range * 0.3);
    this.pan = o.pan || 0;
    this.follow = o.follow || null;
    this.strip = null;
    this.srcs = [];
    this.fade = null;
    this.asleep = false; // hushed by a restart, until somebody touches it again
    this.gone = false;
    this.wait = 0;
    this.bend = 1;
    this.far = 0;
    this.asked = false;
  }
  set({ pos, vol, rate, range, pan } = {}) {
    if (this.gone) return;
    if (pos) this.pos = whereIs(pos, this.pos || { x: 0, y: 0, z: 0 });
    if (vol !== undefined) this.vol = vol;
    if (rate) this.rate = rate;
    if (range) this.range = range;
    if (pan !== undefined) this.pan = pan;
    this.asleep = false;
  }
  wake() {
    this.asleep = false;
    this.gone = false;
  }
  /** The level is starting over. What was started while it was being built is part of the building and carries on. */
  rest() {
    if (this.scenery) return;
    this.asleep = true;
    this._drop(0.25);
  }
  stop(sec = 0.15) {
    if (this.gone) return;
    this.gone = true;
    this._drop(sec);
    if (this.A.loops.get(this.id) === this) this.A.loops.delete(this.id);
  }
  _drop(sec) {
    const s = this.strip;
    if (!s) return;
    const t = this.A.ctx.currentTime;
    hold(this.fade.gain, t);
    this.fade.gain.linearRampToValueAtTime(0, t + sec);
    for (const x of this.srcs) quiet(x, t + sec + 0.02);
    s.onLost = null;
    s.until = t + sec + 0.03;
    this.strip = null;
    this.srcs = [];
  }
  _pick(e, s) {
    const c = this.A.ctx;
    const t = c.currentTime + 0.005;
    this.fade = c.createGain();
    this.fade.gain.setValueAtTime(0, t);
    this.fade.gain.linearRampToValueAtTime(1, t + (this.def.stack ? 0.012 : 0.09));
    this.fade.connect(s.lp);
    const stack = this.def.stack;
    const takes = stack ? e.takes : [e.takes[Math.floor(Math.random() * e.takes.length)]];
    takes.forEach((b, i) => {
      if (!b) return;
      const src = c.createBufferSource();
      src.buffer = b;
      src.loop = true;
      src.playbackRate.value = this.rate * this.A.slow;
      let to = this.fade;
      if (stack && i) {
        // a chord that builds: one more voice every so often
        to = c.createGain();
        to.gain.setValueAtTime(0, t);
        to.gain.setValueAtTime(0, t + i * stack);
        to.gain.linearRampToValueAtTime(1, t + i * stack + 0.14);
        to.connect(this.fade);
      }
      src.connect(to);
      src.start(t, stack || !this.pos ? 0 : Math.random() * b.duration);
      this.srcs.push(src);
    });
    s.src = this.srcs;
    this.strip = s;
    s.onLost = () => {
      this.strip = null;
      this.srcs = [];
      this.wait = 0.6;
    };
  }
  /** look: is it this loop's turn to check for walls? */
  update(dt, look) {
    if (this.gone || this.asleep) return;
    const A = this.A;
    const e = A.bank.entry(this.name);
    if (!e.takes.length || (this.def.stack && e.takes.length < this.def.n)) {
      if (!this.asked) A.bank.want(this.name, !!this.def.stack).catch(() => {});
      this.asked = true;
      return;
    }
    if (this.follow) this.pos = whereIs(this.follow, this.pos || { x: 0, y: 0, z: 0 });
    const p = A.ears.p;
    const d = this.pos ? Math.hypot(this.pos.x - p.x, this.pos.y - p.y, this.pos.z - p.z) : 0;
    const heard = this.vol > 0.002 && d < this.range;
    if (!heard) {
      if (this.strip && (this.far += dt) > 0.4) this._drop(0.1);
      return;
    }
    this.far = 0;
    if (!this.strip) {
      if ((this.wait -= dt) > 0) return;
      const worth = this._worth(d);
      const kind = this.pos ? 'loop' : 'own';
      const s = A.strips.take(kind, worth);
      if (!s) {
        this.wait = 0.5;
        return;
      }
      A.strips.fit(s, {
        name: this.name,
        vol: this.vol,
        pos: this.pos,
        pan: this.pan,
        ref: this.ref,
        range: this.range,
        walls: this.def.walls,
        wet: (this.def.send ?? 1) * 0.6,
        loop: true,
        worth,
        until: Infinity,
      });
      this._pick(e, s);
      this.d = d;
    }
    const s = this.strip;
    s.worth = this._worth(d);
    if (this.pos) {
      s.pos.x = this.pos.x;
      s.pos.y = this.pos.y;
      s.pos.z = this.pos.z;
      if (look) s.want = A.ears.hidden(s.pos) * s.walls;
    } else {
      const t = A.ctx.currentTime;
      if (Math.abs(s.now.gain - this.vol) > 0.003) s.g.gain.setTargetAtTime((s.now.gain = this.vol), t, 0.04);
      if (s.pan.pan && Math.abs(s.now.pan - this.pan) > 0.01) s.pan.pan.setTargetAtTime((s.now.pan = this.pan), t, 0.05);
    }
    s.vol = this.vol;
    this._tune(d, dt);
  }
  _worth(d) {
    return (this.def.pr ?? 5) * 6 + 20 * Math.log10((this.vol * this.ref) / Math.max(this.ref, d) + 1e-4);
  }
  /** Pitch: what was asked for, slowed by slow motion, bent by how fast it is passing. */
  _tune(d, dt) {
    if (this.def.doppler && dt > 0) {
      const v = clamp((d - this.d) / dt, -90, 90);
      this.bend += (SOUND / (SOUND + v * this.def.doppler) - this.bend) * Math.min(1, dt * 9);
    }
    this.d = d;
    const r = this.rate * this.A.slow * this.bend;
    if (Math.abs(r - (this.was || 0)) < 0.002 * r) return;
    this.was = r;
    for (const x of this.srcs) x.playbackRate.setTargetAtTime(r, this.A.ctx.currentTime, 0.05);
  }
}
