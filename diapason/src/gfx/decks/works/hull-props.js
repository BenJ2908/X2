// What people have bolted to the outside over the years: shelters, lamps, air, a hut with a kettle in it, a mast.
import * as THREE from 'three';
import { sign, gauge, floorSign } from '../../kit.js';
import { bend, bolts, isModel, pairs, post, rect, ringPts, rivets, section, strut, trios } from './common.js';
import { guard, ironStairs, place } from './ironwork.js';

const BONE = 0xd9d0bc;
const COLD = 0xbdb6a6;

/** Sizes of a lee: stand within x ±1.4 and z -0.75 to 0.5 of its frame and the wave goes over you. */
export const LEE = { w: 3.4, back: -0.95, front: 0.95, h: 2.5 };
/** Bent-plate shelter from the proving pulse, open toward +z (away from where the wave comes from). at = floor in the middle. o: n (its number), w
 * (3.4), lamp (3), text (small notice), tint */
export function lee(b, o) {
  const w = o.w || LEE.w;
  const t = o.tint ?? 0xc8b88e;
  b.at(place(o), () => {
    const line = pairs([-0.72, -0.1, -0.88, 0.5, -0.95, 1.2, -0.88, 1.75, -0.62, 2.2, -0.2, 2.46, 0.35, 2.54, 0.8, 2.52, 0.98, 2.62]);
    const at = (x) => line.map(([z, y]) => [x, y, z]);
    // plate out of one piece, ribs on its back
    bend(b, 'plate', at(0), [1, 0, 0], rect(w, 0.06), { tint: t, seg: 0.8, caps: false });
    for (const s of [-1, 0, 1])
      bend(
        b,
        'plate',
        at(s * (w / 2 - 0.12)).map((p) => [p[0], p[1], p[2]]),
        [1, 0, 0],
        pairs([-0.05, 0.03, 0.05, 0.03, 0.05, 0.13, -0.05, 0.13]).map((p) => [p[0], p[1]]),
        { tint: 0x8d6a3c, seg: 1.4 },
      );
    for (const s of [-1, 1]) {
      const cheek = pairs([-0.74, 0, 0.42, 0, 0.42, 0.95, 0.1, 1.5, -0.3, 1.9, -0.72, 1.98, -0.9, 1.7, -0.95, 1.2, -0.88, 0.5]);
      b.extrude('plate', { at: [s * (w / 2 - 0.02) - 0.02, 0, 0], ry: -Math.PI / 2, shape: cheek, d: 0.045, tint: t, bevel: 0.01 });
      b.tube('brass', {
        path: trios([s * (w / 2 - 0.12), 0.06, 0.46, s * (w / 2 - 0.12), 0.98, 0.46, s * (w / 2 - 0.12), 1.56, 0.12]),
        r: 0.022,
        radial: 7,
        bend: 0.16,
      });
      b.wall({ at: [s * (w / 2), 0, -0.22], size: [0.08, 1.8, 1.4], noBake: true });
    }
    // sit, hold on
    b.box('walnut', { at: [0, 0.44, -0.55], size: [w - 0.3, 0.05, 0.4], bevel: 0.016, tint: 0xc0a890, seg: 0.9 });
    for (const s of [-1, 0, 1])
      strut(b, 'iron', [s * (w / 2 - 0.4), 0.42, -0.42], [s * (w / 2 - 0.4), 0.02, -0.76], { w: 0.06, t: 0.03, tint: 'ink' });
    b.tube('brass', {
      path: trios([-w / 2 + 0.25, 1.12, -0.93, -w / 2 + 0.25, 1.12, -0.8, w / 2 - 0.25, 1.12, -0.8, w / 2 - 0.25, 1.12, -0.93]),
      r: 0.02,
      radial: 7,
      bend: 0.06,
    });
    // lamp in the roof, number where you can read it at a run
    b.box('iron', { at: [0, 2.4, 0.05], size: [0.62, 0.07, 0.2], tint: 'ink', bevel: 0.02 });
    b.glow('box', { at: [0, 2.375, 0.05], size: [0.52, 0.03, 0.13], tint: 0xffd48a, power: 6 });
    b.light({ at: [0, 2.2, 0.1], color: 0xffd08a, power: o.lamp ?? 3, range: 6.5, size: 0.25 });
    b.box('enamel', { at: [0, 2.62, 0.86], size: [w * 0.72, 0.42, 0.05], tint: 'ink', bevel: 0.014 });
    sign(b, `LEE ${o.n ?? 1}`, { at: [0, 2.65, 0.8865], h: 0.36, w: w * 0.66, style: 'station', bg: '#e6b34a', fg: '#241c12' });
    b.at({ z: 0.834, ry: Math.PI }, () =>
      sign(b, `LEE ${o.n ?? 1}`, { at: [0, 2.65, 0], h: 0.36, w: w * 0.66, style: 'station', bg: '#e6b34a', fg: '#241c12' }),
    );
    sign(b, o.text || 'WAIT HERE FOR THE WAVE.\nIT IS NEVER LATE.', { at: [0.7, 1.36, -0.905], rot: [0.1, 0, 0], h: 0.24, w: 0.8, style: 'note' });
    b.wall({ at: [0, 0, -0.93], size: [w, 2.3, 0.14] });
    b.wall({ at: [0, 2.5, 0.05], size: [w, 0.12, 1.9], noNav: true });
    b.wall({ at: [0, 0.3, -0.58], size: [w - 0.2, 0.2, 0.44], noBake: true });
  });
}

// ---- lamps that run --------------------------------------------------------------------------------------------------------------
/** Where the lens of a lampPost is, in the world: feed these to LampRun. */
export const lampLens = (o) => [o.at[0], o.at[1] + (o.h || 2.4) - 0.12, o.at[2]];
/** Short post with a glass drum on top, lit faintly by itself; LampRun makes it flash. at = foot. o: h (2.4), idle (0.5: glow at rest), color */
export function lampPost(b, o) {
  const h = o.h || 2.4;
  b.at(place(o), () => {
    b.lathe('iron', { tint: 'soot', seg: 10, profile: pairs([0.24, -0.05, 0.24, 0.05, 0.14, 0.1, 0.09, 0.2, 0.07, 0.3]) });
    b.lathe('hull', { tint: BONE, seg: 8, vseg: 1, crease: 0.4, profile: pairs([0.06, 0.28, 0.05, h - 0.36, 0.1, h - 0.3, 0.15, h - 0.26]) });
    b.glow('cyl', { at: [0, h - 0.25, 0], r: 0.115, h: 0.26, seg: 10, tint: o.color ?? 0xffc060, power: o.idle ?? 0.5 });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.785;
      strut(b, 'iron', [Math.cos(a) * 0.135, h - 0.27, Math.sin(a) * 0.135], [Math.cos(a) * 0.135, h + 0.02, Math.sin(a) * 0.135], {
        w: 0.022,
        t: 0.022,
        tint: 'ink',
      });
    }
    b.lathe('iron', { at: [0, h, 0], tint: 'soot', seg: 10, profile: pairs([0.17, 0, 0.17, 0.03, 0.08, 0.1, 0.03, 0.12, 0.03, 0.18, 0, 0.19]) });
    bolts(b, ringPts([0, 0.05, 0], 0.19, [0, 1, 0], 4, 0.785), [0, 1, 0], { r: 0.02 });
    b.wall({ size: [0.2, h, 0.2], noBake: true });
  });
}
/**
 * Lamps that flash one after another, along the hull and toward you. new LampRun(L, { at: [lampLens(…), …], dir ([0, 0, 1]: the way the flash
 * travels), width (9 m of lamps lit at once), color, power (26) })
 * run(k): k = how far along the line of lamps the flash is, 0 before the first, 1 past the last; anything outside is dark. Drive it with the same
 * number as the backdrop's pulse(k).
 */
export class LampRun {
  constructor(L, o) {
    this.L = L;
    this.o = { dir: [0, 0, 1], width: 9, power: 26, ...o };
    const P = o.at;
    const d = this.o.dir;
    this.s = P.map((p) => p[0] * d[0] + p[1] * d[1] + p[2] * d[2]);
    this.lo = Math.min(...this.s) - this.o.width;
    this.hi = Math.max(...this.s) + this.o.width;
    this.color = new THREE.Color(o.color ?? 0xffb84a);
    this.geo = new THREE.CylinderGeometry(0.125, 0.125, 0.27, 10, 1, true);
    this.mat = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    this.mesh = new THREE.InstancedMesh(this.geo, this.mat, P.length);
    this.mesh.frustumCulled = false;
    const m = new THREE.Matrix4();
    P.forEach((p, i) => {
      this.mesh.setMatrixAt(i, m.makeTranslation(p[0], p[1], p[2]));
      this.mesh.setColorAt(i, new THREE.Color(0, 0, 0));
    });
    this.root = this.mesh;
    this.run(-1);
    L.add(this);
  }
  run(k) {
    this.k = k;
    const c = new THREE.Color();
    const front = this.lo + (this.hi - this.lo) * k;
    const { width, power } = this.o;
    this.mesh.visible = k > 0 && k < 1;
    this.s.forEach((s, i) => {
      const e = (front - s) / width; // sharp in front, a tail behind
      const v = e < 0 ? Math.exp(-((e * 4) ** 2)) : Math.exp(-e * 3.2);
      this.mesh.setColorAt(i, c.copy(this.color).multiplyScalar(v * power));
    });
    this.mesh.instanceColor.needsUpdate = true;
  }
  update() {}
  dispose() {
    this.geo.dispose();
    this.mat.dispose();
    this.mesh.dispose();
  }
}

// ---- air, lines, mines --------------------------------------------------------------------------------------------------------------
/** Post that refills your suit: gauge, coil of hose, brass mouthpiece. at = foot, faces +z. o: power (2) */
export function airPost(b, o) {
  const c = 0x7fe8c8;
  b.at(place(o), () => {
    b.lathe('iron', { tint: 'soot', seg: 12, profile: pairs([0.34, -0.06, 0.34, 0.06, 0.2, 0.12]) });
    b.lathe('enamel', {
      tint: 'celadon',
      seg: 14,
      crease: 0.5,
      vseg: 0.6,
      profile: pairs([0.17, 0.1, 0.17, 1.42, 0.2, 1.46, 0.2, 1.54, 0.15, 1.64, 0.06, 1.7, 0, 1.71]),
    });
    for (const y of [0.34, 1.36]) b.lathe('brass', { at: [0, y, 0], seg: 14, profile: pairs([0.172, 0, 0.186, 0.01, 0.186, 0.035, 0.172, 0.045]) });
    gauge(b, { at: [0, 1.12, 0.165], r: 0.1, value: 0.86, power: 2 });
    for (let i = 0; i < 3; i++)
      b.torus('rubber', { at: [0.2, 0.74, 0.02 + i * 0.05], rot: [Math.PI / 2, 0, 0.2], R: 0.17, r: 0.022, tint: 'ink', seg: 14, tubeSeg: 5 });
    b.lathe('brass', {
      at: [-0.19, 0.84, 0.05],
      rot: [0.3, 0, 0],
      seg: 8,
      profile: pairs([0, 0, 0.02, 0.01, 0.024, 0.12, 0.05, 0.16, 0.052, 0.2, 0.04, 0.2]),
    });
    b.lathe('brass', { at: [0, 1.7, 0], seg: 8, profile: pairs([0.03, 0, 0.03, 0.05, 0.07, 0.06, 0.07, 0.08]) });
    b.glow('sphere', { at: [0, 1.86, 0], r: 0.085, tint: c, power: 7, seg: 10, rings: 6 });
    b.light({ at: [0, 1.95, 0.25], color: c, power: o.power ?? 2, range: 6, size: 0.2, clear: 0.4 });
    sign(b, 'AIR', { at: [0, 0.42, 0.171], h: 0.17, w: 0.26, style: 'stencil', fg: '#17322a' });
    floorSign(b, 'BREATHE IN. HOLD.', { at: [0, 0.03, 0.85], h: 0.26, w: 1.7, style: 'paint', fg: '#8fe0c6' });
    b.wall({ size: [0.36, 1.7, 0.36], noBake: true });
    b.wall({ at: [0, 0, 0], size: [0.26, 1.6, 0.26], ghost: true });
  });
}
/** Line of brass stanchions with a wire between them. pts [[x, z], …] at height y. o: h (0.95), step (3.2), sag (0.07), solid (false) */
export function lifeline(b, pts, y, o = {}) {
  const h = o.h || 0.95;
  const P = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, q] = [pts[i], pts[i + 1]];
    const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / (o.step || 3.2)));
    for (let k = 0; k < n + (i === pts.length - 2 ? 1 : 0); k++) P.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]);
  }
  P.forEach((p, i) => {
    b.lathe('iron', { at: [p[0], y - 0.05, p[1]], tint: 'soot', seg: 8, profile: pairs([0.11, 0, 0.11, 0.07, 0.04, 0.1]) });
    b.cyl('brass', { at: [p[0], y, p[1]], r: 0.022, h, seg: 6, caps: false });
    b.lathe('brass', { at: [p[0], y + h - 0.05, p[1]], seg: 6, profile: pairs([0, 0, 0.045, 0.045, 0, 0.09]) });
    if (!i) return;
    const a = P[i - 1];
    const s = o.sag ?? 0.07;
    b.tube('steel', {
      path: [0, 0.25, 0.5, 0.75, 1].map((t) => [a[0] + (p[0] - a[0]) * t, y + h - s * 4 * t * (1 - t), a[1] + (p[1] - a[1]) * t]),
      r: 0.011,
      radial: 5,
      bend: 0,
      tint: 'cream',
    });
    if (o.solid)
      b.wall({
        at: [(a[0] + p[0]) / 2, y, (a[1] + p[1]) / 2],
        ry: Math.atan2(-(p[1] - a[1]), p[0] - a[0]),
        size: [Math.hypot(p[0] - a[0], p[1] - a[1]), h, 0.06],
        see: true,
        noNav: true,
        shot: false,
      });
  });
}
/** Model. The Quiet's limpet mine: a felt cushion on three claws with a tuning fork in its middle, humming the wrong note. Origin on the plate it
 * sits on. o: wheel (true: include the screw that you turn; false to hang limpetWheel on a part of its own at [0, 0.37, 0]), lit (3) */
export function limpetMine(b, o = {}) {
  const felt = 0x2c3466;
  const cloth = isModel(b) ? 'felt' : 'cloth';
  b.lathe(cloth, { tint: felt, seg: 18, crease: 0.9, profile: pairs([0.3, 0.05, 0.42, 0.08, 0.46, 0.15, 0.42, 0.24, 0.3, 0.29, 0.17, 0.3]) });
  b.lathe('steel', { seg: 18, crease: 0.5, profile: pairs([0.47, 0.125, 0.485, 0.135, 0.485, 0.165, 0.47, 0.175]) });
  b.lathe('brass', { at: [0, 0.29, 0], seg: 14, crease: 0.5, profile: pairs([0.19, 0, 0.18, 0.04, 0.12, 0.06, 0.05, 0.07, 0.05, 0.09]) });
  for (let i = 0; i < 3; i++)
    b.at({ ry: (i * Math.PI * 2) / 3 }, () => {
      strut(b, 'steel', [0, 0.17, 0.44], [0, 0.2, 0.62], { w: 0.07, t: 0.04, up: [0, 1, 0.1], caps: true });
      strut(b, 'steel', [0, 0.215, 0.6], [0, 0.03, 0.72], { w: 0.065, t: 0.035, up: [0, 0.4, 1], caps: true });
      b.lathe('rubber', { at: [0, 0, 0.72], tint: 'ink', seg: 10, profile: pairs([0.11, 0, 0.1, 0.03, 0.04, 0.05]) });
      b.sphere(isModel(b) ? 'glowing' : 'steel', { at: [0.2, 0.275, 0.16], r: 0.024, seg: 8, rings: 5, tint: 0xb9c4ff, power: o.lit ?? 3 });
    });
  if (o.wheel !== false) b.at([0, 0.37, 0], () => limpetWheel(b));
}
/** Model. The screw on top of a limpet mine: turn it about y (three turns and it lets go). */
export function limpetWheel(b) {
  b.torus('brass', { at: [0, 0.05, 0], R: 0.13, r: 0.016, seg: 18, tubeSeg: 6 });
  for (let i = 0; i < 3; i++)
    strut(b, 'brass', [0, 0.045, 0], [Math.sin((i * Math.PI * 2) / 3) * 0.13, 0.05, Math.cos((i * Math.PI * 2) / 3) * 0.13], { w: 0.022, t: 0.014 });
  b.lathe('brass', { seg: 10, profile: pairs([0.032, 0, 0.032, 0.06, 0.02, 0.075, 0, 0.078]) });
  b.lathe('walnut', { at: [0.13, 0.055, 0], seg: 8, profile: pairs([0.012, 0, 0.02, 0.03, 0.018, 0.07, 0, 0.08]) });
}

// ---- the hut -----------------------------------------------------------------------------------------------------------------------
/** Where the mug stands in a hullHut, in the hut's own frame. */
export const HUT_MUG = [1.18, 0.985, -1.2];
/** Riveted hut for whoever drew the short straw: curved roof, porthole, stove, shelf with a mug on it, bunk. Walk in at +z. at = floor in the
 * middle. o: w (4), d (3.2), text */
export function hullHut(b, o) {
  const w = o.w || 4;
  const d = o.d || 3.2;
  const h = 2.35;
  const t = 0.08;
  const paint = 0x9c5a44;
  const inside = 0xd8ccb0;
  b.at(place(o), () => {
    const skin = (P, n) => {
      b.quad('hull', { tint: paint, seg: 1.2, p: P });
      b.quad('panel', { tint: inside, seg: 0.7, p: [P[1], P[0], P[3], P[2]].map((p) => [p[0] - n[0] * t, p[1], p[2] - n[2] * t]) });
    };
    const [x, z] = [w / 2, d / 2];
    const dw = 0.55; // half the doorway
    skin(trios([-x, 0, -z, -x, 0, z, -x, h, z, -x, h, -z]), [-1, 0, 0]);
    skin(trios([x, 0, z, x, 0, -z, x, h, -z, x, h, z]), [1, 0, 0]);
    skin(trios([x, 0, -z, -x, 0, -z, -x, h + 0.62, -z, x, h + 0.62, -z]), [0, 0, -1]);
    skin(trios([-x, 0, z, -dw, 0, z, -dw, h + 0.62, z, -x, h + 0.62, z]), [0, 0, 1]);
    skin(trios([dw, 0, z, x, 0, z, x, h + 0.62, z, dw, h + 0.62, z]), [0, 0, 1]);
    skin(trios([-dw, 2.1, z, dw, 2.1, z, dw, h + 0.62, z, -dw, h + 0.62, z]), [0, 0, 1]);
    // roof: one bent sheet with a lip all round
    const roof = pairs([
      -x - 0.24,
      h - 0.02,
      -x * 0.72,
      h + 0.36,
      -x * 0.32,
      h + 0.58,
      0,
      h + 0.64,
      x * 0.32,
      h + 0.58,
      x * 0.72,
      h + 0.36,
      x + 0.24,
      h - 0.02,
    ]).map((p) => [p[0], p[1], 0]);
    bend(b, 'hull', roof, [0, 0, -1], rect(d + 0.4, 0.06), { tint: 0xb7b1a2, seg: 1.4, caps: true });
    for (const s of [-1, 1])
      for (const e of [-1, 1]) b.box('hull', { at: [s * x, -0.05, e * z], size: [0.176, h + 0.02, 0.176], tint: 0x7c4636, bevel: 0.03, skip: 'y-' });
    for (const s of [-1, 1]) b.box('enamel', { at: [s * (dw + 0.05), 0, z], size: [0.1, 2.1, 0.2], tint: 'mustard', bevel: 0.016, skip: 'y-' });
    b.box('enamel', { at: [0, 2.1, z], size: [dw * 2 + 0.2, 0.1, 0.2], tint: 'mustard', bevel: 0.016 });
    b.box('tread', { at: [0, 0.03, 0], size: [w - 0.16, 0.05, d - 0.16], bevel: 0, skip: 'y-', seg: 0.8 });
    b.box('tread', { at: [0, -0.02, z + 0.3], size: [1.32, 0.07, 0.55], bevel: 0.012 });
    // porthole, vent pipe, a lamp over the door
    for (const s of [-1, 1])
      b.at({ x: -x - 0.002 + (s < 0 ? 0 : t + 0.004), y: 1.45, ry: (s * Math.PI) / 2, z: 0.1 }, () => {
        b.lathe('brass', {
          rot: [Math.PI / 2, 0, 0],
          seg: 20,
          crease: 0.5,
          profile: pairs([0.31, 0, 0.31, 0.025, 0.27, 0.045, 0.235, 0.04, 0.225, 0.0]),
        });
        b.glow('cyl', {
          at: [0, 0, 0.004],
          rot: [Math.PI / 2, 0, 0],
          r: 0.23,
          h: 0.008,
          seg: 18,
          tint: s < 0 ? 0xffb868 : 0x1c1610,
          power: s < 0 ? 1.8 : 0.1,
        });
      });
    b.tube('iron', {
      path: trios([x * 0.55, h + 0.2, -z * 0.5, x * 0.55, h + 1.3, -z * 0.5, x * 0.55 + 0.4, h + 1.45, -z * 0.5]),
      r: 0.075,
      radial: 9,
      bend: 0.2,
      tint: 'soot',
    });
    b.at({ y: h + 0.22, z: z + 0.02 }, () => {
      b.box('iron', { at: [0, 0, 0.06], size: [0.5, 0.05, 0.16], tint: 'ink', bevel: 0.014 });
      b.glow('box', { at: [0, -0.02, 0.07], size: [0.4, 0.03, 0.1], tint: 0xffc987, power: 6 });
      b.light({ at: [0, -0.1, 0.3], color: 0xffc987, power: 2.4, range: 6, size: 0.2 });
    });
    sign(b, o.text || 'KNOCK FIRST. THERE IS NO AIR, SO WAVE.', { at: [1.28, 1.42, z + 0.002], h: 0.4, w: 1.1, style: 'plate' });
    // inside
    b.box('walnut', { at: [0.95, 0.9, -z + 0.36], size: [1.8, 0.06, 0.52], bevel: 0.016, seg: 0.5 });
    for (const s of [0.12, 1.78]) b.box('walnut', { at: [s, 0.08, -z + 0.36], size: [0.06, 0.82, 0.46], bevel: 0.01, skip: 'y- y+' });
    b.lathe('enamel', {
      at: HUT_MUG.map((v, i) => (i === 1 ? 0.96 : v)),
      tint: 'cream',
      seg: 14,
      crease: 0.6,
      profile: pairs([0, 0, 0.04, 0, 0.045, 0.01, 0.045, 0.1, 0.04, 0.1, 0.038, 0.03, 0, 0.025]),
    });
    b.torus('enamel', {
      at: [HUT_MUG[0] + 0.055, 1.01, HUT_MUG[2]],
      rot: [Math.PI / 2, 0, 0],
      R: 0.026,
      r: 0.007,
      tint: 'cream',
      seg: 10,
      tubeSeg: 5,
    });
    b.at({ x: -1.35, z: -z + 0.45 }, () => {
      b.lathe('iron', {
        tint: 'soot',
        seg: 12,
        crease: 0.5,
        vseg: 0.3,
        profile: pairs([0.2, 0.08, 0.27, 0.12, 0.27, 0.72, 0.29, 0.76, 0.24, 0.84, 0.08, 0.88]),
      });
      b.glow('box', { at: [0, 0.3, 0.262], size: [0.2, 0.16, 0.02], tint: 0xff7a2c, power: 5 });
      b.light({ at: [0, 0.4, 0.55], color: 0xff8a3c, power: 3.2, range: 4.5, size: 0.2 });
      b.cyl('iron', { at: [0, 0.86, 0], r: 0.06, h: h - 0.5, seg: 9, caps: false, tint: 'soot' });
      b.lathe('steel', {
        at: [0.05, 0.87, 0.1],
        seg: 12,
        crease: 0.6,
        profile: pairs([0.0, 0, 0.09, 0.0, 0.1, 0.02, 0.09, 0.11, 0.05, 0.15, 0.012, 0.16, 0.012, 0.18, 0, 0.185]),
      });
      b.wall({ size: [0.56, 0.9, 0.56], noBake: true });
    });
    b.at({ x: -x + 0.42, z: 0.55 }, () => {
      b.box('walnut', { at: [0, 0.3, 0], size: [0.62, 0.08, 1.5], bevel: 0.016 });
      b.box('cloth', { at: [0, 0.38, 0], size: [0.58, 0.13, 1.44], tint: 'oxblood', bevel: 0.04, seg: 0.5 });
      b.box('cloth', { at: [0, 0.5, 0.52], size: [0.42, 0.1, 0.28], tint: 'cream', bevel: 0.035 });
      b.wall({ size: [0.62, 0.5, 1.5], noBake: true });
    });
    b.box('walnut', { at: [0.9, 1.62, -z + 0.2], size: [1.7, 0.04, 0.22], bevel: 0.01 });
    for (const [i, c] of ['bottle', 'mustard', 'cream', 'oxide', 'bottle'].entries())
      b.box('enamel', {
        at: [0.25 + i * 0.27, 1.66, -z + 0.2],
        ry: i * 0.3,
        size: [0.15, 0.17 + (i % 3) * 0.04, 0.13],
        tint: c,
        bevel: 0.02,
        skip: 'y-',
      });
    sign(b, 'DAYS WITHOUT INCIDENT\n4\nDAYS WITHOUT TEA\n4', { at: [0.95, 1.12, -z + t + 0.004], h: 0.38, w: 0.5, style: 'note' });
    b.light({ at: [0.3, 2.1, 0], color: 0xffc27a, power: 3.4, range: 5, size: 0.2 });
    b.lathe('enamel', { at: [0.3, 2.2, 0], tint: 'bottle', seg: 14, crease: 0.9, profile: pairs([0.19, 0, 0.1, 0.12, 0.03, 0.18, 0.012, 0.6]) });
    b.glow('sphere', { at: [0.3, 2.2, 0], r: 0.06, tint: 0xffd9a0, power: 7, seg: 8, rings: 5 });
    const wall = (at, size) => b.wall({ at, size });
    wall([-x + 0.04, 0, 0], [0.1, h, d]);
    wall([x - 0.04, 0, 0], [0.1, h, d]);
    wall([0, 0, -z + 0.04], [w, h + 0.4, 0.1]);
    for (const s of [-1, 1]) wall([(s * (x + dw)) / 2, 0, z - 0.04], [x - dw, h + 0.4, 0.1]);
    wall([0, 2.1, z - 0.04], [dw * 2, 0.6, 0.1]);
    b.wall({ at: [0, h + 0.1, 0], size: [w + 0.2, 0.4, d + 0.2], noNav: true });
    wall([1.0, 0.85, -z + 0.36], [1.8, 0.12, 0.52]);
  });
}

// ---- the mast -----------------------------------------------------------------------------------------------------------------------
/** Where things are on a signalMast, in its own frame: middle of the platform, the rack for the long reed, where you stand to look out. */
export const MAST = { top: 22, deck: [0, 22, 0], rack: [-1.9, 23.03, -2.62], look: [0, 22, -1.6] };
/** Signal mast: lattice tower with stairs winding up inside it to a platform, a pole with arms above that. 5.4 m square at the foot; the first
 * stair starts at +z on the left (x = -1.9). at = foot in the middle. o: h (22), tint, lamps (true), arms ([0.5, -0.4, 0.9]: angles of the
 * semaphore arms) */
export function signalMast(b, o = {}) {
  const h = o.h || MAST.top;
  const tint = o.tint || 'oxide';
  const S = 2.7; // half its width
  const turns = Math.round(h / 2.75);
  const rise = h / turns;
  b.at(place(o), () => {
    b.box('hull', { at: [0, -0.1, 0], size: [S * 2 + 1.2, 0.22, S * 2 + 1.2], tint: COLD, bevel: 0.05, skip: 'y-', seg: 2 });
    b.wall({ at: [0, -0.1, 0], size: [S * 2 + 1.2, 0.22, S * 2 + 1.2] });
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        // the angle iron opens inward on every corner; mirrored once, its outline runs the other way round
        const leg = pairs([-0.13, -0.13, 0.13, -0.13, 0.13, -0.09, -0.09, -0.09, -0.09, 0.13, -0.13, 0.13]).map((p) => [p[0] * -sx, p[1] * -sz]);
        section(b, 'enamel', [sx * S, 0.1, sz * S], [sx * S, h, sz * S], sx * sz > 0 ? leg : leg.reverse(), { tint, seg: 2.75, up: [0, 0, 1] });
        b.box('iron', { at: [sx * S, 0.1, sz * S], size: [0.6, 0.1, 0.6], tint: 'soot', bevel: 0.02 });
        b.wall({ at: [sx * S, 0, sz * S], size: [0.26, h, 0.26], noBake: true });
      }
    // bracing on every face, open at the foot of the stair
    for (let k = 0; k < turns; k++) {
      const y0 = k * rise + 0.2;
      const y1 = y0 + rise;
      for (let f = 0; f < 4; f++)
        b.at({ ry: (f * Math.PI) / 2 }, () => {
          post(b, 'enamel', [-S, y1 - 0.2, S], [S, y1 - 0.2, S], { w: 0.12, t: 0.1, tint });
          if (k || f % 2)
            for (const s of [-1, 1])
              strut(b, 'enamel', [s * S, y0, S + 0.02 * s], [-s * S, y1 - 0.24, S + 0.02 * s], {
                w: 0.08,
                t: 0.014,
                up: [0, 0, 1],
                tint,
                skip: [1, 3],
              });
        });
    }
    // stairs: one flight per side, a square landing in each corner
    const w = 1.1;
    const c = S - 0.8; // middle of the landings
    const run = c * 2 - w;
    for (let k = 0; k < turns; k++)
      b.at({ ry: (-k * Math.PI) / 2, y: k ? k * rise + 0.12 : 0.12 }, () => {
        const dy = k === turns - 1 ? rise - 0.12 : rise;
        ironStairs(b, { at: [-c, 0, c - w / 2], rise: dy, run, w, tint, rail: 'lines', rails: 'right' });
        if (k === turns - 1) return;
        b.box('tread', { at: [-c, dy - 0.05, -c], size: [w + 0.3, 0.05, w + 0.3], bevel: 0.01 });
        // it starts where the stair ends, or it would be a kerb
        b.wall({ at: [-c, dy - 0.2, -c - 0.075], size: [w + 0.3, 0.2, w + 0.15], noBake: true });
        guard(
          b,
          [
            [-c - w / 2 - 0.1, -c + w / 2],
            [-c - w / 2 - 0.1, -c - w / 2 - 0.1],
            [-c + w / 2, -c - w / 2 - 0.1],
          ],
          dy,
          { infill: 'lines', tint, balls: false },
        );
        guard(
          b,
          [
            [-c - w / 2 - 0.1, c],
            [-c - w / 2 - 0.1, -c],
          ],
          0.9,
          { infill: 'none', tint, balls: false, h: 1.6 },
        );
      });
    // the deck: the last flight comes up through it
    const f = ((turns - 1) * Math.PI) / 2;
    b.at({ y: h }, () => {
      b.at({ ry: -f }, () => {
        const e = S + 0.5;
        const q = c - w / 2 - 0.05; // inner edge of the stair well
        const well = [-c - w / 2 - 0.05, -q, -q, c + 0.4];
        for (const [x0, x1, z0, z1] of [
          [-e, e, -e, well[1]],
          [well[2], e, well[1], e],
          [-e, well[2], well[3], e],
          [-e, well[0], well[1], well[3]],
        ]) {
          b.quad('grate', { seg: 1.3, p: trios([x0, 0, z1, x1, 0, z1, x1, 0, z0, x0, 0, z0]) });
          b.wall({ at: [(x0 + x1) / 2, -0.14, (z0 + z1) / 2], size: [x1 - x0, 0.14, z1 - z0], noBake: true, surf: 'grate' });
        }
        guard(
          b,
          [
            [well[2] + 0.04, well[1] + 0.1],
            [well[2] + 0.04, well[3] + 0.04],
            [well[0], well[3] + 0.04],
          ],
          0,
          { infill: 'lines', tint, balls: false },
        );
        guard(b, [[-e, -e], [e, -e], [e, e], [-e, e]], 0, { infill: 'cross', tint, loop: true }); // prettier-ignore
        for (const s of [-1, 1]) {
          section(b, 'enamel', [-e, -0.15, s * e], [e, -0.15, s * e], rect(0.12, 0.28), { tint, caps: true });
          section(b, 'enamel', [s * e, -0.15, -e], [s * e, -0.15, e], rect(0.12, 0.28), { tint });
        }
      });
      // pole, arms and lamps
      b.lathe('hull', {
        at: [0, -0.05, 0],
        tint: BONE,
        seg: 10,
        vseg: 2,
        crease: 0.4,
        profile: pairs([0.34, 0, 0.3, 0.2, 0.17, 0.4, 0.13, 6.2, 0.08, 8.6, 0, 8.7]),
      });
      b.wall({ size: [0.36, 7, 0.36] });
      (o.arms || [0.5, -0.4, 0.9]).forEach((a, i) =>
        b.at({ y: 5.1 + i * 1.2, ry: i * 1.1 }, () => {
          b.lathe('brass', { at: [0, 0, 0.1], rot: [Math.PI / 2, 0, 0], seg: 10, profile: pairs([0.16, 0, 0.16, 0.05, 0.08, 0.09, 0, 0.1]) });
          b.at({ z: 0.17, rz: a }, () => {
            b.extrude('enamel', {
              shape: pairs([0.05, -0.05, 1.5, -0.13, 1.72, 0, 1.5, 0.13, 0.05, 0.05]),
              d: 0.035,
              tint: ['oxblood', 'mustard', 'cream'][i % 3],
              bevel: 0.006,
            });
            b.extrude('enamel', {
              at: [0, 0, 0.036],
              shape: pairs([1.12, -0.108, 1.26, -0.116, 1.26, 0.116, 1.12, 0.108]),
              d: 0.004,
              tint: 'ink',
              bevel: 0,
            });
            if (o.lamps !== false)
              b.glow('sphere', { at: [-0.22, 0, 0.02], r: 0.085, tint: [0xff5a3a, 0xffc050, 0xfff0d0][i % 3], power: 9, seg: 9, rings: 6 });
          });
        }),
      );
      if (o.lamps !== false) {
        b.glow('sphere', { at: [0, 8.75, 0], r: 0.14, tint: 0xff4a2e, power: 12, pulse: 0.5, seg: 10, rings: 6 });
        b.light({ at: [0, 3.2, 0.4], color: 0xffc070, power: 9, range: 9, size: 0.3, clear: 0.6 });
        b.lathe('enamel', { at: [0, 3.3, 0.36], tint: 'bottle', seg: 12, crease: 0.9, profile: pairs([0.22, 0, 0.12, 0.14, 0.03, 0.2]) });
        b.glow('sphere', { at: [0, 3.29, 0.36], r: 0.08, tint: 0xffd9a0, power: 8, seg: 8, rings: 5 });
      }
      // a rack with one hook
      b.at({ x: MAST.rack[0], z: MAST.rack[2] }, () => {
        b.box('walnut', { at: [0, 0, 0], size: [1.7, 0.08, 0.34], bevel: 0.016 });
        for (const s of [-1, 1]) {
          b.box('walnut', { at: [s * 0.6, 0.06, 0], size: [0.08, 0.95, 0.12], bevel: 0.012 });
          b.box('leather', { at: [s * 0.6, 1.0, 0.03], size: [0.085, 0.03, 0.18], tint: 'oxblood', bevel: 0.008 });
        }
        sign(b, 'PLEASE PUT BACK', { at: [0, 0.42, 0.06], h: 0.12, w: 0.7, style: 'small' });
        strut(b, 'walnut', [-0.6, 0.48, 0], [0.6, 0.48, 0], { w: 0.16, t: 0.03, up: [0, 0, 1], caps: true });
        b.wall({ size: [1.4, 1, 0.3], noBake: true });
      });
    });
  });
}

// ---- the lock ----------------------------------------------------------------------------------------------------------------------
/** The block the airlock comes out of: rounded plate house with a doorway in its +z face for a Shutter({ look: 'blast' }) or a level's own passage.
 * Hollow: put a room inside it. at = sill in the middle of the front. o: w (7), h (4.4), d (6), door ([2.4, 2.5]), n ('4') */
export function lockHouse(b, o = {}) {
  const w = o.w || 7;
  const h = o.h || 4.4;
  const d = o.d || 6;
  const [dw, dh] = o.door || [2.4, 2.5];
  const x = w / 2;
  const t = 0.4;
  b.at(place(o), () => {
    const c = 0.7; // chamfered shoulders
    const face = pairs([-x, -0.1, -dw / 2, -0.1, -dw / 2, dh, dw / 2, dh, dw / 2, -0.1, x, -0.1, x, h - c, x - c, h, -x + c, h, -x, h - c]);
    b.extrude('hull', { at: [0, 0, -t], shape: face, d: t, tint: 0xc9bea6, bevel: 0.04 });
    const side = (p, q) => b.quad('hull', { tint: COLD, seg: 1.8, p: trios([p[0], p[1], -t, p[0], p[1], -d, q[0], q[1], -d, q[0], q[1], -t]) });
    const ring = pairs([x, -0.1, x, h - c, x - c, h, -x + c, h, -x, h - c, -x, -0.1]);
    for (let i = 0; i < 5; i++) side(ring[i], ring[i + 1]);
    b.quad('hull', { tint: COLD, seg: 1.8, p: trios([x, -0.1, -d, -x, -0.1, -d, -x, h - c, -d, x, h - c, -d]) });
    b.quad('hull', { tint: COLD, seg: 1.8, p: trios([x, h - c, -d, -x, h - c, -d, -x + c, h, -d, x - c, h, -d]) });
    for (let k = 1; k < 3; k++)
      for (let i = 0; i < 5; i++)
        strut(b, 'hull', [ring[i][0], ring[i][1], -d * (k / 3)], [ring[i + 1][0], ring[i + 1][1], -d * (k / 3)], {
          w: 0.22,
          t: 0.1,
          up: norm2(ring[i], ring[i + 1]),
          tint: 0x9a9486,
          caps: true,
          seg: 2,
        });
    rivets(
      b,
      [-1, 1].flatMap((s) => Array.from({ length: 7 }, (_, i) => [s * (x - 0.18), 0.3 + i * 0.52, 0.002])),
      [0, 0, 1],
      { r: 0.035, tint: 'slate' },
    );
    sign(b, o.n || '4', { at: [x - 1.15, 1.35, 0.006], h: 1.5, w: 1.3, style: 'stencil', fg: '#7a2f22' });
    sign(b, 'OUTSIDE', { at: [-x + 1.12, 2.0, 0.006], h: 0.5, w: 1.7, style: 'stencil', fg: '#3a342b' });
    sign(b, 'CLOSE IT AFTER YOU.\nYOU WERE NOT BORN IN A BARN.\nMOST OF YOU.', { at: [-x + 1.12, 1.3, 0.006], h: 0.46, w: 1.3, style: 'note' });
    for (const s of [-1, 1]) {
      b.lathe('iron', {
        at: [s * (dw / 2 + 0.35), dh + 0.72, 0],
        rot: [Math.PI / 2, 0, 0],
        tint: 'ink',
        seg: 12,
        profile: pairs([0.2, 0, 0.2, 0.05, 0.15, 0.1]),
      });
      b.glow('sphere', { at: [s * (dw / 2 + 0.35), dh + 0.72, 0.1], r: 0.13, tint: 0xffc070, power: 7, seg: 10, rings: 6 });
      b.light({ at: [s * (dw / 2 + 0.35), dh + 0.72, 0.6], color: 0xffc070, power: 6, range: 10, size: 0.3 });
    }
    b.wall({ at: [0, dh, -t / 2], size: [w, h - dh, t] });
    for (const s of [-1, 1]) {
      b.wall({ at: [(s * (x + dw / 2)) / 2, -0.1, -t / 2], size: [x - dw / 2, h, t] });
      b.wall({ at: [s * (x - 0.05), -0.1, -d / 2], size: [0.1, h, d] });
    }
    b.wall({ at: [0, -0.1, -d + 0.05], size: [w, h, 0.1] });
    b.wall({ at: [0, h - 0.1, -d / 2], size: [w, 0.1, d] });
  });
}
const norm2 = (p, q) => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l, 0];
};
