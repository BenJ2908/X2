// THE ECHO. The brig, where no sound comes back: foam wedges on every wall, wire to walk on, and one small lamp at a time.
import { STYLES, face, rail, sign } from '../../kit.js';
import { SIGN_STYLES } from '../../signs.js';
import { makeRng, TAU } from '../../../core/util.js';
import { bolts, isModel, mat, pairs, post, rect, ringPts, section, shaded, slab, strut, trios, wear } from './common.js';
import { place } from './ironwork.js';

const AMBER = 0xffb765;
export const CHARCOAL = 0x8c8882; // the foam itself is dark; this only takes the edge off
export const BONE = 0xd9d0ba;

// ---- wedges -----------------------------------------------------------------------------------------------------------------
/**
 * Both. A field of foam wedges on a plane: local x along it, y up it, tips toward +z. Tiles of `n` wedges lie crosswise to their neighbours.
 * o: tile (0.75), n (3 per tile), depth (0.45), tint, holes [{ x0, x1, y0, y1 }] kept clear, caps (true: close the ends of each wedge; leave off
 * overhead),
 *    lost (0.006: chance that a tile has come off), back (true: dark board behind), seed. About 32 triangles a square metre with caps, 21 without.
 */
export function wedges(b, x0, x1, y0, y1, o = {}) {
  const W = x1 - x0;
  const H = y1 - y0;
  if (W < 0.05 || H < 0.05) return b;
  const T = o.tile || 0.75;
  const n = o.n || 3;
  const D = o.depth || 0.45;
  const nx = Math.max(1, Math.round(W / T));
  const ny = Math.max(1, Math.round(H / T));
  const tx = W / nx;
  const ty = H / ny;
  const caps = o.caps !== false;
  const rnd = makeRng(o.seed || Math.round(W * 97 + H * 31) + 5);
  const g = { pos: [], nor: [], uv: [], idx: [], shade: [] };
  const hit = (a, c, e, f) => o.holes?.some((h) => a < h.x1 && c > h.x0 && e < h.y1 && f > h.y0);
  /** Polygon with one normal; [x, y, z, shade] per corner. */
  const poly = (P, N, k, uv) => {
    const at = g.pos.length / 3;
    P.forEach((p, i) => {
      g.pos.push(p[0], p[1], p[2]);
      g.nor.push(...N);
      g.shade.push(p[3] * k);
      g.uv.push(...uv[i]);
    });
    for (let i = 2; i < P.length; i++) g.idx.push(at, at + i - 1, at + i);
  };
  const LOW = 0.07;
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const turn = (i + j) % 2 === 1; // ridges run along x
      const gone = rnd() < (o.lost ?? 0.006);
      const tone = 0.8 + 0.2 * rnd();
      const X = x0 + i * tx;
      const Y = y0 + j * ty;
      if (gone) continue;
      for (let k = 0; k < n; k++) {
        const p = (turn ? ty : tx) / n;
        const a = (turn ? Y : X) + k * p;
        const [u0, u1] = turn ? [X, X + tx] : [Y, Y + ty]; // along the ridge
        if (turn ? hit(u0, u1, a, a + p) : hit(a, a + p, u0, u1)) continue;
        const m = a + p / 2 + (rnd() - 0.5) * p * 0.06;
        const d = D * (0.97 + 0.03 * rnd());
        // across the ridge → (x, y); u along it
        const pt = (c, u, z, s) => (turn ? [u, c, z, s] : [c, u, z, s]);
        for (const s of [-1, 1]) {
          const base = s < 0 ? a : a + p;
          const run = Math.abs(m - base);
          const l = Math.hypot(d, run);
          const N = turn ? [0, (s * d) / l, run / l] : [(s * d) / l, 0, run / l];
          const P = [pt(base, u0, 0, LOW), pt(base, u1, 0, LOW), pt(m, u1, d, 1), pt(m, u0, d, 1)];
          const q = [[u0, 0], [u1, 0], [u1, l], [u0, l]]; // prettier-ignore
          const flip = s < 0 === turn;
          poly(flip ? P : P.reverse(), N, tone, flip ? q : q.reverse());
        }
        if (caps)
          for (const s of [-1, 1]) {
            const u = s < 0 ? u0 : u1;
            const P = [pt(a, u, 0, LOW), pt(a + p, u, 0, LOW), pt(m, u, d, 0.8)];
            const q = [[a, 0], [a + p, 0], [m, d]]; // prettier-ignore
            const flip = s < 0 !== turn;
            poly(flip ? P : P.reverse(), turn ? [s, 0, 0] : [0, s, 0], tone, flip ? q : q.reverse());
          }
      }
    }
  const tint = o.tint ?? CHARCOAL;
  if (g.idx.length) shaded(b, mat(b, 'foam'), { ...g, tint });
  if (o.back !== false) {
    const dark = (r) => face(b, mat(b, 'foam'), r.x0, r.x1, r.y0, r.y1, { tint: 0x2a2928, z: -0.004, seg: 2 });
    if (!o.holes?.length) dark({ x0, x1, y0, y1 });
    else for (const r of around(x0, x1, y0, y1, o.holes)) dark(r);
  }
  return b;
}
/** Rectangle minus holes, as rectangles (holes must not overlap each other in x). */
function around(x0, x1, y0, y1, holes) {
  const out = [];
  let x = x0;
  for (const h of [...holes].sort((p, q) => p.x0 - q.x0)) {
    const a = Math.max(x, Math.min(x1, h.x0));
    const c = Math.max(x, Math.min(x1, h.x1));
    if (a > x) out.push({ x0: x, x1: a, y0, y1 });
    if (c > a) {
      if (h.y0 > y0) out.push({ x0: a, x1: c, y0, y1: Math.min(y1, h.y0) });
      if (h.y1 < y1) out.push({ x0: a, x1: c, y0: Math.max(y0, h.y1), y1 });
    }
    x = Math.max(x, c);
  }
  if (x < x1) out.push({ x0: x, x1, y0, y1 });
  return out;
}

/** Wire mesh to walk on, stretched in flat bars, over wedges with a little light among them.
 *  o: deep (0.95: how far down the pit goes), pitch (1.5 between bars), glow (power of the light below, 1.6; 0 none), tint, wedges (true) */
export function wireFloor(b, x0, x1, z0, z1, y, o = {}) {
  const deep = o.deep ?? 0.95;
  const w = x1 - x0;
  const d = z1 - z0;
  b.quad('mesh', { p: trios([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0]), seg: 1.4 });
  const pitch = o.pitch || 1.5;
  const bar = (p, q, k) => section(b, 'iron', p, q, rect(k, 0.07), { tint: 'soot', seg: 1.6, skip: [3] });
  const nx = Math.max(1, Math.round(w / pitch));
  const nz = Math.max(1, Math.round(d / pitch));
  for (let i = 1; i < nx; i++) bar([x0 + (w * i) / nx, y - 0.034, z0], [x0 + (w * i) / nx, y - 0.034, z1], 0.035);
  for (let i = 1; i < nz; i++) bar([x0, y - 0.036, z0 + (d * i) / nz], [x1, y - 0.036, z0 + (d * i) / nz], 0.035);
  for (const [p, q] of [
    [
      [x0 + 0.05, z0],
      [x0 + 0.05, z1],
    ],
    [
      [x1 - 0.05, z0],
      [x1 - 0.05, z1],
    ],
    [
      [x0, z0 + 0.05],
      [x1, z0 + 0.05],
    ],
    [
      [x0, z1 - 0.05],
      [x1, z1 - 0.05],
    ],
  ])
    section(b, 'iron', [p[0], y - 0.028, p[1]], [q[0], y - 0.028, q[1]], rect(0.1, 0.064), { tint: 'soot', seg: 1.6 });
  if (o.wedges !== false)
    b.at({ x: x0, y: y - deep, z: z1, rx: -Math.PI / 2 }, () =>
      wedges(b, 0, w, 0, d, { tile: 1.05, depth: deep * 0.52, caps: false, tint: o.tint, lost: 0 }),
    );
  // pit sides
  const skirt = (p, q) =>
    b.quad('foam', {
      tint: 0x2a2928,
      p: [
        [p[0], y - deep, p[1]],
        [q[0], y - deep, q[1]],
        [q[0], y - 0.06, q[1]],
        [p[0], y - 0.06, p[1]],
      ],
      seg: 2,
    });
  skirt([x0, z0], [x1, z0]);
  skirt([x1, z1], [x0, z1]);
  skirt([x1, z0], [x1, z1]);
  skirt([x0, z1], [x0, z0]);
  const p = o.glow ?? 1.6;
  if (p) {
    // short tubes down one side, just under the wire
    const alongZ = d >= w;
    const L = alongZ ? d : w;
    const n = Math.max(1, Math.round(L / 6));
    for (let i = 0; i < n; i++) {
      const c = (L * (i + 0.5)) / n;
      const h = 0.42;
      const at = alongZ ? [x0 + 0.13, y - 0.2, z0 + c] : [x0 + c, y - 0.2, z0 + 0.13];
      b.glow('box', { at, size: alongZ ? [0.03, 0.03, h * 2] : [h * 2, 0.03, 0.03], tint: AMBER, power: 1.6 });
      b.light({ at: [at[0] + (alongZ ? 0.15 : 0), at[1], at[2] + (alongZ ? 0 : 0.15)], color: AMBER, power: p, range: 4, size: 0.5, noShadow: true });
    }
  }
  b.wall({ at: [(x0 + x1) / 2, y - 0.1, (z0 + z1) / 2], size: [w + 0.7, 0.1, d + 0.7], surf: 'grate', noBake: true, see: true });
  b.wall({ at: [(x0 + x1) / 2, y - deep - 0.3, (z0 + z1) / 2], size: [w + 0.7, 0.3, d + 0.7], noNav: true });
}

/** Small hooded lamp on a stem from above. at = mouth of the hood. o: stem (0.5), r (0.1), color, power (5), range (7), spill (0.2: share that goes
 * everywhere, not only down), light */
export function hoodedLamp(b, o) {
  const r = o.r || 0.1;
  const c = o.color || AMBER;
  b.at(place(o), () => {
    b.lathe('enamel', {
      tint: 'soot',
      seg: 12,
      crease: 0.8,
      profile: pairs([r, 0, r * 1.04, 0.01, r * 0.62, r * 1.1, r * 0.3, r * 1.5, 0.012, r * 1.6]),
    });
    b.lathe('enamel', { tint: 'bone', seg: 12, crease: 0.8, profile: pairs([0.012, r * 1.35, r * 0.56, r * 0.98, r * 0.96, 0.008, r, 0]) });
    b.glow('sphere', { at: [0, r * 0.12, 0], r: r * 0.36, tint: c, power: o.glow || 7, seg: 8, rings: 5, group: o.group });
    if (o.stem !== 0) b.cyl('iron', { at: [0, r * 1.55, 0], r: 0.008, h: o.stem ?? 0.5, tint: 'soot', seg: 5, caps: false });
    if (o.light !== false) {
      const p = o.power ?? 5;
      const range = o.range || 7;
      b.light({
        type: 'spot',
        at: [0, -0.02, 0],
        dir: [0, -1, 0],
        angle: 1.25,
        soft: 0.5,
        color: c,
        power: p,
        range,
        size: 0.1,
        clear: 0.25,
        group: o.group || 'main',
      });
      const k = o.spill ?? 0.2;
      if (k)
        b.light({
          at: [0, -0.12, 0],
          color: c,
          power: p * k,
          range: k > 0.5 ? range * 1.6 : range * 0.75,
          size: 0.2,
          clear: 0.4,
          group: o.group || 'main',
        });
    }
  });
}

// ---- the style --------------------------------------------------------------------------------------------------------------
/** Room options read by this style: tile (0.75), depth (0.45 of foam in front of the wall), tint, plain ('nesw': sides with flat felt instead of
 * wedges),
 *  dado (0; 1.25 gives a bone enamel dado with a walnut rail for rooms where people work), deck ('wire' | 'lino'), deep (0.95 below the wire),
 *  glow (light below, 1.6),
 *  lamps ([[x, z], …] or how far apart, 3.6), lampY (tips of the ceiling wedges), lamp (power, 5), spill (0.2), lampColor,
 *  cells ([{ side, at, …options of cellFront }]: cell fronts along the walls, with the foam cut to fit; `at` counts like Plan.cut), clear ([{
 *  side, at, w, h, y0 }]: bare board to put something on) */
STYLES.echo = {
  surf: 'cloth',
  floor(b, r) {
    const { x, z, y } = r;
    if ((r.deck || 'wire') === 'wire') return wireFloor(b, x[0], x[1], z[0], z[1], y, { deep: r.deep, glow: r.glow, tint: r.tint });
    const k = 0.3;
    slab(b, 'lino', x[0] + k, x[1] - k, z[0] + k, z[1] - k, y, { tint: r.field || 0x4c5a52, seg: 1.1 });
    for (const q of [
      [x[0], x[1], z[0], z[0] + k],
      [x[0], x[1], z[1] - k, z[1]],
      [x[0], x[0] + k, z[0] + k, z[1] - k],
      [x[1] - k, x[1], z[0] + k, z[1] - k],
    ])
      slab(b, 'lino', ...q, y, { tint: 'ink', seg: 1.2 });
    b.wall({ at: [(x[0] + x[1]) / 2, y - 0.4, (z[0] + z[1]) / 2], size: [r.w + 0.7, 0.4, r.d + 0.7], surf: 'carpet' });
  },
  wall(b, w, { room }) {
    const D = room.depth || 0.45;
    const plain = room.plain?.includes(w.side);
    const dado = room.dado || 0;
    const holes = w.cuts.map((c) => ({ x0: c.x0 - 0.24, x1: c.x1 + 0.24, y0: c.y0 > 0.02 ? c.y0 - 0.16 : -1, y1: c.y1 + 0.24 }));
    const along = (at) => (w.side === 'n' ? at - room.x[0] : w.side === 's' ? room.x[1] - at : w.side === 'e' ? at - room.z[0] : room.z[1] - at);
    for (const c of room.cells || [])
      if (c.side === w.side) {
        const x = along(c.at);
        const k = (c.w || 2.6) / 2 + 0.02;
        holes.push({ x0: x - k, x1: x + k, y0: -1, y1: (c.h || 2.75) + 0.06 });
        cellFront(b, { ...c, at: [x, 0, 0], ry: 0 });
      }
    for (const c of room.clear || [])
      if (c.side === w.side) {
        const x = along(c.at);
        holes.push({ x0: x - c.w / 2, x1: x + c.w / 2, y0: (c.y0 || 0) - 0.02, y1: (c.y0 || 0) + c.h });
      }
    const T = room.tile || 0.75;
    const y1 = w.h - (plain ? 0 : D * 0.5); // the ceiling's own wedges fill the corner
    if (!plain) {
      const eye = Math.min(y1, dado + Math.max(T, Math.round((2.5 - dado) / T) * T));
      wedges(b, 0, w.len, dado, eye, { tile: T, depth: D, tint: room.tint, holes });
      // above the head nobody looks closely: bigger wedges, open ends
      if (y1 - eye > 0.3) wedges(b, 0, w.len, eye, y1, { tile: T * 1.4, depth: D * 1.15, tint: room.tint, holes, caps: false });
      let x = 0;
      const block = (a, c) =>
        c - a > 0.2 && b.wall({ at: [(a + c) / 2, dado, D * 0.42], size: [c - a, w.h - dado, D * 0.84], noBake: true, surf: 'cloth' });
      for (const h of [...holes].sort((p, q) => p.x0 - q.x0)) {
        block(x, h.x0);
        x = Math.max(x, h.x1);
      }
      block(x, w.len);
    } else
      for (const s of w.segs) if (s.y1 > dado) face(b, 'foam', s.x0, s.x1, Math.max(dado, s.y0), s.y1, { tint: room.tint ?? 0x7c7870, seg: 1.3 });
    if (dado) {
      for (const s of w.segs) if (s.y0 < dado) face(b, 'panel', s.x0, s.x1, s.y0, Math.min(dado, s.y1), { tint: room.dadoTint || BONE, seg: 1.2 });
      rail(b, 'rubber', w, 0, pairs([0.02, 0, 0.022, 0.13, 0.01, 0.15, 0, 0.15]), { tint: 'ink' });
      rail(b, 'walnut', w, dado - 0.05, pairs([0, 0, 0.05, 0.01, 0.075, 0.04, 0.06, 0.085, 0, 0.09]), { crease: 0.6 });
      for (const s of w.full) wear(b, 'hands', { at: [s.x0 + 0.4, dado - 0.42, 0.003], w: 0.7, h: 0.34 });
    }
  },
  ceiling(b, r) {
    const { x, z } = r;
    const y = r.y + r.h;
    b.at({ x: x[0], y, z: z[0], rx: Math.PI / 2 }, () =>
      wedges(b, 0, r.w, 0, r.d, { tile: (r.tile || 0.75) * 1.4, depth: (r.depth || 0.45) * 1.15, tint: r.tint, caps: false }),
    );
    b.wall({ at: [(x[0] + x[1]) / 2, y, (z[0] + z[1]) / 2], size: [r.w + 0.7, 0.3, r.d + 0.7], noNav: true });
  },
  lamps(b, r) {
    const drop = (r.depth || 0.45) * 1.15;
    const y = r.lampY ?? r.h - drop - 0.1;
    const o = { stem: r.h - y - 0.1, color: r.lampColor, power: r.lamp, spill: r.spill, range: Math.max(6.5, y * 2.4) };
    if (Array.isArray(r.lamps)) return r.lamps.forEach(([px, pz]) => hoodedLamp(b, { ...o, at: [px, r.y + y, pz] }));
    const step = r.lamps || 3.6;
    const alongZ = r.d >= r.w;
    const L = alongZ ? r.d : r.w;
    const W = alongZ ? r.w : r.d;
    const n = Math.max(1, Math.round(L / step));
    const rows = Math.max(1, Math.round(W / 4.4));
    for (let i = 0; i < n; i++)
      for (let k = 0; k < rows; k++) {
        const u = (L * (i + 0.5)) / n;
        const v = (W * (k + 0.5)) / rows;
        hoodedLamp(b, { ...o, at: alongZ ? [r.x[0] + v, r.y + y, r.z[0] + u] : [r.x[0] + u, r.y + y, r.z[0] + v] });
      }
  },
};

// ---- doors and cell fronts --------------------------------------------------------------------------------------------------
/** Both. Flat plate with a round hole in it, facing +z. x0..x1, y0..y1, hole centre and radius. o: tint, gloss, n (24 round the hole) */
export function holedPlate(b, m, x0, x1, y0, y1, cx, cy, r, o = {}) {
  const n = o.n || (b.detail === 0 ? 16 : 24);
  const a = Array.from({ length: n }, (_, i) => (TAU * i) / n);
  for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) a.push((Math.atan2(y - cy, x - cx) + TAU) % TAU); // prettier-ignore
  a.sort((p, q) => p - q);
  const pos = [];
  const uv = [];
  const idx = [];
  const z = o.z || 0;
  const rim = (t) => {
    const c = Math.cos(t);
    const s = Math.sin(t);
    const k = Math.min(c > 1e-6 ? (x1 - cx) / c : c < -1e-6 ? (x0 - cx) / c : 1e9, s > 1e-6 ? (y1 - cy) / s : s < -1e-6 ? (y0 - cy) / s : 1e9);
    return [cx + c * k, cy + s * k];
  };
  a.forEach((t, i) => {
    const p = rim(t);
    pos.push(cx + Math.cos(t) * r, cy + Math.sin(t) * r, z, p[0], p[1], z);
    uv.push(cx + Math.cos(t) * r, cy + Math.sin(t) * r, p[0], p[1]);
    const j = (i + 1) % a.length;
    idx.push(i * 2, i * 2 + 1, j * 2 + 1, i * 2, j * 2 + 1, j * 2);
  });
  return b.mesh(mat(b, m), { pos, uv, idx, nor: pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), tint: o.tint, gloss: o.gloss });
}
/** Both. Leaf of a cell door: bone enamel outside with a round window, a food hatch and a big brass handle; foam wedges inside. Origin at the
 * bottom centre, outside faces +z.
 *  o: w (1.05), h (2.12), t (0.16), n (number), window (true), inside (true: wedges on the back), tint */
export function cellDoor(b, o = {}) {
  const w = o.w || 1.05;
  const h = o.h || 2.12;
  const t = o.t || 0.16;
  const tint = o.tint ?? BONE;
  const wy = 1.52;
  const r = o.window === false ? 0 : 0.2;
  const f = t / 2;
  if (r) holedPlate(b, 'enamel', -w / 2 + 0.02, w / 2 - 0.02, 0.02, h - 0.02, 0, wy, r, { tint, z: f });
  else
    b.quad(mat(b, 'enamel'), {
      tint,
      p: trios([-w / 2 + 0.02, 0.02, f, w / 2 - 0.02, 0.02, f, w / 2 - 0.02, h - 0.02, f, -w / 2 + 0.02, h - 0.02, f]),
    });
  // edge
  const ring = pairs([-w / 2 + 0.02, 0.02, w / 2 - 0.02, 0.02, w / 2 - 0.02, h - 0.02, -w / 2 + 0.02, h - 0.02]);
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % 4];
    const out = [(q[1] - p[1]) / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1), -(q[0] - p[0]) / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1)];
    const e = 0.02;
    const c = [p[0] + out[0] * e, p[1] + out[1] * e];
    const d = [q[0] + out[0] * e, q[1] + out[1] * e];
    b.quad(mat(b, 'enamel'), { tint, p: [[c[0], c[1], f - e], [d[0], d[1], f - e], [q[0], q[1], f], [p[0], p[1], f]] }); // prettier-ignore
    b.quad(mat(b, 'enamel'), { tint, p: [[c[0], c[1], -f], [d[0], d[1], -f], [d[0], d[1], f - e], [c[0], c[1], f - e]] }); // prettier-ignore
  });
  if (r) {
    b.at({ y: wy, z: f, rx: Math.PI / 2 }, () => {
      b.lathe('brass', { profile: pairs([r + 0.07, 0, r + 0.065, 0.02, r + 0.03, 0.03, r, 0.022, r - 0.012, 0, r - 0.012, -t]), seg: 24 });
      bolts(b, ringPts([0, 0.022, 0], r + 0.042, [0, 1, 0], 8), [0, 1, 0], { r: 0.011 });
      b.lathe(isModel(b) ? 'glass' : 'glass', { at: [0, -0.02, 0], profile: pairs([r - 0.01, 0, 0, 0.001]), seg: 18 });
    });
  }
  // hatch, handle, hinges
  b.box('enamel', { at: [0, 0.78, f], size: [0.46, 0.2, 0.03], tint, bevel: 0.01, skip: 'z-' });
  strut(b, 'brass', [-0.12, 0.93, f + 0.03], [0.12, 0.93, f + 0.03], { w: 0.022, t: 0.02, up: [0, 0, 1], caps: true });
  const s = o.hinge === 'right' ? -1 : 1;
  b.at({ x: s * (w / 2 - 0.13), y: 1.12, z: f }, () => {
    b.at({ rx: Math.PI / 2 }, () => b.lathe('brass', { profile: pairs([0.05, 0, 0.05, 0.02, 0.03, 0.03, 0.03, 0.075, 0, 0.08]), seg: 12 }));
    post(b, 'brass', [0, 0.02, 0.07], [0, -0.26, 0.085], { w: 0.034, t: 0.026 });
  });
  for (const y of [0.32, h - 0.36])
    b.lathe('iron', { at: [-s * (w / 2 + 0.012), y - 0.09, f - 0.01], tint: 'ink', profile: pairs([0, 0, 0.028, 0, 0.028, 0.18, 0, 0.18]), seg: 8 });
  if (o.n !== undefined && !isModel(b)) sign(b, String(o.n), { at: [0, 1.86, f + 0.001], h: 0.17, w: 0.3, style: 'paint', fg: '#23211e' });
  if (o.inside !== false)
    b.at({ z: -f, ry: Math.PI }, () =>
      wedges(b, -w / 2 + 0.05, w / 2 - 0.05, 0.05, h - 0.05, {
        tile: 0.5,
        n: 3,
        depth: 0.22,
        back: true,
        lost: 0,
        tint: o.foam,
        holes: r ? [{ x0: -r - 0.04, x1: r + 0.04, y0: wy - r - 0.04, y1: wy + r + 0.04 }] : undefined,
      }),
    );
}
/** Front of a cell, standing 0.55 m proud of the foam: rounded bone enamel, door with a round window, number, name card, a lamp over it.
 *  at = on the wall, floor level; faces +z. o: w (2.6), h (2.75), d (0.55), n, name (card), door (true: shut; false: leave a hole for a Mover
 *  with cellDoor), lit (lamp power, 3), look (dim light behind the window), tint */
export function cellFront(b, o) {
  const w = o.w || 2.6;
  const h = o.h || 2.75;
  const d = o.d || 0.55;
  const tint = o.tint ?? BONE;
  const dw = 1.14;
  const dh = 2.2;
  b.at(place(o), () => {
    const R = 0.18;
    const seg = b.detail ? 5 : 3;
    // plan section with round corners, broken by the door
    const side = (s) => {
      const P = [[s * (dw / 2), d - 0.16], [s * (dw / 2), d - 0.03], [s * (dw / 2 + 0.03), d], [s * (w / 2 - R), d]]; // prettier-ignore
      for (let i = 1; i <= seg; i++)
        P.push([s * (w / 2 - R + Math.sin((i / seg) * (Math.PI / 2)) * R), d - R + Math.cos((i / seg) * (Math.PI / 2)) * R]);
      P.push([s * (w / 2), 0]);
      return P;
    };
    for (const s of [-1, 1]) {
      const P = side(s);
      wallOf(b, 'enamel', s < 0 ? P.reverse() : P, 0.12, h - 0.02, { tint, smoothFrom: 3 });
      wallOf(
        b,
        'rubber',
        (s < 0 ? side(s).reverse() : side(s)).map(([x, z]) => [x * 1.004, z + 0.006]),
        0,
        0.12,
        { tint: 'ink' },
      );
    }
    // over the door, and the reveal
    face(b, 'enamel', -dw / 2 - 0.03, dw / 2 + 0.03, dh + 0.03, h - 0.02, { tint, z: d, seg: 0.8 });
    b.quad('enamel', { tint, p: trios([-dw / 2, dh, d - 0.16, dw / 2, dh, d - 0.16, dw / 2, dh + 0.03, d, -dw / 2, dh + 0.03, d]) });
    // cornice: a brass line and a flat top
    const top = [...side(1)].slice(3).reverse().map(([x, z]) => [-x, z]).concat([...side(1)].slice(3)); // prettier-ignore
    const lip = top.map(([x, z]) => [x * 1.012, z + 0.015]);
    wallOf(b, 'brass', lip, h - 0.07, h - 0.02, {});
    b.extrude('enamel', { at: [0, h - 0.02, 0], rot: [Math.PI / 2, 0, 0], shape: lip.map(([x, z]) => [x, z]).reverse(), d: 0.02, tint, bevel: 0 });
    b.box('tread', { at: [0, 0, d - 0.08], size: [dw - 0.01, 0.03, 0.2], bevel: 0.012, skip: 'y-' });
    if (o.door !== false) {
      b.at({ y: 0.035, z: d - 0.12 }, () => cellDoor(b, { w: dw - 0.03, h: dh - 0.05, n: o.n, inside: false }));
      // what little you can see through the window
      b.at({ y: 1.55, z: d - 0.25 }, () =>
        b.lathe('foam', { rot: [Math.PI / 2, 0, 0], profile: pairs([0.24, 0, 0, 0.001]), seg: 14, tint: 0x0a0a0a }),
      );
      if (o.look !== 0)
        b.glow('sphere', { at: [0.05, 1.5, d - 0.245], r: 0.022, tint: o.lookColor || AMBER, power: o.look ?? 2.4, seg: 6, rings: 4 });
    }
    if (o.name) {
      b.box('brass', { at: [dw / 2 + 0.33, 1.42, d], size: [0.36, 0.25, 0.018], bevel: 0.006, skip: 'z-' });
      sign(b, o.name, { at: [dw / 2 + 0.33, 1.435, d + 0.0165], h: 0.22, w: 0.33, style: 'small' });
    }
    b.at({ x: -dw / 2 - 0.34, y: 1.42, z: d }, () => dimmer(b));
    if (o.lit !== 0) {
      b.at({ y: dh + 0.27, z: d }, () => {
        b.tube('brass', { path: trios([0, 0, 0, 0, 0.09, 0.1, 0, 0.09, 0.2, 0, 0.02, 0.2]), r: 0.011, bend: 0.06, radial: 6 });
        hoodedLamp(b, { at: [0, -0.12, 0.2], r: 0.085, stem: 0, power: o.lit ?? 3, range: 5.5, color: o.color });
      });
    }
    b.wall({ at: [-(w + dw) / 4, 0, d / 2], size: [(w - dw) / 2, h, d], noBake: true });
    b.wall({ at: [(w + dw) / 4, 0, d / 2], size: [(w - dw) / 2, h, d], noBake: true });
    b.wall({ at: [0, dh, d / 2], size: [dw, h - dh, d], noBake: true, noNav: true });
    b.wall({ at: [0, 0.1, d / 2 - 0.2], size: [w - 0.4, h - 0.3, 0.1], ghost: true });
    if (o.door !== false) b.wall({ at: [0, 0, d - 0.2], size: [dw, dh, 0.16], noBake: true });
  });
}
/** Vertical skin along a plan path ([x, z], outside on the right as you walk), smooth where it bends gently. */
function wallOf(b, m, P, y0, y1, o) {
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  const N = P.slice(1).map((p, i) => {
    const dx = p[0] - P[i][0];
    const dz = p[1] - P[i][1];
    const l = Math.hypot(dx, dz) || 1;
    return [-dz / l, dx / l];
  });
  let u = 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i];
    const c = P[i + 1];
    const soft = (k) => (N[k] && N[k][0] * N[i][0] + N[k][1] * N[i][1] > 0.6 ? [N[i][0] + N[k][0], N[i][1] + N[k][1]] : N[i]);
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const v = pos.length / 3;
    const rows = Math.max(1, Math.round((y1 - y0) / 0.8));
    for (let j = 0; j <= rows; j++)
      for (const [p, n, du] of [
        [a, soft(i - 1), 0],
        [c, soft(i + 1), l],
      ]) {
        const y = y0 + ((y1 - y0) * j) / rows;
        const q = Math.hypot(...n);
        pos.push(p[0], y, p[1]);
        nor.push(n[0] / q, 0, n[1] / q);
        uv.push(u + du, y);
      }
    for (let j = 0; j < rows; j++) idx.push(v + j * 2, v + j * 2 + 1, v + j * 2 + 3, v + j * 2, v + j * 2 + 3, v + j * 2 + 2);
    u += l;
  }
  // the path may run either way round: make the winding agree with the normals
  const [A, B, C] = [idx[0], idx[1], idx[2]].map((i) => pos.slice(i * 3, i * 3 + 3));
  const g = [(B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), 0, (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])];
  if (g[0] * nor[0] + g[2] * nor[2] < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  return b.mesh(mat(b, m), { pos, nor, uv, idx, tint: o.tint, gloss: o.gloss });
}
/** Little brass plate with a knob: the only thing a prisoner may ask for is less light. */
function dimmer(b) {
  b.box('brass', { at: [0, 0, 0], size: [0.12, 0.17, 0.012], bevel: 0.005, skip: 'z-' });
  b.at({ y: 0.105, z: 0.01, rx: Math.PI / 2 }, () => b.lathe('walnut', { profile: pairs([0.035, 0, 0.033, 0.03, 0.02, 0.036, 0, 0.036]), seg: 12 }));
  sign(b, 'LESS', { at: [0, 0.02, 0.0125], h: 0.04, w: 0.09, style: 'small' });
}
/** Both. Door made of foam: the leaf that closes a wedge corridor. Wedges on both sides, bone frame, brass push plate. Origin at the bottom centre.
 * o: w (1.3), h (2.3), depth (0.3) */
export function wedgeDoor(b, o = {}) {
  const w = o.w || 1.3;
  const h = o.h || 2.3;
  const t = 0.07;
  for (const s of [-1, 1])
    b.at({ ry: s > 0 ? 0 : Math.PI, z: s * t }, () => {
      wedges(b, -w / 2 + 0.07, w / 2 - 0.07, 0.07, h - 0.07, {
        tile: 0.62,
        depth: o.depth ?? 0.3,
        lost: 0,
        tint: o.tint,
        seed: 3,
        holes: [{ x0: w / 2 - 0.36, x1: w / 2, y0: 0.86, y1: 1.5 }],
      });
      b.box('brass', { at: [w / 2 - 0.2, 0.92, 0], size: [0.16, 0.5, 0.02], bevel: 0.008, skip: 'z-' });
      strut(b, 'brass', [w / 2 - 0.2, 1.02, 0.07], [w / 2 - 0.2, 1.32, 0.07], { w: 0.026, t: 0.026, caps: true });
      for (const y of [1.03, 1.31]) strut(b, 'brass', [w / 2 - 0.2, y, 0.015], [w / 2 - 0.2, y, 0.07], { w: 0.022, t: 0.022 });
    });
  const f = rect(0.07, t * 2 + 0.03);
  for (const s of [-1, 1]) section(b, 'enamel', [s * (w / 2 - 0.035), 0, 0], [s * (w / 2 - 0.035), h, 0], f, { tint: BONE, caps: true });
  for (const y of [0.035, h - 0.035]) strut(b, 'enamel', [-w / 2 + 0.07, y, 0], [w / 2 - 0.07, y, 0], { w: t * 2 + 0.03, t: 0.07, tint: BONE });
}
