// The Long Rest. A monastery's bell tower, nine hundred metres of it, laid on its side, padded, and sent out in a
// nightcap. Its six cloister gardens are what swallows the sound: each lives under a pair of quilted lids, and can only
// be hurt with its lids open.
import { C, TAU, around, ball, both, curve, pipe, rod, rope, segs, skin, turn, turnAft } from './kit.js';

const TWO = [-1, 1];
const FELT = 0x4b4978;
const DEEP = 0x322f55;
const PLUM = 0x5a3b5c;
const MOSS = 0x4d5f4a;

export const REST = {
  R: 44, // a garden
  shut: 0.04, // how far the lids rock back when shut and when open, in radians
  open: 1.62,
};
/** Where the gardens are: [x, y, z, roll]. side 1 puts them to starboard. */
export const restGardens = (side = 1) =>
  Array.from({ length: 6 }, (_, i) => {
    const up = i % 2 ? -1 : 1;
    return { x: side * 92, y: up * 27, z: -128 + i * 83, tilt: up * 0.5, side };
  });

/** A flat-sided bar along z with softened corners. */
function bar(b, mat, h, z0, z1, o = {}) {
  const c = o.chamfer ?? h * 0.16;
  const s = [[h, c - h], [h, h - c], [h - c, h], [c - h, h], [-h, h - c], [-h, c - h], [c - h, -h], [h - c, -h]];
  b.extrude(mat, { at: [o.x || 0, o.y || 0, z0], shape: s, d: z1 - z0, bevel: o.bevel ?? 2, crease: 0.2, ...o });
}

export function restHull(b, o = {}) {
  const side = o.side || 1;
  // ---- the shaft
  bar(b, 'felt', 50, -160, 340, { tint: FELT, quilt: 22 });
  bar(b, 'felt', 61, 330, 436, { tint: DEEP, quilt: 26, chamfer: 14 });
  bar(b, 'felt', 66, 338, 352, { tint: PLUM, chamfer: 14, bevel: 5 });
  // corners are bolsters, and every so often it is tied round
  for (const x of TWO) for (const y of TWO) turn(b, 'felt', [x * 47, y * 47, 332],
    [[0, 0], [9, 2], [10, 40], [9.2, 164], [10, 166], [9.4, 330], [10, 332], [9, 486], [0, 492]], { tint: 0x3f3d6c, quilt: 30, seg: segs(b, 12, 7) });
  for (const z of [212, 92, -28]) {
    const h = 53;
    const k = 10;
    const p = [[h, -h + k], [h, h - k], [h - k, h], [k - h, h], [-h, h - k], [-h, k - h], [k - h, -h], [h - k, -h],
      [h, -h + k]].map(([x, y]) => [x, y, z]);
    for (const d of [-3.2, 3.2]) pipe(b, 'cloth', p.map((q) => [q[0], q[1], q[2] + d]), 3, { bend: 6, radial: segs(b, 7, 5), tint: C.rope });
    const kn = [side * 30, 54, z];
    ball(b, 'cloth', kn, 7, { tint: C.rope });
    both((s) => rope(b, [[kn[0] + s * 4, 56, z], [kn[0] + s * 14, 58, z + s * 6], [kn[0] + s * 20, 52, z + s * 14]], 1.6));
  }
  arcades(b, side);
  belfry(b);
  cap(b, side);
  stern(b);
  rigging(b, side);
  // necks for the gardens to stand on
  for (const g of restGardens(side)) {
    const n = [Math.cos(g.tilt) * side, Math.sin(g.tilt)];
    const base = [side * 44, g.y * 0.62, g.z];
    const tip = [g.x - n[0] * 13, g.y - n[1] * 13, g.z];
    rod(b, 'felt', base, tip, 24, { r2: 17, tint: DEEP, quilt: 9, seg: segs(b, 14, 8), caps: false });
    for (const t of [0.25, 0.55, 0.85]) {
      const c = base.map((v, k) => v + (tip[k] - v) * t);
      b.torus('cloth', { at: c, rot: [0, 0, Math.atan2(tip[1] - base[1], tip[0] - base[0]) - Math.PI / 2], R: 24 - 7 * t, r: 2.2,
        seg: segs(b, 14, 9), tubeSeg: 5, tint: C.rope });
    }
  }
}

/** Blind arches down all four faces with the cells of the brothers in them, one candle each. */
function arcades(b, side) {
  let n = 7;
  const rnd = () => ((n = (n * 16807) % 2147483647) & 0xffff) / 65536;
  for (let f = 0; f < 4; f++) {
    b.at({ rz: (f * Math.PI) / 2 }, () => {
      for (const u of [-27, 0, 27]) {
        const w = 9.6;
        const top = -118;
        const pts = [[u - w, 51, 322], [u - w, 51, top]];
        for (let i = 1; i < 8; i++) pts.push([u - Math.cos((i / 8) * Math.PI) * w, 51, top - Math.sin((i / 8) * Math.PI) * w * 1.5]);
        pts.push([u + w, 51, top], [u + w, 51, 322]);
        pipe(b, 'felt', pts, 2, { bend: 0, radial: 5, tint: 0x5f5d94 });
        // cells
        for (let i = 0; i < 31; i++) {
          const z = 312 - i * 13.6;
          for (const s of TWO) {
            if (rnd() < 0.3) continue;
            const [x, k] = [u + s * 4.2, rnd()];
            const teal = k > 0.93;
            const [hw, hl] = [1.15, 2.4];
            b.quad('glowing', { p: [[x - hw, 50.7, z + hl], [x + hw, 50.7, z + hl], [x + hw, 50.7, z - hl], [x - hw, 50.7, z - hl]],
              tint: teal ? C.teal : k > 0.5 ? 0xffc98a : 0xffe2b4, power: teal ? 2 : 0.7 + k * 1.6 });
          }
        }
      }
      // little balconies, with somebody's bedding over the rail
      if (b.fine)
        for (let i = 0; i < 5; i++) {
          const z = 280 - i * 84 + rnd() * 20;
          const u = [-13.5, 13.5][i & 1];
          b.box('walnut', { at: [u, 50, z], size: [5, 5, 14], bevel: 0.6, tint: 0x5d3d2a });
          b.box('cloth', { at: [u + 2.4, 49.4, z - 2], size: [1, 6.2, 5], bevel: 0.4, tint: [0xd8cba8, 0xa8584a, 0x8f8a5c][i % 3] });
        }
    });
  }
  void side;
}

/** Where the bell is. It has been wrapped up and tied, very kindly, so that it cannot. */
function belfry(b) {
  bar(b, 'felt', 60, -176, -156, { tint: DEEP, bevel: 5, chamfer: 12, quilt: 12 });
  bar(b, 'walnut', 50, -182, -174, { tint: 0x4a3226 });
  // each wall is a comb: three arches, open to the space where the bell hangs
  const shape = [[-50, 0]];
  const [w, pier] = [21.4, 8];
  let u = -40;
  for (let i = 0; i < 3; i++) {
    shape.push([u, 0], [u, 78]);
    for (let k = 1; k < 7; k++) shape.push([u + w / 2 - Math.cos((k / 7) * Math.PI) * (w / 2), 78 + Math.sin((k / 7) * Math.PI) * 15]);
    shape.push([u + w, 78], [u + w, 0]);
    u += w + pier;
  }
  shape.push([50, 0], [50, 112], [-50, 112]);
  for (let f = 0; f < 4; f++) b.at({ rz: (f * Math.PI) / 2 },
    () => b.extrude('felt', { at: [0, 41, -182], rot: [-Math.PI / 2, 0, 0], shape, d: 9, bevel: 1.1, tint: 0x565486, quilt: 13 }));
  bar(b, 'felt', 58, -312, -292, { tint: DEEP, bevel: 6, chamfer: 12, quilt: 12 });
  bar(b, 'walnut', 44, -294, -290, { tint: 0x4a3226 });
  // the bell itself: mouth aft
  const lump = (p, i, t) => {
    const k = 1 + 0.03 * Math.sin(t * TAU * 5 + i * 9) + 0.02 * Math.sin(t * TAU * 11 - i * 21);
    return [p[0] * k, p[1] * k, p[2]];
  };
  const bell = [[-286, 0, 3, 3, 3], [-283, 0, 14, 14, 14], [-272, 0, 21, 21, 21], [-250, 0, 24, 24, 24], [-226, 0, 27, 27, 27],
    [-210, 0, 33, 33, 33], [-203, 0, 36, 36, 36], [-199, 0, 33, 33, 33], [-197, 0, 20, 20, 20]].map((r) => [...r, 2]);
  skin(b, 'cloth', bell, { tint: 0xbdae88, warp: lump, n: segs(b, 24, 14), sub: 2 });
  for (const [z, r] of [[-272, 21.8], [-246, 25.4], [-222, 28.8]]) b.torus('cloth',
    { at: [0, 0, z], rot: [Math.PI / 2, 0, 0], R: r, r: 1.3, seg: segs(b, 22, 14), tubeSeg: 5, tint: 0x8a6c40 });
  around(b.fine ? 8 : 5, 1, (a, x, y) => rope(b,
    [[x * 13, y * 13, -285], [x * 25, y * 25, -248], [x * 36.5, y * 36.5, -204], [x * 18, y * 18, -195]], 1.1, { tint: 0x8a6c40 }));
  ball(b, 'cloth', [0, 0, -193], 9, { tint: 0x8a6c40 }); // the knot
  b.torus('brass', { at: [0, 0, -287], rot: [Math.PI / 2, 0, 0], R: 6, r: 1.6, seg: 12, tubeSeg: 5, tint: C.bronze, wear: 0.6 });
  // two dim lamps so that whoever is watching it can see
  both((s) => ball(b, 'glowing', [s * 30, 30, -188], 2.6, { tint: 0xffc98a, power: 9, seg: 8, rings: 5 }));
}

/** The spire. It was slate once. It is a nightcap now, and it has flopped. */
function cap(b, side) {
  const rows = [[-306, 0, 58, 5], [-316, 0, 60, 4.4], [-340, -1, 51, 3.4], [-372, -4, 38, 2.8], [-402, -11, 26, 2.4], [-428, -24, 17, 2.1],
    [-444, -42, 11, 2], [-450, -62, 6.5, 2]];
  const wrinkle = (p, i, t) => {
    const k = 1 + 0.035 * Math.sin(i * 46 + Math.sin(t * TAU * 2) * 1.6) * Math.min(1, i * 4);
    const c = rowY(i);
    return [p[0] * k, c + (p[1] - c) * k, p[2]];
  };
  const rowY = (i) => {
    const f = i * (rows.length - 1);
    const k = Math.min(rows.length - 2, Math.floor(f));
    return rows[k][1] + (rows[k + 1][1] - rows[k][1]) * (f - k);
  };
  skin(b, 'felt', rows.map(([z, y, r, e]) => [z, y, r, r, r, e]), { tint: 0x5e3b5c, quilt: 17, warp: wrinkle, n: segs(b, 36, 18), sub: 3 });
  // the brim, rolled up, and the bobble
  const p = [];
  for (let i = 0; i <= 24; i++) {
    const t = (i / 24) * TAU;
    const [c, s] = [Math.cos(t), Math.sin(t)];
    const e = 2 / 5;
    p.push([Math.sign(s) * Math.abs(s) ** e * 60, Math.sign(c) * Math.abs(c) ** e * 60, -309]);
  }
  pipe(b, 'cloth', p, 8.5, { bend: 0, radial: segs(b, 9, 6), tint: 0xcabc98 });
  ball(b, 'cloth', [0, -72, -452], 13, { tint: 0xcabc98, seg: segs(b, 16, 9), rings: segs(b, 11, 6) });
  around(b.fine ? 26 : 0, 1, (a, x, y, i) => {
    const t = Math.acos(1 - (2 * (i + 0.5)) / 26);
    const [cx, cy, cz] = [Math.sin(t) * Math.sin(i * 2.4), Math.cos(t), Math.sin(t) * Math.cos(i * 2.4)];
    rod(b, 'cloth', [cx * 11, -72 + cy * 11, -452 + cz * 11], [cx * 17, -72 + cy * 17, -452 + cz * 17], 2.6, { r2: 1, tint: 0xd8ccaa, seg: 4 });
  });
  // one eye, under the brim, looking at whoever is on the garden side
  b.at({ x: side * 47, y: -14, z: -318, ry: -side * 0.95, rx: -0.12 }, () => {
    const r = 15;
    turn(b, 'leather', [0, 0, 5], [[r, 0], [r * 1.36, 0.6], [r * 1.4, 4.5], [r * 1.2, 8], [r, 7.4]],
      { tint: C.cork, gloss: 1.7, seg: segs(b, 24, 14) });
    b.sphere('glowing', { at: [0, -r, 5], r, tint: C.teal, power: 1.7, seg: segs(b, 22, 14), rings: segs(b, 12, 8) });
    ball(b, 'glowing', [0, 0, -r * 0.44], r * 0.42, { tint: 0xe8fff4, power: 6, seg: 14, rings: 7 });
    ball(b, 'glass', [0, 0, -r * 0.62], r * 0.2, { tint: 0x05100e, seg: 10, rings: 5 });
    for (const [tilt, arc] of [[-0.42, [Math.PI / 2, Math.PI * 1.5]], [0.75, [-Math.PI / 2, Math.PI / 2]]])
      b.lathe('felt', { at: [0, 0, 5], rot: [-Math.PI / 2 + tilt, 0, 0],
        profile: [[r * 1.1, 0], [r * 1.06, r * 0.4], [r * 0.82, r * 0.78], [r * 0.45, r * 1.02], [0, r * 1.1]], arc, seg: segs(b, 16, 10),
        vseg: 99, crease: 1.2, tint: DEEP });
  });
}

/** What was the way in: steps, a door nobody has used for a while, and three slow breaths of engine. */
function stern(b) {
  for (let i = 0; i < 3; i++) bar(b, 'plate', 50 - i * 7, 436 + i * 4, 441 + i * 4, { tint: 0x6d6a80, wear: 0.4, bevel: 0.8 });
  const arch = [[-11, 0], [11, 0], [11, 20], ...Array.from({ length: 7 },
    (_, i) => [Math.cos(((i + 1) / 8) * Math.PI) * 11, 20 + Math.sin(((i + 1) / 8) * Math.PI) * 13]), [-11, 20]];
  b.extrude('walnut', { at: [0, -12, 448], shape: arch, d: 3, bevel: 0.6, tint: 0x5a3426 });
  b.extrude('glowing', { at: [0, -9, 451], shape: arch.map(([x, y]) => [x * 0.16, y * 0.8]), d: 0.4, bevel: 0.1, tint: 0xffc98a, power: 5 });
  for (const [x, y] of [[0, 40], [-36, -28], [36, -28]]) {
    const pr = [[16, 0]];
    for (let i = 0; i < 4; i++) pr.push([21, 5 + i * 11], [16.5, 10.5 + i * 11]);
    turnAft(b, 'felt', [x, y, 430], pr, { tint: DEEP, crease: 1.2, seg: segs(b, 20, 12) });
    turnAft(b, 'leather', [x, y, 474], [[16, -1], [20, 3], [18, 14], [13, 14], [12, 8]], { tint: C.cork, gloss: 1.6, seg: segs(b, 20, 12) });
    turnAft(b, 'glowing', [x, y, 474], [[12.4, 9], [0, 8]], { tint: C.teal, power: 3, seg: 14 });
  }
}

/** Buttresses on the side that is not the garden, a boat or two hung under the keel, and the washing. */
function rigging(b, side) {
  for (let i = 0; i < 5; i++) {
    const z = 270 - i * 92;
    const x = -side;
    const pts = [[x * 50, 34, z], [x * 78, 30, z], [x * 98, 8, z], [x * 104, -24, z], [x * 104, -58, z]];
    pipe(b, 'felt', curve(pts, segs(b, 10, 6)), 6, { bend: 0, radial: 6, tint: 0x4a4880, taper: (t) => 0.7 + 0.5 * t });
    ball(b, 'felt', [x * 104, -62, z], 11, { sy: 1.2, tint: DEEP, seg: 9, rings: 6 });
    rod(b, 'cloth', [x * 104, -52, z], [x * 50, -40, z], 1.6, { tint: C.rope, seg: 4 });
    ball(b, 'glowing', [x * 104, -77, z], 2.4, { tint: C.teal, power: 6, seg: 7, rings: 4 });
  }
  // tenders, asleep on their ropes
  for (let i = 0; i < 4; i++) {
    const z = 248 - i * 96;
    const s = i % 2 ? 14 : -14;
    skin(b, 'felt', [[-9, 0, 1.9, 1.8, 1.8], [-7, 0, 2.5, 2.3, 2.1], [-1, 0, 2.8, 2.6, 2.2], [4, 0.2, 1.7, 1.7, 1.4],
      [9, 0.9, 0.3, 0.4, 0.3]].map(([q, y, a, c, d]) => [z + q, y - 63, a, c, d, 2.2]),
      { tint: 0x5d5b92, warp: (p) => [p[0] + s, p[1], p[2]], n: segs(b, 12, 8), sub: 1, ends: [0] });
    for (const q of [-5, 4]) rod(b, 'cloth', [s, -60.6, z + q], [s, -49, z + q], 0.35, { tint: C.rope, seg: 4 });
    ball(b, 'glowing', [s, -61.8, z - 9.4], 0.7, { tint: C.teal, power: 9, seg: 6, rings: 4 });
  }
  // washing day
  const line = (p, q, sag, n) => {
    const at = (t) => p.map((v, k) => v + (q[k] - v) * t - (k === 1 ? Math.sin(t * Math.PI) * sag : 0));
    pipe(b, 'cloth', Array.from({ length: 9 }, (_, i) => at(i / 8)), 0.45, { bend: 0, radial: 3, tint: C.rope });
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const c = at(t);
      const h = 4 + ((i * 7) % 5);
      const tint = [0xe8dcc0, 0xd6c7a0, 0xb9694f, 0xe8dcc0, 0x7f86b8][i % 5];
      b.quad('cloth', { p: [[c[0], c[1] - h, c[2] - 2.6], [c[0] + 0.5, c[1] - h, c[2] + 2.4], [c[0], c[1], c[2] + 2.4],
        [c[0], c[1], c[2] - 2.6]], tint });
      b.quad('cloth', { p: [[c[0] + 0.5, c[1] - h, c[2] + 2.4], [c[0], c[1] - h, c[2] - 2.6], [c[0], c[1], c[2] - 2.6],
        [c[0], c[1], c[2] + 2.4]], tint });
    }
  };
  const mast = (x, y, z, h) => {
    rod(b, 'walnut', [x, y, z], [x, y + h, z], 1.5, { r2: 0.9, tint: 0x6b452b, seg: 6 });
    ball(b, 'glowing', [x, y + h + 1.4, z], 1.5, { tint: 0xffc98a, power: 9, seg: 7, rings: 4 });
  };
  mast(-side * 20, 48, 300, 40);
  mast(-side * 20, 48, 150, 34);
  mast(-side * 20, 48, 0, 40);
  mast(-side * 20, 48, -140, 34);
  line([-side * 20, 86, 300], [-side * 20, 80, 150], 14, b.fine ? 15 : 7);
  line([-side * 20, 80, 150], [-side * 20, 86, 0], 14, b.fine ? 15 : 7);
  line([-side * 20, 86, 0], [-side * 20, 80, -140], 12, b.fine ? 13 : 6);
}

/** One garden, lying face up at the origin. */
export function garden(b) {
  const R = REST.R;
  const n = segs(b, 36, 20);
  b.lathe('felt', { at: [0, 0, 0], profile: [[17, -14.5], [33, -9], [42, -2], [R + 1, 3], [R + 1, 6], [R - 1, 7]], seg: n, vseg: 99, crease: 1,
    tint: DEEP, quilt: 11 });
  b.torus('cloth', { at: [0, 5.5, 0], R: R + 0.6, r: 1.5, seg: n, tubeSeg: 4, tint: C.rope });
  // the walk round it: a wall with lights, a sloping roof, pillars
  b.lathe('plate', { at: [0, 0, 0], profile: [[29, 3.4], [R - 2, 3.4], [R - 2, 12]].reverse(), seg: n, vseg: 99, crease: 0.2, tint: 0xa39a84,
    wear: 0.4 });
  b.lathe('enamel', { at: [0, 0, 0], profile: [[R - 0.5, 6], [R - 0.5, 13.4], [27.6, 9.6], [27.6, 8.6]], seg: n, vseg: 99, crease: 0.3,
    tint: 0x6d3b33, wear: 0.5 });
  b.lathe('walnut', { at: [0, 0, 0], profile: [[27.6, 8.6], [R - 2, 12.2]].reverse(), seg: n, vseg: 99, tint: 0x4a3226 });
  around(b.fine ? 24 : 14, 28.6, (a, x, z, i) => {
    rod(b, 'plate', [x, 3, z], [x, 9, z], 0.75, { tint: 0xd8ccb0, seg: 4, caps: false });
    if (i % 4 === 2) ball(b, 'glowing', [x * 1.22, 8.6, z * 1.22], 0.9, { tint: 0xffc98a, power: 9, seg: 5, rings: 3 });
  });
  // the garden: grey moss, four beds, paths of cork worn down the middle
  b.lathe('felt', { at: [0, 0, 0], profile: [[29, 3.2], [20, 3.9], [0, 4.2]], seg: n, vseg: 99, crease: 1, tint: MOSS });
  for (let i = 0; i < 4; i++)
    b.at({ ry: (i * Math.PI) / 2 }, () => {
      b.quad('leather', { p: [[-1.7, 4.45, 28], [1.7, 4.45, 28], [1.7, 4.6, 8], [-1.7, 4.6, 8]], tint: C.cork, gloss: 1.7 });
      b.at({ ry: Math.PI / 4 }, () => {
        b.lathe('felt', { at: [0, 4, 0], arc: [-0.52, 0.52], profile: [[12.6, 0], [15, 0], [15, 2.3], [12.6, 2.3], [12.6, 0]], seg: 7, vseg: 99,
          crease: 0.3, tint: 0x3c5140 });
        b.lathe('felt', { at: [0, 4, 0], arc: [-0.6, 0.6], profile: [[22, 0], [24.6, 0], [24.6, 2.6], [22, 2.6], [22, 0]], seg: 9, vseg: 99,
          crease: 0.3, tint: 0x3c5140 });
        rod(b, 'walnut', [0, 4, 18.4], [0, 8, 18.4], 0.5, { seg: 5, tint: 0x5d3d2a });
        ball(b, 'felt', [0, 10.6, 18.4], 3.7, { sy: 1.15, tint: [0x5f7a52, 0x8a5a68, 0x5f7a52, 0x74805a][i], seg: 9, rings: 6 });
        both((s) => ball(b, 'felt', [s * 6.5, 6, 17], 1.7, { tint: 0x74805a, seg: 7, rings: 4 }));
      });
    });
  b.lathe('plate', { at: [0, 4, 0], profile: [[8.6, 0], [8.6, 2.4], [7.6, 2.6], [7.2, 1.4]], seg: segs(b, 20, 12), vseg: 99, crease: 0.4,
    tint: 0xd8ccb0, wear: 0.4 });
}
/** The thing in the middle of the garden that listens. Its own part, so it can go out. */
export function gardenHeart(b) {
  b.lathe('glowing', { at: [0, 4, 0], profile: [[7.3, 1.5], [6.4, 4.2], [3.8, 6.6], [0, 7.6]], seg: segs(b, 20, 12), vseg: 99, crease: 1.2,
    tint: C.teal, power: 2.6 });
  b.lathe('glowing', { at: [0, 4, 0], profile: [[3.4, 6.7], [2, 8], [0, 8.5]], seg: 12, vseg: 99, crease: 1.2, tint: 0xf0fff8, power: 9 });
}
/** Half of the quilt that covers it. The other half is the same thing turned round. Hinged on the x axis. */
export function gardenLid(b) {
  const [R, H] = [REST.R + 4, 27];
  const prof = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 6) * (Math.PI / 2);
    return [Math.cos(a) * R, Math.sin(a) * H];
  });
  const n = segs(b, 20, 12);
  b.lathe('felt', { at: [0, 0, 0], arc: [-Math.PI / 2, Math.PI / 2], profile: prof, seg: n, vseg: 99, crease: 1.2, tint: 0x545286, quilt: 10 });
  b.lathe('cloth', { at: [0, -1.2, 0], arc: [-Math.PI / 2, Math.PI / 2], profile: prof.map(([r, y]) => [r * 0.965, y]).reverse(), seg: n,
    vseg: 99, crease: 1.2, tint: 0x7a78a6 });
  // piping along the join, and buttons
  pipe(b, 'cloth', Array.from({ length: 15 }, (_, i) => [Math.cos((i / 14) * Math.PI) * R * 0.985, Math.sin((i / 14) * Math.PI) * H * 0.985, 0]),
    1.5, { bend: 0, radial: 5, tint: C.rope });
  for (const [a, e] of [[-0.8, 0.5], [0, 0.75], [0.8, 0.5]]) ball(b, 'enamel',
    [Math.sin(a) * Math.cos(e) * R, Math.sin(e) * H, Math.cos(a) * Math.cos(e) * R], 1.8, { tint: C.wax, wear: 0, seg: 8, rings: 5 });
}
