// Vergers fight the way they were drilled: in a line, on the word. "Present", and some of them raise their ringers; then
// they fire one after another down the line, lower, step up a pace, and the others take their turn. The rhythm never
// changes, which is their strength and what a player learns to use.
import { angleDelta, clamp } from '../../core/util.js';
import { PRIO } from './voice.js';
import { rnd } from './job.js';

const APART = 1.85;
const RIPPLE = 0.19; // seconds between one gun and the next
const BACK = 1.5; // between ranks

export class Line {
  constructor(M, b) {
    this.M = M;
    this.b = b;
    this.men = [];
    this.word = 'form';
    this.t = 0;
    this.slots = new Map(); // man -> where he stands
    this.up = []; // who shoots in this volley, in order
    this.yaw = 0;
    this.placed = false;
    this.deep = false; // two ranks, the front one kneeling
    this.volleys = 0;
    this.lost = 0;
    this.stale = true;
    this.tryAt = 0; // when to look for room again
  }
  /** Twice a second: everyone who belongs in the line. Newcomers fall in at the ends; nobody else has to move for them. */
  muster(l, b) {
    this.b = b;
    for (const e of this.men.slice()) if (!l.includes(e)) this.drop(e);
    for (const e of l) {
      if (this.men.includes(e)) continue;
      this.men.push(e);
      if (!this.placed) this.stale = true;
      else if (this.word === 'rest' || this.word === 'form') this._join(e);
    }
  }
  /** One gone. The rest stay where they are: a gap is less trouble than a drill in the middle of a fight. */
  drop(e) {
    const i = this.men.indexOf(e);
    if (i < 0) return;
    this.men.splice(i, 1);
    this.slots.delete(e);
    this.up = this.up.filter((x) => x !== e);
    if (this.men.length < 2) this.placed = false;
  }
  _join(e) {
    const nav = this.M.L.nav;
    const sx = Math.cos(this.yaw);
    const sz = -Math.sin(this.yaw);
    let lo = null;
    let hi = null;
    for (const s of this.slots.values()) {
      const k = s.x * sx + s.z * sz;
      if (!lo || k < lo.k) lo = { s, k };
      if (!hi || k > hi.k) hi = { s, k };
    }
    if (!lo) return void (this.stale = true);
    const ends = [
      [lo.s, -APART],
      [hi.s, APART],
    ].sort((p, q) => e.distTo(p[0]) - e.distTo(q[0]));
    for (const [s, k] of ends) {
      const n = nav.node(s.x + sx * k, s.y, s.z + sz * k, 0.7);
      if (n && nav.straight(nav.node(s.x, s.y, s.z, 0.7), n)) return void this.slots.set(e, { x: n.x, y: n.y, z: n.z, low: !s.low });
    }
  }
  get on() {
    return this.placed && this.men.length >= 2;
  }
  slot(e) {
    return this.on ? this.slots.get(e) || null : null;
  }
  kneels(e) {
    const s = this.slots.get(e);
    return !!s && s.low && this.word !== 'form' && this.word !== 'step';
  }
  shoots(e) {
    return this.word === 'present' && this.up.includes(e);
  }
  /** Has the ripple reached him? */
  fires(e) {
    const i = this.up.indexOf(e);
    return i < 0 || this.word === 'rest' || (this.word === 'fire' && this.t >= i * RIPPLE);
  }
  get presentFor() {
    return 0.72 * this.M.skill.windup;
  }

  update(dt) {
    if (this.men.length < 2) return;
    const M = this.M;
    const b = this.b;
    this.t += dt;
    const gone = b.ago(M.time);
    this.lost = gone > 0.6 ? this.lost + dt : 0;
    const c = this._centre();
    const off = Math.abs(angleDelta(this.yaw, Math.atan2(-(b.pos.x - c.x), -(b.pos.z - c.z))));
    const d = Math.hypot(b.pos.x - c.x, b.pos.z - c.z);
    if (this.stale || !this.placed || (this.word === 'rest' && (off > 0.8 || this.lost > 2.2 || d > 25))) {
      if (M.time > this.tryAt && M.think()) this._place(c, d);
      return;
    }
    switch (this.word) {
      case 'form':
      case 'step': {
        let there = 0;
        for (const e of this.men) if (e.distTo(this.slots.get(e) || e.pos) < 0.7) there++;
        // two who are ready may as well start; the rest will be along
        if (there >= Math.max(2, this.men.length * 0.45) || this.t > (this.word === 'form' ? 3.5 : 2.2)) this._say('rest', 0.7);
        break;
      }
      case 'rest':
        if (this.t > 1.05 * M.skill.rest && this.lost < 1) this._present();
        break;
      case 'present':
        if (this.t >= this.presentFor + 0.12) this._say('fire');
        break;
      case 'fire':
        if (this.t < this.up.length * RIPPLE + 0.35) break;
        this._say('rest');
        for (const e of this.up) M.done(e, 0.5);
        this.up = [];
        if (d > 11) this._step();
        break;
      default:
    }
  }
  _say(word, t = 0) {
    this.word = word;
    this.t = t;
  }
  _centre() {
    let x = 0;
    let y = 0;
    let z = 0;
    for (const e of this.men) {
      x += e.pos.x;
      y += e.pos.y;
      z += e.pos.z;
    }
    const n = this.men.length;
    return { x: x / n, y: y / n, z: z / n };
  }

  _present() {
    const M = this.M;
    const able = this.men.filter((e) => e.clear && !e.stunned && !e.token && e.distTo(this.slots.get(e) || e.pos) < 1.2);
    if (!able.length) {
      this.t = 0.4;
      return;
    }
    // the half that did not shoot last time goes first, in the order they stand
    able.sort((p, q) => (p.lastVolley || 0) - (q.lastVolley || 0));
    this.up = [];
    for (const e of able) {
      if (!M.take(e, 'gun', 1)) break; // a volley may be one gun stronger: it is the easiest attack there is to see coming
      e.lastVolley = this.volleys + 1;
      this.up.push(e);
    }
    if (!this.up.length) {
      this.t = 0.8;
      return;
    }
    const sx = Math.cos(this.yaw);
    const sz = -Math.sin(this.yaw);
    this.up.sort((p, q) => p.pos.x * sx + p.pos.z * sz - (q.pos.x * sx + q.pos.z * sz));
    this.volleys++;
    this._say('present');
    const head = this.up[0];
    head.sound('verger_present', { range: 40 });
    if (this.volleys % 3 === 1) M.voice.say(head, 'present', PRIO.order);
    M.note?.('volley', head, this.up.length);
  }

  /** Everybody one pace closer. */
  _step() {
    const nav = this.M.L.nav;
    const dx = -Math.sin(this.yaw) * 1.9;
    const dz = -Math.cos(this.yaw) * 1.9;
    let ok = 0;
    const to = new Map();
    for (const e of this.men) {
      const s = this.slots.get(e);
      const n = s && nav?.node(s.x + dx, s.y, s.z + dz, 0.6);
      if (n) ok++;
      to.set(e, n ? { x: n.x, y: n.y, z: n.z, low: s.low } : s);
    }
    if (ok < this.men.length * 0.6) return;
    this.slots = to;
    this._say('step');
  }

  /** Find a stretch of floor where most of the line can stand and see. */
  _place(c, d) {
    const M = this.M;
    const b = this.b;
    const nav = M.L.nav;
    if (!nav) return;
    const n = this.men.length;
    this.deep = n > 4;
    const files = this.deep ? Math.ceil(n / 2) : n;
    const at = Math.atan2(c.x - b.pos.x, c.z - b.pos.z);
    const want = clamp(this.lost > 2 ? d - 5 : d, 7.5, 18);
    let best = null;
    let bs = -1e9;
    for (const da of [0, 0.4, -0.4, 0.8, -0.8])
      for (const dr of [0, 3, -3]) {
        const a = at + da;
        const r = Math.max(6.5, want + dr);
        const o = this._try(b, a, r, files, n);
        if (!o) continue;
        const s = o.ok * 3 - Math.hypot(o.x - c.x, o.z - c.z) * 0.35 - Math.abs(da);
        if (s > bs) {
          bs = s;
          best = o;
        }
      }
    this.t = 0;
    if (!best || best.ok < Math.max(2, n * 0.55)) {
      this.placed = false; // no room to be a line: they fight as individuals until there is
      this.slots.clear();
      this.stale = true;
      this.tryAt = M.time + 0.9;
      return;
    }
    this.yaw = best.yaw;
    this._assign(best.slots);
    this.placed = true;
    this.stale = false;
    this.lost = 0;
    this._say('form');
    M.note?.('line', this.men[0], this.men.length);
  }
  _try(b, a, r, files, n) {
    const M = this.M;
    const nav = M.L.nav;
    const x = b.pos.x + Math.sin(a) * r;
    const z = b.pos.z + Math.cos(a) * r;
    const y = this.men[0].pos.y;
    const mid = nav.node(x, y, z, 1.5);
    const me = nav.node(this.men[0].pos.x, y, this.men[0].pos.z, 2);
    if (!mid || !me || mid.c !== me.c) return null;
    const yaw = Math.atan2(-(b.pos.x - x), -(b.pos.z - z));
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);
    const slots = [];
    let ok = 0;
    for (let i = 0; i < n; i++) {
      const rank = i < files ? 0 : 1;
      const k = (rank ? i - files + 0.5 : i) - (files - 1) / 2;
      const px = x + rx * k * APART + Math.sin(yaw) * rank * BACK;
      const pz = z + rz * k * APART + Math.cos(yaw) * rank * BACK;
      const s = nav.node(px, mid.y, pz, 0.7);
      if (!s || s.c !== me.c || slots.some((q) => q && Math.hypot(q.x - s.x, q.z - s.z) < 0.9)) {
        slots.push(null);
        continue;
      }
      const see = M.shotLine(s.x, s.y + 1.3, s.z, b.eye.x, b.eye.y - 0.2, b.eye.z);
      if (see) ok++;
      slots.push({ x: s.x, y: s.y, z: s.z, low: this.deep ? !rank : i % 2 === 1, k });
    }
    return { x, z, yaw, slots: slots.filter(Boolean), ok };
  }
  /** Nobody crosses anybody: leftmost man takes the leftmost place. */
  _assign(list) {
    const sx = Math.cos(this.yaw);
    const sz = -Math.sin(this.yaw);
    const by = (p) => p.x * sx + p.z * sz;
    const men = this.men.slice().sort((p, q) => by(p.pos) - by(q.pos));
    const slots = list.slice().sort((p, q) => by(p) - by(q));
    this.slots.clear();
    men.forEach((e, i) => {
      const s = slots[Math.min(i, slots.length - 1)];
      if (s && i < slots.length) this.slots.set(e, s);
    });
    this.wait = rnd(0, 0.3);
  }
}
