// The four coupler heads. Each holds the two halves of the station in time with each other by way of one red cap, and each
// keeps its cap in a different way:
//   clamps    under a lid with four clamps on it: knock those off first
//   tunnel    at the end of a wind trunk with two fans turning in it: in, shoot the cap, and out through where it was
//   hammer    on the inner side of the drum, over a slot with three felt hammers sweeping through it
//   shutters  behind swell shutters that open on the beat
// On the loyal road the same four have to be kept: bombers come with soft weights, and eight of those will stop a coupler.
import * as THREE from 'three';
import { clamp, damp, lerp, smooth } from '../../../core/util.js';
import { K, LAMP } from '../leg.js';
import { Piece } from './base.js';

const V = new THREE.Vector3();
const W = new THREE.Vector3();
const AT = 1500; // how far into the piece the head stands
const TUBE = 26;
const LONG = 330;
const LIMIT = 8; // weights a coupler can carry

export class Coupler extends Piece {
  static plan(o, leg) {
    const up = leg.couplers.length % 2 ? -1 : 1;
    const guard = o.path === 'loyal' && !o.dissent;
    const slot = up * 209;
    const low = up * 150;
    const how = o.how || 'clamps';
    const path = guard
      ? [
          [0, up * 190, 0.2],
          [0, up * 300, 0.5],
          [0, slot, AT / 2080],
          [0, up * 110, 1],
        ]
      : {
          clamps: [
            [0, up * 200, 0.2],
            [0, up * 312, 0.52],
            [0, slot, AT / 2080],
            [0, up * 120, 1],
          ],
          tunnel: [
            [0, up * 240, 0.2],
            [0, up * 326, 0.42],
            [0, up * 326, 0.79],
            [0, up * 230, 1],
          ],
          hammer: [
            [0, up * 160, 0.2],
            [0, slot - up * 8, 0.5],
            [0, slot - up * 8, 0.8],
            [0, up * 120, 1],
          ],
          shutters: [
            [0, low, 0.2],
            [0, up * 306, 0.5],
            [0, slot, AT / 2080],
            [0, up * 110, 1],
          ],
        }[how];
    return { len: 2080, path, w: how === 'tunnel' && !guard ? 20 : 34, couplers: [{ at: AT, up }], up, how, guard };
  }
  furnish() {
    const { leg, p, F } = this;
    this.up = p.up;
    this.zc = p.z0 - AT;
    this.y = p.up * 326;
    this.ref = leg.gap.couplers.find((c) => Math.abs(c.z - this.zc) < 1);
    this.drum = leg.box([0, this.y, this.zc], [84, 56, 58], 'drum');
    this.n = leg.plan.pieces.filter((q) => q.type === Coupler).indexOf(p);
    this.state = 'whole';
    this.part = 0;
    this.kind = 0; // how much kinder this one has become
    this.t = 0;
    const g = leg.geo;
    this.face = this.zc + 70;
    this.collar = F.herds.add('collar', { x: 0, y: this.y, z: this.face, leg, far: 2600 });
    const inner = p.how === 'hammer';
    this.cap = F.herds.add('cap', {
      x: 0,
      y: inner ? this.up * 262 : this.y,
      z: inner ? this.zc : this.face,
      pitch: inner ? (this.up * Math.PI) / 2 : 0,
      leg,
      far: 2600,
    });
    this.target = {
      pos: new THREE.Vector3(this.cap.x, this.cap.y - (inner ? this.up * 6 : 0), this.cap.z + (inner ? 0 : 6)), r: 10.5, hp: p.how === 'tunnel' ? 16 : 10, max: 10, on: false, kind: 'cap', range: 1000,
      hit: (dmg, at) => this._cap(dmg, at),
    }; // prettier-ignore
    this[`_${p.how}`]?.(leg, g);
    if (!p.guard && p.how === 'tunnel') this._trunk(leg, g);
    this.mutes = [];
  }
  // ---- the four ways ------------------------------------------------------------------------------------------------
  _clamps(leg) {
    const { F } = this;
    this.lid = F.herds.add('lid', { x: 0, y: this.y, z: this.face + 13, leg, far: 2600 });
    this.clamps = [0, 1, 2, 3].map((i) => {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      const it = F.herds.add('clamp', {
        x: Math.cos(a) * 25,
        y: this.y + Math.sin(a) * 25,
        z: this.face + 12,
        roll: a + Math.PI / 2,
        leg,
        far: 2600,
        s: 1.1,
      });
      const t = { pos: new THREE.Vector3(it.x, it.y, it.z + 5), r: 8.6, hp: 3, on: false, kind: 'clamp', range: 1000, it, v: null };
      t.hit = (dmg, at) => this._clamp(t, dmg, at);
      return t;
    });
  }
  _shutters(leg) {
    const { F } = this;
    const z = (this.vz = this.face + 24);
    this.box = F.herds.add('louvres', { x: 0, y: this.y, z, leg, far: 2600 });
    this.vanes = [0, 1, 2, 3, 4].map((i) => F.herds.add('vane', { x: 0, y: this.y + (i - 2) * 10, z, leg, far: 2600 }));
    this.shut = leg.box([0, this.y, z], [24, 26, 1.2], 'vanes');
    this.open = 0;
  }
  _hammer(leg, g) {
    const { F } = this;
    const y = this.up * 238;
    this.axle = [78, y, this.zc + 6];
    g.paint(K.brass, 0, leg.rng(), 0).rod([78, this.up * 160, this.zc + 6], [78, this.up * 285, this.zc + 6], 5, { seg: 10 });
    leg.box([78, this.up * 215, this.zc + 6], [5, 62, 5], 'axle');
    this.arms = [0, 1, 2].map(() => F.herds.add('sweep', { x: 78, y, z: this.zc + 6, leg, far: 2600, pitch: this.up > 0 ? 0 : Math.PI }));
    this.a = 0;
    this.heads = this.arms.map(() => leg.box([0, y, this.zc], [15, 18, 15], 'felt hammer', 110));
    for (const h of this.heads) {
      leg.solids.remove(h);
      leg.solids._file(h, this.zc + 130, this.zc - 130);
    }
  }
  _tunnel() {}
  _trunk(leg, g) {
    const { F } = this;
    const y = this.y;
    const z0 = (this.mouth = this.face + LONG);
    const seg = 24;
    g.paint(K.pipe, 0, 0.3, 0).lathe(
      [0, y, this.face - 4],
      [0, 0, 1],
      [
        [TUBE + 3.4, 0],
        [TUBE + 3.4, LONG - 14],
        [TUBE + 9, LONG],
        [TUBE + 9, LONG + 3],
        [TUBE + 0.4, LONG + 3],
      ],
      { seg },
    );
    // the inside, seen from inside: turned the other way about
    g.paint(K.dark, 0, 0.6, 0).lathe(
      [0, y, z0 - 1],
      [0, 0, -1],
      [
        [TUBE, LONG],
        [TUBE, 0],
      ].map(([r, h]) => [r, h]),
      { seg },
    );
    for (let i = 0; i < 11; i++) {
      const z = this.face + 14 + i * 30;
      g.paint(K.brass, 0, 0.4, 0);
      for (let j = 0; j < 12; j++) {
        const [a, b] = [(j * Math.PI) / 6, ((j + 1) * Math.PI) / 6];
        g.rod([Math.cos(a) * (TUBE - 0.4), y + Math.sin(a) * (TUBE - 0.4), z], [Math.cos(b) * (TUBE - 0.4), y + Math.sin(b) * (TUBE - 0.4), z], 0.9, {
          seg: 4,
          caps: false,
        });
        if (j % 2) leg.lamp([Math.cos(a) * (TUBE - 1.6), y + Math.sin(a) * (TUBE - 1.6), z], i % 2 ? LAMP.CREAM : LAMP.AMBER, 4, 1.4);
      }
    }
    g.paint(K.dark, 0, 0.2, 0);
    for (const zz of [this.face + 60, z0 - 40])
      for (const a of [-1, 1])
        for (const b of [-1, 1]) g.rod([a * 20, y + b * 20, zz], [a * (leg.width / 2 + 6), y + b * 60, zz], 1.4, { seg: 4, caps: false });
    const inside = (x, yy) => TUBE - Math.hypot(x, yy - y);
    leg.solids.shape({ z0: z0, z1: this.face, kind: 'trunk', sdf: (x, yy, z) => {
      const d = inside(x, yy);
      const dz = Math.max(z - z0, this.face - z);
      const wall = d > 0 ? d : Math.max(0.01, -d - 5) * (-d > 5 ? 1 : -1); // 5 m of wall
      return dz > 0 ? Math.hypot(dz, Math.max(0, Math.min(Math.abs(wall), 60))) : d > 0 ? d : wall;
    } }); // prettier-ignore
    // a brass bell for a mouth, so that it takes you in instead of knocking your teeth out
    g.paint(K.brass, 0, 0.5, 0).lathe([0, y, z0], [0, 0, 1], BELL.map(([h, r]) => [r, h]).reverse(), { seg: 32 });
    g.paint(K.trim, 0, 0.4, 0).lathe([0, y, z0], [0, 0, 1], [...BELL.map(([h, r]) => [r + 3, h]), [BELL.at(-1)[1] + 3, 79], [BELL.at(-1)[1], 79]], { seg: 32 }); // prettier-ignore
    for (let i = 0; i < 20; i++) {
      const t = (i / 20) * Math.PI * 2;
      leg.lamp([Math.cos(t) * 76, y + Math.sin(t) * 76, z0 + 81], i % 2 ? LAMP.RED : LAMP.CREAM, 13, 3.4);
    }
    leg.solids.shape({ z0: z0 + 80, z1: z0, kind: 'bell', sdf: (x, yy, z) => {
      const h = clamp(z - z0, 0, 76);
      let i = 1;
      while (i < BELL.length - 1 && BELL[i][0] < h) i++;
      const [p, q] = [BELL[i - 1], BELL[i]];
      const slope = (q[1] - p[1]) / (q[0] - p[0]);
      const d = (p[1] + (h - p[0]) * slope - Math.hypot(x, yy - y)) / Math.hypot(1, slope);
      const wall = d > 0 ? d : d < -4 ? -d - 4 : -0.1;
      return Math.hypot(Math.max(0, z - z0 - 78, z0 - z), Math.max(wall, 0)) || wall;
    } }); // prettier-ignore
    // the fans are only lath: fly into one and it costs you, and it
    this.fans = [z0 - 24, z0 - 150].map((z, i) => {
      const it = F.herds.add('fan', { x: 0, y, z, leg, far: 2600, roll: i });
      const near = (x, yy) => {
        const r = Math.hypot(x, yy - y);
        let t = (Math.atan2(yy - y, x) - it.roll) % ((Math.PI * 2) / 3);
        if (t < 0) t += (Math.PI * 2) / 3;
        t = Math.min(t, (Math.PI * 2) / 3 - t); // from the middle of the nearest blade
        return r < 5 ? 0 : r * Math.sin(clamp(t - 0.34, 0, 1.2));
      };
      return { it, near, w: i ? -0.55 : 0.75, was: 0 };
    });
  }
  // ---- coming in ----------------------------------------------------------------------------------------------------
  enter(first) {
    const { F, p } = this;
    this.t = 0;
    if (!first) this.kind++;
    if (this.state !== 'whole') return;
    if (p.guard) this._guard(first);
    else {
      if (this.clamps) for (const c of this.clamps) if (c.hp > 0) this._arm(c, true);
      this._arm(this.target, this._bare);
      this.target.hp = Math.min(this.target.hp, this.target.max - Math.min(6, this.kind * 2));
      if (first) F.event('approach', { n: F.stats.couplers, how: p.how });
      if (F.o.lesson && first) F.hint(LESSON[p.how], 6);
      for (let i = 0; i < (p.foes ?? (this.n ? 2 : 0)); i++) if (first) F.foes.spawn('verger', { a: -170 - i * 60 });
    }
  }
  /** Is there nothing over the cap? */
  get _bare() {
    return !this.clamps || this.clamps.every((c) => c.hp <= 0);
  }
  _arm(t, on) {
    const l = this.F.targets;
    const i = l.indexOf(t);
    t.on = on;
    if (on && i < 0) l.push(t);
    if (!on && i >= 0) l.splice(i, 1);
  }
  get done() {
    return this.state !== 'whole';
  }
  get missed() {
    return this.zc - 330;
  }
  leave() {
    for (const c of this.clamps || []) this._arm(c, false);
    this._arm(this.target, false);
  }
  update(dt) {
    const { F } = this;
    this.t += dt;
    this.cap.flash = damp(this.cap.flash, 0, 10, dt);
    if (this.clamps) this._lid(dt);
    if (this.vanes) this._beat(dt);
    if (this.arms) this._sweep(dt);
    if (this.fans) for (const f of this.fans) f.it.roll += f.w * dt * (this.state === 'whole' ? 1 - Math.min(0.4, this.kind * 0.12) : 0.2);
    if (this.p.guard) this._watch(dt);
    else if (!F.busy) this._touch();
    if (this.state === 'going') this._come_apart(dt);
  }
  _lid(dt) {
    for (const c of this.clamps) {
      c.it.flash = damp(c.it.flash, 0, 10, dt);
      if (!c.v) continue;
      c.v.y -= 30 * dt;
      c.it.x += c.v.x * dt;
      c.it.y += c.v.y * dt;
      c.it.z += c.v.z * dt;
      c.it.roll += c.w * dt;
      c.it.pitch += c.w * 0.7 * dt;
      if (c.it.y < this.y - 700) c.it.on = false;
    }
    if (this.fallen === undefined) return;
    this.fallen += dt;
    this.lid.y -= this.fallen * 34 * dt;
    this.lid.z += 22 * dt;
    this.lid.pitch += 1.1 * dt;
    if (this.fallen > 6) this.lid.on = false;
  }
  _clamp(c, dmg, at) {
    const { F } = this;
    c.hp -= dmg;
    c.it.flash = 1;
    F.snd.at('bell_plate', c.pos, { vol: 0.9, rate: 0.9 + 0.1 * (3 - c.hp) });
    if (c.hp > 0) return;
    this._arm(c, false);
    c.v = new THREE.Vector3((c.it.x - 0) * 1.2, 14 + Math.random() * 14, 30 + Math.random() * 26);
    c.w = (Math.random() - 0.5) * 7;
    F.fx.boom(at, 13);
    F.snd.at('clamp_release', c.pos, { vol: 1 });
    F.snd.at('metal_crash', c.pos, { vol: 0.8 });
    F.score(5);
    const n = this.clamps.filter((q) => q.hp > 0).length;
    F.event('clamp', { left: n });
    if (!n) {
      this.fallen = 0;
      F.snd.at('hatch', this.target.pos, { vol: 1.2, rate: 0.6 });
      this._arm(this.target, true);
    }
  }
  /** Swell shutters: shut, then wide for a bar of the music, then shut. Felt more than seen: they knock on the beat. */
  _beat(dt) {
    const { F } = this;
    const m = F.G.music?.beat;
    const beat = m?.bpm ? m.n + m.phase : F.time * 2;
    const c = (((beat % 8) + 8) % 8) / 8; // eight beats round
    const wide = this.state === 'whole' ? (c > 0.42 - Math.min(0.2, this.kind * 0.06) && c < 0.86 ? 1 : 0) : 1;
    if (wide !== this.wide && this.state === 'whole' && F.boat.pos.z - this.zc < 1500)
      F.snd.at(wide ? 'shutter_small' : 'shutter_big', this.target.pos, { vol: 1, rate: wide ? 0.7 : 1.3 });
    this.wide = wide;
    this.open = damp(this.open, wide, 11, dt);
    for (const v of this.vanes) v.pitch = -this.open * 1.42;
    this.shut.on = this.open < 0.5;
    if (!this.p.guard) this.target.on = this.target.hp > 0 && this.state === 'whole' && this.open > 0.35;
  }
  _sweep(dt) {
    this.a += dt * (this.state === 'whole' ? 1.05 - Math.min(0.4, this.kind * 0.1) : 0.15);
    this.arms.forEach((it, i) => {
      const a = this.a + (i * Math.PI * 2) / 3;
      it.yaw = a;
      const h = this.heads[i];
      h.c[0] = this.axle[0] + Math.cos(a) * 88;
      h.c[2] = this.axle[2] - Math.sin(a) * 88 * (this.up > 0 ? 1 : 1);
      h.c[1] = this.axle[1] + this.up * 1;
    });
  }
  /** Flown into: a blade of a fan, or the cap itself. A bow made of bronze is good for something. */
  _touch() {
    const { F } = this;
    const { boat } = F;
    for (const f of this.fans || []) {
      if (
        f.it.on &&
        f.was > f.it.z &&
        boat.pos.z <= f.it.z &&
        Math.hypot(boat.pos.x, boat.pos.y - this.y) < TUBE &&
        f.near(boat.pos.x, boat.pos.y) < 1.8
      ) {
        f.it.on = false;
        F.clip(boat.pos, 0.16);
        F.debris.burst(boat.pos, 5, 40, 0.35, V.copy(boat.vel).multiplyScalar(0.8));
      }
      f.was = boat.pos.z;
    }
    if (this.state !== 'whole' || !this.target.on) return;
    if (
      boat.pos.distanceTo(this.target.pos) > 14 &&
      !(this.fans && boat.pos.z < this.face + 14 && Math.hypot(boat.pos.x, boat.pos.y - this.y) < TUBE)
    )
      return;
    F.clip(boat.pos, 0.3);
    this._go();
  }
  _cap(dmg, at) {
    const { F } = this;
    if (this.state !== 'whole') return;
    this.target.hp -= dmg;
    this.cap.flash = 1;
    F.snd.at('bell_plate', at, { vol: 1, rate: 1.2 + 0.08 * (this.target.max - this.target.hp) });
    if (this.target.hp <= 0) this._go();
  }
  // ---- the end of one -----------------------------------------------------------------------------------------------
  _go(lost) {
    const { F } = this;
    this.state = 'going';
    this.lost = !!lost;
    this.part = 0;
    this._arm(this.target, false);
    this.cap.on = false;
    this.drum.on = false;
    if (this.shut) this.shut.on = false;
    const p = V.copy(this.target.pos);
    F.fx.boom(p, 46);
    F.fx.boom(W.copy(p).add(TINY.set(18, 10, -12)), 34);
    F.debris.burst(p, 12, 70, 1.5);
    F.snd.at('coupler_break', p, { vol: 1.3, range: 4000, ref: 160 });
    F.freeze(0.07);
    F.slow(0.35, 0.55);
    F.flash(0.05);
    F.eye.shake(1);
    if (lost) {
      F.stats.lost++;
      F.event('lost', { n: F.stats.lost, how: this.p.how });
    } else {
      F.stats.couplers++;
      F.score(100);
      F.event('coupler', { n: F.stats.couplers, how: this.p.how });
    }
    // after two of them there is not enough left to run the trams on
    if (!this.p.guard && F.stats.couplers === 2) F.dim();
  }
  _come_apart(dt) {
    const { F } = this;
    this.part = Math.min(1, this.part + dt / 3.4);
    this.ref?.part(Math.max(0.03, this.part));
    if (this.part < 0.75 && Math.random() < dt * 7) {
      V.set((Math.random() - 0.5) * 420 * this.part, this.y - this.up * Math.random() * 90 * this.part, this.zc + (Math.random() - 0.5) * 60);
      F.fx.boom(V, 14 + Math.random() * 18);
      if (Math.random() < 0.5) F.debris.burst(V, 2, 30, 1.2);
      F.snd.at('explosion_far', V, { vol: 0.9 });
    }
    if (this.part > 0.02) this.collar.on = false;
    if (this.box) this.box.on = this.collar.on;
    if (this.lid) this.lid.on = this.lid.on && this.part < 0.05;
    for (const i of [...(this.vanes || []), ...(this.arms || [])]) i.on = this.part < 0.04;
    if (this.heads) for (const h of this.heads) h.on = false;
    for (const m of this.mutes) m.on = false;
    if (this.part >= 1) this.state = 'gone';
  }
  // ---- loyal --------------------------------------------------------------------------------------------------------
  _guard(first) {
    const { F } = this;
    if (!first && this.sent) return;
    this.sent = 0;
    this.home = 0;
    this.want = [2, 3, 3, 4][Math.min(3, F.stats.kept + F.stats.lost)] - (F.diff === 0 ? 1 : 0) + (F.diff > 1 ? 1 : 0);
    this.next = 0.5;
    this.weight = 0;
    F.event('guard', { n: F.stats.kept + F.stats.lost, want: this.want });
    if (F.o.lesson) F.hint('Hold {aim} on a bomber until the rings close, then let go.', 7);
    const moths = Math.min(6, 2 * (F.stats.kept + F.stats.lost));
    for (let i = 0; i < moths; i++) F.foes.spawn('moth', { how: 'swoop', a: 1100 + i * 70, ox: (i % 3) * 20 - 20 });
  }
  _watch(dt) {
    const { F } = this;
    if (this.state !== 'whole') return;
    this.next -= dt;
    if (this.sent < this.want && this.next <= 0) {
      const s = this.sent % 2 ? 1 : -1;
      const slow = 1 - Math.min(0.35, this.kind * 0.05);
      this.next = 7 / slow;
      const from = new THREE.Vector3(s * 230, this.y * 0.55 + s * 40, this.zc - 560 - 90 * this.sent);
      const to = new THREE.Vector3(s * (24 + 14 * this.sent), this.y + (this.sent % 3) * 12 - 8, this.zc + 128);
      F.foes.spawn('bomber', {
        from, to, speed: 66 * slow, hp: F.diff === 0 ? 10 : 15,
        onDrop: (f) => this._stick(f),
        onDown: () => {
          this.home++;
        },
      }); // prettier-ignore
      this.sent++;
      F.event('bomber', { n: this.sent });
    }
    const out = F.foes.list.filter((f) => f.kind === 'bomber' && f.st === 'run').length;
    F.G.hud.boss?.('Coupler', 1 - this.weight / LIMIT);
    if (this.weight >= LIMIT) {
      F.G.hud.boss?.(null);
      return this._go(true);
    }
    if (this.sent >= this.want && !out && this.next < 6) {
      this.state = 'kept';
      F.stats.kept++;
      F.G.hud.boss?.(null);
      F.score(100);
      F.snd.one('goal_done');
      F.event('kept', { n: F.stats.kept });
    }
  }
  _stick(f) {
    const { F } = this;
    const a = this.weight * 2.4;
    this.weight++;
    const it = F.herds.add('mute', {
      x: Math.cos(a) * 21,
      y: this.y + Math.sin(a) * 19,
      z: this.face + 5,
      pitch: Math.PI / 2,
      roll: a,
      leg: this.leg,
      far: 2600,
      s: 1.2,
    });
    this.mutes.push(it);
    F.fx.puff(V.set(it.x, it.y, it.z + 6), W.set(0, 0, 12), { size: 8, grow: 16, life: 1.6, k: 0.5, c: FELT });
    F.snd.at('impact_felt', it, { vol: 1.4, rate: 0.5 });
    F.event('muffled', { weight: this.weight, limit: LIMIT });
    void f;
  }
  // ---- help ---------------------------------------------------------------------------------------------------------
  goal() {
    if (this.state !== 'whole' || (this.p.how === 'tunnel' && !this.p.guard && this.F.boat.pos.z < this.mouth + 40)) return null;
    if (this.p.guard) {
      const f = this._bomber();
      return f ? { pos: f.pos, label: 'Bomber', kind: 'fight' } : { pos: this.target.pos, label: 'Coupler', kind: 'goal' };
    }
    const c = this._bare ? this.target : this._nearest();
    return { pos: c.pos, label: this._bare ? 'Red cap' : 'Clamp', kind: 'goal' };
  }
  _nearest() {
    let best = null;
    for (const c of this.clamps) if (c.hp > 0 && (!best || c.pos.x * c.pos.x + c.pos.y > best.pos.x * best.pos.x + best.pos.y)) best = c;
    return best || this.target;
  }
  _bomber() {
    let best = null;
    let d = 1e9;
    for (const f of this.F.foes.list) {
      if (f.kind !== 'bomber' || f.st !== 'run') continue;
      const q = f.pos.distanceTo(f.to) + (f.load < 4 ? -300 : 0);
      if (q < d) {
        d = q;
        best = f;
      }
    }
    return best;
  }
  pilot(P) {
    const { F } = this;
    const { boat } = F;
    const left = boat.pos.z - this.zc;
    P.blind = false;
    if (this.state !== 'whole' || left < 60) return;
    if (this.p.guard) {
      const f = this._bomber();
      if (!f || f.pos.z > boat.pos.z - 60) return;
      P.c.brake = left < 700;
      F.shots.best === f ? P.shootAt(f, F.shots.leadPos, { lock: true }) : P.shootAt(f, f.pos, { lock: true });
      if (boat.pos.distanceTo(f.pos) < 130) P.aimed = false;
      return;
    }
    if (this.p.how === 'tunnel') return this._pilotTunnel(P, left);
    const t = this._bare ? this.target : this._nearest();
    const near = this.p.how === 'hammer' ? 120 : 250;
    if (left > near + 70) {
      if (left < 900) {
        P.shootAt(t, t.pos, { range: 820, lock: this._bare });
        P.c.brake = left < 760;
      }
    }
  }
  _pilotTunnel(P, left) {
    const { boat } = this.F;
    const t = this.target;
    P.blind = left < 640;
    if (left > 640) return;
    P.c.brake = left > 430;
    P.to.set(0, this.y, boat.pos.z - 120);
    // go for the gap in the next fan
    const f = this.fans.find((q) => q.it.on && q.it.z < boat.pos.z - 4);
    if (f && boat.pos.z - f.it.z < 170) {
      const wait = (boat.pos.z - f.it.z) / Math.max(boat.speed, 40);
      const a = f.it.roll + f.w * wait + Math.PI / 3;
      let best = a;
      const now = Math.atan2(boat.pos.y - this.y, boat.pos.x);
      for (let i = 0; i < 3; i++) if (Math.cos(a + (i * Math.PI * 2) / 3 - now) > Math.cos(best - now)) best = a + (i * Math.PI * 2) / 3;
      P.to.set(Math.cos(best) * 15, this.y + Math.sin(best) * 15, f.it.z - 10);
    }
    P.aimed = true;
    const off = W.subVectors(t.pos, boat.pos).normalize().dot(boat.aim);
    if (off > 0.995) P.c.fire = true;
    if (left < 330 && off < 0.9995 && !f) P.to.copy(t.pos);
    P.c.lock = off > 0.95 && this.F.shots.lockK < 1;
  }
}
const TINY = new THREE.Vector3();
const BELL = [[0, 26], [14, 28], [30, 33], [46, 42], [60, 55], [70, 67], [76, 74]]; // prettier-ignore
const FELT = [0.42, 0.4, 0.6];
const LESSON = {
  clamps: 'Knock off the four clamps with {fire}, then the red cap.',
  tunnel: 'In through the fans. Shoot the red cap before you reach it.',
  hammer: 'The red cap is above the slot. Mind the hammers.',
  shutters: 'The shutters open on the beat. Hold {aim}, let go when they do.',
};
void [clamp, lerp, smooth];
