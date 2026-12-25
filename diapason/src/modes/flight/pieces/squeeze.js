// The hammers are being tested. Four frames across the Gap, each with a window in it, and behind each window two felt
// hammers the size of town halls that swing out from the walls and meet, every nine seconds, one frame after the next, so that
// somebody who does not slow down can go through all four behind the first. Then the intake, whose shutter is coming down.
import * as THREE from 'three';
import { clamp, lerp } from '../../../core/util.js';
import { K, LAMP } from '../leg.js';
import { Piece } from './base.js';

const FIRST = 900;
const STEP = 430;
const Y = 88; // the height at which they meet
const WIN = [118, 60]; // half the window
const THROAT = 82; // the throat of the intake is this far short of the end of the piece
const LEN = FIRST + STEP * 3 + 1010;
const PACE = 232; // the speed that carries you through all four

export class Squeeze extends Piece {
  static plan() {
    return { len: LEN, path: [[0, Y, 0.16], [0, Y, 0.7], [0, 0, 0.88], [0, 0, 1]], w: 40, hammers: [0, 1, 2, 3].map((i) => FIRST + i * STEP), intake: true }; // prettier-ignore
  }
  furnish() {
    const { leg } = this;
    const { geo: g, rng } = leg;
    this.hs = leg.gap.hammers.map((h, i) => ({ h, z: h.z, i, k: 0, slammed: true }));
    // how far round they go before the felt touches
    const w = leg.width / 2;
    this.meet = (Math.asin(clamp((w - 20 - 120 - 6) / 520)) + 0.06) / 0.42;
    const half = w + 132;
    for (const { z } of this.hs) {
      const zp = z + 84;
      leg.passes.push({ x: 0, y: Y, z: zp, r: 140 });
      g.paint(K.plate, 0, rng(), 0);
      for (const s of [-1, 1]) {
        const m = WIN[0] + (half - WIN[0]) / 2;
        g.box([s * m, 0, zp], [half - WIN[0], 940, 9]);
        leg.box([s * m, 0, zp], [(half - WIN[0]) / 2, 470, 5], 'gate');
        const top = s > 0 ? [Y + WIN[1], 470] : [-470, Y - WIN[1]];
        g.box([0, (top[0] + top[1]) / 2, zp], [WIN[0] * 2, top[1] - top[0], 9]);
        leg.box([0, (top[0] + top[1]) / 2, zp], [WIN[0], (top[1] - top[0]) / 2, 5], 'gate');
      }
      // the window is dressed in brass and striped, for all the good it does
      for (const s of [-1, 1]) {
        g.paint(K.brass, 0, rng(), 0).box([s * (WIN[0] + 4), Y, zp + 6], [10, WIN[1] * 2 + 20, 10]);
        g.box([0, Y + s * (WIN[1] + 4), zp + 6], [WIN[0] * 2 + 20, 10, 10]);
        g.paint(K.felt, 1, rng(), 0).box([s * (WIN[0] + 16), Y, zp + 5], [10, WIN[1] * 2 + 44, 6]);
        g.box([0, Y + s * (WIN[1] + 16), zp + 5], [WIN[0] * 2 + 44, 10, 6]);
      }
      for (let i = 0; i < 14; i++)
        for (const s of [-1, 1]) leg.lamp([lerp(-WIN[0], WIN[0], i / 13), Y + s * (WIN[1] + 4), zp + 12], LAMP.CREAM, 8, 3);
      for (let i = 1; i < 7; i++)
        for (const s of [-1, 1]) leg.lamp([s * (WIN[0] + 4), lerp(Y - WIN[1], Y + WIN[1], i / 7), zp + 12], LAMP.RED, 11, 3.6);
      // ribs, so that a wall this size has a size
      for (let y = -430; y < 470; y += 74) {
        if (Math.abs(y - Y) < WIN[1] + 24) continue;
        g.paint(K.trim, 0, rng(), 0).box([0, y, zp + 6], [half * 2, 5, 8]);
        for (let x = -half + 40; x < half; x += 64) leg.lamp([x + rng.range(-8, 8), y - 6, zp + 9], rng() < 0.2 ? LAMP.RED : LAMP.AMBER, 4, 2);
      }
    }
    // the horn, which the plain boxes round it leave out
    const it = leg.gap.intake;
    const z0 = it.pos.z + 338;
    leg.solids.shape({ z0: z0 + 14, z1: z0 - 700, kind: 'horn', sdf: (x, y, z) => {
      const d = z0 - z;
      let i = 1;
      while (i < HORN.length - 1 && HORN[i][1] < d) i++;
      const [a, b] = [HORN[i - 1], HORN[i]];
      const r = lerp(a[0], b[0], clamp((d - a[1]) / (b[1] - a[1])));
      const slope = (a[0] - b[0]) / Math.max(1, b[1] - a[1]);
      return (r - Math.hypot(x, y)) / Math.hypot(1, slope);
    } }); // prettier-ignore
    // the slats are looked after here: a boat this heavy goes through a half shut shutter and only loses paint
    for (const b of [...leg.gap.colliders]) if (b.kind === 'shutter') leg.solids.remove(b);
    this.stage = 0;
    this.clock = 0;
  }
  /** The intake is on the shady side of everything. */
  get iris() {
    return this.stage >= 4 ? 1.5 : 1;
  }
  start(o) {
    if (this.stage >= 4) {
      // the hammers are behind us; only the shutter is left
      o.pos.set(0, Y, this.hs[3].z - 40);
      o.yaw = 0;
      o.pitch = -0.06;
      o.speed = 200;
      this.shut0 = undefined;
      return;
    }
    super.start(o);
  }
  enter(first) {
    const { F } = this;
    this.t = 0;
    this.kind = first ? 0 : (this.kind || 0) + 1;
    this.over = false;
    if (first) F.event('squeeze', { every: this.period });
    F.foes.dismiss?.();
    this.leg.gap.intake.set(0);
    this.shut0 = this.stage >= 4 ? 0 : undefined;
  }
  get period() {
    return 9;
  }
  get done() {
    return this.over;
  }
  get missed() {
    return -1e9;
  }
  update(dt) {
    const { F } = this;
    const { boat } = F;
    this.t += dt;
    this.clock += dt;
    const slow = 1 + Math.min(0.8, (this.kind || 0) * 0.16) + (F.diff === 0 ? 0.35 : 0);
    for (const h of this.hs) {
      const c = (this.clock - h.i * (STEP / PACE) + 90) % this.period;
      const swing = 0.6 * slow;
      let k = 0;
      if (c < swing) k = (c / swing) ** 2.2;
      else if (c < swing + 0.55) k = 1;
      else k = 1 - clamp((c - swing - 0.55) / 2.3);
      if (c > this.period - 0.9) k = -0.06 * clamp((c - this.period + 0.9) / 0.4); // drawing back
      h.h.set(k * this.meet);
      if (k >= 1 && !h.slammed) {
        h.slammed = true;
        this._slam(h);
      }
      if (k < 0.5) h.slammed = false;
      h.k = k;
      // caught between them
      if (k > 0.9 && Math.abs(boat.pos.z - h.z) < 58 && Math.abs(boat.pos.y - Y) < 70 && !F.busy) F.fail('hammer', { late: c > swing });
      if (boat.pos.z < h.z - 50 && this.stage === h.i) {
        this.stage = h.i + 1;
        F.score(25);
        F.snd.one('near_miss', { vol: 1, rate: 0.8 });
        F.event('through', { n: this.stage });
      }
    }
    if (this.stage >= 4) this._shutter(dt, slow);
  }
  _slam(h) {
    const { F } = this;
    const d = Math.abs(F.boat.pos.z - h.z);
    V.set(0, Y, h.z);
    F.snd.at('hammer_slam', V, { vol: 1.3, range: 5000, ref: 240 });
    if (d > 1500) return;
    F.eye.shake(clamp(1.1 - d / 1200, 0, 0.9));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      F.fx.puff(V.set(Math.sin(i * 7) * 5, Y + Math.sin(a) * 50, h.z + Math.cos(a) * 55), W.set(0, Math.sin(a) * 60, Math.cos(a) * 60), {
        size: 12,
        grow: 40,
        life: 1.4,
        k: 0.5,
        c: DUST,
      });
    }
  }
  _shutter(dt, slow) {
    const { F } = this;
    const { boat } = F;
    const it = this.leg.gap.intake;
    if (this.shut0 === undefined || this.shut0 === 0) {
      this.shut0 = this.clock;
      F.event('shutter', { pos: it.pos });
      F.snd.at('shutter_big', it.pos, { vol: 1.4, range: 4000, ref: 260 });
      F.snd.at('alarm', it.pos, { vol: 0.8, range: 4000, ref: 260 });
    }
    // whoever boosts has a second in hand; whoever does not has not
    const T = [8.4, 6.6, 5.7][F.diff] * (0.6 + 0.4 * slow);
    const k = clamp((this.clock - this.shut0) / T);
    it.set(k);
    if (boat.pos.z < it.pos.z + 6 && !this.over) {
      if (k > 0.9) return F.fail('shutter', { late: true });
      this.over = true;
      // a slat in the way? It bends
      const w = (it.r * 2) / 6;
      const off = Math.abs(((((boat.pos.y + it.r) % w) + w) % w) - w / 2);
      if (off < 4.6 + (w / 2) * k) F.clip(boat.pos);
      F.score(200);
      F.event('in', {});
      F.arrive();
    }
  }
  goal() {
    if (this.stage >= 4) return { pos: this.leg.gap.intake.pos, label: 'Intake', kind: 'goal' };
    const h = this.hs[this.stage];
    return { pos: (this.mark ||= new THREE.Vector3()).set(0, Y, h.z + 84), label: `Hammer ${this.stage + 1}`, kind: 'goal' };
  }
  pilot(P) {
    const { boat } = this.F;
    P.blind = true;
    P.aimed = true;
    if (this.stage >= 4) {
      const it = this.leg.gap.intake.pos;
      P.c.boost = true;
      const d = boat.pos.z - it.z;
      // down into the horn early, and between two slats, not at one
      P.to.set(0, d < 620 ? 0 : lerp(0, Y, clamp((d - 620) / 320)), boat.pos.z - Math.min(170, Math.max(40, d)));
      return;
    }
    const h = this.hs[this.stage];
    const left = boat.pos.z - h.z;
    P.to.set(0, Y, boat.pos.z - 190);
    const c = (this.clock - h.i * (STEP / PACE) + 90) % this.period;
    // go when we would arrive in the wide part; the later ones follow by themselves
    const at = (c + left / Math.max(boat.speed, PACE * 0.94)) % this.period;
    if (this.stage === 0) {
      const good = at > 4.4 && at < 6.6;
      P.c.boost = good || left < 160;
      P.c.brake = !P.c.boost && left < 620;
    } else P.c.boost = true;
  }
}
const HORN = [[300, -14], [262, -6], [214, 14], [168, 48], [128, 98], [96, 166], [74, 248], [62, 316], [58, 332], [58, 690]]; // prettier-ignore
const DUST = [0.95, 0.66, 0.46];
const V = new THREE.Vector3();
const W = new THREE.Vector3();
void THROAT;
