// Small hardware used all over the front-of-house decks: pipes, rails, keys, knobs, lamps.
// Everything here works with a room Builder and, unless it says otherwise, with a ModelBuilder too.
import { TAU, arcPts, arcN, isModel, label, lod, mt, prop, shine, spoke } from './util.js';

const HALF = Math.PI / 2;

// ---- organ pipes ----------------------------------------------------------------------------------------
/**
 * One display pipe standing on its toe, mouth toward +z. r radius, h total height, foot = height of the mouth.
 * mat 'brass' or 'enamel' (with tint). arc: true draws only the front two thirds, for pipes against a wall.
 */
export function pipe(b, o) {
  const { r, h } = o;
  const m = o.mat || 'brass';
  const f = o.foot || Math.min(h * 0.24, 1.5);
  const t = m === 'enamel' ? o.tint || 'cream' : o.tint;
  prop(b, o, () => {
    b.lathe(m, {
      tint: t,
      gloss: o.gloss,
      arc: o.arc === false ? undefined : [-2.0, 2.0],
      profile: [
        [r * 0.2, 0],
        [r * 0.26, f * 0.08],
        [r * 0.98, f * 0.96],
        [r, f],
        [r, h - r * 0.5],
        [r * 1.06, h - r * 0.42],
        [r * 1.06, h],
      ],
      seg: o.seg || lod(b, 9, 6),
      vseg: o.vseg || 1.7,
      crease: 0.5,
    });
    // the mouth: a dark slot under a pressed shield
    const w = r * 1.36;
    b.box('iron', { at: [0, f * 1.0, r * 0.9], size: [w, r * 0.36, r * 0.2], tint: 'ink', bevel: 0, skip: 'z- x- x+' });
    const y0 = f + r * 0.36;
    const y1 = f + r * 2.7;
    const z0 = r * 1.015;
    const z1 = r * 1.03;
    const lip = o.lip || (m === 'enamel' ? 'brass' : m);
    b.mesh(lip, {
      tint: lip === 'enamel' ? t : null,
      gloss: 0.8,
      pos: [
        -w / 2, y0, z0 - r * 0.24, w / 2, y0, z0 - r * 0.24, w * 0.42, y0 + r * 1.2, z1 - r * 0.12, 0, y1, z1, -w * 0.42, y0 + r * 1.2,
        z1 - r * 0.12,
      ],
      nor: [-0.2, -0.22, 0.95, 0.2, -0.22, 0.95, 0.35, -0.1, 0.93, 0, 0, 1, -0.35, -0.1, 0.93],
      uv: [0, 0, w, 0, w, r, w / 2, r * 2, 0, r],
      idx: [0, 1, 2, 0, 2, 4, 4, 2, 3],
    });
  });
}

/** A row of pipes along +x, standing on y = 0. o: n, w (total width), top(t) -> height, r(t), mat(i), foot(t), z(t). */
export function pipeRow(b, o) {
  const n = o.n;
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0.5;
    const r = typeof o.r === 'function' ? o.r(t, i) : o.r || (o.w / n) * 0.46;
    const m = o.mat ? o.mat(i, t) : i % 2 ? 'brass' : 'enamel';
    pipe(b, {
      at: [-o.w / 2 + (o.w * (i + 0.5)) / n, 0, o.z ? o.z(t, i) : 0],
      r,
      h: typeof o.top === 'function' ? o.top(t, i) : o.top,
      foot: o.foot ? (typeof o.foot === 'function' ? o.foot(t, i) : o.foot) : undefined,
      mat: m,
      tint: o.tint,
      seg: o.seg,
      arc: o.arc,
      vseg: o.vseg,
    });
  }
}

// ---- brass rails --------------------------------------------------------------------------------------------
/** Turned brass upright, h tall. */
export function post(b, o) {
  const h = o.h || 1.05;
  const r = o.r || 0.019;
  if (!b.detail) return b.lathe(o.mat || 'brass', { at: o.at, profile: [[r * 2.2, 0], [r, 0.05], [r, h]], seg: 5, crease: 0.9 });
  b.lathe(o.mat || 'brass', {
    at: o.at,
    profile: [
      [r * 2.6, 0],
      [r * 2.4, 0.018],
      [r * 1.1, 0.04],
      [r, h * 0.5],
      [r * 1.7, h * 0.52],
      [r, h * 0.54],
      [r, h - 0.03],
    ],
    seg: o.seg || lod(b, 7, 5),
    crease: 0.9,
  });
}
/** Polished rail along [x, z] points at floor height y. o: h, every, mid (extra rails), solid (default true). */
export function brassRail(b, pts, y, o = {}) {
  const h = o.h || 1.02;
  const P = pts.map((p) => [p[0], y + h, p[1]]);
  b.tube('brass', { path: P, r: o.r || 0.028, radial: lod(b, 8, 6), bend: o.bend ?? 0.12, seg: o.seg || 2, caps: true });
  for (const m of o.mid || [0.5]) b.tube('brass', {
    path: pts.map((p) => [p[0], y + h * m, p[1]]), r: 0.012, radial: 5, bend: o.bend ?? 0.12, seg: 2.5,
  });
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i];
    const [cx, cz] = pts[i + 1];
    const L = Math.hypot(cx - ax, cz - az);
    const n = Math.max(1, Math.round(L / (o.every || 1.5)));
    for (let k = i ? 1 : 0; k <= n; k++) post(b, { at: [ax + ((cx - ax) * k) / n, y, az + ((cz - az) * k) / n], h });
    if (o.solid !== false) railWall(b, ax, az, cx, cz, y, h);
  }
}
function railWall(b, ax, az, cx, cz, y, h) {
  if (isModel(b)) return;
  b.wall({
    at: [(ax + cx) / 2, y, (az + cz) / 2],
    ry: Math.atan2(-(cz - az), cx - ax),
    size: [Math.hypot(cx - ax, cz - az) + 0.05, h, 0.08],
    see: true,
    noNav: true,
    shot: false,
  });
}
/** The same rail round a curve about the frame's origin. */
export function arcRail(b, o) {
  const n = arcN(o.r, o.a0, o.a1, 1.1);
  const h = o.h || 1.02;
  const y = o.y || 0;
  b.tube('brass', { path: arcPts(o.r, o.a0, o.a1, n, y + h), r: 0.028, radial: lod(b, 8, 6), bend: 0, seg: 9, caps: true });
  for (const m of o.mid || [0.5]) b.tube('brass', { path: arcPts(o.r, o.a0, o.a1, n, y + h * m), r: 0.012, radial: 5, bend: 0, seg: 9 });
  const k = Math.max(1, Math.round((Math.abs(o.a1 - o.a0) * o.r) / (o.every || 1.5)));
  for (let i = 0; i <= k; i++) {
    const a = o.a0 + ((o.a1 - o.a0) * i) / k;
    post(b, { at: [Math.sin(a) * o.r, y, Math.cos(a) * o.r], h });
  }
  if (o.solid !== false) {
    const P = arcPts(o.r, o.a0, o.a1, Math.ceil(n / 2), y);
    for (let i = 0; i < P.length - 1; i++) railWall(b, P[i][0], P[i][2], P[i + 1][0], P[i + 1][2], y, h);
  }
}

// ---- keys ------------------------------------------------------------------------------------------------------
const SHARP = [1, 1, 0, 1, 1, 1, 0]; // does natural i have a sharp on its right (C D E F G A B)
/**
 * A manual. x along the keys, tops at y = 0, fronts at z = 0, running back to -d. n naturals starting on C.
 * curve: radius of the bow, with the player at its centre. fine: bevel the keys (for the organ).
 */
export function keys(b, o) {
  const n = o.n || 36;
  const kw = o.kw || 0.0235;
  const d = o.d || 0.145;
  const R = o.curve || 0;
  const place = (x, fn) => {
    if (!R) return b.at({ x }, fn);
    const a = x / R;
    b.at({ x: Math.sin(a) * R, z: R - Math.cos(a) * R, ry: -a }, fn);
  };
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * kw;
    place(x, () => {
      b.box('enamel', {
        at: [0, -0.02, -d / 2],
        size: [kw - 0.0022, 0.02, d],
        tint: o.white || 'ivory',
        gloss: 0.55,
        bevel: o.fine ? 0.0022 : 0.0015,
        skip: o.fine ? 'y- z-' : 'y- z- x- x+',
      });
    });
    if (i < n - 1 && SHARP[(i + (o.from || 0)) % 7])
      place(x + kw / 2, () =>
        b.box('enamel', {
          at: [0, -0.004, -d * 0.66],
          size: [kw * 0.52, 0.0155, d * 0.66],
          tint: 'ink',
          gloss: 0.5,
          bevel: o.fine ? 0.003 : 0.002,
          skip: 'y- z-',
        }),
      );
  }
}

// ---- controls -----------------------------------------------------------------------------------------------------
/** Drawstop knob pulling toward +z. out: how far it is drawn. face: colour of the porcelain. */
export function knob(b, o) {
  const r = o.r || 0.019;
  const l = o.out ?? 0.03;
  if (o.cheap) {
    // for boards with dozens: a stem that swells into the head, and a flat face
    const q = { seg: lod(b, 8, 6), crease: 1.1 };
    b.lathe(mt(b, o.wood || 'walnut'), { at: o.at, rot: [HALF, 0, 0], tint: o.tint, profile: [[r * 0.45, 0], [r * 0.5, l], [r, l + r * 0.7]], ...q });
    b.lathe('enamel', {
      at: [o.at[0], o.at[1], o.at[2] + l + r * 0.7], rot: [HALF, 0, 0], tint: o.face || 'ivory', gloss: 0.5, profile: [[r, 0], [0, r * 0.22]],
      ...q,
    });
    return;
  }
  b.lathe(mt(b, o.wood || 'walnut'), {
    at: o.at,
    rot: [HALF, 0, 0],
    tint: o.tint,
    profile: [
      [r * 0.5, 0],
      [r * 0.45, l],
      [r * 0.95, l + r * 0.35],
      [r * 1.02, l + r * 0.8],
      [r * 0.9, l + r * 1.1],
    ],
    seg: o.seg || lod(b, 9, 6),
    crease: 1.1,
  });
  b.lathe('enamel', {
    at: [o.at[0], o.at[1], o.at[2] + l + r * 1.08],
    rot: [HALF, 0, 0],
    tint: o.face || 'ivory',
    gloss: 0.5,
    profile: [
      [r * 0.92, 0],
      [r * 0.7, r * 0.12],
      [0, r * 0.18],
    ],
    seg: o.seg || lod(b, 9, 6),
    crease: 1.2,
  });
}
/** Tilting stop tablet hung from its top edge, facing +z. */
export function tablet(b, o) {
  const w = o.w || 0.021;
  const h = o.h || 0.058;
  b.box('enamel', {
    at: o.at, rot: [o.on ? 0.34 : -0.05, 0, 0], size: [w, h, 0.007], tint: o.tint || 'ivory', gloss: 0.5, bevel: 0.0028, skip: 'z-',
  });
}
/** Domed jewel in a brass collar, facing +z. on: lit. */
export function jewel(b, o) {
  const r = o.r || 0.014;
  prop(b, o, () => {
    b.lathe('brass', {
      rot: [HALF, 0, 0],
      profile: [
        [r * 1.5, 0],
        [r * 1.45, r * 0.4],
        [r * 1.05, r * 0.5],
      ],
      seg: lod(b, 9, 6),
    });
    const s = { rot: [HALF, 0, 0], at: [0, 0, r * 0.1], r, sy: 0.8, from: 0, seg: lod(b, 8, 6), rings: 3, tint: o.tint || 0xffb648 };
    if (o.on === false) b.sphere(mt(b, 'enamel'), { ...s, gloss: 0.3 });
    else shine(b, 'sphere', { ...s, power: o.power || 2.6, flicker: o.flicker, pulse: o.pulse, group: o.group });
  });
}
/** Brass lever with a coloured grip, rising from a slot. lean in radians toward +z. */
export function lever(b, o) {
  const h = o.h || 0.16;
  prop(b, o, () => {
    b.box('iron', { at: [0, 0, 0], size: [0.024, 0.004, 0.11], tint: 'ink', bevel: 0.001 });
    b.at({ rx: o.lean ?? 0.3 }, () => {
      b.cyl('brass', { r: 0.0055, h, seg: 6, caps: false });
      b.lathe('enamel', {
        at: [0, h - 0.01, 0],
        tint: o.tint || 'oxblood',
        gloss: 0.6,
        profile: [
          [0.006, 0],
          [0.013, 0.012],
          [0.0145, 0.03],
          [0.009, 0.046],
          [0, 0.05],
        ],
        seg: lod(b, 8, 6),
        crease: 1.2,
      });
    });
  });
}

// ---- lamps ----------------------------------------------------------------------------------------------------------
/** Desk lamp: brass stem, green glass trough. Shade runs along x and throws light down and toward +z. */
export function readingLamp(b, o) {
  const w = o.w || 0.27;
  const h = o.h || 0.36;
  prop(b, o, () => {
    b.lathe('brass', {
      profile: [
        [0.075, 0],
        [0.073, 0.012],
        [0.03, 0.026],
        [0.011, 0.045],
        [0.009, h - 0.09],
        [0.016, h - 0.075],
        [0.009, h - 0.055],
      ],
      seg: lod(b, 12, 8),
      crease: 0.9,
    });
    b.tube('brass', {
      path: [
        [0, h - 0.06, 0],
        [0, h + 0.012, 0],
        [0, h + 0.012, 0.05],
      ],
      r: 0.007,
      radial: 5,
      bend: 0.03,
    });
    // the glass: outside glows green, inside is the bright strip
    const R = 0.062;
    const n = lod(b, 7, 5);
    const pts = Array.from({ length: n + 1 }, (_, i) => {
      const a = -0.35 + (i / n) * 2.55;
      return [Math.cos(a) * R, Math.sin(a) * R];
    });
    b.at({ y: h - 0.045, z: 0.05 }, () => {
      const pos = [];
      const nor = [];
      const uv = [];
      const idx = [];
      for (const s of [-1, 1])
        pts.forEach(([z, y], i) => {
          pos.push((s * w) / 2, y, z);
          nor.push(0, y / R, z / R);
          uv.push(s, i / n);
        });
      const N = pts.length;
      for (let i = 0; i < n; i++) idx.push(i, N + i, N + i + 1, i, N + i + 1, i + 1);
      shine(b, 'mesh', { tint: o.shade || 0x2a8450, power: o.shadeGlow ?? 0.42, pos, nor, uv, idx, group: o.group });
      for (const s of [-1, 1])
        b.box('brass', { at: [(s * w) / 2, -0.024, 0.012], size: [0.008, R + 0.022, R * 1.7], bevel: 0.003 });
      shine(b, 'box', { at: [0, -0.006, 0.014], size: [w - 0.03, 0.012, 0.03], tint: 0xffe3b0, power: o.glow || 4.5, group: o.group });
    });
    if (o.light !== false && !isModel(b))
      b.light({ at: [0, h - 0.09, 0.09], color: o.color || 0xffdca6, power: o.power ?? 0.9, range: o.range || 3.4, size: 0.12, clear: 0.2 });
  });
}
/** Little brass-hooded lamp that washes a picture or a nameplate from above, facing +z. w long. */
export function pictureLamp(b, o) {
  const w = o.w || 0.5;
  prop(b, o, () => {
    for (const x of [-w * 0.3, w * 0.3])
      b.tube('brass', {
        path: [
          [x, -0.06, 0],
          [x, 0.05, 0.03],
          [x, 0.05, 0.19],
        ],
        r: 0.007,
        radial: 5,
        bend: 0.05,
      });
    b.lathe('brass', {
      at: [-w / 2, 0.05, 0.2], rot: [0, 0, -HALF], profile: [[0.001, 0], [0.034, 0.002], [0.034, w - 0.002], [0.001, w]], seg: 8,
      arc: [-0.6, 3.4],
    });
    shine(b, 'box', { at: [0, 0.03, 0.2], size: [w - 0.03, 0.012, 0.03], tint: 0xffe2b4, power: 4, group: o.group });
    if (o.light !== false && !isModel(b))
      b.light({
        type: 'spot', at: [0, 0.02, 0.34], dir: [0, -1, -0.42], angle: 0.95, soft: 0.4, color: 0xffdca8, power: o.power ?? 1.5,
        range: o.range || 3, clear: 0.25,
      });
  });
}
/** Milk-glass bowl on a brass bracket that throws its light up the wall. Wall frame: +z into the room. */
export function sconce(b, o) {
  const r = o.r || 0.15;
  const out = o.out || 0.2;
  prop(b, o, () => {
    b.lathe('brass', { rot: [HALF, 0, 0], at: [0, -0.12, 0], profile: [[0.075, 0], [0.07, 0.014], [0.03, 0.03], [0, 0.034]], seg: lod(b, 10, 7) });
    b.tube('brass', {
      path: [
        [0, -0.12, 0.02],
        [0, -0.17, out * 0.55],
        [0, -0.1, out],
      ],
      r: 0.011,
      radial: 6,
      bend: 0.08,
    });
    b.lathe('brass', { at: [0, -0.12, out], profile: [[0.012, 0], [0.04, 0.02], [r * 0.55, 0.045]], seg: lod(b, 12, 8) });
    shine(b, 'lathe', {
      at: [0, -0.1, out],
      tint: o.color || 0xffe6c4,
      power: o.glow ?? 2.4,
      group: o.group,
      flicker: o.flicker,
      profile: [
        [r * 0.4, 0],
        [r * 0.82, r * 0.35],
        [r, r * 0.85],
        [r * 0.93, r * 0.86],
        [r * 0.5, r * 0.4],
        [0, r * 0.3],
      ],
      seg: lod(b, 12, 8),
      crease: 1.2,
    });
    if (o.light !== false && !isModel(b)) {
      b.light({ at: [0, r * 0.75, out], color: o.color || 0xffdcae, power: o.power ?? 2.6, range: o.range || 6, size: r, clear: r + 0.25 });
    }
  });
}
/** Brass speaking tube: a flared mouth on a stalk, with a whistle on a chain. Mouth toward +z. */
export function speakingTube(b, o) {
  const h = o.h || 1.3;
  prop(b, o, () => {
    b.tube('brass', {
      path: [
        [0, 0, -0.05],
        [0, h - 0.1, -0.05],
        [0, h, 0.05],
      ],
      r: 0.022,
      radial: lod(b, 8, 6),
      bend: 0.1,
      seg: 1.2,
    });
    b.lathe('brass', {
      at: [0, h - 0.012, 0.03],
      rot: [HALF - 0.12, 0, 0],
      profile: [
        [0.023, 0],
        [0.026, 0.03],
        [0.042, 0.062],
        [0.058, 0.08],
        [0.054, 0.082],
        [0.02, 0.03],
        [0.0, 0.028],
      ],
      seg: lod(b, 12, 8),
    });
    if (o.cork) b.cyl(mt(b, 'cloth'), { at: [0, h + 0.002, 0.07], rot: [HALF - 0.12, 0, 0], r: 0.036, r2: 0.043, h: 0.06, tint: 'ochre', seg: 9 });
    b.cyl('brass', { at: [0, 0, -0.05], r: 0.045, h: 0.016, seg: 9, bevel: 0.004 });
    if (o.text) label(b, o.text, { at: [0, h - 0.19, -0.026], h: 0.04, w: 0.13, bg: '#c79a45', fg: '#1b1d1c' });
  });
}
/** Round thing on a stem that says where the light should fall: little helper for frames of keys and wheels. */
export function ringOf(b, n, r, fn) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    fn(a, Math.cos(a) * r, Math.sin(a) * r, i);
  }
}
/** Repeat fn along a curve: fn(i, a) runs in a spoke frame. */
export function alongArc(b, r, a0, a1, n, fn, y = 0) {
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * (i + 0.5)) / n;
    spoke(b, a, r, () => fn(i, a), y);
  }
}
