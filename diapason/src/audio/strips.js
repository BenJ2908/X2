// Channel strips: filter, fader, pan and a send to the room. There is a fixed number of them. A sound borrows one while it
// lasts, and when they run out the least important sound in the building gives up its own.
import { clamp } from '../core/util.js';

const MANY = { far: 26, own: 13, ui: 6, loop: 14, air: 4 };
const OPEN = 20500;
const v3 = () => ({ x: 0, y: 0, z: 0 });

/** Where is this? Takes a vector, a mark, or anybody with a head. */
export function whereIs(o, out) {
  const p = o.eye || o.pos || o.position || o;
  out.x = p.x || 0;
  out.y = (p.y || 0) + (o.eye || !o.pos ? 0 : 1);
  out.z = p.z || 0;
  return out;
}

/** The player's ears: where they are and which way is right. */
export class Ears {
  constructor() {
    this.p = v3();
    this.r = { x: 1, y: 0, z: 0 };
    this.f = { x: 0, y: 0, z: -1 };
    this.phys = null;
    this.rays = 0;
  }
  follow(cam, L) {
    if (!cam) return;
    const { x, y, z, w } = cam.quaternion;
    const c = cam.position;
    this.p.x = c.x;
    this.p.y = c.y;
    this.p.z = c.z;
    this.r.x = 1 - 2 * (y * y + z * z);
    this.r.y = 2 * (x * y + z * w);
    this.r.z = 2 * (x * z - y * w);
    this.f.x = -2 * (x * z + y * w);
    this.f.y = -2 * (y * z - x * w);
    this.f.z = -1 + 2 * (x * x + y * y);
    this.phys = L?.phys || null;
    this.rays = 0;
  }
  /** 0 in plain sight, 0.55 round a corner, 1 behind a wall. */
  hidden(q) {
    const p = this.p;
    if (!this.phys?.sees) return 0;
    const d = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z);
    if (d < 0.8) return 0;
    // stop short, so that a noise made by a wall or a door is not hidden by it
    const k = 1 - Math.min(0.6, d * 0.3) / d;
    const x = p.x + (q.x - p.x) * k;
    const y = p.y + (q.y - p.y) * k;
    const z = p.z + (q.z - p.z) * k;
    this.rays++;
    if (this.phys.sees(p.x, p.y, p.z, x, y, z)) return 0;
    this.rays++;
    return this.phys.sees(p.x, p.y + 0.5, p.z, x, y + 1.3, z) ? 0.55 : 1;
  }
}

class Strip {
  constructor(mix, kind) {
    const c = mix.ctx;
    this.kind = kind;
    this.lp = c.createBiquadFilter();
    this.lp.type = 'lowpass';
    this.lp.frequency.value = OPEN;
    this.lp.Q.value = 0.4;
    this.g = c.createGain();
    this.g.gain.value = 0;
    this.lp.connect(this.g);
    this.pan = c.createStereoPanner ? c.createStereoPanner() : c.createGain();
    this.g.connect(this.pan);
    this.pan.connect(kind === 'far' || kind === 'loop' ? mix.bus.far : kind === 'own' ? mix.bus.own : kind === 'air' ? mix.bus.air : mix.ui);
    if (kind !== 'ui') {
      this.send = c.createGain();
      this.send.gain.value = 0;
      this.lp.connect(this.send);
      this.send.connect(mix.send);
    }
    this.pos = v3();
    this.free = true;
    this.until = 0;
    this.src = null;
    this.now = { gain: 0, pan: 0, hz: OPEN, send: 0 };
  }
}

const _t = { gain: 0, pan: 0, hz: 0, send: 0, d: 0 };

export class Strips {
  constructor(mix, ears) {
    this.mix = mix;
    this.ctx = mix.ctx;
    this.ears = ears;
    this.all = [];
    this.pool = {};
    for (const k in MANY) {
      this.pool[k] = Array.from({ length: MANY[k] }, () => new Strip(mix, k));
      this.all.push(...this.pool[k]);
    }
    this.turn = 0;
  }
  /** How many are playing `name`, and which of them is oldest. */
  same(name) {
    let n = 0;
    let old = null;
    for (const s of this.all)
      if (!s.free && s.name === name && !s.loop) {
        n++;
        if (!old || s.from < old.from) old = s;
      }
    return [n, old];
  }
  /** Borrow a strip. worth = priority and loudness together; returns null if everybody else matters more. */
  take(kind, worth) {
    let low = null;
    for (const s of this.pool[kind]) {
      if (s.free) return s;
      if (!low || s.worth < low.worth) low = s;
    }
    if (low.worth >= worth) return null;
    this.cut(low);
    return low;
  }
  /** Hush a strip in a hundredth of a second and hand it over. */
  cut(s) {
    const t = this.ctx.currentTime;
    for (const p of [s.g.gain, s.send?.gain]) if (p) (hold(p, t), p.linearRampToValueAtTime(0, t + 0.009));
    if (s.src) for (const x of s.src) quiet(x, t + 0.01);
    s.src = null;
    s.onLost?.();
    s.onLost = null;
    s.free = true;
    s.stolen = t + 0.011;
  }
  /** Work out what a sound at s.pos should be like from here, and set (or ease) the strip to it. */
  place(s, vol, snap) {
    const E = this.ears;
    const q = s.pos;
    const dx = q.x - E.p.x;
    const dy = q.y - E.p.y;
    const dz = q.z - E.p.z;
    const d = Math.hypot(dx, dy, dz);
    const k = d > 0.01 ? 1 / d : 0;
    const side = (dx * E.r.x + dy * E.r.y + dz * E.r.z) * k;
    const front = (dx * E.f.x + dy * E.f.y + dz * E.f.z) * k;
    const near = s.ref / Math.max(s.ref, d);
    const edge = clamp((s.range - d) / (s.range * 0.45));
    const reach = Math.pow(near, 0.88) * edge * edge * (3 - 2 * edge);
    const back = Math.min(0, front);
    const occ = s.occ;
    let hz = OPEN / (1 + Math.pow(d / 30, 1.5));
    hz *= 1 + 0.55 * back * (d / (d + 1));
    if (occ > 0) hz = Math.min(hz, OPEN * Math.pow(640 / OPEN, occ));
    if (s.lid) hz = Math.min(hz, s.lid);
    _t.d = d;
    _t.gain = vol * Math.max(s.least, reach * (1 + 0.14 * back) * (1 - 0.52 * occ));
    _t.pan = clamp(side * 0.92 * (d / (d + 0.9)), -1, 1);
    _t.hz = Math.max(s.least ? 2400 : 180, hz);
    _t.send = vol * s.wet * Math.pow(reach, 0.62) * edge * (1 - 0.25 * occ);
    this.set(s, _t, snap);
    return _t.gain;
  }
  set(s, v, snap) {
    const t = Math.max(this.ctx.currentTime, s.stolen || 0);
    const n = s.now;
    ease(s.g.gain, n, 'gain', v.gain, t, snap, 0.05);
    if (s.pan.pan) ease(s.pan.pan, n, 'pan', v.pan, t, snap, 0, 0.02);
    ease(s.lp.frequency, n, 'hz', v.hz, t, snap, 0.06);
    if (s.send) ease(s.send.gain, n, 'send', v.send, t, snap, 0.08);
  }
  /** Once a frame: follow the listener, notice walls, return finished strips. */
  update() {
    const now = this.ctx.currentTime;
    const E = this.ears;
    this.turn++;
    for (let i = 0; i < this.all.length; i++) {
      const s = this.all[i];
      if (s.free) continue;
      if (now > s.until) {
        s.free = true;
        s.src = null;
        s.onLost = null;
        continue;
      }
      if (s.kind === 'ui' || s.kind === 'own' || !s.placed) continue;
      if (s.follow) whereIs(s.follow, s.pos);
      if ((this.turn + i) % 14 === 0 && E.rays < 5) s.want = E.hidden(s.pos) * s.walls;
      if (s.occ !== s.want) s.occ += clamp(s.want - s.occ, -0.12, 0.12);
      s.audible = this.place(s, s.vol, false);
    }
  }
  /** Get a borrowed strip ready for a new tenant. */
  fit(s, o) {
    s.free = false;
    s.name = o.name;
    s.from = this.ctx.currentTime;
    s.until = o.until;
    s.worth = o.worth;
    s.vol = o.vol;
    s.ref = o.ref || 3;
    s.range = o.range || 40;
    s.wet = o.wet ?? 1;
    s.walls = o.walls ?? 1;
    s.follow = o.follow || null;
    s.lid = o.lid || 0;
    s.least = o.least || 0; // never fainter than this, wherever it is: somebody with something to say
    s.loop = !!o.loop;
    s.src = null;
    s.onLost = null;
    s.placed = !!o.pos;
    s.occ = s.want = 0;
    if (o.pos) {
      whereIs(o.pos, s.pos);
      s.occ = s.want = this.ears.rays < 24 ? this.ears.hidden(s.pos) * s.walls : 0;
      s.audible = this.place(s, s.vol, true);
    } else {
      _t.gain = s.vol;
      _t.pan = o.pan || 0;
      _t.hz = OPEN;
      _t.send = s.vol * s.wet;
      this.set(s, _t, true);
      s.audible = s.vol;
    }
    return s;
  }
}

/** Stop a source, if it was ever started. */
export function quiet(src, t) {
  try {
    src.stop(t);
  } catch {
    /* it had already finished */
  }
}
export function hold(p, t) {
  if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t);
  else {
    const v = p.value;
    p.cancelScheduledValues(t);
    p.setValueAtTime(v, t);
  }
}
/** Move a parameter only when the ear could tell. */
function ease(p, now, key, v, t, snap, rel, abs = 0.0004) {
  const was = now[key];
  if (snap) {
    p.cancelScheduledValues(t);
    p.setValueAtTime(v, t);
  } else {
    if (Math.abs(v - was) <= Math.max(abs, Math.abs(was) * rel)) return;
    p.setTargetAtTime(v, t, 0.03);
  }
  now[key] = v;
}
