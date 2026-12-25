// A stretch of open Gap, with or without company; and the ways of beginning one.
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../../../core/util.js';
import { K, LAMP } from '../leg.js';
import { Piece } from './base.js';

const V = new THREE.Vector3();

/** { piece:'run', len, path:[[x,y,at?]…], w, dress, foes:[{ at, kind, n, how, every }], hints:[{ at, text, sec }], calm } */
export class Run extends Piece {
  static plan(o) {
    return { len: o.len || 1600, path: [[0, 0]], w: o.w || 46 };
  }
  enter(first) {
    this.t = 0;
    this.waves = (this.p.foes || []).map((w) => ({ ...w, sent: 0, next: 0 }));
    this.told = first ? 0 : 99;
    if (this.p.calm) this.F.foes.dismiss?.();
  }
  update(dt) {
    const { F, p } = this;
    this.t += dt;
    const s = p.z0 - F.boat.pos.z;
    for (const w of this.waves) {
      if (s < (w.at || 0) || w.sent >= w.n) continue;
      w.next -= dt;
      if (w.next > 0) continue;
      w.next = w.every ?? 0.5;
      F.foes.spawn(w.kind, { how: w.how || (w.kind === 'moth' ? 'swoop' : 'pass'), ox: ((w.sent % 3) - 1) * 24, oy: (w.sent % 2 ? -1 : 1) * 12 });
      w.sent++;
    }
    const h = p.hints?.[this.told];
    if (h && s > (h.at || 0)) {
      this.told++;
      if (F.o.lesson) F.hint(h.text, h.sec);
    }
  }
}

const TOP = 474;
const SHAFT = 178;
/** Out through the bottom of the station: a shaft with a light at the end of it, and then nothing under you at all. */
export class Drop extends Piece {
  static plan() {
    return {
      len: 1500,
      path: [
        [0, 60, 0.42],
        [0, 10, 1],
      ],
      w: 60,
    };
  }
  /** Dark in the shaft, and dazzling for a moment when you drop out of it. */
  get iris() {
    return this.F.boat.pos.y > TOP - 6 ? 1.75 : 1;
  }
  furnish() {
    const { leg } = this;
    const { geo: g, rng } = leg;
    const z = (this.z = this.p.z0 - 90);
    const r = 21;
    const e = leg.width / 2 + 420;
    const y = TOP + SHAFT / 2;
    // the underside of the hull, in four pieces round the hole
    g.paint(K.plate, 0, rng(), 0);
    for (const s of [-1, 1]) g.box([s * (r + (e - r) / 2), y, z], [e - r, SHAFT, r * 2]);
    g.box([0, y, z + r + 420], [e * 2, SHAFT, 840]);
    g.box([0, y, z - r - 150], [e * 2, SHAFT, 300]);
    for (const [c, h] of [
      [
        [0, y, z + r + 420],
        [e, SHAFT / 2, 420],
      ],
      [
        [0, y, z - r - 150],
        [e, SHAFT / 2, 150],
      ],
    ])
      leg.box(c, h, 'hull');
    // ribs down the shaft, with lamps in them to count
    for (let i = 0; i < 9; i++) {
      const yy = TOP + 6 + (i * (SHAFT - 10)) / 8;
      g.paint(i % 2 ? K.trim : K.brass, 0, rng(), 0);
      for (const s of [-1, 1]) {
        g.box([s * (r - 1), yy, z], [3, 3.4, r * 2]);
        g.box([0, yy, z + s * (r - 1)], [r * 2, 3.4, 3]);
      }
      for (let j = 0; j < 16; j++) {
        const t = ((j % 4) + 0.5) / 2 - 1;
        const q = j >> 2;
        leg.lamp(
          q < 2 ? [(q ? 1 : -1) * (r - 2.8), yy, z + t * r] : [t * r, yy, z + (q === 2 ? 1 : -1) * (r - 2.8)],
          i % 2 ? LAMP.CREAM : LAMP.AMBER,
          3.2,
          1.3,
        );
      }
    }
    g.paint(K.dark, 0, rng(), 0).box([0, TOP + SHAFT + 6, z], [r * 2.4, 12, r * 2.4]);
    // things on the underside, so that there is something to leave behind
    for (let i = 0; i < 26; i++) {
      const [x, zz] = [rng.range(-e * 0.7, e * 0.7), z + rng.range(-280, 500)];
      if (Math.abs(x) < 46 && Math.abs(zz - z) < 46) continue;
      const h = rng.range(8, 34);
      g.paint(rng() < 0.5 ? K.trim : K.dark, 0, rng(), 0).box([x, TOP - h / 2, zz], [rng.range(10, 44), h, rng.range(10, 60)]);
      leg.lamp([x, TOP - h - 1, zz], rng() < 0.3 ? LAMP.RED : LAMP.CREAM, 7, 2.6);
    }
    for (const s of [-1, 1]) for (const q of [-1, 1]) leg.lamp([s * r, TOP - 2, z + q * r], LAMP.RED, 22, 5);
    // the doors that have just let go of you
    g.paint(K.brass, 0, rng(), 0);
    for (const s of [-1, 1]) g.box([s * (r + 3), TOP - 17, z], [2.4, 34, r * 1.9]);
  }
  start(o) {
    o.pos.set(0, TOP + SHAFT - 30, this.z);
    o.yaw = 0;
    o.pitch = -1.28;
    o.speed = 0;
  }
  enter() {
    const { boat } = this.F;
    this.phase = 'hang';
    this.t = 0;
    this.v = 0;
    boat.free = true;
    this.F.quiet = true;
    this.F.engineK = 0;
    this.F.eye.out = false;
  }
  leave() {
    this.F.engineK = 1;
  }
  update(dt) {
    const { F } = this;
    const { boat, G } = F;
    const I = G.input;
    this.t += dt;
    const set = () => {
      boat._axes();
      boat.aimYaw = boat.yaw;
      boat.aimPitch = boat.pitch;
      boat.vel.set(0, -this.v, 0);
      boat.speed = Math.max(this.v, 60);
    };
    if (this.phase === 'hang') {
      boat.roll = Math.sin(this.t * 0.9) * 0.05;
      boat.pitch = -1.28 + Math.sin(this.t * 0.7) * 0.02;
      if (this.t > 0.6) G.hud.prompt?.('Let go');
      if (this.t > 0.6 && (I.hit('use') || I.hit('fire') || I.hit('jump') || this.t > 7)) {
        this.phase = 'fall';
        this.t = 0;
        G.hud.prompt?.(null);
        F.snd.one('clamp_release');
        F.snd.one('latch', { vol: 1, rate: 0.7 });
        F.eye.shake(0.7);
        F.event('drop', {});
      }
      set();
      return;
    }
    if (this.phase === 'fall') {
      const y0 = boat.pos.y;
      this.v += 88 * dt;
      boat.pos.y -= this.v * dt;
      boat.roll = lerp(boat.roll, -0.34, 1 - Math.exp(-1.1 * dt));
      F.eye.shake(dt * (0.6 + this.v * 0.006));
      if (y0 >= TOP && boat.pos.y < TOP) {
        // out: all the light there is, and the wind
        F.snd.one('near_miss', { vol: 1.2, rate: 0.7 });
        F.snd.one('blast', { vol: 0.5, rate: 0.6 });
        F.flash(0.09);
        F.eye.shake(0.8);
        F.event('out', {});
        F.G.hud?.place?.('The Gap');
        this.out = this.t;
      }
      set();
      if (boat.pos.y < 335) {
        this.phase = 'pull';
        this.t = 0;
        this.p0 = boat.pitch;
        this.r0 = boat.roll;
        F.snd.one('engine_start', { vol: 1 });
        F.engineK = 1;
      }
      return;
    }
    if (this.phase === 'pull') {
      // the engine catches and the nose comes up by itself; the hand is already on it
      const k = smooth(clamp(this.t / 1.35));
      boat.pitch = lerp(this.p0, -0.06, k) + clamp(boat.aimPitch - boat.pitch, -0.2, 0.2) * 0;
      boat.roll = lerp(this.r0, 0, k);
      boat._axes();
      const speed = Math.max(this.v, 200);
      V.copy(boat.fwd).multiplyScalar(speed);
      boat.vel.lerp(V, 1 - Math.exp(-3.4 * dt));
      boat.pos.addScaledVector(boat.vel, dt);
      boat.boost = k;
      boat.speed = speed;
      boat.push = 1 - k;
      boat.aimYaw = boat.yaw;
      boat.aimPitch = boat.pitch;
      if (this.t > 0.5 && !this.kicked) {
        this.kicked = true;
        F.snd.one('boost', { vol: 1 });
        F.eye.shake(0.5);
      }
      if (this.t >= 1.35) {
        this.phase = 'fly';
        boat.free = false;
        boat.place(V.copy(boat.pos), boat.yaw, boat.pitch, 210);
        this.F.quiet = false;
        F.event('fly', {});
      }
    }
  }
  pilot() {
    if (this.phase === 'hang' && this.t > 1) this.F.G.input.tap('use');
  }
}

/** The old number nine: a dead tram with one of its rings snapped, off to one side, and something shining in it. */
export class Tram extends Run {
  static plan(o) {
    return { len: o.len || 1500, path: [[0, 0]], w: o.w || 46 };
  }
  furnish() {
    const { leg, p } = this;
    const { geo: g, rng } = leg;
    const z = p.z0 - p.len * 0.62;
    leg.lane.at(z, V);
    const side = p.side || (V.x > 0 ? -1 : 1);
    const c = (this.c = new THREE.Vector3(V.x + side * (leg.lane.width(z) + 34), V.y + 14, z));
    g.paint(K.trim, 0, rng(), 0);
    const R = 25;
    const pts = [];
    for (let i = 0; i <= 18; i++) {
      const a = 0.9 + (i / 18) * 5.3;
      pts.push([c.x + Math.cos(a) * R, c.y + Math.sin(a) * R, c.z + (i - 9) * 0.5]);
    }
    for (let i = 0; i < 18; i++) g.rod(pts[i], pts[i + 1], 2.3, { seg: 6 });
    g.paint(K.brass, 0, rng(), 0);
    for (const i of [0, 6, 12, 18]) g.box(pts[i], [6, 6, 6]);
    // the car itself, hanging from what is left, windows dark but one
    g.paint(K.plate, 3, rng(), 0).lathe(
      [c.x - 26, c.y - R - 7, c.z],
      [1, 0, 0.15],
      [
        [0, 0],
        [6, 1],
        [7.4, 5],
        [7.4, 44],
        [6, 50],
        [0, 52],
      ],
      { seg: 10 },
    );
    g.paint(K.brass, 0, rng(), 0);
    for (const s of [-1, 1]) g.rod([c.x + s * 14, c.y - R - 1, c.z], [c.x + s * 9, c.y - R + 9, c.z], 1, { seg: 5 });
    leg.lamp([c.x + 8, c.y - R - 7, c.z + 8], LAMP.AMBER, 9, 3, { blink: 0.3 });
    leg.lamp([c.x, c.y + R + 4, c.z], LAMP.MINT, 12, 4, { blink: 0.7 });
    this.card = leg.F.herds.add('card', { x: c.x, y: c.y, z: c.z, s: 1.5, leg, far: 2400 });
  }
  update(dt) {
    super.update(dt);
    const { F } = this;
    if (!this.card.on) return;
    this.card.yaw = Math.sin(this.t * 0.9) * 0.7;
    this.card.roll = Math.sin(this.t * 0.6) * 0.15;
    if (F.boat.pos.z < this.c.z - 20 || F.o.card === false) return;
    if (!this.seen && F.boat.pos.z < this.c.z + 700) {
      this.seen = true;
      F.event('tram', { pos: this.c });
    }
    if (F.boat.pos.distanceTo(this.c) < 19) {
      this.card.on = false;
      F.stats.card = true;
      F.snd.one('tone_card', { vol: 1 });
      F.fx.flash(this.c, 26, [6, 4.6, 2.6], 0.4);
      F.event('card', {});
    }
  }
  goal() {
    return this.card.on && this.F.boat.pos.z > this.c.z + 30 && this.F.o.card !== false ? { pos: this.c, label: 'Number nine', kind: 'item' } : null;
  }
  pilot(P) {
    const { boat } = this.F;
    const d = boat.pos.z - this.c.z;
    if (this.card.on && d > 8 && d < 620) {
      P.to.copy(this.c);
      P.aimed = true;
    }
  }
}
