// THE CHOIR, where the Note is made: ranks of cream and brass horns on walnut tiers, like a congregation that has turned round to see who came in.
import * as THREE from 'three';
import { STYLES, face, rail, sign, floorSign } from '../../kit.js';
import { isModel, mat, pairs, post, ramp, rect, section, slab, spaced, strut, tone, trios } from './common.js';
import { place } from './ironwork.js';

const hash = (n) => (((Math.sin(n * 127.1) * 43758.5453) % 1) + 1) % 1;
/** Thin brass edge round a curved step. */
const nosing = (b, r, y, arc, seg) =>
  b.lathe('brass', {
    at: [0, y, 0],
    arc,
    seg,
    crease: 0.9,
    profile: pairs([r - 0.004, -0.013, r + 0.012, -0.007, r + 0.012, 0.007, r - 0.004, 0.013]),
  });
const CREAM = 0xe9ddc0;
const MOUTH = 0x9a3325; // inside a horn, one third of the way down
const DARK = 0x2a0d0a; // and at the bottom

// ---- the style ------------------------------------------------------------------------------------------------------------------
/** A long nave. Room options read by this style: bay (11: distance between the cream ribs), aisle (5.8: width of the pale floor in the middle),
 * runner (2.2: width of the carpet; 0 none), dado (3.2: height of the walnut), tint (paint above it), lamp (26: hidden lamps that wash the walls;
 * 0 none), rise (0.16 of the width: height of the vault) */
STYLES.choir = {
  surf: 'stone',
  floor(b, r) {
    const long = r.d >= r.w;
    const cx = long ? (r.x[0] + r.x[1]) / 2 : (r.z[0] + r.z[1]) / 2;
    const half = (r.aisle ?? 5.8) / 2;
    const run = (r.runner ?? 2.2) / 2;
    const e0 = long ? r.x[0] : r.z[0];
    const [l0, l1] = long ? r.z : r.x;
    const lay = (m, a0, a1, o) => (long ? slab(b, m, a0, a1, l0, l1, r.y, o) : slab(b, m, l0, l1, a0, a1, r.y, o));
    const strip = [
      [e0, cx - half, 'parquet', { tint: 0xb89a7c, seg: 1.8 }],
      [cx - half, cx - half + 0.05, 'brass', { seg: 1.5 }],
      [cx - half + 0.05, cx - run - 0.04, 'terrazzo', { tint: 0xdcd2b8, seg: 0.9 }],
      [cx - run - 0.04, cx - run, 'brass', { seg: 1.5 }],
    ];
    for (const [a, c, m, o] of strip) {
      if (c - a < 0.01) continue;
      lay(m, a, c, o);
      lay(m, 2 * cx - c, 2 * cx - a, o);
    }
    if (run) lay('carpet', cx - run, cx + run, { tint: 0x7a1f1a, seg: 0.9, gloss: 0.3 });
    b.wall({ at: [(r.x[0] + r.x[1]) / 2, r.y - 0.4, (r.z[0] + r.z[1]) / 2], size: [r.w + 0.7, 0.4, r.d + 0.7], surf: 'stone' });
  },
  wall(b, w, { room }) {
    const D = Math.min(room.dado ?? 3.2, w.h);
    const paint = room.tint || 0x24403a;
    for (const s of w.segs) {
      const lay = (m, y0, y1, o) => {
        const a = Math.max(s.y0, y0);
        const c = Math.min(s.y1, y1);
        if (c - a > 0.01) face(b, m, s.x0, s.x1, a, c, o);
      };
      lay('walnut', 0, D, { seg: 1.2, tint: 0xe8c8a4 });
      lay('panel', D, w.h, { seg: 1.8, tint: paint, gloss: 0.7 });
    }
    rail(b, 'walnut', w, 0, pairs([0.06, 0, 0.06, 0.2, 0.03, 0.24, 0, 0.26]), { tint: 'ink', crease: 1 });
    if (D >= w.h) return;
    rail(b, 'walnut', w, D - 0.1, pairs([0, 0, 0.05, 0.02, 0.12, 0.12, 0.12, 0.18, 0, 0.2]), { crease: 1 });
    rail(b, 'brass', w, D + 0.1, pairs([0, 0, 0.03, 0.006, 0.03, 0.03, 0, 0.036]), { crease: 1 });
    // thin cream fins, close together, that stop the room from answering back
    for (const s of w.full)
      for (const [x] of spaced([s.x0 + 0.7, 0, 0], [s.x1 - 0.7, 0, 0], 1.4))
        section(b, 'enamel', [x, D + 0.14, 0.13], [x, w.h - 0.05, 0.13], rect(0.07, 0.26), { tint: 0xcfc3a4, seg: 2.2, skip: [0] });
  },
  ceiling(b, r) {
    const alongZ = r.d >= r.w;
    const L = alongZ ? r.d : r.w;
    const h = (alongZ ? r.w : r.d) / 2;
    const up = (r.rise ?? 0.16) * h * 2;
    const y0 = r.h - up;
    b.wall({ at: [(r.x[0] + r.x[1]) / 2, r.y + r.h, (r.z[0] + r.z[1]) / 2], size: [r.w + 0.7, 0.3, r.d + 0.7], noNav: true });
    b.at({ x: alongZ ? (r.x[0] + r.x[1]) / 2 : r.x[0], y: r.y, z: alongZ ? r.z[0] : (r.z[0] + r.z[1]) / 2, ry: alongZ ? -Math.PI / 2 : 0 }, () => {
      const n = b.detail ? 10 : 6;
      const P = [];
      for (let i = 0; i <= n; i++) P.push([-h + (2 * h * i) / n, y0 + up * Math.sin((Math.PI * i) / n)]);
      for (let i = 0; i < n; i++) {
        const [p, q] = [P[i], P[i + 1]];
        b.quad('panel', { tint: r.tint || 0x24403a, seg: 2.2, gloss: 0.7, p: trios([0, p[1], p[0], L, p[1], p[0], L, q[1], q[0], 0, q[1], q[0]]) });
      }
      const m = Math.max(1, Math.round(L / (r.bay || 11)));
      for (let i = 1; i < m; i++) {
        const x = (L * i) / m;
        const ring = [[-h, 0], ...P, [h, 0]];
        for (let k = 0; k + 1 < ring.length; k++) {
          const [p, q] = [ring[k], ring[k + 1]];
          const e = Math.hypot(q[0] - p[0], q[1] - p[1]);
          const nrm = [0, -(q[0] - p[0]) / e, (q[1] - p[1]) / e]; // into the room
          section(b, 'enamel', [x, p[1], p[0]], [x, q[1], q[0]], pairs([-0.24, 0, 0.24, 0, 0.17, 0.42, -0.17, 0.42]), {
            tint: CREAM,
            up: nrm,
            seg: 1.8,
            skip: [0],
          });
        }
      }
    });
  },
  /** Hidden lamps on top of the walnut, washing the fins and the vault from below. */
  lamps(b, r) {
    const long = r.d >= r.w;
    const D = Math.min(r.dado ?? 3.2, r.h);
    if (D >= r.h || r.lamp === 0) return;
    const [a0, a1] = long ? r.z : r.x;
    const n = Math.max(1, Math.round((a1 - a0) / (r.bay || 11)));
    const power = r.lamp ?? 26;
    const wash = (x, z, dx, dz, p) =>
      b.light({
        type: 'spot',
        at: [x + dx * 0.75, r.y + D + 0.3, z + dz * 0.75],
        dir: [-dx * 0.16, 1, -dz * 0.16],
        angle: 1.0,
        soft: 0.8,
        color: 0xffc48c,
        power: p,
        range: r.h * 1.1,
        size: 0.7,
      });
    for (let i = 0; i < n; i++) {
      const u = a0 + ((a1 - a0) * (i + 0.5)) / n;
      for (const s of [0, 1]) {
        const d = s ? -1 : 1;
        if (long) wash(r.x[s], u, d, 0, power);
        else wash(u, r.z[s], 0, d, power);
      }
    }
    // the two ends
    const c = long ? (r.x[0] + r.x[1]) / 2 : (r.z[0] + r.z[1]) / 2;
    for (const s of [0, 1]) for (const e of [-0.28, 0.28]) {
      const w = c + e * (long ? r.w : r.d);
      if (long) wash(w, r.z[s], 0, s ? -1 : 1, power * 0.8);
      else wash(r.x[s], w, s ? -1 : 1, 0, power * 0.8);
    } // prettier-ignore
  },
};

// ---- one horn ---------------------------------------------------------------------------------------------------------------------
const FLARE = (t) => 0.13 + 0.87 * t ** 2.7;
/** How finely a horn of mouth radius r is cut: segments round, then where along its length the rings are, outside and inside. half: which half of
 * its outside to build, or undefined for all of it (the big ones always have all of it). */
function cut(b, r, half) {
  const k = b.detail ? 1 : 0.75;
  const [seg, out, ins] =
    r < 0.07
      ? [7, [0.3, 1], [1, 0.55, 0]]
      : r < 0.2
        ? [r < 0.12 ? 8 : 11, [0, 0.72, 1], [1, 0.62, 0]]
        : r < 0.5
          ? [13, [0, 0.55, 0.85, 1], [1, 0.86, 0.6, 0]]
          : r < 1.2
            ? [19, [0, 0.45, 0.7, 0.87, 1], [1, 0.9, 0.74, 0.5, 0]]
            : [28, [0, 0.35, 0.6, 0.76, 0.89, 1], [1, 0.92, 0.8, 0.64, 0.42, 0]];
  return { seg: Math.max(6, Math.round(seg * k)), out, ins, arc: half === undefined || r > 1.2 ? undefined : [half, half + Math.PI] };
}
/** Both. One resonator, its mouth at the origin facing +z. o: r (0.5: radius of the mouth), len (1.35 r), kind ('cream' | 'brass'), half (build only
 * one half of the outside, which saves a third: the angle in the plane of the mouth of the side people can see, 0 = +x, 1.57 = up; default all of
 * it), neck (true: a pipe that bends down behind it; how far, in metres) */
export function horn(b, o = {}) {
  const r = o.r || 0.5;
  const D = o.len || r * 1.35;
  const c = cut(b, r, o.half);
  const brass = o.kind === 'brass';
  const t = r < 0.2 ? 0.006 : 0.02 * Math.sqrt(r);
  const rot = [Math.PI / 2, 0, 0];
  const at = (k, e) => [r * FLARE(k) + e, -D * (1 - k)];
  const cream = tone(b, CREAM);
  b.lathe(brass ? 'brass' : 'enamel', {
    rot,
    tint: brass ? undefined : cream,
    seg: c.arc ? Math.ceil(c.seg / 2) + 1 : c.seg,
    arc: c.arc,
    crease: 1.2,
    profile: c.out.map((k) => at(k, t)),
  });
  if (r >= 0.2)
    b.lathe('brass', {
      rot,
      seg: c.seg,
      crease: 1.2,
      profile:
        r < 0.5
          ? [
              [r + t * 1.4, 0],
              [r, t * 1.2],
            ]
          : [
              [r + t, -t * 0.2],
              [r + t * 1.5, t],
              [r - t * 0.2, t],
            ],
    });
  const I = c.ins.map((k) => at(k, 0));
  const lip = r < 0.2 ? 2 : 3;
  b.lathe(brass ? 'brass' : 'enamel', { rot, tint: brass ? undefined : cream, seg: c.seg, crease: 1.2, profile: I.slice(0, lip) });
  b.lathe('enamel', {
    rot,
    tint: tone(b, brass ? 0x5a3a18 : MOUTH),
    gloss: 0.8,
    seg: c.seg,
    crease: 1.2,
    profile: I.slice(lip - 1, r < 0.2 ? lip + 1 : I.length - 1),
  });
  if (r >= 0.2) b.lathe('enamel', { rot, tint: DARK, gloss: 0.4, seg: c.seg, crease: 1.2, profile: [I[I.length - 2], I[I.length - 1], [0, -D]] });
  const drop = o.neck === true ? r * 1.4 : o.neck;
  if (drop) {
    const q = r * 0.15;
    b.tube(brass ? 'brass' : 'enamel', {
      path: trios([0, 0, -D + 0.02, 0, 0, -D - r * 0.55, 0, -drop, -D - r * 0.55]),
      r: q,
      radial: r > 1 ? 12 : r > 0.5 ? 8 : 6,
      bend: r * 0.5,
      seg: 1.6,
      tint: brass ? undefined : cream,
    });
    b.lathe('brass', {
      at: [0, 0, -D - q * 0.2],
      rot,
      seg: r > 1 ? 12 : 8,
      crease: 0.6,
      profile:
        r > 0.5
          ? pairs([q * 1.02, -q * 0.5, q * 1.5, -q * 0.3, q * 1.5, q * 0.3, q * 1.02, q * 0.5])
          : pairs([q * 1.02, -q * 0.5, q * 1.6, 0, q * 1.02, q * 0.5]),
    });
  }
}

// ---- ranks ------------------------------------------------------------------------------------------------------------------------
/** The rows of a stand, front to back: r mouth radius, d depth of the step, h how far it steps up. */
export const RANKS = [
  { r: 0.055, d: 0.42, h: 0.62 },
  { r: 0.09, d: 0.46, h: 0.2 },
  { r: 0.145, d: 0.6, h: 0.26 },
  { r: 0.23, d: 0.8, h: 0.36 },
  { r: 0.36, d: 1.05, h: 0.5 },
  { r: 0.56, d: 1.45, h: 0.72 },
  { r: 0.9, d: 2.1, h: 1.05 },
  { r: 1.45, d: 3.0, h: 1.65 },
];
/** Depth of a stand with these rows, and the height of its last step. */
export const ranksSize = (rows = RANKS) => ({ depth: rows.reduce((s, q) => s + q.d, 0) + 0.12, top: rows.reduce((s, q) => s + q.h, 0) });
/**
 * A stand of horns: walnut steps going up and back, eight rows from finger size to 2.9 m across. at = floor in the middle of its front edge,
 * facing +z.
 * o: len (8.4), rows (RANKS, or a few of them: RANKS.slice(0, 5) is 3.3 m deep and 2 m high), turn (0.4: radians they all look aside, toward
 * whoever comes in; under 0.15 their outsides are built all round, which costs more), lamps (3.2 between footlights; 0 none), power (7), brass
 * (0.16: share of brass ones), seed, hush (0: share left out)
 * Returns the throats [x, y, z, nx, ny, nz, r] in the world: keep them for ChoirTone.
 */
export function choirTiers(b, o = {}) {
  const len = o.len || 8.4;
  const rows = o.rows || RANKS;
  const seed = o.seed || 1;
  const turn = o.turn ?? 0.4;
  const throats = [];
  const [sa, ca] = [Math.sin(o.ry || 0), Math.cos(o.ry || 0)];
  const at = o.at || [0, 0, 0];
  b.at(place(o), () => {
    let z = -0.12;
    let y = 0;
    const steps = [[-0.12, 0]];
    rows.forEach((q, i) => {
      y += q.h;
      steps.push([z, y], [z - q.d, y]);
      const wood = { tint: i ? 0xd8b48c : 0xe8c8a4 };
      b.quad('walnut', { ...wood, seg: 1, p: trios([-len / 2, y - q.h, z, len / 2, y - q.h, z, len / 2, y - 0.03, z, -len / 2, y - 0.03, z]) });
      b.box('brass', { at: [0, y - 0.03, z - 0.02], size: [len, 0.034, 0.07], bevel: 0.008, skip: 'z- y-' });
      b.quad('carpet', {
        tint: 0x5c1a16,
        seg: 1,
        gloss: 0.3,
        p: trios([-len / 2, y, z - 0.05, len / 2, y, z - 0.05, len / 2, y, z - q.d, -len / 2, y, z - q.d]),
      });
      const pitch = q.r * (q.r < 0.1 ? 2.9 : 2.34);
      const n = Math.max(1, Math.floor((len - q.r * 0.6) / pitch));
      for (let k = 0; k < n; k++) {
        const u = hash(seed * 31 + i * 97 + k * 7.3);
        const v = hash(seed * 17 + i * 13 + k * 3.1 + 5);
        if (hash(seed + i * 5.1 + k * 11.7) < (o.hush || 0)) continue;
        const r = q.r * (0.9 + 0.16 * u);
        const x = -len / 2 + ((k + 0.5) * len) / n + (i % 2 ? 0.12 : -0.12) * q.r;
        const D = r * 1.35;
        const zz = z - (q.r < 0.2 ? q.d * 0.42 : Math.min(q.d * 0.3, q.r * 0.5)) - v * q.r * 0.15;
        const yy = y + r * (q.r < 0.2 ? 1.02 : 1.12);
        const tilt = Math.atan2(yy - 1.7, -zz + 2.9); // each one looks at your face
        const yaw = turn + (v - 0.5) * 0.22;
        // whoever comes in sees only mouths; the outside is seen from the other end, looking back, so that half of it is built
        const half = Math.abs(turn) < 0.15 ? undefined : Math.atan2(1.7 - yy, turn > 0 ? -5 : 5);
        b.at({ x, y: yy, z: zz, ry: yaw, rx: tilt }, () =>
          horn(b, { r, kind: (u * 7.1) % 1 < (o.brass ?? 0.16) ? 'brass' : 'cream', half, neck: q.r >= 0.3 ? yy - y + 0.1 : 0 }),
        );
        if (q.r >= 0.3) {
          // its stand is upright and the horn is not: it holds the narrow part, and ends just under it whatever the tilt
          const top = r * (0.765 + 0.55 * tilt);
          b.at({ x, y, z: zz, ry: yaw }, () =>
            b.lathe('iron', {
              at: [0, 0, -D * 0.6],
              tint: 'ink',
              seg: q.r > 0.5 ? 8 : 6,
              crease: 0.5,
              profile: pairs([r * 0.4, 0, r * 0.1, r * 0.18, r * 0.08, top - r * 0.14, r * 0.14, top]),
            }),
          );
        }
        // the throat, for the light that runs through them
        const c = Math.cos(tilt);
        const n3 = [Math.sin(yaw) * c, -Math.sin(tilt), Math.cos(yaw) * c];
        const w = (p, f) => [p[0] * ca + p[2] * sa + (f ? at[0] : 0), p[1] + (f ? at[1] : 0), -p[0] * sa + p[2] * ca + (f ? at[2] : 0)];
        throats.push([...w([x - n3[0] * D * 0.5, yy - n3[1] * D * 0.5, zz - n3[2] * D * 0.5], true), ...w(n3, false), r * 0.3]);
      }
      b.wall({ at: [0, 0, z - q.d / 2], size: [len, y + q.r * 1.3, q.d], noBake: true, noNav: true, surf: 'wood' });
      b.wall({ at: [0, 0, z - q.d / 2 - 0.05], size: [len, y - 0.2, q.d], ghost: true, noNav: true, shot: false });
      z -= q.d;
    });
    // stepped cheeks at both ends, standing a little proud of the steps like the string of a staircase
    const S = [...steps.slice(1).map(([p, q]) => [p + 0.025, q + 0.025]), [z + 0.025, 0], [-0.095, 0]];
    for (const s of [-1, 1])
      b.at({ x: s * (len / 2 + 0.03) + 0.03, ry: -Math.PI / 2 }, () => {
        b.extrude('walnut', { shape: S, d: 0.06, at: [0, 0, 0], bevel: 0.01, tint: 0xe8c8a4 });
      });
    // a low front with the footlights behind its lip
    b.box('walnut', { at: [0, 0, -0.06], size: [len + 0.12, 0.5, 0.1], bevel: 0.016, tint: 0xe8c8a4 });
    b.box('brass', { at: [0, 0.5, -0.055], size: [len + 0.12, 0.03, 0.13], bevel: 0.01 });
    const g = o.lamps ?? 3.2;
    if (!g) return;
    for (const [x] of spaced([-len / 2 + g * 0.35, 0, 0], [len / 2 - g * 0.35, 0, 0], g)) {
      b.lathe('brass', {
        at: [x, 0.53, -0.03],
        rot: [0.5, 0, 0],
        arc: [-1.7, 1.7],
        seg: 9,
        crease: 0.9,
        profile: pairs([0.1, 0, 0.12, 0.05, 0.1, 0.13, 0.04, 0.17]),
      });
      b.glow('sphere', { at: [x, 0.62, -0.09], r: 0.035, tint: 0xffd3a0, power: 14, seg: 8, rings: 5 });
      b.light({
        type: 'spot',
        at: [x, 0.72, 0.02],
        dir: [0, 0.62, -1],
        angle: 1.15,
        soft: 0.7,
        color: 0xffcf98,
        power: o.power ?? 7,
        range: 13,
        size: 0.25,
      });
    }
  });
  return throats;
}
/** The great one: 6 m across the mouth, on a walnut dais, with lamps going down its throat until you cannot see them. at = floor under the mouth,
 * facing +z. o: r (3), y (height of its middle, r + 0.75), power (60), text */
export function greatHorn(b, o = {}) {
  const r = o.r || 3;
  const y = o.y || r + 0.75;
  const D = r * 1.9;
  const seg = b.detail ? 48 : 30;
  const rot = [Math.PI / 2, 0, 0];
  const at = (k, e) => [r * FLARE(k) + e, -D * (1 - k)];
  const K = [0, 0.3, 0.5, 0.64, 0.75, 0.84, 0.91, 0.96, 1];
  b.at(place(o), () => {
    b.at({ y }, () => {
      b.lathe('enamel', { rot, tint: CREAM, seg, crease: 1.2, profile: K.map((k) => at(k, 0.06)) });
      b.torus('brass', { at: [0, 0, 0.02], rot, R: r + 0.05, r: 0.085, seg, tubeSeg: 9 });
      const I = [...K].reverse().map((k) => at(k, 0));
      b.lathe('enamel', { rot, tint: CREAM, seg, crease: 1.2, profile: I.slice(0, 4) });
      b.lathe('brass', { rot, seg, crease: 1.2, profile: pairs([...at(0.78, -0.012), ...at(0.75, -0.012), ...at(0.72, -0.012)]) });
      b.lathe('enamel', { rot, tint: MOUTH, seg, crease: 1.2, profile: I.slice(3, 7) });
      b.lathe('enamel', { rot, tint: DARK, seg, crease: 1.2, profile: I.slice(6) });
      // ribs on the outside and gold lines on the inside, like a flower
      const n = b.detail ? 16 : 10;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const line = [0.42, 0.6, 0.76, 0.88, 0.97].map((k) => at(k, -0.012));
        for (let k = 0; k + 1 < line.length; k++) {
          const [p, q] = [line[k], line[k + 1]];
          const w = (s) => 0.012 + s[0] * 0.013;
          const [ca, sa] = [Math.cos(a), Math.sin(a)];
          const pt = (s, e) => [ca * s[0] - sa * e * w(s), sa * s[0] + ca * e * w(s), s[1]];
          b.quad('brass', { nu: 1, nv: 1, p: [pt(p, 1), pt(p, -1), pt(q, -1), pt(q, 1)] });
        }
      }
      for (let i = 0; i < 7; i++) {
        const k = 0.62 * 0.72 ** i;
        const [q, z] = at(k, 0);
        b.glow('torus', {
          at: [0, 0, z],
          rot,
          R: q * 0.96,
          r: 0.02 + 0.012 * k,
          tint: i ? 0xff9a4a : 0xffc88a,
          power: 5 - i * 0.4,
          seg: 28,
          tubeSeg: 5,
        });
      }
      b.light({ at: [0, 0, -D * 0.34], color: 0xff9a52, power: (o.power ?? 60) * 0.2, range: 7, size: 0.5, noShadow: true });
      b.light({
        type: 'spot',
        at: [0, 0, -0.3],
        dir: [0, -0.16, 1],
        angle: 1.1,
        soft: 0.6,
        color: 0xffb070,
        power: o.power ?? 60,
        range: 26,
        size: 1.2,
      });
      b.tube('enamel', { path: trios([0, 0, -D + 0.05, 0, 0, -D - 1.4, 0, 6, -D - 1.4]), r: r * 0.15, radial: 16, bend: 1.1, seg: 1.5, tint: CREAM });
      b.lathe('brass', {
        at: [0, 0, -D - 0.1],
        rot,
        seg: 20,
        crease: 0.6,
        profile: pairs([r * 0.152, -0.3, r * 0.2, -0.24, r * 0.2, 0.14, r * 0.152, 0.2]),
      });
    });
    // the dais: three steps, rounded at the front
    for (let i = 0; i < 3; i++) {
      const q = r + 1.5 - i * 0.42;
      b.lathe('walnut', {
        at: [0, i * 0.2, -0.6],
        arc: [-Math.PI / 2, Math.PI / 2],
        seg: 24,
        crease: 0.4,
        tint: 0xe8c8a4,
        profile: pairs([q, 0, q, 0.17, q - 0.02, 0.2, 0, 0.2]),
      });
      b.at({ z: -0.6 }, () => nosing(b, q, i * 0.2 + 0.184, [-Math.PI / 2, Math.PI / 2], 24));
    }
    b._solidCyl(0, 0, -0.6, r + 0.66, 0.6, { surf: 'wood' });
    for (const e of [-0.9, -0.45, 0, 0.45, 0.9])
      ramp(b, [Math.sin(e) * (r + 1.95), 0, Math.cos(e) * (r + 1.95) - 0.6], [Math.sin(e) * (r + 0.6), 0.6, Math.cos(e) * (r + 0.6) - 0.6], 1.9, {
        surf: 'wood',
      });
    for (const s of [-1, 1]) {
      const [q, z] = at(0.72, 0.06);
      strut(b, 'iron', [s * 0.5, 0.6, z - 0.2], [s * q * 0.66, y - q * 0.75, z], { w: 0.2, t: 0.12, tint: 'ink' });
      post(b, 'iron', [s * 0.4, 0, -D + 0.8], [s * 0.2, y - r * 0.17, -D + 0.8], { w: 0.16, t: 0.16, tint: 'ink' });
    }
    sign(b, o.text || 'THE NOTE', { at: [0, 0.23, r + 0.075], h: 0.14, w: 0.8, style: 'plate' });
    b.wall({ at: [0, 0.6, -1.4], size: [r * 2, y + r - 0.6, 0.9], noBake: true, noNav: true });
    b.wall({ at: [0, 0, -D * 0.75], size: [2.4, y + 1, D * 0.6], noBake: true, noNav: true });
  });
}

// ---- where to stand ------------------------------------------------------------------------------------------------------------------
/** The place in a pier that is out of the sound: inside(o)(x, z) says whether a point is in the niche of choirPier(b, o). */
export function nicheOf(o) {
  const [sa, ca] = [Math.sin(o.ry || 0), Math.cos(o.ry || 0)];
  const w = (o.w || 2.6) / 2 - 0.3;
  return (x, z) => {
    const [dx, dz] = [x - o.at[0], z - o.at[2]];
    const [u, v] = [dx * ca - dz * sa, dx * sa + dz * ca];
    return Math.abs(u) < w && v < 0.05 && v > -1.9;
  };
}
/** Pier between two stands of horns: a niche lined with buttoned leather at the bottom, a sheaf of cream pipes above. at = floor in the middle of
 * its front, facing +z. o: w (2.6), depth (9), h (13), text (false: none), lamp (5) */
export function choirPier(b, o = {}) {
  const w = o.w || 2.6;
  const D = o.depth || 9;
  const H = o.h || 13;
  const iw = w - 0.5; // inside of the niche
  const ih = 2.3;
  const id = 1.7;
  const top = 3.1;
  const wood = { tint: 0xe8c8a4 };
  const iu = iw / 2 - 0.012; // the leather stands clear of the wood
  b.at(place(o), () => {
    for (const s of [-1, 1]) {
      b.box('walnut', { at: [s * (iw / 2 + 0.125), 0, -id / 2 - 0.05], size: [0.25, top - 0.2, id + 0.1], bevel: 0.03, ...wood });
      b.box('brass', { at: [s * (iw / 2 + 0.125), 0.95, 0.004], size: [0.16, 0.5, 0.012], bevel: 0.005 });
      b.quad('tufted', {
        tint: 0x8a2a20,
        seg: 0.6,
        p:
          s < 0
            ? trios([-iu, 0.1, -0.05, -iu, 0.1, -id, -iu, ih, -id, -iu, ih, -0.05])
            : trios([iu, 0.1, -id, iu, 0.1, -0.05, iu, ih, -0.05, iu, ih, -id]),
      });
    }
    b.box('walnut', { at: [0, 0, -id - 0.1], size: [w, top - 0.2, 0.2], bevel: 0.02, ...wood });
    b.quad('tufted', {
      tint: 0x8a2a20,
      seg: 0.6,
      p: trios([-iu, 0.1, -id + 0.012, iu, 0.1, -id + 0.012, iu, ih, -id + 0.012, -iu, ih, -id + 0.012]),
    });
    b.box('walnut', { at: [0, ih, -id / 2 - 0.05], size: [iw + 0.02, top - ih - 0.2, id + 0.06], bevel: 0.02, ...wood });
    b.box('walnut', { at: [0, top - 0.2, -id / 2 - 0.1], size: [w + 0.2, 0.2, id + 0.4], bevel: 0.05, ...wood });
    b.box('brass', { at: [0, top - 0.25, 0.02], size: [w + 0.06, 0.05, 0.04], bevel: 0.01 });
    slab(b, 'rubber', -iw / 2, iw / 2, -id, 0.1, 0.012, { tint: 'ink', seg: 0.8 });
    floorSign(b, 'FEET HERE', { at: [0, 0.018, -0.75], h: 0.2, w: 0.9, style: 'paint', fg: '#d9cfae' });
    // the lamp is a different colour from everything else in the room, because this is the place to be
    b.glow('box', { at: [0, ih - 0.035, -0.8], size: [0.5, 0.03, 0.16], tint: 0xbfeedd, power: 7 });
    b.light({ at: [0, ih - 0.35, -0.7], color: 0xbfeedd, power: o.lamp ?? 5, range: 6, size: 0.4 });
    if (o.text !== false) sign(b, o.text || 'STAND HERE.\nIT IS LOUD.', { at: [0, ih + 0.09, 0.0], h: 0.4, w: 1.35, style: 'plate' });
    // what is behind and above: a case that steps back, and the pipes standing on it
    b.box('walnut', { at: [0, 0, -id - 0.2 - (D - id - 0.2) / 2], size: [w, 4.2, D - id - 0.2], bevel: 0.04, skip: 'y-', seg: 1.6, ...wood });
    b.box('walnut', { at: [0, 4.2, -D * 0.62], size: [w, 1.6, D * 0.76 - 0.1], bevel: 0.04, skip: 'y-', seg: 1.6, ...wood });
    const n = 7;
    for (let i = 0; i < n; i++) {
      const u = i - 3;
      const r = 0.155;
      const x = (u * (w - 0.42)) / (n - 1);
      const z = -id * 0.62 - Math.abs(u) * 0.12;
      const h = H - top - Math.abs(u) * 0.9;
      b.lathe('enamel', { at: [x, top, z], tint: CREAM, seg: b.detail ? 10 : 7, vseg: 1.6, crease: 0.5, profile: pairs([0.05, 0, r, 0.34, r, h]) });
      b.lathe('brass', {
        at: [x, top + h - 0.02, z],
        seg: b.detail ? 10 : 7,
        crease: 0.6,
        profile: pairs([r, 0, r + 0.02, 0.01, r + 0.02, 0.08, r - 0.02, 0.09, r - 0.03, -0.3]),
      });
      b.box('iron', { at: [x, top + 0.42, z + r - 0.03], size: [0.17, 0.1, 0.05], tint: 'soot', bevel: 0.012 });
    }
    b.box('brass', { at: [0, top + 2.3, -id * 0.62 - 0.02], size: [w - 0.1, 0.07, 0.06], bevel: 0.012 });
    for (const s of [-1, 1]) b.wall({ at: [s * (iw / 2 + 0.125), 0, -id / 2 - 0.05], size: [0.25, top, id + 0.1], surf: 'wood' });
    b.wall({ at: [0, 0, -id - 0.1 - (D - id) / 2], size: [w, 5.6, D - id + 0.1], surf: 'wood' });
    b.wall({ at: [0, ih, -id / 2], size: [w, top - ih, id], noNav: true, surf: 'wood' });
  });
}

// ---- in the aisle ----------------------------------------------------------------------------------------------------------------------
/** Where the conductor would stand: a round podium up four steps, a brass rail on the far side, a desk with the score. at = floor in the middle,
 * the steps are toward +z. o: r (1.7), text */
export function conductorStand(b, o = {}) {
  const r = o.r || 1.7;
  const n = 4;
  const h = 0.2;
  b.at(place(o), () => {
    for (let i = 0; i < n; i++) {
      const q = r + (n - 1 - i) * 0.34;
      const arc = i === n - 1 ? [0, Math.PI * 2] : [-1.05, 1.05];
      b.lathe('walnut', {
        at: [0, i === n - 1 ? 0 : i * h, 0],
        arc,
        seg: i === n - 1 ? 30 : 12,
        crease: 0.4,
        tint: 0xe8c8a4,
        vseg: 0.8,
        profile:
          i === n - 1 ? pairs([r, 0, r, n * h - 0.03, r - 0.02, n * h, 0, n * h]) : pairs([q, i ? -h : 0, q, h - 0.03, q - 0.02, h, r - 0.1, h]),
      });
      nosing(b, q, (i + 1) * h - 0.016, arc, i === n - 1 ? 30 : 12);
    }
    b._solidCyl(0, 0, 0, r, n * h, { surf: 'wood' });
    const foot = r + (n - 1) * 0.34 + 0.3;
    for (const e of [-0.7, 0, 0.7])
      ramp(b, [Math.sin(e) * foot, 0, Math.cos(e) * foot], [Math.sin(e) * (r - 0.1), n * h, Math.cos(e) * (r - 0.1)], r * 0.9, { surf: 'wood' });
    b.at({ y: n * h }, () => {
      b.lathe('carpet', { seg: 26, profile: pairs([r - 0.16, 0, r - 0.17, 0.012, 0, 0.012]), tint: 0x7a1f1a });
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI - 1.75 + (3.5 * i) / 8;
        pts.push([Math.sin(a) * (r - 0.09), 1.0, Math.cos(a) * (r - 0.09)]);
        if (i % 2 === 0)
          b.lathe('brass', {
            at: [pts[i][0], 0, pts[i][2]],
            seg: 8,
            crease: 0.6,
            vseg: 0.6,
            profile: pairs([0.05, 0, 0.05, 0.02, 0.016, 0.05, 0.016, 0.98]),
          });
      }
      b.tube('brass', { path: pts, r: 0.026, radial: 7, bend: 0.3 });
      // the desk and what is on it
      b.lathe('brass', { at: [0, 0, -r * 0.42], seg: 10, crease: 0.6, vseg: 0.5, profile: pairs([0.2, 0, 0.2, 0.025, 0.03, 0.08, 0.022, 1.02]) });
      b.at({ y: 1.05, z: -r * 0.42, rx: 0.5 }, () => {
        b.box('walnut', { at: [0, -0.012, 0], size: [0.78, 0.022, 0.5], bevel: 0.006 });
        b.box('brass', { at: [0, 0.008, 0.24], size: [0.78, 0.03, 0.02], bevel: 0.005 });
        for (const s of [-1, 1])
          b.at({ x: s * 0.17, y: 0.012, rz: s * 0.05 }, () => b.box('cloth', { size: [0.33, 0.006, 0.42], tint: 'cream', bevel: 0 }));
        sign(b, o.text || 'ONE NOTE.\nAS BEFORE.', { at: [0.17, 0.0295, 0.13], rot: [-Math.PI / 2, 0, 0], h: 0.2, w: 0.27, style: 'note' });
        b.lathe('walnut', {
          at: [-0.32, 0.03, 0.17],
          rot: [0, 0, -Math.PI / 2],
          seg: 6,
          profile: pairs([0, 0, 0.014, 0.01, 0.012, 0.05, 0.004, 0.07, 0.002, 0.36, 0, 0.36]),
        });
      });
      b.light({ type: 'spot', at: [0, 1.9, -r * 0.3], dir: [0, -1, -0.12], angle: 0.8, soft: 0.6, color: 0xffd9a0, power: 5, range: 4, size: 0.1 });
    });
  });
}
/** Pair of brass rails let into the floor for the tuning trolley. p, q = its ends [x, y, z]. o: gauge (0.9) */
export function tuningRail(b, p, q, o = {}) {
  const g = (o.gauge || 0.9) / 2;
  const L = Math.hypot(q[0] - p[0], q[2] - p[2]);
  b.at({ x: p[0], y: p[1], z: p[2], ry: Math.atan2(q[0] - p[0], q[2] - p[2]) }, () => {
    for (const s of [-1, 1])
      section(b, 'brass', [s * g, 0, 0], [s * g, 0, L], pairs([-0.03, -0.01, 0.03, -0.01, 0.022, 0.016, -0.022, 0.016]), { skip: [0], seg: 2 });
    for (const z of [0, L]) b.box('enamel', { at: [0, 0, z], size: [g * 2 + 0.26, 0.16, 0.12], tint: 'mustard', bevel: 0.02, solid: true });
    for (const z of [0, L])
      for (const s of [-1, 1])
        b.lathe('rubber', {
          at: [s * g, 0.1, z + (z ? -0.06 : 0.06)],
          rot: [z ? -Math.PI / 2 : Math.PI / 2, 0, 0],
          tint: 'soot',
          seg: 8,
          profile: pairs([0.05, 0, 0.05, 0.05, 0.02, 0.07, 0, 0.07]),
        });
  });
}
/** Both. The tuner's trolley: a deck on four flanged wheels, a ladder to a high seat, a rack of forks and a mallet. Origin on the floor in the
 * middle, runs along z. Chest-high cover. o: solid (true; static only) */
export function tuningTrolley(b, o = {}) {
  const T = (t) => tone(b, t);
  b.at(isModel(b) ? {} : place(o), () => {
    for (const x of [-0.45, 0.45])
      for (const z of [-0.6, 0.6])
        b.lathe('iron', {
          at: [x, 0.14, z],
          rot: [0, 0, Math.PI / 2],
          tint: T('soot'),
          seg: 14,
          crease: 0.4,
          profile: pairs([0, -0.03, 0.12, -0.03, 0.12, 0.012, 0.15, 0.016, 0.15, 0.03, 0, 0.03]),
        });
    b.box('enamel', { at: [0, 0.22, 0], size: [1.16, 0.12, 1.8], tint: T('bottle'), bevel: 0.02 });
    b.box('walnut', { at: [0, 0.34, 0], size: [1.06, 0.03, 1.7], bevel: 0.008 });
    // cabinet of forks, open at both sides, chest high
    b.box('walnut', { at: [0, 0.37, -0.5], size: [0.98, 0.1, 0.5], bevel: 0.012 });
    b.box('walnut', { at: [0, 1.12, -0.5], size: [1.02, 0.05, 0.54], bevel: 0.012 });
    b.box('walnut', { at: [0, 0.47, -0.5], size: [0.96, 0.65, 0.03], bevel: 0 });
    for (const s of [-1, 1]) b.box('walnut', { at: [s * 0.48, 0.47, -0.5], size: [0.03, 0.65, 0.5], bevel: 0.006 });
    for (const k of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const h = 0.56 - i * 0.06;
        const x = -0.36 + i * 0.145;
        for (const s of [-1, 1]) b.box('steel', { at: [x + s * 0.024, 1.08 - h, -0.5 + k * 0.13], size: [0.014, h - 0.1, 0.02], bevel: 0.004 });
        b.box('steel', { at: [x, 1.06 - 0.1, -0.5 + k * 0.13], size: [0.062, 0.03, 0.02], bevel: 0.006 });
        b.cyl('brass', { at: [x, 0.98, -0.5 + k * 0.13], r: 0.009, h: 0.12, seg: 6 });
      }
    // ladder and seat
    for (const s of [-1, 1]) {
      strut(b, 'steel', [s * 0.22, 0.36, 0.78], [s * 0.17, 1.92, 0.36], { w: 0.03, t: 0.05 });
      strut(b, 'steel', [s * 0.22, 0.36, 0.0], [s * 0.17, 1.92, 0.3], { w: 0.03, t: 0.05 });
    }
    for (let i = 0; i < 5; i++) {
      const k = (i + 0.8) / 5.6;
      b.box('tread', { at: [0, 0.36 + 1.56 * k, 0.78 - 0.42 * k], size: [0.4, 0.025, 0.09], bevel: 0.006 });
    }
    b.lathe('leather', {
      at: [0, 1.93, 0.33],
      seg: 14,
      crease: 0.7,
      tint: T('oxblood'),
      profile: pairs([0, 0, 0.18, 0, 0.2, 0.03, 0.19, 0.08, 0.14, 0.1, 0, 0.105]),
    });
    b.at({ x: 0.36, y: 0.37, z: 0.3, rz: -0.12 }, () => {
      b.cyl('walnut', { r: 0.016, h: 0.9, seg: 6 });
      b.cyl('leather', { at: [-0.12, 0.84, 0], rot: [0, 0, -Math.PI / 2], r: 0.07, h: 0.24, seg: 12, tint: T('ochre') });
    });
    b.box('cloth', { at: [-0.32, 0.37, 0.3], size: [0.3, 0.07, 0.24], ry: 0.3, tint: T('cream'), bevel: 0.02 });
  });
  if (!isModel(b) && o.solid !== false)
    b.at(place(o), () => {
      b.wall({ size: [1.1, 0.4, 1.8], noBake: true });
      b.wall({ at: [0, 0.4, -0.5], size: [1.02, 0.77, 0.54], noBake: true, surf: 'wood' });
      b.wall({ at: [0, 0.4, 0.38], size: [0.5, 1.6, 0.6], noBake: true, see: true, shot: false });
      b.wall({ at: [0, 0.3, 0], size: [0.9, 0.1, 1.6], ghost: true });
    });
}
/** Brass posts with red velvet rope between them, which nobody needs. pts: [[x, z], …] on the floor. o: y, sag (0.26), solid (false) */
export function velvetRope(b, pts, o = {}) {
  const y = o.y || 0;
  for (const [x, z] of pts) {
    b.lathe('brass', {
      at: [x, y, z],
      seg: 12,
      crease: 0.6,
      vseg: 0.8,
      profile: pairs([
        0.16, 0, 0.16, 0.015, 0.12, 0.045, 0.03, 0.06, 0.021, 0.1, 0.021, 0.88, 0.034, 0.89, 0.034, 0.92, 0.02, 0.935, 0.042, 0.98, 0.03, 1.02, 0,
        1.035,
      ]),
    });
    if (o.solid) b.wall({ at: [x, y, z], size: [0.2, 1, 0.2], noBake: true });
  }
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, q] = [pts[i], pts[i + 1]];
    const path = [];
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      path.push([p[0] + (q[0] - p[0]) * t, y + 0.9 - (o.sag ?? 0.26) * 4 * t * (1 - t), p[1] + (q[1] - p[1]) * t]);
    }
    b.tube('cloth', { path, r: 0.026, radial: 7, bend: 0.2, tint: 0x8f1f1c });
  }
}
/** Sound shell that hangs over the aisle on three wires: a cream dish with its lamp hidden above the rim. at = the point on the ceiling it hangs
 * from. o: drop (4), r (1.5), power (70: down the aisle), up (10: on the vault) */
export function choirShell(b, o) {
  const r = o.r || 1.5;
  b.at({ x: o.at[0], y: o.at[1] - (o.drop || 4), z: o.at[2] }, () => {
    b.lathe('enamel', { tint: CREAM, seg: 30, crease: 1, profile: pairs([0, -0.34, r * 0.4, -0.28, r * 0.75, -0.14, r, 0.06]) });
    b.lathe('enamel', { tint: 0xfff0d0, seg: 30, crease: 1, profile: pairs([r - 0.02, 0.07, r * 0.74, -0.1, 0, -0.26]) });
    b.torus('brass', { at: [0, 0.065, 0], R: r, r: 0.03, seg: 30, tubeSeg: 6 });
    b.glow('torus', { at: [0, 0.02, 0], R: r * 0.8, r: 0.03, tint: 0xffe2b4, power: 9, seg: 30, tubeSeg: 5 });
    b.glow('lathe', { at: [0, -0.4, 0], tint: 0xffe2b4, power: 7, seg: 16, profile: pairs([0, -0.05, 0.16, -0.03, 0.2, 0.03]) });
    b.lathe('brass', { at: [0, -0.4, 0], seg: 16, crease: 0.6, profile: pairs([0.2, 0.02, 0.24, 0.02, 0.24, 0.1, 0.12, 0.12]) });
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + 0.5;
      strut(b, 'steel', [Math.sin(a) * r, 0.06, Math.cos(a) * r], [Math.sin(a) * 0.1, (o.drop || 4) - 0.02, Math.cos(a) * 0.1], {
        w: 0.012,
        t: 0.012,
        seg: 9,
      });
    }
    b.lathe('brass', { at: [0, (o.drop || 4) - 0.08, 0], seg: 12, profile: pairs([0, 0, 0.16, 0.02, 0.18, 0.08]) });
    b.light({
      type: 'spot',
      at: [0, -0.55, 0],
      dir: [0, -1, 0],
      angle: 0.95,
      soft: 0.6,
      color: 0xffe0b4,
      power: o.power ?? 70,
      range: 16,
      size: 0.4,
    });
    b.light({
      type: 'spot',
      at: [0, 0.3, 0],
      dir: [0, 1, 0],
      angle: 1.3,
      soft: 0.6,
      color: 0xffd9a8,
      power: o.up ?? 10,
      range: 14,
      size: 1.2,
      noShadow: true,
    });
  });
}
/** Case for the chorus: walnut on brass legs, buttoned velvet, two pegs to hang it on. at = floor, faces +z. o: door (true; false leaves a hole for
 * caseDoor), text. The weapon goes at [0, 1.12, 0]. */
export function chorusCase(b, o = {}) {
  const [w, d, y0, h] = [CASE.w + 0.16, 0.5, 0.78, CASE.h + 0.16];
  const wood = { tint: 0xe8c8a4 };
  b.at(place(o), () => {
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        b.lathe('brass', {
          at: [x * (w / 2 - 0.08), 0, z * (d / 2 - 0.08)],
          seg: 8,
          crease: 0.6,
          profile: pairs([0.045, 0, 0.045, 0.03, 0.022, 0.06, 0.03, 0.56, 0.05, 0.6]),
        });
    b.box('walnut', { at: [0, 0.58, 0], size: [w, 0.2, d], bevel: 0.02, ...wood });
    b.box('walnut', { at: [0, y0, -d / 2 + 0.02], size: [w, h, 0.04], bevel: 0.008, ...wood });
    for (const s of [-1, 1]) b.box('walnut', { at: [s * (w / 2 - 0.04), y0, 0], size: [0.08, h, d], bevel: 0.012, ...wood });
    b.box('walnut', { at: [0, y0 + h, 0], size: [w + 0.1, 0.07, d + 0.1], bevel: 0.025, ...wood });
    const [a, z] = [w / 2 - 0.08, -d / 2 + 0.044];
    b.quad('tufted', { tint: 0x7a1f1a, nu: 3, nv: 2, p: trios([-a, y0, z, a, y0, z, a, y0 + h, z, -a, y0 + h, z]) });
    for (const x of [-0.24, 0.24])
      b.tube('brass', { path: trios([x, y0 + 0.3, z, x, y0 + 0.3, z + 0.16, x, y0 + 0.36, z + 0.19]), r: 0.014, radial: 6, bend: 0.03 });
    b.glow('box', { at: [0, y0 + h - 0.03, 0.12], size: [w - 0.3, 0.02, 0.04], tint: 0xffe0b0, power: 4 });
    b.light({ at: [0, y0 + h - 0.12, 0.1], color: 0xffe0b0, power: 3, range: 3, size: 0.2 });
    if (o.door !== false) b.at({ y: y0 + 0.07, z: d / 2 - 0.02 }, () => caseDoor(b));
    sign(b, o.text || 'FOR A CHORUS. NOT FOR A SOLO.', { at: [0, 0.635, d / 2 + 0.004], h: 0.09, w: 0.9, style: 'plate' });
    b.wall({ size: [w, y0, d], noBake: true, surf: 'wood' });
    b.wall({ at: [0, y0, -d / 2 + 0.05], size: [w, h, 0.1], noBake: true, surf: 'wood' });
  });
}
/** Size of the case's door, for Hinged. */
export const CASE = { w: 1.14, h: 0.56, sill: 0.85, z: 0.23 };
/** Both. The case's door: a brass lattice in a walnut frame, so that you can see what is inside; with glass behind it when it stands still (glass
 * on moving things is not clear). Origin at its sill, in the middle, facing +z. */
export function caseDoor(b) {
  const { w, h } = CASE;
  const [x, y0, y1] = [w / 2 - 0.06, 0.06, h - 0.06];
  for (const s of [-1, 1]) b.box('walnut', { at: [s * (w / 2 - 0.03), 0, 0], size: [0.06, h, 0.035], bevel: 0.008 });
  for (const y of [0, h - 0.06]) b.box('walnut', { at: [0, y, 0], size: [w - 0.12, 0.06, 0.035], bevel: 0.008 });
  if (!isModel(b)) b.quad('glass', { nu: 1, nv: 1, p: trios([-x, y0, -0.008, x, y0, -0.008, x, y1, -0.008, -x, y1, -0.008]) });
  // one long zigzag each way, from rail to rail
  const n = 6;
  const step = (x * 2) / n;
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1]) {
      const [a, c] = s > 0 ? [y0, y1] : [y1, y0];
      strut(b, 'brass', [-x + i * step, a, s * 0.003], [-x + (i + 1) * step, c, s * 0.003], { w: 0.008, t: 0.005, up: [0, 0, 1] });
    }
  const knob = pairs([0.008, 0, 0.008, 0.02, 0.018, 0.028, 0, 0.036]);
  b.lathe('brass', { at: [w / 2 - 0.03, h / 2, 0.018], rot: [Math.PI / 2, 0, 0], seg: 8, profile: knob });
}

// ---- the tone ---------------------------------------------------------------------------------------------------------------------------
/**
 * The warm-up tone: light running through every throat in the room, rank after rank. new ChoirTone(L, { throats (all that choirTiers returned),
 * dir ([0, 0, 1]: the way it travels), width (7 m behind the front), color, power (3), glow ({ at: [x, y], power, range }: a real light that
 * rides on the front; false none) })
 * run(k): 0 before the first, 1 past the last · roll(seconds, onMove(front)) plays it once and returns a promise · front: where it is now, along
 * dir (metres; compare with the player's position · dir)
 */
export class ChoirTone {
  constructor(L, o) {
    this.L = L;
    this.o = { dir: [0, 0, 1], width: 7, power: 3, glow: { at: [0, 3], power: 30, range: 14 }, ...o };
    const T = o.throats;
    const d = this.o.dir;
    this.s = T.map((p) => p[0] * d[0] + p[1] * d[1] + p[2] * d[2]);
    this.lo = Math.min(...this.s) - 3;
    this.hi = Math.max(...this.s) + this.o.width * 1.4;
    this.color = new THREE.Color(o.color ?? 0xffa648);
    this.geo = new THREE.CircleGeometry(1, 10);
    this.mat = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    this.root = new THREE.InstancedMesh(this.geo, this.mat, T.length);
    this.root.frustumCulled = false;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const Z = new THREE.Vector3(0, 0, 1);
    T.forEach((p, i) => {
      q.setFromUnitVectors(Z, new THREE.Vector3(p[3], p[4], p[5]));
      this.root.setMatrixAt(i, m.compose(new THREE.Vector3(p[0], p[1], p[2]), q, new THREE.Vector3(p[6], p[6], p[6])));
      this.root.setColorAt(i, new THREE.Color(0, 0, 0));
    });
    this.c = new THREE.Color();
    this.run(0);
    L.add(this);
  }
  run(k) {
    this.k = k;
    this.front = this.lo + (this.hi - this.lo) * k;
    this.root.visible = k > 0 && k < 1;
    if (!this.root.visible) return;
    const { width, power } = this.o;
    for (let i = 0; i < this.s.length; i++) {
      const e = (this.front - this.s[i]) / width;
      const v = e < 0 ? Math.exp(-((e * 5) ** 2)) : Math.exp(-e * 2.6);
      this.root.setColorAt(i, this.c.copy(this.color).multiplyScalar(v * power));
    }
    this.root.instanceColor.needsUpdate = true;
  }
  roll(sec = 5, onMove) {
    this.job?.ok();
    return new Promise((ok) => {
      this.job = { t: 0, sec, onMove, ok, lit: 0 };
    });
  }
  update(dt) {
    const j = this.job;
    if (!j || dt <= 0) return;
    j.t += dt;
    j.lit -= dt;
    this.run(Math.min(1, j.t / j.sec));
    j.onMove?.(this.front);
    const g = this.o.glow;
    if (g && j.lit <= 0) {
      const d = this.o.dir;
      j.lit = 0.09;
      this.L.flash(
        d[0] * this.front + Math.abs(d[2]) * g.at[0],
        g.at[1],
        d[2] * this.front + Math.abs(d[0]) * g.at[0],
        this.color.getHex(),
        g.power,
        g.range,
        0.2,
      );
    }
    if (j.t >= j.sec) {
      this.job = null;
      j.ok();
    }
  }
  dispose() {
    this.geo.dispose();
    this.mat.dispose();
    this.root.dispose();
  }
}
