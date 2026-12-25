// Architecture kit. Rooms are laid out on a Plan (rectangles + links), then dressed by a deck style.
// Wall frame used by every style: x runs along the wall, y up, z = 0 is the wall face, +z points into the room.
import { makeRng, TAU } from '../core/util.js';

export const STYLES = {}; // name -> { wall(b, seg, ctx), ceiling(b, room, ctx), floor(b, room, ctx), lamps(b, room, ctx) }
const SIDES = { n: 0, e: -Math.PI / 2, s: Math.PI, w: Math.PI / 2 };

export class Plan {
  constructor(b, L, o = {}) {
    this.b = b;
    this.L = L;
    this.T = o.wall || 0.35;
    this.rooms = new Map();
    this.links = [];
  }
  /** Rectangular room. x:[x0,x1] z:[z0,z1] are inner faces. opts: y, h, style, ceil, sky, reverb, bare:'ns' (sides left open), seed, label */
  room(name, o) {
    const r = { name, y: 0, h: 3.2, style: 'service', bare: '', cuts: { n: [], e: [], s: [], w: [] }, ...o, rng: makeRng(o.seed || name) };
    const top = r.h + (r.ceil === 'vault' ? (r.rise ?? (r.rise = Math.min(r.x[1] - r.x[0], r.z[1] - r.z[0]) * 0.22)) : 0);
    r.w = r.x[1] - r.x[0];
    r.d = r.z[1] - r.z[0];
    r.top = top;
    this.rooms.set(name, r);
    r.cell = this.L.cell(name, {
      box: [r.x[0], r.y, r.z[0], r.x[1], r.y + top, r.z[1]],
      sky: r.sky,
      reverb: r.reverb,
      ambience: r.ambience,
      probe: r.probe,
      label: r.label,
      always: r.always,
    });
    return r;
  }
  _len(r, s) {
    return s === 'n' || s === 's' ? r.w : r.d;
  }
  /** Position along a wall (0..len) for a world coordinate. */
  _along(r, s, v) {
    return s === 'n' ? v - r.x[0] : s === 's' ? r.x[1] - v : s === 'e' ? v - r.z[0] : r.z[1] - v;
  }
  /** Raw hole in one wall. at = world x (n/s walls) or world z (e/w walls) of its centre. */
  cut(name, side, o) {
    const r = this.rooms.get(name);
    if (!r) throw new Error(`Plan: no room "${name}"`);
    const c = this._along(r, side, o.at),
      y0 = o.y0 || 0;
    if (c - o.w / 2 < -0.01 || c + o.w / 2 > this._len(r, side) + 0.01)
      throw new Error(`Plan: hole at ${o.at} does not fit wall ${side} of "${name}"`);
    const cut = { x0: c - o.w / 2, x1: c + o.w / 2, y0, y1: y0 + o.h, kind: o.kind || 'door', ...o };
    r.cuts[side].push(cut);
    return cut;
  }
  /** Join two rooms that face each other. opts: at (world coord of the centre), w, h, door:{type,locked,...}|null, id */
  link(a, c, o = {}) {
    const A = this.rooms.get(a),
      B = this.rooms.get(c);
    if (!A || !B) throw new Error(`Plan: link ${a} - ${c}: unknown room`);
    let sa, sb, gap, lo, hi;
    const t = (p, q, m, n) => {
      if (q - p >= -0.001 && q - p < 4.01) {
        sa = m;
        sb = n;
        gap = [p, q];
        return true;
      }
      return false;
    };
    const ox = [Math.max(A.x[0], B.x[0]), Math.min(A.x[1], B.x[1])],
      oz = [Math.max(A.z[0], B.z[0]), Math.min(A.z[1], B.z[1])];
    if (ox[1] - ox[0] > 0.8 && (t(A.z[1], B.z[0], 's', 'n') || t(B.z[1], A.z[0], 'n', 's'))) [lo, hi] = ox;
    else if (oz[1] - oz[0] > 0.8 && (t(A.x[1], B.x[0], 'e', 'w') || t(B.x[1], A.x[0], 'w', 'e'))) [lo, hi] = oz;
    else throw new Error(`Plan: rooms "${a}" and "${c}" do not face each other within 4 m`);
    const w = o.w || 2.2,
      h = o.h || 2.6,
      at = o.at ?? (lo + hi) / 2;
    if (at - w / 2 < lo - 0.01 || at + w / 2 > hi + 0.01) throw new Error(`Plan: link ${a} - ${c} at ${at} is outside the shared wall ${lo}..${hi}`);
    const y = Math.max(A.y, B.y) + (o.y0 || 0);
    this.cut(a, sa, { at, w, h, y0: y - A.y, kind: 'door' });
    this.cut(c, sb, { at, w, h, y0: y - B.y, kind: 'door' });
    const ns = sa === 's' || sa === 'n',
      mid = (gap[0] + gap[1]) / 2,
      dep = Math.max(gap[1] - gap[0], 0.02);
    const l = {
      a,
      b: c,
      at,
      w,
      h,
      y,
      ns,
      mid,
      dep,
      door: o.door === undefined ? null : o.door,
      id: o.id || `${a}-${c}`,
      style: o.style || A.style,
      trim: o.trim, // tint of the architraves; oxide unless told otherwise
      x: ns ? at : mid,
      z: ns ? mid : at,
    };
    this.links.push(l);
    return l;
  }
  window(name, side, o) {
    return this.cut(name, side, { y0: 1, h: 2, w: 3, kind: 'window', ...o });
  }

  build() {
    const { b, L, T } = this;
    for (const r of this.rooms.values())
      b.inCell(r.name, () => {
        const st = STYLES[r.style];
        if (!st) throw new Error(`Plan: no style "${r.style}"`);
        const ctx = { L, plan: this, rng: r.rng, room: r };
        if (r.floorless !== true) (r.floorFn || st.floor)(b, r, ctx);
        if (r.ceil !== 'none') st.ceiling(b, r, ctx);
        for (const s of 'nesw') {
          if (r.bare.includes(s)) continue;
          const len = this._len(r, s),
            o = s === 'n' ? [r.x[0], r.z[0]] : s === 'e' ? [r.x[1], r.z[0]] : s === 's' ? [r.x[1], r.z[1]] : [r.x[0], r.z[1]];
          b.at({ x: o[0], y: r.y, z: o[1], ry: SIDES[s] }, () => {
            const segs = splitWall(len, r.h, r.cuts[s]);
            for (const g of segs)
              if (g.x1 - g.x0 > 0.01 && g.y1 - g.y0 > 0.01)
                b.wall({ at: [(g.x0 + g.x1) / 2, g.y0, -T / 2], size: [g.x1 - g.x0, g.y1 - g.y0, T], surf: st.surf });
            st.wall(b, { len, h: r.h, side: s, segs, cuts: r.cuts[s], full: segs.filter((g) => g.full) }, ctx);
            for (const c of r.cuts[s]) if (c.kind === 'window') windowFrame(b, c, T, r.windowStyle || c.style);
          });
        }
        st.lamps?.(b, r, ctx);
        r.dress?.(b, r, ctx);
      });
    for (const l of this.links) {
      const e = 0.05 + l.dep / 2,
        box = l.ns
          ? [l.x - l.w / 2, l.y, l.z - e, l.x + l.w / 2, l.y + l.h, l.z + e]
          : [l.x - e, l.y, l.z - l.w / 2, l.x + e, l.y + l.h, l.z + l.w / 2];
      L.portal(l.a, l.b, box, l.door ? l.id : null);
      b.inCell(l.a, () => b.at({ x: l.x, y: l.y, z: l.z, ry: l.ns ? 0 : Math.PI / 2 }, () => doorway(b, l)));
      if (l.door)
        L.doorSpecs = [
          ...(L.doorSpecs || []),
          { id: l.id, x: l.x, y: l.y, z: l.z, ry: l.ns ? 0 : Math.PI / 2, w: l.w, h: l.h, dep: l.dep, cells: [l.a, l.b], ...l.door },
        ];
    }
  }
}

/** Break a wall into solid rectangles around its holes. full = reaches floor to ceiling. */
export function splitWall(len, h, cuts) {
  const c = [...cuts].sort((p, q) => p.x0 - q.x0),
    out = [];
  let x = 0;
  for (const k of c) {
    if (k.x0 > x + 0.001) out.push({ x0: x, x1: k.x0, y0: 0, y1: h, full: true });
    if (k.y0 > 0.01) out.push({ x0: k.x0, x1: k.x1, y0: 0, y1: k.y0, under: k });
    if (k.y1 < h - 0.01) out.push({ x0: k.x0, x1: k.x1, y0: k.y1, y1: h, over: k });
    x = Math.max(x, k.x1);
  }
  if (x < len - 0.001) out.push({ x0: x, x1: len, y0: 0, y1: h, full: true });
  return out;
}
/** Plain facing on a wall rectangle. */
export const face = (b, mat, x0, x1, y0, y1, o = {}) =>
  b.quad(mat, {
    p: [
      [x0, y0, o.z || 0],
      [x1, y0, o.z || 0],
      [x1, y1, o.z || 0],
      [x0, y1, o.z || 0],
    ],
    ...o,
  });
/** Horizontal moulding along a wall, broken around holes it would cross. profile: [[out, up], ...] bottom to top. */
export function rail(b, mat, w, y, profile, o = {}) {
  const top = y + Math.max(...profile.map((p) => p[1])),
    low = y + Math.min(...profile.map((p) => p[1]));
  let x = o.from ?? 0;
  const end = o.to ?? w.len,
    cut = (w.cuts || []).filter((c) => c.y0 < top && c.y1 > low).sort((p, q) => p.x0 - q.x0),
    m = o.gap ?? 0.12;
  const run = (a, c) => {
    if (c - a > 0.05)
      b.sweep(mat, {
        path: [
          [a, y, 0],
          [c, y, 0],
        ],
        profile,
        ...o,
      });
  };
  for (const c of cut) {
    run(x, Math.min(end, c.x0 - m));
    x = Math.max(x, c.x1 + m);
  }
  run(x, end);
}

/** Lining, threshold and architrave of a passage. Local frame: x across the opening, z through it. */
function doorway(b, l) {
  const { w, h, dep } = l,
    d = dep / 2,
    k = 0.16,
    tint = l.trim || (l.style === 'console' ? 'brass' : 'oxide'),
    mat = l.style === 'console' ? 'brass' : 'enamel';
  b.quad('enamel', {
    tint: 'slate',
    p: [
      [-w / 2, 0, d],
      [-w / 2, 0, -d],
      [-w / 2, h, -d],
      [-w / 2, h, d],
    ],
  })
    .quad('enamel', {
      tint: 'slate',
      p: [
        [w / 2, 0, -d],
        [w / 2, 0, d],
        [w / 2, h, d],
        [w / 2, h, -d],
      ],
    })
    .quad('enamel', {
      tint: 'slate',
      p: [
        [-w / 2, h, d],
        [-w / 2, h, -d],
        [w / 2, h, -d],
        [w / 2, h, d],
      ],
    });
  b.box('tread', { at: [0, -0.2, 0], size: [w, 0.212, dep + 0.5], bevel: 0.006, seg: 0.8 });
  b.wall({ at: [0, -0.4, 0], size: [w + 0.6, 0.4, dep + 0.3] });
  b.wall({ at: [0, h, 0], size: [w + 0.6, 0.4, dep], noNav: true });
  if (dep > 0.75) for (const s of [-1, 1]) b.wall({ at: [s * (w / 2 + 0.2), 0, 0], size: [0.4, h, dep] });
  for (const s of [-1, 1])
    b.at({ z: s * d, ry: s > 0 ? 0 : Math.PI }, () => {
      for (const q of [-1, 1]) {
        b.box(mat, { at: [q * (w / 2 + k / 2), 0, 0.06], size: [k, h + k, 0.12], tint, bevel: 0.018, skip: 'z- y-' });
        b.box('iron', { at: [q * (w / 2 + k / 2), 0, 0.06], size: [k + 0.06, 0.32, 0.18], tint: 'ink', bevel: 0.015, skip: 'z- y-' });
        if (l.door && l.door.lamp !== false)
          b.lathe('brass', { at: [q * (w / 2 + k / 2), 1.5, 0.12], rot: [Math.PI / 2, 0, 0], profile: [[0.052, 0], [0.052, 0.008], [0.042, 0.018], [0.03, 0.014], [0.03, 0]], seg: 16 }); // prettier-ignore
        for (const y of [0.7, 1.2, 2.1])
          if (y < h)
            b.lathe('steel', {
              at: [q * (w / 2 + k / 2), y, 0.12],
              rot: [Math.PI / 2, 0, 0],
              profile: [
                [0.026, 0],
                [0.026, 0.012],
                [0.016, 0.02],
                [0, 0.02],
              ],
              seg: 6,
            });
      }
      b.box(mat, { at: [0, h, 0.07], size: [w + k * 2 + 0.1, k, 0.14], tint, bevel: 0.018, skip: 'z-' });
    });
}
function windowFrame(b, c, T, style) {
  const w = c.x1 - c.x0,
    h = c.y1 - c.y0,
    x = (c.x0 + c.x1) / 2,
    y = c.y0,
    d = c.depth || T,
    n = c.mullions ?? Math.max(1, Math.round(w / 1.6)),
    mat = c.frame || 'brass';
  b.at({ x, y }, () => {
    b.quad('enamel', {
      tint: 'slate',
      p: [
        [-w / 2, 0, 0],
        [w / 2, 0, 0],
        [w / 2, 0, -d],
        [-w / 2, 0, -d],
      ],
    })
      .quad('enamel', {
        tint: 'slate',
        p: [
          [-w / 2, h, -d],
          [w / 2, h, -d],
          [w / 2, h, 0],
          [-w / 2, h, 0],
        ],
      })
      .quad('enamel', {
        tint: 'slate',
        p: [
          [-w / 2, 0, 0],
          [-w / 2, 0, -d],
          [-w / 2, h, -d],
          [-w / 2, h, 0],
        ],
      })
      .quad('enamel', {
        tint: 'slate',
        p: [
          [w / 2, 0, -d],
          [w / 2, 0, 0],
          [w / 2, h, 0],
          [w / 2, h, -d],
        ],
      });
    const f = 0.09;
    b.box(mat, { at: [0, -f, 0.02], size: [w + f * 2, f, 0.09], bevel: 0.015 }).box(mat, {
      at: [0, h, 0.02],
      size: [w + f * 2, f, 0.09],
      bevel: 0.015,
    });
    for (const s of [-1, 1]) b.box(mat, { at: [s * (w / 2 + f / 2), 0, 0.02], size: [f, h, 0.09], bevel: 0.015 });
    for (let i = 1; i < n; i++) b.box(mat, { at: [-w / 2 + (w * i) / n, 0, -d * 0.6], size: [0.07, h, 0.1], bevel: 0.015 });
    if (h > 3) b.box(mat, { at: [0, h * 0.62, -d * 0.6], size: [w, 0.06, 0.09], bevel: 0.012 });
    b.quad('glass', {
      p: [
        [-w / 2, 0, -d * 0.6],
        [w / 2, 0, -d * 0.6],
        [w / 2, h, -d * 0.6],
        [-w / 2, h, -d * 0.6],
      ],
      nu: 1,
      nv: 1,
    });
    b.wall({ at: [0, 0, -d * 0.6], size: [w, h, 0.12], see: true, noNav: true });
    if (c.light)
      b.light({
        type: 'rect',
        at: [0, h / 2, -d - 0.05],
        dir: [0, 0, 1],
        u: [1, 0, 0],
        w,
        h,
        power: 9,
        range: 16,
        clear: 0.3,
        noShadow: false,
        ...c.light,
      });
  });
}

/** A sign from the atlas. at = centre-bottom; faces +z of the local frame. */
export function sign(b, text, o) {
  const h = o.h || 0.4,
    w =
      o.w ||
      Math.max(
        h,
        h *
          (0.62 *
            String(text)
              .split('\n')
              .reduce((m, l) => Math.max(m, l.length), 1) *
            0.86 +
            0.7),
      ),
    uv = b.signs.region(text, o.style || 'plate', w, h, o);
  return b.quad('decal', {
    at: o.at,
    ry: o.ry,
    rot: o.rot,
    gloss: o.gloss ?? 1,
    p: [
      [-w / 2, 0, 0.004],
      [w / 2, 0, 0.004],
      [w / 2, h, 0.004],
      [-w / 2, h, 0.004],
    ],
    uv01: uv,
  });
}
/** Painted floor marking lying flat, reading from +z. */
export function floorSign(b, text, o) {
  const h = o.h || 1,
    w = o.w || h * 2,
    uv = b.signs.region(text, o.style || 'paint', w, h, o);
  return b.quad('decal', {
    at: o.at,
    ry: o.ry,
    gloss: 1.1,
    p: [
      [-w / 2, 0.006, h / 2],
      [w / 2, 0.006, h / 2],
      [w / 2, 0.006, -h / 2],
      [-w / 2, 0.006, -h / 2],
    ],
    uv01: uv,
  });
}

// ---- lamps ---------------------------------------------------------------------------------------
/** Milk-glass globe. Hangs from `stem` metres above unless stem = 0 (then it sits on a wall/post collar). */
export function globe(b, o) {
  const r = o.r || 0.16,
    y = o.at[1];
  b.at([o.at[0], y, o.at[2]], () => {
    b.glow('sphere', { at: [0, -r, 0], r, tint: o.color || 0xfff0d8, power: o.glow || 3.4, group: o.group, flicker: o.flicker, seg: 16, rings: 9 });
    b.lathe('brass', {
      profile: [
        [r * 0.72, r * 0.62],
        [r * 0.78, r * 0.7],
        [r * 0.5, r * 1.0],
        [0.03, r * 1.25],
        [0.018, r * 1.5],
      ],
      seg: 14,
    });
    if (o.stem)
      b.cyl('brass', { at: [0, r * 1.3, 0], r: 0.014, h: o.stem, seg: 6, caps: false }).lathe('brass', {
        at: [0, r * 1.3 + o.stem - 0.05, 0],
        profile: [
          [0.02, 0],
          [0.09, 0.03],
          [0.1, 0.05],
        ],
        seg: 12,
      });
    if (o.light !== false)
      b.light({
        at: [0, -0.02, 0],
        color: o.color || 0xffecd4,
        power: o.power ?? 5,
        range: o.range || 9,
        size: r,
        clear: r + 0.35,
        group: o.group || 'main',
      });
  });
}
/** Caged bulkhead lamp for a ceiling (default) or a wall (wall:true, frame facing +z). */
export function caged(b, o) {
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], rx: o.wall ? Math.PI / 2 : Math.PI, ry: o.ry || 0 }, () => {
    b.lathe('iron', {
      tint: o.tint || 'ink',
      profile: [
        [0.15, 0],
        [0.15, 0.035],
        [0.125, 0.05],
        [0.11, 0.05],
      ],
      seg: 14,
    });
    b.glow('sphere', {
      at: [0, 0.02, 0],
      r: 0.1,
      sy: 0.72,
      from: 0,
      tint: o.color || 0xfff0d8,
      power: o.glow || 6,
      group: o.group,
      flicker: o.flicker,
      seg: 12,
      rings: 4,
    });
    for (let i = 0; i < 3; i++)
      b.tube('steel', {
        ry: (i * Math.PI) / 3,
        path: [
          [-0.125, 0.04, 0],
          [-0.11, 0.12, 0],
          [0, 0.155, 0],
          [0.11, 0.12, 0],
          [0.125, 0.04, 0],
        ],
        r: 0.0055,
        radial: 5,
        bend: 0.05,
        seg: 9,
      });
    if (o.light !== false)
      b.light({
        at: [0, 0.22, 0],
        color: o.color || 0xffebd2,
        power: o.power ?? 5,
        range: o.range || 8,
        size: 0.12,
        clear: 0.4,
        group: o.group || 'main',
      });
  });
}
/** Red alarm beacon that only lights during an alert. */
export function beacon(b, o) {
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], rx: o.wall ? Math.PI / 2 : o.up ? 0 : Math.PI, ry: o.ry || 0 }, () => {
    b.lathe('iron', {
      tint: 'ink',
      profile: [
        [0.085, 0],
        [0.085, 0.03],
        [0.06, 0.045],
      ],
      seg: 12,
    });
    b.glow('cyl', { at: [0, 0.04, 0], r: 0.05, r2: 0.042, h: 0.1, tint: 0xff3416, power: 8, group: 1, seg: 10 });
    b.light({ at: [0, 0.3, 0], power: o.power ?? 7, range: o.range || 11, group: 'alert', clear: 0.35 });
  });
}
/** Straight light bar with a housing. axis along local x. */
export function bar(b, o) {
  const w = o.w || 1.6;
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0, rx: o.rx || 0 }, () => {
    b.box('enamel', { at: [0, 0, 0], size: [w + 0.1, 0.07, 0.17], tint: o.tint || 'slate', bevel: 0.015 });
    b.glow('box', { at: [0, -0.022, 0], size: [w, 0.022, 0.1], tint: o.color || 0xfff0d2, power: o.glow || 5, group: o.group, flicker: o.flicker });
    if (o.light !== false)
      b.light({
        type: 'tube',
        at: [-w / 2, -0.12, 0],
        to: [w / 2, -0.12, 0],
        color: o.color || 0xfff2e2,
        power: o.power ?? 6,
        range: o.range || 9,
        size: 0.08,
        clear: 0.12,
        group: o.group || 'main',
      });
  });
}

// ---- pipework -------------------------------------------------------------------------------------
/** Bundle along a wall. runs: [{y, z, r, tint, mat}]. Brackets every `every` m. */
export function pipes(b, x0, x1, runs, o = {}) {
  for (const p of runs)
    b.tube(p.mat || 'enamel', {
      path: [
        [x0, p.y, p.z],
        [x1, p.y, p.z],
      ],
      r: p.r,
      tint: p.tint,
      seg: 1.6,
    });
  const e = o.every || 2.4,
    n = Math.max(1, Math.round((x1 - x0) / e)),
    y0 = Math.min(...runs.map((p) => p.y - p.r)),
    y1 = Math.max(...runs.map((p) => p.y + p.r)),
    z = Math.max(...runs.map((p) => p.z + p.r));
  for (let i = 0; i <= n; i++) {
    const x = Math.min(x1 - 0.06, Math.max(x0 + 0.06, x0 + ((x1 - x0) * i) / n));
    b.box('iron', { at: [x, y0 - 0.05, z / 2], size: [0.05, 0.03, z + 0.03], tint: 'ink', bevel: 0.004 }).box('iron', {
      at: [x, y0 - 0.05, 0.012],
      size: [0.07, y1 - y0 + 0.12, 0.022],
      tint: 'ink',
      bevel: 0.004,
    });
    for (const p of runs)
      b.lathe('steel', {
        at: [x, p.y, p.z],
        rot: [0, 0, Math.PI / 2],
        profile: [
          [p.r + 0.008, -0.025],
          [p.r + 0.014, -0.02],
          [p.r + 0.014, 0.02],
          [p.r + 0.008, 0.025],
        ],
        seg: 12,
      });
  }
}
export function valve(b, o) {
  const r = o.r || 0.14;
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], rx: o.up ? 0 : Math.PI / 2, ry: o.ry || 0 }, () => {
    b.lathe('iron', {
      tint: 'slate',
      profile: [
        [0.05, 0],
        [0.05, 0.05],
        [0.03, 0.06],
        [0.018, 0.07],
        [0.018, 0.17],
      ],
      seg: 10,
    }).torus('enamel', { at: [0, 0.15, 0], R: r, r: 0.014, tint: o.tint || 'oxide', seg: 22, tubeSeg: 6 });
    for (let i = 0; i < 3; i++)
      b.box('enamel', { at: [0, 0.142, 0], ry: (i * Math.PI) / 3, size: [r * 2, 0.014, 0.02], tint: o.tint || 'oxide', bevel: 0.003 });
    b.sphere('brass', { at: [0, 0.14, 0], r: 0.022, seg: 8, rings: 5 });
  });
}
/** Brass-ringed instrument with a live needle, facing +z. */
export function gauge(b, o) {
  const r = o.r || 0.09;
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0, rx: o.rx || 0 }, () => {
    b.lathe('brass', {
      rot: [Math.PI / 2, 0, 0],
      profile: [
        [r * 1.22, 0],
        [r * 1.22, 0.03],
        [r * 1.12, 0.045],
        [r * 1.0, 0.045],
        [r * 0.98, 0.02],
      ],
      seg: 22,
    });
    b.screen({ at: [0, -r, 0.022], size: [r * 2, r * 2], kind: 4, param: o.value || 0, seed: o.seed, tint: 'white', power: o.power || 1.6 });
  });
}

// ---- everyday structure ----------------------------------------------------------------------------
/** Railing along a path of [x,z] points at height y. */
export function railing(b, pts, y, o = {}) {
  const h = o.h || 1.05,
    m = o.mat || 'enamel',
    tint = o.tint || 'mustard';
  const P = pts.map((p) => [p[0], y, p[1]]);
  for (const hh of [h, h * 0.55]) b.tube(m, { path: P.map((p) => [p[0], y + hh, p[2]]), r: hh === h ? 0.026 : 0.016, tint, bend: 0.1, radial: 8 });
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i],
      c = P[i + 1],
      L = Math.hypot(c[0] - a[0], c[2] - a[2]),
      n = Math.max(1, Math.round(L / 1.5));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const t = k / n;
      b.cyl(m, { at: [a[0] + (c[0] - a[0]) * t, y, a[2] + (c[2] - a[2]) * t], r: 0.022, h, tint, seg: 7, caps: false });
    }
    const ry = Math.atan2(-(c[2] - a[2]), c[0] - a[0]);
    b.box('steel', { at: [(a[0] + c[0]) / 2, y, (a[2] + c[2]) / 2], ry, size: [L, 0.1, 0.012], bevel: 0.002 });
    b.wall({ at: [(a[0] + c[0]) / 2, y, (a[2] + c[2]) / 2], ry, size: [L, h, 0.08], see: true, noNav: true, shot: o.shot ?? false });
  }
}
/** Solid flight of stairs climbing toward -z from `at` (foot centre). Walks as a ramp. */
export function stairs(b, o) {
  const w = o.w || 2,
    rise = o.rise,
    n = Math.max(2, Math.round(rise / 0.18)),
    run = o.run || n * 0.28,
    sh = rise / n,
    sd = run / n;
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0 }, () => {
    for (let i = 0; i < n; i++) {
      b.box(o.mat || 'tread', { at: [0, i * sh, -(i + 0.5) * sd], size: [w, sh, sd + 0.02], bevel: 0.01, skip: 'z- y-' });
      b.box('brass', { at: [0, (i + 1) * sh - 0.012, -i * sd - 0.012], size: [w, 0.016, 0.03], bevel: 0.003 });
    }
    for (const s of [-1, 1]) b.mesh('enamel', { tint: o.tint || 'oxide', ...stringer(s * (w / 2 + 0.03), rise, run) });
    const L = Math.hypot(rise, run),
      a = Math.atan2(rise, run);
    b.wall({ at: [0, rise / 2 - 0.1 * Math.cos(a), -run / 2 - 0.1 * Math.sin(a)], rot: [a, 0, 0], size: [w, 0.1, L + 0.1] });
    b.wall({ at: [0, 0, -run * 0.71], size: [w, rise * 0.4, run * 0.58], noNav: true }); // stays under the slope
    if (o.rails !== false)
      for (const s of [-1, 1]) {
        b.tube('enamel', {
          path: [
            [s * (w / 2 - 0.05), 1.0, 0.1],
            [s * (w / 2 - 0.05), 1.0 + rise, -run],
          ],
          r: 0.026,
          tint: o.railTint || 'mustard',
        });
        for (let i = 0; i <= n; i += 4)
          b.cyl('enamel', { at: [s * (w / 2 - 0.05), i * sh, -i * sd], r: 0.02, h: 1.0, tint: o.railTint || 'mustard', seg: 6, caps: false });
        b.wall({ at: [s * (w / 2), 0, -run / 2], size: [0.08, rise + 1, run], see: true, noNav: true, shot: false });
      }
  });
}
function stringer(x, rise, run) {
  const t = 0.05,
    p = [
      [0, 0],
      [0, 0.16],
      [-run, rise + 0.16],
      [-run, rise - 0.3],
      [-0.35, -0.0],
    ],
    pos = [],
    nor = [],
    idx = [];
  for (const s of [-1, 1]) {
    const o = pos.length / 3;
    for (const q of p) {
      pos.push(x + (s * t) / 2, q[1], q[0]);
      nor.push(s, 0, 0);
    }
    for (const f of [
      [0, 1, 2],
      [0, 2, 3],
      [0, 3, 4],
    ])
      idx.push(...(s < 0 ? [o + f[0], o + f[1], o + f[2]] : [o + f[0], o + f[2], o + f[1]]));
  }
  const o = pos.length / 3;
  for (const [q, m] of [
    [p[1], 1],
    [p[2], 1],
  ])
    for (const s of [-1, 1]) {
      pos.push(x + (s * t) / 2, q[1], q[0]);
      nor.push(0, 0.8, 0.6);
    }
  idx.push(o, o + 1, o + 3, o, o + 3, o + 2);
  return { pos, nor, idx };
}
/** Grated walkway slab with side beams. size [w, d]; top surface at at[1]. */
export function walkway(b, o) {
  const [w, d] = o.size;
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0 }, () => {
    b.quad('grate', {
      p: [
        [-w / 2, 0, d / 2],
        [w / 2, 0, d / 2],
        [w / 2, 0, -d / 2],
        [-w / 2, 0, -d / 2],
      ],
      seg: 1.2,
    });
    for (const s of [-1, 1]) b.box('enamel', { at: [s * (w / 2), -0.17, 0], size: [0.07, 0.2, d], tint: o.tint || 'oxide', bevel: 0.01 });
    const n = Math.max(2, Math.round(d / 1.6));
    for (let i = 0; i <= n; i++) b.box('iron', { at: [0, -0.12, -d / 2 + (d * i) / n], size: [w, 0.09, 0.05], tint: 'soot', bevel: 0.006 });
    b.wall({ at: [0, -0.12, 0], size: [w, 0.12, d], noBake: true });
  });
}

// ---- props ------------------------------------------------------------------------------------------
export function crate(b, o) {
  const [w, h, d] = o.size || [1, 0.9, 1],
    t = o.tint || 'ochre';
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0 }, () => {
    b.box('panel', { size: [w - 0.05, h - 0.05, d - 0.05], at: [0, 0.03, 0], tint: t, bevel: 0.01 });
    const f = 0.07;
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) b.box('enamel', { at: [sx * (w / 2 - f / 2), 0, sz * (d / 2 - f / 2)], size: [f, h, f], tint: 'soot', bevel: 0.01 });
    for (const y of [0, h - f]) {
      for (const s of [-1, 1]) {
        b.box('enamel', { at: [0, y, s * (d / 2 - f / 2)], size: [w - f * 2, f, f], tint: 'soot', bevel: 0.01 });
        b.box('enamel', { at: [s * (w / 2 - f / 2), y, 0], size: [f, f, d - f * 2], tint: 'soot', bevel: 0.01 });
      }
    }
    if (o.label)
      for (const s of [0, Math.PI])
        b.at({ ry: s }, () => sign(b, o.label, { at: [0, h * 0.42, d / 2 - 0.022], h: Math.min(0.16, h * 0.2), style: 'stencil', fg: '#f1e8d2' }));
    b.wall({ size: [w, h, d], surf: 'metal' });
  });
}
export function drum(b, o) {
  const r = o.r || 0.29,
    h = o.h || 0.88;
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0 }, () => {
    b.lathe('enamel', {
      tint: o.tint || 'celadon',
      profile: [
        [r * 0.94, 0.02],
        [r, 0],
        [r, 0.03],
        [r * 0.96, 0.05],
        [r * 0.96, h * 0.32],
        [r, h * 0.335],
        [r * 0.96, h * 0.35],
        [r * 0.96, h * 0.65],
        [r, h * 0.665],
        [r * 0.96, h * 0.68],
        [r * 0.96, h - 0.05],
        [r, h - 0.03],
        [r, h],
        [r * 0.93, h],
        [r * 0.92, h - 0.025],
        [0, h - 0.025],
      ],
      seg: 18,
      solid: true,
      solidR: r,
      surf: 'metal',
    });
    b.cyl('steel', { at: [r * 0.5, h - 0.025, 0], r: 0.035, h: 0.02, seg: 8 });
    if (o.label) sign(b, o.label, { at: [0, h * 0.42, r * 0.97], h: 0.12, style: 'stencil' });
  });
}
export function locker(b, o) {
  const w = 0.42,
    h = 1.9,
    d = 0.48,
    n = o.n || 1;
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0 }, () => {
    for (let i = 0; i < n; i++)
      b.at({ x: (i - (n - 1) / 2) * w }, () => {
        b.box('enamel', { size: [w - 0.012, h, d], tint: o.tint || 'bottle', bevel: 0.012, skip: 'y-' });
        b.box('enamel', { at: [0, 0.09, d / 2], size: [w - 0.06, h - 0.16, 0.018], tint: o.door || o.tint || 'bottle', bevel: 0.006, skip: 'z-' });
        for (let k = 0; k < 4; k++)
          b.box('iron', { at: [0, h - 0.34 + k * 0.035, d / 2 + 0.014], size: [w * 0.5, 0.012, 0.012], tint: 'ink', bevel: 0.002, skip: 'z-' });
        b.box('brass', { at: [w * 0.3, h * 0.5, d / 2 + 0.02], size: [0.02, 0.13, 0.025], bevel: 0.004 });
        sign(b, String((o.first || 1) + i), { at: [0, h * 0.72, d / 2 + 0.017], h: 0.09, w: 0.12, style: 'small' });
      });
    b.wall({ size: [w * n, h, d], surf: 'metal' });
  });
}
export function bench(b, o) {
  const w = o.w || 1.8;
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0 }, () => {
    for (let i = 0; i < 4; i++) b.box('walnut', { at: [0, 0.42, -0.17 + i * 0.115], size: [w, 0.035, 0.1], bevel: 0.008 });
    for (let i = 0; i < 3; i++)
      b.box('walnut', { at: [0, 0.56 + i * 0.12, -0.25 - i * 0.02], rot: [-0.16, 0, 0], size: [w, 0.1, 0.03], bevel: 0.008 });
    for (const s of [-1, 1]) {
      b.box('brass', { at: [s * (w / 2 - 0.12), 0, -0.02], size: [0.05, 0.42, 0.42], bevel: 0.012 }).box('brass', {
        at: [s * (w / 2 - 0.12), 0.4, -0.26],
        rot: [-0.16, 0, 0],
        size: [0.045, 0.5, 0.03],
        bevel: 0.008,
      });
    }
    b.wall({ size: [w, 0.46, 0.5] });
    b.wall({ at: [0, 0.46, -0.27], size: [w, 0.46, 0.08], noNav: true });
  });
}
/** Sloped control desk with dials, lamps and a screen; operator stands at +z. */
export function desk(b, o) {
  const w = o.w || 1.6,
    d = 0.72,
    h = 0.86,
    rng = makeRng(o.seed || Math.round(o.at[0] * 31 + o.at[2] * 17) + 5);
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0 }, () => {
    const m = o.mat || 'enamel',
      t = o.tint || 'bottle';
    b.box(m, { size: [w, h - 0.06, d - 0.14], at: [0, 0, -0.07], tint: t, bevel: 0.02, skip: 'y-' });
    b.box('iron', { size: [w + 0.02, 0.1, d - 0.1], at: [0, 0, -0.07], tint: 'ink', bevel: 0.01 });
    b.extrude(m, {
      tint: t,
      at: [-w / 2, h - 0.08, 0],
      ry: Math.PI / 2,
      shape: [
        [-0.32, 0],
        [0.36, 0],
        [0.36, 0.05],
        [0.3, 0.09],
        [-0.12, 0.24],
        [-0.2, 0.62],
        [-0.32, 0.62],
      ]
        .map((p) => [-p[0], p[1]])
        .reverse(),
      d: w,
      bevel: 0.012,
    });
    b.at({ y: h + 0.02, z: 0.095, rx: -Math.PI / 2 + 0.34 }, () => {
      const n = Math.floor((w - 0.16) / 0.115);
      for (let i = 0; i < n; i++) {
        const x = -((n - 1) * 0.115) / 2 + i * 0.115;
        for (let r = 0; r < 3; r++) {
          const k = rng();
          if (k < 0.34)
            b.lathe('brass', {
              at: [x, -0.13 + r * 0.115, 0],
              rot: [Math.PI / 2, 0, 0],
              profile: [
                [0.026, 0],
                [0.026, 0.006],
                [0.016, 0.01],
                [0.016, 0.028],
                [0.012, 0.032],
                [0, 0.032],
              ],
              seg: 10,
            });
          else if (k < 0.62)
            b.glow('box', {
              at: [x, -0.145 + r * 0.115, 0.004],
              size: [0.045, 0.03, 0.012],
              tint: rng.pick([0xffc861, 0xff5a30, 0x9fe0c0, 0xfff0d0]),
              power: rng.range(0.7, 2.2),
              flicker: rng.chance(0.12) ? rng() : 0,
            });
          else if (k < 0.84)
            b.box('steel', { at: [x, -0.14 + r * 0.115, 0], rot: [0.5, 0, 0], size: [0.012, 0.045, 0.012], bevel: 0.003 }).box('iron', {
              at: [x, -0.15 + r * 0.115, 0],
              size: [0.034, 0.045, 0.006],
              tint: 'ink',
              bevel: 0.002,
            });
        }
      }
    });
    b.at({ y: h + 0.2, z: -0.155, rx: -0.21 }, () => {
      const n = Math.max(1, Math.round(w / 0.62));
      for (let i = 0; i < n; i++) {
        const x = -((n - 1) * (w / n)) / 2 + (i * w) / n;
        if (rng.chance(0.55) || n === 1) {
          b.box('iron', { at: [x, 0.02, 0.004], size: [0.5, 0.3, 0.02], tint: 'ink', bevel: 0.008 });
          b.screen({
            at: [x, 0.035, 0.0155],
            size: [0.46, 0.27],
            kind: rng.pick([0, 1, 2, 3, 5, 7]),
            seed: rng() * 90,
            tint: rng.pick(['mustard', 0x9fe0c0, 'cream']),
            power: 1.7,
          });
        } else for (const q of [-1, 1]) gauge(b, { at: [x + q * 0.12, 0.17, 0], r: 0.085, seed: rng() * 50 });
      }
    });
    b.wall({ size: [w, h, d] });
    b.wall({ at: [0, h, -0.24], size: [w, 0.56, 0.2], noNav: true });
  });
}
export function chair(b, o) {
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0 }, () => {
    const t = o.tint || 'oxblood';
    b.lathe('brass', {
      profile: [
        [0.24, 0],
        [0.24, 0.02],
        [0.05, 0.05],
        [0.035, 0.07],
        [0.035, 0.4],
        [0.09, 0.44],
      ],
      seg: 14,
    });
    b.box('leather', { at: [0, 0.44, 0], size: [0.5, 0.1, 0.48], tint: t, bevel: 0.04 }).box('leather', {
      at: [0, 0.54, -0.22],
      rot: [-0.14, 0, 0],
      size: [0.46, 0.58, 0.09],
      tint: t,
      bevel: 0.035,
    });
    for (const s of [-1, 1])
      b.box('walnut', { at: [s * 0.28, 0.68, -0.02], size: [0.06, 0.03, 0.34], bevel: 0.01 }).box('brass', {
        at: [s * 0.28, 0.46, -0.05],
        size: [0.03, 0.22, 0.03],
        bevel: 0.006,
      });
    b.wall({ size: [0.5, 0.6, 0.5], noNav: true });
  });
}
/** Rank of organ-like vent pipes, the station's signature ornament. */
export function pipeRank(b, o) {
  const n = o.n || 9,
    w = o.w || 3,
    h = o.h || 4,
    sp = w / n;
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0 }, () => {
    for (let i = 0; i < n; i++) {
      const t = (i - (n - 1) / 2) / ((n - 1) / 2 || 1),
        r = sp * 0.44,
        H = h * (o.shape === 'v' ? 0.62 + 0.38 * Math.abs(t) : 1 - 0.38 * Math.abs(t)),
        x = (i - (n - 1) / 2) * sp,
        m = o.mat || (i % 2 ? 'brass' : 'enamel');
      b.at({ x }, () => {
        b.lathe(m, {
          tint: m === 'enamel' ? o.tint || 'cream' : null,
          profile: [
            [r * 0.24, 0],
            [r * 0.3, 0.05],
            [r, h * 0.16],
            [r, H - 0.05],
            [r * 1.07, H - 0.03],
            [r * 1.07, H],
            [r * 0.9, H],
            [r * 0.86, H - 0.3],
          ],
          seg: 16,
          vseg: 1.6,
        });
        b.box('iron', { at: [0, h * 0.175, r * 0.93], size: [r * 1.15, h * 0.026, r * 0.2], tint: 'ink', bevel: 0.004 }).box(m, {
          at: [0, h * 0.205, r * 0.92],
          rot: [-0.35, 0, 0],
          size: [r * 1.25, h * 0.02, r * 0.22],
          tint: m === 'enamel' ? o.tint || 'cream' : null,
          bevel: 0.006,
        });
      });
    }
    b.box('walnut', { at: [0, 0, 0], size: [w + 0.16, 0.12, sp * 1.3], bevel: 0.02 }).box('brass', {
      at: [0, h * 0.5, 0],
      size: [w, 0.05, sp * 1.04],
      bevel: 0.01,
    });
    if (o.solid !== false) b.wall({ size: [w, h, sp * 1.2] });
  });
}
export function vent(b, o) {
  const w = o.w || 0.9,
    h = o.h || 0.5;
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0 }, () => {
    b.box('iron', { size: [w, h, 0.03], tint: 'ink', bevel: 0.008 });
    for (const [x, y, sw, sh] of [
      [0, 0, w, 0.05],
      [0, h - 0.05, w, 0.05],
      [-w / 2 + 0.025, 0, 0.05, h],
      [w / 2 - 0.025, 0, 0.05, h],
    ])
      b.box('enamel', { at: [x, y, 0.025], size: [sw, sh, 0.05], tint: o.tint || 'bone', bevel: 0.008 });
    const n = Math.floor((h - 0.12) / 0.055);
    for (let i = 0; i < n; i++)
      b.box('enamel', { at: [0, 0.07 + i * 0.055, 0.028], rot: [0.7, 0, 0], size: [w - 0.1, 0.05, 0.006], tint: o.tint || 'bone', bevel: 0.001 });
  });
}

// ==== deck styles ======================================================================================
/** SERVICE: the working corridors. Green dado, cream over, oxide ribs, pipes overhead. */
STYLES.service = {
  surf: 'metal',
  floor(b, r) {
    const { x, z, y } = r,
      m = 0.28;
    b.quad('rubber', {
      p: [
        [x[0] + m, y, z[1] - m],
        [x[1] - m, y, z[1] - m],
        [x[1] - m, y, z[0] + m],
        [x[0] + m, y, z[0] + m],
      ],
      seg: 0.7,
    });
    for (const [a, c, e, f] of [
      [x[0], x[1], z[0], z[0] + m],
      [x[0], x[1], z[1] - m, z[1]],
      [x[0], x[0] + m, z[0] + m, z[1] - m],
      [x[1] - m, x[1], z[0] + m, z[1] - m],
    ])
      b.quad('tread', {
        p: [
          [a, y, f],
          [c, y, f],
          [c, y, e],
          [a, y, e],
        ],
        seg: 0.7,
      });
    b.wall({ at: [(x[0] + x[1]) / 2, y - 0.4, (z[0] + z[1]) / 2], size: [r.w + 0.7, 0.4, r.d + 0.7], surf: 'rubber' });
  },
  wall(b, w, { rng, room }) {
    const D = 1.12,
      up = room.tint || 'bone',
      lo = room.dado || 'bottle';
    for (const s of w.segs) {
      if (s.y0 < D) face(b, 'panel', s.x0, s.x1, s.y0, Math.min(D, s.y1), { tint: lo });
      if (s.y1 > D) face(b, 'panel', s.x0, s.x1, Math.max(D, s.y0), s.y1, { tint: up });
    }
    rail(
      b,
      'iron',
      w,
      0,
      [
        [0.05, 0],
        [0.05, 0.13],
        [0.02, 0.16],
        [0, 0.16],
      ],
      { tint: 'ink' },
    );
    rail(
      b,
      'brass',
      w,
      D - 0.03,
      [
        [0, 0],
        [0.028, 0.012],
        [0.034, 0.03],
        [0.028, 0.048],
        [0, 0.06],
      ],
      { crease: 1.2 },
    );
    const ph = w.h - 0.36;
    for (const s of w.full) {
      const L = s.x1 - s.x0,
        n = Math.max(1, Math.round(L / 2.4));
      for (let i = 0; i <= n; i++) {
        const x = s.x0 + (L * i) / n;
        if ((i === 0 && s.x0 > 0.01) || (i === n && s.x1 < w.len - 0.01)) continue;
        rib(b, Math.min(w.len - 0.09, Math.max(0.09, x)), w.h);
      }
      for (let i = 0; i < n; i++) {
        const c = s.x0 + (L * (i + 0.5)) / n,
          bw = L / n;
        if (bw < 1.3) continue;
        const k = rng();
        if (k < 0.2) vent(b, { at: [c, 0.34, 0.01], w: Math.min(1.1, bw - 0.6), h: 0.46, tint: lo });
        else if (k < 0.36) fuse(b, c, 1.35, rng);
        else if (k < 0.5) {
          gauge(b, { at: [c - 0.16, 1.62, 0.01], r: 0.1, seed: rng() * 90 });
          gauge(b, { at: [c + 0.16, 1.62, 0.01], r: 0.1, seed: rng() * 90 });
          b.box('walnut', { at: [c, 1.45, 0.0], size: [0.72, 0.34, 0.03], bevel: 0.01 });
        } else if (k < 0.62) conduit(b, c, w.h, rng);
      }
    }
    const over = (w.cuts || []).some((c) => c.y1 > ph - 0.2);
    if (!over && w.len > 1.5 && room.pipes !== false)
      pipes(b, 0.02, w.len - 0.02, [
        { y: ph, z: 0.12, r: 0.075, tint: 'oxide' },
        { y: ph - 0.02, z: 0.29, r: 0.05, mat: 'brass' },
        { y: ph + 0.16, z: 0.2, r: 0.045, tint: 'celadon' },
      ]);
  },
  ceiling(b, r, { rng }) {
    const { x, z } = r,
      y = r.y + r.h;
    b.quad('plate', {
      tint: 'bone',
      p: [
        [x[0], y, z[0]],
        [x[1], y, z[0]],
        [x[1], y, z[1]],
        [x[0], y, z[1]],
      ],
      seg: 1.2,
    });
    b.wall({ at: [(x[0] + x[1]) / 2, y, (z[0] + z[1]) / 2], size: [r.w + 0.7, 0.3, r.d + 0.7], noNav: true });
    const alongZ = r.d >= r.w,
      L = alongZ ? r.d : r.w,
      W = alongZ ? r.w : r.d,
      n = Math.max(1, Math.round(L / 2.4));
    b.at({ x: alongZ ? (x[0] + x[1]) / 2 : x[0], y, z: alongZ ? z[0] : (z[0] + z[1]) / 2, ry: alongZ ? -Math.PI / 2 : 0 }, () => {
      for (let i = 0; i <= n; i++)
        b.box('enamel', {
          at: [Math.min(L - 0.08, Math.max(0.08, (L * i) / n)), -0.16, 0],
          size: [0.14, 0.16, W],
          tint: 'oxide',
          bevel: 0.015,
          skip: 'y+',
        });
      if (W > 2.2) {
        b.box('steel', { at: [L / 2, -0.1, 0.42], size: [L, 0.012, 0.26], bevel: 0.002 });
        for (const s of [-1, 1]) b.box('steel', { at: [L / 2, -0.1, 0.42 + s * 0.13], size: [L, 0.06, 0.01], bevel: 0.002 });
        for (let k = 0; k < 4; k++)
          b.tube('rubber', {
            path: [
              [0, -0.075, 0.33 + k * 0.055],
              [L, -0.075, 0.33 + k * 0.055],
            ],
            r: 0.018,
            radial: 6,
            seg: 3,
          });
      }
    });
  },
  lamps(b, r, { rng }) {
    const alongZ = r.d >= r.w,
      L = alongZ ? r.d : r.w,
      n = Math.max(1, Math.round(L / 4.8)),
      W = alongZ ? r.w : r.d,
      rows = W > 5 ? 2 : 1;
    for (let i = 0; i < n; i++)
      for (let k = 0; k < rows; k++) {
        const t = ((i + 0.5) / n) * L,
          o = rows === 1 ? -0.1 : (k ? 1 : -1) * W * 0.25,
          px = alongZ ? r.x[0] + r.w / 2 + o : r.x[0] + t,
          pz = alongZ ? r.z[0] + t : r.z[0] + r.d / 2 + o;
        caged(b, { at: [px, r.y + r.h - 0.02, pz], power: r.lamp ?? 5.5, range: 8.5, flicker: rng.chance(r.flicker ?? 0.06) ? rng() + 0.1 : 0 });
      }
    const m = Math.max(1, Math.round(L / 9));
    for (let i = 0; i < m; i++) {
      const t = ((i + 0.5) / m) * L + 1.1;
      beacon(b, {
        at: alongZ
          ? [r.x[0] + r.w / 2 + 0.55, r.y + r.h - 0.02, r.z[0] + Math.min(t, L - 0.3)]
          : [r.x[0] + Math.min(t, L - 0.3), r.y + r.h - 0.02, r.z[0] + r.d / 2 + 0.55],
      });
    }
  },
};
function rib(b, x, h) {
  b.box('enamel', { at: [x, 0, 0.055], size: [0.16, h, 0.11], tint: 'oxide', bevel: 0.016, skip: 'z- y-' }).box('iron', {
    at: [x, 0, 0.075],
    size: [0.22, 0.26, 0.15],
    tint: 'ink',
    bevel: 0.012,
    skip: 'z- y-',
  });
  for (let y = 0.5; y < h - 0.5; y += 0.46)
    b.lathe('steel', {
      at: [x, y, 0.108],
      rot: [Math.PI / 2, 0, 0],
      profile: [
        [0.024, 0],
        [0.022, 0.012],
        [0, 0.018],
      ],
      seg: 6,
    });
  b.extrude('enamel', {
    tint: 'oxide',
    at: [x + 0.03, h - 0.42, 0.1],
    ry: -Math.PI / 2,
    shape: [
      [0, 0],
      [0.3, 0.42],
      [0, 0.42],
    ],
    d: 0.06,
  });
}
function fuse(b, x, y, rng) {
  b.at({ x, y }, () => {
    b.box('enamel', { size: [0.5, 0.66, 0.16], at: [0, 0, 0.08], tint: 'celadon', bevel: 0.018, skip: 'z-' }).box('enamel', {
      size: [0.44, 0.6, 0.014],
      at: [0, 0.03, 0.165],
      tint: 'celadon',
      bevel: 0.006,
      skip: 'z-',
    });
    b.box('brass', { at: [0.17, 0.3, 0.176], size: [0.02, 0.1, 0.02], bevel: 0.004 });
    sign(b, rng.pick(['LIVE\nWIND', 'NO. ' + rng.int(2, 88), 'DO NOT\nSTRIKE', 'STOP 7', 'FUSES']), {
      at: [-0.04, 0.4, 0.174],
      h: 0.12,
      w: 0.24,
      style: 'small',
      bg: '#c98f2c',
    });
    b.tube('steel', {
      path: [
        [-0.1, 0.66, 0.07],
        [-0.1, 1.6, 0.07],
      ],
      r: 0.016,
      radial: 6,
    }).tube('steel', {
      path: [
        [0.08, 0.66, 0.07],
        [0.08, 1.6, 0.07],
      ],
      r: 0.016,
      radial: 6,
    });
  });
}
function conduit(b, x, h, rng) {
  for (let i = 0; i < 3; i++)
    b.tube('steel', {
      path: [
        [x + i * 0.06, 0.16, 0.03],
        [x + i * 0.06, h - 0.3, 0.03],
      ],
      r: 0.017,
      radial: 6,
      seg: 2,
    });
  for (const y of [0.8, 1.7, 2.4]) if (y < h - 0.4) b.box('iron', { at: [x + 0.06, y, 0.03], size: [0.2, 0.03, 0.06], tint: 'ink', bevel: 0.004 });
  if (rng.chance(0.5)) valve(b, { at: [x + 0.06, 1.3, 0.05] });
}

/** GREAT: the concourse. Fluted cream bays between clustered pipes, green dado, brass, barrel vault. */
STYLES.great = {
  surf: 'stone',
  floor(b, r) {
    const { x, z, y } = r,
      m = 0.9;
    b.quad('terrazzo', {
      p: [
        [x[0] + m, y, z[1] - m],
        [x[1] - m, y, z[1] - m],
        [x[1] - m, y, z[0] + m],
        [x[0] + m, y, z[0] + m],
      ],
      seg: 0.75,
    });
    for (const [a, c, e, f] of [
      [x[0], x[1], z[0], z[0] + m],
      [x[0], x[1], z[1] - m, z[1]],
      [x[0], x[0] + m, z[0] + m, z[1] - m],
      [x[1] - m, x[1], z[0] + m, z[1] - m],
    ])
      b.quad('terrazzo', {
        tint: 'bottle',
        gloss: 0.9,
        p: [
          [a, y, f],
          [c, y, f],
          [c, y, e],
          [a, y, e],
        ],
        seg: 0.75,
      });
    for (const s of [0, 1]) {
      b.box('brass', { at: [x[s] + (s ? -m : m), y - 0.02, (z[0] + z[1]) / 2], size: [0.035, 0.024, r.d - m * 2], bevel: 0.002 });
      b.box('brass', { at: [(x[0] + x[1]) / 2, y - 0.02, z[s] + (s ? -m : m)], size: [r.w - m * 2, 0.024, 0.035], bevel: 0.002 });
    }
    b.wall({ at: [(x[0] + x[1]) / 2, y - 0.4, (z[0] + z[1]) / 2], size: [r.w + 0.7, 0.4, r.d + 0.7], surf: 'stone' });
  },
  wall(b, w, { rng, room }) {
    const H = w.h,
      D = 1.5,
      F = H - 0.95;
    for (const s of w.segs) {
      if (s.y0 < D) face(b, 'enamel', s.x0, s.x1, s.y0, Math.min(D, s.y1), { tint: 'bottle', gloss: 0.7 });
      if (s.y1 > D) face(b, 'enamel', s.x0, s.x1, Math.max(D, s.y0), s.y1, { tint: 'bone' });
    }
    rail(
      b,
      'terrazzo',
      w,
      0,
      [
        [0.09, 0],
        [0.09, 0.2],
        [0.05, 0.25],
        [0, 0.25],
      ],
      { tint: 'slate' },
    );
    rail(
      b,
      'brass',
      w,
      D - 0.05,
      [
        [0, 0],
        [0.05, 0.015],
        [0.065, 0.045],
        [0.05, 0.075],
        [0.03, 0.1],
        [0, 0.1],
      ],
      { crease: 1.0 },
    );
    rail(b, 'brass', w, F, [
      [0, 0],
      [0.03, 0.01],
      [0.03, 0.05],
      [0, 0.06],
    ]);
    rail(
      b,
      'enamel',
      w,
      H - 0.5,
      [
        [0, 0],
        [0.05, 0],
        [0.09, 0.05],
        [0.09, 0.09],
        [0.16, 0.14],
        [0.24, 0.17],
        [0.36, 0.2],
        [0.36, 0.3],
        [0.33, 0.33],
        [0.33, 0.37],
        [0.08, 0.37],
        [0.08, 0.5],
      ],
      { tint: 'cream', crease: 0.4 },
    );
    const bay = room.bay || 4;
    for (const s of w.full) {
      const L = s.x1 - s.x0,
        n = Math.max(1, Math.round(L / bay));
      for (let i = 0; i < n; i++) {
        const a = s.x0 + (L * i) / n,
          c = s.x0 + (L * (i + 1)) / n;
        if (c - a < 1.1) continue;
        flutes(b, a + 0.5, c - 0.5, D + 0.22, F - 0.16);
        for (const q of [0.32, 0.68]) frame(b, a + (c - a) * q, 0.36, (c - a) * 0.3, 0.86);
      }
      for (let i = 0; i <= n; i++) {
        const x = s.x0 + (L * i) / n;
        if (i === 0 && s.x0 < 0.01) continue;
        if (i === n && s.x1 > w.len - 0.01) continue;
        cluster(b, x, H);
      }
    }
    if (room.strip !== false && !w.cuts.some((c) => c.y1 > H - 0.3)) {
      b.glow('box', { at: [w.len / 2, H - 0.14, 0.16], size: [w.len - 0.5, 0.03, 0.1], tint: 0xffe9cc, power: 3 });
      b.light({
        type: 'tube',
        at: [0.6, H - 0.02, 0.32],
        to: [w.len - 0.6, H - 0.02, 0.32],
        color: 0xffe8ca,
        power: (room.strip || 1) * w.len * 0.5,
        range: 8,
        clear: 0.2,
      });
    }
  },
  ceiling(b, r) {
    const alongZ = r.d >= r.w,
      L = alongZ ? r.d : r.w,
      W = alongZ ? r.w : r.d;
    b.at(
      { x: alongZ ? (r.x[0] + r.x[1]) / 2 : r.x[0], y: r.y + r.h, z: alongZ ? r.z[0] : (r.z[0] + r.z[1]) / 2, ry: alongZ ? -Math.PI / 2 : 0 },
      () => vault(b, L, W, r.rise || 0.01, r.bay || 4, r),
    );
  },
  lamps(b, r) {
    const alongZ = r.d >= r.w,
      L = alongZ ? r.d : r.w,
      bay = r.bay || 4,
      n = Math.max(1, Math.round(L / (bay * 2)));
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n) * L;
      chandelier(b, {
        at: alongZ ? [(r.x[0] + r.x[1]) / 2, r.y + r.top - 0.05, r.z[0] + t] : [r.x[0] + t, r.y + r.top - 0.05, (r.z[0] + r.z[1]) / 2],
        drop: r.top - (r.lampY || Math.min(r.h - 1.2, 5.4)),
        power: r.lamp ?? 15,
      });
      beacon(b, {
        at: alongZ ? [r.x[0] + 0.4, r.y + r.h - 0.55, r.z[0] + t] : [r.x[0] + t, r.y + r.h - 0.55, r.z[0] + 0.4],
        up: true,
        power: 14,
        range: 16,
      });
    }
  },
};
export function flutes(b, x0, x1, y0, y1, o = {}) {
  const n = Math.max(2, Math.round((x1 - x0) / (o.pitch || 0.26))),
    p = (x1 - x0) / n,
    r = p * 0.36;
  for (let i = 0; i < n; i++) {
    const x = x0 + p * (i + 0.5);
    b.lathe('enamel', {
      at: [x, y0, -r * 0.35],
      tint: o.tint || 'cream',
      arc: [-1.22, 1.22],
      profile: [
        [0.001, 0],
        [r, r * 0.9],
        [r, y1 - y0 - r * 0.9],
        [0.001, y1 - y0],
      ],
      seg: b.detail ? 7 : 4,
      crease: 0.9,
      vseg: 1.3,
    });
  }
}
function frame(b, x, y, w, h) {
  const f = 0.05,
    z = 0.012,
    t = { tint: 'deepgreen', bevel: 0.01, skip: 'z-' };
  b.box('enamel', { at: [x, y, z], size: [w, f, 0.03], ...t }).box('enamel', { at: [x, y + h - f, z], size: [w, f, 0.03], ...t });
  for (const s of [-1, 1]) b.box('enamel', { at: [x + s * (w / 2 - f / 2), y + f, z], size: [f, h - f * 2, 0.03], ...t });
}
/** Clustered pipe column against a wall. */
export function cluster(b, x, h, o = {}) {
  const R = o.r || 0.17;
  b.at({ x, z: 0.05 }, () => {
    b.box('terrazzo', { size: [0.92, 0.34, 0.42], at: [0, 0, 0.12], tint: 'slate', bevel: 0.03, skip: 'z- y-' });
    for (const [dx, dz, r, t] of [
      [0, 0.17, R, 'cream'],
      [-0.29, 0.06, R * 0.74, 'cream'],
      [0.29, 0.06, R * 0.74, 'cream'],
    ]) {
      b.lathe('enamel', {
        at: [dx, 0.34, dz],
        tint: t,
        profile: [
          [r, 0],
          [r, h - 0.86],
        ],
        seg: 14,
        vseg: 1.3,
      });
      for (const y of [0.36, 1.46, h - 1.12])
        b.lathe('brass', {
          at: [dx, y, dz],
          profile: [
            [r, 0],
            [r + 0.02, 0.012],
            [r + 0.026, 0.05],
            [r + 0.02, 0.088],
            [r, 0.1],
          ],
          seg: 14,
        });
    }
    b.box('enamel', { at: [0, h - 0.55, 0.12], size: [0.98, 0.18, 0.5], tint: 'cream', bevel: 0.03, skip: 'z-' });
    b.wall({ size: [0.86, h, 0.5], at: [0, 0, 0.1] });
  });
}
/** Barrel vault with ribs and coffers. Local frame: x along, z across, y = 0 at the springing line. */
export function vault(b, L, W, rise, bay, o = {}) {
  const n = b.detail ? 14 : 8,
    R = (W * W) / (8 * rise) + rise / 2,
    a = Math.asin(Math.min(1, W / 2 / R)),
    pt = (t, k = 0) => {
      const q = -a + 2 * a * t;
      return [Math.cos(q) * (R - k) - (R - rise), Math.sin(q) * (R - k)];
    };
  for (let i = 0; i < n; i++) {
    const p = pt(i / n),
      q = pt((i + 1) / n);
    b.quad('enamel', {
      tint: o.vaultTint || 'bone',
      p: [
        [0, p[0], p[1]],
        [0, q[0], q[1]],
        [L, q[0], q[1]],
        [L, p[0], p[1]],
      ].reverse(),
      seg: 1.3,
    });
  }
  const nb = Math.max(1, Math.round(L / bay));
  for (let k = 0; k <= nb; k++) {
    const x = Math.min(L - 0.14, Math.max(0.14, (L * k) / nb));
    b.at({ x, ry: Math.PI / 2 }, () => {});
    const path = [];
    for (let i = 0; i <= n; i++) {
      const p = pt(i / n);
      path.push(p);
    }
    ribArc(b, x, path, 0.24, 0.2);
  }
  for (const t of [0.27, 0.5, 0.73]) {
    const p = pt(t, 0.02);
    b.box('brass', { at: [L / 2, p[0] - 0.02, p[1]], size: [L, 0.035, 0.06], bevel: 0.008 });
  }
  for (const s of [0, 1])
    for (let i = 0; i < n; i++) {
      const x = s ? L : 0,
        p = pt(i / n),
        q = pt((i + 1) / n),
        c = [
          [x, 0, p[1]],
          [x, 0, q[1]],
          [x, Math.max(0.001, q[0]), q[1]],
          [x, Math.max(0.001, p[0]), p[1]],
        ];
      b.quad('enamel', { tint: 'cream', p: s ? c : [c[1], c[0], c[3], c[2]], seg: 0.8, nu: 1 });
    }
  b.wall({ at: [L / 2, rise + 0.12, 0], size: [L + 0.7, 0.4, W + 0.7], noNav: true });
  for (const s of [-1, 1]) b.wall({ at: [L / 2, 0, s * (W / 2 + 0.1)], size: [L + 0.7, rise, 0.4], noNav: true });
}
function ribArc(b, x, path, w, d) {
  const pos = [],
    nor = [],
    idx = [],
    n = path.length,
    C = [];
  for (let i = 0; i < n; i++) {
    const p = path[Math.max(0, i - 1)],
      q = path[Math.min(n - 1, i + 1)],
      t = [q[0] - p[0], q[1] - p[1]],
      l = Math.hypot(...t);
    C.push([-t[1] / l, t[0] / l]);
  }
  for (const [sx, off, k] of [
    [-1, 0, 0],
    [1, 0, 0],
    [0, d, 1],
  ])
    for (let i = 0; i < n; i++) {
      const p = path[i],
        c = C[i];
      if (k)
        for (const s of [-1, 1]) {
          pos.push(x + (s * w) / 2, p[0] + c[0] * d, p[1] + c[1] * d);
          nor.push(0, c[0], c[1]);
        }
      else
        for (const o of [0, d]) {
          pos.push(x + (sx * w) / 2, p[0] + c[0] * o, p[1] + c[1] * o);
          nor.push(sx, 0, 0);
        }
    }
  const add = (o, f) => {
    for (let i = 0; i < n - 1; i++) {
      const a = o + i * 2,
        q = f ? [a, a + 1, a + 3, a, a + 3, a + 2] : [a, a + 3, a + 1, a, a + 2, a + 3];
      idx.push(...q);
    }
  };
  add(0, false);
  add(n * 2, true);
  add(n * 4, false);
  b.mesh('enamel', { tint: 'oxide', pos, nor, idx, uv: pos.reduce((u, v, i) => (i % 3 === 0 ? [...u, pos[i] + pos[i + 2], pos[i + 1]] : u), []) });
}
export function chandelier(b, o) {
  const r = o.r || 0.95;
  b.at([o.at[0], o.at[1] - o.drop, o.at[2]], () => {
    b.cyl('brass', { r: 0.035, h: o.drop, seg: 8, caps: false });
    b.torus('brass', { at: [0, 0.02, 0], R: r, r: 0.04, seg: 32, tubeSeg: 8 }).torus('brass', {
      at: [0, 0.3, 0],
      R: r * 0.55,
      r: 0.022,
      seg: 24,
      tubeSeg: 7,
    });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      b.tube('brass', {
        path: [
          [0, 0.5, 0],
          [Math.cos(a) * r * 0.5, 0.36, Math.sin(a) * r * 0.5],
          [Math.cos(a) * r, 0.03, Math.sin(a) * r],
        ],
        r: 0.012,
        radial: 6,
        bend: 0.2,
      });
      globe(b, { at: [Math.cos(a) * r, -0.18, Math.sin(a) * r], r: 0.16, light: false, glow: 3.2 });
    }
    b.lathe('brass', {
      profile: [
        [0, 0.3],
        [0.06, 0.34],
        [0.09, 0.44],
        [0.05, 0.56],
        [0.03, 0.62],
      ],
      seg: 12,
    });
    globe(b, { at: [0, 0.08, 0], r: 0.24, light: false, glow: 3.4 });
    b.light({ at: [0, -0.35, 0], color: 0xffe9cf, power: o.power || 14, range: o.range || 15, size: 0.7, clear: 0.8 });
    b.light({ at: [0, 0.8, 0], color: 0xffe9cf, power: (o.power || 14) * 0.35, range: 9, size: 0.4, clear: 0.6 });
  });
}
