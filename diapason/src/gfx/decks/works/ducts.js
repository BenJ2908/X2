// Ways round the back: crawl ducts, their hatches, and the mouths of tunnels.
import { STYLES, face, sign } from '../../kit.js';
import { bend, bolts, pairs, rect, rivets, spaced, section, slab, strut } from './common.js';
import { place } from './ironwork.js';

/** Low riveted duct, to be crawled through. Rooms 1.3 to 1.6 m wide and 1.25 to 1.5 m high. Room options: ring (1.2 between joints), lamp (1.6; one
 * every `lampEvery` = 4 m), tint, pipe (false: no pipe along the floor) */
STYLES.duct = {
  surf: 'metal',
  floor(b, r) {
    slab(b, 'tread', r.x[0], r.x[1], r.z[0], r.z[1], r.y, { seg: 0.9 });
    b.wall({ at: [(r.x[0] + r.x[1]) / 2, r.y - 0.2, (r.z[0] + r.z[1]) / 2], size: [r.w + 0.3, 0.2, r.d + 0.3], surf: 'metal' });
  },
  wall(b, w, { room }) {
    for (const s of w.segs) face(b, 'steel', s.x0, s.x1, s.y0, s.y1, { tint: room.tint || 0x8a918c, seg: 0.9 });
    const long = (w.side === 'e' || w.side === 'w') === room.d >= room.w;
    if (!long) return;
    const n = Math.max(1, Math.round(w.len / (room.ring || 1.2)));
    for (const s of w.full)
      for (let i = 0; i <= n; i++) {
        const x = (w.len * i) / n - w.len / 2;
        if (x < s.x0 - 0.01 || x > s.x1 + 0.01) continue;
        const u = Math.min(s.x1 - 0.04, Math.max(s.x0 + 0.04, x));
        b.box('steel', { at: [u, 0, 0.012], size: [0.075, w.h, 0.024], tint: 'slate', bevel: 0.005, skip: 'z- y- y+' });
        rivets(b, spaced([u, 0.12, 0.024], [u, w.h - 0.1, 0.024], 0.24), [0, 0, 1], { r: 0.011 });
      }
    if (w.side === 'n' || w.side === 'e')
      for (const s of w.full)
        b.tube('rubber', {
          path: [
            [s.x0, w.h - 0.13, 0.04],
            [s.x1, w.h - 0.13, 0.04],
          ],
          r: 0.018,
          radial: 6,
          seg: 2.4,
          tint: 'ink',
        });
  },
  ceiling(b, r) {
    const y = r.y + r.h;
    b.quad('steel', {
      tint: r.tint || 0x8a918c,
      seg: 0.9,
      p: [
        [r.x[0], y, r.z[0]],
        [r.x[1], y, r.z[0]],
        [r.x[1], y, r.z[1]],
        [r.x[0], y, r.z[1]],
      ],
    });
    const alongZ = r.d >= r.w;
    const L = alongZ ? r.d : r.w;
    const n = Math.max(1, Math.round(L / (r.ring || 1.2)));
    for (let i = 0; i <= n; i++) {
      const v = Math.min(L - 0.04, Math.max(0.04, (L * i) / n));
      const at = alongZ ? [(r.x[0] + r.x[1]) / 2, y - 0.024, r.z[0] + v] : [r.x[0] + v, y - 0.024, (r.z[0] + r.z[1]) / 2];
      b.box('steel', { at, size: alongZ ? [r.w, 0.024, 0.075] : [0.075, 0.024, r.d], tint: 'slate', bevel: 0.005, skip: 'y+' });
    }
    b.wall({ at: [(r.x[0] + r.x[1]) / 2, y, (r.z[0] + r.z[1]) / 2], size: [r.w + 0.3, 0.2, r.d + 0.3], noNav: true });
  },
  lamps(b, r) {
    const alongZ = r.d >= r.w;
    const L = alongZ ? r.d : r.w;
    const n = Math.max(1, Math.round(L / (r.lampEvery || 4)));
    for (let i = 0; i < n; i++) {
      const v = (L * (i + 0.5)) / n;
      const at = alongZ ? [r.x[0] + 0.05, r.y + r.h - 0.32, r.z[0] + v] : [r.x[0] + v, r.y + r.h - 0.32, r.z[1] - 0.05];
      b.at({ x: at[0], y: at[1], z: at[2], ry: alongZ ? Math.PI / 2 : Math.PI }, () => {
        b.box('iron', { at: [0, -0.07, -0.03], size: [0.24, 0.14, 0.05], tint: 'ink', bevel: 0.014, skip: 'z-' });
        b.glow('box', { at: [0, -0.04, 0.005], size: [0.17, 0.08, 0.03], tint: 0xffc37a, power: 4 });
        for (const x of [-0.05, 0.05]) strut(b, 'iron', [x, -0.06, 0.03], [x, 0.06, 0.03], { w: 0.012, t: 0.008, up: [0, 0, 1], tint: 'ink' });
        b.light({ at: [0, 0, 0.22], color: 0xffc37a, power: r.lamp ?? 1.6, range: 4.5, size: 0.12 });
      });
    }
  },
};
/** Frame round a duct mouth, with its grille leaning beside it. at = middle of the sill, on the wall, facing +z. o: w (1.1), h (1.3; a crouching
 * person is 1.12 high, so never under 1.2), text, grille (1: which side it leans on; 0 none) */
export function ductHatch(b, o) {
  const w = o.w || 1.1;
  const h = o.h || 1.3;
  b.at(place(o), () => {
    for (const s of [-1, 1])
      b.box('steel', { at: [s * (w / 2 + 0.044), -0.02, 0.03], size: [0.1, h + 0.12, 0.06], tint: 'mustard', bevel: 0.014, skip: 'z-' });
    b.box('steel', { at: [0, h - 0.006, 0.03], size: [w, 0.1, 0.058], tint: 'mustard', bevel: 0.014, skip: 'z- x- x+' });
    b.box('tread', { at: [0, -0.02, 0.04], size: [w, 0.03, 0.09], bevel: 0.004, skip: 'z- y-' });
    const c = [];
    for (const s of [-1, 1]) for (const y of [0.1, h * 0.5, h - 0.04]) c.push([s * (w / 2 + 0.05), y, 0.06]);
    bolts(b, c, [0, 0, 1], { r: 0.016 });
    if (o.text !== null) sign(b, o.text || 'NOT A SHORT CUT', { at: [0, h + 0.14, 0.004], h: 0.14, w: 0.8, style: 'small' });
    const g = o.grille ?? 1;
    if (!g) return;
    b.at({ x: g * (w + 0.22), z: 0.24, rx: -0.2, rz: g * -0.05 }, () => {
      for (const s of [-1, 1]) {
        b.box('steel', { at: [s * (w / 2 - 0.04), 0, 0], size: [0.08, h, 0.03], tint: 'mustard', bevel: 0.006 });
        b.box('steel', { at: [0, s > 0 ? h - 0.08 : 0, 0], size: [w - 0.16, 0.08, 0.028], tint: 'mustard', bevel: 0.006, skip: 'x- x+' });
      }
      const n = Math.round(h / 0.1);
      for (let i = 1; i < n; i++)
        strut(b, 'steel', [-w / 2 + 0.07, (h * i) / n, 0], [w / 2 - 0.07, (h * i) / n, 0], { w: 0.05, t: 0.008, up: [0, 0.8, 0.6], tint: 'slate' });
    });
    b.wall({ at: [g * (w + 0.22), 0, 0.14], size: [w, h, 0.24], noBake: true });
  });
}
/** Iron surround for the mouth of a tram tunnel, lamps all the way round it. at = middle of the opening at platform height, facing +z. o: w (3.6),
 * h (4.4), below (1.5: how far it goes down past the platform), lamps (0xffb765), text */
export function tunnelMouth(b, o = {}) {
  const w = o.w || 3.6;
  const h = o.h || 4.4;
  const lo = -(o.below ?? 1.5);
  b.at(place(o), () => {
    const path = pairs([w / 2, lo, w / 2, h, -w / 2, h, -w / 2, lo]).map((p) => [p[0], p[1], 0.1]);
    bend(b, 'iron', path, [0, 0, 1], cShapeOut(0.34, 0.2), { tint: 'soot', seg: 1.4 });
    const n = 7;
    const c = o.lamps ?? 0xffb765;
    for (const s of [-1, 1])
      for (let i = 0; i < n; i++) {
        const y = lo + 0.3 + ((h - lo - 0.4) * i) / (n - 1);
        b.glow('sphere', { at: [s * (w / 2 + 0.1), y, 0.29], r: 0.055, tint: c, power: 5, seg: 6, rings: 4 });
      }
    for (let i = 1; i < 5; i++) b.glow('sphere', { at: [w * (-0.5 + i / 5), h + 0.1, 0.29], r: 0.055, tint: c, power: 5, seg: 6, rings: 4 });
    for (const s of [-1, 1]) b.light({ at: [s * (w / 2 - 0.1), h * 0.55, 0.7], color: c, power: 4, range: 6, size: 0.8, noShadow: true });
    if (o.text) {
      b.box('enamel', { at: [0, h + 0.36, 0.08], size: [w * 0.9, 0.5, 0.06], tint: 'ink', bevel: 0.016 });
      sign(b, o.text, { at: [0, h + 0.39, 0.1105], h: 0.44, w: w * 0.86, style: 'station' });
    }
    section(b, 'iron', [-w / 2, lo, 0.02], [w / 2, lo, 0.02], rect(0.3, 0.2), { tint: 'ink' });
  });
}
const cShapeOut = (d, t) => pairs([-d / 2, 0, d / 2, 0, d / 2, t, -d / 2, t]);
