// Things people wear and carry on themselves: ear defenders, spectacles, goggles, collars, scarves, aprons, capes, pouches.
import * as THREE from 'three';
import { TAU, lerp } from '../../core/util.js';
import { I } from '../body/rig.js';
import { V, ease } from './shape.js';
import { sideOf } from './head.js';
import { tress } from './hair.js';
import { folds, skirt } from './parts.js';

/** Frame whose z axis points along n and whose y axis is as close to `up` as it can be. */
export function facing(p, n, up = [0, 1, 0]) {
  const z = V(...n).normalize();
  const x = V(...up)
    .cross(z)
    .normalize();
  if (x.lengthSq() < 0.5) x.set(1, 0, 0);
  return new THREE.Matrix4().makeBasis(x, V().crossVectors(z, x), z).setPosition(...p);
}
const circle = (n, r, z, rx = 1) => Array.from({ length: n + 1 }, (_, i) => [Math.sin((-TAU * i) / n) * r * rx, Math.cos((-TAU * i) / n) * r, z]);
/** Turned shape along the frame's z axis: rows [[radius, z], …]. */
export function turned(K, mat, rows, o = {}) {
  const n = o.seg ?? K.n(12, 8);
  K.grid(
    mat,
    rows.map(([r, z]) => circle(n, r, z, o.rx)),
    { wrap: true, tint: o.tint, gloss: o.gloss, weave: o.weave, paint: o.paint },
  );
  if (o.cap !== false)
    K.cap(o.capMat || mat, circle(n, ...rows.at(-1), o.rx), [0, 0, 1], {
      tint: o.capTint ?? o.tint,
      end: 1,
      dome: o.dome ?? 0,
      gloss: o.capGloss ?? o.gloss,
      power: o.power,
      shade: o.capShade,
    });
  if (o.back) K.cap(mat, circle(n, ...rows[0], o.rx), [0, 0, -1], { tint: o.tint, end: 0 });
}
/** Thin ring (spectacle rims, hoops) in the frame's xy plane. */
export function ring(K, mat, r, thick, o = {}) {
  const n = o.seg ?? K.n(14, 9);
  const m = o.tube ?? K.n(5, 4);
  const [a0, a1] = o.arc || [0, TAU];
  const P = Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return Array.from({ length: m + 1 }, (_, j) => {
      const b = (TAU * j) / m;
      const q = r + Math.cos(b) * thick;
      return [Math.sin(a) * q * (o.rx ?? 1), Math.cos(a) * q, Math.sin(b) * thick * (o.flat ?? 1)];
    });
  });
  K.grid(mat, P, { tint: o.tint, gloss: o.gloss });
}

// ---- on the head (centimetres) ---------------------------------------------------------------------------------
/** One cup of a pair of ear defenders, looking outwards along the frame's z. */
function cup(K, s, o) {
  turned(
    K,
    'enamel',
    [
      [3.0 * s, -0.7 * s],
      [3.15 * s, 0.1 * s],
      [3.0 * s, 1.1 * s],
      [2.35 * s, 1.75 * s],
      [1.3 * s, 1.95 * s],
    ],
    { tint: o.tint || '@cups', gloss: 0.9, rx: 0.86, seg: K.n(12, 8) },
  );
  turned(
    K,
    'leather',
    [
      [2.4 * s, -1.5 * s],
      [3.35 * s, -1.2 * s],
      [3.45 * s, -0.55 * s],
      [3.0 * s, -0.2 * s],
    ],
    { tint: o.pad || 0x2a2522, cap: false, rx: 0.86, seg: K.n(12, 8) },
  );
  turned(
    K,
    'brass',
    [
      [0.95 * s, 1.8 * s],
      [0.95 * s, 2.25 * s],
      [0.6 * s, 2.45 * s],
    ],
    { seg: K.n(8, 6) },
  );
}
/** Ear defenders on the ears. o: { tint, pad, over (cm above the crown the band clears), back, band: false (cups only) } */
export function defenders(K, F, o = {}) {
  const e = F.g.ear;
  const x = sideOf(F, e.y, e.z) + 1.2 + (o.out ?? 0);
  const s = o.s ?? 1;
  const bone = o.bone ?? I.head;
  K.hangOn(bone, () => {
    K.both(() => K.frameAt(facing([x, e.y, e.z], [1, 0.05, -0.12]), () => cup(K, s, o)));
    if (o.band === false) return;
    const top = F.g.skullY + F.g.skull[1] + (o.over ?? 0.8);
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const a = -Math.PI / 2 + (Math.PI * i) / 8;
      pts.push([Math.sin(a) * (x + 1.0), lerp(e.y + 1, top, Math.cos(a) ** 0.62), e.z + (o.back ?? 0) * Math.cos(a), 0.28, 1.05]);
    }
    tress(K, pts, { mat: 'steel', tint: 0x8c8a84, gloss: 1, cols: 4, caps: [false, false], front: [0, 0, 1] });
  });
}
/** Round spectacles. o: { r, y, mat, tint, lens } */
export function specs(K, F, o = {}) {
  const e = F.g.eye;
  const r = o.r ?? 2.35;
  const z = F.zb + (o.out ?? 0.5);
  const x = e.x + 0.1;
  const y = e.y - 0.15;
  const mat = o.mat || 'steel';
  K.hangOn(I.head, () => {
    K.both(() => {
      K.frameAt(facing([x, y, z], [0.12, -0.05, 1]), () => ring(K, mat, r, 0.17, { tint: o.tint, gloss: 0.8 }));
      const ex = sideOf(F, F.g.ear.y + 1.6, F.g.ear.z + 1) + 0.25;
      tress(
        K,
        [
          [x + r, y + 0.5, z - 0.3, 0.14],
          [ex - 0.2, y + 0.7, z - 4, 0.13],
          [ex + 0.35, y + 0.6, F.g.ear.z + 0.6, 0.13],
        ],
        { mat, tint: o.tint, cols: 4 },
      );
    });
    tress(
      K,
      [
        [-(x - r) - 0.1, y + 0.7, z, 0.15],
        [0, y + 1.15, z + 0.25, 0.15],
        [x - r + 0.1, y + 0.7, z, 0.15],
      ],
      { mat, tint: o.tint, cols: 4 },
    );
  });
}
/** Flying goggles pushed up on the forehead (or hair). o: { y, z, tilt, strap } */
export function goggles(K, F, o = {}) {
  const y = o.y ?? 7.4;
  const z = o.z ?? F.front(2, y) + 1.1;
  K.hangOn(I.head, () => {
    K.both(() =>
      K.frameAt(facing([2.75, y, z - 0.5], [0.22, o.tilt ?? 0.42, 1]), () => {
        turned(
          K,
          'leather',
          [
            [2.5, -1.4],
            [2.95, -0.5],
            [2.75, 0.2],
          ],
          { tint: 0x3a2a22, cap: false, rx: 1.08 },
        );
        turned(
          K,
          'brass',
          [
            [2.6, 0.0],
            [2.7, 0.65],
            [2.35, 0.9],
            [2.1, 0.62],
          ],
          { rx: 1.08, capMat: 'glass', capTint: 0x3d5a52, dome: 0.5, capGloss: 1 },
        );
      }),
    );
    tress(
      K,
      [
        [-0.6, y, z + 0.1, 0.3],
        [0.6, y, z + 0.1, 0.3],
      ],
      { mat: 'brass', cols: 5 },
    );
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const a = 0.42 + ((TAU - 0.84) * i) / 10;
      const back = 0.5 - 0.5 * Math.cos(a);
      const yy = y - back * (o.drop ?? 2.4);
      const d = o.reach ?? 1.2;
      pts.push([Math.sin(a) * (F.g.skull[0] + d), yy, F.g.skullZ + Math.cos(a) * (F.g.skull[2] + d * (0.4 + 0.6 * back)), 0.95, 0.28]);
    }
    tress(K, pts, { mat: 'leather', tint: 0x4a342a, cols: 4, caps: [false, false], front: [0, 1, 0] });
  });
}
/** Earrings: hoops. */
export const hoops = (K, F, r = 1.5) =>
  K.hangOn(I.head, () =>
    K.both(() => {
      const e = F.g.ear;
      const x = sideOf(F, e.y, e.z) + 0.75;
      K.frameAt(facing([x, e.y - 3.1 * e.s - r * 0.85, e.z + 0.5], [1, 0, 0.35]), () => ring(K, 'brass', r, 0.17, { seg: K.n(12, 8), tube: 4 }));
    }),
  );
/** Headset: one earpiece, a band and a microphone on a stalk. */
export function headset(K, F, o = {}) {
  const e = F.g.ear;
  const x = sideOf(F, e.y, e.z) + 0.9;
  K.hangOn(I.head, () => {
    K.frameAt(facing([x, e.y, e.z], [1, 0, -0.1]), () => cup(K, 0.8, { tint: o.tint || '@cups' }));
    K.frameAt(facing([-x + 0.3, e.y + 2.5, e.z], [-1, 0, -0.1]), () =>
      turned(
        K,
        'leather',
        [
          [1.5, -1],
          [1.7, -0.2],
          [1.2, 0.3],
        ],
        { tint: 0x2a2522, seg: 7 },
      ),
    );
    const top = F.g.skullY + F.g.skull[1] + (o.over ?? 0.7);
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const a = -1.35 + (2.95 * i) / 8;
      pts.push([Math.sin(a) * (x + 0.4), lerp(e.y + 1, top, Math.max(0, Math.cos(a)) ** 0.62), e.z, 0.24, 0.8]);
    }
    tress(K, pts, { mat: 'steel', cols: 4, tint: 0x8c8a84, caps: [true, true], front: [0, 0, 1] });
    const m = F.my;
    tress(
      K,
      [
        [x + 0.9, e.y - 1, e.z + 1, 0.2],
        [x + 0.2, m + 1, 3.5, 0.16],
        [x - 2.6, m - 0.2, 8.3, 0.15],
        [2.9, m - 0.5, F.m0 + 0.9, 0.15],
      ],
      { mat: 'steel', tint: 0x5a5854, cols: 4, sub: 2 },
    );
    tress(
      K,
      [
        [3.5, m - 0.5, F.m0 + 0.7, 0.5],
        [2.5, m - 0.5, F.m0 + 1.2, 0.62],
        [1.7, m - 0.5, F.m0 + 1.35, 0.45],
      ],
      { mat: 'cloth', tint: 0x25231f, cols: 6 },
    );
  });
}

// ---- round the neck (metres) -------------------------------------------------------------------------------------------
/** A standing collar. o: { h, r (radius), flare, front (half gap, radians), mat, tint, lining, lean } */
export function collar(K, rig, W, o = {}) {
  const { J, t } = rig;
  const y = J.neck[1] - 0.012 * t + (o.y ?? 0);
  const r = (o.r ?? 0.07) * t;
  const h = o.h ?? 0.05;
  const fl = o.flare ?? 1.1;
  const gap = o.front ?? 0;
  const arc = gap ? [gap, TAU - gap] : [-Math.PI, Math.PI];
  const keys = [
    { at: [0, y - 0.012, -0.018], w: r * 1.04, f: r, k: r * 1.05, sub: 1, tip: o.lean ?? 0.12 },
    { at: [0, y + h * 0.5, -0.02], w: r * lerp(1, fl, 0.4), f: r * lerp(1, fl, 0.4), k: r * lerp(1, fl, 0.5), sub: 1, tip: (o.lean ?? 0.12) * 1.2 },
    { at: [0, y + h, -0.022], w: r * fl, f: r * fl, k: r * fl * 1.04, sub: 1, tip: (o.lean ?? 0.12) * 1.5 },
  ];
  K.hangOn(o.weights || W.trunk, () => {
    K.loft(o.mat || 'cloth', keys, {
      flat: true,
      arc,
      cols: o.cols ?? K.n(16, 10),
      tint: o.tint,
      lip: [0, o.lip ?? 0.007],
      lipDeep: 0.6,
      gloss: o.gloss,
      weave: o.weave,
      push: o.push,
      paint: o.paint,
    });
  });
  return keys;
}
/** A thick roll round the neck: scarves, sheepskin, padding. o: { r, fat, sag (front hangs lower), lump, mat, tint, turns } */
export function neckRoll(K, rig, W, o = {}) {
  const { J, t } = rig;
  const y = J.neck[1] + (o.y ?? 0.005) * t;
  const n = o.cols ?? K.n(16, 10);
  const m = o.tube ?? K.n(8, 6);
  const r = (o.r ?? 0.078) * t;
  const fat = (o.fat ?? 0.026) * t;
  const seed = o.seed ?? 0;
  const P = Array.from({ length: n + 1 }, (_, i) => {
    const a = (TAU * i) / n;
    const front = Math.max(0, Math.cos(a));
    const cx = Math.sin(a) * r * 1.02;
    const cz = -0.018 * t + Math.cos(a) * r * (1 + front * (o.jut ?? 0.12));
    const cy = y - front * front * (o.sag ?? 0.03) * t + (1 - front) * 0.008;
    return Array.from({ length: m + 1 }, (_, j) => {
      const b = (TAU * j) / m;
      const wob = 0.6 * Math.sin(a * 6 + seed + Math.cos(b) * 2) + 0.4 * Math.sin(a * 9 - seed + Math.sin(b) * 2.5);
      const q = fat * (1 + (o.lump ?? 0.12) * wob);
      const out = Math.cos(b) * q;
      return [cx + Math.sin(a) * out, cy + Math.sin(b) * q * (o.tall ?? 1.15), cz + Math.cos(a) * out];
    });
  });
  K.hangOn(W.trunk, () => K.grid(o.mat || 'cloth', P, { tint: o.tint, flip: true, gloss: o.gloss, weave: o.weave, paint: o.paint }));
}
/** Ear defenders worn round the neck, cups under the jaw. */
export function necklace(K, rig, W, o = {}) {
  const { J, t } = rig;
  const s = 0.0105 * t;
  const y = J.neck[1] - 0.012 * t;
  K.pin(W.trunk, [0, y - 0.05, 0.09], () => {
    K.both(() => K.frameAt(facing([0.062 * t, y - 0.02 * t, (o.z ?? 0.075) * t], [0.75, 0.1, 0.75]).scale(V(s, s, s)), () => cup(K, 1, o)));
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const a = 0.75 + ((TAU - 1.5) * i) / 8;
      pts.push([Math.sin(a) * 0.098 * t, y + 0.012 + 0.012 * (1 - Math.cos(a)), -0.02 + Math.cos(a) * 0.098 * t, 0.009, 0.003]);
    }
    tress(K, pts, { mat: 'steel', tint: 0x8c8a84, gloss: 1, cols: 4, caps: [false, false], front: [0, 1, 0] });
  });
}

// ---- cloth over clothes -----------------------------------------------------------------------------------------------------------
/** A panel laid over part of a loft: bibs, yokes, lapels. a: [from, to] radians, t: [from, to], both may be functions of the other. */
export function panel(K, W, L, o) {
  const nc = o.cols ?? K.n(10, 6);
  const nr = o.rows ?? K.n(5, 3);
  const off = o.off ?? 0.008;
  const P = [];
  for (let r = -1; r <= nr + 1; r++) {
    const v = Math.min(1, Math.max(0, r / nr));
    const row = [];
    for (let c = -1; c <= nc + 1; c++) {
      const u = Math.min(1, Math.max(0, c / nc));
      const [a0, a1] = o.a(v);
      const edge = r < 0 || c < 0 || r > nr || c > nc;
      row.push(L.point(lerp(a0, a1, u), lerp(o.t[0], o.t[1], v), edge ? -0.002 : off + (o.push?.(u, v) ?? 0)));
    }
    P.push(row);
  }
  K.hangOn(W, () =>
    K.grid(o.mat || 'cloth', P, {
      tint: o.tint,
      gloss: o.gloss,
      weave: o.weave,
      flip: !!o.flip,
      paint: (r, c) => (r === 0 || c === 0 || r === nr + 2 || c === nc + 2 ? 0.55 : (o.paint?.(c / nc, r / nr) ?? 1)),
    }),
  );
}
/** The lower half of an apron: a panel of skirt over the front. o: as skirt(), wide = half angle */
export const apron = (K, rig, W, o) =>
  skirt(K, rig, W, { fold: 0.008, n: 5, ...o, arc: [-(o.wide ?? 1.25), o.wide ?? 1.25], cols: o.cols ?? K.n(12, 7), lining: o.lining ?? o.tint });

/** A cape from the shoulders. o: { arc (radians, 0 = front), top, hem, wTop, wHem, fold, tint, lining } hangs on the tail bones. */
export function cape(K, rig, W, o) {
  const { J, t } = rig;
  const top = J.neck[1] + (o.y ?? 0.012) * t;
  const w0 = o.over ?? 0.165;
  const e = o.flare ?? 0;
  const keys = (d) =>
    [
      [0, 0.078, 0.072, 0.075],
      [0.055, w0, 0.092, 0.1],
      [0.13, w0 + 0.055, 0.125, 0.135],
      [0.3, w0 + 0.062 + e * 0.2, 0.15 + e * 0.2, 0.17 + e * 0.2],
      [0.65, w0 + 0.068 + e * 0.6, 0.17 + e * 0.6, 0.2 + e * 0.6],
      [1, w0 + 0.075 + e, 0.18 + e, 0.225 + e],
    ].map(([u, w, f, k], i) => ({
      at: [0, lerp(top, o.hem, u), -0.02],
      w: w * t + d,
      f: f * t + d,
      k: k * t + d,
      n: 2.3,
      sub: i > 1 && K.fine ? 2 : 1,
    }));
  const ripple = (a, tt) => folds(a, o.n ?? 6, 2) * (o.fold ?? 0.014) * ease(1.5, 5, tt);
  K.hangOn(o.weights || W.tail, () => {
    const cols = o.cols ?? K.n(14, 8);
    K.loft(o.mat || 'cloth', keys(0), {
      flat: true,
      arc: o.arc,
      cols,
      tint: o.tint,
      lip: [0, 0.007],
      push: ripple,
      gloss: o.gloss,
      weave: o.weave,
      paint: (a, tt) => 0.86 + 0.14 * (0.5 + folds(a, o.n ?? 6, 2) * 0.5) + (o.trim && tt > 4.7 ? -0.2 : 0),
    });
    K.loft(o.mat || 'cloth', keys(-0.007), {
      flat: true,
      flip: true,
      arc: o.arc,
      cols: Math.round(cols * 0.7),
      tint: o.lining || o.tint,
      push: ripple,
    });
  });
}
/** A hanging tool on a strap or belt: anything built round the origin, z out. */
export const hang = (K, W, L, a, t, off, fn, spin = 0) => {
  const { p, m } = L.place(a, t, off, spin);
  K.pin(W, p, () => K.frameAt(m, fn));
};
