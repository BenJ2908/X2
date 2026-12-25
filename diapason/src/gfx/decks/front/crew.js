// Style `crew`: where the people who work here live. Lino, half-tiled walls, painted ribs, enamel lamps over the tables.
//
// Room options: scheme ('green' | 'cream' | 'rose' | 'blue'), dado (1.3), bay (2.4, between the ribs), lamp ('cone' | 'none'), lampPower (6),
//   lampEvery (2.9), lampDrop, lampAt (world x or z across the room; the middle if left out), pipes (true), border (true)
import { STYLES, face, rail } from '../../kit.js';
import { lod, polished } from './util.js';
import { coneLamp } from './shops.js';

const SCHEMES = {
  green: { tile: 'celadon', band: 'bottle', wall: 0xe3d3a8, skirt: 'deepgreen', lamp: 'bottle', edge: 'bottle' },
  cream: { tile: 'cream', band: 'oxblood', wall: 0xc9b98c, skirt: 'oxblood', lamp: 'oxblood', edge: 'oxblood' },
  rose: { tile: 0xd9a48e, band: 'oxblood', wall: 0xeadfc4, skirt: 'oxblood', lamp: 'cream', edge: 'oxblood' },
  blue: { tile: 0x9fb9b8, band: 'slate', wall: 0xe0d6bb, skirt: 'slate', lamp: 'slate', edge: 'slate' },
};
const scheme = (r) => SCHEMES[r.scheme] || SCHEMES.green;
/** Ribs along a stretch: how many gaps. */
const gaps = (len, bay) => Math.max(1, Math.round(len / bay));

STYLES.crew = {
  surf: 'wood',

  floor(b, r) {
    const c = scheme(r);
    const { x, z, y } = r;
    const m = r.border === false ? 0 : Math.min(0.34, r.w * 0.1, r.d * 0.1);
    const flat = (mat, x0, x1, z0, z1, o) => b.quad(mat, { p: [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], ...o });
    flat('lino', x[0] + m, x[1] - m, z[0] + m, z[1] - m, { seg: 0.75, tint: r.floorTint });
    if (m)
      for (const [a, e, f, g] of [
        [x[0], x[1], z[0], z[0] + m], [x[0], x[1], z[1] - m, z[1]], [x[0], x[0] + m, z[0] + m, z[1] - m], [x[1] - m, x[1], z[0] + m, z[1] - m],
      ])
        flat('rubber', a, e, f, g, { tint: c.edge, seg: 1, gloss: 1.3 });
    b.wall({ at: [(x[0] + x[1]) / 2, y - 0.4, (z[0] + z[1]) / 2], size: [r.w + 0.7, 0.4, r.d + 0.7], surf: 'wood' });
  },

  wall(b, w, { room }) {
    const c = scheme(room);
    const H = w.h;
    const D = room.dado ?? Math.min(1.3, H * 0.48);
    const top = H - 0.42;
    const zone = (mat, lo, hi, o) => {
      for (const s of w.segs) {
        const a = Math.max(lo, s.y0);
        const e = Math.min(hi, s.y1);
        if (e - a > 0.01) face(b, mat, s.x0, s.x1, a, e, o);
      }
    };
    zone('tile', 0, D - 0.22, { tint: c.tile, seg: 1 });
    zone('tile', D - 0.22, D - 0.07, { tint: c.band, seg: 1.4 });
    zone('tile', D - 0.07, D, { tint: c.tile, seg: 1.4 });
    zone('enamel', D, top, { tint: c.wall, gloss: 1.25, seg: 0.95 });
    zone('enamel', top, H, { tint: 'cream', gloss: 1.2, seg: 1.4 });
    rail(b, 'rubber', w, 0, [[0.05, 0], [0.045, 0.1], [0.012, 0.14], [0, 0.14]], { tint: c.skirt, seg: 2 });
    rail(b, 'walnut', w, D, [[0, -0.02], [0.03, -0.012], [0.045, 0.01], [0.04, 0.04], [0, 0.055]], { crease: 0.7, seg: 1.6 });
    rail(b, 'walnut', w, top, [[0, -0.02], [0.024, -0.01], [0.024, 0.025], [0, 0.035]], { seg: 2 });

    // the ship's own ribs, painted, with a knee where they meet the beams
    const bay = room.bay || 2.4;
    const rib = (x) => {
      b.box('enamel', { at: [x, 0, 0.035], size: [0.13, H, 0.07], tint: 'oxide', bevel: lod(b, 0.012, 0.012), skip: 'z- y- y+', seg: 1.2 });
      b.box('enamel', { at: [x, 0, 0.085], size: [0.05, H - 0.02, 0.04], tint: 'oxide', bevel: 0, skip: 'z- y- y+', seg: 1.6 });
      b.extrude('enamel', {
        at: [x, H, 0.07],
        rot: [0, -Math.PI / 2, 0],
        center: true,
        shape: [[0, 0], [0, -0.5], [0.05, -0.34], [0.14, -0.2], [0.3, -0.1], [0.44, 0]],
        d: 0.05,
        bevel: lod(b, 0.006, 0),
        tint: 'oxide',
      });
      if (b.detail) for (const y of [0.3, 0.9, 1.6, H - 0.6]) for (const s of [-1, 1]) b.sphere('enamel', {
        at: [x + s * 0.045, y - 0.01, 0.068], r: 0.011, seg: 5, rings: 3, tint: 'oxide',
      });
    };
    const done = [];
    for (const s of w.full) {
      const n = gaps(s.x1 - s.x0, bay);
      for (let i = 0; i <= n; i++) {
        const x = s.x0 + ((s.x1 - s.x0) * i) / n;
        if (x < 0.4 || x > w.len - 0.4 || (s.x1 - s.x0 < 0.6 && i)) continue;
        const X = i === 0 ? x + 0.1 : i === n ? x - 0.1 : x;
        if (done.some((q) => Math.abs(q - X) < 0.3)) continue;
        done.push(X);
        rib(X);
      }
    }
    if (room.pipes === false || w.cuts.some((q) => q.y1 > H - 0.3)) return;
    // two pipes along the top: hot, and not as hot
    for (const [y, z, r, t] of [[H - 0.16, 0.2, 0.034, 'cream'], [H - 0.27, 0.17, 0.021, 'ochre']])
      b.tube('enamel', { path: [[0.24, y, z], [w.len - 0.24, y, z]], r, radial: lod(b, 8, 6), tint: t, seg: 1.6, caps: true });
  },

  ceiling(b, r) {
    const { x, z } = r;
    const y = r.y + r.h;
    const alongZ = r.d >= r.w;
    b.quad('enamel', { tint: 0xeadcba, gloss: 1.2, p: [[x[0], y, z[0]], [x[1], y, z[0]], [x[1], y, z[1]], [x[0], y, z[1]]], seg: 1 });
    // a beam from every pair of ribs on the long sides
    const L = alongZ ? r.d : r.w;
    const n = gaps(L, r.bay || 2.4);
    for (let i = 1; i < n; i++) {
      const t = (L * i) / n;
      if (alongZ) b.box('enamel', {
        at: [(x[0] + x[1]) / 2, y - 0.13, z[0] + t], size: [r.w - 0.1, 0.135, 0.13], tint: 'oxide', bevel: 0.012, skip: 'y+ x- x+', seg: 1.2,
      });
      else b.box('enamel', {
        at: [x[0] + t, y - 0.13, (z[0] + z[1]) / 2], size: [0.13, 0.135, r.d - 0.1], tint: 'oxide', bevel: 0.012, skip: 'y+ z- z+', seg: 1.2,
      });
    }
  },

  lamps(b, r) {
    if (r.lamp === 'none') return;
    const c = scheme(r);
    const alongZ = r.d >= r.w;
    const L = alongZ ? r.d : r.w;
    const n = Math.max(1, Math.round(L / (r.lampEvery || 2.9)));
    const mid = r.lampAt ?? (alongZ ? (r.x[0] + r.x[1]) / 2 : (r.z[0] + r.z[1]) / 2);
    const drop = r.lampDrop ?? Math.max(0.42, r.h - 2.2);
    polished(b, () => {
      for (let i = 0; i < n; i++) {
        const t = (alongZ ? r.z[0] : r.x[0]) + (L * (i + 0.5)) / n;
        const at = alongZ ? [mid, r.y + r.h, t] : [t, r.y + r.h, mid];
        coneLamp(b, { at, drop, r: 0.21, tint: c.lamp, power: r.lampPower ?? 6, range: 6.5, size: 0.42 });
        // what bounces about under the ceiling
        b.light({ at: [at[0], at[1] - 0.34, at[2]], color: 0xffd9a8, power: (r.lampPower ?? 6) * 0.26, range: 5, size: 0.5, clear: 0.6 });
      }
    });
  },
};
