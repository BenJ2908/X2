// The funicular up the outer tine: a car like a small theatre, the way it runs on, and what makes it go.
import { Mover } from '../../../world/mover.js';
import { bend, isModel, mat, pairs, rect, section, slab, strut, tone, trios } from './common.js';
import { place } from './ironwork.js';

const RIB = 0x7c3a2c;
/** Sizes of the funicular: slope (radians), terraces with their depth and rise, width, room above each terrace, width of the way out at either end.
 * The car is terraces x deep long: 2.4 m either way from its origin, and its top terrace is 1.6 m above its lowest. */
export const FUNI = { slope: Math.atan(0.5), terraces: 3, deep: 1.6, rise: 0.8, w: 2.6, h: 2.25, door: 1.1 };
/** Where terrace i's floor is in the car's own frame: [z of its middle, y]. The car climbs toward -z; terrace 0 is the lowest. */
const terrace = (i) => [FUNI.deep * (1 - i), FUNI.rise * i];
const AISLE = 0.46; // half the width of the way up the middle
/** Colliders of a funicularCar, for a Mover's `cols`. The one with `tilt` is the ramp up the middle: Mover cannot lean a box by itself, so
 * Funicular does it. */
export function funicularCols() {
  const { deep, rise, w, slope, terraces: n } = FUNI;
  const cols = [];
  const box = (x, y, z, sx, sy, sz, o) => cols.push({ c: [x, y, z], h: [sx / 2, sy / 2, sz / 2], ...o });
  const bench = w / 2 - AISLE;
  const top = rise * (n - 1);
  const end = (n * deep) / 2;
  box(0, -0.1, end - deep / 4 + 0.1, w, 0.2, deep / 2 + 0.2, { surf: 'metal' });
  box(0, top - 0.1, -end + deep / 4 - 0.1, w, 0.2, deep / 2 + 0.2, { surf: 'metal' });
  box(0, top / 2 - 0.05 * Math.cos(slope), -0.05 * Math.sin(slope), AISLE * 2 + 0.1, 0.1, ((n - 1) * deep) / Math.cos(slope) + 0.04, {
    surf: 'metal',
    tilt: slope,
  });
  for (let i = 0; i < n; i++) {
    const [z, y] = terrace(i);
    for (const s of [-1, 1]) {
      box(s * (AISLE + bench / 2 + 0.03), y + 0.4, z, bench - 0.06, 1.0, deep, { surf: 'leather' });
      box(s * (w / 2), y + 0.45, z, 0.08, 0.9 + rise, deep, {});
      box(s * (w / 2), y + 1.6, z, 0.08, 1.4, deep, { see: true, surf: 'glass' });
    }
  }
  const side = w / 2 - FUNI.door / 2;
  for (const [z, y] of [
    [end, 0],
    [-end, top],
  ])
    for (const s of [-1, 1]) {
      box(s * (w / 2 - side / 2), y + 0.45, z, side, 0.9, 0.08, {});
      box(s * (w / 2 - side / 2), y + 1.6, z, side, 1.4, 0.08, { see: true, surf: 'glass' });
    }
  return cols;
}
/** Both. Funicular car: three terraces like a small theatre, benches on each, windows that lean with the hill, a way out at the bottom end (z +2.4,
 * floor 0) and at the top end (z -2.4, floor +1.6). It climbs toward -z; origin at the level of its lowest terrace, in the middle of its length.
 * o: tint ('oxblood'), glass (true), solid (true; static only) */
export function funicularCar(b, o = {}) {
  const { deep, rise, w, terraces: n, slope } = FUNI;
  const paint = tone(b, o.tint || 'oxblood');
  const cream = tone(b, 'cream', 0.8);
  const wood = 'walnut';
  const x = w / 2;
  const zA = (deep * n) / 2; // lower end
  const L = deep * n;
  const y = (z) => ((zA - z) / L) * rise * n - rise * 0.5; // the line the body leans along
  const lean = [0, Math.cos(slope), Math.sin(slope)];
  const side = (y0, y1, s, m, tint, off, in_) => {
    const P = trios([s * off, y(zA) + y0, zA, s * off, y(-zA) + y0, -zA, s * off, y(-zA) + y1, -zA, s * off, y(zA) + y1, zA]);
    b.quad(mat(b, m), { tint, seg: 1.4, p: s > 0 === !in_ ? P : [P[1], P[0], P[3], P[2]] });
  };
  for (const s of [-1, 1]) {
    side(-0.35, 1.05, s, 'enamel', paint, x, false);
    side(-0.1, 1.05, s, wood, undefined, x - 0.05, true);
    side(2.0, 2.45, s, 'enamel', cream, x, false);
    side(2.0, 2.45, s, 'enamel', cream, x - 0.05, true);
    for (const v of [1.03, 1.98])
      strut(b, v < 1.5 ? 'brass' : wood, [s * (x - 0.02), y(zA) + v + 0.02, zA], [s * (x - 0.02), y(-zA) + v + 0.02, -zA], {
        w: 0.12,
        t: 0.05,
        up: lean,
        seg: 1.8,
      });
    for (let i = 0; i <= n; i++) {
      const z = zA - (L * i) / n;
      b.box(wood, { at: [s * (x - 0.025), y(z) + 1.0, z - (i ? (i === n ? -0.05 : 0) : 0.05)], size: [0.07, 1.04, 0.1], bevel: 0.012 });
    }
    if (o.glass !== false) side(1.05, 2.0, s, 'glass', undefined, x - 0.025, false);
  }
  // roof, leaning with the rest
  const roof = [
    [-x - 0.06, 2.42],
    [-x * 0.8, 2.58],
    [-x * 0.4, 2.68],
    [0, 2.71],
    [x * 0.4, 2.68],
    [x * 0.8, 2.58],
    [x + 0.06, 2.42],
  ];
  for (let i = 0; i + 1 < roof.length; i++) {
    const [p, q] = [roof[i], roof[i + 1]];
    const at = (k, z, d) => [k[0], y(z) + k[1] - d, z];
    b.quad('enamel', { tint: paint, seg: 2, p: [at(p, zA + 0.1, 0), at(q, zA + 0.1, 0), at(q, -zA - 0.1, 0), at(p, -zA - 0.1, 0)] });
    b.quad('enamel', { tint: cream, seg: 1.2, p: [at(q, zA, 0.05), at(p, zA, 0.05), at(p, -zA, 0.05), at(q, -zA, 0.05)] });
  }
  // up the middle a ramp with cleats, at the slope of the hill; the benches stand on terraces either side of it
  const tread = mat(b, 'tread');
  const top = rise * (n - 1);
  const half = zA - deep / 2; // where the ramp starts and ends
  for (const [z, fy] of [
    [zA - deep / 4, 0],
    [-zA + deep / 4, top],
  ])
    b.box(tread, { at: [0, fy - 0.05, z], size: [AISLE * 2, 0.05, deep / 2], bevel: 0.006 });
  b.at({ y: 0, z: half, rx: slope }, () => {
    const run = (half * 2) / Math.cos(slope);
    b.box(tread, { at: [0, -0.05, -run / 2], size: [AISLE * 2, 0.05, run], bevel: 0.006, seg: 0.9 });
    for (let k = 0; k < 11; k++)
      b.box('brass', { at: [0, 0, -0.12 - (k * (run - 0.24)) / 10], size: [AISLE * 2 - 0.08, 0.014, 0.035], bevel: 0.004, skip: 'y-' });
    for (const s of [-1, 1]) b.box(wood, { at: [s * (AISLE + 0.025), -0.44, -run / 2], size: [0.05, 0.56, run + 0.1], bevel: 0.01 });
  });
  const bw = x - 0.05 - AISLE - 0.05; // width of a terrace
  for (let i = 0; i < n; i++) {
    const [z, fy] = terrace(i);
    for (const s of [-1, 1]) {
      const m = s * (AISLE + 0.05 + bw / 2);
      b.box(tread, { at: [m, fy - 0.05, z], size: [bw, 0.05, deep], bevel: 0.006, seg: 0.9 });
      b.box('brass', { at: [m, fy - 0.045, z + deep / 2 - 0.01], size: [bw - 0.02, 0.05, 0.03], bevel: 0.006 });
      if (i)
        b.quad(wood, {
          nu: 2,
          nv: 1,
          p: trios([
            m - bw / 2,
            fy - rise,
            z + deep / 2,
            m + bw / 2,
            fy - rise,
            z + deep / 2,
            m + bw / 2,
            fy - 0.05,
            z + deep / 2,
            m - bw / 2,
            fy - 0.05,
            z + deep / 2,
          ]),
        });
      b.box('leather', { at: [m, fy + 0.4, z - 0.34], size: [bw - 0.02, 0.1, 0.44], tint: tone(b, 'bottle'), bevel: 0.03 });
      b.box('leather', { at: [m, fy + 0.52, z - 0.58], rot: [-0.16, 0, 0], size: [bw - 0.02, 0.46, 0.09], tint: tone(b, 'bottle'), bevel: 0.03 });
      b.box('iron', { at: [m, fy, z - 0.36], size: [bw - 0.2, 0.4, 0.06], tint: 'ink', bevel: 0.01 });
    }
    b.box('brass', { at: [0, y(z) + 2.6, z], size: [0.34, 0.05, 0.16], bevel: 0.012 });
    if (isModel(b)) b.box('glowing', { at: [0, y(z) + 2.56, z], size: [0.28, 0.04, 0.11], tint: 0xffd9a0, power: 5, bevel: 0 });
    else {
      b.glow('box', { at: [0, y(z) + 2.56, z], size: [0.28, 0.04, 0.11], tint: 0xffd9a0, power: 5 });
      b.light({ at: [0, y(z) + 2.35, z], color: 0xffd9a0, power: 3, range: 5, size: 0.2 });
    }
  }
  // ends: a way out in the middle, a lamp either side of it. The floors there are not where the leaning line is, so these stand on the floors.
  const q = FUNI.door / 2;
  for (const s of [-1, 1]) {
    const f = s > 0 ? 0 : rise * (n - 1);
    b.at({ y: f, z: s * zA, ry: s > 0 ? 0 : Math.PI }, () => {
      const pane = (x - q - 0.09) / 2;
      for (const u of [-1, 1]) {
        const m = u * (q + 0.05 + pane);
        b.box('enamel', { at: [m, -0.3, -0.03], size: [pane * 2 + 0.05, 1.3, 0.06], tint: paint, bevel: 0.012 });
        b.box(wood, { at: [m, 0, -0.075], size: [pane * 2, 0.98, 0.03], bevel: 0, skip: 'y-' });
        b.box(wood, { at: [u * (q + 0.045), -0.02, -0.04], size: [0.09, 2.1, 0.1], bevel: 0.012 });
        if (o.glass !== false)
          b.quad(mat(b, 'glass'), {
            nu: 1,
            nv: 1,
            p: trios([m - pane, 0.99, -0.03, m + pane, 0.99, -0.03, m + pane, 2.05, -0.03, m - pane, 2.05, -0.03]),
          });
        b.box('brass', { at: [m, 0.98, -0.035], size: [pane * 2, 0.03, 0.1], bevel: 0.008 });
        b.lathe('brass', { at: [m, 0.42, 0], rot: [Math.PI / 2, 0, 0], seg: 12, crease: 0.5, profile: pairs([0.12, 0, 0.12, 0.05, 0.095, 0.06]) });
        const lens = {
          at: [m, 0.42, 0.045],
          rot: [Math.PI / 2, 0, 0],
          seg: 12,
          tint: s < 0 ? 0xffe9c4 : 0xc8341c,
          power: 5,
          profile: pairs([0.097, 0, 0.06, 0.02, 0, 0.026]),
        };
        if (isModel(b)) b.lathe('glowing', lens);
        else b.glow('lathe', lens);
      }
      b.box('enamel', { at: [0, 2.05, -0.03], size: [w, 0.62, 0.06], tint: cream, bevel: 0.012 });
      b.box('brass', { at: [0, -0.02, -0.03], size: [q * 2, 0.024, 0.1], bevel: 0.006 });
      b.lathe('brass', {
        at: [0, 2.36, 0],
        rot: [Math.PI / 2, 0, 0],
        seg: 16,
        crease: 0.8,
        profile: pairs([0.05, 0, 0.17, 0.01, 0.16, 0.05, 0.09, 0.09, 0.03, 0.1, 0.03, 0.125, 0, 0.13]),
      });
      for (const v of [2.09, 2.6]) b.box('brass', { at: [0, v, 0.004], size: [w - 0.1, 0.02, 0.014], bevel: 0.004 });
      for (const v of [-0.3, 2.62]) b.box('enamel', { at: [0, v, -0.03], size: [q * 2 + 0.2, v < 0 ? 0.27 : 0.12, 0.05], tint: paint, bevel: 0.01 });
    });
  }
  if (!isModel(b) && o.solid !== false)
    for (const k of funicularCols())
      b.at({ x: k.c[0], y: k.c[1], z: k.c[2], rx: k.tilt || 0 }, () =>
        b.wall({ at: [0, -k.h[1], 0], size: k.h.map((v) => v * 2), see: k.see, surf: k.surf, noBake: true }),
      );
  // what it runs on
  const wheel = (z) =>
    b.at({ y: y(z) - 0.42, z, rx: 0 }, () => {
      for (const s of [-1, 1])
        b.lathe('steel', {
          at: [s * 0.86, 0, 0],
          rot: [0, 0, (s * Math.PI) / 2],
          seg: 14,
          crease: 0.4,
          profile: pairs([0, -0.05, 0.19, -0.05, 0.19, 0.02, 0.23, 0.025, 0.23, 0.05, 0, 0.05]),
        });
      b.cyl('iron', { at: [-0.86, 0, 0], rot: [0, 0, -Math.PI / 2], r: 0.045, h: 1.72, seg: 8, tint: 'soot' });
    });
  wheel(zA - 0.8);
  wheel(-zA + 0.8);
  for (const s of [-1, 1])
    strut(b, 'iron', [s * 0.7, y(zA) - 0.36, zA], [s * 0.7, y(-zA) - 0.36, -zA], { w: 0.12, t: 0.2, tint: 'soot', up: lean, caps: true, seg: 3 });
}
/** Model. Folding gate for the end of the car or of a platform: brass lattice, 1.1 m wide. Origin at the floor in the middle, facing +z. */
export function funicularGate(b) {
  const q = FUNI.door / 2;
  for (const v of [0.06, 1.02]) b.box('brass', { at: [0, v, 0], size: [q * 2, 0.035, 0.03], bevel: 0.006 });
  for (let i = 0; i <= 6; i++)
    b.box(i % 6 ? 'steel' : 'brass', {
      at: [-q + 0.02 + ((q * 2 - 0.04) * i) / 6, 0.06, 0],
      size: [i % 6 ? 0.016 : 0.035, 0.98, 0.02],
      bevel: 0.004,
    });
  for (let i = 0; i < 6; i++) {
    const x = -q + 0.02 + ((q * 2 - 0.04) * i) / 6;
    const d = (q * 2 - 0.04) / 6;
    for (let k = 0; k < 3; k++) {
      const y = 0.12 + k * 0.3;
      strut(b, 'steel', [x, y, 0.012], [x + d, y + 0.3, 0.012], { w: 0.012, t: 0.006, up: [0, 0, 1] });
      strut(b, 'steel', [x + d, y, -0.012], [x, y + 0.3, -0.012], { w: 0.012, t: 0.006, up: [0, 0, 1] });
    }
  }
  b.box('leather', { at: [-q + 0.1, 0.62, 0.03], size: [0.05, 0.22, 0.03], tint: tone(b, 'ink'), bevel: 0.01 });
}
/**
 * The car on its way. new Funicular(L, { at, ry, len, tint, open }) with the at, ry and len given to funicularWay; open: which gate starts open
 * ('top', 'bottom' or none).
 * ride(k, seconds, ease) goes to a point along the way (0 bottom, 1 top) and returns a promise; whoever stands in the car is carried · gate(end,
 * v, seconds) opens (1) or shuts (0) 'top' or 'bottom' · k: where it is · floor(end): [x, y, z] just outside the open end
 */
export class Funicular {
  constructor(L, o) {
    this.L = L;
    this.o = o;
    this.ry = o.ry || 0;
    this.k = o.k || 0;
    this.shift = { top: 0, bottom: 0 };
    const at = this.where(this.k);
    this.car = new Mover(L, { at, ry: this.ry, build: (b) => funicularCar(b, o), cols: funicularCols() });
    this.lean();
    this.gates = {};
    for (const end of ['top', 'bottom'])
      this.gates[end] = new Mover(L, {
        at: this.gateAt(end, this.k),
        ry: this.ry,
        build: funicularGate,
        cols: [{ c: [0, 0.6, 0], h: [FUNI.door / 2, 0.6, 0.03], see: true, shot: false }],
      });
    if (o.open) {
      this.shift[o.open] = 1;
      this.gates[o.open].pos.fromArray(this.gateAt(o.open, this.k));
      this.gates[o.open]._place();
    }
  }
  /** Mover keeps every box upright. The ramp up the middle has to lean, wherever the car goes. */
  lean() {
    const base = this.car._place.bind(this.car);
    const [s, c] = [Math.sin(this.ry), Math.cos(this.ry)];
    const list = funicularCols();
    this.car._place = () => {
      base();
      list.forEach((q, i) => {
        if (!q.tilt) return;
        const [u, v] = [Math.cos(q.tilt), Math.sin(q.tilt)];
        const k = this.car.cols[i];
        k.ax = [
          [c, 0, -s],
          [s * v, u, c * v],
          [s * u, -v, c * u],
        ];
        this.L.phys.touch(k);
      });
    };
    this.car._place();
  }
  /** Turn a point of the car's own frame into the world, with the car at k. */
  spot(k, x, y, z) {
    const run = (this.o.len || 30) * k;
    const [s, c] = [Math.sin(this.ry), Math.cos(this.ry)];
    const w = z - run;
    return [this.o.at[0] + x * c + w * s, this.o.at[1] + y + run * Math.tan(FUNI.slope), this.o.at[2] - x * s + w * c];
  }
  where(k) {
    return this.spot(k, 0, 0, 0);
  }
  gateAt(end, k) {
    const { terraces: n, deep, rise, door } = FUNI;
    const s = end === 'top' ? -1 : 1;
    return this.spot(k, this.shift[end] * door * 0.94, s < 0 ? rise * (n - 1) : 0, s * ((n * deep) / 2 - 0.11));
  }
  floor(end) {
    const { terraces: n, deep, rise } = FUNI;
    return end === 'top' ? this.spot(this.k, 0, rise * (n - 1), -(n * deep) / 2 - 0.7) : this.spot(this.k, 0, 0, (n * deep) / 2 + 0.7);
  }
  gate(end, v, sec = 0.9) {
    this.shift[end] = v;
    return this.gates[end].moveTo(this.gateAt(end, this.k), sec);
  }
  async ride(k, sec = 12, ease = 'smooth') {
    this.k = k;
    await Promise.all([
      this.car.moveTo(this.where(k), sec, { ease }),
      ...Object.entries(this.gates).map(([e, m]) => m.moveTo(this.gateAt(e, k), sec, { ease })),
    ]);
  }
}
/** The way it runs on, one straight slope: rails, sleepers, cable, a stair beside it, iron hoops with lamps, and a skin of plate that leaves the
 * sky open on one side.
 *  at = where the car's origin is at the bottom station (the bottom platform's level, 2.4 m in from its edge); it climbs toward local -z, half a
 *  metre for every metre, and ends at the edge of a platform at [0, len / 2 + 1.6, -len - 2.4]. Nobody walks on it; it has no colliders. o: len
 *  (30: measured along the level), open (1: which side sees out, -1 the other, 0 closed), hoop (5 between hoops), power (4), stairs (true) */
export function funicularWay(b, o = {}) {
  const run = o.len || 30;
  const L = run / Math.cos(FUNI.slope);
  const open = o.open ?? 1;
  const y0 = -FUNI.rise * 0.5 - 0.42 - 0.23; // under the wheels, measured at the car's middle
  const mid = (FUNI.rise * (FUNI.terraces - 1)) / 2;
  const pad = 4.5; // it goes on under the bottom platform, and stops short of the top one
  const over = 0.35;
  b.at({ ...place(o) }, () => {
    // boxes cannot lean, so the light is kept out by a flight of small ones
    for (let z = 4; z > -run - 2.4; z -= 2) {
      const y = mid + y0 - z * Math.tan(FUNI.slope);
      b.wall({ at: [0.6, y - 1.5, z - 1], size: [5.6, 0.5, 2], ghost: true, noNav: true, shot: false });
      for (const s of [-1, 1])
        if (s !== open) b.wall({ at: [s < 0 ? -2.25 : 3.45, y - 0.6, z - 1], size: [0.2, 4.6, 2], ghost: true, noNav: true, shot: false });
    }
    b.at({ y: mid + y0, z: 0, rx: FUNI.slope }, () => {
      // from here on -z is uphill and y is square to the track
      const a = pad;
      const c = -L - over - 2.4 / Math.cos(FUNI.slope);
      const M = a - c;
      const n = Math.round(M / 0.9);
      for (const s of [-1, 1]) {
        section(b, 'steel', [s * 0.86, 0, a], [s * 0.86, 0, c], pairs([-0.07, -0.12, 0.07, -0.12, 0.03, -0.09, 0.035, 0, -0.035, 0, -0.03, -0.09]), {
          seg: 3,
        });
        section(b, 'iron', [s * 1.5, -0.42, a], [s * 1.5, -0.42, c], rect(0.2, 0.5), { tint: RIB, seg: 3 });
      }
      for (let i = 0; i <= n; i++)
        b.box('walnut', { at: [0, -0.24, a - (M * i) / n], size: [2.5, 0.12, 0.24], tint: 0xa89484, bevel: 0.01, skip: 'y-' });
      b.tube('steel', { path: [[0, 0.04, a], [0, 0.04, c]], r: 0.028, radial: 6, seg: 6, tint: 'soot' }); // prettier-ignore
      for (let i = 1; i < M / 4.5; i++)
        b.lathe('iron', {
          at: [0.09, -0.05, a - i * 4.5],
          rot: [0, 0, Math.PI / 2],
          tint: 'ink',
          seg: 10,
          profile: pairs([0.1, 0, 0.06, 0.04, 0.06, 0.14, 0.1, 0.18]),
        });
      slab(b, 'plate', -2.1, 3.3, c, a, -0.66, { tint: 0x8c867a, seg: 2 });
      const R = [[-2.1, -0.66], [-2.1, 2.3], [-1.6, 3.35], [-0.5, 3.85], [1.0, 3.85], [2.4, 3.35], [3.3, 2.3], [3.3, -0.66]]; // prettier-ignore
      const m = Math.max(1, Math.round((L + 2.4) / (o.hoop || 5)));
      for (let i = 0; i <= m; i++) {
        const z = 0.4 - ((L + 2.4) * i) / m;
        bend(
          b,
          'enamel',
          R.map((p) => [p[0], p[1], z]),
          [0, 0, 1],
          pairs([-0.1, 0, -0.1, -0.2, 0.1, -0.2, 0.1, 0]),
          { tint: RIB, seg: 9 },
        );
        if (i === m) break;
        const lz = z - (L + 2.4) / m / 2;
        const s = open > 0 ? -1 : 1;
        const lx = s < 0 ? -2.04 : 3.24;
        b.box('iron', { at: [lx, 1.9, lz], size: [0.1, 0.16, 0.42], tint: 'ink', bevel: 0.02 });
        b.glow('box', { at: [lx - s * 0.05, 1.93, lz], size: [0.04, 0.1, 0.34], tint: 0xffc987, power: 6 });
        b.light({ at: [lx - s * 0.5, 2.0, lz], color: 0xffc987, power: o.power ?? 4, range: 8, size: 0.3 });
      }
      // the skin is cut off upright at both ends, so that it meets the stations' walls and does not lean into them
      const [cs, sn] = [Math.cos(FUNI.slope), Math.sin(FUNI.slope)];
      const end = (y, z) => (z - y * sn) / cs;
      for (let i = 0; i + 1 < R.length; i++) {
        const [p, q] = [R[i], R[i + 1]];
        const lo = p[1] < 0 || q[1] < 0;
        if (open && !lo && Math.sign((p[0] + q[0]) / 2 - 0.6) === open) continue; // left open to the sky
        const [A, C] = [2.36, -run - 2.36];
        b.quad(lo ? 'plate' : 'panel', {
          tint: lo ? 0x9c9484 : 0xcfc3a6,
          seg: 2,
          p: trios([q[0], q[1], end(q[1], A), p[0], p[1], end(p[1], A), p[0], p[1], end(p[1], C), q[0], q[1], end(q[1], C)]),
        });
      }
      if (o.stairs !== false) {
        const steps = Math.round((M * Math.sin(FUNI.slope)) / 0.2);
        for (let i = 0; i < steps; i++)
          b.at({ x: 2.45, y: -0.6, z: a - (M * (i + 0.5)) / steps, rx: -FUNI.slope }, () =>
            b.box('tread', { size: [1.1, 0.05, 0.36], bevel: 0.008 }),
          );
        b.tube('brass', { path: [[1.82, 0.5, a], [1.82, 0.5, c]], r: 0.024, radial: 6, seg: 3 }); // prettier-ignore
        for (let i = 0; i < M / 2.4; i++)
          strut(b, 'enamel', [1.82, -0.62, a - 0.2 - i * 2.4], [1.82, 0.485, a - 0.2 - i * 2.4], { w: 0.04, t: 0.04, tint: RIB });
      }
    });
  });
}
