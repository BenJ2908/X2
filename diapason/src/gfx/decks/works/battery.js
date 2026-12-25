// BATTERY SIX. Three gunners, one kettle. The gun-house itself, with its seat and its gun, is src/modes/turret/house.js; this is the way up to it.
import * as THREE from 'three';
import { STYLES, face, rail, sign, caged, gauge } from '../../kit.js';
import { ModelBuilder } from '../../builder.js';
import { Mover } from '../../../world/mover.js';
import { bend, cutRects, isModel, mat, pairs, post, rect, rivets, section, slab, spaced, strut, tone, trios } from './common.js';
import { place } from './ironwork.js';

const RIB = 0x7c3a2c;
const SHELL = pairs([0, 0, 0.052, 0, 0.056, 0.01, 0.05, 0.03, 0.05, 0.34, 0.036, 0.42, 0.036, 0.46, 0.03, 0.5, 0, 0.56]); // the same round the gun-house keeps

// ---- the style ------------------------------------------------------------------------------------------------------------------
/** Low rooms with cream shoulders and oxide ribs. Room options read by this style: rib (2.4 between ribs), cove (0.9: radius of the shoulders; 0 square), dado (tint of the tile), tint (paint above), floor ('lino' | 'tread'), holes ([[x0, z0, x1, z1], …] in the floor), lamp (power of the caged lamps, 4; 2.2 on the walls of a shaft), lampEvery (4.8), shaft (true: a tall room; tile all the way up, no shoulders, oxide girts, lamps on the long walls every 4 m) */
STYLES.battery = {
  surf: 'tile',
  floor(b, r) {
    const m = r.floor || (r.shaft ? 'tread' : 'lino');
    const e = m === 'lino' ? 0.24 : 0;
    for (const q of cutRects([r.x[0] + e, r.z[0] + e, r.x[1] - e, r.z[1] - e], r.holes)) slab(b, m, q[0], q[2], q[1], q[3], r.y, { tint: m === 'lino' ? 0xe0c8b0 : undefined, gloss: 0.8, seg: 0.9 }); // prettier-ignore
    if (e) {
      const k = { tint: 0x5a2219, gloss: 0.7, seg: 1.4 };
      slab(b, 'tile', r.x[0], r.x[1], r.z[0], r.z[0] + e, r.y, k);
      slab(b, 'tile', r.x[0], r.x[1], r.z[1] - e, r.z[1], r.y, k);
      slab(b, 'tile', r.x[0], r.x[0] + e, r.z[0] + e, r.z[1] - e, r.y, k);
      slab(b, 'tile', r.x[1] - e, r.x[1], r.z[0] + e, r.z[1] - e, r.y, k);
    }
    for (const q of cutRects([r.x[0] - 0.35, r.z[0] - 0.35, r.x[1] + 0.35, r.z[1] + 0.35], r.holes)) b.wall({ at: [(q[0] + q[2]) / 2, r.y - 0.4, (q[1] + q[3]) / 2], size: [q[2] - q[0], 0.4, q[3] - q[1]], surf: m === 'lino' ? 'tile' : 'metal' }); // prettier-ignore
  },
  wall(b, w, { room }) {
    const H = w.h;
    const D = room.shaft ? H : 1.25;
    const long = (w.side === 'e' || w.side === 'w') === room.d >= room.w;
    const cove = room.shaft ? 0 : (room.cove ?? 0.9);
    const lo = room.dado || 0x2f5d4e;
    const up = room.tint || 0xe6d9b8;
    for (const s of w.segs) {
      const lay = (m, y0, y1, tint) => {
        const a = Math.max(s.y0, y0);
        const c = Math.min(s.y1, y1);
        if (c - a > 0.01) face(b, m, s.x0, s.x1, a, c, { tint, seg: 1, gloss: 0.9 });
      };
      if (room.shaft) {
        lay('tile', 0, 2.6, lo);
        lay('tile', 2.6, H, 0xd8d2bd);
      }
      else {
        lay('tile', 0, D, lo);
        lay('panel', D, long && cove ? H - cove : H, up);
      }
    }
    rail(b, 'enamel', w, 0, pairs([0.08, 0, 0.05, 0.03, 0.02, 0.1, 0, 0.14]), { tint: 'ink', crease: 1 });
    if (!room.shaft) rail(b, 'brass', w, D - 0.02, pairs([0, 0, 0.025, 0.008, 0.025, 0.045, 0, 0.055]), { crease: 0.7 });
    for (const s of w.full) {
      const L = s.x1 - s.x0;
      if (!room.shaft && L > 1.2) rivets(b, spaced([s.x0 + 0.2, D + 0.14, 0.001], [s.x1 - 0.2, D + 0.14, 0.001], 0.3), [0, 0, 1], { tint: 'cream', mat: 'enamel', r: 0.02 });
      if (room.shaft) {
        for (let y = 2.6; y < H - 0.4; y += 2.6) section(b, 'enamel', [s.x0, y, 0.05], [s.x1, y, 0.05], rect(0.1, 0.14), { tint: RIB, seg: 2 });
        if (long) for (let y = 2.0, i = 0; y < H; y += 4, i++) b.at({ x: (s.x0 + s.x1) / 2 + (i % 2 ? 0.7 : -0.7) }, () => {
          caged(b, { at: [0, y, 0], wall: true, power: room.lamp ?? 2.2 });
        }); // prettier-ignore
      }
    }

  },
  ceiling(b, r) {
    const alongZ = r.d >= r.w;
    const L = alongZ ? r.d : r.w;
    const W = alongZ ? r.w : r.d;
    const H = r.h;
    const cove = r.shaft ? 0 : (r.cove ?? 0.9);
    const up = r.tint || 0xe6d9b8;
    b.wall({ at: [(r.x[0] + r.x[1]) / 2, r.y + H, (r.z[0] + r.z[1]) / 2], size: [r.w + 0.7, 0.3, r.d + 0.7], noNav: true });
    b.at({ x: alongZ ? (r.x[0] + r.x[1]) / 2 : r.x[0], y: r.y, z: alongZ ? r.z[0] : (r.z[0] + r.z[1]) / 2, ry: alongZ ? -Math.PI / 2 : 0 }, () => {
      const h = W / 2;
      const n = b.detail ? 5 : 3;
      const line = [[-h, H - cove]];
      for (let i = 1; i <= n; i++) line.push([-h + cove * (1 - Math.cos((i / n) * (Math.PI / 2))), H - cove + cove * Math.sin((i / n) * (Math.PI / 2))]);
      if (!cove) line.splice(0, line.length, [-h, H]);
      const P = [...line, ...line.map(([z, y]) => [-z, y]).reverse()];
      for (let i = 0; i + 1 < P.length; i++) {
        const [p, q] = [P[i], P[i + 1]];
        if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.01) continue;
        b.quad('panel', { tint: up, seg: 1.1, p: trios([0, p[1], p[0], L, p[1], p[0], L, q[1], q[0], 0, q[1], q[0]]) });
      }
      if (r.shaft) return;
      const m = Math.max(1, Math.round(L / (r.rib || 2.4)));
      for (let i = 0; i <= m; i++) {
        const x = Math.min(L - 0.07, Math.max(0.07, (L * i) / m));
        bend(b, 'enamel', P.map(([z, y]) => [x, y, z]), [-1, 0, 0], pairs([0.07, 0, 0.07, -0.1, -0.07, -0.1, -0.07, 0]).reverse(), { tint: RIB, seg: 1.2, skip: [3] }); // prettier-ignore
        if (cove) for (const e of [-1, 1]) b.box('enamel', { at: [x, H - cove - 0.2, e * (h - 0.07)], size: [0.2, 0.22, 0.14], tint: RIB, bevel: 0.03 });
      }
    });
  },
  lamps(b, r) {
    if (r.shaft) return;
    const alongZ = r.d >= r.w;
    const L = alongZ ? r.d : r.w;
    const n = Math.max(1, Math.round(L / (r.lampEvery || 4.8)));
    for (let i = 0; i < n; i++) {
      const u = (L * (i + 0.5)) / n;
      caged(b, { at: alongZ ? [(r.x[0] + r.x[1]) / 2, r.y + r.h, r.z[0] + u] : [r.x[0] + u, r.y + r.h, (r.z[0] + r.z[1]) / 2], power: r.lamp ?? 4 });
    }
  },
};

// ---- the mess --------------------------------------------------------------------------------------------------------------------
/** Both. One round for the twin gun, standing on its base: brass, 0.56 tall. o: at, seg (10) */
export const round = (b, o = {}) => b.lathe('brass', { at: o.at, rot: o.rot, profile: SHELL, seg: o.seg || 10, vseg: 99 });
/** Rack of rounds against a wall. o: w (1.6), rows (1), gone (0.2: share already used), seed */
export function roundRack(b, o = {}) {
  const w = o.w || 1.6;
  const rows = o.rows || 1;
  b.at(place(o), () => {
    for (let r = 0; r < rows; r++) {
      const y = 0.3 + r * 0.78;
      b.box('walnut', { at: [0, y, 0.18], size: [w, 0.05, 0.32], bevel: 0.012 });
      b.box('walnut', { at: [0, y + 0.42, 0.26], size: [w, 0.05, 0.06], bevel: 0.012 });
      const n = Math.floor((w - 0.1) / 0.155);
      for (let i = 0; i < n; i++) if ((i * 7 + r * 5 + (o.seed || 0)) % 10 >= (o.gone ?? 0.2) * 10) round(b, { at: [w * -0.5 + 0.12 + (i * (w - 0.24)) / (n - 1), y + 0.05, 0.16] });
    }
    for (const s of [-1, 1]) b.box('enamel', { at: [s * (w / 2 + 0.02), 0, 0.18], size: [0.05, 0.3 + rows * 0.78, 0.36], tint: 'oxide', bevel: 0.012 });
    b.wall({ at: [0, 0, 0.18], size: [w + 0.08, 0.3 + rows * 0.78, 0.36], noBake: true });
  });
}
/** Long mess table under a chequered cloth, two benches, three mugs, a slate for people who cannot hear each other. at = floor in the middle, runs along local x. o: w (2.6), benches (true) */
export function gunnersTable(b, o = {}) {
  const w = o.w || 2.6;
  const h = 0.76;
  b.at(place(o), () => {
    b.box('walnut', { at: [0, h - 0.05, 0], size: [w, 0.05, 0.86], bevel: 0.014 });
    b.box('lino', { at: [0, h, 0], size: [w - 0.24, 0.006, 0.9], tint: 0xd9a08c, bevel: 0, skip: 'y-', seg: 0.5 });
    for (const s of [-1, 1]) {
      b.quad('lino', { tint: 0xd9a08c, nu: 6, nv: 1, p: s > 0 ? trios([-w / 2 + 0.12, h - 0.17, 0.455, w / 2 - 0.12, h - 0.17, 0.455, w / 2 - 0.12, h + 0.005, 0.45, -w / 2 + 0.12, h + 0.005, 0.45]) : trios([w / 2 - 0.12, h - 0.17, -0.455, -w / 2 + 0.12, h - 0.17, -0.455, -w / 2 + 0.12, h + 0.005, -0.45, w / 2 - 0.12, h + 0.005, -0.45]) }); // prettier-ignore
      for (const e of [-1, 1]) post(b, 'walnut', [s * (w / 2 - 0.35), 0, e * 0.36], [s * (w / 2 - 0.35), h - 0.04, e * -0.28], { w: 0.09, t: 0.05 });
      if (o.benches !== false) {
        b.box('walnut', { at: [0, 0.42, s * 0.78], size: [w - 0.2, 0.05, 0.3], bevel: 0.014 });
        for (const e of [-1, 1]) b.box('walnut', { at: [e * (w / 2 - 0.4), 0, s * 0.78], size: [0.06, 0.42, 0.26], bevel: 0.01, skip: 'y- y+' });
        b.wall({ at: [0, 0, s * 0.78], size: [w - 0.2, 0.46, 0.3], noBake: true, surf: 'wood' });
      }
    }
    const mug = (x, z, c, ry) =>
      b.at({ x, y: h + 0.006, z, ry }, () => {
        b.lathe('enamel', { tint: c, seg: 12, crease: 0.6, profile: pairs([0, 0, 0.04, 0, 0.045, 0.01, 0.045, 0.095, 0.04, 0.095, 0.038, 0.03, 0, 0.025]) });
        b.torus('enamel', { at: [0.055, 0.05, 0], rot: [Math.PI / 2, 0, 0], R: 0.026, r: 0.007, tint: c, seg: 9, tubeSeg: 5 });
      });
    mug(-0.7, 0.2, 'cream', 0.4);
    mug(0.15, -0.24, 'oxblood', 2);
    mug(0.62, 0.22, 'bottle', 3.6);
    // cards, face down on a hand somebody was about to win
    for (const [i, c] of [[-0.18, 0.1, 0.2], [-0.13, 0.12, 0.05], [-0.08, 0.13, -0.1], [0.3, -0.05, 1], [0.34, 0.02, 1.4]].entries()) b.box('cloth', { at: [c[0], h + 0.007 + i * 0.0008, c[1]], ry: c[2], size: [0.06, 0.0015, 0.09], tint: i > 2 ? 'cream' : 'oxblood', bevel: 0, skip: 'y-' }); // prettier-ignore
    b.at({ x: -0.32, y: h + 0.006, z: -0.22, ry: 0.5 }, () => {
      b.box('walnut', { at: [0, 0, 0], rot: [-0.2, 0, 0], size: [0.34, 0.24, 0.02], bevel: 0.006 });
      sign(b, o.slate || 'WHAT?', { at: [0, 0.02, 0.0125], rot: [-0.2, 0, 0], h: 0.19, w: 0.28, style: 'note', bg: '#2a2f2c', fg: '#dcd8c8' });
    });
    // an ear trumpet, which everybody shares
    b.at({ x: 0.95, y: h + 0.07, z: -0.05, ry: 0.7 }, () => b.lathe('brass', { rot: [Math.PI / 2, 0, 0], seg: 12, crease: 0.9, profile: pairs([0.012, -0.2, 0.016, -0.04, 0.03, 0.05, 0.07, 0.11, 0.066, 0.11, 0.02, 0.03]) }));
    b.wall({ size: [w, h, 0.86], noBake: true, surf: 'wood' });
    b.wall({ at: [0, 0.4, 0], size: [w - 0.2, 0.3, 0.6], ghost: true });
  });
}
/** Bunks in a steel frame with a curtain on each: one drawn, with boots sticking out of it. Backs onto a wall. at = floor at the wall. o: tiers (2), sleeper (0: which tier has the boots; false: nobody), tint (curtains) */
export function bunkRack(b, o = {}) {
  const L = 2.1;
  const D = 0.86;
  const tiers = o.tiers || 2;
  const step = 1.02;
  const top = 0.3 + tiers * step;
  b.at(place(o), () => {
    for (const s of [-1, 1]) for (const z of [0.04, D]) b.box('enamel', { at: [s * (L / 2 + 0.02), 0, z], size: [0.06, top + 0.06, 0.06], tint: 'oxide', bevel: 0.01 });
    for (let i = 0; i < tiers; i++) {
      const y = 0.3 + i * step;
      const asleep = (o.sleeper ?? 0) === i;
      b.box('enamel', { at: [0, y, D / 2 + 0.02], size: [L, 0.09, D - 0.04], tint: 'oxide', bevel: 0.012 });
      b.box('cloth', { at: [0, y + 0.09, D / 2 + 0.02], size: [L - 0.08, 0.12, D - 0.12], tint: 'cream', bevel: 0.04, seg: 0.6 });
      if (!asleep) b.box('cloth', { at: [0.2, y + 0.2, D / 2 + 0.02], size: [L - 0.56, 0.05, D - 0.08], tint: ['oxblood', 'bottle', 'mustard'][i % 3], bevel: 0.02, seg: 0.6 });
      if (!asleep) b.box('cloth', { at: [-L / 2 + 0.28, y + 0.2, D / 2], size: [0.34, 0.11, 0.5], tint: 'white', bevel: 0.04 });
      b.tube('brass', { path: [[-L / 2, y + 0.9, D + 0.03], [L / 2, y + 0.9, D + 0.03]], r: 0.012, radial: 6 }); // prettier-ignore
      curtain(b, asleep ? -L / 2 + 0.06 : L / 2 - 0.44, asleep ? L / 2 - 0.3 : L / 2 - 0.04, y + 0.13, y + 0.9, D + 0.03, o.tint || 'mustard', asleep ? 0.03 : 0.045);
      if (asleep)
        for (const s of [-1, 1])
          b.at({ x: L / 2 - 0.1, y: y + 0.3, z: D * 0.55 + s * 0.09, ry: s * 0.2 }, () => {
            b.box('leather', { at: [0.02, -0.06, 0], size: [0.3, 0.12, 0.11], tint: 'ink', bevel: 0.04 });
            b.box('leather', { at: [0.19, -0.075, 0], rot: [0, 0, 0.12], size: [0.08, 0.25, 0.105], tint: 'ink', bevel: 0.035 });
          });
      b.wall({ at: [0, y, D / 2], size: [L, 0.24, D], noBake: true, surf: 'cloth' });
    }
    if (o.sleeper !== false) sign(b, 'OFF WATCH.\nDO NOT SPEAK UP.', { at: [-L / 2 + 0.5, 0.31 + step - 0.32, D + 0.075], h: 0.17, w: 0.36, style: 'note' });
    b.wall({ at: [0, 0, D / 2], size: [L + 0.1, top, D], noBake: true, noNav: true, see: true, shot: false });
    b.wall({ at: [0, 0.3, D / 2], size: [L - 0.2, 0.2, D - 0.2], ghost: true });
  });
}
/** Drawn cloth hanging from a rail between x0 and x1, from y0 to y1 in the plane z. depth of the folds. */
function curtain(b, x0, x1, y0, y1, z, tint, depth) {
  const n = Math.max(4, Math.round((x1 - x0) / 0.07));
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const d = i % 2 ? depth : -depth;
    const flare = 1 + 0.25 * Math.sin(i * 1.7);
    for (const [y, k] of [
      [y0, flare],
      [y1, 0.5],
    ]) {
      pos.push(x, y, z + d * k);
      nor.push(0.25 * (i % 2 ? 1 : -1), 0, 1);
      uv.push(x * 1.4, y);
    }
    if (i) idx.push(i * 2 - 2, i * 2, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2 - 1);
  }
  b.mesh('cloth', { pos, nor, uv, idx, tint, gloss: 0.4 });
  b.mesh('cloth', { pos, nor: nor.map((v) => -v), uv, idx: idx.flatMap((_, i) => (i % 3 ? [] : [idx[i], idx[i + 2], idx[i + 1]])), tint, gloss: 0.4 });
}
/** Pot-bellied stove with the kettle on it. at = floor. o: pipe (2.6: how high the flue goes; 0 none), power (3) */
export function messStove(b, o = {}) {
  b.at(place(o), () => {
    b.lathe('iron', { tint: 'soot', seg: 16, crease: 0.5, profile: pairs([0.34, 0, 0.34, 0.03, 0.26, 0.05, 0.2, 0.12, 0.24, 0.2, 0.31, 0.36, 0.31, 0.5, 0.24, 0.68, 0.22, 0.72, 0.3, 0.74, 0.31, 0.78, 0, 0.785]) });
    for (let i = 0; i < 3; i++) b.at({ ry: (i - 1) * 0.42 }, () => b.glow('box', { at: [0, 0.36, 0.305], size: [0.07, 0.11, 0.02], tint: 0xff6d22, power: 6, flicker: 0.4 }));
    b.light({ at: [0, 0.42, 0.62], color: 0xff7a30, power: o.power ?? 3, range: 4.5, size: 0.25 });
    b.at([0.04, 0.785, 0.03], () => {
      b.lathe('enamel', { tint: 'oxblood', seg: 16, crease: 0.6, profile: pairs([0, 0, 0.12, 0, 0.135, 0.02, 0.13, 0.12, 0.08, 0.19, 0.055, 0.2, 0.05, 0.215, 0.015, 0.22, 0.012, 0.235, 0.02, 0.25, 0, 0.26]) });
      b.tube('enamel', { path: trios([0.1, 0.06, 0, 0.19, 0.1, 0, 0.22, 0.19, 0, 0.26, 0.2, 0]), r: 0.018, radial: 7, bend: 0.04, tint: 'oxblood' });
      b.tube('walnut', { path: trios([-0.1, 0.15, 0, -0.11, 0.31, 0, 0.09, 0.31, 0, 0.09, 0.16, 0]), r: 0.01, radial: 6, bend: 0.07 });
    });
    if (o.pipe !== 0) {
      b.cyl('iron', { at: [0, 0.77, -0.16], r: 0.07, h: (o.pipe || 2.6) - 0.77, seg: 10, caps: false, tint: 'soot', vseg: 1 });
      b.lathe('brass', { at: [0, 1.7, -0.16], seg: 10, profile: pairs([0.072, 0, 0.084, 0.01, 0.084, 0.04, 0.072, 0.05]) });
    }
    b.wall({ size: [0.6, 0.8, 0.6], noBake: true });
  });
}
/** Chalk board where the battery keeps score. at = bottom centre on the wall. o: w (1.8), h (1.1), rows: [[what, how many], …] */
export function scoreBoard(b, o = {}) {
  const w = o.w || 1.8;
  const h = o.h || 1.1;
  const rows = o.rows || [['MOTHS', '211'], ['TENDERS', '9'], ['KETTLES', '1,904'], ['PARDON?', 'EVERY TIME']]; // prettier-ignore
  b.at(place(o), () => {
    b.box('walnut', { at: [0, 0, 0.02], size: [w + 0.1, h + 0.1, 0.04], bevel: 0.014, skip: 'z-' });
    b.quad('rubber', { tint: 'soot', nu: 2, nv: 1, p: trios([-w / 2, 0.05, 0.041, w / 2, 0.05, 0.041, w / 2, h + 0.05, 0.041, -w / 2, h + 0.05, 0.041]) });
    rows.forEach(([a, n], i) => {
      const y = h + 0.02 - ((i + 1) * h) / rows.length;
      for (const [t, x] of [[a, -0.25], [n, 0.27]]) sign(b, t, { at: [x * w, y, 0.0385], h: (h / rows.length) * 0.8, w: w * 0.44, style: 'note', bg: 'rgba(0,0,0,0)', fg: '#d8d6c8' }); // prettier-ignore
    });
    b.box('walnut', { at: [0, -0.05, 0.07], size: [w, 0.03, 0.09], bevel: 0.008 });
    b.cyl('cloth', { at: [0.3, -0.008, 0.075], rot: [0, 0.3, Math.PI / 2], r: 0.009, h: 0.07, seg: 6, tint: 'white' });
  });
}

// ---- the hoist --------------------------------------------------------------------------------------------------------------------
/** Sizes of the ammunition hoist: distance between the two chains, and how far apart its cradles hang. */
export const HOIST = { w: 1.1, pitch: 1.6 };
/** Endless chain hoist, everything that stays still: two guide rails, wheels at both ends, a trough at the loading height. Runs up a wall behind it. at = floor of the hoist room in the middle of the hoist, front toward +z.
 *  o: down (10: how far it goes below), up (5: how far above), table (true: the loading trough), text. new Hoist(L, { at, ry, down, up }) sets it going. */
export function hoistFrame(b, o = {}) {
  const lo = -(o.down ?? 10);
  const hi = o.up ?? 5;
  const w = HOIST.w;
  b.at(place(o), () => {
    for (const s of [-1, 1]) {
      section(b, 'enamel', [s * (w / 2 + 0.14), lo, 0.2], [s * (w / 2 + 0.14), hi, 0.2], pairs([-0.05, -0.13, 0.05, -0.13, 0.05, 0.13, -0.05, 0.13]), { tint: 'oxide', seg: 1.6, up: [0, 0, 1] });
      strut(b, 'steel', [s * (w / 2 + 0.05), lo, 0.32], [s * (w / 2 + 0.05), hi, 0.32], { w: 0.05, t: 0.03, up: [0, 0, 1], seg: 1.6 });
      for (const y of [lo + 0.25, hi - 0.3]) b.lathe('iron', { at: [s * (w / 2 - 0.02), y, 0.2], rot: [0, 0, Math.PI / 2], tint: 'soot', seg: 14, crease: 0.4, profile: pairs([0, -0.04, 0.16, -0.04, 0.2, -0.015, 0.2, 0.015, 0.16, 0.04, 0, 0.04]) });
      for (let y = Math.ceil(lo / 2.5) * 2.5; y < hi - 0.4; y += 2.5) if (Math.abs(y) > 0.3) b.box('iron', { at: [s * (w / 2 + 0.14), y, 0.05], size: [0.3, 0.12, 0.14], tint: 'ink', bevel: 0.02 });
    }
    for (const y of [lo + 0.25, hi - 0.3]) b.cyl('steel', { at: [-w / 2 - 0.2, y, 0.2], rot: [0, 0, -Math.PI / 2], r: 0.035, h: w + 0.4, seg: 8 });
    if (o.table !== false) {
      for (const s of [-1, 1]) {
        b.box('enamel', { at: [s * (w / 2 + 0.3), 0, 0.5], size: [0.09, 1.25, 0.8], tint: 'oxide', bevel: 0.016 });
        b.box('brass', { at: [s * (w / 2 + 0.3), 1.25, 0.5], size: [0.11, 0.03, 0.82], bevel: 0.008 });
      }
      b.box('steel', { at: [0, 0.62, 0.72], rot: [0.22, 0, 0], size: [w + 0.5, 0.04, 0.5], bevel: 0.008 });
      for (let i = 0; i < 3; i++) round(b, { at: [-0.3 + i * 0.3, 0.72, 0.62], rot: [Math.PI / 2 + 0.22, 0, 0] });
      b.at({ z: 0.96 }, () => sign(b, o.text || 'SHELLS ONLY.\nNO SANDWICHES.', { at: [0, 0.3, 0.012], h: 0.2, w: 0.5, style: 'note' }));
      b.box('enamel', { at: [0, 0.16, 0.95], size: [w + 0.5, 0.4, 0.04], tint: 'oxide', bevel: 0.01 });
      b.wall({ at: [0, 0, 0.6], size: [w + 0.7, 1.0, 0.8], noBake: true });
    }
    for (const s of [-1, 1]) b.wall({ at: [s * (w / 2 + 0.14), lo, 0.2], size: [0.12, hi - lo, 0.28], noNav: true, noBake: true });
  });
}
/** Model. One cradle of the hoist with two rounds lying in it. Origin between the chains. o: full (true) */
export function hoistCradle(b, o = {}) {
  const w = HOIST.w;
  for (const s of [-1, 1]) {
    b.box('steel', { at: [s * (w / 2 - 0.06), -0.12, 0.08], size: [0.03, 0.24, 0.2], bevel: 0.006 });
    b.box('iron', { at: [s * (w / 2 - 0.01), -0.05, 0.0], size: [0.05, 0.1, 0.06], tint: 'soot', bevel: 0.01 });
  }
  b.extrude('enamel', { at: [-w / 2 + 0.06, 0, 0], ry: Math.PI / 2, shape: pairs([-0.02, -0.1, -0.18, -0.12, -0.21, 0.02, -0.19, 0.02, -0.165, -0.095, -0.02, -0.075, 0.0, 0.08, 0.015, 0.08]).reverse(), d: w - 0.12, tint: tone(b, 'mustard'), bevel: 0.004 });
  if (o.full !== false) for (const s of [-1, 1]) b.lathe('brass', { at: [s * 0.03, -0.03, 0.1], rot: [0, 0, (-s * Math.PI) / 2], profile: SHELL.map(([r, y]) => [r, y * 0.8]), seg: 10, vseg: 99 }); // prettier-ignore
}
/**
 * The hoist running: cradles going up in front and down again behind. new Hoist(L, { at, ry, down, up }) with the numbers given to hoistFrame.
 * speed (0.9 m/s; 0 stops it) · jam() stops it with a jerk and leaves it shuddering · free() starts it again · jammed · height(i): where cradle i is.
 */
export class Hoist {
  constructor(L, o) {
    this.L = L;
    this.lo = -(o.down ?? 10) + 0.25;
    this.hi = (o.up ?? 5) - 0.3;
    this.len = this.hi - this.lo;
    this.n = Math.max(2, Math.round((this.len * 2) / HOIST.pitch));
    this.speed = this.goal = o.speed ?? 0.9;
    this.run = 0;
    this.t = 0;
    this.shake = 0;
    const b = new ModelBuilder();
    hoistCradle(b);
    this.u = L.G.engine.mats.actorUniforms();
    this.mesh = new THREE.InstancedMesh(b.geometry(), L.G.engine.mats.actor(this.u, {}), this.n);
    this.mesh.frustumCulled = false;
    this.root = new THREE.Group();
    this.root.position.fromArray(o.at);
    this.root.rotation.y = o.ry || 0;
    this.root.add(this.mesh);
    this.m = new THREE.Matrix4();
    (L.cellAt(o.at[0] + Math.sin(o.ry || 0) * 0.6, o.at[1] + 1, o.at[2] + Math.cos(o.ry || 0) * 0.6)?.group || L.scene).add(this.root);
    L.light(this.u, o.at[0] + Math.sin(o.ry || 0) * 0.9, o.at[1] + 1.4, o.at[2] + Math.cos(o.ry || 0) * 0.9);
    this.pose();
    L.add(this);
  }
  get jammed() {
    return this.goal === 0 && this.shake > 0;
  }
  jam() {
    this.goal = 0;
    this.speed *= 0.2;
    this.shake = 1;
  }
  free(speed = 0.9) {
    this.shake = 0;
    this.goal = speed;
  }
  /** Height above the hoist room floor, and whether it is on its way up. */
  height(i) {
    const s = (((this.run + (i * 2 * this.len) / this.n) % (this.len * 2)) + this.len * 2) % (this.len * 2);
    return { y: s < this.len ? this.lo + s : this.hi - (s - this.len), up: s < this.len };
  }
  pose() {
    const j = this.shake * Math.sin(this.t * 41) * 0.006;
    for (let i = 0; i < this.n; i++) {
      const { y, up } = this.height(i);
      this.mesh.setMatrixAt(i, this.m.makeTranslation(0, y + j, up ? 0.34 : 0.02));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  update(dt) {
    this.t += dt;
    this.speed += (this.goal - this.speed) * Math.min(1, dt * 2.5);
    this.run += this.speed * dt;
    if (this.speed > 0.001 || this.shake) this.pose();
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.root.removeFromParent();
  }
}
/** Pedestal for the lever that frees the feed; hang a toys.js Lever on it at [0, 1.05, 0.16]. at = floor, front +z. o: text */
export function feedStand(b, o = {}) {
  b.at(place(o), () => {
    b.lathe('iron', { tint: 'soot', seg: 12, profile: pairs([0.3, 0, 0.3, 0.05, 0.16, 0.1, 0.11, 0.2]) });
    b.lathe('enamel', { tint: 'oxide', seg: 12, crease: 0.4, vseg: 0.5, profile: pairs([0.11, 0.18, 0.09, 0.78, 0.13, 0.84]) });
    b.box('enamel', { at: [0, 0.82, 0.02], size: [0.5, 0.5, 0.26], tint: 'oxide', bevel: 0.03 });
    b.box('brass', { at: [0, 0.86, 0.15], size: [0.4, 0.42, 0.014], bevel: 0.005 });
    gauge(b, { at: [0.1, 1.42, 0.06], r: 0.07, value: 0.08, power: 2 });
    b.cyl('steel', { at: [0.1, 1.3, 0.04], r: 0.02, h: 0.1, seg: 6 });
    sign(b, o.text || 'PULL.\nNO. HARDER.', { at: [0, 0.5, 0.135], h: 0.16, w: 0.36, style: 'note' });
    b.wall({ size: [0.5, 1.35, 0.4], noBake: true });
  });
}

// ---- the funicular ------------------------------------------------------------------------------------------------------------------
/** Sizes of the funicular: slope (radians), terraces with their depth and rise, width, room above each terrace, width of the way out at either end. The car is terraces x deep long: 2.4 m either way from its origin, and its top terrace is 1.6 m above its lowest. */
export const FUNI = { slope: Math.atan(0.5), terraces: 3, deep: 1.6, rise: 0.8, w: 2.6, h: 2.25, door: 1.1 };
/** Where terrace i's floor is in the car's own frame: [z of its middle, y]. The car climbs toward -z; terrace 0 is the lowest. */
const terrace = (i) => [FUNI.deep * (1 - i), FUNI.rise * i];
const AISLE = 0.46; // half the width of the way up the middle
/** Colliders of a funicularCar, for a Mover's `cols`. The one with `tilt` is the ramp up the middle: Mover cannot lean a box by itself, so Funicular does it. */
export function funicularCols() {
  const { deep, rise, w, slope, terraces: n } = FUNI;
  const cols = [];
  const box = (x, y, z, sx, sy, sz, o) => cols.push({ c: [x, y, z], h: [sx / 2, sy / 2, sz / 2], ...o });
  const bench = w / 2 - AISLE;
  const top = rise * (n - 1);
  const end = (n * deep) / 2;
  box(0, -0.1, end - deep / 4 + 0.1, w, 0.2, deep / 2 + 0.2, { surf: 'metal' });
  box(0, top - 0.1, -end + deep / 4 - 0.1, w, 0.2, deep / 2 + 0.2, { surf: 'metal' });
  box(0, top / 2 - 0.05 * Math.cos(slope), -0.05 * Math.sin(slope), AISLE * 2 + 0.1, 0.1, ((n - 1) * deep) / Math.cos(slope) + 0.04, { surf: 'metal', tilt: slope });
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
/** Both. Funicular car: three terraces like a small theatre, benches on each, windows that lean with the hill, a way out at the bottom end (z +2.4, floor 0) and at the top end (z -2.4, floor +1.6). It climbs toward -z; origin at the level of its lowest terrace, in the middle of its length. o: tint ('oxblood'), glass (true), solid (true; static only) */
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
    for (const v of [1.03, 1.98]) strut(b, v < 1.5 ? 'brass' : wood, [s * (x - 0.02), y(zA) + v + 0.02, zA], [s * (x - 0.02), y(-zA) + v + 0.02, -zA], { w: 0.12, t: 0.05, up: lean, seg: 1.8 });
    for (let i = 0; i <= n; i++) {
      const z = zA - (L * i) / n;
      b.box(wood, { at: [s * (x - 0.025), y(z) + 1.0, z - (i ? (i === n ? -0.05 : 0) : 0.05)], size: [0.07, 1.04, 0.1], bevel: 0.012 });
    }
    if (o.glass !== false) side(1.05, 2.0, s, 'glass', undefined, x - 0.025, false);
  }
  // roof, leaning with the rest
  const roof = [[-x - 0.06, 2.42], [-x * 0.8, 2.58], [-x * 0.4, 2.68], [0, 2.71], [x * 0.4, 2.68], [x * 0.8, 2.58], [x + 0.06, 2.42]]; // prettier-ignore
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
  for (const [z, fy] of [[zA - deep / 4, 0], [-zA + deep / 4, top]]) b.box(tread, { at: [0, fy - 0.05, z], size: [AISLE * 2, 0.05, deep / 2], bevel: 0.006 }); // prettier-ignore
  b.at({ y: 0, z: half, rx: slope }, () => {
    const run = (half * 2) / Math.cos(slope);
    b.box(tread, { at: [0, -0.05, -run / 2], size: [AISLE * 2, 0.05, run], bevel: 0.006, seg: 0.9 });
    for (let k = 0; k < 11; k++) b.box('brass', { at: [0, 0, -0.12 - (k * (run - 0.24)) / 10], size: [AISLE * 2 - 0.08, 0.014, 0.035], bevel: 0.004, skip: 'y-' });
    for (const s of [-1, 1]) b.box(wood, { at: [s * (AISLE + 0.025), -0.44, -run / 2], size: [0.05, 0.56, run + 0.1], bevel: 0.01 });
  });
  const bw = x - 0.05 - AISLE - 0.05; // width of a terrace
  for (let i = 0; i < n; i++) {
    const [z, fy] = terrace(i);
    for (const s of [-1, 1]) {
      const m = s * (AISLE + 0.05 + bw / 2);
      b.box(tread, { at: [m, fy - 0.05, z], size: [bw, 0.05, deep], bevel: 0.006, seg: 0.9 });
      b.box('brass', { at: [m, fy - 0.045, z + deep / 2 - 0.01], size: [bw - 0.02, 0.05, 0.03], bevel: 0.006 });
      if (i) b.quad(wood, { nu: 2, nv: 1, p: trios([m - bw / 2, fy - rise, z + deep / 2, m + bw / 2, fy - rise, z + deep / 2, m + bw / 2, fy - 0.05, z + deep / 2, m - bw / 2, fy - 0.05, z + deep / 2]) }); // prettier-ignore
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
        if (o.glass !== false) b.quad(mat(b, 'glass'), { nu: 1, nv: 1, p: trios([m - pane, 0.99, -0.03, m + pane, 0.99, -0.03, m + pane, 2.05, -0.03, m - pane, 2.05, -0.03]) }); // prettier-ignore
        b.box('brass', { at: [m, 0.98, -0.035], size: [pane * 2, 0.03, 0.1], bevel: 0.008 });
        b.lathe('brass', { at: [m, 0.42, 0], rot: [Math.PI / 2, 0, 0], seg: 12, crease: 0.5, profile: pairs([0.12, 0, 0.12, 0.05, 0.095, 0.06]) });
        const lens = { at: [m, 0.42, 0.045], rot: [Math.PI / 2, 0, 0], seg: 12, tint: s < 0 ? 0xffe9c4 : 0xc8341c, power: 5, profile: pairs([0.097, 0, 0.06, 0.02, 0, 0.026]) };
        if (isModel(b)) b.lathe('glowing', lens);
        else b.glow('lathe', lens);
      }
      b.box('enamel', { at: [0, 2.05, -0.03], size: [w, 0.62, 0.06], tint: cream, bevel: 0.012 });
      b.box('brass', { at: [0, -0.02, -0.03], size: [q * 2, 0.024, 0.1], bevel: 0.006 });
      b.lathe('brass', { at: [0, 2.36, 0], rot: [Math.PI / 2, 0, 0], seg: 16, crease: 0.8, profile: pairs([0.05, 0, 0.17, 0.01, 0.16, 0.05, 0.09, 0.09, 0.03, 0.1, 0.03, 0.125, 0, 0.13]) });
      for (const v of [2.09, 2.6]) b.box('brass', { at: [0, v, 0.004], size: [w - 0.1, 0.02, 0.014], bevel: 0.004 });
      for (const v of [-0.3, 2.62]) b.box('enamel', { at: [0, v, -0.03], size: [q * 2 + 0.2, v < 0 ? 0.27 : 0.12, 0.05], tint: paint, bevel: 0.01 });
    });
  }
  if (!isModel(b) && o.solid !== false)
    for (const k of funicularCols())
      b.at({ x: k.c[0], y: k.c[1], z: k.c[2], rx: k.tilt || 0 }, () => b.wall({ at: [0, -k.h[1], 0], size: k.h.map((v) => v * 2), see: k.see, surf: k.surf, noBake: true }));
  // what it runs on
  const wheel = (z) => b.at({ y: y(z) - 0.42, z, rx: 0 }, () => {
    for (const s of [-1, 1]) b.lathe('steel', { at: [s * 0.86, 0, 0], rot: [0, 0, (s * Math.PI) / 2], seg: 14, crease: 0.4, profile: pairs([0, -0.05, 0.19, -0.05, 0.19, 0.02, 0.23, 0.025, 0.23, 0.05, 0, 0.05]) });
    b.cyl('iron', { at: [-0.86, 0, 0], rot: [0, 0, -Math.PI / 2], r: 0.045, h: 1.72, seg: 8, tint: 'soot' });
  }); // prettier-ignore
  wheel(zA - 0.8);
  wheel(-zA + 0.8);
  for (const s of [-1, 1]) strut(b, 'iron', [s * 0.7, y(zA) - 0.36, zA], [s * 0.7, y(-zA) - 0.36, -zA], { w: 0.12, t: 0.2, tint: 'soot', up: lean, caps: true, seg: 3 });
}
/** Model. Folding gate for the end of the car or of a platform: brass lattice, 1.1 m wide. Origin at the floor in the middle, facing +z. */
export function funicularGate(b) {
  const q = FUNI.door / 2;
  for (const v of [0.06, 1.02]) b.box('brass', { at: [0, v, 0], size: [q * 2, 0.035, 0.03], bevel: 0.006 });
  for (let i = 0; i <= 6; i++) b.box(i % 6 ? 'steel' : 'brass', { at: [-q + 0.02 + ((q * 2 - 0.04) * i) / 6, 0.06, 0], size: [i % 6 ? 0.016 : 0.035, 0.98, 0.02], bevel: 0.004 });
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
 * The car on its way. new Funicular(L, { at, ry, len, tint, open }) with the at, ry and len given to funicularWay; open: which gate starts open ('top', 'bottom' or none).
 * ride(k, seconds, ease) goes to a point along the way (0 bottom, 1 top) and returns a promise; whoever stands in the car is carried · gate(end, v, seconds) opens (1) or shuts (0) 'top' or 'bottom' · k: where it is · floor(end): [x, y, z] just outside the open end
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
      this.gates[end] = new Mover(L, { at: this.gateAt(end, this.k), ry: this.ry, build: funicularGate, cols: [{ c: [0, 0.6, 0], h: [FUNI.door / 2, 0.6, 0.03], see: true, shot: false }] }); // prettier-ignore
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
    await Promise.all([this.car.moveTo(this.where(k), sec, { ease }), ...Object.entries(this.gates).map(([e, m]) => m.moveTo(this.gateAt(e, k), sec, { ease }))]);
  }
}
/** The way it runs on, one straight slope: rails, sleepers, cable, a stair beside it, iron hoops with lamps, and a skin of plate that leaves the sky open on one side.
 *  at = where the car's origin is at the bottom station (the bottom platform's level, 2.4 m in from its edge); it climbs toward local -z, half a metre for every metre, and ends at the edge of a platform at [0, len / 2 + 1.6, -len - 2.4]. Nobody walks on it; it has no colliders. o: len (30: measured along the level), open (1: which side sees out, -1 the other, 0 closed), hoop (5 between hoops), power (4), stairs (true) */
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
      for (const s of [-1, 1]) if (s !== open) b.wall({ at: [s < 0 ? -2.25 : 3.45, y - 0.6, z - 1], size: [0.2, 4.6, 2], ghost: true, noNav: true, shot: false });
    }
    b.at({ y: mid + y0, z: 0, rx: FUNI.slope }, () => {
      // from here on -z is uphill and y is square to the track
      const a = pad;
      const c = -L - over - 2.4 / Math.cos(FUNI.slope);
      const M = a - c;
      const n = Math.round(M / 0.9);
      for (const s of [-1, 1]) {
        section(b, 'steel', [s * 0.86, 0, a], [s * 0.86, 0, c], pairs([-0.07, -0.12, 0.07, -0.12, 0.03, -0.09, 0.035, 0, -0.035, 0, -0.03, -0.09]), { seg: 3 });
        section(b, 'iron', [s * 1.5, -0.42, a], [s * 1.5, -0.42, c], rect(0.2, 0.5), { tint: RIB, seg: 3 });
      }
      for (let i = 0; i <= n; i++) b.box('walnut', { at: [0, -0.24, a - (M * i) / n], size: [2.5, 0.12, 0.24], tint: 0xa89484, bevel: 0.01, skip: 'y-' });
      b.tube('steel', { path: [[0, 0.04, a], [0, 0.04, c]], r: 0.028, radial: 6, seg: 6, tint: 'soot' }); // prettier-ignore
      for (let i = 1; i < M / 4.5; i++) b.lathe('iron', { at: [0.09, -0.05, a - i * 4.5], rot: [0, 0, Math.PI / 2], tint: 'ink', seg: 10, profile: pairs([0.1, 0, 0.06, 0.04, 0.06, 0.14, 0.1, 0.18]) });
      slab(b, 'plate', -2.1, 3.3, c, a, -0.66, { tint: 0x8c867a, seg: 2 });
      const R = [[-2.1, -0.66], [-2.1, 2.3], [-1.6, 3.35], [-0.5, 3.85], [1.0, 3.85], [2.4, 3.35], [3.3, 2.3], [3.3, -0.66]]; // prettier-ignore
      const m = Math.max(1, Math.round((L + 2.4) / (o.hoop || 5)));
      for (let i = 0; i <= m; i++) {
        const z = 0.4 - ((L + 2.4) * i) / m;
        bend(b, 'enamel', R.map((p) => [p[0], p[1], z]), [0, 0, 1], pairs([-0.1, 0, -0.1, -0.2, 0.1, -0.2, 0.1, 0]), { tint: RIB, seg: 9 }); // prettier-ignore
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
        b.quad(lo ? 'plate' : 'panel', { tint: lo ? 0x9c9484 : 0xcfc3a6, seg: 2, p: trios([q[0], q[1], end(q[1], A), p[0], p[1], end(p[1], A), p[0], p[1], end(p[1], C), q[0], q[1], end(q[1], C)]) });
      }
      if (o.stairs !== false) {
        const steps = Math.round((M * Math.sin(FUNI.slope)) / 0.2);
        for (let i = 0; i < steps; i++) b.at({ x: 2.45, y: -0.6, z: a - (M * (i + 0.5)) / steps, rx: -FUNI.slope }, () => b.box('tread', { size: [1.1, 0.05, 0.36], bevel: 0.008 }));
        b.tube('brass', { path: [[1.82, 0.5, a], [1.82, 0.5, c]], r: 0.024, radial: 6, seg: 3 }); // prettier-ignore
        for (let i = 0; i < M / 2.4; i++) strut(b, 'enamel', [1.82, -0.62, a - 0.2 - i * 2.4], [1.82, 0.5, a - 0.2 - i * 2.4], { w: 0.04, t: 0.04, tint: RIB });
      }
    });
  });
}
