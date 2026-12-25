// The way down: a shaft, a lift with a grille in front, and the floors that go by outside it. One of them is only a hole, and
// through the hole, for about a second, there is the whole deck.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { STYLES, bench, crate, face, sign } from '../../gfx/kit.js';
import { pairs, rope, strut, trios } from '../../gfx/decks/works/common.js';
import { Mover } from '../../world/mover.js';
import { clamp, damp, smooth } from '../../core/util.js';
import { FLOORS, LIFT, SHAFT } from './map.js';

const T = 0.35; // thickness of a wall
const DEEP = 3.1; // how far back each floor goes
const HIGH = 2.4;
const WIDE = 2.9;

STYLES.w2shaft = {
  surf: 'metal',
  floor(b, r) {
    b.quad('plate', { tint: 'soot', p: trios([r.x[0], -0.5, r.z[1], r.x[1], -0.5, r.z[1], r.x[1], -0.5, r.z[0], r.x[0], -0.5, r.z[0]]) });
    // solid right up to where the car stops, so that people know that they can walk out of it
    b.wall({ at: [0, -0.42, (r.z[0] + r.z[1]) / 2], size: [r.w + 0.8, 0.4, r.d + 0.7], surf: 'metal' });
  },
  wall(b, w) {
    const plate = (x0, x1, y0, y1) => face(b, 'corrugated', x0, x1, y0, y1, { tint: 'slate', seg: 2.4 });
    if (w.side !== 'n') return plate(0, w.len, -0.5, w.h);
    // the front: a strip either side, and what is left between the door and one floor after another
    const [a, c] = [w.len / 2 - WIDE / 2, w.len / 2 + WIDE / 2];
    plate(0, a, -0.5, w.h);
    plate(c, w.len, -0.5, w.h);
    const door = w.cuts[0];
    let y = door.y1;
    plate(a, door.x0, -0.5, y);
    plate(door.x1, c, -0.5, y);
    plate(door.x0, door.x1, -0.5, 0);
    for (const f of Object.values(FLOORS).sort((p, q) => p - q)) {
      plate(a, c, y, f);
      y = f + HIGH;
    }
    plate(a, c, y, w.h);
  },
  ceiling(b, r) {
    const y = r.h;
    b.quad('plate', { tint: 'soot', p: trios([r.x[0], y, r.z[0], r.x[1], y, r.z[0], r.x[1], y, r.z[1], r.x[0], y, r.z[1]]) });
  },
};

export function planShaft(p) {
  p.room('shaft', { x: [-SHAFT.x, SHAFT.x], z: SHAFT.z, h: SHAFT.h, style: 'w2shaft', reverb: 'cabin', ambience: 'works', label: 'Service Lift' });
  p.link('lobby', 'shaft', { w: 2.5, h: 2.5, id: 'lift', style: 'hangar', door: { type: 'heavy', locked: true, stay: true } });
  // the hole that looks out over the deck is straight above the way in, so the two are one tall hole with the middle put back
  const c = p.rooms.get('deck').cuts.s[0];
  const mid = p.rooms.get('deck').w / 2;
  hole = { x: c.x0 - mid, door: c.y1 };
  c.y1 = FLOORS.gap + HIGH;
}
let hole = null;

/** The middle put back. In the deck's cell. */
export function mend(b) {
  const x = hole.x;
  b.at({ x: 0, y: 0, z: 50, ry: Math.PI }, () => {
    const put = (x0, x1, y0, y1, tint, seg) => face(b, 'corrugated', x0, x1, y0, y1, { tint, seg });
    put(x, -x, hole.door, 9, 'cream', 1.6);
    put(x, -x, 9, FLOORS.gap, 'celadon', 2.6);
    for (const s of [-1, 1]) put(s < 0 ? x : WIDE / 2, s < 0 ? -WIDE / 2 : -x, FLOORS.gap, FLOORS.gap + HIGH, 'celadon', 2.6);
    for (const y of [FLOORS.gap - 0.12, FLOORS.gap + HIGH])
      b.box('enamel', { at: [0, y, 0.05], size: [WIDE + 0.5, 0.16, 0.22], tint: 'oxide', bevel: 0.03 });
    for (const s of [-1, 1])
      b.box('enamel', { at: [s * (WIDE / 2 + 0.12), FLOORS.gap, 0.05], size: [0.2, HIGH, 0.18], tint: 'oxide', bevel: 0.03 });
    b.box('enamel', { at: [0, 9 - 0.12, 0.05], size: [-2 * x, 0.24, 0.2], tint: 'cream', bevel: 0.04 });
  });
  b.wall({ at: [0, hole.door, 50.18], size: [-2 * x, FLOORS.gap - hole.door, 0.35], surf: 'metal' });
  b.wall({ at: [0, FLOORS.gap, 50.18], size: [-2 * x, HIGH, 0.1], see: true, noNav: true });
}

export function shaft(b, L) {
  const z = SHAFT.z[0];
  L.portal('shaft', 'deck', [-1.45, FLOORS.gap, 50, 1.45, FLOORS.gap + HIGH, z]);
  b.inCell('shaft', () => {
    // guides for the car, and lamps on the back wall that slide up past it
    for (const s of [-1, 1])
      strut(b, 'steel', [s * (SHAFT.x - 0.06), -0.4, LIFT.z], [s * (SHAFT.x - 0.06), SHAFT.h, LIFT.z], { w: 0.1, t: 0.07, seg: 5 });
    for (const y of [4, 8.8, 13.6, 18.6, 23.4, 28.2, 33, 36.4]) {
      b.glow('box', { at: [1.3, y, SHAFT.z[1] - 0.09], size: [0.5, 0.12, 0.1], tint: 0xffd9a0, power: 7 });
      b.light({ at: [1.3, y, SHAFT.z[1] - 0.25], color: 0xffcf95, power: 5.5, range: 6 });
    }
    for (const [name, y] of Object.entries(FLOORS)) b.at({ x: 0, y, z: z - T }, () => VIEWS[name](b));
  });
}

/** The walls of a floor seen from the shaft: open towards +z. */
function box(b, o = {}) {
  const [x, d, h] = [o.x || 2.1, o.d || DEEP, HIGH + 0.06];
  const q = (m, p, extra) => b.quad(m, { seg: 1.4, ...extra, p: trios(p) });
  q(o.floor || 'lino', [-x, 0, 0.36, x, 0, 0.36, x, 0, -d, -x, 0, -d], { tint: o.tintF || 'oxide' });
  q('enamel', [-x, h, -d, x, h, -d, x, h, 0.36, -x, h, 0.36], { tint: o.tint || 'cream' });
  if (!o.through) q(o.wall || 'enamel', [-x, 0, -d, x, 0, -d, x, h, -d, -x, h, -d], { tint: o.tint || 'cream' });
  q('enamel', [-x, 0, 0, -x, 0, -d, -x, h, -d, -x, h, 0], { tint: o.tint || 'cream' });
  q('enamel', [x, 0, -d, x, 0, 0, x, h, 0, x, h, -d], { tint: o.tint || 'cream' });
  for (const s of [-1, 1]) b.box('enamel', { at: [s * 1.5, 0, 0.3], size: [0.12, HIGH, 0.16], tint: 'oxide', bevel: 0.02 });
  b.box('tread', { at: [0, -0.06, 0.2], size: [2.9, 0.07, 0.4], bevel: 0.01 });
}
const lamp = (b, x, z, power = 9, color = 0xffd49c) => {
  b.glow('sphere', { at: [x, 1.98, z], r: 0.1, tint: color, power: 9, seg: 12, rings: 8 });
  strut(b, 'brass', [x, 2.06, z], [x, HIGH, z], { w: 0.02, t: 0.02 });
  b.light({ at: [x, 1.85, z], color, power, range: 7 });
};

const VIEWS = {
  /** Shirts. Every shirt aboard is the same shirt. */
  laundry(b) {
    box(b, { tintF: 'celadon', tint: 'bone' });
    lamp(b, 0.4, -1.4, 5.5, 0xffe2b8);
    for (const [z, off] of [
      [-0.8, 0],
      [-1.7, 0.3],
      [-2.5, 0.1],
    ]) {
      // prettier-ignore
      rope(b, [-2.05, 1.95, z], [2.05, 1.95, z], { r: 0.012, sag: 0.08 });
      for (let i = 0; i < 6; i++) shirt(b, -1.6 + off + i * 0.58, 1.9, z, i % 5 === 3 ? 'mustard' : 'white');
    }
    sign(b, 'LAUNDRY\nALL SHIRTS ARE\nTHE SAME SHIRT', { at: [-1.35, 0.7, -DEEP + 0.02], h: 0.62, w: 1.1, style: 'plate' });
  },
  /** Pies, resting. */
  pies(b) {
    box(b, { tintF: 'oxide', tint: 'mustard' });
    lamp(b, 0, -0.9, 10, 0xffc27a);
    for (let r = 0; r < 4; r++) {
      const y = 0.42 + r * 0.48;
      b.box('walnut', { at: [0, y, -2.4], size: [3.9, 0.05, 0.9], bevel: 0.012 });
      for (let i = 0; i < 9; i++)
        for (const z of [-2.2, -2.6]) {
          if (r === 2 && i === 4 && z > -2.4) continue; // hers
          b.lathe('leather', {
            at: [-1.72 + i * 0.43, y + 0.05, z],
            tint: 0xb9772f,
            seg: 10,
            profile: pairs([0.13, 0, 0.17, 0.09, 0.15, 0.11, 0.05, 0.13, 0, 0.13]),
          });
        }
    }
    sign(b, 'PIES\nRESTING', { at: [0, 0.52, -1.9], h: 0.4, w: 1, style: 'plate' });
  },
  /** Organ pipes, and somebody's chair. */
  pipes(b) {
    box(b, { tint: 'celadon', tintF: 'slate' });
    lamp(b, -1.1, -1.2, 8);
    for (let i = 0; i < 9; i++) b.cyl(i % 3 ? 'steel' : 'brass', { at: [-1.7 + i * 0.42, 0.1, -2.6], r: 0.12 + (i % 3) * 0.03, h: 2.2, seg: 12 });
    bench(b, { at: [1.1, 0, -1.3], w: 1.4, ry: -0.3 });
    sign(b, 'PLEASE DO NOT\nWAKE THE BASS', { at: [-1.3, 1.1, -2.38], h: 0.36, w: 1.1, style: 'plate' });
  },
  /** Not a floor at all: right through the wall and out over the deck. */
  gap(b) {
    box(b, { d: 4.05, through: true, tint: 'oxide', floor: 'plate', tintF: 'slate' });
  },
  never(b) {
    face(b, 'enamel', -1.5, 1.5, 0, HIGH, { tint: 'slate', z: 0.1, seg: 1.2 });
    for (let r = 0; r < 6; r++)
      for (let i = 0; i < 6; i++)
        b.box('iron', { at: [-1.3 + i * 0.52 + (r % 2) * 0.12, r * 0.4 + 0.01, 0.12], size: [0.49, 0.37, 0.09], tint: 0x8a5a44, bevel: 0.02 });
    sign(b, 'THIS FLOOR IS\nFOR NEXT YEAR', { at: [0, 0.95, 0.19], h: 0.5, w: 1.5, style: 'plate' });
  },
  /** Lost property. */
  hats(b) {
    box(b, { tint: 'bone', tintF: 'bottle' });
    lamp(b, 0.7, -1.2, 9);
    for (let r = 0; r < 3; r++) {
      const y = 0.5 + r * 0.55;
      b.box('walnut', { at: [0, y, -2.5], size: [3.9, 0.05, 0.7], bevel: 0.012 });
      for (let i = 0; i < 7; i++) {
        const tint = ['bottle', 'soot', 'oxide', 'slate', 'mustard'][(i * 3 + r) % 5];
        b.lathe('cloth', {
          at: [-1.65 + i * 0.55, y + 0.05, -2.45],
          tint,
          seg: 14,
          profile: pairs([0.2, 0, 0.21, 0.02, 0.12, 0.03, 0.115, 0.16, 0.08, 0.19, 0, 0.19]),
        });
      }
    }
    crate(b, { at: [-1.3, 0, -1.4], label: 'GLOVES, LEFT' });
    sign(b, 'LOST HATS\nONE PER HEAD', { at: [0.6, 0.62, -2.08], h: 0.36, w: 1, style: 'plate' });
  },
};
function shirt(b, x, y, z, tint) {
  const s = 0.2;
  b.quad('cloth', { tint, seg: 9, p: trios([x - s, y - 0.72, z, x + s, y - 0.72, z, x + s, y, z, x - s, y, z]) });
  b.quad('cloth', { tint, seg: 9, p: trios([x + s, y - 0.72, z, x - s, y - 0.72, z, x - s, y, z, x + s, y, z]) });
  for (const e of [-1, 1]) {
    const p = trios([x + e * s, y - 0.3, z, x + e * (s + 0.1), y - 0.5, z, x + e * (s + 0.17), y - 0.42, z, x + e * s, y - 0.02, z]);
    b.quad('cloth', { tint, seg: 9, p }).quad('cloth', { tint, seg: 9, p: [p[1], p[0], p[3], p[2]] });
  }
}

// ---- the car -------------------------------------------------------------------------------------------------------------
const R = LIFT.half;
const TALL = 2.45;

function carBody(b) {
  b.box('iron', { at: [0, -0.16, 0], size: [2 * R + 0.12, 0.14, 2 * R + 0.12], tint: 'soot', bevel: 0.02 });
  b.box('walnut', { at: [0, -0.02, 0], size: [2 * R, 0.02, 2 * R], bevel: 0 });
  for (let i = -2; i <= 2; i++) b.box('brass', { at: [i * 0.55, 0, 0], size: [0.018, 0.006, 2 * R - 0.1], bevel: 0 });
  b.box('enamel', { at: [0, TALL, 0], size: [2 * R + 0.1, 0.1, 2 * R + 0.1], tint: 'cream', bevel: 0.03 });
  const panel = (x, z, w, turn) =>
    b.at({ x, z, ry: turn }, () => {
      b.box('walnut', { at: [0, 0, 0], size: [w, 1.02, 0.05], bevel: 0.01 });
      for (let i = 0; i < 4; i++)
        b.box('walnut', { at: [-w / 2 + (w * (i + 0.5)) / 4, 0.14, 0.03], size: [w / 4 - 0.12, 0.72, 0.02], tint: 0xa06a3c, bevel: 0.02 });
      b.box('brass', { at: [0, 1.02, 0.02], size: [w, 0.04, 0.08], bevel: 0.01 });
      b.box('enamel', { at: [0, 1.06, 0], size: [w, TALL - 1.06, 0.04], tint: 'cream', bevel: 0 });
      b.cyl('brass', { at: [-w / 2 + 0.15, 1.2, 0.08], r: 0.018, h: w - 0.3, seg: 8, rot: [0, 0, -Math.PI / 2] });
    });
  panel(-R, 0, 2 * R, Math.PI / 2);
  panel(R, 0, 2 * R, -Math.PI / 2);
  panel(0, R, 2 * R, Math.PI);
  for (const s of [-1, 1]) b.box('enamel', { at: [s * (R - 0.05), 0, -R + 0.02], size: [0.14, TALL, 0.12], tint: 'oxide', bevel: 0.02 });
  b.box('enamel', { at: [0, TALL - 0.24, -R + 0.02], size: [2 * R, 0.24, 0.12], tint: 'oxide', bevel: 0.02 });
  // a dome lamp that has always been about to be cleaned
  b.lathe('brass', { at: [0, TALL - 0.1, 0], profile: pairs([0.24, 0, 0.26, 0.04, 0.2, 0.1, 0, 0.1]), seg: 20 });
  b.sphere('glowing', { at: [0, TALL - 0.2, 0], r: 0.16, sy: 0.5, tint: 0xffd49a, power: 6, seg: 16, rings: 8 });
  // the stool she has got
  b.at({ x: 0.92, z: 0.62 }, () => {
    b.cyl('walnut', { at: [0, 0.42, 0], r: 0.19, h: 0.05, seg: 18 });
    for (let i = 0; i < 3; i++) b.at({ ry: i * 2.1 }, () => strut(b, 'walnut', [0.13, 0.42, 0], [0.2, 0, 0], { w: 0.035, t: 0.035 }));
  });
}
/** The folding gate, shut. Drawn as one side of a lattice and squashed to open it. */
function gateHalf(b) {
  const w = R - 0.1;
  const n = 6;
  for (let i = 0; i <= n; i++) b.box('brass', { at: [(w * i) / n, 0.02, 0], size: [0.022, TALL - 0.3, 0.03], bevel: 0.004 });
  for (let i = 0; i < n; i++)
    for (let r = 0; r < 5; r++) {
      const [x0, x1] = [(w * i) / n, (w * (i + 1)) / n];
      const y = 0.12 + r * 0.42;
      const up = (i + r) % 2 ? [y, y + 0.42] : [y + 0.42, y];
      strut(b, 'steel', [x0, up[0], 0.012], [x1, up[1], 0.012], { w: 0.016, t: 0.006, up: [0, 0, 1] });
    }
}

const shapes = {};
const shape = (key, fn) => {
  if (!shapes[key]) {
    const b = new ModelBuilder();
    fn(b);
    shapes[key] = b.geometry();
  }
  return shapes[key];
};

/** The service lift. It goes down slowly, arrives with a sigh, and does not open until it has had a signature. */
export class Car {
  constructor(L) {
    this.L = L;
    this.G = L.G;
    const wall = (x, z, hx, hz, see) => ({ c: [x, 1.25, z], h: [hx, 1.25, hz], see });
    this.m = new Mover(L, {
      at: [LIFT.x, 0, LIFT.z],
      mesh: new THREE.Group(),
      cols: [
        { c: [0, -0.1, 0], h: [R + 0.05, 0.1, R + 0.05], surf: 'wood' },
        wall(-R - 0.05, 0, 0.08, R + 0.1),
        wall(R + 0.05, 0, 0.08, R + 0.1),
        wall(0, R + 0.05, R + 0.1, 0.08),
        wall(0, -R - 0.02, R, 0.05, true),
        { c: [0, TALL + 0.06, 0], h: [R, 0.06, R] },
      ],
    });
    this.gate = this.m.cols[4];
    this.u = L.G.engine.mats.actorUniforms();
    this.mat = L.G.engine.mats.actor(this.u, {});
    const root = (this.root = this.m.root);
    root.add(new THREE.Mesh(shape('car', carBody), this.mat));
    this.halves = [-1, 1].map((s) => {
      const m = new THREE.Mesh(shape('gate', gateHalf), this.mat);
      m.position.set(s * (R - 0.08), 0, -R);
      m.scale.x = -s;
      root.add(m);
      return m;
    });
    this.k = 0; // the gate: 0 shut
    this.to = 0;
    this.v = 0;
    this.sway = 0;
    L.add({ root: new THREE.Group(), update: (dt) => this.update(dt), dispose: () => this.mat.dispose() });
  }
  get y() {
    return this.m.pos.y;
  }
  /** Hang it at a height, still. */
  set(y, open = 0) {
    this.m.pos.y = y;
    this.m._place();
    this.k = this.to = open;
    this._gate();
    return this;
  }
  start() {
    this.goal = 0;
    this.want = 1.02;
    this.hum = this.G.audio?.loop?.('w2:lift', 'lift_run', this.m.pos, { vol: 0.55, range: 30 });
    this.G.audio?.at?.('lift_start', this.m.pos, { vol: 0.7, range: 30 });
    return new Promise((ok) => (this.ok = ok));
  }
  open() {
    this.to = 1;
    this.G.audio?.at?.('latch', { x: 0, y: 1.2, z: LIFT.z - R }, { vol: 0.8, range: 20 });
  }
  update(dt) {
    const p = this.m.pos;
    this.L.light(this.u, p.x, p.y + 1.5, p.z - 0.4);
    if (this.k !== this.to) {
      this.k = damp(this.k, this.to, 5, dt);
      if (Math.abs(this.k - this.to) < 0.004) this.k = this.to;
      this._gate();
    }
    if (this.goal === undefined || dt <= 0) return;
    // ease off over the last three metres, so that the floor comes up to meet it
    const left = p.y - this.goal;
    this.v = damp(this.v, this.want * clamp(left / 2.6, 0.12, 1), 2.4, dt);
    const y = Math.max(this.goal, p.y - this.v * dt);
    this.m.vel[1] = (y - p.y) / dt;
    p.y = y;
    this.m._place();
    this.hum?.set?.({ rate: 0.7 + this.v * 0.3, vol: 0.2 + this.v * 0.4 });
    if (y > this.goal) return;
    this.goal = undefined;
    this.v = this.m.vel[1] = 0;
    this.hum?.stop?.(0.3);
    this.hum = null;
    this.G.audio?.at?.('lift_stop', p, { vol: 0.8, range: 30 });
    if (!this.G.settings.reduce) this.G.player.shake(0.12);
    this.ok?.();
  }
  _gate() {
    const k = smooth(this.k);
    this.halves.forEach((m, i) => (m.scale.x = (i ? -1 : 1) * (1 - 0.86 * k)));
    this.gate.on = this.k < 0.6;
  }
}
