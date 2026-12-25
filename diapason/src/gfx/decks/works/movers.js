// Doors that move: shutters that telescope into their lintel, things on hinges, the tram's doors, straps that swing.
import * as THREE from 'three';
import { Mover } from '../../../world/mover.js';
import { addUse } from '../../../world/script.js';
import { ModelBuilder } from '../../builder.js';
import { clamp, smooth, Spring } from '../../../core/util.js';
import { sign } from '../../kit.js';
import { cShape, chain, pairs, rivets, section, spaced, strut, tone } from './common.js';
import { place } from './ironwork.js';
import { TRAM, strapRow, tramDoor } from './tram.js';

const GAP = 0.065; // between one leaf and the next

/** One leaf of a telescoping shutter. Model. Origin bottom centre, face toward +z. o: w, h, look ('crib': bottle and brass | 'blast': steel and
 * yellow), i (0 = the lowest) */
export function shutterLeaf(b, o) {
  const { w, h } = o;
  const blast = o.look === 'blast';
  const t = 0.045;
  const main = tone(b, blast ? 0x9aa29e : 'bottle');
  b.box(blast ? 'steel' : 'enamel', { size: [w, h, t], tint: main, bevel: 0.006, seg: 1.2 });
  const n = Math.max(2, Math.round(w / (blast ? 0.5 : 0.34)));
  for (const s of [-1, 1]) {
    const z = s * (t / 2);
    for (let i = 0; i < n; i++) {
      const x = w * (-0.5 + (i + 0.5) / n);
      if (blast)
        strut(b, 'steel', [x - 0.16, 0.12, z], [x + 0.16, h - 0.1, z], {
          w: 0.07,
          t: 0.02,
          up: [0, 0, s],
          tint: tone(b, 0x5c6461),
          skip: [s > 0 ? 0 : 2],
        });
      else
        strut(b, 'enamel', [x, 0.1, z], [x, h - 0.07, z], {
          w: (w / n) * 0.62,
          t: 0.014,
          up: [0, 0, s],
          tint: main,
          skip: [s > 0 ? 0 : 2],
          caps: true,
        });
    }
    strut(b, blast ? 'steel' : 'brass', [-w / 2, h - 0.035, z], [w / 2, h - 0.035, z], { w: 0.05, t: 0.018, up: [0, 0, s] });
  }
  if (o.i) return strut(b, blast ? 'steel' : 'brass', [-w / 2, 0.03, t / 2], [w / 2, 0.03, t / 2], { w: 0.05, t: 0.018, up: [0, 0, 1] });
  // the bottom rail takes the knocks
  b.box(blast ? 'enamel' : 'brass', { at: [0, 0, 0], size: [w, 0.085, t + 0.05], tint: blast ? tone(b, 'mustard') : undefined, bevel: 0.012 });
  if (blast)
    for (const s of [-1, 1])
      for (let i = 0; i < n * 2; i++)
        strut(
          b,
          'enamel',
          [w * (-0.5 + (i + 0.3) / (n * 2)), 0.018, s * (t / 2 + 0.025)],
          [w * (-0.5 + (i + 0.7) / (n * 2)), 0.067, s * (t / 2 + 0.025)],
          { w: 0.055, t: 0.004, up: [0, 0, s], tint: 'ink', skip: [s > 0 ? 0 : 2] },
        );
  b.box('rubber', { at: [0, -0.012, 0], size: [w, 0.016, t], tint: 'ink', bevel: 0 });
}
/** Channels, housing and sill for a Shutter; stands against a wall opening, all of it on the +z side of `at` (middle of the sill). Same at, ry, w,
 * h, n and look as the Shutter.
 *  o also: text (sign on the housing), lamps (true for blast: two amber lamps in the alert group) */
export function shutterFrame(b, o) {
  const w = o.w || 2.4;
  const h = o.h || 2.6;
  const n = o.n || 3;
  const blast = o.look === 'blast';
  const D = n * GAP + 0.1;
  const H = h / n + 0.24;
  const tint = blast ? 0x9aa29e : 'bottle';
  b.at(place(o), () => {
    for (const s of [-1, 1]) {
      section(b, blast ? 'steel' : 'enamel', [s * (w / 2 + 0.05), 0, D / 2 + 0.004], [s * (w / 2 + 0.05), h, D / 2 + 0.004], cShape(D, 0.12, 0.024), {
        up: [-s, 0, 0],
        tint,
        seg: 1,
      });
      b.box('iron', { at: [s * (w / 2 + 0.07), 0, D / 2], size: [0.24, 0.16, D + 0.06], tint: 'ink', bevel: 0.02 });
      rivets(b, spaced([s * (w / 2 + 0.05), 0.3, D + 0.001], [s * (w / 2 + 0.05), h - 0.1, D + 0.001], 0.4), [0, 0, 1], {
        mat: blast ? 'steel' : 'brass',
        r: 0.016,
      });
      b.wall({ at: [s * (w / 2 + 0.08), 0, D / 2], size: [0.16, h, D] });
      if (!blast) {
        chain(b, [s * (w / 2 + 0.24), h + 0.3, 0.1], [s * (w / 2 + 0.24), 1.35, 0.1], { r: 0.02, pitch: 0.11 });
        b.lathe('iron', {
          at: [s * (w / 2 + 0.24), 0.86, 0.1],
          tint: 'soot',
          seg: 10,
          profile: pairs([0, 0, 0.06, 0.01, 0.065, 0.04, 0.065, 0.42, 0.05, 0.46, 0.012, 0.5]),
        });
      }
    }
    b.box(blast ? 'steel' : 'enamel', {
      at: [0, h - 0.005, D / 2],
      size: [w + (blast ? 0.36 : 0.66), H + 0.005, D + 0.08],
      tint,
      bevel: 0.035,
      seg: 1.2,
    });
    b.box('brass', { at: [0, h + 0.05, D + 0.045], size: [w + (blast ? 0.3 : 0.6), 0.03, 0.02], bevel: 0.006 });
    rivets(b, spaced([-w / 2, h + H - 0.07, D + 0.041], [w / 2, h + H - 0.07, D + 0.041], 0.3), [0, 0, 1], {
      mat: blast ? 'steel' : 'brass',
      r: 0.016,
    });
    if (o.text)
      sign(b, o.text, {
        at: [0, h + 0.16, D + 0.041],
        h: Math.min(0.5, H - 0.32),
        w: Math.min(w * 0.86, 3),
        style: blast ? 'stencil' : 'station',
        fg: blast ? '#e6c25a' : undefined,
      });
    b.box('tread', { at: [0, 0, D / 2 + 0.004], size: [w - 0.024, 0.016, D - 0.01], bevel: 0.004, skip: 'y-' });
    if (o.lamps ?? blast)
      for (const s of [-1, 1]) {
        b.cyl('iron', { at: [s * (w / 2 + 0.05), h + H, D / 2], r: 0.09, h: 0.05, tint: 'ink', seg: 10 });
        b.glow('sphere', { at: [s * (w / 2 + 0.05), h + H + 0.1, D / 2], r: 0.075, tint: 0xffa02a, power: 7, group: 1, seg: 10, rings: 6 });
        b.light({ at: [s * (w / 2 + 0.05), h + H + 0.1, D + 0.4], color: 0xffa02a, power: 7, range: 7, group: 'alert' });
      }
    b.wall({ at: [0, h, D / 2], size: [w + 0.4, H, D], noNav: true });
  });
}
/**
 * A shutter that goes up into its lintel, each leaf picking up the next. new Shutter(L, { at (middle of the sill), ry, w (2.4), h (2.6), n (3
 * leaves), look ('crib' | 'blast'), open (0), id, onMove(v) })
 * to(v, seconds) returns a promise; set(v); open (0..1). Give it `id` and use the same id for the portal: what is behind it is not drawn while it
 * is shut.
 */
export class Shutter {
  constructor(L, o) {
    this.L = L;
    this.o = o;
    const w = (this.w = o.w || 2.4);
    const h = (this.h = o.h || 2.6);
    const n = (this.n = o.n || 3);
    const lh = h / n + 0.06;
    const [s, c] = [Math.sin(o.ry || 0), Math.cos(o.ry || 0)];
    this.leaves = Array.from({ length: n }, (_, i) => {
      const z = n * GAP + 0.02 - i * GAP;
      const m = new Mover(L, {
        at: [o.at[0] + s * z, o.at[1], o.at[2] + c * z],
        ry: o.ry || 0,
        build: (b) => shutterLeaf(b, { w: w + 0.06, h: lh, look: o.look, i }),
        cols: [{ c: [0, lh / 2, 0], h: [w / 2 + 0.03, lh / 2, 0.03] }],
      });
      L.light(m.u, m.pos.x + s * 0.6, m.pos.y + h * 0.5, m.pos.z + c * 0.6);
      return m;
    });
    this.open = 0;
    this.set(o.open || 0);
    if (o.id) L.doors.set(o.id, this);
    L.add(this);
  }
  /** True only when no light could get past. */
  get shut() {
    return this.open < 0.01 && !this.job;
  }
  set(v) {
    this.open = v;
    this.leaves.forEach((m, i) => {
      m.pos.y = this.o.at[1] + Math.max((i * this.h) / this.n, v * (this.h + 0.02));
      m._place();
    });
    this.o.onMove?.(v);
  }
  to(v, sec = 2.4) {
    this.job?.ok();
    return new Promise((ok) => (this.job = { from: this.open, to: v, t: 0, sec: Math.max(0.01, sec), ok }));
  }
  update(dt) {
    const j = this.job;
    if (!j) return;
    j.t = Math.min(1, j.t + dt / j.sec);
    this.set(j.from + (j.to - j.from) * smooth(j.t));
    if (j.t < 1) return;
    this.job = null;
    j.ok();
  }
}
/**
 * Anything on a hinge: cell doors, wedge doors, lockers, lids. new Hinged(L, { at (middle of the sill when shut), ry (the way it faces), w, h, t
 * (0.05), hinge ('left' | 'right' as you face it),
 *  angle (1.9; negative = away from you), build(b) (any of the door models, centred), open (0), label (adds a Use prompt), sec (0.8), solid
 *  (true), locked, onUse(open), id })
 * to(v, seconds) -> promise; toggle(); open (0..1)
 */
export class Hinged {
  constructor(L, o) {
    this.L = L;
    this.o = o;
    const k = o.hinge === 'right' ? -1 : 1; // the hinge is on this side, the door reaches the other way
    const ry = o.ry || 0;
    const half = o.w / 2;
    this.k = k;
    this.ry = ry;
    this.sec = o.sec || 0.8;
    this.m = new Mover(L, {
      at: [o.at[0] - k * Math.cos(ry) * half, o.at[1], o.at[2] + k * Math.sin(ry) * half],
      ry,
      build: (b) => b.at({ x: k * half }, () => o.build(b)),
      cols: o.solid === false ? [] : [{ c: [k * half, o.h / 2, 0], h: [half, o.h / 2, (o.t || 0.05) / 2], surf: o.surf }],
    });
    const f = [o.at[0] + Math.sin(ry) * 0.35, o.at[1] + o.h * 0.6, o.at[2] + Math.cos(ry) * 0.35];
    L.light(this.m.u, ...f);
    this.open = 0;
    this.set(o.open || 0);
    if (o.id) L.doors.set(o.id, this);
    if (o.label)
      this.use = addUse(L, {
        pos: [f[0], o.at[1] + Math.min(1.2, o.h * 0.6), f[2]],
        label: o.label,
        locked: o.locked,
        reach: 1.9,
        fn: () => (o.onUse ? o.onUse(this) : this.toggle()),
      });
  }
  get shut() {
    return this.open < 0.01 && !this.m.job;
  }
  angleAt(v) {
    return this.ry - this.k * (this.o.angle ?? 1.9) * v;
  }
  set(v) {
    this.open = v;
    this.m.ry = this.angleAt(v);
    this.m._place();
  }
  to(v, sec = this.sec) {
    this.open = v;
    return this.m.moveTo(this.m.pos.toArray(), sec, { ry: this.angleAt(v) });
  }
  toggle() {
    return this.to(this.open > 0.5 ? 0 : 1);
  }
}
/** The tram's two doors. new TramDoors(L, { at, ry }) with the same at and ry as tramCar. to(v, seconds), set(v), open; id as for Shutter. */
export class TramDoors {
  constructor(L, o) {
    this.L = L;
    const ry = o.ry || 0;
    const [s, c] = [Math.sin(ry), Math.cos(ry)];
    const w = TRAM.door / 2 + 0.03;
    // the leaf's own x runs along the car, its face looks out along the car's +x
    this.base = [-1, 1].map((k) => [k, k * (w / 2 + 0.003)]);
    this.at = (z) => {
      const x = TRAM.w / 2 + 0.035;
      return [o.at[0] + c * x + s * z, o.at[1], o.at[2] - s * x + c * z];
    };
    this.leaves = this.base.map(([k, z]) => {
      const m = new Mover(L, {
        at: this.at(z),
        ry: ry + Math.PI / 2,
        build: (b) => tramDoor(b, { hand: k }),
        cols: [
          { c: [0, 0.45, 0.02], h: [w / 2, 0.45, 0.03] },
          { c: [0, 1.5, 0.02], h: [w / 2, 0.6, 0.03], see: true, surf: 'glass' },
        ],
      });
      L.light(m.u, ...this.at(z).map((q, i) => q + [-c * 0.5, 1.2, s * 0.5][i]));
      return m;
    });
    this.open = 0;
    this.set(o.open || 0);
    if (o.id) L.doors.set(o.id, this);
  }
  get shut() {
    return this.open < 0.01 && !this.leaves[0].job;
  }
  z(i, v) {
    const [k, z] = this.base[i];
    return this.at(z + k * v * (TRAM.door / 2 - 0.02));
  }
  set(v) {
    this.open = v;
    this.leaves.forEach((m, i) => {
      m.pos.fromArray(this.z(i, v));
      m._place();
    });
  }
  to(v, sec = 1.6) {
    this.open = v;
    return Promise.all(this.leaves.map((m, i) => m.moveTo(this.z(i, v), sec)));
  }
}
/** Straps that swing with the ride. new TramStraps(L, { at, ry }) with the same at and ry as tramCar, and tramCar(b, { straps: false }).
 *  push(a): a jolt sideways, 1 is a good one; lean: steady tilt in radians (a long curve); idle: how much it trembles by itself (1). */
export class TramStraps {
  constructor(L, o) {
    this.rows = [-1, 1].map((k) => {
      const b = new ModelBuilder();
      strapRow(b, { len: (TRAM.len / 2 - 0.76) * 1.86, n: o.n || 14 });
      const u = L.G.engine.mats.actorUniforms();
      const g = new THREE.Group();
      g.position.set(k * 0.5, 2.3, 0);
      g.add(new THREE.Mesh(b.geometry(), L.G.engine.mats.actor(u, {})));
      const root = new THREE.Group();
      root.position.fromArray(o.at);
      root.rotation.y = o.ry || 0;
      root.add(g);
      (L.cellAt(o.at[0], o.at[1] + 1, o.at[2])?.group || L.scene).add(root);
      L.light(u, o.at[0], o.at[1] + 1.9, o.at[2]);
      return { g, root, spring: new Spring(38 + k * 3, 1.5, 0) };
    });
    this.lean = 0;
    this.idle = o.idle ?? 1;
    this.t = 0;
    L.add(this);
  }
  push(a = 1) {
    for (const r of this.rows) r.spring.kick(a * 1.6);
  }
  update(dt) {
    this.t += dt;
    this.rows.forEach((r, i) => {
      r.spring.target = this.lean + (Math.sin(this.t * 1.7 + i) + Math.sin(this.t * 4.1 + i * 2)) * 0.012 * this.idle;
      r.g.rotation.z = clamp(r.spring.step(dt), -0.9, 0.9);
    });
  }
  dispose() {
    for (const r of this.rows) {
      r.g.children[0].geometry.dispose();
      r.g.children[0].material.dispose();
      r.root.removeFromParent();
    }
  }
}
