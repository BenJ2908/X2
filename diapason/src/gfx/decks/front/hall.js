// Deck style "great", second version: the concourse.
//
// One idea carries the room. Every column is an organ pipe. Its mouth is lit, and at the top it opens into a trumpet bell
// that throws light up the rib above. The vault is ruled like a stave, with one brass note on it for each world of the
// Unison, all on the same line. There are forty-one places and forty notes.
//
// Options that existed before still work: bay, strip, lamp, lampY, rise, vaultTint. New ones are listed over the style.
import { STYLES, beacon, face, rail, sign, floorSign } from '../../kit.js';
import { archNormals, archSweep, fan, lod, polished, TAU } from './util.js';
import './signs.js';

const HALF = Math.PI / 2;
const DADO = 1.42;
const FRIEZE = 0.6;
/** Height of the wall lamps' mouths, for lining other things up with them. */
export const HALL = { dado: DADO, mouth: 1.98, frieze: (h) => friezeAt(h) };

const isTall = (h) => h >= 6.4;
/** Underside of the emblem frieze: half way up a tall wall, just under the cornice of a low one. */
const friezeAt = (h) => (isTall(h) ? Math.min(4.7, h * 0.56) : h - 0.5 - FRIEZE - 0.04);
const spread = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

// ---- pieces of wall --------------------------------------------------------------------------------------
/**
 * Half-round reeds standing in a row like a case of pipes, each with its own height and a small dark mouth.
 * top(t) gives the height across the panel, t from 0 to 1. o: pitch, mouth (height), gilt (every nth in brass), tint, y
 */
export function reeds(b, x0, x1, y0, top, o = {}) {
  const n = Math.max(3, Math.round((x1 - x0) / (o.pitch || 0.27)));
  const p = (x1 - x0) / n;
  const r = p * 0.45;
  const K = lod(b, 5, 3);
  const A = 1.38;
  const part = (mat, list, tint) => {
    const pos = [];
    const nor = [];
    const uv = [];
    const idx = [];
    for (const i of list) {
      const cx = x0 + p * (i + 0.5);
      const y1 = top((i + 0.5) / n);
      const rows = Math.max(1, Math.ceil((y1 - y0) / 1.5));
      const Y = spread(rows + 1, (j) => [y0 + ((y1 - y0) * j) / rows, 1, 0]);
      Y.push([y1 + r * 0.55, 0.72, 0.6], [y1 + r * 0.9, 0.05, 0.95]);
      const s = pos.length / 3;
      for (const [y, k, up] of Y)
        for (let q = 0; q <= K; q++) {
          const a = -A + (2 * A * q) / K;
          const f = Math.sqrt(1 - up * up);
          pos.push(cx + Math.sin(a) * r * k, y, Math.cos(a) * r * k - r * 0.18);
          nor.push(Math.sin(a) * f, up, Math.cos(a) * f);
          uv.push(cx + a * r, y);
        }
      const W = K + 1;
      for (let j = 0; j < Y.length - 1; j++)
        for (let q = 0; q < K; q++) {
          const c = s + j * W + q;
          idx.push(c, c + 1, c + W + 1, c, c + W + 1, c + W);
        }
    }
    if (idx.length) b.mesh(mat, { tint, pos, nor, uv, idx, gloss: o.gloss });
  };
  const every = o.gilt || 0;
  const all = spread(n, (i) => i);
  part(
    'enamel',
    all.filter((i) => !every || i % every !== every >> 1),
    o.tint || 'cream',
  );
  if (every)
    part(
      'brass',
      all.filter((i) => i % every === every >> 1),
      null,
    );
  if (o.mouth === false) return;
  // mouths: a dark slot, a brass lip over it
  const my = o.mouth || y0 + 0.34;
  const z = r * 0.86;
  const slot = { pos: [], nor: [], uv: [], idx: [] };
  const lip = { pos: [], nor: [], uv: [], idx: [] };
  const w = r * 0.62;
  for (const i of all) {
    const cx = x0 + p * (i + 0.5);
    let s = slot.pos.length / 3;
    slot.pos.push(cx - w, my, z, cx + w, my, z, cx + w, my + r * 0.4, z, cx - w, my + r * 0.4, z);
    lip.pos.push(cx - w, my + r * 0.4, z + 0.004, cx + w, my + r * 0.4, z + 0.004, cx, my + r * 2.1, z + 0.006);
    for (let q = 0; q < 4; q++) slot.nor.push(0, 0, 1);
    for (let q = 0; q < 3; q++) lip.nor.push(0, -0.2, 0.98);
    slot.uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    lip.uv.push(0, 0, 0.1, 0, 0.05, 0.1);
    slot.idx.push(s, s + 1, s + 2, s, s + 2, s + 3);
    s = lip.pos.length / 3 - 3;
    lip.idx.push(s, s + 1, s + 2);
  }
  b.mesh('enamel', { ...slot, tint: 'ink' });
  b.mesh('brass', { ...lip, gloss: 0.8 });
}

/**
 * Column made of one organ pipe: slate foot, toe, lit mouth, trumpet bell with a lamp in it. Wall frame, +z into the room.
 * o: y0 (start higher, for walls with shops in front), r (0.2), mouth (light power, 0 for dark), bell (light power),
 *    strip (oxide pilaster behind), up (direction the bell throws, wall frame), group. About 330 triangles.
 */
export function trumpetPier(b, x, h, o = {}) {
  const r = o.r || 0.2;
  const y0 = o.y0 || 0;
  const zc = r * 0.75;
  const seg = lod(b, 11, 8);
  const A = [-1.95, 1.95];
  const top = h - 0.44;
  const flare = Math.min(1.15, (h - y0) * 0.17);
  b.at({ x }, () => {
    if (o.strip !== false) {
      b.box('enamel', {
        at: [0, y0, 0.01],
        size: [0.84, h - y0 - 0.46, 0.07],
        tint: 'oxide',
        bevel: lod(b, 0.014, 0),
        skip: 'z- y- y+',
        seg: lod(b, 1.5, 2.4),
      });
      for (const s of [-1, 1])
        b.lathe('brass', {
          at: [s * 0.31, y0 + (y0 ? 0 : 0.36), 0.075],
          arc: [-1.7, 1.7],
          profile: [
            [0.045, 0],
            [0.045, top - y0 - 0.75],
          ],
          seg: 5,
          vseg: 2.6,
        });
    }
    const foot = y0 ? y0 : 0.36;
    const m = HALL.mouth;
    if (o.corbel)
      b.lathe('brass', {
        at: [0, y0 - 0.02, zc],
        arc: A,
        profile: [
          [0, -0.16],
          [r * 0.5, -0.1],
          [r * 1.1, 0],
          [r * 1.1, 0.05],
          [r, 0.07],
        ],
        seg,
        crease: 0.8,
      });
    if (!y0) {
      b.box('terrazzo', { at: [0, 0, 0.13], size: [0.88, 0.3, 0.44], tint: 'slate', bevel: 0.035, skip: 'z- y-' });
      b.lathe('brass', {
        at: [0, 0.3, zc],
        arc: A,
        profile: [
          [r * 1.1, 0],
          [r * 1.0, 0.03],
          [r * 0.62, 0.06],
        ],
        seg,
      });
      b.lathe('brass', {
        at: [0, 0, zc],
        arc: A,
        profile: [
          [r * 0.42, 0.34],
          [r * 0.5, 0.5],
          [r * 0.99, m - 0.06],
          [r, m],
        ],
        seg,
        vseg: 0.9,
        crease: 0.7,
      });
    }
    const body = y0 ? y0 : m;
    b.lathe('enamel', {
      at: [0, 0, zc],
      arc: A,
      tint: o.tint || 'cream',
      profile: [
        [r, body],
        [r, top - flare],
      ],
      seg,
      vseg: lod(b, 1.4, 2),
    });
    // the bell
    const F = (t) => r + (0.44 - r) * Math.pow(t, 2.4);
    b.lathe('brass', {
      at: [0, top - flare, zc],
      arc: A,
      profile: [
        ...(b.detail ? spread(6, (i) => i / 5) : [0, 0.4, 0.7, 1]).map((t) => [F(t), flare * t]),
        [0.455, flare + 0.012],
        [0.44, flare + 0.03],
      ],
      seg,
      crease: 0.9,
      gloss: 0.8,
    });
    const collar = lod(
      b,
      [
        [r, 0],
        [r + 0.022, 0.016],
        [r + 0.022, 0.07],
        [r, 0.086],
      ],
      [
        [r + 0.012, 0],
        [r + 0.03, 0.04],
        [r + 0.012, 0.08],
      ],
    );
    for (const y of [y0 ? y0 + 0.3 : m + 0.62, (body + top) / 2 + 0.3, top - flare - 0.09])
      b.lathe('brass', { at: [0, y, zc], arc: A, profile: collar, seg });
    if (!y0) {
      // the mouth is a lamp: a bright slot, a brass lip leaning over it
      const w = r * 1.24;
      const z = zc + r;
      b.box('brass', { at: [0, m - 0.055, zc + r * 0.84], size: [w + 0.03, 0.03, 0.09], bevel: 0.008 });
      b.glow('quad', {
        p: [
          [-w / 2, m - 0.02, z * 0.965],
          [w / 2, m - 0.02, z * 0.965],
          [w / 2, m + 0.085, z * 0.985],
          [-w / 2, m + 0.085, z * 0.985],
        ],
        tint: 0xffd9a4,
        power: o.mouth === 0 ? 0.3 : 3.6,
        group: o.group,
      });
      b.mesh('brass', {
        gloss: 0.7,
        pos: [
          -w / 2,
          m + 0.075,
          z + 0.022,
          w / 2,
          m + 0.075,
          z + 0.022,
          w * 0.44,
          m + 0.26,
          z + 0.006,
          0,
          m + 0.42,
          z + 0.004,
          -w * 0.44,
          m + 0.26,
          z + 0.006,
        ],
        nor: [-0.25, -0.1, 0.96, 0.25, -0.1, 0.96, 0.3, 0, 0.95, 0, 0, 1, -0.3, 0, 0.95],
        uv: [0, 0, 0.2, 0, 0.2, 0.2, 0.1, 0.4, 0, 0.2],
        idx: [0, 1, 2, 0, 2, 4, 4, 2, 3],
      });
      if (o.mouth !== 0)
        b.light({
          at: [0, m + 0.02, z + 0.2],
          color: 0xffd09a,
          power: o.mouth ?? 2.2,
          range: 6.5,
          size: 0.14,
          clear: 0.25,
          group: o.group,
        });
      b.wall({ at: [0, 0, 0.14], size: [0.84, h, 0.46], surf: 'stone' });
    }
    if (o.bell !== 0)
      b.light({
        type: 'spot',
        at: [0, top + 0.12, zc + 0.24],
        dir: o.up || [0, 0.9, 0.44],
        angle: 0.72,
        soft: 0.75,
        color: 0xffd6a0,
        power: o.bell ?? 26,
        range: 11,
        size: 0.3,
        clear: 0.6,
        group: o.group,
      });
  });
}

/**
 * Clerestory light: a tall window of milk glass with a sunburst in its head. Not a hole; it stands proud of the wall.
 * o: x, y0, y1, w, colors [ray, ray, panes], power, light
 */
export function lunette(b, o) {
  const w = o.w / 2;
  const s = Math.max(o.y0 + 0.02, o.y1 - w); // springing
  const n = lod(b, 14, 8);
  const [c1, c2, c3] = o.colors || [0xffd49a, 0xf6b877, 0xffe6c4];
  b.at({ x: o.x }, () => {
    const P = spread(n + 1, (i) => [Math.cos((Math.PI * i) / n) * w, s + Math.sin((Math.PI * i) / n) * w * ((o.y1 - s) / w)]);
    const rays = (from, tint) => {
      const m = { pos: [], nor: [], uv: [], idx: [] };
      for (let i = from; i < n; i += 2) {
        const k = m.pos.length / 3;
        for (const q of [[0, s], P[i], P[i + 1]]) {
          m.pos.push(q[0], q[1], 0.022);
          m.nor.push(0, 0, 1);
          m.uv.push(q[0], q[1]);
        }
        m.idx.push(k, k + 1, k + 2);
      }
      b.glow('mesh', { ...m, tint, power: o.power ?? 0.8, group: o.group });
    };
    rays(0, c1);
    rays(1, c2);
    if (s - o.y0 > 0.1)
      b.glow('quad', {
        p: [
          [-w, o.y0, 0.022],
          [w, o.y0, 0.022],
          [w, s, 0.022],
          [-w, s, 0.022],
        ],
        tint: c3,
        power: (o.power ?? 0.8) * 0.8,
        seg: 1.4,
        group: o.group,
      });
    const path = [[w, o.y0], ...P, [-w, o.y0]];
    // unit normals at the feet should run level, not split the corner
    const N = archNormals(path);
    N[0] = [-1, 0];
    N[N.length - 1] = [1, 0];
    archSweep(b, 'enamel', {
      path,
      normals: N,
      profile: lod(
        b,
        [
          [0.02, 0.0],
          [0.02, 0.09],
          [-0.05, 0.13],
          [-0.13, 0.1],
          [-0.13, 0],
        ],
        [
          [0.02, 0.0],
          [0.02, 0.1],
          [-0.13, 0.11],
          [-0.13, 0],
        ],
      ),
      tint: 'cream',
      crease: 0.5,
    });
    archSweep(b, 'brass', {
      path,
      normals: N,
      profile: [
        [0.045, 0.02],
        [0.045, 0.05],
        [0.02, 0.055],
      ],
      gloss: 0.8,
    });
    b.box('enamel', { at: [0, o.y0 - 0.12, 0.09], size: [o.w + 0.42, 0.12, 0.2], tint: 'cream', bevel: lod(b, 0.02, 0), skip: 'z-' });
    const bar = (x, y, ww, h, rz = 0) => b.box('brass', { at: [x, y, 0.035], rot: [0, 0, rz], size: [ww, h, 0.026], bevel: 0, skip: 'z- y- y+' });
    if (s - o.y0 > 0.4) for (const x of [-w / 3, w / 3]) bar(x, o.y0, 0.03, s - o.y0);
    b.box('brass', { at: [0, s - 0.02, 0.035], size: [o.w - 0.04, 0.04, 0.03], bevel: 0, skip: 'z- x- x+' });
    for (let i = 1; i < 6; i++) {
      const a = -HALF + (Math.PI * i) / 6;
      bar(Math.sin(a) * w * 0.24, s + Math.cos(a) * w * 0.24, 0.022, (o.y1 - s) * 0.76, -a);
    }
    const r = w * 0.24;
    b.mesh('brass', {
      pos: [0, s, 0.05, ...P.flatMap(([x, y]) => [(x / w) * r, s + ((y - s) / (o.y1 - s)) * r, 0.05])],
      nor: spread(n + 2, () => [0, 0, 1]).flat(),
      uv: spread(n + 2, () => [0, 0]).flat(),
      idx: spread(n, (i) => [0, i + 1, i + 2]).flat(),
    });
    if (o.light !== false)
      b.light({
        at: [0, (o.y0 + o.y1) / 2, 0.75],
        color: o.color || 0xffcf98,
        power: o.light ?? 5,
        range: o.range || 9,
        size: w,
        clear: 0.8,
        group: o.group,
      });
  });
}

// ---- the style ------------------------------------------------------------------------------------------------
/**
 * New room options: skirt { e: 4.2 } or { e: [[z0, z1, 3.6], ...] } leaves the wall flat up to that height
 * where shops or a mezzanine stand in front of it;
 * glass: [tint for the first long side, tint for the other] for the clerestory (null: none); cross: false for a plain floor;
 * stave: false for no brass lines down the middle; notes: false; openEnds: 'n' leaves out the vault's end wall over a window;
 * lampEvery: metres between chandeliers (two bays), or lampsAt: a list of world z (x in a hall that runs east);
 * mouth, bell, foot: light powers for the columns' mouths, their bells, and the troughs under the reeds.
 */
/** What stands in front of a wall, as [x0, x1, height] along it. room.skirt[side] is a height, or [[from, to, height], ...] in world coordinates. */
/** How far the pier at x keeps from the opening beside it, to clear a door's frame. An arch brings its own frame and keeps 0. */
const standOff = (w, x) => (w.cuts.some((c) => c.kind !== 'arch' && Math.min(Math.abs(c.x0 - x), Math.abs(c.x1 - x)) < 0.02) ? 0.7 : 0);

function leaning(r, w) {
  const q = r.skirt?.[w.side];
  if (!q) return [];
  if (typeof q === 'number') return [[0, w.len, q]];
  const along = { n: (v) => v - r.x[0], s: (v) => r.x[1] - v, e: (v) => v - r.z[0], w: (v) => r.z[1] - v }[w.side];
  return q.map(([a, c, h]) => [...[along(a), along(c)].sort((m, n) => m - n), h]);
}
const GREAT = {
  surf: 'stone',
  floor(b, r) {
    const { x, z, y } = r;
    const m = Math.min(0.9, r.w * 0.12, r.d * 0.12);
    const flat = (mat, x0, x1, z0, z1, yy, o) =>
      b.quad(mat, {
        p: [
          [x0, yy, z1],
          [x1, yy, z1],
          [x1, yy, z0],
          [x0, yy, z0],
        ],
        ...o,
      });
    flat('terrazzo', x[0] + m, x[1] - m, z[0] + m, z[1] - m, y, { seg: 0.85, tint: 0xcfc3aa });
    for (const [a, c, e, f] of [
      [x[0], x[1], z[0], z[0] + m],
      [x[0], x[1], z[1] - m, z[1]],
      [x[0], x[0] + m, z[0] + m, z[1] - m],
      [x[1] - m, x[1], z[0] + m, z[1] - m],
    ])
      flat('terrazzo', a, c, e, f, y, { tint: 'bottle', gloss: 0.9, seg: 0.85 });
    const line = (x0, x1, z0, z1, h = 0.0035) => flat('brass', x0, x1, z0, z1, y + h, { seg: 4, gloss: 0.7 });
    for (const s of [0, 1]) {
      const xx = x[s] + (s ? -m : m);
      const zz = z[s] + (s ? -m : m);
      line(xx - 0.018, xx + 0.018, z[0] + m, z[1] - m);
      line(x[0] + m, x[1] - m, zz - 0.018, zz + 0.018);
    }
    const alongZ = r.d >= r.w;
    const L = (alongZ ? r.d : r.w) - m * 2;
    const W = (alongZ ? r.w : r.d) - m * 2;
    const at = (u0, u1, v0, v1, fn) => {
      // u runs along the hall from its start, v across from the middle
      const U = [(alongZ ? z[0] : x[0]) + m + u0, (alongZ ? z[0] : x[0]) + m + u1];
      const c = alongZ ? (x[0] + x[1]) / 2 : (z[0] + z[1]) / 2;
      return alongZ ? fn(c + v0, c + v1, U[0], U[1]) : fn(U[0], U[1], c + v0, c + v1);
    };
    const stave = r.stave !== false && W > 8;
    if (r.cross !== false && L > 7 && W > 5) {
      // a dark band across the floor at each pair of columns, stopping short of the middle
      const n = Math.max(1, Math.round((L + m * 2) / (r.bay || 4)));
      const in_ = stave ? 1.75 : 0;
      for (let i = 1; i < n; i++) {
        const u = ((L + m * 2) * i) / n - m;
        for (const s of in_ ? [-1, 1] : [0]) {
          const v = s ? [s * in_, (s * W) / 2].sort((p, q) => p - q) : [-W / 2, W / 2];
          at(u - 0.19, u + 0.19, v[0], v[1], (...p) => flat('terrazzo', ...p, y + 0.002, { tint: 'slate', gloss: 0.9, seg: 1.3 }));
          for (const q of [-0.2, 0.2]) at(u + q - 0.011, u + q + 0.011, v[0], v[1], (...p) => line(...p));
        }
      }
    }
    if (stave) for (let i = -2; i <= 2; i++) at(0.2, L - 0.2, i * 0.5 - 0.013, i * 0.5 + 0.013, (...p) => line(...p));
    b.wall({ at: [(x[0] + x[1]) / 2, y - 0.4, (z[0] + z[1]) / 2], size: [r.w + 0.7, 0.4, r.d + 0.7], surf: 'stone' });
  },

  wall(b, w, { room }) {
    const H = w.h;
    const tall = isTall(H);
    const S = friezeAt(H);
    const lean = leaning(room, w);
    const skirtAt = (x) => Math.max(0, ...lean.map(([a, c, h]) => (x > a - 0.02 && x < c + 0.02 ? h : 0)));
    const zone = (mat, lo, hi, o, from = 0, to = w.len) => {
      for (const s of w.segs) {
        const a = Math.max(lo, s.y0);
        const c = Math.min(hi, s.y1);
        const x0 = Math.max(from, s.x0);
        const x1 = Math.min(to, s.x1);
        if (c - a > 0.01 && x1 - x0 > 0.01) face(b, mat, x0, x1, a, c, o);
      }
    };
    const stops = [...new Set([0, w.len, ...lean.flatMap((q) => [Math.max(0, q[0]), Math.min(w.len, q[1])])])].sort((p, q) => p - q);
    for (let i = 1; i < stops.length; i++) {
      const [from, to] = [stops[i - 1], stops[i]];
      if (to - from < 0.02) continue;
      const skirt = skirtAt((from + to) / 2);
      const low = Math.max(skirt, DADO);
      if (S > low) zone('enamel', low, S, { tint: 0x5b7a6d, gloss: 0.9 }, from, to);
      if (skirt) {
        zone('enamel', 0, skirt, { tint: 'deepgreen', seg: 3 }, from, to);
        continue;
      }
      zone('tile', 0, DADO, { tint: 'bottle', gloss: 0.8 }, from, to);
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
        { tint: 'slate', seg: 2, from, to },
      );
      rail(
        b,
        'brass',
        w,
        DADO - 0.05,
        [
          [0, 0],
          [0.05, 0.015],
          [0.065, 0.045],
          [0.05, 0.075],
          [0, 0.1],
        ],
        { crease: 1, seg: 2.6, from, to },
      );
    }
    zone('enamel', S, S + FRIEZE, { tint: 'oxblood', gloss: 0.8, seg: 2 });
    zone('enamel', S + FRIEZE, H, { tint: tall ? 0xd6c6a4 : 'cream' });
    if (S > Math.min(w.len, ...stops.slice(1).map((x, i) => skirtAt((x + stops[i]) / 2))))
      rail(
        b,
        'enamel',
        w,
        S,
        [
          [0, -0.1],
          [0.05, -0.08],
          [0.1, -0.01],
          [0.1, 0.03],
          [0, 0.045],
        ],
        { tint: 'cream', crease: 0.6, seg: 2.2 },
      );
    rail(
      b,
      'brass',
      w,
      S + FRIEZE - 0.05,
      [
        [0, 0],
        [0.03, 0.012],
        [0.03, 0.05],
        [0, 0.062],
      ],
      { seg: 3 },
    );
    rail(
      b,
      'enamel',
      w,
      H - 0.5,
      [
        [0, 0],
        [0.09, 0.05],
        [0.09, 0.09],
        [0.24, 0.17],
        [0.34, 0.2],
        [0.34, 0.3],
        [0.3, 0.35],
        [0.08, 0.37],
        [0.08, 0.5],
      ],
      { tint: 'cream', crease: 0.5, seg: 2 },
    );
    rail(
      b,
      'brass',
      w,
      H - 0.5,
      [
        [0.34, 0.215],
        [0.352, 0.22],
        [0.352, 0.28],
        [0.34, 0.285],
      ],
      { crease: 1.2, seg: 4 },
    );

    const bay = room.bay || 4;
    // which clerestory colour: the two long sides differ, so the hall has a warm side and a cool side
    const cool = w.side === 'w' || w.side === 'n';
    const glass = room.glass === undefined ? [0x4f97a8, 0xe08a42] : room.glass;
    // over a wide opening the bays carry on, standing on brackets
    const over = w.segs.filter((s) => !s.full && s.y0 > 0.5 && s.y1 > H - 0.05 && H - s.y0 > 1.4);
    const lamps = new Set(); // which pairs of bays have their lamp
    for (const s of [...w.full, ...over]) {
      const lift = s.full ? 0 : s.y0;
      // the end piers stand beside a door, never half across it; the bay over the door reaches out to them
      const from = s.x0 + (lift ? -1 : 1) * standOff(w, s.x0);
      const to = s.x1 - (lift ? -1 : 1) * standOff(w, s.x1);
      const L = to - from;
      const n = Math.max(1, Math.round(L / bay));
      for (let i = 0; i < n; i++) {
        const a = from + (L * i) / n;
        const c = from + (L * (i + 1)) / n;
        const mid = (a + c) / 2;
        const skirt = Math.max(lift, skirtAt(mid));
        if (c - a < 1.1) continue;
        if (!skirt && S - DADO > 0.9) {
          // tops follow a swag, as they would in a case front
          const hi = S - 0.32;
          const lo = DADO + (hi - DADO) * 0.72;
          b.box('brass', { at: [mid, DADO + 0.045, 0.17], size: [c - a - 0.92, 0.07, 0.018], bevel: 0.004, skip: 'y-' });
          b.glow('quad', {
            p: [
              [a + 0.48, DADO + 0.052, 0.155],
              [c - 0.48, DADO + 0.052, 0.155],
              [c - 0.48, DADO + 0.052, 0.06],
              [a + 0.48, DADO + 0.052, 0.06],
            ],
            tint: 0xffd3a0,
            power: 1.8,
            seg: 9,
          });
          if (room.foot !== 0)
            b.light({
              type: 'tube',
              at: [a + 0.8, DADO + 0.12, 0.24],
              to: [c - 0.8, DADO + 0.12, 0.24],
              color: 0xffcf9c,
              power: room.foot ?? 2.6,
              range: 4.6,
              size: 0.1,
              clear: 0.22,
            });
          reeds(b, a + 0.56, c - 0.56, DADO + 0.12, (t) => lo + (hi - lo) * Math.pow(Math.abs(2 * t - 1), 1.6), { gilt: 4, mouth: DADO + 0.52 });
        }
        if (!skirt) for (const q of [0.33, 0.67]) panel(b, a + (c - a) * q, 0.4, (c - a) * 0.27, 0.8);
        if (S > lift - 0.05) sign(b, 'loop', { style: 'frieze', at: [mid, S + 0.09, 0], w: c - a - 0.9, h: FRIEZE - 0.18, px: 120, gloss: 0.7 });
        const y0 = S + FRIEZE + 0.24;
        const y1 = H - 0.68;
        const ww = Math.min(c - a - 1.5, 2.5, (y1 - y0) * 2);
        if (tall && glass && ww > 1 && y1 - y0 > 0.8 && y0 > lift) {
          const g = glass[cool ? 0 : 1];
          const f = cool ? [0xc6e6e4, g, 0xd4ecea] : [0xffd79a, g, 0xffe6bf];
          // one lamp does for two windows: they are five metres apart and light the same stretch of floor
          const two = Math.floor(mid / (bay * 2));
          const lit = !lamps.has(two) && (cool ? 11 : 7.5);
          if (g) lamps.add(two);
          if (g)
            lunette(b, { x: mid, y0, y1, w: ww, colors: f, power: cool ? 0.85 : 1.15, color: cool ? 0x9fd0da : 0xffc083, light: lit, range: 11 });
        }
      }
      const inside = s.x0 > 0.01 && s.x1 < w.len - 0.01;
      // a strip of wall between two doors has room for one pier or for none
      const one = !lift && inside && L < 0.95;
      if (one && s.x1 - s.x0 < 1.32) continue;
      for (let i = 0; i <= (one ? 0 : n); i++) {
        const x = one ? (s.x0 + s.x1) / 2 : from + (L * i) / n;
        if ((i === 0 && s.x0 < 0.01) || (i === n && s.x1 > w.len - 0.01) || (lift && (i === 0 || i === n))) continue;
        if (!lift && Math.min(x, w.len - x) < 0.55) continue; // nor for one between a door and the corner
        const y0 = lift ? S + FRIEZE + 0.04 : Math.max(skirtAt(x - 0.3), skirtAt(x + 0.3));
        trumpetPier(b, x, H, { y0, corbel: !!lift, mouth: room.mouth, bell: room.bell ?? (room.ceil === 'vault' ? 26 : 9) });
      }
    }
    if (room.strip !== false && !w.cuts.some((c) => c.y1 > H - 0.3)) {
      b.glow('quad', {
        p: [
          [0.2, H - 0.128, 0.1],
          [0.2, H - 0.128, 0.28],
          [w.len - 0.2, H - 0.128, 0.28],
          [w.len - 0.2, H - 0.128, 0.1],
        ].reverse(),
        tint: 0xffdcae,
        power: 2.2,
        seg: 9,
      });
      b.light({
        type: 'tube',
        at: [0.6, H + 0.02, 0.4],
        to: [w.len - 0.6, H + 0.02, 0.4],
        color: 0xffd6a4,
        power: (room.strip || 1) * w.len * 0.16,
        range: 7,
        clear: 0.25,
      });
    }
  },

  ceiling(b, r) {
    const alongZ = r.d >= r.w;
    const L = alongZ ? r.d : r.w;
    const W = alongZ ? r.w : r.d;
    // end walls in vault terms: which of its two ends stay open
    const ends = [alongZ ? 'n' : 'w', alongZ ? 's' : 'e'].map((s) => !(r.openEnds || '').includes(s));
    b.at({ x: alongZ ? (r.x[0] + r.x[1]) / 2 : r.x[0], y: r.y + r.h, z: alongZ ? r.z[0] : (r.z[0] + r.z[1]) / 2, ry: alongZ ? -HALF : 0 }, () =>
      staveVault(b, L, W, r.rise || 0.01, r.bay || 4, { tint: r.vaultTint, notes: r.notes, ends }),
    );
  },

  lamps(b, r) {
    if (r.lamp === false) return;
    const alongZ = r.d >= r.w;
    const L = alongZ ? r.d : r.w;
    const n = Math.max(1, Math.round(L / (r.lampEvery || (r.bay || 4) * 2)));
    const from = alongZ ? r.z[0] : r.x[0];
    for (const t of r.lampsAt || Array.from({ length: n }, (_, i) => from + ((i + 0.5) / n) * L)) {
      const p = alongZ ? [(r.x[0] + r.x[1]) / 2, 0, t] : [t, 0, (r.z[0] + r.z[1]) / 2];
      crownLamp(b, { at: [p[0], r.y + r.top - 0.05, p[2]], drop: r.top - (r.lampY || Math.min(r.h - 1.2, 5.4)), power: r.lamp ?? 13, r: r.lampR });
      beacon(b, {
        at: alongZ ? [r.x[0] + 0.4, r.y + r.h - 0.55, t] : [t, r.y + r.h - 0.55, r.z[0] + 0.4],
        up: true,
        power: 14,
        range: 16,
      });
    }
  },
};
// everything brass in the Great is the polished kind
STYLES.great = {
  surf: GREAT.surf,
  floor: (b, r) => polished(b, () => GREAT.floor(b, r)),
  wall: (b, w, ctx) => polished(b, () => GREAT.wall(b, w, ctx)),
  ceiling: (b, r) => polished(b, () => GREAT.ceiling(b, r)),
  lamps: (b, r) => polished(b, () => GREAT.lamps(b, r)),
};
/** Raised brass-edged field on the tiled dado. */
function panel(b, x, y, w, h) {
  const bar = (at, size, skip) => b.box('brass', { at, size, bevel: 0, skip });
  for (const q of [y, y + h - 0.022]) bar([x, q, 0.009], [w, 0.022, 0.018], 'z- x- x+');
  for (const s of [-1, 1]) bar([x + s * (w / 2 - 0.011), y + 0.022, 0.009], [0.022, h - 0.044, 0.018], 'z- y- y+');
}

/**
 * Barrel vault ruled as a stave. Frame: x along the hall, z across, y = 0 at the springing.
 * Forty-one places for notes, 2.3 m apart; short halls show the first few. The thirtieth is Tacet's and somebody has taken it down.
 */
export function staveVault(b, L, W, rise, bay, o = {}) {
  const n = lod(b, 16, 10);
  const R = (W * W) / (8 * rise) + rise / 2;
  const a = Math.asin(Math.min(1, W / 2 / R));
  const full = R < W / 2 + 0.001 ? Math.PI - a : a;
  // t across from 0 to 1; k metres in from the skin. Gives [y, z]
  const pt = (t, k = 0) => {
    const q = -full + 2 * full * t;
    return [Math.cos(q) * (R - k) - (R - rise), Math.sin(q) * (R - k)];
  };
  const nb = Math.max(1, Math.round(L / bay));
  const tint = o.tint || 0x2f5a50;
  for (let i = 0; i < n; i++) {
    const p = pt(i / n);
    const q = pt((i + 1) / n);
    b.quad('enamel', {
      tint,
      gloss: 0.9,
      p: [
        [0, p[0], p[1]],
        [0, q[0], q[1]],
        [L, q[0], q[1]],
        [L, p[0], p[1]],
      ].reverse(),
      seg: 1.35,
    });
  }
  const deep = rise > 0.3 ? 0.26 : 0.2;
  for (let k = 0; k <= nb; k++) rib(b, Math.min(L - 0.17, Math.max(0.17, (L * k) / nb)), n, pt, deep);
  // the stave
  const span = Math.min(0.13, 1.5 / W);
  for (let i = -2; i <= 2; i++) {
    const p = pt(0.5 + i * span, 0.1);
    b.box('brass', { at: [L / 2, p[0] - 0.02, p[1]], size: [L - 0.1, 0.04, 0.06], bevel: 0, skip: 'x- x+ y+', seg: 3.5, gloss: 0.8 });
  }
  if (o.notes !== false && rise > 0.3) {
    const step = 2.3;
    const count = Math.min(41, Math.floor((L - 1.2) / step) + 1);
    const x0 = (L - (count - 1) * step) / 2;
    const gone = count >= 30 ? 29 : count - 3;
    for (let i = 0; i < count; i++) note(b, x0 + i * step, pt(0.5, 0.18)[0], i === gone);
  }
  // ends: a cream wall with the mark on it, in a green field
  (o.ends || [true, true]).forEach((on, s) => {
    if (!on || rise < 0.05) return;
    b.at({ x: s ? L : 0, ry: s ? -HALF : HALF }, () => {
      const pos = [];
      const nor = [];
      const uv = [];
      const idx = [];
      const m = n * 2;
      const rows = Math.max(1, Math.ceil(rise / 1.3));
      for (let i = 0; i <= m; i++) {
        const [y, z] = pt(i / m);
        for (let j = 0; j <= rows; j++) {
          pos.push(z, (Math.max(0, y) * j) / rows, 0.001);
          nor.push(0, 0, 1);
          uv.push(z, (y * j) / rows);
        }
      }
      for (let i = 0; i < m; i++)
        for (let j = 0; j < rows; j++) {
          const c = i * (rows + 1) + j;
          const d = c + rows + 1;
          idx.push(c, d, d + 1, c, d + 1, c + 1);
        }
      b.mesh('enamel', { tint: 0xd6c6a4, pos, nor, uv, idx });
      if (rise > 1.6) {
        const e = Math.min(rise * 0.62, 3.4);
        sign(b, '', { style: 'emblem', at: [0, rise * 0.15, 0.01], w: e, h: e, fg: '#7c3a24', px: 70 });
      }
    });
  });
  b.wall({ at: [L / 2, rise + 0.12, 0], size: [L + 0.7, 0.4, W + 0.7], noNav: true });
  for (const s of [-1, 1]) b.wall({ at: [L / 2, 0, s * (W / 2 + 0.1)], size: [L + 0.7, rise, 0.4], noNav: true });
}
/** Oxide rib with a brass bead down each edge. */
function rib(b, x, n, pt, d) {
  const w = 0.17;
  const m = lod(b, n, n);
  const skin = (mat, tint, fn, flip, gloss) => {
    const pos = [];
    const nor = [];
    const uv = [];
    const idx = [];
    for (let i = 0; i <= m; i++) {
      const [A, C, N] = fn(i / m);
      pos.push(...A, ...C);
      nor.push(...N, ...N);
      uv.push(A[0] + A[2], A[1], C[0] + C[2] + 0.2, C[1]);
    }
    for (let i = 0; i < m; i++) {
      const c = i * 2;
      idx.push(...(flip ? [c, c + 3, c + 1, c, c + 2, c + 3] : [c, c + 1, c + 3, c, c + 3, c + 2]));
    }
    b.mesh(mat, { tint, pos, nor, uv, idx, gloss });
  };
  const dir = (t) => {
    const p = pt(t);
    const q = pt(t, 1);
    return [0, q[0] - p[0], q[1] - p[1]];
  };
  const P = (t, k, xx) => {
    const p = pt(t, k);
    return [xx, p[0], p[1]];
  };
  for (const s of [-1, 1]) skin('enamel', 'oxide', (t) => [P(t, 0, x + s * w), P(t, d, x + s * w), [s, 0, 0]], s < 0);
  skin('enamel', 'oxide', (t) => [P(t, d, x - w + 0.045), P(t, d, x + w - 0.045), dir(t)], false);
  for (const s of [-1, 1])
    skin(
      'brass',
      null,
      (t) => [P(t, d + 0.014, x + s * w - (s > 0 ? 0.05 : 0)), P(t, d + 0.014, x + s * w + (s > 0 ? 0 : 0.05)), dir(t)],
      false,
      0.7,
    );
}
/** One world: a brass notehead on the middle line, seen from below. Missing: a pale ghost and the two holes it hung from. */
function note(b, x, y, gone) {
  const k = lod(b, 14, 10);
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i < k; i++) {
    const a = (i / k) * TAU;
    const u = Math.cos(a) * 0.5;
    const v = Math.sin(a) * 0.35;
    pos.push(x + u * 0.94 - v * 0.33, y, u * 0.33 + v * 0.94);
    nor.push(0, -1, 0);
    uv.push(u, v);
    if (i > 1) idx.push(0, i - 1, i);
  }
  if (gone) {
    b.mesh('enamel', { tint: 0x9dbcae, pos: pos.map((q, i) => (i % 3 === 1 ? y + 0.166 : q)), nor, uv, idx });
    return;
  }
  b.mesh('brass', { pos, nor, uv, idx, gloss: 0.7 });
  b.cyl('brass', { at: [x, y, 0], r: 0.025, h: 0.16, seg: 5, caps: false });
  b.box('brass', { at: [x + 0.45, y - 0.012, 1.3], size: [0.06, 0.024, 2.4], bevel: 0, skip: 'y+' });
}

/** Chandelier: a brass crown with twelve reeds of milk glass and a trumpet hanging out of the bottom. About 900 triangles. */
export const crownLamp = (b, o) => polished(b, () => crownLamp_(b, o));
function crownLamp_(b, o) {
  const r = o.r || 0.95;
  const n = o.n || lod(b, 12, 9);
  const g = o.group;
  b.at([o.at[0], o.at[1] - o.drop, o.at[2]], () => {
    b.cyl('brass', { at: [0, 0.3, 0], r: 0.028, h: Math.max(0.2, o.drop - 0.3), seg: 6, caps: false });
    b.lathe('brass', {
      at: [0, o.drop - 0.06, 0],
      profile: [
        [0.03, 0],
        [0.16, 0.04],
        [0.18, 0.06],
      ],
      seg: 10,
    });
    const s = lod(b, 26, 18);
    b.lathe('brass', {
      profile: [
        [r - 0.012, 0],
        [r + 0.014, 0.0],
        [r + 0.014, 0.12],
        [r - 0.012, 0.12],
        [r - 0.012, 0],
      ],
      seg: s,
      crease: 0.4,
    });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.2;
      b.tube('brass', {
        path: [
          [0, 0.62, 0],
          [Math.sin(a) * r * 0.45, 0.42, Math.cos(a) * r * 0.45],
          [Math.sin(a) * r, 0.07, Math.cos(a) * r],
        ],
        r: 0.013,
        radial: 5,
        bend: 0.18,
        seg: 1,
      });
    }
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const h = 0.36 + 0.12 * Math.cos(a * 3);
      const at = [Math.sin(a) * r, 0.1, Math.cos(a) * r];
      b.glow('lathe', {
        at,
        profile: [
          [0.045, 0],
          [0.055, h],
          [0, h + 0.05],
        ],
        seg: 6,
        crease: 1.2,
        tint: 0xffe6c2,
        power: o.glow || 2.6,
        group: g,
      });
      b.lathe('brass', {
        at: [at[0], -0.03, at[2]],
        profile: [
          [0, 0],
          [0.062, 0.14],
        ],
        seg: 6,
        crease: 1.2,
      });
    }
    b.lathe('brass', {
      profile: [
        [0.23, -0.42],
        [0.2, -0.36],
        [0.08, -0.2],
        [0.045, 0],
        [0.05, 0.3],
        [0.09, 0.42],
        [0.09, 0.5],
        [0.028, 0.62],
      ],
      seg: lod(b, 12, 9),
      crease: 1.1,
    });
    b.glow('lathe', {
      at: [0, -0.4, 0],
      rot: [Math.PI, 0, 0],
      profile: [
        [0.205, 0],
        [0.12, 0.035],
        [0, 0.05],
      ],
      seg: 10,
      crease: 1.2,
      tint: 0xffe6c2,
      power: 3.2,
      group: g,
    });
    if (o.light === false) return;
    const c = o.color || 0xffe0b8;
    // most of it goes straight down, so every crown has its own pool on the floor
    const p = o.power || 13;
    b.light({
      type: 'spot',
      at: [0, -0.5, 0],
      dir: [0, -1, 0],
      angle: 0.92,
      soft: 0.85,
      color: c,
      power: p * 1.7,
      range: (o.range || 14) + 2,
      size: 0.3,
      clear: 0.2,
      group: g,
    });
    b.light({ at: [0, -0.5, 0], color: c, power: p * 0.52, range: o.range || 14, size: r * 0.7, clear: r + 0.1, group: g });
  });
}

// ---- floors ------------------------------------------------------------------------------------------------------
/**
 * Terrazzo compass with the note at its centre, laid on any floor. o: at, r (3), ry, words [far, right, near, left], motto.
 * Far is -z. About 900 triangles at r 3.
 */
export const medallion = (b, o) => polished(b, () => medallion_(b, o));
function medallion_(b, o) {
  const r = o.r || 3;
  const W = o.words || ['TINES', 'STARBOARD', 'YOKE', 'PORT'];
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0 }, () => {
    const ring = (mat, r0, r1, y, q = {}) => fan(b, mat, { r0: r0 * r, r1: r1 * r, a0: 0, a1: TAU, y, seg: lod(b, 0.55, 0.8), ...q });
    const y = 0.004;
    ring('terrazzo', 0.74, 0.98, y, { tint: 'bottle', gloss: 0.8 });
    ring('terrazzo', 0, 0.72, y, { tint: 'slate', gloss: 0.8, rseg: 1.2 });
    for (const k of [0.98, 0.72]) ring('brass', k, k + 0.02, y + 0.0005, { gloss: 0.7 });
    // sixteen points, each with a light and a dark half
    const star = (mat, tint, list) => {
      const pos = [];
      const nor = [];
      const uv = [];
      const idx = [];
      for (const [a, len, wide, side, yy] of list) {
        const p = [
          [0, 0],
          [Math.sin(a + side * wide) * len * 0.3, Math.cos(a + side * wide) * len * 0.3],
          [Math.sin(a) * len, Math.cos(a) * len],
        ];
        const s = pos.length / 3;
        for (const [px, pz] of p) {
          pos.push(px * r, yy, pz * r);
          nor.push(0, 1, 0);
          uv.push(px * r, pz * r);
        }
        idx.push(...(side > 0 ? [s, s + 2, s + 1] : [s, s + 1, s + 2]));
      }
      b.mesh(mat, { tint, pos, nor, uv, idx, gloss: 0.8 });
    };
    const pts = (n, off, len, wide, side, yy) => spread(n, (i) => [(i / n) * TAU + off, len, wide, side, yy]);
    star('terrazzo', 0xf4ead6, [
      ...pts(8, TAU / 16, 0.46, 0.26, 1, y + 0.002),
      ...pts(4, TAU / 8, 0.58, 0.42, 1, y + 0.004),
      ...pts(4, 0, 0.71, 0.5, 1, y + 0.006),
    ]);
    star('terrazzo', 'oxblood', [
      ...pts(8, TAU / 16, 0.46, 0.26, -1, y + 0.002),
      ...pts(4, TAU / 8, 0.58, 0.42, -1, y + 0.004),
      ...pts(4, 0, 0.71, 0.5, -1, y + 0.006),
    ]);
    ring('terrazzo', 0, 0.175, y + 0.0085, { tint: 'ink', gloss: 0.8, seg: 0.3 });
    ring('brass', 0.175, 0.192, y + 0.009, { gloss: 0.7, seg: 0.3 });
    floorSign(b, '', { style: 'emblem', at: [0, y + 0.006, 0], w: r * 0.32, h: r * 0.32, fg: '#e2b762', px: 110 });
    W.forEach((t, i) => {
      const a = (i * TAU) / 4;
      // each word stands with its feet outward, so whichever way you walk up to it the near one reads
      if (t)
        b.at({ ry: Math.PI - a }, () =>
          floorSign(b, t, {
            style: 'gilt',
            at: [0, y, r * 0.86],
            w: Math.min(r * 0.9, t.length * r * 0.1),
            h: r * 0.15,
            px: 110,
          }),
        );
    });
  });
}

// ---- upstairs -------------------------------------------------------------------------------------------------------
/**
 * Cream parapet with a gilt frieze and a brass rail on top: chest-high cover. Along x, facing +z, foot at y = 0. o: from, to, drop (how far the
 * face hangs below the floor)
 */
export function parapet(b, o) {
  const { from, to } = o;
  const len = to - from;
  const drop = o.drop ?? 0.42;
  const h = o.h || 0.86;
  const t = 0.13;
  if (len < 0.1) return;
  const mid = (from + to) / 2;
  const top = h;
  const q = (x0, x1, y0, y1, z, back) =>
    b.quad('enamel', {
      tint: 'cream',
      p: back
        ? [
            [x1, y0, z],
            [x0, y0, z],
            [x0, y1, z],
            [x1, y1, z],
          ]
        : [
            [x0, y0, z],
            [x1, y0, z],
            [x1, y1, z],
            [x0, y1, z],
          ],
      seg: 1.4,
    });
  q(from, to, -drop, top, 0);
  q(from, to, 0, top, -t, true);
  const run = [
    [from, 0, 0],
    [to, 0, 0],
  ];
  b.sweep('walnut', {
    path: run,
    profile: [
      [0.02, top - 0.02],
      [0.045, top + 0.0],
      [0.045, top + 0.03],
      [0.02, top + 0.05],
      [-t - 0.02, top + 0.05],
      [-t - 0.045, top + 0.03],
      [-t - 0.045, top],
      [-t - 0.02, top - 0.02],
    ],
    crease: 0.8,
    seg: 2.4,
    caps: true,
  });
  b.sweep('brass', {
    path: run,
    profile: [
      [0, -drop - 0.02],
      [0.035, -drop],
      [0.035, -drop + 0.05],
      [0, -drop + 0.07],
    ],
    crease: 1,
    seg: 3,
  });
  b.sweep('brass', {
    path: run,
    profile: [
      [0, 0.02],
      [0.018, 0.028],
      [0.018, 0.052],
      [0, 0.06],
    ],
    crease: 1.2,
    seg: 5,
  });
  const n = Math.max(1, Math.round(len / 1.9));
  for (let i = 0; i < n; i++) sign(b, '', { style: 'balcony', at: [from + (len * (i + 0.5)) / n, 0.2, 0], w: 0.98, h: 0.46, px: 150, gloss: 0.7 });
  // handrail on short brass pegs, so people can lean without polishing the walnut
  b.tube('brass', {
    path: [
      [from + 0.06, top + 0.2, -t / 2],
      [to - 0.06, top + 0.2, -t / 2],
    ],
    r: 0.024,
    radial: 6,
    seg: 2.4,
    caps: true,
  });
  const k = Math.max(1, Math.round(len / 1.6));
  for (let i = 0; i <= k; i++)
    b.cyl('brass', {
      at: [from + 0.1 + ((len - 0.2) * i) / k, top + 0.05, -t / 2],
      r: 0.012,
      h: 0.15,
      seg: 5,
      caps: false,
    });
  b.wall({ at: [mid, -drop, -t / 2], size: [len, h + drop, t], noNav: true });
}
/**
 * Balcony along a wall. Frame: x along the wall, wall face at z = 0, +z into the hall, y = 0 on the hall floor.
 * o: at, ry, w (length), d (3), y (4.2 floor height), every (4, column spacing), gaps [[x0, x1], ...] openings in the parapet
 * for stairs, ends [left, right] close the ends, lamps (true), columns (true). About 95 triangles a metre.
 */
export const mezzanine = (b, o) => polished(b, () => mezzanine_(b, o));
function mezzanine_(b, o) {
  const d = o.d || 3;
  const y = o.y || 4.2;
  const w = o.w;
  const x0 = -w / 2;
  const x1 = w / 2;
  const T = 0.34;
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0 }, () => {
    const flat = (mat, a, c, e, f, yy, q) =>
      b.quad(mat, {
        p: [
          [a, yy, f],
          [c, yy, f],
          [c, yy, e],
          [a, yy, e],
        ],
        ...q,
      });
    flat('terrazzo', x0, x1, 0, d - 0.55, y, { tint: 0xf4ead6, seg: 1.2 });
    flat('terrazzo', x0, x1, d - 0.55, d, y, { tint: 'bottle', gloss: 0.9, seg: 1.6 });
    flat('brass', x0, x1, d - 0.565, d - 0.535, y + 0.003, { seg: 4, gloss: 0.7 });
    b.quad('enamel', {
      tint: 0xe9dcc0,
      p: [
        [x0, y - T, 0],
        [x1, y - T, 0],
        [x1, y - T, d],
        [x0, y - T, d],
      ],
      seg: 1.3,
    });
    const n = Math.max(1, Math.round(w / (o.every || 4)));
    const posts = o.posts || spread(n + 1, (i) => Math.min(x1 - 0.12, Math.max(x0 + 0.12, x0 + (w * i) / n)));
    const lamps = Array.isArray(o.lamps) ? o.lamps : o.lamps === false ? [] : spread(n, (i) => x0 + (w * (i + 0.5)) / n);
    for (const x of posts) {
      b.box('enamel', { at: [x, y - T - 0.2, d / 2], size: [0.2, 0.22, d - 0.02], tint: 'oxide', bevel: 0.014, skip: 'y+', seg: 1.6 });
      if (o.columns !== false) {
        const r = 0.085;
        const s = lod(b, 10, 8);
        b.lathe('terrazzo', {
          at: [x, 0, d - 0.2],
          tint: 'slate',
          profile: [
            [0.2, 0],
            [0.2, 0.16],
            [0.13, 0.22],
          ],
          seg: s,
          crease: 0.5,
        });
        b.lathe('brass', {
          at: [x, 0.2, d - 0.2],
          profile: [
            [0.05, 0],
            [r, 0.9],
            [r, 1.0],
          ],
          seg: s,
        });
        b.lathe('enamel', {
          at: [x, 1.2, d - 0.2],
          tint: 'cream',
          profile: [
            [r, 0],
            [r, y - T - 1.9],
          ],
          seg: s,
          vseg: 1.4,
        });
        b.lathe('brass', {
          at: [x, y - T - 0.72, d - 0.2],
          profile: [
            [r, 0],
            [r + 0.02, 0.01],
            [r + 0.02, 0.06],
            [r, 0.07],
            [r * 1.1, 0.24],
            [0.2, 0.5],
            [0.21, 0.52],
          ],
          seg: s,
          crease: 0.8,
        });
        b._solidCyl(x, 0, d - 0.2, 0.17, y - T, { surf: 'metal' });
      }
    }
    for (const lx of lamps) {
      b.glow('lathe', {
        at: [lx, y - T - 0.12, d * 0.62],
        profile: [
          [0, 0],
          [0.1, 0.015],
          [0.17, 0.07],
          [0.19, 0.12],
        ],
        seg: lod(b, 14, 9),
        crease: 1.2,
        tint: 0xffe4bc,
        power: 2.2,
        group: o.group,
      });
      b.lathe('brass', {
        at: [lx, y - T - 0.05, d * 0.62],
        profile: [
          [0.19, 0],
          [0.215, 0.015],
          [0.22, 0.05],
        ],
        seg: lod(b, 14, 9),
      });
      b.light({ at: [lx, y - T - 0.35, d * 0.62], color: 0xffd9a8, power: o.power ?? 5, range: 7, size: 0.2, clear: 0.4, group: o.group });
    }
    b.wall({ at: [0, y - T, d / 2], size: [w, T, d], surf: 'stone' });
    b.at({ y, z: d }, () => {
      let x = x0;
      for (const [g0, g1] of [...(o.gaps || [])].sort((p, q) => p[0] - q[0])) {
        if (g0 > x) parapet(b, { from: x, to: g0 });
        b.quad('enamel', {
          tint: 'cream',
          p: [
            [g0, -0.42, 0],
            [g1, -0.42, 0],
            [g1, 0, 0],
            [g0, 0, 0],
          ],
        });
        b.box('brass', { at: [(g0 + g1) / 2, -0.012, -0.02], size: [g1 - g0, 0.016, 0.06], bevel: 0.004 });
        x = g1;
      }
      if (x < x1) parapet(b, { from: x, to: x1 });
    });
    (o.ends || [true, true]).forEach((on, i) => {
      if (on) b.at({ x: i ? x1 : x0, y, z: d / 2, ry: i ? HALF : -HALF }, () => parapet(b, { from: -d / 2 + 0.02, to: d / 2 - 0.02 }));
    });
  });
}
/**
 * Broad stair with a carpet and solid sides. Foot at `at`, climbing toward -z in its own frame.
 * o: at, ry, w (2.4), rise (4.2), run (rise * 1.62), carpet (true),
 *    landing: depth of a platform at the top (0), open: 'left' | 'right' | 'far' the side of it that has no parapet. About 60 triangles a step.
 */
export const grandStair = (b, o) => polished(b, () => grandStair_(b, o));
function grandStair_(b, o) {
  const w = o.w || 2.4;
  const rise = o.rise || 4.2;
  const n = Math.max(3, Math.round(rise / 0.172));
  const run = o.run || rise * 1.62;
  const sh = rise / n;
  const sd = run / n;
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0 }, () => {
    const c = o.carpet === false ? 0 : w * 0.33;
    for (let i = 0; i < n; i++) step(b, { w, c, sh, sd, y: sh * i, z: -sd * i });
    const L = Math.hypot(rise, run);
    const a = Math.atan2(rise, run);
    b.wall({ at: [0, rise / 2 - 0.1 * Math.cos(a), -run / 2 - 0.1 * Math.sin(a)], rot: [a, 0, 0], size: [w, 0.1, L + 0.1], surf: 'stone' });
    b.wall({ at: [0, 0, -run * 0.71], size: [w, rise * 0.4, run * 0.58], noNav: true });
    for (const s of [-1, 1]) cheek(b, { x: s * (w / 2 + 0.07), rise, run, L, a, light: o.light });
    // underside, so nobody in the hall looks up through the treads
    const u = 0.3 / Math.cos(a);
    b.quad('enamel', {
      tint: 'cream',
      p: [
        [-w / 2, -0.02, -0.62],
        [w / 2, -0.02, -0.62],
        [w / 2, rise - u, -run],
        [-w / 2, rise - u, -run],
      ].reverse(),
      seg: 1.5,
    });
    if (o.landing) b.at({ y: rise, z: -run }, () => landing(b, { w: w + 0.28, d: o.landing, drop: rise, open: o.open || 'far', columns: o.columns }));
  });
}
function step(b, { w, c, sh, sd, y, z }) {
  const riser = (mat, x0, x1, out, q) =>
    b.quad(mat, {
      p: [
        [x0, y, z + out],
        [x1, y, z + out],
        [x1, y + sh, z + out],
        [x0, y + sh, z + out],
      ],
      seg: 2,
      ...q,
    });
  const tread = (mat, x0, x1, up, q) =>
    b.quad(mat, {
      p: [
        [x0, y + sh + up, z + up],
        [x1, y + sh + up, z + up],
        [x1, y + sh + up, z - sd],
        [x0, y + sh + up, z - sd],
      ],
      seg: 2,
      ...q,
    });
  for (const [a, e] of c
    ? [
        [-w / 2, -c],
        [c, w / 2],
      ]
    : [[-w / 2, w / 2]]) {
    riser('terrazzo', a, e, 0, { tint: 'slate' });
    tread('terrazzo', a, e, 0, { tint: 0xf4ead6 });
    b.box('brass', { at: [(a + e) / 2, y + sh - 0.012, z - 0.006], size: [e - a, 0.017, 0.03], bevel: 0, skip: 'z- y-' });
  }
  if (!c) return;
  riser('carpet', -c, c, 0.006);
  tread('carpet', -c, c, 0.006);
  b.box('brass', { at: [0, y + 0.012, z + 0.012], size: [c * 2 + 0.06, 0.016, 0.014], bevel: 0, skip: 'z- y-' });
}
/** Solid side of a stair: cream face, walnut cap, brass rail, and a stone newel with a globe on it. */
function cheek(b, { x, rise, run, L, a, light }) {
  const h = 0.86;
  const shape = [
    [-0.14, 0],
    [0.14 + run * 0.08, 0],
    [run - 0.02, rise - 0.36],
    [run - 0.02, rise + h - 0.012],
    [-0.14, h],
  ];
  b.at({ x, ry: HALF }, () => b.extrude('enamel', { shape, d: 0.12, center: true, tint: 'cream', bevel: 0.01, seg: 1.5 }));
  for (const s of [-1, 1]) {
    // along the slope: [distance below the top edge, height, material, tint]
    for (const [lo, up, mat, tint, out] of [
      [0.2, 0.42, 'enamel', 'bottle', 0.004],
      [0.16, 0.025, 'brass', null, 0.012],
      [0.635, 0.025, 'brass', null, 0.012],
    ]) {
      const X = x + s * (0.06 + out);
      const y = (z) => h + (rise * z) / (run - 0.02);
      const P = [
        [X, y(0) - lo - up, 0.1],
        [X, y(run) - lo - up, -run + 0.02],
        [X, y(run) - lo, -run + 0.02],
        [X, y(0) - lo, 0.1],
      ];
      b.quad(mat, { tint, p: s > 0 ? P : [P[1], P[0], P[3], P[2]], seg: mat === 'brass' ? 3 : 1.4 });
    }
  }
  b.tube('walnut', {
    path: [
      [x, h + 0.01, 0.14],
      [x, rise + h + 0.01, -run + 0.02],
    ],
    r: 0.07,
    radial: 6,
    seg: 1.8,
    caps: true,
  });
  b.tube('brass', {
    path: [
      [x, h + 0.2, 0.05],
      [x, rise + h + 0.2, -run + 0.02],
    ],
    r: 0.022,
    radial: 6,
    seg: 2.4,
    caps: true,
  });
  const k = Math.round(L / 1.6);
  for (let i = 0; i <= k; i++)
    b.cyl('brass', {
      at: [x, h + 0.06 + ((rise - 0.06) * i) / k, -((run - 0.1) * i) / k],
      r: 0.012,
      h: 0.15,
      seg: 5,
      caps: false,
    });
  b.box('terrazzo', { at: [x, 0, 0.3], size: [0.34, 1.12, 0.34], tint: 'slate', bevel: 0.025, skip: 'y-' });
  b.lathe('brass', {
    at: [x, 1.12, 0.3],
    profile: [
      [0.12, 0],
      [0.1, 0.03],
      [0.05, 0.08],
      [0.07, 0.12],
    ],
    seg: 9,
  });
  b.glow('sphere', { at: [x, 1.23, 0.3], r: 0.13, seg: lod(b, 12, 8), rings: 6, tint: 0xffe6c4, power: 2.8 });
  if (light !== false) b.light({ at: [x, 1.36, 0.3], color: 0xffdcae, power: 2.4, range: 6, size: 0.13, clear: 0.4 });
  b.wall({ at: [x, 0, 0.3], size: [0.34, 1.5, 0.34], noNav: true });
  b.wall({ at: [x, rise / 2 + h / 2 - 0.45 * Math.cos(a), -run / 2], rot: [a, 0, 0], size: [0.12, 0.9, L], noNav: true });
}
/** Platform at the head of a stair. Frame: stair arrives at z = 0, platform runs to -d, y = 0 is its floor. */
function landing(b, { w, d, drop, open, columns }) {
  const T = 0.34;
  b.quad('terrazzo', {
    p: [
      [-w / 2, 0, 0],
      [w / 2, 0, 0],
      [w / 2, 0, -d],
      [-w / 2, 0, -d],
    ],
    tint: 0xf4ead6,
    seg: 1.3,
  });
  b.quad('enamel', {
    p: [
      [-w / 2, -T, -d],
      [w / 2, -T, -d],
      [w / 2, -T, 0],
      [-w / 2, -T, 0],
    ],
    tint: 0xe9dcc0,
    seg: 1.3,
  });
  b.quad('enamel', {
    p: [
      [-w / 2, -T, 0],
      [w / 2, -T, 0],
      [w / 2, 0, 0],
      [-w / 2, 0, 0],
    ],
    tint: 'cream',
  });
  b.wall({ at: [0, -T, -d / 2], size: [w, T, d], surf: 'stone' });
  const sides = { left: [-w / 2, -d / 2, -HALF, d], right: [w / 2, -d / 2, HALF, d], far: [0, -d, Math.PI, w] };
  for (const [k, [x, z, ry, len]] of Object.entries(sides)) if (k !== open) b.at({ x, z, ry }, () => parapet(b, { from: -len / 2, to: len / 2 }));
  if (columns === false) return;
  const s = lod(b, 10, 8);
  for (const [x, z] of [
    [-w / 2 + 0.22, -d + 0.22],
    [w / 2 - 0.22, -d + 0.22],
  ]) {
    b.lathe('terrazzo', {
      at: [x, -drop, z],
      tint: 'slate',
      profile: [
        [0.2, 0],
        [0.2, 0.16],
        [0.13, 0.22],
      ],
      seg: s,
      crease: 0.5,
    });
    b.lathe('brass', {
      at: [x, -drop + 0.2, z],
      profile: [
        [0.05, 0],
        [0.085, 0.9],
        [0.085, 1.0],
      ],
      seg: s,
    });
    b.lathe('enamel', {
      at: [x, -drop + 1.2, z],
      tint: 'cream',
      profile: [
        [0.085, 0],
        [0.085, drop - T - 1.7],
      ],
      seg: s,
      vseg: 1.4,
    });
    b.lathe('brass', {
      at: [x, -T - 0.52, z],
      profile: [
        [0.085, 0],
        [0.094, 0.24],
        [0.2, 0.5],
        [0.21, 0.52],
      ],
      seg: s,
      crease: 0.8,
    });
    b._solidCyl(x, -drop, z, 0.17, drop - T, { surf: 'metal' });
  }
}
