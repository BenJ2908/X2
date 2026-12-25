// A stretch of open Gap, with or without company; and the ways of beginning one.
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../../../core/util.js';
import { K, LAMP } from '../leg.js';
import { letters } from '../dress.js';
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

const TOP = 474; // the underside of the station
const SHAFT = 178;
const R = 12; // half its width: two metres of air either side of somebody's paint
const NOSE = -1.28; // how she hangs: not quite straight down
const PULL = 88; // m/s². The station's own gravity helps until you are out of it
const RIBS = 9;
const ribY = (i) => TOP + 6 + (i * (SHAFT - 10)) / (RIBS - 1);

/** Out through the bottom of the station. She is tipped off the level, hangs by the tail over a shaft with a light at the end of
 * it for as long as there is something to say, is let go one clamp at a time, and then there is nothing under you at all. */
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
  /** No music before we are out, and nothing to read. */
  get hush() {
    return true;
  }
  furnish() {
    const { leg } = this;
    const { geo: g, rng } = leg;
    const z = (this.z = this.p.z0 - 90);
    const e = leg.width / 2 + 420;
    const y = TOP + SHAFT / 2;
    // the underside of the hull, in four pieces round the hole
    g.paint(K.plate, 0, rng(), 0);
    for (const s of [-1, 1]) g.box([s * (R + (e - R) / 2), y, z], [e - R, SHAFT, R * 2]);
    g.box([0, y, z + R + 420], [e * 2, SHAFT, 840]);
    g.box([0, y, z - R - 150], [e * 2, SHAFT, 300]);
    leg.box([0, y, z + R + 420], [e, SHAFT / 2, 420], 'hull');
    leg.box([0, y, z - R - 150], [e, SHAFT / 2, 150], 'hull');
    // ribs down the shaft, with lamps in them to count; rails in the corners; a stripe that says which way is down
    for (let i = 0; i < RIBS; i++) {
      const yy = ribY(i);
      g.paint(i % 2 ? K.trim : K.brass, 0, rng(), 0);
      for (const s of [-1, 1]) {
        g.box([s * (R - 0.6), yy, z], [1.8, 2.4, R * 2]);
        g.box([0, yy, z + s * (R - 0.6)], [R * 2, 2.4, 1.8]);
      }
      for (let j = 0; j < 12; j++) {
        const t = ((j % 3) - 1) * 0.62;
        const q = Math.floor(j / 3);
        const k = R - 1.8;
        const at = q < 2 ? [(q ? 1 : -1) * k, yy, z + t * R] : [t * R, yy, z + (q === 2 ? 1 : -1) * k];
        leg.lamp(at, i % 2 ? LAMP.WHITE : LAMP.AMBER, 2.6, 0.9);
      }
    }
    // good advice, in the order in which you will need it
    [['MIND', 40, 11.3], ['THE', 76, 10.4], ['GAP', 112, 8.9]].forEach(([word, down, off]) => {
      const yy = TOP + SHAFT - 30 - down;
      const pitch = 0.74;
      g.paint(K.dark, 0, 0.4, 0).box([0, yy - 0.5, z - off + 2.6], [word.length * 6 * pitch + 1.4, 0.5, 7 * pitch + 1.4]);
      for (const s of [-1, 1]) g.rod([s * word.length * 2.4 * pitch, yy - 0.5, z - R], [s * word.length * 2.4 * pitch, yy - 0.5, z - off + 5.6], 0.16, { seg: 4, caps: false });
      letters(leg, word, [0, yy, z - off + 5.2], pitch, { up: [0, 0, -1], power: 6, size: 0.5 });
    });
    for (const s of [-1, 1])
      for (const q of [-1, 1]) {
        g.paint(K.brass, 0, rng(), 0).box([s * (R - 0.5), y, z + q * R * 0.5], [0.8, SHAFT, 0.8]);
        g.paint(K.felt, 1, rng(), 0).box([s * R * 0.72, y, z + q * (R - 0.15)], [1.6, SHAFT, 0.3]);
      }
    g.paint(K.dark, 0, rng(), 0).box([0, TOP + SHAFT + 6, z], [R * 2.4, 12, R * 2.4]);
    // things on the underside, so that there is something to leave behind
    for (let i = 0; i < 26; i++) {
      const [x, zz] = [rng.range(-e * 0.7, e * 0.7), z + rng.range(-280, 500)];
      if (Math.abs(x) < 40 && Math.abs(zz - z) < 40) continue;
      const h = rng.range(8, 34);
      g.paint(rng() < 0.5 ? K.trim : K.dark, 0, rng(), 0).box([x, TOP - h / 2, zz], [rng.range(10, 44), h, rng.range(10, 60)]);
      leg.lamp([x, TOP - h - 1, zz], rng() < 0.3 ? LAMP.RED : LAMP.CREAM, 7, 2.6);
    }
    for (const s of [-1, 1]) for (const q of [-1, 1]) leg.lamp([s * R, TOP - 2, z + q * R], LAMP.RED, 16, 4);
    // the doors that have just let go of you
    g.paint(K.brass, 0, rng(), 0);
    for (const s of [-1, 1]) g.box([s * (R + 3), TOP - 13, z], [1.8, 26, R * 1.9]);
  }
  start(o) {
    o.pos.set(0, TOP + SHAFT - 30, this.z);
    o.yaw = 0;
    o.pitch = -0.03;
    o.speed = 0;
  }
  enter() {
    const { F } = this;
    const { boat } = F;
    this.t = this.v = this.pv = this.rv = 0;
    this.phase = 'tip';
    this.badge = 0;
    boat.free = true;
    F.quiet = true;
    F.engineK = 0;
    F.eye.out = false;
    // whoever sent for the flight may have something to say first
    const said = F.event('hang', {});
    this.ready = !said?.then;
    said?.then?.(() => (this.ready = true));
  }
  leave() {
    this.F.engineK = 1;
    this.F.G.hud.prompt?.(null);
  }
  _go(phase) {
    this.phase = phase;
    this.t = 0;
  }
  /** One press, whatever is nearest to hand; or nobody presses, and it happens anyway. */
  _pressed(after) {
    const I = this.F.G.input;
    return I.hit('use') || I.hit('fire') || I.hit('jump') || this.t > after;
  }
  update(dt) {
    const { F } = this;
    const { boat } = F;
    this.t += dt;
    if (this.phase === 'pull') return this._pull(dt);
    if (this.phase === 'fly') return;
    if (this.phase === 'fall') this._fall(dt);
    else this._hang(dt);
    boat._axes();
    boat.aimYaw = boat.yaw;
    boat.aimPitch = boat.pitch;
    boat.vel.set(0, -this.v, 0);
    boat.speed = Math.max(this.v, 60);
  }
  _hang(dt) {
    const { F, t } = this;
    const { boat, G } = F;
    // a pendulum with a boat on the end of it
    this.pv += (-(boat.pitch - NOSE) * 8.5 - this.pv * 3) * dt;
    this.rv += (-boat.roll * 14 - this.rv * 2.4 + Math.sin(F.time * 0.9) * 0.35) * dt;
    boat.pitch += this.pv * dt;
    boat.roll += this.rv * dt;
    if (this.phase === 'tip') {
      if (!this.tipped) {
        this.tipped = true;
        F.snd.one('clamp_release', { vol: 0.8, rate: 0.9 });
        F.snd.one('hoist', { vol: 0.7, rate: 0.8 });
        F.eye.shake(0.3);
      }
      if (t > 1.5) this._go('hang');
    } else if (this.phase === 'hang') {
      // the reader on the dashboard first: nothing goes anywhere without a badge
      if (!this.ready) return void (this.t = 0);
      if (t > 0.3) G.hud.prompt?.('Show it your badge');
      if (t > 0.3 && this._pressed(12)) {
        this.badge = 1;
        F.snd.one('button_ting', { vol: 1 });
        G.hud.prompt?.(null);
        F.event('badge', {});
        this._go('held');
      }
    } else if (this.phase === 'held') {
      if (t > 0.9) G.hud.prompt?.('Let go');
      if (t > 0.9 && this._pressed(12)) {
        G.hud.prompt?.(null);
        this.n = 0;
        this._go('loose');
      }
    } else if (this.phase === 'loose') {
      // left, right, and then nothing at all for as long as it takes to wish you had not
      if (this.n < 2 && t > this.n * 0.38) {
        F.snd.one('clamp_release', { vol: 1, rate: 1 + this.n * 0.12, pan: this.n ? 0.6 : -0.6, gap: 0 });
        this.rv += this.n ? -1.5 : 1.1;
        this.pv -= 0.25;
        boat.pos.y -= 0.35;
        F.eye.shake(0.4);
        G.input.rumble?.(0.6, 0.2, 90);
        this.n++;
      }
      if (t > 1.35) {
        F.snd.one('latch', { vol: 1, rate: 0.7 });
        F.eye.shake(0.5);
        F.event('drop', {});
        this._go('fall');
      }
    }
  }
  _fall(dt) {
    const { F } = this;
    const { boat, G } = F;
    const y0 = boat.pos.y;
    this.v += PULL * dt;
    boat.pos.y -= this.v * dt;
    const y1 = boat.pos.y;
    boat.pitch = lerp(boat.pitch, NOSE - 0.06, 1 - Math.exp(-2 * dt));
    boat.roll = lerp(boat.roll, -0.34, 1 - Math.exp(-1.1 * dt));
    F.eye.shake(dt * (0.6 + this.v * 0.006));
    // every rib goes by with a little more to say
    for (let i = 0; i < RIBS; i++) if (y0 >= ribY(i) && y1 < ribY(i)) F.snd.pass(i % 2 ? 0.5 : -0.5, 0.2 + this.v * 0.006);
    // the band comes in as the floor goes out: it needs a little under a second to take its breath
    if (!this.struck && y1 - this.v * 0.75 < TOP) {
      this.struck = true;
      G.music?.set?.('flight');
    }
    if (y0 >= TOP && y1 < TOP) {
      // out: all the light there is, and the wind
      F.snd.one('near_miss', { vol: 1.2, rate: 0.7 });
      F.snd.one('blast', { vol: 0.5, rate: 0.6 });
      F.flash(0.09);
      F.eye.shake(0.8);
      F.event('out', {});
      G.hud?.place?.('The Gap');
      this.coughs = 0;
      this.outT = this.t;
    }
    // it does not catch at once
    if (this.outT !== undefined && this.coughs < 2 && this.t - this.outT > 0.3 + this.coughs * 0.42) {
      this.coughs++;
      F.snd.one('engine_stop', { vol: 0.55, rate: 1.5 + this.coughs * 0.2, gap: 0 });
      F.eye.shake(0.25);
    }
    if (y1 < 310) {
      this._go('pull');
      this.p0 = boat.pitch;
      this.r0 = boat.roll;
      F.snd.one('engine_start', { vol: 1 });
      F.engineK = 1;
    }
  }
  /** The engine catches and the nose comes up by itself; the hand is already on it. */
  _pull(dt) {
    const { F } = this;
    const { boat } = F;
    const k = smooth(clamp(this.t / 1.35));
    boat.pitch = lerp(this.p0, -0.06, k);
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
    if (this.t < 1.35) return;
    this.phase = 'fly';
    boat.free = false;
    boat.place(V.copy(boat.pos), boat.yaw, boat.pitch, 210);
    F.quiet = false;
    F.event('fly', {});
  }
  pilot() {
    if ((this.phase === 'hang' && this.ready && this.t > 0.8) || (this.phase === 'held' && this.t > 1.4)) this.F.G.input.tap('use');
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
    const z = p.z0 - (p.tram || p.len * 0.62);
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
