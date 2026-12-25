// THE BELLOWS. White tile, black iron, and something the size of a church breathing in the middle of it.
import { STYLES, face, rail, sign, globe } from '../../kit.js';
import { TAU } from '../../../core/util.js';
import {
  bend,
  iShape,
  arc,
  strut,
  post,
  section,
  rect,
  rivets,
  bolts,
  spaced,
  ringPts,
  ibeam,
  wear,
  slab,
  wetSlab,
  pairs,
  trios,
  isModel,
} from './common.js';
import { place, flywheel } from './ironwork.js';
import { uplight } from './lamps.js';

const OPAL = 0xfff4df;
const BLACK = 0x262b2a; // black enamel: dark, but still catches a lamp
const DAY = 0xc4dedd; // the lay-light along the crown

/** Where a whale rib runs: out from the middle and up, from its spring (t = 0) to the crown (t = 1). */
export function whaleCurve(w, h, spring) {
  const tall = h > 8;
  const d = tall ? 0.72 : 0.2;
  const half = w / 2 - d / 2 - 0.02;
  const sp = spring || (tall ? h * 0.34 : h * 0.62);
  const top = h - (tall ? 1.7 : d / 2 + 0.02);
  const at = (t) => [half * Math.pow(Math.max(0, Math.cos((t * Math.PI) / 2)), 0.8), sp + (top - sp) * Math.sin((t * Math.PI) / 2)];
  return { tall, d, half, sp, top, at };
}
const bays = (r) => {
  const L = Math.max(r.d, r.w);
  return Math.max(1, Math.round((L - 1) / (r.bay || (r.h > 8 ? 7 : 3.4))));
};

/** Room options read by this style: bay (7 between ribs, 3.4 in low rooms), spring (height where the ribs leave the wall, 0.34 h), check (side of
 * the border squares),
 *  dado and field (tints), wet (0..1: how much of the floor is wet, 0.45), lamp (power of the bracket globes, 7), uplights (power, 30; 0 none),
 *  laylight (power, 150; 0 none),
 *  ribs (false for none), dials (true), rose (a dial as big as a rose window high on the walls listed, 'ns' or 'ew'; false for none), tubes (how
 *  many ranks of speaking tubes at most) */
STYLES.pedal = {
  surf: 'stone',
  floor(b, r) {
    const { x, z, y } = r;
    const tall = r.h > 8;
    const s = r.check || (tall ? 0.6 : 0.3);
    // two rows of chequers all the way round, white mosaic inside a black line
    const nx = Math.max(2, Math.round(r.w / s));
    const nz = Math.max(2, Math.round(r.d / s));
    const sx = r.w / nx;
    const sz = r.d / nz;
    const black = { tint: 0x2b302e, gloss: 0.8 };
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++)
        if (i < 2 || j < 2 || i >= nx - 2 || j >= nz - 2)
          slab(
            b,
            'mosaic',
            x[0] + i * sx,
            x[0] + (i + 1) * sx,
            z[0] + j * sz,
            z[0] + (j + 1) * sz,
            y,
            (i + j) % 2 ? { ...black, nu: 1, nv: 1 } : { tint: 'white', gloss: 0.8, nu: 1, nv: 1 },
          );
    const k = 0.1;
    if (r.w > s * 4 + 0.6 && r.d > s * 4 + 0.6) {
      const [a, c, e, f] = [x[0] + sx * 2, x[1] - sx * 2, z[0] + sz * 2, z[1] - sz * 2];
      for (const q of [
        [a, c, e, e + k],
        [a, c, f - k, f],
        [a, a + k, e + k, f - k],
        [c - k, c, e + k, f - k],
      ])
        slab(b, 'mosaic', ...q, y, { ...black, seg: 2 });
      const o = { tint: r.field || 'white', gloss: 0.75, wet: r.wet ?? (tall ? 0.45 : 0.12), seg: tall ? 1.5 : 1 };
      if (!tall) wetSlab(b, 'mosaic', a + k, c - k, e + k, f - k, y, o);
      else {
        // black bands cross the floor from rib to rib
        const alongZ = r.d >= r.w;
        const L = alongZ ? r.d : r.w;
        const [u0, u1, v0, v1] = alongZ ? [e + k, f - k, a + k, c - k] : [a + k, c - k, e + k, f - k];
        const lay = (from, to, fn, oo) =>
          to - from > 0.01 && (alongZ ? fn(b, 'mosaic', v0, v1, from, to, y, oo) : fn(b, 'mosaic', from, to, v0, v1, y, oo));
        const n = bays(r);
        const g = 0.36;
        let u = u0;
        for (let i = 0; i <= n; i++) {
          const q = (alongZ ? z[0] : x[0]) + 0.5 + ((L - 1) * i) / n;
          if (q - g < u0 || q + g > u1) continue;
          lay(u, q - g, wetSlab, o);
          lay(q - g, q + g, wetSlab, { ...o, ...black });
          u = q + g;
        }
        lay(u, u1, wetSlab, o);
      }
    }
    b.wall({ at: [(x[0] + x[1]) / 2, y - 0.4, (z[0] + z[1]) / 2], size: [r.w + 0.7, 0.4, r.d + 0.7], surf: 'stone' });
  },
  wall(b, w, { rng, room }) {
    const H = w.h;
    const c0 = whaleCurve(Math.min(room.w, room.d), H, room.spring);
    const tall = c0.tall;
    const D = tall ? 1.5 : 1.2;
    const vaulted = tall && room.ribs !== false && room.ceil !== 'none';
    const longSide = (w.side === 'e' || w.side === 'w') === room.d >= room.w;
    const C = tall ? c0.sp : H; // cornice
    for (const s of w.segs) {
      const lay = (y0, y1, tint, seg, gloss) => {
        const a = Math.max(s.y0, y0);
        const c = Math.min(s.y1, y1);
        if (c - a > 0.01) face(b, 'tile', s.x0, s.x1, a, c, { tint, seg, gloss });
      };
      lay(0, D, room.dado || 'white', 1.2);
      lay(D, D + 0.2, BLACK, 1.6);
      lay(D + 0.2, D + 0.3, 'white', 2);
      lay(D + 0.3, D + 0.4, 'oxblood', 2);
      lay(D + 0.4, C, 'white', 1.6);
      if (tall && !(vaulted && longSide)) lay(C, H, 0xdfe4da, 2.6);
    }
    // coved skirting, so that the hoses run off
    rail(b, 'enamel', w, 0, pairs([0.11, 0, 0.07, 0.035, 0.03, 0.09, 0.012, 0.16, 0, 0.17]), { tint: BLACK, crease: 1 });
    if (tall) rail(b, 'enamel', w, C - 0.12, pairs([0, 0, 0.1, 0, 0.16, 0.06, 0.16, 0.14, 0.1, 0.2, 0, 0.22]), { tint: BLACK, crease: 0.8 });
    else rail(b, 'enamel', w, H - 0.2, pairs([0, 0, 0.05, 0, 0.09, 0.05, 0.16, 0.15, 0.16, 0.2]), { tint: BLACK, crease: 0.8 });
    if (vaulted && !longSide && room.rose !== false && (!room.rose || room.rose.includes(w.side))) {
      const R = Math.min(room.w, room.d) * 0.085;
      pressureDial(b, { at: [w.len / 2, H * 0.62, 0.02], r: R, name: 'EVERYBODY', light: 40, seed: 5 });
    }
    const bay = room.bay || (tall ? 7 : 3.4);
    room._tubes ??= room.tubes ?? (tall ? 4 : 1);
    for (const s of w.full) {
      const L = s.x1 - s.x0;
      const n = Math.max(1, Math.round(L / bay));
      for (let i = 0; i < n; i++) {
        const c = s.x0 + (L * (i + 0.5)) / n;
        const bw = L / n;
        const k = rng();
        if (bw > 2.4) {
          if (tall && room.dials !== false && k < 0.36)
            pressureDial(b, { at: [c, 5, 0.02], r: 1.15, name: rng.pick(['UPPER LUNG', 'LOWER LUNG', 'PEDAL', 'EVERYONE ELSE']) });
          else if (k < 0.55 && room._tubes > 0) {
            room._tubes--;
            speakingTubes(b, { at: [c, 0, 0], top: tall ? C - 0.1 : H - 0.2 });
          } else if (k < 0.7) airMain(b, c, D + 0.5, tall ? C - 0.1 : H - 0.2);
          else if (k < 0.88) sign(b, rng.pick(MOTTOES), { at: [c, tall ? 2.3 : 1.72, 0.004], h: 0.62, w: 1.7, style: 'plate' });
        }
        for (let q = 0; q < 2; q++)
          wear(b, 'runs', {
            at: [c + rng.range(-bw * 0.4, bw * 0.4), rng.range(D + 0.4, tall ? 6 : H - 1.4), 0.002],
            w: rng.range(0.4, 0.9),
            h: rng.range(0.9, 1.6),
            v: rng.int(0, 2),
            fg: q ? '#5a4a30' : '#6e746c',
          });
      }
    }
  },
  ceiling(b, r) {
    const { x, z } = r;
    const y = r.y + r.h;
    const alongZ = r.d >= r.w;
    const L = alongZ ? r.d : r.w;
    const W = alongZ ? r.w : r.d;
    const curve = whaleCurve(W, r.h, r.spring);
    const { tall, d, top } = curve;
    b.wall({ at: [(x[0] + x[1]) / 2, y, (z[0] + z[1]) / 2], size: [r.w + 0.7, 0.3, r.d + 0.7], noNav: true });
    if (!tall || r.ribs === false)
      b.quad(tall ? 'plate' : 'tile', {
        tint: tall ? 'soot' : 'white',
        p: trios([x[0], y, z[0], x[1], y, z[0], x[1], y, z[1], x[0], y, z[1]]),
        seg: tall ? 3.2 : 1.4,
      });
    if (r.ribs === false) return;
    const n = bays(r);
    // local frame: x along the room, z across, y up from the floor
    b.at({ x: alongZ ? (x[0] + x[1]) / 2 : x[0], y: r.y, z: alongZ ? z[0] : (z[0] + z[1]) / 2, ry: alongZ ? -Math.PI / 2 : 0 }, () => {
      const at = Array.from({ length: n + 1 }, (_, i) => 0.5 + ((L - 1) * i) / n);
      for (const q of at) {
        const cuts = [];
        for (const s of alongZ ? ['e', 'w'] : ['n', 's'])
          for (const c of r.cuts[s]) {
            const [a, e] = s === 'e' || s === 'n' ? [c.x0, c.x1] : [L - c.x1, L - c.x0];
            if (q + 0.45 > a && q - 0.45 < e) cuts.push([s === 'e' || s === 's' ? 1 : -1, c.y1 + 0.35]);
          }
        whaleRib(b, { x: q, w: W, h: r.h, spring: r.spring, cuts });
      }
      if (!tall) return;
      const glass = r.laylight === 0 ? 0 : 2.3; // half the width of the lay-light
      tileVault(b, L, curve, d / 2 + 0.015, glass);
      const yc = top + d / 2 + 0.05;
      if (glass) layLight(b, L, at, yc, glass, r.laylight ?? 150);
      // backbone, slung under the crown
      const yb = top - d / 2 - 0.42;
      ibeam(b, [0, yb, 0], [L, yb, 0], { d: 0.8, w: 0.6, tint: BLACK, seg: 3 });
      for (const q of at)
        b.at({ x: q, y: yb, rz: Math.PI / 2 }, () =>
          b.lathe('enamel', {
            at: [0, -0.7, 0],
            tint: BLACK,
            profile: pairs([0, 0, 0.62, 0.06, 0.78, 0.3, 0.7, 0.56, 0.7, 0.84, 0.78, 1.1, 0.62, 1.34, 0, 1.4]),
            seg: 14,
          }),
        );
      for (const s of [-1, 1])
        for (const t of [0.24, 0.52]) {
          const [cx, cy] = curve.at(t);
          b.tube('enamel', { path: trios([0, cy, s * (cx - 0.1), L, cy, s * (cx - 0.1)]), r: 0.08, tint: BLACK, radial: 7, seg: 3.4 });
        }
    });
  },
  lamps(b, r) {
    const tall = r.h > 8;
    const alongZ = r.d >= r.w;
    const L = alongZ ? r.d : r.w;
    const W = alongZ ? r.w : r.d;
    const n = bays(r);
    const put = (u, v) => (alongZ ? [(r.x[0] + r.x[1]) / 2 + v, r.z[0] + u] : [r.x[0] + u, (r.z[0] + r.z[1]) / 2 + v]);
    const open = (u, s, m, top) => {
      const side = alongZ ? (s > 0 ? 'e' : 'w') : s > 0 ? 's' : 'n';
      const wx = side === 'e' || side === 'n' ? u : L - u;
      return r.cuts[side].some((c) => wx > c.x0 - m && wx < c.x1 + m && c.y1 > top);
    };
    for (let i = 0; i < n + (tall ? 1 : 0); i++) {
      const u = 0.5 + ((L - 1) * (i + (tall ? 0 : 0.5))) / n;
      if (!tall) {
        const [px, pz] = put(u, 0);
        globe(b, { at: [px, r.y + r.h - 0.62, pz], r: 0.17, stem: 0.38, color: OPAL, power: r.lamp ?? 5, range: 9 });
        continue;
      }
      for (const s of [-1, 1]) {
        if (!open(u, s, 0.6, 3)) {
          const [px, pz] = put(u, s * (W / 2 - 1.6));
          const [qx, qz] = put(u, s * (W / 2 - 0.72));
          const y = r.y + 4.4;
          b.tube('enamel', {
            path: [
              [qx, y + 0.1, qz],
              [(px + qx) / 2, y + 0.75, (pz + qz) / 2],
              [px, y + 0.75, pz],
              [px, y + 0.42, pz],
            ],
            r: 0.035,
            tint: BLACK,
            bend: 0.3,
            radial: 7,
          });
          globe(b, { at: [px, y, pz], r: 0.3, color: OPAL, power: r.lamp ?? 7, range: 16, glow: 3 });
        }
        const m = u + (L - 1) / n / 2;
        if (i < n && r.uplights !== 0 && !open(m, s, 0.5, 0)) {
          const [px, pz] = put(m, s * (W / 2 - 0.95));
          uplight(b, { at: [px, r.y, pz], power: r.uplights ?? 30, range: 30, angle: 0.5, glow: 3.4, color: 0xffeccb });
        }
      }
    }
  },
};
const MOTTOES = [
  'BREATHE WHEN\nIT BREATHES',
  'HOLD ON TO\nYOUR HAT, TIE, TEA',
  'IN FOUR, OUT FIVE\nNEVER SIX',
  'NO COUGHING',
  'IT IS NOT ALIVE.\nBE POLITE ANYWAY',
];

/** Tiled shell over a curve { sp, at(t) => [out from the middle, height] } (see whaleCurve and barrel), in a frame with x along the room, z across,
 * y up from the floor.
 *  off = how far outside the curve it lies, gap = half-width left open at the crown. o: tint, mat ('tile'), seg (2: along) */
export function tileVault(b, L, curve, off, gap, o = {}) {
  const rows = b.detail ? 14 : 10;
  const nx = Math.max(1, Math.round(L / ((o.seg || 2) * (b.detail ? 1 : 1.4))));
  for (const s of [-1, 1]) {
    const line = [];
    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      const p = curve.at(t);
      const q = curve.at(Math.min(1, t + 0.01));
      const o = curve.at(Math.max(0, t - 0.01));
      const l = Math.hypot(q[0] - o[0], q[1] - o[1]);
      const n = [(q[1] - o[1]) / l, -(q[0] - o[0]) / l]; // outward and up
      const e = [p[0] + n[0] * off, p[1] + n[1] * off, -n[0], -n[1]];
      if (e[0] <= gap) {
        const last = line[line.length - 1];
        const k = (last[0] - gap) / (last[0] - e[0] || 1);
        line.push([gap, last[1] + (e[1] - last[1]) * k, e[2], e[3]]);
        break;
      }
      line.push(e);
    }
    line.unshift([line[0][0], curve.sp - 0.05, -1, 0]);
    const g = { pos: [], nor: [], uv: [], idx: [] };
    let v = 0;
    line.forEach((p, j) => {
      if (j) v += Math.hypot(p[0] - line[j - 1][0], p[1] - line[j - 1][1]);
      for (let i = 0; i <= nx; i++) {
        g.pos.push((L * i) / nx, p[1], s * p[0]);
        g.nor.push(0, p[3], s * p[2]);
        g.uv.push((L * i) / nx, v);
        if (i && j) {
          const a = j * (nx + 1) + i;
          const q = [a - nx - 2, a - nx - 1, a, a - nx - 2, a, a - 1];
          g.idx.push(...(s < 0 ? q : [q[0], q[2], q[1], q[3], q[5], q[4]]));
        }
      }
    });
    b.mesh(o.mat || 'tile', { ...g, tint: o.tint ?? 0xe6eae0 });
  }
}
/** Milk glass along the crown, in iron bars. */
function layLight(b, L, at, y, g, power) {
  for (let i = 0; i + 1 < at.length; i++) {
    const [a, e] = [at[i] + 0.3, at[i + 1] - 0.3];
    b.glow('quad', { p: trios([a, y, -g, e, y, -g, e, y, g, a, y, g]), tint: DAY, power: 1.05, seg: 9 });
    for (let k = 1; k < 4; k++)
      strut(b, 'enamel', [a + ((e - a) * k) / 4, y - 0.05, -g], [a + ((e - a) * k) / 4, y - 0.05, g], { w: 0.07, t: 0.09, tint: BLACK });
    if (power)
      b.light({
        type: 'rect',
        at: [(a + e) / 2, y - 0.25, 0],
        dir: [0, -1, 0],
        u: [1, 0, 0],
        w: e - a,
        h: g * 2,
        color: DAY,
        power,
        range: y * 1.7,
        clear: 1.4,
      });
  }
  for (const s of [-1, 1]) {
    strut(b, 'enamel', [0, y - 0.08, s * g], [L, y - 0.08, s * g], { w: 0.16, t: 0.3, tint: BLACK, seg: 3 });
    strut(b, 'enamel', [0, y - 0.05, s * g * 0.42], [L, y - 0.05, s * g * 0.42], { w: 0.07, t: 0.09, tint: BLACK, seg: 3 });
  }
  for (const q of at) strut(b, 'enamel', [q, y - 0.02, -g], [q, y - 0.02, g], { w: 0.62, t: 0.1, tint: BLACK });
}

/** One black iron rib: straight to its spring, then over to the backbone. In a frame with x along the room, z across, y up from the floor.
 *  o: x, w (span), h, spring (height where it starts to lean), d (depth), cuts [[side ±1, y], …], tint */
export function whaleRib(b, o) {
  const c = whaleCurve(o.w, o.h, o.spring);
  const tall = c.tall;
  const d = o.d || c.d;
  const tint = o.tint || BLACK;
  const half = c.half;
  const n = tall ? (b.detail ? 10 : 7) : 6;
  b.at({ x: o.x, ry: -Math.PI / 2 }, () => {
    for (const s of [-1, 1]) {
      const y0 = o.cuts?.find((k) => k[0] === s)?.[1] ?? (tall ? 0.6 : 0.16);
      const pts = [];
      if (y0 < c.sp) pts.push([s * half, y0, 0]);
      for (let i = 0; i <= n; i++) {
        const [x, y] = c.at(i / n);
        if (y >= y0) pts.push([s * x, y, 0]);
      }
      if (s > 0) pts.reverse();
      bend(b, 'enamel', pts, [0, 0, 1], iShape(d, d * 0.62, d * 0.1, d * 0.09), { tint, gloss: 0.85, seg: 3 });
      if (y0 < 1 && tall) {
        b.box('enamel', { at: [s * half, 0, 0], size: [d * 1.5, 0.62, d * 1.1], tint, bevel: 0.08, skip: 'y-' });
        b.box('brass', { at: [s * half, 0.62, 0], size: [d * 1.25, 0.05, d * 0.9], bevel: 0.02 });
        b.wall({ at: [s * half, 0, 0], size: [d * 1.2, c.sp, d * 0.8] });
        for (const e of [-1, 1])
          rivets(b, spaced([s * (half - d / 2), 0.9, e * d * 0.18], [s * (half - d / 2), 4.4, e * d * 0.18], 0.3), [-s, 0, 0], { tint, r: 0.028 });
      }
    }
  });
}
function airMain(b, x, y0, y1) {
  for (let i = 0; i < 3; i++) {
    const r = [0.11, 0.07, 0.045][i];
    const px = x + [-0.2, 0.06, 0.24][i];
    b.tube(i === 1 ? 'brass' : 'enamel', {
      path: trios([px, y0, -0.2, px, y0, 0.18, px, y1, 0.18]),
      r,
      tint: i === 1 ? null : i ? 'oxblood' : BLACK,
      bend: 0.16,
      radial: i ? 8 : 10,
      seg: 2,
    });
    b.at({ x: px, y: y0, rx: Math.PI / 2 }, () => b.lathe('brass', { profile: pairs([r * 1.7, 0, r * 1.7, 0.03, r * 1.05, 0.04]), seg: 12 }));
  }
  for (let y = y0 + 0.9; y < y1 - 0.2; y += 1.7)
    strut(b, 'enamel', [x - 0.36, y, 0.3], [x + 0.33, y, 0.3], { w: 0.06, t: 0.02, up: [0, 0, 1], tint: BLACK, caps: true });
  flywheel(b, { at: [x - 0.2, y0 + 0.42, 0.34], r: 0.17, spokes: 4, rim: 0.018, tint: 'oxblood' });
}

/** Pressure dial like a church clock: lit opal face, iron tracery, brass bezel, a hand that wanders. at = centre, on a wall.
 *  o: r (1.2), name, value (0..1 fixes the hand), hand (false: leave it off and hang dialHand), light (power 4, 0 none) */
export function pressureDial(b, o) {
  const r = o.r || 1.2;
  const seg = b.detail ? 36 : 24;
  b.at(place(o), () => {
    b.at({ rx: Math.PI / 2 }, () => {
      b.lathe('enamel', {
        tint: BLACK,
        seg,
        crease: 0.5,
        profile: pairs([r * 1.2, 0.03, r * 1.2, 0.1, r * 1.14, 0.16, r * 1.05, 0.17, r * 1.0, 0.13, r * 0.985, 0.06]),
      });
      b.lathe('brass', { at: [0, 0.171, 0], seg, profile: pairs([r * 1.13, -0.01, r * 1.12, 0.02, r * 1.09, 0.02, r * 1.08, -0.01]) });
    });
    if (o.hand === false) b.at({ rx: Math.PI / 2 }, () => b.glow('lathe', { profile: pairs([r, 0.055, 0, 0.055]), seg, tint: 0xf4dfb0, power: 1.1 }));
    else b.screen({ at: [0, -r, 0.056], size: [r * 2, r * 2], kind: 4, param: o.value ?? 0, seed: o.seed, tint: 0xffe6b0, power: 2.6 });
    if (o.hand === false) {
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI * (1.2 - (1.4 * i) / 10);
        const c = [Math.cos(a), Math.sin(a)];
        strut(b, 'iron', [c[0] * r * 0.8, c[1] * r * 0.8, 0.062], [c[0] * r * 0.94, c[1] * r * 0.94, 0.062], {
          w: 0.04 * r,
          t: 0.006,
          up: [0, 0, 1],
          tint: 'ink',
        });
        if (i % 2 === 0)
          sign(b, String(i), { at: [c[0] * r * 0.66, c[1] * r * 0.66 - r * 0.09, 0.057], h: r * 0.18, w: r * 0.2, style: 'paint', fg: '#1b1d1c' });
      }
    }
    // cast back plate with a ring in each corner
    const k = r * 1.36;
    const e = r * 0.2;
    b.extrude('enamel', {
      shape: pairs([-k + e, -k, k - e, -k, k, -k + e, k, k - e, k - e, k, -k + e, k, -k, k - e, -k, -k + e]),
      d: 0.05,
      tint: BLACK,
      bevel: 0.02,
    });
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      b.torus('brass', {
        at: [Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.5, 0.05],
        rot: [Math.PI / 2, 0, 0],
        R: r * 0.13,
        r: r * 0.022,
        seg: 12,
        tubeSeg: 5,
      });
      rivets(b, [[Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.5, 0.05]], [0, 0, 1], { mat: 'brass', r: r * 0.04 }); // prettier-ignore
    }
    if (o.name) {
      b.box('enamel', { at: [0, -r * 1.72, 0.03], size: [r * 1.7, r * 0.27, 0.05], tint: 'cream', bevel: 0.012, skip: 'z-' });
      sign(b, o.name, { at: [0, -r * 1.7, 0.056], h: r * 0.23, w: r * 1.6, style: 'small' });
    }
    if (o.light !== 0) b.light({ at: [0, 0, 0.7], color: 0xf4dfb0, power: o.light ?? 3.5 * r, range: 7, size: r, clear: 0.6, noShadow: true });
  });
}
/** Both. Hand for a pressureDial with hand:false. Origin at the hub, points up at 0; rotation.z = 2.2 - 4.4 * value. o: r */
export function dialHand(b, o = {}) {
  const r = o.r || 1.2;
  b.extrude('enamel', {
    shape: pairs([-0.035, -0.3, 0.035, -0.3, 0.05, -0.12, 0.03, 0, 0.045, 0.42, 0, 0.84, -0.045, 0.42, -0.03, 0, -0.05, -0.12]).map((p) => [
      p[0] * r,
      p[1] * r,
    ]),
    d: 0.02,
    tint: 'ink',
    bevel: 0.004,
  });
  b.at({ rx: Math.PI / 2 }, () =>
    b.lathe('brass', { profile: pairs([0.09, 0, 0.09, 0.03, 0.05, 0.06, 0, 0.06]).map((p) => [p[0] * r, p[1]]), seg: 14 }),
  );
}
/** Rank of brass speaking tubes with whistles in their mouths. at = floor, against a wall. o: n (5), top (height they run up to), labels */
export function speakingTubes(b, o) {
  const labels = o.labels || ['BRIDGE', 'CHOIR', 'STRINGS', 'TEA', 'NO ONE'];
  const n = o.n || labels.length;
  const top = o.top || 3;
  b.at(place(o), () => {
    b.box('walnut', { at: [0, 1.12, 0.02], size: [n * 0.24 + 0.14, 0.16, 0.045], bevel: 0.014, skip: 'z-' });
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.24;
      const h = 1.44 + (i % 2) * 0.1;
      b.tube('brass', { path: trios([x, top, 0.07, x, h + 0.16, 0.07, x, h, 0.1, x, h - 0.02, 0.24]), r: 0.028, bend: 0.1, radial: 8, seg: 2.2 });
      b.at({ x, y: h - 0.02, z: 0.23, rx: Math.PI / 2 + 0.12 }, () =>
        b.lathe('brass', { profile: pairs([0.03, 0, 0.035, 0.03, 0.06, 0.07, 0.066, 0.075, 0.06, 0.082, 0.034, 0.05, 0.02, 0.04]), seg: 14 }),
      );
      if (i % 3 !== 1) {
        b.sphere('leather', { at: [x, h - 0.03, 0.29], r: 0.03, tint: 'oxblood', seg: 8, rings: 5 });
        b.tube('steel', { path: trios([x, h - 0.03, 0.31, x + 0.02, h - 0.14, 0.31, x + 0.015, h - 0.2, 0.2]), r: 0.004, radial: 4, bend: 0.03 });
      }
      sign(b, labels[i % labels.length], { at: [x, 1.155, 0.0435], h: 0.085, w: 0.21, style: 'small' });
    }
    for (let y = 2.1; y < top - 0.2; y += 1.7)
      strut(b, 'brass', [-n * 0.12 - 0.04, y, 0.105], [n * 0.12 + 0.04, y, 0.105], { w: 0.045, t: 0.012, up: [0, 0, 1], caps: true });
  });
}

// ---- wind trunks and valves -----------------------------------------------------------------------------------------------
/** Wind trunk: a pipe big enough to walk through, laid along local -z from `at` (middle of its walking surface at the near end). White tile and
 * lamps inside.
 *  o: len (12), r (1.7 inside; headroom is 1.58 r), tint, lift (0: sunk into the floor with a plate to walk on; more: that many metres in the air
 *  on saddles, with a grating),
 *     lamps (true), open (true: walkable; false: a solid pipe to look at) */
export function windTrunk(b, o) {
  const len = o.len || 12;
  const r = o.r || 1.7;
  const lift = o.lift || 0;
  const tint = o.tint || BLACK;
  const seg = b.detail ? 24 : 18;
  const fy = r * 0.42; // walking surface sits this far above the pipe's bottom
  // when the pipe is sunk only the part above the floor is built. The lathe's angle 0 is the crown.
  const part = (q) => (lift ? {} : { arc: [Math.acos((r - fy) / q) - Math.PI, Math.PI - Math.acos((r - fy) / q)] });
  b.at(place(o), () =>
    b.at({ y: r - fy }, () => {
      const R = r + 0.09;
      b.at({ rx: -Math.PI / 2 }, () => {
        b.lathe('enamel', { tint, seg, crease: 0.9, vseg: Math.ceil(len / 1.6), profile: pairs([R, 0, R, len]), ...part(R) });
        b.lathe('tile', { tint: 'white', seg, crease: 0.9, vseg: Math.ceil(len / 1.3), profile: pairs([r, len, r, 0]), ...part(r) });
        for (const y of [0, len])
          b.lathe('brass', {
            seg,
            crease: 0.4,
            at: [0, y, 0],
            profile: y
              ? pairs([r, 0.05, r, 0, R + 0.18, 0, R + 0.18, 0.05, r, 0.05]).reverse()
              : pairs([r, -0.05, r, 0, R + 0.18, 0, R + 0.18, -0.05, r, -0.05]),
            ...part(r),
          });
      });
      const n = Math.max(1, Math.round(len / 2.6));
      for (let i = 0; i <= n; i++) {
        const z = -(len * i) / n;
        if (i && i < n)
          b.at({ z, rx: -Math.PI / 2 }, () => {
            b.lathe('enamel', {
              at: [0, -0.08, 0],
              tint,
              seg,
              crease: 0.4,
              profile: pairs([R, 0, R + 0.14, 0, R + 0.14, 0.16, R, 0.16]),
              ...part(R),
            });
            b.lathe('enamel', {
              at: [0, -0.07, 0],
              tint: BLACK,
              seg,
              crease: 0.4,
              profile: pairs([r, 0.14, r - 0.09, 0.14, r - 0.09, 0, r, 0]),
              ...part(r - 0.09),
            });
            if (b.detail) bolts(b, ringPts([0, 0.08, 0], R + 0.075, [0, 1, 0], 10), [0, 1, 0], { r: 0.026 });
          });
        if (lift && i % 2 === 0)
          b.extrude('enamel', {
            at: [0, 0, Math.max(-len + 0.2, Math.min(-0.2, z)) - 0.1],
            shape: [
              [-R * 0.95, -r + fy - lift],
              [R * 0.95, -r + fy - lift],
              [R * 0.86, -R * 0.45],
              ...arc(0, 0, R + 0.01, -0.5, -Math.PI + 0.5, 8).map((p) => [p[0], p[1]]),
              [-R * 0.86, -R * 0.45],
            ],
            d: 0.2,
            tint: BLACK,
            bevel: 0.02,
          });
      }
      const half = Math.sqrt(r * r - (r - fy) * (r - fy));
      const f = fy - r;
      if (lift) {
        b.quad('grate', { p: trios([-half, f, 0, half, f, 0, half, f, -len, -half, f, -len]), seg: 1.2 });
        for (const s of [-1, 1])
          section(b, 'enamel', [s * (half - 0.04), f - 0.04, 0], [s * (half - 0.04), f - 0.04, -len], rect(0.08, 0.1), { tint: BLACK, seg: 1.6 });
      } else {
        // a chequer-plate walk between two gutters, for what the walls drip
        b.box('tread', { at: [0, f, -len / 2], size: [half * 1.36, 0.045, len + 0.24], bevel: 0.03, skip: 'y-', tint: 'slate' });
        for (const s of [-1, 1])
          b.quad('iron', {
            tint: 'ink',
            gloss: 0.12,
            p: [
              [s < 0 ? -half : half * 0.66, f + 0.008, 0.02],
              [s < 0 ? -half * 0.66 : half, f + 0.008, 0.02],
              [s < 0 ? -half * 0.66 : half, f + 0.008, -len - 0.02],
              [s < 0 ? -half : half * 0.66, f + 0.008, -len - 0.02],
            ],
            seg: 1.4,
          });
      }
      if (o.lamps !== false)
        for (let i = 0; i < n; i++) {
          const z = -(len * (i + 0.5)) / n;
          b.at({ y: r - 0.02, z, rz: Math.PI }, () => {
            b.lathe('brass', { profile: pairs([0.13, 0, 0.13, 0.03, 0.1, 0.05]), seg: 12 });
            b.glow('sphere', { at: [0, 0.03, 0], r: 0.1, from: 0, tint: OPAL, power: 4, seg: 12, rings: 5 });
          });
          if (i % 2 === 0) b.light({ at: [0, r - 0.4, z], color: OPAL, power: 4.2, range: 7, size: 0.2, clear: 0.4 });
        }
      const T = 0.2;
      if (o.open !== false) {
        b.wall({ at: [0, f - 0.2, -len / 2], size: [half * 2 + 0.3, 0.2, len], noBake: true, surf: 'metal' });
        for (const s of [-1, 1]) b.wall({ at: [s * (r - 0.12 + T / 2), f, -len / 2], size: [T, r * 1.5, len], noBake: true });
        b.wall({ at: [0, r - 0.16, -len / 2], size: [r * 2, T, len], noNav: true, noBake: true });
        // the light sees the pipe as eight slabs lying just outside its skin
        for (let i = 0; i < 8; i++) {
          const a = (TAU * (i + 0.5)) / 8;
          if (!lift && Math.sin(a) < -0.5) continue;
          b.wall({
            at: [Math.cos(a) * (r + 0.05), Math.sin(a) * (r + 0.05) - 0.06, -len / 2],
            rot: [0, 0, a - Math.PI / 2],
            size: [r * 0.8, 0.12, len],
            ghost: true,
          });
        }
      } else b.wall({ at: [0, lift ? -R : f, -len / 2], size: [R * 1.7, lift ? R * 2 : R - f, len] });
    }),
  );
}
/** Both. The moving part of a pallet valve: a leathered iron disc two metres across on a spindle. Origin at the seat centre, opens along +z. o: r
 * (1), tint */
export function palletDisc(b, o = {}) {
  const r = o.r || 1;
  const seg = isModel(b) || b.detail ? 28 : 20;
  b.at({ rx: Math.PI / 2 }, () => {
    b.lathe('leather', { tint: 'oxblood', seg, crease: 0.6, profile: pairs([0, 0, r * 1.02, 0, r * 1.05, 0.03, r * 1.02, 0.07]) });
    b.lathe('enamel', {
      tint: o.tint || BLACK,
      seg,
      crease: 0.5,
      profile: pairs([r * 1.02, 0.07, r * 1.0, 0.12, r * 0.9, 0.13, r * 0.84, 0.09, r * 0.3, 0.12, r * 0.24, 0.24, 0.1, 0.27]),
    });
    b.lathe('steel', { profile: pairs([0.075, 0.2, 0.075, 1.1, 0.05, 1.14, 0, 1.14]), seg: 12 });
    b.lathe('brass', { profile: pairs([0.16, 0.24, 0.16, 0.32, 0.12, 0.36, 0.076, 0.37]), seg: 14 });
    for (let i = 0; i < 6; i++)
      b.at({ ry: (TAU * i) / 6 }, () =>
        b.box('enamel', { at: [r * 0.55, 0.09, 0], size: [r * 0.6, 0.09, 0.07], tint: o.tint || BLACK, bevel: 0.016 }),
      );
  });
}
/** Seat, bridge and lever of a pallet valve in a wall. at = centre of the opening on the wall. o: r (1), disc (true: fixed; false leaves it out for
 * a Mover with palletDisc), lift (0 shut … 0.6), n, tint */
export function palletValve(b, o) {
  const r = o.r || 1;
  const seg = b.detail ? 30 : 20;
  const tint = o.tint || BLACK;
  b.at(place(o), () => {
    b.at({ rx: Math.PI / 2 }, () => {
      b.lathe('enamel', {
        tint,
        seg,
        crease: 0.4,
        profile: pairs([r * 1.42, 0, r * 1.42, 0.06, r * 1.34, 0.12, r * 1.14, 0.12, r * 1.12, 0.17, r * 1.0, 0.17, r * 0.94, 0.1, r * 0.94, -0.3]),
      });
      b.lathe('brass', { at: [0, 0.171, 0], seg, profile: pairs([r * 1.1, 0, r * 1.1, 0.012, r * 1.0, 0.012, r * 1.0, 0]) });
      b.lathe('iron', { tint: 'ink', seg, profile: pairs([r * 0.95, -0.29, 0, -0.29]) });
      bolts(b, ringPts([0, 0.12, 0], r * 1.24, [0, 1, 0], b.detail ? 14 : 10), [0, 1, 0], { r: 0.045 });
    });
    if (o.disc !== false) b.at({ z: 0.19 + (o.lift || 0) }, () => palletDisc(b, { r, tint: o.discTint }));
    // bridge that holds the spindle, and the rocker that pulls it
    for (const a of [Math.PI / 2, (Math.PI * 7) / 6, (Math.PI * 11) / 6]) {
      const c = [Math.cos(a), Math.sin(a)];
      post(b, 'enamel', [c[0] * r * 1.25, c[1] * r * 1.25, 0.1], [c[0] * r * 1.2, c[1] * r * 1.2, 0.98], { w: 0.12, t: 0.12, tint });
      post(b, 'enamel', [c[0] * r * 1.22, c[1] * r * 1.22, 0.94], [0, 0, 1.0], { w: 0.12, t: 0.1, tint, up: [0, 0, 1] });
    }
    b.at({ z: 0.9, rx: Math.PI / 2 }, () => b.lathe('brass', { profile: pairs([0.17, 0, 0.17, 0.16, 0.13, 0.2, 0.08, 0.2]), seg: 14 }));
    strut(b, 'steel', [0, 0, 1.42], [0, r * 1.5, 1.42], { w: 0.09, t: 0.05, up: [0, 0, 1], caps: true });
    flywheel(b, { at: [0, r * 1.5, 1.42], r: 0.3, spokes: 5, rim: 0.026, tint: 'oxblood' });
    if (o.n !== undefined) sign(b, `VALVE ${o.n}`, { at: [0, -r * 1.42 - 0.36, 0.004], h: 0.26, w: 1.1, style: 'plate' });
    b.wall({ at: [0, -r, 0.5], size: [r * 1.6, r * 2, 0.9], noNav: true, noBake: true });
  });
}
/** Standing water. o: at, ry, w, h, v (0..: another shape) */
export function puddle(b, o) {
  wear(b, 'wet', { ...o, flat: true, gloss: 0.02, v: o.v || 0 });
}
