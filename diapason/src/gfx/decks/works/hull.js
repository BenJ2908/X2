// OUTSIDE. A roof of steel slates a kilometre long, laid by people who thought nobody would ever walk on it.
import { STYLES } from '../../kit.js';
import { makeRng } from '../../../core/util.js';
import { bolts, cutRects, pairs, ramp, section, slab, strut, trios } from './common.js';
import { place } from './ironwork.js';

const LIP = 0.11; // how far one plate stands proud of the next
const TOP = 0.03; // the highest a plate gets above the floor you walk on
const COLD = [0xd6cebd, 0xc2baa9, 0xaea797, 0xcbc1a8, 0xb9b4a8];
const SKIN = 0.006; // a trench's walls stand this far clear of the cut edge of the plates above them

// ---- numerals ---------------------------------------------------------------------------------------------------------------
const loop = (cx, cy, rx, ry, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => {
  const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
  return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
}); // prettier-ignore
/** Centre lines of the figures in a box 0.56 wide and 1 high. */
const GLYPHS = {
  0: [loop(0.28, 0.5, 0.21, 0.43, 0, 360, 18)],
  1: [[[0.12, 0.78], [0.3, 0.93], [0.3, 0.07]]],
  2: [[...loop(0.28, 0.7, 0.2, 0.23, 170, -32, 9), [0.08, 0.07], [0.51, 0.07]]],
  3: [loop(0.26, 0.715, 0.19, 0.215, 150, -80, 9), loop(0.26, 0.285, 0.22, 0.215, 80, -150, 10)],
  4: [[[0.4, 0.07], [0.4, 0.93], [0.07, 0.32], [0.53, 0.32]]],
  5: [[[0.48, 0.93], [0.14, 0.93], [0.12, 0.56], ...loop(0.27, 0.34, 0.22, 0.27, 118, -145, 10)]],
  6: [loop(0.28, 0.31, 0.21, 0.24, 0, 360, 14), loop(0.5, 0.34, 0.43, 0.6, 178, 104, 7)],
  7: [[[0.06, 0.93], [0.5, 0.93], [0.2, 0.07]]],
  8: [loop(0.28, 0.72, 0.175, 0.21, 0, 360, 14), loop(0.28, 0.285, 0.215, 0.215, 0, 360, 14)],
  9: [loop(0.28, 0.69, 0.21, 0.24, 0, 360, 14), loop(0.06, 0.66, 0.43, 0.6, -2, -76, 7)],
}; // prettier-ignore
/** Figures as convex pieces on the ground: at = middle, h = height in metres, ry as for floorSign (0 reads from +z). */
export function numeral(text, o) {
  const h = o.h || 10;
  const w = 0.17 * 0.5; // half the stroke
  const s = Math.sin(o.ry || 0);
  const c = Math.cos(o.ry || 0);
  const chars = String(text).split('');
  const adv = 0.72;
  const x0 = -(chars.length * adv - 0.16) / 2;
  const world = ([u, v]) => {
    const x = u * h;
    const z = (0.5 - v) * h;
    return [o.at[0] + c * x + s * z, o.at[1] - s * x + c * z];
  };
  const out = [];
  chars.forEach((ch, k) => {
    for (const line of GLYPHS[ch] || []) {
      const n = line.length;
      const shut = Math.hypot(line[0][0] - line[n - 1][0], line[0][1] - line[n - 1][1]) < 1e-6;
      const side = line.map((p, i) => {
        const a = i ? line[i - 1] : shut ? line[n - 2] : null;
        const d = i < n - 1 ? line[i + 1] : shut ? line[1] : null;
        const dir = (q, r) => {
          const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1;
          return [-(r[1] - q[1]) / l, (r[0] - q[0]) / l];
        };
        const u = a ? dir(a, p) : dir(p, d);
        const v = d ? dir(p, d) : u;
        const m = [u[0] + v[0], u[1] + v[1]];
        const l = Math.hypot(...m) || 1;
        const kx = Math.min(1.6, 1 / Math.max(0.4, (m[0] * u[0] + m[1] * u[1]) / l));
        return [(m[0] / l) * w * kx, (m[1] / l) * w * kx];
      });
      for (let i = 0; i + 1 < n; i++) {
        const at = (j, e) => world([x0 + k * adv + line[j][0] + side[j][0] * e, line[j][1] + side[j][1] * e]);
        out.push([at(i, 1), at(i, -1), at(i + 1, -1), at(i + 1, 1)]);
      }
    }
  });
  return out;
}
/** Clip a convex polygon to a rectangle [x0, z0, x1, z1]. */
function clip(P, r) {
  let Q = P;
  for (const [ax, v, up] of [
    [0, r[0], 1],
    [0, r[2], -1],
    [1, r[1], 1],
    [1, r[3], -1],
  ]) {
    const N = [];
    Q.forEach((p, i) => {
      const q = Q[(i + 1) % Q.length];
      const a = (p[ax] - v) * up;
      const c = (q[ax] - v) * up;
      if (a >= 0) N.push(p);
      if (a >= 0 !== c >= 0) {
        const t = a / (a - c);
        N.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    });
    Q = N;
    if (Q.length < 3) return null;
  }
  return Q;
}

// ---- the slates ---------------------------------------------------------------------------------------------------------------
/**
 * Overlapping plates, each row lapped over the next like a slate roof. r = [x0, z0, x1, z1]; they fall toward +z, the lip facing that way. You
 * walk at height y.
 * o: plate ([4, 3.2]: across, down), holes ([[x0, z0, x1, z1], …]: trenches, ridges, houses), numbers ([{ text, at: [x, z], h (10), ry, tint
 * ('cream') }]), seed, tints, loose (0.03: share of plates that have lifted),
 *    gone (0.012: share that are missing), seg (2.2: split the plates this finely where lamps shine on them), near ([[x, z, r], …]: places that
 *    get rivets), solid (true)
 */
export function hullField(b, r, y = 0, o = {}) {
  const [W, D] = o.plate || [4, 3.2];
  const rng = makeRng(o.seed || 'slates');
  const holes = o.holes || [];
  const tints = o.tints || COLD;
  const marks = (o.numbers || []).map((n) => {
    const polys = numeral(n.text, n);
    const xs = polys.flat().map((p) => p[0]);
    const zs = polys.flat().map((p) => p[1]);
    return { ...n, polys, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] };
  });
  const seg = o.seg ?? 2.2;
  const rows = Math.round((r[3] - r[1]) / D);
  const d = (r[3] - r[1]) / rows;
  for (const q of cutRects(r, holes)) {
    b.quad('iron', { tint: 'ink', nu: 1, nv: 1, p: trios([q[0], y - 0.13, q[3], q[2], y - 0.13, q[3], q[2], y - 0.13, q[1], q[0], y - 0.13, q[1]]) });
    if (o.solid !== false) b.wall({ at: [(q[0] + q[2]) / 2, y - 0.6, (q[1] + q[3]) / 2], size: [q[2] - q[0], 0.6, q[3] - q[1]], surf: 'metal' });
  }
  for (let k = 0; k < rows; k++) {
    const z0 = r[1] + k * d;
    const z1 = z0 + d;
    const shift = (k % 2) * 0.5 + (rng() - 0.5) * 0.12;
    for (let i = -1; r[0] + (i + shift) * W < r[2]; i++) {
      const g = 0.018;
      const a = Math.max(r[0], r[0] + (i + shift) * W + g);
      const c = Math.min(r[2], r[0] + (i + 1 + shift) * W - g);
      if (c - a < 0.15) continue;
      const luck = rng();
      const up = (rng() - 0.35) * 0.02;
      const odd = rng();
      const tint = odd < 0.03 ? 0xa86a50 : odd < 0.05 ? 0x6e8578 : odd < 0.06 ? 0xb99548 : tints[Math.floor(rng() * tints.length)];
      const u = [rng() * 12, rng() * 12];
      const kind = rng();
      const m = kind < 0.5 ? 'hull' : kind < 0.91 ? 'plate' : 'steel'; // some have been replaced, some have been polished by boots
      const lift = luck > 1 - (o.loose ?? 0.03) ? 0.07 + rng() * 0.12 : 0;
      const here = marks.filter((m) => m.box[0] < c && m.box[2] > a && m.box[1] < z1 && m.box[3] > z0);
      if (luck < (o.gone ?? 0.012) && !here.length && c - a > 2) {
        // somebody has had this one away: the battens show
        for (const e of [0.25, 0.75])
          strut(b, 'iron', [a, y - 0.09, z0 + d * e], [c, y - 0.09, z0 + d * e], { w: 0.12, t: 0.07, tint: 'soot', seg: 2 });
        for (const e of [0.2, 0.5, 0.8])
          strut(b, 'iron', [a + (c - a) * e, y - 0.055, z0], [a + (c - a) * e, y - 0.055, z1], { w: 0.09, t: 0.03, tint: 'rust', seg: 2 });
        continue;
      }
      const hi = (z) => y + TOP - LIP + ((LIP + up + lift) * (z - z0)) / d;
      for (const [x0, za, x1, zb] of cutRects([a, z0, c, z1], holes)) {
        const uv01 = [(x0 + u[0]) / 12, (u[1] - zb) / 12, (x1 + u[0]) / 12, (u[1] - za) / 12]; // every plate its own piece of the texture
        b.quad(m, { tint, seg, p: trios([x0, hi(zb), zb, x1, hi(zb), zb, x1, hi(za), za, x0, hi(za), za]), uv01 });
        const lo = zb === z1 ? LIP + up + lift + 0.004 : 0.18;
        b.quad('hull', { tint, nu: 1, nv: 1, p: trios([x0, hi(zb) - lo, zb, x1, hi(zb) - lo, zb, x1, hi(zb), zb, x0, hi(zb), zb]) });
        if (lift)
          for (const s of [-1, 1]) {
            const x = s < 0 ? x0 : x1;
            const P = trios([x, hi(za) - 0.03, za, x, y - 0.1, zb, x, hi(zb), zb, x, hi(za), za]);
            b.quad('hull', { tint, nu: 1, nv: 1, p: s > 0 ? [P[1], P[0], P[3], P[2]] : P });
          }
        for (const n of here)
          for (const P of n.polys) {
            const Q = clip(P, [x0, za, x1, zb]);
            if (!Q || rng() < 0.03) continue;
            const pos = Q.flatMap((p) => [p[0], hi(p[1]) + 0.007, p[1]]);
            b.mesh('enamel', {
              pos,
              nor: Q.flatMap(() => [0, 1, 0]),
              uv: Q.flatMap((p) => [p[0], -p[1]]),
              idx: Q.slice(2).flatMap((_, j) => [0, j + 1, j + 2]),
              tint: n.tint || 'cream',
              gloss: 0.7,
            });
          }
      }
      if (b.detail && o.near?.some(([nx, nz, nr]) => Math.hypot((a + c) / 2 - nx, z1 - nz) < nr) && !lift) {
        const pts = [];
        for (let x = a + 0.18; x < c - 0.1; x += 0.52)
          if (!holes.some((h) => x > h[0] && x < h[2] && z1 - 0.14 > h[1] && z1 - 0.14 < h[3])) pts.push([x, hi(z1 - 0.14), z1 - 0.14]);
        bolts(b, pts, [0, 1, 0], { r: 0.022, tint: 'slate' });
      }
    }
  }
}
/** Room options read by this style (use ceil: 'none', sky: true): everything hullField takes, and parapet (a turned-up edge 1.1 m high on walls
 * that are not bare). It has no lamps: use sunShadow and lampPost. */
STYLES.hull = {
  surf: 'metal',
  floor(b, r) {
    hullField(b, [r.x[0], r.z[0], r.x[1], r.z[1]], r.y, r);
  },
  wall(b, w, { room }) {
    if (room.parapet === false) return;
    const L = w.len / 2;
    for (const s of w.full) {
      section(b, 'hull', [s.x0, 0, 0], [s.x1, 0, 0], pairs([-0.12, -0.2, 0.05, -0.2, 0.05, 0.7, 0.16, 1.02, 0.16, 1.1, -0.12, 1.1]), {
        tint: COLD[1],
        seg: 3,
      });
      for (let x = Math.ceil((s.x0 + 0.1) / 4) * 4; x < Math.min(L, s.x1) - 0.1; x += 4)
        b.extrude('hull', {
          at: [x - 0.04, 0, 0.05],
          ry: -Math.PI / 2,
          shape: pairs([-0.4, 0, 0, 0, 0, 0.7])
            .map((p) => [-p[0], p[1]])
            .reverse(),
          d: 0.08,
          bevel: 0,
          tint: COLD[2],
        });
    }
  },
  ceiling() {},
  lamps() {},
};

// ---- things that stand on it or go down into it ------------------------------------------------------------------------------------
/**
 * A trench: walls, grating, pipes, small lamps, steps up at both ends. Fills [x0, z0, x1, z1]; give hullField the same rectangle as a hole. Runs
 * along its longer side. 2 to 4 m wide is right.
 * o: y (0), depth (2.2), steps ('both' | 'lo' | 'hi' | false), planks ([distance along it, …]: footbridges 1.4 m wide), lamps (every 8 m), power
 * (3), pipes (true),
 * gaps ([{ side: 'nesw', at, w }, …]: where another trench of the same depth joins; at is the coordinate of its middle. For one of the two ends
 * only the side matters: that end is left open)
 * 'lo' is the end with the smaller coordinate, and planks are measured from it.
 */
export function trench(b, r, o = {}) {
  const y = o.y || 0;
  const D = o.depth || 2.2;
  const alongX = r[2] - r[0] > r[3] - r[1];
  const L = alongX ? r[2] - r[0] : r[3] - r[1];
  const W = alongX ? r[3] - r[1] : r[2] - r[0];
  b.at({ x: (r[0] + r[2]) / 2, y, z: (r[1] + r[3]) / 2, ry: alongX ? 0 : -Math.PI / 2 }, () => {
    const h = W / 2;
    const l = L / 2;
    const n = Math.max(1, Math.round(L / 4));
    slab(b, 'grate', -l, l, -h + 0.02, h - 0.02, -D, { seg: 1.6 });
    b.quad('iron', { tint: 'ink', nu: 1, nv: 1, p: trios([-l, -D - 0.35, h, l, -D - 0.35, h, l, -D - 0.35, -h, -l, -D - 0.35, -h]) });
    b.wall({ at: [0, -D - 0.4, 0], size: [L, 0.4, W], surf: 'grate' });
    const every = o.lamps || 8;
    const mid = alongX ? (r[0] + r[2]) / 2 : (r[1] + r[3]) / 2;
    const gaps = (s) =>
      (o.gaps || [])
        .filter((g) => g.side === (alongX ? (s < 0 ? 'n' : 's') : s < 0 ? 'e' : 'w'))
        .map((g) => [g.at - mid - g.w / 2, g.at - mid + g.w / 2]);
    for (const s of [-1, 1])
      b.at({ z: s * h, ry: s > 0 ? Math.PI : 0 }, () => {
        // everything on a wall is measured in the wall's own direction, which runs backwards on one side
        const cut = gaps(s).map(([p, q]) => (s > 0 ? [-q, -p] : [p, q])).sort((p, q) => p[0] - q[0]); // prettier-ignore
        const spans = [];
        let from = -l;
        for (const [p, q] of [...cut, [l, l]]) {
          if (p - from > 0.05) spans.push([from, p]);
          from = q;
        }
        const clear = (x) => !cut.some(([p, q]) => x > p - 0.2 && x < q + 0.2);
        for (const [p, q] of spans)
          b.quad('hull', { tint: 0x8d8a80, seg: 1.6, p: trios([p, -D - 0.35, SKIN, q, -D - 0.35, SKIN, q, -0.02, SKIN, p, -0.02, SKIN]) });
        for (const [p, q] of spans)
          section(b, 'hull', [p, 0, 0], [q, 0, 0], pairs([-0.22, -0.02, 0.05, -0.02, 0.05, 0.1, 0.0, 0.15, -0.16, 0.15, -0.22, 0.1]), {
            tint: COLD[2],
            seg: 3,
            caps: true,
          });
        for (let i = 0; i <= n; i++)
          if (clear(-l + (L * i) / n))
            b.box('iron', {
              at: [Math.min(l - 0.08, Math.max(-l + 0.08, -l + (L * i) / n)), -D, 0.04],
              size: [0.14, D, 0.08],
              tint: 'slate',
              bevel: 0.01,
              skip: 'z- y- y+',
            });
        for (const [p, q] of spans) b.wall({ at: [(p + q) / 2, -D - 0.4, -0.2], size: [q - p + (cut.length ? 0 : 0.4), D + 0.4, 0.4] });
        const pipes =
          o.pipes === false
            ? []
            : s > 0
              ? [
                  [-0.5, 0.11, 'oxide'],
                  [-0.8, 0.07, 'cream'],
                ]
              : [
                  [-0.42, 0.06, 'bottle'],
                  [-1.7, 0.13, 'slate'],
                ];
        for (const [py, pr, t] of pipes) {
          for (const [p, q] of spans)
            b.tube('enamel', { path: trios([p, py, 0.12 + pr, q, py, 0.12 + pr]), r: pr, radial: b.detail ? 8 : 6, seg: 2.4, tint: t });
          for (let i = 0; i < n; i++)
            if (clear(-l + (L * (i + 0.5)) / n))
              b.lathe('iron', {
                at: [-l + (L * (i + 0.5)) / n - 0.04, py, 0.12 + pr],
                rot: [0, 0, -Math.PI / 2],
                tint: 'ink',
                seg: 8,
                profile: pairs([pr, 0, pr + 0.03, 0, pr + 0.03, 0.08, pr, 0.08]),
              });
        }
        if (s < 0) return;
        for (let i = 0; i < Math.max(1, Math.round(L / every)); i++) {
          const x = -l + ((i + 0.5) * L) / Math.max(1, Math.round(L / every)) + 0.6;
          if (!clear(x)) continue;
          b.box('iron', { at: [x, -1.32, 0.05], size: [0.34, 0.16, 0.1], tint: 'ink', bevel: 0.02, skip: 'z-' });
          b.glow('box', { at: [x, -1.285, 0.1], size: [0.26, 0.09, 0.03], tint: 0xffb56a, power: 5 });
          b.light({ at: [x, -1.24, 0.4], color: 0xffb56a, power: o.power ?? 3, range: 7, size: 0.2 });
        }
      });
    for (const s of [-1, 1])
      b.at({ x: s * l, ry: s > 0 ? -Math.PI / 2 : Math.PI / 2 }, () => {
        const end = alongX ? (s < 0 ? 'w' : 'e') : s < 0 ? 'n' : 's';
        if ((o.gaps || []).some((g) => g.side === end)) return;
        b.quad('hull', { tint: 0x8d8a80, seg: 1.6, p: trios([-h, -D - 0.35, SKIN, h, -D - 0.35, SKIN, h, -0.02, SKIN, -h, -0.02, SKIN]) });
        b.wall({ at: [0, -D - 0.4, -0.2], size: [W, D + 0.4, 0.4] });
        if (!(o.steps === undefined || o.steps === 'both' || (o.steps === 'lo') === s < 0) || o.steps === false) return;
        const m = Math.ceil(D / 0.38);
        const w = Math.min(1.5, W - 0.5);
        for (let i = 1; i < m; i++) {
          const top = -(D * i) / m;
          b.box('tread', { at: [0, top - 0.06, (i - 0.5) * 0.42], size: [w, 0.06, 0.46], bevel: 0.012 });
          b.box('brass', { at: [0, top - 0.05, i * 0.42 + 0.02], size: [w, 0.045, 0.02], bevel: 0.004 });
          b.wall({ at: [0, -D, (i - 0.5) * 0.42], size: [w, D + top - 0.24, 0.42], noBake: true });
        }
        // a little proud of the rim: feet coming up a slope this steep catch on anything level with it
        ramp(b, [0, -D, m * 0.42 + 0.08], [0, 0.07, -0.02], w, { surf: 'grate' });
        for (const e of [-1, 1])
          strut(b, 'enamel', [e * (w / 2 + 0.03), -D + 0.05, m * 0.42 - 0.2], [e * (w / 2 + 0.03), -0.12, 0.1], { w: 0.05, t: 0.3, tint: 'mustard' });
      });
    for (const x of o.planks || []) {
      b.box('tread', { at: [x - l, 0.12, 0], size: [1.4, 0.06, W + 0.7], bevel: 0.01, seg: 1.4 });
      for (const e of [-1, 1]) b.box('enamel', { at: [x - l + e * 0.68, 0.15, 0], size: [0.06, 0.12, W + 0.72], tint: 'mustard', bevel: 0.012 });
      b.wall({ at: [x - l, 0.06, 0], size: [1.4, 0.12, W + 0.7] });
    }
  });
}
/** Long vent with sloping louvres and warm breath inside: cover to the chest or over your head. at = floor in the middle, runs along local x. o:
 * len (12), h (1.45), w (2.2), glow (0.8), tint */
export function ventRidge(b, o) {
  const L = o.len || 12;
  const h = o.h || 1.45;
  const w = o.w || 2.2;
  const t = o.tint ?? COLD[1];
  const l = L / 2;
  const top = w * 0.27;
  b.at(place(o), () => {
    b.box('hull', { at: [0, -0.1, 0], size: [L, 0.38, w], tint: COLD[3], bevel: 0.05, skip: 'y-', seg: 2.4 });
    const n = Math.max(2, Math.round((h - 0.5) / 0.26));
    const lean = (w / 2 - 0.12 - top) / (h - 0.5);
    for (const s of [-1, 1]) {
      const z = (y) => s * (w / 2 - 0.12 - (y - 0.28) * lean);
      const P = trios([
        -l + 0.1,
        0.28,
        z(0.28) - s * 0.16,
        l - 0.1,
        0.28,
        z(0.28) - s * 0.16,
        l - 0.1,
        h - 0.2,
        z(h - 0.2) - s * 0.16,
        -l + 0.1,
        h - 0.2,
        z(h - 0.2) - s * 0.16,
      ]);
      b.glow('quad', { p: s > 0 ? P : [P[1], P[0], P[3], P[2]], nu: 1, nv: 1, tint: 0xff7a2e, power: o.glow ?? 0.8 });
      for (let i = 0; i < n; i++) {
        const y = 0.36 + ((h - 0.62) * (i + 0.4)) / n;
        strut(b, 'hull', [-l + 0.1, y, z(y) - s * 0.02], [l - 0.1, y, z(y) - s * 0.02], {
          w: 0.25,
          t: 0.03,
          up: [0, 0.72, s * 0.7],
          tint: t,
          seg: 3,
        });
      }
      const m = Math.max(1, Math.round(L / 3));
      for (let i = 0; i <= m; i++)
        strut(
          b,
          'hull',
          [-l + 0.12 + ((L - 0.24) * i) / m, 0.24, z(0.24) + s * 0.03],
          [-l + 0.12 + ((L - 0.24) * i) / m, h - 0.14, z(h - 0.14) + s * 0.03],
          { w: 0.16, t: 0.08, up: [0, 0, s], tint: COLD[2] },
        );
    }
    section(
      b,
      'hull',
      [-l - 0.06, h - 0.2, 0],
      [l + 0.06, h - 0.2, 0],
      pairs([-top - 0.16, 0, top + 0.16, 0, top + 0.18, 0.06, top * 0.7, 0.18, 0, 0.22, -top * 0.7, 0.18, -top - 0.18, 0.06]),
      { tint: t, smooth: true, caps: true, seg: 2.4 },
    );
    for (const s of [-1, 1])
      b.extrude('hull', {
        at: [s * (l - 0.025) - 0.04, 0, 0],
        ry: Math.PI / 2,
        shape: pairs([-w / 2 + 0.06, 0.2, w / 2 - 0.06, 0.2, top + 0.06, h - 0.18, -top - 0.06, h - 0.18]),
        d: 0.08,
        tint: COLD[2],
        bevel: 0.012,
      });
    for (const s of [-1, 1])
      b.light({
        at: [0, 0.8, s * (w / 2 + 0.3)],
        type: 'tube',
        to: [l * 0.8, 0.8, s * (w / 2 + 0.3)],
        color: 0xff7a2e,
        power: 1.2,
        range: 3.5,
        size: 0.4,
        noShadow: true,
      });
    b.wall({ at: [0, -0.1, 0], size: [L, 0.38, w] });
    b.wall({ at: [0, 0, 0], size: [L, h, w * 0.78] });
  });
}
/** Radiator: tall fins standing on edge, too close together to walk between. at = floor in the middle, fins stand across local x. o: w (12), h (7),
 * d (3), pitch (0.75), tint, hot (true: their feet glow) */
export function radiatorFins(b, o) {
  const w = o.w || 12;
  const h = o.h || 7;
  const d = o.d || 3;
  const n = Math.max(2, Math.round(w / (o.pitch || 0.75)));
  b.at(place(o), () => {
    b.box('hull', { at: [0, -0.1, 0], size: [w + 0.6, 0.7, d + 0.5], tint: COLD[2], bevel: 0.08, skip: 'y-', seg: 2.6 });
    for (let i = 0; i < n; i++) {
      const x = w * (-0.5 + (i + 0.5) / n);
      const q = 1 - 0.1 * ((i * 7) % 3);
      b.extrude('plate', {
        at: [x - 0.025, 0.55, 0],
        ry: Math.PI / 2,
        shape: pairs([-d / 2, 0, d / 2, 0, d / 2, (h - 1.2) * q, d / 2 - 0.5, (h - 0.55) * q, -d / 2 + 0.5, (h - 0.55) * q, -d / 2, (h - 1.2) * q]),
        d: 0.05,
        tint: o.tint ?? 0xe6e0d2,
        bevel: 0,
      });
    }
    for (const y of [0.32, 0.6].map((k) => 0.5 + h * k))
      for (const s of [-1, 1])
        b.tube('steel', { path: trios([-w / 2, y, s * (d / 2 - 0.35), w / 2, y, s * (d / 2 - 0.35)]), r: 0.07, radial: 7, seg: 3 });
    if (o.hot !== false) {
      for (const s of [-1, 1]) b.glow('box', { at: [0, 0.6, s * (d / 2 + 0.02)], size: [w, 0.05, 0.05], tint: 0xff6a2a, power: 2.2 });
      b.light({
        type: 'tube',
        at: [-w * 0.4, 0.9, d / 2 + 0.8],
        to: [w * 0.4, 0.9, d / 2 + 0.8],
        color: 0xff6a2a,
        power: 3,
        range: 7,
        size: 0.5,
        noShadow: true,
      });
    }
    b.wall({ at: [0, -0.1, 0], size: [w + 0.6, 0.7, d + 0.5] });
    b.wall({ at: [0, 0.6, 0], size: [w, h - 1, d], noNav: true });
  });
}
