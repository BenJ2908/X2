// What moves people about the Great: the departure board, the clocks, the lifts, the tram stop, the big window at the end.
// Wall things: the wall at z = 0 and +z into the hall. Free-standing things face +z. Everything stands on y = 0.
import { sign } from '../../kit.js';
import { archRing, bright, frameAt, frameOf, inside, label, lod } from './util.js';
import { jewel } from './parts.js';
import { roundScreen } from './desks.js';
import { FLAPS } from './flaps.js';
import { posterFrame } from './furniture.js';
import './signs.js';

const HALF = Math.PI / 2;
const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, n > 1 ? i / (n - 1) : 0.5));

// ---- time ----------------------------------------------------------------------------------------------------------
/**
 * Departure board: walnut and brass, a row of flaps for the heading and eight below it, a clock on top. Hangs or stands.
 * o: at (middle of its underside), ry, both (flaps on the back too), hang (metres of rod up to the roof), legs (metres down to the floor).
 * Returns { faces: [frame, frame?], clock }. Hand it to `new FlapBoard(L, faces)` to make it say something. About 900 triangles.
 */
export const departureBoard = bright((b, o) => {
  const { w, h } = FLAPS;
  const W = w + 0.44;
  const H = h + 0.86;
  const F = { faces: [] };
  b.box('walnut', { size: [W, H, 0.42], bevel: 0.03, seg: 1.4 });
  for (const s of [-1, 1]) {
    b.box('burl', { at: [s * (W / 2 + 0.09), -0.06, 0], size: [0.2, H + 0.12, 0.52], bevel: 0.03, seg: 1.5 });
    b.lathe('brass', {
      at: [s * (W / 2 + 0.09), -0.2, 0], profile: [[0, 0], [0.07, 0.04], [0.1, 0.1], [0.12, 0.15]], seg: lod(b, 12, 8), crease: 1.1,
    });
    b.lathe('brass', {
      at: [s * (W / 2 + 0.09), H + 0.06, 0], profile: [[0.12, 0], [0.13, 0.03], [0.05, 0.08], [0.07, 0.14], [0, 0.2]], seg: lod(b, 12, 8),
      crease: 1,
    });
  }
  const sides = o.both ? [0, Math.PI] : [0];
  for (const ry of sides)
    b.at({ ry }, () => {
      const z = 0.212;
      const y0 = 0.16;
      for (const q of [y0 - 0.05, y0 + h + 0.01]) b.box('brass', { at: [0, q, z], size: [w + 0.12, 0.04, 0.04], bevel: 0.01, skip: 'z-' });
      for (const s of [-1, 1]) b.box('brass', {
        at: [s * (w / 2 + 0.04), y0 - 0.01, z], size: [0.04, h + 0.02, 0.04], bevel: 0.01, skip: 'z- y- y+',
      });
      b.quad('iron', { tint: 'ink', p: [[-w / 2, y0, z], [w / 2, y0, z], [w / 2, y0 + h, z], [-w / 2, y0 + h, z]], nu: 3, nv: 1 });
      FLAPS.lines.forEach((l) => sign(b, 'blank', { style: 'flaps', at: [0, y0 + l.y, z], w, h: l.h, px: 120, gloss: 0.7 }));
      sign(b, o.title || 'DEPARTURES', { style: 'gilt', at: [0, y0 + h + 0.12, z], w: 3.4, h: 0.4, px: 130 });
      for (const s of [-1, 1]) sign(b, 'loop', { style: 'frieze', at: [s * 2.95, y0 + h + 0.18, z], w: 1.9, h: 0.28, px: 110 });
      F.faces.push(frameOf(b, [0, y0, z + 0.02], { w, h }));
    });
  b.at({ y: H + 0.5 }, () => {
    F.clock = drumClock(b, { r: 0.5, depth: 0.34 });
    b.box('walnut', { at: [0, -0.56, 0], size: [1.5, 0.16, 0.44], bevel: 0.03 });
    b.extrude('walnut', { at: [0, -0.4, -0.13], shape: [[-0.62, 0], [0.62, 0], [0.36, 0.34], [-0.36, 0.34]], d: 0.26, bevel: 0.02 });
  });
  for (const s of [-1, 1]) {
    if (o.hang) b.cyl('brass', { at: [s * W * 0.34, H, 0], r: 0.035, h: o.hang, seg: 7, caps: false });
    if (o.legs) {
      b.lathe('brass', {
        at: [s * (W / 2 + 0.09), -o.legs, 0], profile: [[0.2, 0], [0.19, 0.04], [0.09, 0.12], [0.075, 0.5], [0.075, o.legs - 0.2]],
        seg: lod(b, 12, 8), vseg: 1.6, crease: 0.9,
      });
      b._solidCyl(s * (W / 2 + 0.09), -o.legs, 0, 0.16, o.legs, {});
    }
  }
  // two hooded lamps along the top, so it can be read from the far end
  if (o.lamps !== false)
    for (const ry of sides)
      b.at({ ry }, () => {
        for (const x of [-w * 0.3, w * 0.3]) {
          b.tube('brass', { path: [[x, H - 0.02, 0.1], [x, H + 0.22, 0.3], [x, H + 0.2, 0.86]], r: 0.016, radial: 5, bend: 0.12 });
          b.box('brass', { at: [x, H + 0.14, 0.86], size: [1.5, 0.07, 0.16], bevel: 0.02 });
          b.glow('box', { at: [x, H + 0.133, 0.86], size: [1.4, 0.008, 0.1], tint: 0xffe6c0, power: 3 });
          b.light({
            type: 'spot', at: [x, H + 0.05, 0.95], dir: [0, -1, -0.42], angle: 1, soft: 0.6, color: 0xffe2b8, power: 20, range: 7, size: 0.3,
            clear: 0.2,
          });
        }
      });
  return F;
});
/** Round clock in a brass drum with a face each side. Frame at its middle. o: r, depth, back (true) */
export function drumClock(b, o = {}) {
  const r = o.r || 0.42;
  const d = (o.depth || 0.26) / 2;
  const n = lod(b, 26, 16);
  b.lathe('brass', {
    at: [0, 0, -d], rot: [HALF, 0, 0],
    profile: [
      [r * 1.0, -0.012], [r * 1.12, 0], [r * 1.15, 0.03], [r * 1.09, 0.06], [r * 1.09, d * 2 - 0.06], [r * 1.15, d * 2 - 0.03], [r * 1.12, d * 2],
      [r * 1.0, d * 2 + 0.012],
    ],
    seg: n, crease: 0.7,
  });
  for (const ry of o.back === false ? [0] : [0, Math.PI]) b.at({ ry }, () => roundScreen(b, {
    at: [0, 0, d + 0.008], r: r * 1.01, kind: 'clock', tint: 0xffe9c6, power: o.power || 3.4,
  }));
  return frameOf(b, [0, 0, 0], { r });
}
/**
 * Clock on a green iron post with two globes (at on the floor), on a wall bracket (o.wall: height of its middle), or flat on the wall (wall and
 * flat: true).
 * o: at, ry, h (3.5), r (0.4), wall, text (little plate under it). (640, 980)
 */
export const hallClock = bright((b, o) => {
  const r = o.r || 0.4;
  if (o.flat) {
    const z = o.out || 0.1; // far enough out to clear a pier, on a short brass neck
    if (z > 0.2) b.cyl('brass', { at: [0, o.wall, 0], rot: [HALF, 0, 0], r: r * 0.55, h: z, seg: lod(b, 16, 10), caps: false });
    return inside(b, { y: o.wall, z }, () => drumClock(b, { r, depth: 0.18, back: false, power: o.power }));
  }
  if (o.wall) {
    b.box('brass', { at: [0, o.wall - 0.2, 0.02], size: [0.16, 0.4, 0.04], bevel: 0.012 });
    b.tube('brass', { path: [[0, o.wall - 0.1, 0.02], [0, o.wall - 0.1, 0.25], [0, o.wall, 0.36]], r: 0.026, radial: 6, bend: 0.1 });
    b.tube('brass', { path: [[0, o.wall + 0.12, 0.02], [0, o.wall + 0.06, 0.36]], r: 0.012, radial: 5 });
    return inside(b, { y: o.wall, z: 0.36 + r, ry: HALF }, () => drumClock(b, { r }));
  }
  const h = o.h || 3.5;
  const n = lod(b, 12, 8);
  b.lathe('terrazzo', { tint: 'slate', profile: [[0.34, 0], [0.34, 0.16], [0.2, 0.26]], seg: 8, crease: 0.4 });
  b.lathe('enamel', {
    at: [0, 0.24, 0], tint: 'bottle',
    profile: [[0.16, 0], [0.13, 0.1], [0.08, 0.22], [0.095, 0.3], [0.06, 0.4], [0.05, h - r * 2 - 0.55], [0.09, h - r * 2 - 0.46]], seg: n,
    crease: 0.8, vseg: 1.4,
  });
  for (const y of [0.62, h * 0.4]) b.lathe('brass', { at: [0, y, 0], profile: [[0.06, 0], [0.085, 0.02], [0.085, 0.07], [0.06, 0.09]], seg: n });
  let F;
  b.at({ y: h - r }, () => (F = drumClock(b, { r })));
  b.lathe('brass', { at: [0, h + r * 0.1, 0], profile: [[0.07, 0], [0.04, 0.06], [0.05, 0.1], [0, 0.18]], seg: 8, crease: 1 });
  for (const s of [-1, 1]) {
    b.tube('brass', {
      path: [[0, h - r * 2 - 0.5, 0], [s * 0.42, h - r * 2 - 0.5, 0], [s * 0.58, h - r * 2 - 0.3, 0]], r: 0.018, radial: 5, bend: 0.14,
    });
    b.lathe('brass', { at: [s * 0.58, h - r * 2 - 0.32, 0], profile: [[0.03, 0], [0.075, 0.05]], seg: 8 });
    b.glow('sphere', { at: [s * 0.58, h - r * 2 - 0.28, 0], r: 0.12, seg: lod(b, 11, 8), rings: 6, tint: 0xffe6c4, power: 2.6 });
  }
  if (o.text) for (const ry of [0, Math.PI]) b.at({ ry }, () => label(b, o.text, {
    at: [0, h * 0.4 + 0.2, 0.07], w: 0.5, h: 0.2, bg: '#efe6d2', px: 130,
  }));
  b.light({ at: [0, h - r * 2 - 0.1, 0.4], color: 0xffdcae, power: o.power ?? 5, range: 7, size: 0.4, clear: 0.6 });
  b._solidCyl(0, 0, 0, 0.3, h, {});
  return F;
});

// ---- lifts ----------------------------------------------------------------------------------------------------------
/** One leaf of a lift door in brass with reeds on it; hinge edge at x = 0, runs to +x * side. Works in a ModelBuilder. o: w, h, side */
export function liftLeaf(b, o = {}) {
  const w = o.w || 0.85;
  const h = o.h || 2.45;
  const s = o.side || 1;
  b.box('brass', { at: [(s * w) / 2, 0, 0], size: [w, h, 0.05], bevel: 0.008, gloss: 0.9, seg: 1.2 });
  each(5, (i) => {
    const x = s * (0.1 + (i * (w - 0.2)) / 4);
    const t = h * (0.9 - Math.pow(i / 4, 1.4) * 0.34);
    b.lathe('enamel', {
      at: [x, 0.1, 0.02], arc: [-1.4, 1.4], tint: i % 2 ? 'cream' : 'bottle',
      profile: [[0.008, 0], [0.046, 0.3], [0.046, t - 0.14], [0.012, t - 0.1]], seg: 5, crease: 0.8, vseg: 1.6,
    });
  });
}
/**
 * Bank of lifts in a panelled front that stands 2.2 m out from the wall. o: n (3), pitch (3.3), h (3.6), floors (names on the dials),
 * show (which floor each needle points to), open (which lift stands open; 1. -1: none), live (leave the open lift's doors out), title.
 * Returns { lifts: [{ door, dial, call, car }], w }. dial: needle pivot; the scale runs from -90 to +90 degrees. (4.1k, 5k for three)
 */
export const liftBank = bright((b, o) => {
  const n = o.n || 3;
  const pitch = o.pitch || 3.3;
  const h = o.h || 3.6;
  const d = 2.2;
  const w = n * pitch + 0.3;
  const dw = 0.85;
  const dh = 2.45;
  const open = o.open ?? Math.floor(n / 2);
  const names = o.floors || ['ECHO', 'PEDAL', 'GREAT', 'SWELL', 'CHOIR', 'HULL'];
  const F = { w, lifts: [] };
  const q = (mat, x0, x1, y0, y1, z, p = {}) => b.quad(mat, { p: [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], ...p });
  for (const s of [-1, 1]) {
    b.at({ x: (s * w) / 2, z: d / 2, ry: s * HALF }, () => q('burl', -d / 2, d / 2, 0, h, 0, { seg: 1.3 }));
    b.wall({ at: [s * (w / 2 - 0.07), 0, d / 2], size: [0.14, h, d], surf: 'wood' });
  }
  b.quad('walnut', { p: [[-w / 2, h, d], [w / 2, h, d], [w / 2, h, 0], [-w / 2, h, 0]], seg: 2 });
  for (let i = 0; i < n; i++) {
    const L = {};
    F.lifts.push(L);
    b.at({ x: (i - (n - 1) / 2) * pitch, z: d }, () => {
      const p = pitch / 2;
      const isOpen = i === open;
      for (const s of [-1, 1]) {
        q('burl', Math.min(s * p, s * (dw + 0.2)), Math.max(s * p, s * (dw + 0.2)), 0.18, h - 0.4, 0, { seg: 1.1 });
        // stepped surround
        for (const [k, t] of [[0.2, 0.05], [0.12, 0.1]]) b.box('brass', {
          at: [s * (dw + k - 0.04), 0, t / 2 - 0.02], size: [0.08, dh + k, t], bevel: 0.008, skip: 'y- z-',
        });
        b.wall({ at: [s * (p + dw) * 0.5, 0, -0.12], size: [p - dw, h, 0.24], surf: 'wood' });
      }
      q('burl', -dw - 0.2, dw + 0.2, dh + 0.2, h - 0.4, 0, { seg: 1.2 });
      for (const [k, t] of [[0.2, 0.05], [0.12, 0.1]]) b.box('brass', {
        at: [0, dh + k - 0.08, t / 2 - 0.02], size: [(dw + k) * 2, 0.08, t], bevel: 0.008, skip: 'z-',
      });
      // the dial
      b.at({ y: dh + 0.24, z: 0.02 }, () => {
        sign(b, names.join(','), { style: 'floors', at: [0, 0.02, 0.01], w: 1.3, h: 0.65, px: 170 });
        b.sweep('brass', {
          path: each(13, (k) => [Math.cos((k / 12) * Math.PI) * 0.66, 0.02 + Math.sin((k / 12) * Math.PI) * 0.66, 0]),
          profile: [[0.0, 0.0], [0.0, 0.05], [0.04, 0.05], [0.04, 0]], crease: 0.6, smooth: true,
        });
        L.dial = frameOf(b, [0, 0.04, 0.035], { r: 0.5, floors: names });
        const a = (((o.show || [2, 2, 4, 1])[i % 4] + 0.5) / names.length) * Math.PI - HALF;
        if (!o.live) b.box('iron', { at: [0, 0.04, 0.03], rot: [0, 0, -a], size: [0.022, 0.46, 0.008], tint: 'ink', bevel: 0.002 });
        b.lathe('brass', { at: [0, 0.04, 0.024], rot: [HALF, 0, 0], profile: [[0.05, 0], [0.045, 0.02], [0, 0.03]], seg: 9 });
      });
      // call plate
      b.box('brass', { at: [dw + 0.42, 1.0, 0.008], size: [0.11, 0.26, 0.016], bevel: 0.004, skip: 'z-' });
      for (const k of [0, 1]) jewel(b, { at: [dw + 0.42, 1.08 + k * 0.1, 0.016], r: 0.018, on: isOpen === !!k, tint: 0xffb648 });
      L.call = frameOf(b, [dw + 0.42, 1.13, 0.03]);
      L.door = frameOf(b, [0, 0, 0], { w: dw * 2, h: dh, leaf: { w: dw, h: dh } });
      L.stand = frameOf(b, [0, 0, 1.1]);
      if (!isOpen) {
        for (const s of [-1, 1]) b.at({ x: -s * dw, z: -0.08 }, () => liftLeaf(b, { w: dw - 0.004, h: dh, side: s }));
        b.wall({ at: [0, 0, -0.1], size: [dw * 2, h, 0.12] });
        return;
      }
      b.wall({ at: [0, dh, -0.12], size: [dw * 2, h - dh, 0.24], noNav: true });
      if (!o.live) for (const s of [-1, 1]) b.at({ x: s * (dw + 0.62), z: -0.08 }, () => liftLeaf(b, { w: 0.6, h: dh, side: -s }));
      L.car = liftCar(b, { w: dw * 2 + 0.3, h: dh, d: d - 0.25 });
    });
  }
  b.at({ z: d }, () => {
    b.box('iron', { at: [0, 0, 0.01], size: [w, 0.18, 0.04], tint: 'ink', bevel: 0.006, skip: 'z- y-' });
    b.sweep('walnut', {
      path: [[-w / 2, h - 0.4, 0], [w / 2, h - 0.4, 0]],
      profile: [[0, 0], [0.05, 0.02], [0.08, 0.1], [0.16, 0.18], [0.2, 0.26], [0.2, 0.36], [0.16, 0.4], [0, 0.4]], crease: 0.5, seg: 2,
      caps: true,
    });
    b.sweep('brass', {
      path: [[-w / 2, h - 0.4, 0], [w / 2, h - 0.4, 0]], profile: [[0.2, 0.27], [0.215, 0.28], [0.215, 0.33], [0.2, 0.34]], crease: 1, seg: 4,
    });
    for (let i = 0; i <= n; i++) {
      const x = -w / 2 + 0.15 + i * pitch;
      b.lathe('brass', {
        at: [x, 0.18, 0], arc: [-1.7, 1.7], profile: [[0.03, 0], [0.09, 0.8], [0.09, h - 1.5], [0.11, h - 1.0], [0.17, h - 0.62]], seg: 8,
        crease: 0.6, vseg: 1.3,
      });
      b.glow('lathe', { at: [x, h - 0.44, 0.02], arc: [-1.7, 1.7], profile: [[0.15, 0], [0.13, 0.02], [0, 0.03]], seg: 8, tint: 0xffe2b8, power: 3 });
      b.light({ at: [x, h - 0.62, 0.42], color: 0xffd6a4, power: 3.2, range: 5, size: 0.14, clear: 0.3 });
    }
  });
  if (o.title !== null) b.at({ z: d }, () => sign(b, o.title || 'LIFTS', {
    style: 'plate', at: [-w / 2 + 0.95, h - 0.98, 0.012], w: 1.1, h: 0.32, bg: '#1f4a3f',
  }));
  return F;
});
/** Inside of a lift: walnut, a brass handrail, a lit ceiling, a carpet somebody cares about. Doorway at z = 0, car runs to -d. */
export function liftCar(b, o = {}) {
  const w = o.w || 2;
  const h = o.h || 2.45;
  const d = o.d || 1.95;
  const x = w / 2;
  const wall = (len, fn) => {
    b.quad('burl', { p: [[-len / 2, 0.9, 0], [len / 2, 0.9, 0], [len / 2, h, 0], [-len / 2, h, 0]], seg: 1 });
    b.quad('walnut', { p: [[-len / 2, 0, 0], [len / 2, 0, 0], [len / 2, 0.9, 0], [-len / 2, 0.9, 0]], seg: 1 });
    b.box('brass', { at: [0, 0.88, 0.01], size: [len, 0.04, 0.03], bevel: 0.006, skip: 'z- x- x+' });
    fn?.();
  };
  b.at({ x: -x, z: -d / 2, ry: HALF }, () => wall(d));
  b.at({ x, z: -d / 2, ry: -HALF }, () => wall(d, () => {
    b.box('brass', { at: [0.5, 1.05, 0.005], size: [0.2, 0.6, 0.02], bevel: 0.006, skip: 'z-' });
    for (let i = 0; i < 6; i++) jewel(b, { at: [0.5, 1.12 + i * 0.09, 0.016], r: 0.016, on: i === 2, tint: 0xffd28a });
  }));
  b.at({ z: -d }, () => wall(w, () => {
    sign(b, '', { style: 'emblem', at: [0, 1.25, 0.002], w: 0.8, h: 0.8, fg: '#c79a45', px: 110 });
    b.tube('brass', { path: [[-x + 0.12, 1.02, 0.1], [x - 0.12, 1.02, 0.1]], r: 0.02, radial: 6, caps: true });
  }));
  b.quad('carpet', { p: [[-x, 0.01, 0.02], [x, 0.01, 0.02], [x, 0.01, -d], [-x, 0.01, -d]], seg: 1 });
  b.quad('brass', { p: [[-x, h, -d], [x, h, -d], [x, h, 0], [-x, h, 0]], seg: 1, gloss: 1.4 });
  b.glow('lathe', {
    at: [0, h - 0.004, -d / 2], rot: [Math.PI, 0, 0], profile: [[0.42, 0], [0.36, 0.05], [0, 0.075]], seg: lod(b, 18, 12), tint: 0xffe6c0,
    power: 2.4,
  });
  b.light({ at: [0, h - 0.3, -d / 2], color: 0xffdcae, power: 7, range: 6, size: 0.4, clear: 0.15 });
  b.wall({ at: [-x - 0.05, 0, -d / 2], size: [0.1, h, d], noNav: true });
  b.wall({ at: [x + 0.05, 0, -d / 2], size: [0.1, h, d], noNav: true });
  b.wall({ at: [0, 0, -d - 0.05], size: [w, h, 0.1], noNav: true });
  return frameOf(b, [0, 0, -d / 2], { w, h, d });
}

// ---- trams ----------------------------------------------------------------------------------------------------------
/**
 * Tram stop: an opening in the wall with a tiled tunnel behind it, big enough for makeShip(G, 'tram') to hang in.
 * Cut the wall first: plan.cut('hall', 'e', { at, w: 15, h: 4.7, kind: 'arch' }). o: at (the wall line), ry, name, w (15).
 * Returns { berth (put the ship here; it lies along the platform), gate (middle of the platform edge), stand }. About 3.6k triangles.
 */
export const tramStop = bright((b, o) => {
  const w = o.w || 15;
  const h = 4.7;
  const z1 = -0.62; // platform edge
  const zc = z1 - 2.95; // where the tram hangs
  const z2 = zc - 2.95;
  const pit = -1.95;
  const L = w / 2 + 3.4;
  const top = 5.6;
  const q = (mat, x0, x1, y0, y1, z, p = {}) => b.quad(mat, { p: [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], ...p });
  const flat = (mat, x0, x1, za, zb, y, p = {}) => b.quad(mat, { p: [[x0, y, zb], [x1, y, zb], [x1, y, za], [x0, y, za]], ...p });
  // far wall, curving over into the roof
  q('tile', -L, L, pit, 0.6, z2, { tint: 'bottle', seg: 1.4 });
  q('tile', -L, L, 0.6, 3.6, z2, { tint: 'cream', seg: 1.3 });
  q('tile', -L, L, 3.6, 3.95, z2, { tint: 'oxblood', seg: 2 });
  const curve = each(7, (i, t) => [z2 + (1 - Math.cos(t * HALF)) * 1.6, 3.95 + Math.sin(t * HALF) * (top - 3.95)]);
  for (let i = 0; i < 6; i++) b.quad('tile', {
    tint: 'cream',
    p: [[-L, curve[i][1], curve[i][0]], [L, curve[i][1], curve[i][0]], [L, curve[i + 1][1], curve[i + 1][0]], [-L, curve[i + 1][1], curve[i + 1][0]]],
    seg: 1.6,
  });
  b.quad('tile', { tint: 'cream', p: [[-L, top, curve[6][0]], [L, top, curve[6][0]], [L, top, 0], [-L, top, 0]], seg: 1.6 });
  // the back of the hall's own wall, over the opening and beside it
  b.at({ z: -0.36, ry: Math.PI }, () => {
    q('tile', -L, L, h, top, 0, { tint: 'cream', seg: 1.8 });
    for (const s of [-1, 1]) q('tile', Math.min(s * L, (s * w) / 2), Math.max(s * L, (s * w) / 2), pit, h, 0, { tint: 'cream', seg: 1.8 });
  });
  flat('iron', -L, L, z2, z1, pit, { tint: 'ink', seg: 1.8 });
  q('tile', -L, L, pit, -0.12, z1, { tint: 0x6b6f66, seg: 2 });
  b.at({ z: z1, ry: Math.PI }, () => q('enamel', -L, L, pit, -0.14, 0, { tint: 'soot', seg: 2.4 }));
  // the tunnel goes on into the dark, with one lamp a long way down it
  for (const s of [-1, 1])
    b.at({ x: s * L, z: (z2 + z1) / 2, ry: -s * HALF }, () => {
      q('enamel', -3.1, 3.1, pit, top, 0, { tint: 'ink', nu: 2, nv: 2 });
      b.glow('cyl', { at: [s * 0.9, 3.2, 0.01], rot: [HALF, 0, 0], r: 0.07, h: 0.02, seg: 8, tint: s > 0 ? 0xff5a30 : 0x8fe0b0, power: 5 });
    });
  // platform lip: slate, a brass edge, a mustard line that means it
  flat('terrazzo', -w / 2, w / 2, z1, 0.0, 0.002, { tint: 'slate', seg: 1.4 });
  b.box('brass', { at: [0, -0.12, z1 - 0.01], size: [w, 0.125, 0.05], bevel: 0.01, seg: 3 });
  flat('enamel', -w / 2, w / 2, z1 + 0.06, z1 + 0.18, 0.005, { tint: 'mustard', seg: 3 });
  b.wall({ at: [0, -0.4, z1 / 2], size: [w, 0.4, -z1], surf: 'stone' });
  // wires and name boards
  for (const k of [-0.42, 0.42]) b.cyl('steel', { at: [-L, 4.42, zc + k], rot: [0, 0, -HALF], r: 0.03, h: L * 2, seg: 5, caps: false });
  const name = o.name || 'THE GREAT';
  const art = [
    ['MIND THE GAP|It is four kilometres wide.', 'waves'], ['QUIET CARRIAGE|There is not one. Not for want of asking.', 'ear'],
    ['SESQUI|Come for the pay. The choir is improving.', 'hand'],
  ];
  b.at({ z: z2 }, () => {
    for (const x of [-w * 0.29, w * 0.29]) sign(b, name, { style: 'plate', at: [x, 1.72, 0.01], w: 2.6, h: 0.62, px: 110 });
    art.forEach(([t, a], i) => posterFrame(b, { at: [(i - 1) * w * 0.58 * 0.92, 1.1, 0], w: 1.2, h: 1.7, text: t, art: a, lamp: false }));
  });
  each(5, (i, t) => {
    const x = (t - 0.5) * (w + 1);
    b.glow('box', { at: [x, 4.02, z2 + 0.1], size: [1.7, 0.05, 0.1], tint: 0xffe8c4, power: 3 });
    b.light({
      type: 'tube', at: [x - 0.8, 4.0, z2 + 0.4], to: [x + 0.8, 4.0, z2 + 0.4], color: 0xffe2b6, power: 9, range: 8, size: 0.2, clear: 0.35,
    });
  });
  // hall side: a cream lintel with the name on it, and pipes for columns
  b.box('enamel', { at: [0, h - 0.72, -0.12], size: [w, 0.72, 0.46], tint: 'bottle', bevel: 0.02, seg: 1.5, skip: 'y+' });
  for (const y of [h - 0.74, h - 0.05]) b.box('brass', { at: [0, y, 0.12], size: [w, 0.04, 0.04], bevel: 0.008, skip: 'z- x- x+', seg: 3 });
  sign(b, 'TRAMS', { style: 'gilt', at: [0, h - 0.62, 0.11], w: 2.6, h: 0.54, px: 120 });
  for (const s of [-1, 1]) sign(b, 'loop', { style: 'frieze', at: [s * w * 0.3, h - 0.56, 0.11], w: 4.4, h: 0.4, px: 90 });
  const cols = [-w / 2 + 0.18, -w / 6, w / 6, w / 2 - 0.18];
  const n = lod(b, 12, 8);
  for (const x of cols) {
    b.lathe('terrazzo', { at: [x, 0, -0.2], tint: 'slate', profile: [[0.24, 0], [0.24, 0.16], [0.15, 0.22]], seg: n, crease: 0.5 });
    b.lathe('brass', { at: [x, 0.2, -0.2], profile: [[0.06, 0], [0.11, 0.9], [0.11, 1.05]], seg: n });
    b.lathe('enamel', { at: [x, 1.25, -0.2], tint: 'cream', profile: [[0.11, 0], [0.11, h - 2.7]], seg: n, vseg: 1.3 });
    b.lathe('brass', {
      at: [x, h - 1.45, -0.2], profile: [[0.11, 0], [0.13, 0.02], [0.13, 0.07], [0.11, 0.09], [0.12, 0.3], [0.25, 0.66], [0.26, 0.73]], seg: n,
      crease: 0.8,
    });
    b._solidCyl(x, 0, -0.2, 0.2, h, { surf: 'metal' });
  }
  // gates: closed until somebody has been counted
  const gates = [[cols[0] + 0.24, cols[1] - 0.2], [cols[1] + 0.2, -0.75], [0.75, cols[2] - 0.2], [cols[2] + 0.2, cols[3] - 0.24]];
  for (const [x0, x1] of gates) gate(b, x0, x1);
  if (!o.live) gate(b, -0.7, 0.7);
  b.wall({ at: [0, 0, -0.3], size: [w, 1.05, 0.08], see: true, noNav: true, shot: false });
  b.wall({ at: [0, 1.05, -0.3], size: [w, h, 0.08], see: true, noNav: true, shot: false });
  sign(b, 'STAND BEHIND THE LINE.\nTHE LINE HAS BEEN MOVED ONCE ALREADY.', {
    style: 'plate', at: [cols[1] + 1.25, 0.42, -0.268], w: 1.5, h: 0.3, bg: '#7c2118', px: 150,
  });
  return {
    berth: frameAt(b, { x: 0, y: 1.25, z: zc, ry: HALF }, { length: 12.2 }),
    gate: frameOf(b, [0, 0, -0.3], { w: 1.4, h: 1.0 }),
    stand: frameOf(b, [0, 0, 1.4]),
  };
});
/** Low brass gate between two x, at the platform edge. */
export function gate(b, x0, x1, z = -0.3) {
  const w = x1 - x0;
  for (const [y, r] of [[1.0, 0.024], [0.16, 0.014], [0.78, 0.011]]) b.cyl('brass', { at: [x0, y, z], rot: [0, 0, -HALF], r, h: w, seg: 6 });
  const n = Math.max(2, Math.round(w / 0.17));
  for (let i = 0; i <= n; i++) b.box('brass', {
    at: [x0 + (w * i) / n, 0.16, z], size: [0.014, i % 4 ? 0.62 : 0.84, 0.014], bevel: 0, skip: 'y- y+',
  });
  for (const x of [x0, x1]) b.box('brass', { at: [x, 0, z], size: [0.045, 1.06, 0.045], bevel: 0.01, skip: 'y-' });
}

// ---- the window -----------------------------------------------------------------------------------------------------
/**
 * The end wall of the Great as one window. Its middle mullion is a tuning fork ten metres high, and you look out between the tines.
 * Frame: middle of the foot of the wall, +z into the hall. Give the hall { bare: 'n', openEnds: 'n' } (or whichever end) and sky: true.
 * o: at, ry, w (20), h (9, springing), rise (5), light (power of the daylight), color, glass (true). Returns { stand, r }. About 2.4k triangles.
 */
export const promenadeWindow = bright((b, o) => {
  const w = o.w || 20;
  const h = o.h || 9;
  const rise = o.rise || 5;
  const R = (w * w) / (8 * rise) + rise / 2;
  const cy = h + rise - R;
  const yAt = (x, k = 0) => cy + Math.sqrt(Math.max(0, (R - k) * (R - k) - x * x));
  const sill = 0.62;
  const Z = -0.12;
  const a = Math.asin(Math.min(1, w / 2 / R));
  const n = lod(b, 26, 18);
  const arc = (k) => each(n + 1, (i, t) => [Math.sin(-a + 2 * a * t) * (R - k), cy + Math.cos(-a + 2 * a * t) * (R - k)]).reverse();
  // the frame: cream piers, a green band over the arch
  archRing(b, 'enamel', arc(0.62), arc(0), { z: 0.02, tint: 'bottle', gloss: 0.8, parts: 1 });
  for (const k of [0.06, 0.62]) {
    const P = arc(k).map(([x, y]) => [x, y, 0.03]);
    b.tube('brass', { path: P, r: k < 0.1 ? 0.035 : 0.055, radial: 6, bend: 0, seg: 9 });
  }
  for (const s of [-1, 1]) {
    b.box('enamel', { at: [s * (w / 2 - 0.4), 0, 0.02], size: [0.8, h + 0.5, 0.36], tint: 'cream', bevel: 0.02, skip: 'y- z- y+', seg: 1.5 });
    b.lathe('brass', { at: [s * (w / 2 - 0.4), 0.3, 0.2], arc: [-1.7, 1.7], profile: [[0.05, 0], [0.17, 1.6], [0.17, 1.7]], seg: 9 });
    b.lathe('enamel', {
      at: [s * (w / 2 - 0.4), 2.0, 0.2], arc: [-1.7, 1.7], tint: 'oxblood', profile: [[0.17, 0], [0.17, h - 3.3]], seg: 9, vseg: 1.5,
    });
    b.lathe('brass', {
      at: [s * (w / 2 - 0.4), h - 1.3, 0.2], arc: [-1.7, 1.7],
      profile: [[0.17, 0], [0.2, 0.02], [0.2, 0.1], [0.17, 0.12], [0.2, 0.7], [0.4, 1.3], [0.42, 1.4]], seg: 9, crease: 0.8,
    });
  }
  // the fork
  const X = Math.min(2.3, w * 0.115);
  const yb = 3.1;
  const tip = Math.min(h + rise - 1.9, yb + 9.4);
  const bend = each(9, (i, t) => [-X * Math.cos(t * Math.PI), yb - X * Math.sin(t * Math.PI) * 0.82, Z]);
  b.tube('brass', {
    path: [[-X, tip, Z], [-X, yb + 2, Z], ...bend, [X, yb + 2, Z], [X, tip, Z]], r: 0.17, radial: lod(b, 12, 8), bend: 0, seg: 1.4, caps: true,
  });
  b.lathe('brass', {
    at: [0, sill, Z], profile: [[0.3, 0], [0.26, 0.05], [0.13, 0.12], [0.12, yb - X * 0.82 - sill - 0.1], [0.18, yb - X * 0.82 - sill + 0.04]],
    seg: lod(b, 12, 8), crease: 0.8,
  });
  // everything else is slim: verticals outside the tines, bars across, one bow under the arch
  const V = [0.26, 0.36, 0.45].map((k) => k * (w - 0.9));
  const bar = (x0, y0, x1, y1, r = 0.045) => b.tube('brass', { path: [[x0, y0, Z], [x1, y1, Z]], r, radial: 5, seg: 1.8 });
  for (const s of [-1, 1]) {
    for (const x of V) bar(s * x, sill, s * x, yAt(x, 0.6));
    for (const y of [3.1, 5.6, h - 0.5]) bar(s * X, y, s * (w / 2 - 0.8), y);
    bar(s * X, tip, s * X, yAt(X, 0.6), 0.03);
    bar(s * 0.14, 1.25, s * (w / 2 - 0.8), 1.25);
  }
  b.tube('brass', {
    path: arc(2.3).filter(([x]) => Math.abs(x) >= X && Math.abs(x) < w / 2 - 0.9 && yAt(x, 2.3) > h - 1.4 && x > 0).map(([x, y]) => [x, y, Z]),
    r: 0.035, radial: 5, bend: 0, seg: 9,
  });
  b.tube('brass', {
    path: arc(2.3).filter(([x]) => Math.abs(x) >= X && Math.abs(x) < w / 2 - 0.9 && yAt(x, 2.3) > h - 1.4 && x < 0).map(([x, y]) => [x, y, Z]),
    r: 0.035, radial: 5, bend: 0, seg: 9,
  });
  if (o.glass !== false) {
    const pos = [];
    const nor = [];
    const uv = [];
    const idx = [];
    for (let i = 0; i <= n; i++) {
      const x = (i / n - 0.5) * (w - 0.9);
      for (const y of [sill, yAt(x, 0.5)]) {
        pos.push(x, y, Z - 0.02);
        nor.push(0, 0, 1);
        uv.push(x, y);
      }
      if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 1);
    }
    b.mesh('glass', { pos, nor, uv, idx });
  }
  // a seat along the sill, warm from the pipes behind the grille
  b.box('terrazzo', { at: [0, sill - 0.07, 0.24], size: [w - 0.8, 0.07, 0.72], tint: 'bottle', bevel: 0.018, seg: 1.5, skip: 'z-' });
  b.box('iron', { at: [0, 0, 0.2], size: [w - 0.8, sill - 0.07, 0.52], tint: 'soot', bevel: 0, seg: 2, skip: 'y- y+ z-' });
  const m = Math.round((w - 0.9) / 0.42);
  for (let i = 0; i <= m; i++) b.lathe('brass', {
    at: [-(w - 0.9) / 2 + ((w - 0.9) * i) / m, 0.05, 0.47], arc: [-1.5, 1.5],
    profile: [[0.03, 0], [0.05, 0.05], [0.05, sill - 0.2], [0.03, sill - 0.14]], seg: 5,
  });
  b.box('brass', { at: [0, 0, 0.5], size: [w - 0.8, 0.05, 0.05], bevel: 0.01, seg: 4 });
  sign(b, 'MIND THE GAP. IT IS FOUR KILOMETRES WIDE.', { style: 'plate', at: [0, 0.16, 0.53], w: 3.2, h: 0.3, bg: '#1f4a3f', px: 130 });
  b.wall({ at: [0, 0, 0.2], size: [w, sill, 0.8], surf: 'stone', noNav: true });
  b.wall({ at: [0, sill, Z - 0.1], size: [w, h + rise, 0.2], see: true, noNav: true, surf: 'glass' });
  const c = o.color || 0xffc79a;
  const p = o.light ?? 44;
  if (p) {
    b.light({
      type: 'rect', at: [0, h * 0.6, Z - 0.4], dir: [0, -0.12, 1], u: [1, 0, 0], w: w * 0.8, h: h * 0.9, color: c, power: p, range: 40,
      clear: 0.5,
    });
    b.light({
      type: 'spot', at: [w * 0.2, h + 1, Z - 0.4], dir: [-0.22, -0.52, 1], angle: 0.62, soft: 0.3, color: 0xffe2b4, power: p * 5, range: 34,
      size: 0.3, clear: 0.4,
    });
  }
  return { stand: frameOf(b, [0, 0, 1.6]), r: R, w, h: h + rise };
});
