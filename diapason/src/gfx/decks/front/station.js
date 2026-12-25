// What stands about in the Great: the board, the clocks, the lifts, the tram stop, the big window, seats, plants, papers.
// Wall things: the wall at z = 0 and +z into the hall. Free-standing things face +z. Everything stands on y = 0.
import { sign } from '../../kit.js';
import { TAU, archRing, frameOf, label, lod, polished, prop, spoke } from './util.js';
import { jewel, pictureLamp } from './parts.js';
import { roundScreen } from './desks.js';
import { bookRow, boots, cup, hat, jar, newspaper, parcel, suitcase, till } from './goods.js';
import { FLAPS } from './flaps.js';
import './signs.js';

const HALF = Math.PI / 2;
const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, n > 1 ? i / (n - 1) : 0.5));
/** Every brass part in these is the polished kind. */
const bright = (fn) => (b, o = {}) => {
  let F;
  prop(b, o, () => polished(b, () => (F = fn(b, o))));
  return F;
};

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
    b.lathe('brass', { at: [s * (W / 2 + 0.09), -0.2, 0], profile: [[0, 0], [0.07, 0.04], [0.1, 0.1], [0.12, 0.15]], seg: lod(b, 12, 8), crease: 1.1 });
    b.lathe('brass', { at: [s * (W / 2 + 0.09), H + 0.06, 0], profile: [[0.12, 0], [0.13, 0.03], [0.05, 0.08], [0.07, 0.14], [0, 0.2]], seg: lod(b, 12, 8), crease: 1 });
  }
  const sides = o.both ? [0, Math.PI] : [0];
  for (const ry of sides)
    b.at({ ry }, () => {
      const z = 0.212;
      const y0 = 0.16;
      for (const q of [y0 - 0.05, y0 + h + 0.01]) b.box('brass', { at: [0, q, z], size: [w + 0.12, 0.04, 0.04], bevel: 0.01, skip: 'z-' });
      for (const s of [-1, 1]) b.box('brass', { at: [s * (w / 2 + 0.04), y0 - 0.01, z], size: [0.04, h + 0.02, 0.04], bevel: 0.01, skip: 'z- y- y+' });
      b.quad('iron', { tint: 'ink', p: [[-w / 2, y0, z], [w / 2, y0, z], [w / 2, y0 + h, z], [-w / 2, y0 + h, z]], nu: 3, nv: 1 });
      FLAPS.lines.forEach((l) => sign(b, 'blank', { style: 'flaps', at: [0, y0 + l.y, z], w, h: l.h, px: 120, gloss: 0.7 }));
      sign(b, o.title || 'DEPARTURES', { style: 'gilt', at: [0, y0 + h + 0.12, z], w: 3.4, h: 0.4, px: 130 });
      for (const s of [-1, 1]) sign(b, 'loop', { style: 'frieze', at: [s * 2.95, y0 + h + 0.18, z], w: 1.9, h: 0.28, px: 110 });
      F.faces.push(frameOf(b, [0, y0, z + 0.012], { w, h }));
    });
  b.at({ y: H + 0.5 }, () => {
    F.clock = drumClock(b, { r: 0.5, depth: 0.34 });
    b.box('walnut', { at: [0, -0.56, 0], size: [1.5, 0.16, 0.44], bevel: 0.03 });
    b.extrude('walnut', { at: [0, -0.4, -0.13], shape: [[-0.62, 0], [0.62, 0], [0.36, 0.34], [-0.36, 0.34]], d: 0.26, bevel: 0.02 });
  });
  for (const s of [-1, 1]) {
    if (o.hang) b.cyl('brass', { at: [s * W * 0.34, H, 0], r: 0.035, h: o.hang, seg: 7, caps: false });
    if (o.legs) {
      b.lathe('brass', { at: [s * (W / 2 + 0.09), -o.legs, 0], profile: [[0.2, 0], [0.19, 0.04], [0.09, 0.12], [0.075, 0.5], [0.075, o.legs - 0.2]], seg: lod(b, 12, 8), vseg: 1.6, crease: 0.9 });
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
          b.light({ type: 'spot', at: [x, H + 0.05, 0.95], dir: [0, -1, -0.42], angle: 1, soft: 0.6, color: 0xffe2b8, power: 20, range: 7, size: 0.3, clear: 0.2 });
        }
      });
  return F;
});
/** Round clock in a brass drum with a face each side. Frame at its middle. o: r, depth, back (true) */
export function drumClock(b, o = {}) {
  const r = o.r || 0.42;
  const d = (o.depth || 0.26) / 2;
  const n = lod(b, 26, 16);
  b.lathe('brass', { at: [0, 0, -d], rot: [HALF, 0, 0], profile: [[r * 1.0, -0.012], [r * 1.12, 0], [r * 1.15, 0.03], [r * 1.09, 0.06], [r * 1.09, d * 2 - 0.06], [r * 1.15, d * 2 - 0.03], [r * 1.12, d * 2], [r * 1.0, d * 2 + 0.012]], seg: n, crease: 0.7 });
  for (const ry of o.back === false ? [0] : [0, Math.PI]) b.at({ ry }, () => roundScreen(b, { at: [0, 0, d + 0.008], r: r * 1.01, kind: 'clock', tint: 0xffe9c6, power: o.power || 1.5 }));
  return frameOf(b, [0, 0, 0], { r });
}
/**
 * Clock on a green iron post with two globes (at on the floor), or on a wall bracket (o.wall: height of its middle).
 * o: at, ry, h (3.5), r (0.4), wall, text (little plate under it). (640, 980)
 */
export const hallClock = bright((b, o) => {
  const r = o.r || 0.4;
  if (o.wall) {
    b.box('brass', { at: [0, o.wall - 0.2, 0.02], size: [0.16, 0.4, 0.04], bevel: 0.012 });
    b.tube('brass', { path: [[0, o.wall - 0.1, 0.02], [0, o.wall - 0.1, 0.25], [0, o.wall, 0.36]], r: 0.026, radial: 6, bend: 0.1 });
    b.tube('brass', { path: [[0, o.wall + 0.12, 0.02], [0, o.wall + 0.06, 0.36]], r: 0.012, radial: 5 });
    return b.at({ y: o.wall, z: 0.36 + r, ry: HALF }, () => drumClock(b, { r }));
  }
  const h = o.h || 3.5;
  const n = lod(b, 12, 8);
  b.lathe('terrazzo', { tint: 'slate', profile: [[0.34, 0], [0.34, 0.16], [0.2, 0.26]], seg: 8, crease: 0.4 });
  b.lathe('enamel', { at: [0, 0.24, 0], tint: 'bottle', profile: [[0.16, 0], [0.13, 0.1], [0.08, 0.22], [0.095, 0.3], [0.06, 0.4], [0.05, h - r * 2 - 0.55], [0.09, h - r * 2 - 0.46]], seg: n, crease: 0.8, vseg: 1.4 });
  for (const y of [0.62, h * 0.4]) b.lathe('brass', { at: [0, y, 0], profile: [[0.06, 0], [0.085, 0.02], [0.085, 0.07], [0.06, 0.09]], seg: n });
  let F;
  b.at({ y: h - r }, () => (F = drumClock(b, { r })));
  b.lathe('brass', { at: [0, h + r * 0.1, 0], profile: [[0.07, 0], [0.04, 0.06], [0.05, 0.1], [0, 0.18]], seg: 8, crease: 1 });
  for (const s of [-1, 1]) {
    b.tube('brass', { path: [[0, h - r * 2 - 0.5, 0], [s * 0.42, h - r * 2 - 0.5, 0], [s * 0.58, h - r * 2 - 0.3, 0]], r: 0.018, radial: 5, bend: 0.14 });
    b.lathe('brass', { at: [s * 0.58, h - r * 2 - 0.32, 0], profile: [[0.03, 0], [0.075, 0.05]], seg: 8 });
    b.glow('sphere', { at: [s * 0.58, h - r * 2 - 0.28, 0], r: 0.12, seg: lod(b, 11, 8), rings: 6, tint: 0xffe6c4, power: 2.6 });
  }
  if (o.text) for (const ry of [0, Math.PI]) b.at({ ry }, () => label(b, o.text, { at: [0, h * 0.4 + 0.2, 0.07], w: 0.5, h: 0.2, bg: '#efe6d2', px: 130 }));
  b.light({ at: [0, h - r * 2 - 0.1, 0.4], color: 0xffdcae, power: o.power ?? 5, range: 7, size: 0.4, clear: 0.6 });
  b._solidCyl(0, 0, 0, 0.3, h, {});
  return F;
});

// ---- lifts ------------------------------------------------------------------------------------------------------------
/** One leaf of a lift door in brass with reeds on it; hinge edge at x = 0, runs to +x * side. Works in a ModelBuilder. o: w, h, side */
export function liftLeaf(b, o = {}) {
  const w = o.w || 0.85;
  const h = o.h || 2.45;
  const s = o.side || 1;
  b.box('brass', { at: [(s * w) / 2, 0, 0], size: [w, h, 0.05], bevel: 0.008, gloss: 0.9, seg: 1.2 });
  each(5, (i) => {
    const x = s * (0.1 + (i * (w - 0.2)) / 4);
    const t = h * (0.9 - Math.pow(i / 4, 1.4) * 0.34);
    b.lathe('enamel', { at: [x, 0.1, 0.02], arc: [-1.4, 1.4], tint: i % 2 ? 'cream' : 'bottle', profile: [[0.008, 0], [0.046, 0.3], [0.046, t - 0.14], [0.012, t - 0.1]], seg: 5, crease: 0.8, vseg: 1.6 });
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
        for (const [k, t] of [[0.2, 0.05], [0.12, 0.1]]) b.box('brass', { at: [s * (dw + k - 0.04), 0, t / 2 - 0.02], size: [0.08, dh + k, t], bevel: 0.008, skip: 'y- z-' });
        b.wall({ at: [s * (p + dw) * 0.5, 0, -0.12], size: [p - dw, h, 0.24], surf: 'wood' });
      }
      q('burl', -dw - 0.2, dw + 0.2, dh + 0.2, h - 0.4, 0, { seg: 1.2 });
      for (const [k, t] of [[0.2, 0.05], [0.12, 0.1]]) b.box('brass', { at: [0, dh + k - 0.08, t / 2 - 0.02], size: [(dw + k) * 2, 0.08, t], bevel: 0.008, skip: 'z-' });
      // the dial
      b.at({ y: dh + 0.24, z: 0.02 }, () => {
        sign(b, names.join(','), { style: 'floors', at: [0, 0.02, 0.01], w: 1.3, h: 0.65, px: 170 });
        b.sweep('brass', { path: each(13, (k) => [Math.cos((k / 12) * Math.PI) * 0.66, 0.02 + Math.sin((k / 12) * Math.PI) * 0.66, 0]), profile: [[0.0, 0.0], [0.0, 0.05], [0.04, 0.05], [0.04, 0]], crease: 0.6, smooth: true });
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
    b.sweep('walnut', { path: [[-w / 2, h - 0.4, 0], [w / 2, h - 0.4, 0]], profile: [[0, 0], [0.05, 0.02], [0.08, 0.1], [0.16, 0.18], [0.2, 0.26], [0.2, 0.36], [0.16, 0.4], [0, 0.4]], crease: 0.5, seg: 2, caps: true });
    b.sweep('brass', { path: [[-w / 2, h - 0.4, 0], [w / 2, h - 0.4, 0]], profile: [[0.2, 0.27], [0.215, 0.28], [0.215, 0.33], [0.2, 0.34]], crease: 1, seg: 4 });
    for (let i = 0; i <= n; i++) {
      const x = -w / 2 + 0.15 + i * pitch;
      b.lathe('brass', { at: [x, 0.18, 0], arc: [-1.7, 1.7], profile: [[0.03, 0], [0.09, 0.8], [0.09, h - 1.5], [0.11, h - 1.0], [0.17, h - 0.62]], seg: 8, crease: 0.6, vseg: 1.3 });
      b.glow('lathe', { at: [x, h - 0.44, 0.02], arc: [-1.7, 1.7], profile: [[0.15, 0], [0.13, 0.02], [0, 0.03]], seg: 8, tint: 0xffe2b8, power: 3 });
      b.light({ at: [x, h - 0.62, 0.42], color: 0xffd6a4, power: 3.2, range: 5, size: 0.14, clear: 0.3 });
    }
  });
  if (o.title !== null) b.at({ z: d }, () => sign(b, o.title || 'LIFTS', { style: 'plate', at: [-w / 2 + 0.95, h - 0.98, 0.012], w: 1.1, h: 0.32, bg: '#1f4a3f' }));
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
  b.glow('lathe', { at: [0, h - 0.004, -d / 2], rot: [Math.PI, 0, 0], profile: [[0.42, 0], [0.36, 0.05], [0, 0.075]], seg: lod(b, 18, 12), tint: 0xffe6c0, power: 2.4 });
  b.light({ at: [0, h - 0.3, -d / 2], color: 0xffdcae, power: 7, range: 6, size: 0.4, clear: 0.15 });
  b.wall({ at: [-x - 0.05, 0, -d / 2], size: [0.1, h, d], noNav: true });
  b.wall({ at: [x + 0.05, 0, -d / 2], size: [0.1, h, d], noNav: true });
  b.wall({ at: [0, 0, -d - 0.05], size: [w, h, 0.1], noNav: true });
  return frameOf(b, [0, 0, -d / 2], { w, h, d });
}

// ---- trams --------------------------------------------------------------------------------------------------------------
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
  for (let i = 0; i < 6; i++) b.quad('tile', { tint: 'cream', p: [[-L, curve[i][1], curve[i][0]], [L, curve[i][1], curve[i][0]], [L, curve[i + 1][1], curve[i + 1][0]], [-L, curve[i + 1][1], curve[i + 1][0]]], seg: 1.6 });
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
  const art = [['MIND THE GAP|It is four kilometres wide.', 'waves'], ['QUIET CARRIAGE|There is not one. Not for want of asking.', 'ear'], ['SESQUI|Come for the pay. The choir is improving.', 'hand']];
  b.at({ z: z2 }, () => {
    for (const x of [-w * 0.29, w * 0.29]) sign(b, name, { style: 'plate', at: [x, 1.72, 0.01], w: 2.6, h: 0.62, px: 110 });
    art.forEach(([t, a], i) => posterFrame(b, { at: [(i - 1) * w * 0.58 * 0.92, 1.1, 0], w: 1.2, h: 1.7, text: t, art: a, lamp: false }));
  });
  each(5, (i, t) => {
    const x = (t - 0.5) * (w + 1);
    b.glow('box', { at: [x, 4.02, z2 + 0.1], size: [1.7, 0.05, 0.1], tint: 0xffe8c4, power: 3 });
    b.light({ type: 'tube', at: [x - 0.8, 4.0, z2 + 0.4], to: [x + 0.8, 4.0, z2 + 0.4], color: 0xffe2b6, power: 9, range: 8, size: 0.2, clear: 0.35 });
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
    b.lathe('brass', { at: [x, h - 1.45, -0.2], profile: [[0.11, 0], [0.13, 0.02], [0.13, 0.07], [0.11, 0.09], [0.12, 0.3], [0.25, 0.66], [0.26, 0.73]], seg: n, crease: 0.8 });
    b._solidCyl(x, 0, -0.2, 0.2, h, { surf: 'metal' });
  }
  // gates: closed until somebody has been counted
  const gates = [[cols[0] + 0.24, cols[1] - 0.2], [cols[1] + 0.2, -0.75], [0.75, cols[2] - 0.2], [cols[2] + 0.2, cols[3] - 0.24]];
  for (const [x0, x1] of gates) gate(b, x0, x1);
  if (!o.live) gate(b, -0.7, 0.7);
  b.wall({ at: [0, 0, -0.3], size: [w, 1.05, 0.08], see: true, noNav: true, shot: false });
  b.wall({ at: [0, 1.05, -0.3], size: [w, h, 0.08], see: true, noNav: true, shot: false });
  sign(b, 'STAND BEHIND THE LINE.\nTHE LINE HAS BEEN MOVED ONCE ALREADY.', { style: 'plate', at: [cols[1] + 1.25, 0.42, -0.268], w: 1.5, h: 0.3, bg: '#7c2118', px: 150 });
  return {
    berth: b.at({ x: 0, y: 1.25, z: zc, ry: HALF }, () => frameOf(b, [0, 0, 0], { length: 12.2 })),
    gate: frameOf(b, [0, 0, -0.3], { w: 1.4, h: 1.0 }),
    stand: frameOf(b, [0, 0, 1.4]),
  };
});
/** Low brass gate between two x, at the platform edge. */
export function gate(b, x0, x1, z = -0.3) {
  const w = x1 - x0;
  for (const [y, r] of [[1.0, 0.024], [0.16, 0.014], [0.78, 0.011]]) b.cyl('brass', { at: [x0, y, z], rot: [0, 0, -HALF], r, h: w, seg: 6 });
  const n = Math.max(2, Math.round(w / 0.17));
  for (let i = 0; i <= n; i++) b.box('brass', { at: [x0 + (w * i) / n, 0.16, z], size: [0.014, i % 4 ? 0.62 : 0.84, 0.014], bevel: 0, skip: 'y- y+' });
  for (const x of [x0, x1]) b.box('brass', { at: [x, 0, z], size: [0.045, 1.06, 0.045], bevel: 0.01, skip: 'y-' });
}

// ---- the window ----------------------------------------------------------------------------------------------------------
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
    b.lathe('enamel', { at: [s * (w / 2 - 0.4), 2.0, 0.2], arc: [-1.7, 1.7], tint: 'oxblood', profile: [[0.17, 0], [0.17, h - 3.3]], seg: 9, vseg: 1.5 });
    b.lathe('brass', { at: [s * (w / 2 - 0.4), h - 1.3, 0.2], arc: [-1.7, 1.7], profile: [[0.17, 0], [0.2, 0.02], [0.2, 0.1], [0.17, 0.12], [0.2, 0.7], [0.4, 1.3], [0.42, 1.4]], seg: 9, crease: 0.8 });
  }
  // the fork
  const X = Math.min(2.3, w * 0.115);
  const yb = 3.1;
  const tip = Math.min(h + rise - 1.9, yb + 9.4);
  const bend = each(9, (i, t) => [-X * Math.cos(t * Math.PI), yb - X * Math.sin(t * Math.PI) * 0.82, Z]);
  b.tube('brass', { path: [[-X, tip, Z], [-X, yb + 2, Z], ...bend, [X, yb + 2, Z], [X, tip, Z]], r: 0.17, radial: lod(b, 12, 8), bend: 0, seg: 1.4, caps: true });
  b.lathe('brass', { at: [0, sill, Z], profile: [[0.3, 0], [0.26, 0.05], [0.13, 0.12], [0.12, yb - X * 0.82 - sill - 0.1], [0.18, yb - X * 0.82 - sill + 0.04]], seg: lod(b, 12, 8), crease: 0.8 });
  // everything else is slim: verticals outside the tines, bars across, one bow under the arch
  const V = [0.26, 0.36, 0.45].map((k) => k * (w - 0.9));
  const bar = (x0, y0, x1, y1, r = 0.045) => b.tube('brass', { path: [[x0, y0, Z], [x1, y1, Z]], r, radial: 5, seg: 1.8 });
  for (const s of [-1, 1]) {
    for (const x of V) bar(s * x, sill, s * x, yAt(x, 0.6));
    for (const y of [3.1, 5.6, h - 0.5]) bar(s * X, y, s * (w / 2 - 0.8), y);
    bar(s * X, tip, s * X, yAt(X, 0.6), 0.03);
    bar(s * 0.14, 1.25, s * (w / 2 - 0.8), 1.25);
  }
  b.tube('brass', { path: arc(2.3).filter(([x]) => Math.abs(x) >= X && Math.abs(x) < w / 2 - 0.9 && yAt(x, 2.3) > h - 1.4 && x > 0).map(([x, y]) => [x, y, Z]), r: 0.035, radial: 5, bend: 0, seg: 9 });
  b.tube('brass', { path: arc(2.3).filter(([x]) => Math.abs(x) >= X && Math.abs(x) < w / 2 - 0.9 && yAt(x, 2.3) > h - 1.4 && x < 0).map(([x, y]) => [x, y, Z]), r: 0.035, radial: 5, bend: 0, seg: 9 });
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
  for (let i = 0; i <= m; i++) b.lathe('brass', { at: [-(w - 0.9) / 2 + ((w - 0.9) * i) / m, 0.05, 0.47], arc: [-1.5, 1.5], profile: [[0.03, 0], [0.05, 0.05], [0.05, sill - 0.2], [0.03, sill - 0.14]], seg: 5 });
  b.box('brass', { at: [0, 0, 0.5], size: [w - 0.8, 0.05, 0.05], bevel: 0.01, seg: 4 });
  sign(b, 'MIND THE GAP. IT IS FOUR KILOMETRES WIDE.', { style: 'plate', at: [0, 0.16, 0.53], w: 3.2, h: 0.3, bg: '#1f4a3f', px: 130 });
  b.wall({ at: [0, 0, 0.2], size: [w, sill, 0.8], surf: 'stone', noNav: true });
  b.wall({ at: [0, sill, Z - 0.1], size: [w, h + rise, 0.2], see: true, noNav: true, surf: 'glass' });
  const c = o.color || 0xffc79a;
  const p = o.light ?? 44;
  if (p) {
    b.light({ type: 'rect', at: [0, h * 0.6, Z - 0.4], dir: [0, -0.12, 1], u: [1, 0, 0], w: w * 0.8, h: h * 0.9, color: c, power: p, range: 40, clear: 0.5 });
    b.light({ type: 'spot', at: [w * 0.2, h + 1, Z - 0.4], dir: [-0.22, -0.52, 1], angle: 0.62, soft: 0.3, color: 0xffe2b4, power: p * 5, range: 34, size: 0.3, clear: 0.4 });
  }
  return { stand: frameOf(b, [0, 0, 1.6]), r: R, w, h: h + rise };
});

// ---- sitting and waiting ---------------------------------------------------------------------------------------------------
/** Two seats back to back on brass pipe ends. o: at, ry, w (2.4), tint, single (one side only). (560, 700) */
export const hallBench = bright((b, o) => {
  const w = o.w || 2.4;
  const sides = o.single ? [0] : [0, Math.PI];
  for (const ry of sides)
    b.at({ ry, z: ry ? -0.03 : 0.03 }, () => {
      for (let i = 0; i < 4; i++) b.box('walnut', { at: [0, 0.4 + (i === 3 ? 0.008 : 0), 0.13 + i * 0.105], size: [w - 0.14, 0.032, 0.09], bevel: lod(b, 0.01, i === 3 ? 0.008 : 0), skip: lod(b, 'x- x+', 'x- x+ z-'), seg: 1.4 });
      for (let i = 0; i < 3; i++) b.box('walnut', { at: [0, 0.54 + i * 0.13, 0.055 - i * 0.012], rot: [-0.1, 0, 0], size: [w - 0.14, 0.1, 0.026], bevel: lod(b, 0.008, i === 2 ? 0.008 : 0), skip: 'z- x- x+', seg: 1.4 });
      for (const s of [-1, 1])
        b.tube('brass', { path: [[s * (w / 2 - 0.05), 0.02, 0.44], [s * (w / 2 - 0.05), 0.62, 0.47], [s * (w / 2 - 0.05), 0.62, 0.05]], r: 0.026, radial: lod(b, 8, 6), bend: 0.1, seg: 1.2 });
    });
  for (const s of [-1, 1]) {
    b.tube('brass', { path: [[s * (w / 2 - 0.05), 0.02, 0], [s * (w / 2 - 0.05), 0.98, 0]], r: 0.03, radial: 7, caps: true });
    b.box('brass', { at: [s * (w / 2 - 0.05), 0.36, 0], size: [0.03, 0.03, o.single ? 0.5 : 0.96], bevel: 0.006 });
  }
  b.wall({ at: [0, 0, o.single ? 0.26 : 0], size: [w, 0.44, o.single ? 0.5 : 0.98], surf: 'wood' });
  b.wall({ at: [0, 0.44, 0], size: [w, 0.5, 0.14], noNav: true, surf: 'wood' });
});
/** One leaf: a folded blade along an arching path, drawn on both sides. */
function blade(M, o) {
  const { a, len, wide, up, droop, n, y0 = 0, r0 = 0.02 } = o;
  const s = Math.sin(a);
  const c = Math.cos(a);
  const P = each(n + 1, (i, t) => {
    const out = r0 + len * Math.cos(up) * t + 0.12 * len * t * t;
    const y = y0 + len * (Math.sin(up) * t - droop * t * t);
    const k = wide * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.94)), 0.75) * (o.tip ? 1 - 0.25 * t : 1);
    return [out, y, k];
  });
  for (const f of [1, -1]) {
    const base = M.pos.length / 3;
    P.forEach(([r, y, k], i) => {
      const q = P[Math.min(n, i + 1)];
      const p = P[Math.max(0, i - 1)];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const nr = (-(q[1] - p[1]) / l) * f;
      const ny = ((q[0] - p[0]) / l) * f;
      for (const e of [-1, 0, 1]) {
        const x = r * s + e * k * c;
        const z = r * c - e * k * s;
        M.pos.push(x, y + (e ? k * 0.35 : 0), z);
        const m = [nr * s - e * 0.4 * c * f, ny, nr * c + e * 0.4 * s * f];
        const L = Math.hypot(...m);
        M.nor.push(m[0] / L, m[1] / L, m[2] / L);
        M.uv.push(r, e * k);
      }
    });
    for (let i = 0; i < n; i++)
      for (const e of [0, 1]) {
        const p = base + i * 3 + e;
        M.idx.push(...(f > 0 ? [p, p + 4, p + 1, p, p + 3, p + 4] : [p, p + 1, p + 4, p, p + 4, p + 3]));
      }
  }
}
/**
 * Something alive. kind: 'palm' (tall, arching) | 'aspidistra' (broad, upright) | 'fern' | 'dead' (nobody watered it). No pot.
 * o: at, h (scale, 1), n (leaves), tint. (300 to 760)
 */
export function plant(b, o = {}) {
  const K = {
    palm: { n: lod(b, 15, 10), len: 1.25, wide: 0.1, up: 1.12, droop: 0.95, seg: lod(b, 6, 4), y0: 0.75, tint: 0x3f7a3c, tip: true },
    aspidistra: { n: lod(b, 16, 11), len: 0.78, wide: 0.085, up: 1.22, droop: 0.42, seg: lod(b, 5, 3), y0: 0, tint: 0x2d6236 },
    fern: { n: lod(b, 22, 14), len: 0.62, wide: 0.055, up: 0.95, droop: 1.0, seg: lod(b, 5, 4), y0: 0, tint: 0x5a8f3e, tip: true },
    dead: { n: 9, len: 0.6, wide: 0.05, up: 1.15, droop: 1.25, seg: 4, y0: 0, tint: 0x7a5a2c, tip: true },
  }[o.kind || 'palm'];
  const k = o.h || 1;
  prop(b, o, () => {
    for (const half of [0, 1]) {
      const M = { pos: [], nor: [], uv: [], idx: [] };
      for (let i = half; i < K.n; i += 2) {
        const j = (i * 0.618) % 1;
        blade(M, { a: i * 2.39996, len: K.len * k * (0.78 + 0.4 * j), wide: K.wide * k * (0.85 + 0.3 * j), up: K.up - 0.42 * ((i * 0.382) % 1), droop: K.droop * (0.8 + 0.4 * j), n: K.seg, y0: K.y0 * k, tip: K.tip });
      }
      const t = o.tint || K.tint;
      const dim = ((t >> 1) & 0x7f7f7f) + ((t >> 2) & 0x3f3f3f);
      b.mesh('leather', { ...M, tint: half ? t : dim, gloss: 1.1 });
    }
    if (K.y0) b.lathe('cloth', { tint: 0x5a4326, profile: [[0.075, 0], [0.05, K.y0 * k * 0.6], [0.065, K.y0 * k], [0, K.y0 * k + 0.04]].map(([r, y]) => [r * k, y]), seg: 7, vseg: 0.5 });
  });
}
/** Terrazzo tub with brass bands and a plant in it: chest-high cover with leaves over the top. o: at, ry, kind, r (0.5), h (0.62), long (metres: a trough), tint. */
export const planter = bright((b, o) => {
  const r = o.r || 0.5;
  const h = o.h || 0.62;
  if (o.long) {
    const w = o.long;
    b.box('terrazzo', { size: [w, h, r * 1.7], tint: o.tint || 'bottle', bevel: 0.03, skip: 'y- y+', seg: 1.2 });
    for (const y of [0.07, h - 0.1]) b.box('brass', { at: [0, y, 0], size: [w + 0.02, 0.05, r * 1.7 + 0.02], bevel: 0.008, skip: 'y-', seg: 2 });
    b.box('cloth', { at: [0, h - 0.07, 0], size: [w - 0.06, 0.03, r * 1.7 - 0.06], tint: 0x2a1c12, bevel: 0, skip: 'y- x- x+ z- z+' });
    const n = Math.max(2, Math.round(w / 0.72));
    each(n, (i) => plant(b, { at: [-w / 2 + (w * (i + 0.5)) / n, h - 0.06, (i % 2 ? 0.1 : -0.1)], ry: i * 1.7, kind: o.kind || (i % 2 ? 'fern' : 'aspidistra') }));
    b.wall({ size: [w, h + 0.5, r * 1.7], surf: 'stone' });
    return;
  }
  const n = lod(b, 18, 12);
  b.lathe('terrazzo', { tint: o.tint || 'slate', profile: [[r * 0.72, 0], [r * 0.78, 0.04], [r, h * 0.8], [r * 1.05, h - 0.02], [r * 1.02, h], [r * 0.9, h], [r * 0.88, h - 0.08]], seg: n, crease: 0.6 });
  for (const [y, k] of [[0.06, 0.8], [h * 0.72, 0.985]]) b.lathe('brass', { at: [0, y, 0], profile: [[r * k, 0], [r * k + 0.012, 0.008], [r * k + 0.02, 0.04], [r * k + 0.012, 0.05]], seg: n });
  b.lathe('cloth', { at: [0, h - 0.07, 0], tint: 0x2a1c12, profile: [[r * 0.89, 0], [0, 0.03]], seg: n });
  plant(b, { at: [0, h - 0.06, 0], kind: o.kind || 'palm', h: o.grow || 1, ry: o.at ? o.at[2] : 0 });
  b._solidCyl(0, 0, 0, r, h + 0.4, { surf: 'stone' });
});

// ---- paper -----------------------------------------------------------------------------------------------------------------
/** Poster behind glass in a brass frame. o: at (bottom centre, on the wall), w (0.9), h (1.3), text 'HEAD|small', art, bg, fg, style ('poster'), lamp (true), power. Returns its frame. (60, lamp 160) */
export const posterFrame = bright((b, o) => {
  const w = o.w || 0.9;
  const h = o.h || 1.3;
  sign(b, o.text || 'LISTEN|It is the least you can do.', { style: o.style || 'poster', art: o.art, bg: o.bg, fg: o.fg, at: [0, 0, 0.008], w, h, px: o.px || 170, gloss: 0.35 });
  for (const s of [-1, 1]) {
    b.box('brass', { at: [(s * (w + 0.05)) / 2, -0.05, 0.014], size: [0.05, h + 0.1, 0.03], bevel: 0.007, skip: 'z-' });
    b.box('brass', { at: [0, s > 0 ? h : -0.05, 0.014], size: [w, 0.05, 0.03], bevel: 0.007, skip: 'z- x- x+' });
  }
  if (o.lamp !== false) pictureLamp(b, { at: [0, h + 0.12, 0], w: w * 0.7, power: o.power ?? 1.6 });
  return frameOf(b, [0, 0, 0.012], { w, h });
});
/** Cork board in a walnut frame. items: [{ style, text, art, fg, bg, x, y, w, h, tilt }] with x, y from its bottom-left corner. */
export const noticeBoard = bright((b, o) => {
  const w = o.w || 2.4;
  const h = o.h || 1.3;
  b.box('cloth', { size: [w, h, 0.04], at: [0, 0, 0.02], tint: 0x9a6a3a, bevel: 0, skip: 'z- x- x+ y- y+', seg: 0.8, tile: 0.4 });
  for (const s of [-1, 1]) {
    b.box('walnut', { at: [s * (w / 2 + 0.03), -0.06, 0.03], size: [0.07, h + 0.12, 0.06], bevel: 0.012, skip: 'z-' });
    b.box('walnut', { at: [0, s > 0 ? h : -0.06, 0.03], size: [w, 0.06, 0.06], bevel: 0.012, skip: 'z- x- x+' });
  }
  if (o.title) sign(b, o.title, { style: 'plate', at: [0, h + 0.09, 0.0], w: Math.min(w * 0.9, 2.2), h: 0.3 });
  const F = { frame: frameOf(b, [0, 0, 0.045], { w, h }), items: [] };
  (o.items || BOARD_ITEMS).forEach((q, i) => {
    const x = q.x - w / 2;
    b.at({ x, y: q.y + q.h / 2, z: 0.042 + (i % 3) * 0.0012, rz: q.tilt ?? ((i * 7) % 5) * 0.022 - 0.044 }, () => {
      sign(b, q.text, { style: q.style || 'notice', art: q.art, fg: q.fg, bg: q.bg, at: [0, -q.h / 2, 0], w: q.w, h: q.h, px: q.px || 210 });
      b.sphere('enamel', { at: [0, q.h / 2 - 0.045, 0.002], r: 0.011, seg: 5, rings: 3, tint: ['oxblood', 'bottle', 'mustard'][i % 3], gloss: 0.5 });
      F.items.push(frameOf(b, [0, 0, 0.01], { w: q.w, h: q.h }));
    });
  });
  if (o.lamp !== false) for (const x of w > 2.6 ? [-w * 0.28, w * 0.28] : [0]) pictureLamp(b, { at: [x, h + (o.title ? 0.5 : 0.14), 0], w: 0.7, power: o.power ?? 2 });
  return F;
});
const BOARD_ITEMS = [
  { x: 0.42, y: 0.28, w: 0.5, h: 0.72, text: 'FOUND|One glove, left. One glove, left. Umbrella. It has never rained.' },
  { x: 1.02, y: 0.62, w: 0.46, h: 0.52, text: 'LOST|B flat. Reward. No questions.', fg: '#1f4a3f' },
  { x: 1.02, y: 0.12, w: 0.5, h: 0.4, style: 'drawing', text: 'OUR TRAM' },
  { x: 1.62, y: 0.24, w: 0.6, h: 0.82, style: 'rota', text: 'CHOIR|Bunks,Time|600 to 619,Six|620 to 639,Six|640,See us' },
  { x: 2.12, y: 0.4, w: 0.34, h: 0.5, text: 'KETTLE CLUB|Tuesdays. Bring a kettle.', bg: '#d9e2d4' },
];
/**
 * The duty board: four cards in brass slots, each under its own little lamp. cards: [{ title, line, small }] (DUTY in story/notices.js).
 * Returns { cards: [frame, ...], stand }. About 900 triangles.
 */
export const dutyBoard = bright((b, o) => {
  const C = o.cards || [];
  const n = Math.max(4, C.length);
  const k = 0.78;
  const w = n * k + 0.3;
  const h = 1.36;
  b.box('burl', { at: [0, 0.86, 0.03], size: [w, h, 0.06], bevel: 0.014, skip: 'z-', seg: 1 });
  for (const s of [-1, 1]) b.lathe('brass', { at: [s * (w / 2 + 0.05), 0.7, 0.04], arc: [-1.8, 1.8], profile: [[0.02, 0], [0.05, 0.25], [0.05, h + 0.1], [0.09, h + 0.3]], seg: 8, crease: 0.8 });
  sign(b, o.title || 'DUTY BOARD\nNOBODY IS MAKING YOU', { style: 'plate', at: [0, 0.86 + h + 0.05, 0.02], w: 2.3, h: 0.42 });
  const F = { cards: [] };
  each(n, (i) => {
    const x = (i - (n - 1) / 2) * k;
    const c = C[i] || { title: '', line: '' };
    b.box('brass', { at: [x, 1.0, 0.066], size: [0.62, 0.035, 0.045], bevel: 0.006, skip: 'z-' });
    for (const s of [-1, 1]) b.box('brass', { at: [x + s * 0.3, 1.03, 0.066], size: [0.022, 0.9, 0.02], bevel: 0.004, skip: 'z- y-' });
    sign(b, `${c.title}|${c.line} ${c.small || ''}`, { style: 'notice', at: [x, 1.035, 0.062], w: 0.57, h: 0.9, px: 230 });
    jewel(b, { at: [x, 2.04, 0.062], r: 0.022, tint: [0xffb648, 0xff6a3a, 0x8fe0b8, 0xffd9a0][i % 4] });
    F.cards.push(frameOf(b, [x, 1.5, 0.08], { w: 0.57, h: 0.9 }));
  });
  for (const x of [-w * 0.27, w * 0.27]) pictureLamp(b, { at: [x, 0.86 + h + 0.56, 0], w: 0.9, power: 2.6 });
  F.stand = frameOf(b, [0, 0, 1.3]);
  return F;
});
/** Newspaper kiosk with a copper cap, eight-sided, 2.6 m across. o: at, ry (counter faces +z), papers ['MASTHEAD|headline', ...]. Returns { counter, keeper }. (2.6k, 3.2k) */
export const kiosk = bright((b, o) => {
  const R = 1.22;
  const w = 2 * R * Math.tan(Math.PI / 8);
  const P = o.papers || ['THE INTERVAL|Strike to go ahead. Weather none.', 'THE DAILY A|Forty-one worlds, one note. Again.', 'THE FLAT|What they are not telling you. We cannot say.'];
  const q = (mat, x0, x1, y0, y1, z, p = {}) => b.quad(mat, { p: [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], ...p });
  for (let i = 0; i < 8; i++)
    spoke(b, (i / 8) * TAU, R, () => {
      const front = i === 0;
      const side = i === 1 || i === 7;
      q('enamel', -w / 2, w / 2, 0.14, 0.94, 0, { tint: 'bottle', seg: 1 });
      b.box('iron', { at: [0, 0, 0.01], size: [w + 0.03, 0.14, 0.06], tint: 'ink', bevel: 0, skip: 'z- y- x- x+' });
      for (const y of [0.24, 0.82]) b.box('brass', { at: [0, y, 0.004], size: [w - 0.2, 0.016, 0.012], bevel: 0, skip: 'z- x- x+' });
      b.box('walnut', { at: [0, 0.94, front || side ? 0.1 : 0.0], size: [w + (front || side ? 0.14 : 0.04), 0.05, front || side ? 0.44 : 0.12], bevel: 0.012 });
      b.box('brass', { at: [w / 2, 0.14, 0.0], ry: Math.PI / 8, size: [0.06, 2.5, 0.06], bevel: 0.012, skip: 'y-' });
      b.glow('quad', { p: [[-w / 2 + 0.03, 2.22, -0.01], [w / 2 - 0.03, 2.22, -0.01], [w / 2 - 0.03, 2.58, -0.01], [-w / 2 + 0.03, 2.58, -0.01]], tint: 0xffc67e, power: 0.9 });
      b.box('walnut', { at: [0, 2.17, 0], size: [w, 0.06, 0.07], bevel: 0.01 });
      b.box('enamel', { at: [0, 2.6, 0.04], size: [w + 0.06, 0.32, 0.1], tint: 'oxblood', bevel: 0.01, skip: 'z-' });
      if (i % 2 === 0) sign(b, i % 4 ? 'TOBACCO, NONE' : 'PAPERS', { style: 'gilt', at: [0, 2.63, 0.092], w: w * 0.9, h: 0.25, px: 130 });
      if (front || side) {
        b.at({ y: 0.99, z: 0.12, x: side ? 0 : -0.24 }, () => newspaper(b, { text: P[i % 3], ry: 0.1 }));
        if (front) b.at({ y: 0.99, z: 0.14, x: 0.24 }, () => newspaper(b, { text: P[1], ry: -0.14 }));
      } else {
        q('walnut', -w / 2, w / 2, 0.98, 2.18, -0.02, { seg: 1 });
        for (const [x, y, k] of [[-0.24, 1.62, 0], [0.24, 1.62, 1], [-0.24, 1.08, 2], [0.24, 1.08, 0]])
          sign(b, k === 1 ? ['KNITS|For the larger engine.', 'PIPE WORLD|Bigger. Again.', 'THE TUNER|Our sharpest number yet.'][i % 3] : P[(i + k) % 3], { style: k === 1 ? 'poster' : 'paper', art: ['cup', 'fork', 'ear'][i % 3], at: [x, y, -0.012], w: k === 1 ? 0.3 : 0.42, h: k === 1 ? 0.44 : 0.3, px: 190 });
      }
    });
  const n = 8;
  b.at({ ry: Math.PI / 8 }, () => {
    b.lathe('enamel', { at: [0, 2.9, 0], tint: 0x5f9a86, gloss: 0.9, profile: [[1.46, 0], [1.42, 0.08], [1.2, 0.2], [0.86, 0.46], [0.5, 0.62], [0.3, 0.68], [0.3, 0.8], [0.12, 0.92], [0.06, 1.1], [0, 1.24]], seg: n, crease: 0.3 });
    b.lathe('brass', { at: [0, 2.88, 0], profile: [[1.4, -0.03], [1.48, -0.02], [1.48, 0.03], [1.44, 0.04]], seg: n, crease: 0.3 });
    b.lathe('enamel', { at: [0, 2.64, 0], tint: 'cream', profile: [[0, 0], [1.24, 0]], seg: n, crease: 0.3 });
  });
  till(b, { at: [0.1, 0.99, R - 0.36], ry: Math.PI, text: '1 SCRIP' });
  b.light({ at: [0, 2.35, 0.3], color: 0xffd6a2, power: 6, range: 5.5, size: 0.3, clear: 0.2 });
  b._solidCyl(0, 0, 0, R + 0.05, 1.0, { surf: 'wood' });
  b._solidCyl(0, 1.0, 0, R, 2.2, { noNav: true, see: true });
  return { counter: frameOf(b, [0, 0.99, R + 0.3]), keeper: frameOf(b, [0, 0, 0.35]) };
});

// ---- odds and ends --------------------------------------------------------------------------------------------------------------
/** Enamel sign on two chains, painted both sides. o: at (its underside), ry, text, w, h, drop, bg. (60) */
export const hangSign = bright((b, o) => {
  const w = o.w || 1.8;
  const h = o.h || 0.42;
  b.box('enamel', { size: [w, h, 0.05], tint: 'ink', bevel: 0.01 });
  for (const ry of [0, Math.PI]) b.at({ ry }, () => sign(b, o.text || 'TRAMS', { style: 'plate', at: [0, 0.01, 0.0245], w: w - 0.03, h: h - 0.02, bg: o.bg }));
  for (const s of [-1, 1]) b.cyl('brass', { at: [s * w * 0.4, h, 0], r: 0.01, h: o.drop || 1, seg: 5, caps: false });
});
/** Long cloth banner on a brass pole, both sides. o: at (top middle), ry, w (1.1), h (3.4), text, bg, fg. (80) */
export const banner = bright((b, o) => {
  const w = o.w || 1.1;
  const h = o.h || 3.4;
  for (const ry of [0, Math.PI]) b.at({ ry }, () => sign(b, o.text ?? 'ONE\nNOTE', { style: 'banner', at: [0, -h, 0.003], w, h, px: 80, bg: o.bg, fg: o.fg }));
  b.cyl('brass', { at: [-w / 2 - 0.12, 0, 0], rot: [0, 0, -HALF], r: 0.022, h: w + 0.24, seg: 7 });
  b.cyl('walnut', { at: [-w / 2, -h, 0], rot: [0, 0, -HALF], r: 0.018, h: w, seg: 6 });
  for (const s of [-1, 1]) b.sphere('brass', { at: [s * (w / 2 + 0.14), -0.04, 0], r: 0.04, seg: 7, rings: 5 });
  if (o.drop) for (const s of [-1, 1]) b.cyl('brass', { at: [s * w * 0.4, 0, 0], r: 0.007, h: o.drop, seg: 4, caps: false });
});
/** Letter box in oxblood enamel. o: at, ry, text. (230, 330) */
export const letterBox = bright((b, o) => {
  const n = lod(b, 16, 11);
  b.lathe('enamel', { tint: 'oxblood', gloss: 0.5, profile: [[0.27, 0.1], [0.25, 0.14], [0.25, 1.28], [0.29, 1.32], [0.29, 1.38], [0.2, 1.45], [0, 1.48]], seg: n, crease: 0.6, vseg: 0.8 });
  b.lathe('iron', { tint: 'ink', profile: [[0.28, 0], [0.28, 0.1], [0.25, 0.12]], seg: n });
  b.box('brass', { at: [0, 1.06, 0.245], size: [0.25, 0.08, 0.03], bevel: 0.01, skip: 'z-' });
  b.box('iron', { at: [0, 1.085, 0.262], size: [0.2, 0.028, 0.004], tint: 'ink', bevel: 0, skip: 'z-' });
  label(b, o.text || 'NEXT COLLECTION\nWHEN SAID SO', { at: [0, 0.72, 0.25], w: 0.24, h: 0.2, bg: '#efe6d2', px: 200 });
  b._solidCyl(0, 0, 0, 0.27, 1.45, {});
});
/** Brass telescope on a pillar. It is not for looking through. Points along -z and up a little. o: at, ry, h, live (leave the tube out). Returns { eye, tube, stand }. (420, 640) */
export const telescope = bright((b, o) => {
  const h = o.h || 1.38;
  const n = lod(b, 14, 9);
  b.lathe('enamel', { tint: 'bottle', profile: [[0.24, 0], [0.24, 0.04], [0.1, 0.12], [0.06, 0.3], [0.05, h - 0.2], [0.08, h - 0.14]], seg: n, crease: 0.7 });
  b.lathe('brass', { at: [0, h - 0.15, 0], profile: [[0.085, 0], [0.09, 0.03], [0.05, 0.07], [0.04, 0.14]], seg: n });
  let F;
  b.at({ y: h + 0.06, rx: 0.1 }, () => {
    F = { tube: frameOf(b, [0, 0, 0]), eye: frameOf(b, [0, 0, 0.62]) };
    if (!o.live) telescopeTube(b);
  });
  label(b, 'SIGNALS\nNOT FOR LOOKING THROUGH', { at: [0, 0.86, 0.056], w: 0.36, h: 0.13, bg: '#c79a45', px: 210 });
  b._solidCyl(0, 0, 0, 0.2, h, {});
  F.stand = frameOf(b, [0, 0, 1.05]);
  return F;
});
/** The moving part of telescope(): pivot at the origin, looks along -z. Works in a ModelBuilder. */
export function telescopeTube(b) {
  const n = lod(b, 14, 9);
  b.lathe('brass', { at: [0, 0, 0.55], rot: [-HALF, 0, 0], profile: [[0, 0], [0.034, 0], [0.036, 0.03], [0.028, 0.05], [0.028, 0.2], [0.04, 0.21], [0.04, 0.52], [0.056, 0.54], [0.056, 1.12], [0.066, 1.13], [0.066, 1.24], [0.05, 1.24], [0.045, 1.16], [0, 1.16]], seg: n, crease: 0.6 });
  b.lathe('leather', { at: [0, 0, -0.04], rot: [-HALF, 0, 0], tint: 'oxblood', profile: [[0.058, 0], [0.058, 0.4]], seg: n });
  b.torus('brass', { at: [0, 0, 0], R: 0.075, r: 0.012, seg: 10, tubeSeg: 5, rot: [0, 0, HALF] });
}
/** Verger's sentry box: oxide enamel, a red lamp, a stool with a newspaper on it. o: at, ry, lit. Returns { stand }. (560, 700) */
export const sentryBox = bright((b, o) => {
  const n = lod(b, 14, 10);
  const A = [1.0, TAU - 1.0]; // open toward +z
  const H = 2.35;
  b.lathe('enamel', { arc: A, tint: 'oxide', profile: [[0.62, 0.08], [0.62, H]], seg: n, vseg: 1.2 });
  b.lathe('enamel', { arc: A, tint: 'cream', profile: [[0.57, H], [0.57, 0.08]], seg: n, vseg: 1.2 });
  b.lathe('iron', { tint: 'ink', profile: [[0.68, 0], [0.68, 0.08], [0, 0.082]], seg: n });
  b.lathe('enamel', { at: [0, H, 0], tint: 'oxide', profile: [[0.6, -0.02], [0.72, 0], [0.7, 0.06], [0.4, 0.26], [0.1, 0.34], [0, 0.35]], seg: n, crease: 0.6 });
  for (const s of [-1, 1]) b.tube('brass', { path: [[Math.sin(1.0) * 0.6 * s, 0.08, Math.cos(1.0) * 0.6], [Math.sin(1.0) * 0.6 * s, H, Math.cos(1.0) * 0.6]], r: 0.026, radial: 6 });
  b.lathe('brass', { at: [0, H + 0.34, 0], profile: [[0.07, 0], [0.06, 0.04]], seg: 8 });
  b.glow('sphere', { at: [0, H + 0.36, 0], r: 0.075, seg: 8, rings: 6, tint: 0xff4a24, power: o.lit === false ? 0.2 : 5 });
  b.lathe('walnut', { at: [-0.16, 0.08, -0.2], profile: [[0.13, 0], [0.13, 0.46], [0.16, 0.47], [0.16, 0.5], [0, 0.5]], seg: 9, crease: 0.5 });
  b.at({ x: -0.16, y: 0.58, z: -0.2, ry: 0.4 }, () => newspaper(b, { text: 'THE DAILY A|Forty-one worlds, one note. Again.' }));
  sign(b, 'VERGERS', { style: 'plate', at: [0, H - 0.02, 0.63], w: 0.86, h: 0.2, bg: '#7c2118' });
  if (o.lit !== false) b.light({ at: [0, H - 0.3, 0.1], color: 0xffcf9a, power: 1.6, range: 3, size: 0.1, clear: 0.12 });
  b.wall({ at: [0, 0, -0.42], size: [1.0, H, 0.24] });
  for (const s of [-1, 1]) b.wall({ at: [s * 0.54, 0, -0.05], size: [0.16, H, 0.7] });
  return { stand: frameOf(b, [0.1, 0.08, 0.1]) };
});
/** Fluted brass bin. (120) */
export const litterBin = bright((b) => {
  b.lathe('brass', { profile: [[0.17, 0], [0.18, 0.03], [0.2, 0.56], [0.225, 0.6], [0.2, 0.63], [0.17, 0.58]], seg: lod(b, 14, 9), crease: 0.6 });
  b.lathe('iron', { at: [0, 0.5, 0], tint: 'ink', profile: [[0.19, 0], [0, 0.01]], seg: 9 });
  b._solidCyl(0, 0, 0, 0.21, 0.62, { noNav: true });
});
/** Six-sided poster pillar with a copper cap. o: at, ry, h (3.1), items [{ text, art }] (POSTERS in story/notices.js; six fit). Returns their frames. (300) */
export const posterPillar = bright((b, o) => {
  const h = o.h || 3.1;
  const R = 0.58;
  const w = 2 * R * Math.tan(Math.PI / 6);
  const P = o.items || [];
  const F = [];
  b.at({ ry: Math.PI / 6 }, () => {
    b.lathe('terrazzo', { tint: 'slate', profile: [[0.78, 0], [0.76, 0.18], [0.7, 0.24]], seg: 6, crease: 0.3 });
    b.lathe('enamel', { tint: 'bottle', profile: [[0.67, 0.2], [0.67, h]], seg: 6, crease: 0.3 });
    for (const y of [0.62, h - 0.34]) b.lathe('brass', { at: [0, y, 0], profile: [[0.67, 0], [0.7, 0.01], [0.7, 0.05], [0.67, 0.06]], seg: 6, crease: 0.3 });
    b.lathe('enamel', { at: [0, h, 0], tint: 0x5f9a86, profile: [[0.67, -0.02], [0.82, 0], [0.8, 0.07], [0.5, 0.2], [0.22, 0.42], [0.08, 0.5], [0, 0.72]], seg: 6, crease: 0.3 });
    b.lathe('enamel', { at: [0, h - 0.012, 0], tint: 'cream', profile: [[0, 0], [0.8, 0]], seg: 6, crease: 0.3 });
  });
  for (let i = 0; i < 6; i++)
    spoke(b, (i / 6) * TAU, R, () => {
      const q = P[i % Math.max(1, P.length)] || { text: 'LISTEN|It is the least you can do.', art: 'ear' };
      sign(b, q.text, { style: q.style || 'poster', art: q.art, bg: q.bg, at: [0, 0.76, 0.004], w: w - 0.06, h: 1.0 * 0.9, px: 190 });
      F.push(frameOf(b, [0, 0.76, 0.01], { w: w - 0.06, h: 0.9 }));
      const p = P[(i + 1) % Math.max(1, P.length)];
      if (p) sign(b, p.text, { style: p.style || 'poster', art: p.art, bg: p.bg, at: [0, 1.72, 0.004], w: w - 0.06, h: 0.9, px: 150 });
    });
  b._solidCyl(0, 0, 0, 0.7, h, {});
  return F;
});
/** A string of little flags between two points. o: from, to, sag (1.1), tints, size. About 4 triangles a flag and 100 for the string. */
export function bunting(b, o) {
  const [p, q] = [o.from, o.to];
  const len = Math.hypot(q[0] - p[0], q[2] - p[2]);
  const s = o.size || 0.3;
  const n = Math.max(3, Math.round(len / (s * 1.5)));
  const at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - Math.sin(Math.PI * t) * (o.sag ?? 1.1), p[2] + (q[2] - p[2]) * t];
  b.tube('cloth', { tint: 'cream', path: each(13, (i, t) => at(t)), r: 0.009, radial: 3, bend: 0, seg: 9 });
  const T = o.tints || ['oxblood', 'cream', 'bottle', 'mustard'];
  const [ux, uz] = [(q[0] - p[0]) / len, (q[2] - p[2]) / len];
  for (const [k, tint] of T.entries()) {
    const M = { pos: [], nor: [], uv: [], idx: [] };
    for (let i = k; i < n; i += T.length) {
      const [x, y, z] = at((i + 0.5) / n);
      const lean = ((i * 7) % 5) * 0.02 - 0.04;
      for (const f of [1, -1]) {
        const v = M.pos.length / 3;
        M.pos.push(x - ux * s * 0.46, y, z - uz * s * 0.46, x + ux * s * 0.46, y, z + uz * s * 0.46, x + uz * lean, y - s * 1.25, z - ux * lean);
        for (let j = 0; j < 3; j++) M.nor.push(-uz * f, 0.1, ux * f);
        M.uv.push(0, 0, 1, 0, 0.5, 1);
        M.idx.push(...(f > 0 ? [v, v + 2, v + 1] : [v, v + 1, v + 2]));
      }
    }
    if (M.idx.length) b.mesh('cloth', { ...M, tint });
  }
}
/** Lost property: a walnut rack against the wall with a brass wire front and everybody's left glove. o: at, ry, w (2.4), items (paper list). (1.5k) */
export const lostProperty = bright((b, o) => {
  const w = o.w || 2.4;
  const h = 1.9;
  for (const s of [-1, 1]) b.box('walnut', { at: [(s * (w - 0.05)) / 2, 0, 0.2], size: [0.05, h, 0.4], bevel: 0.01, skip: 'y-' });
  b.quad('walnut', { p: [[-w / 2, 0, 0.02], [w / 2, 0, 0.02], [w / 2, h, 0.02], [-w / 2, h, 0.02]], seg: 1 });
  for (const y of [0.12, 0.62, 1.12, h - 0.04]) b.box('walnut', { at: [0, y, 0.2], size: [w - 0.08, 0.04, 0.38], bevel: 0.008, skip: 'x- x+', seg: 1.2 });
  const X = (t) => (t - 0.5) * (w - 0.4);
  suitcase(b, { at: [X(0.12), 0.16, 0.2], ry: 0.1 });
  suitcase(b, { at: [X(0.42), 0.16, 0.18], ry: -0.08, tint: 0x5a2a20 });
  boots(b, { at: [X(0.75), 0.16, 0.2] });
  boots(b, { at: [X(0.97), 0.16, 0.2], tidy: true, tint: 0x4a2a16 });
  hat(b, { at: [X(0.08), 0.66, 0.2], tint: 'slate' });
  hat(b, { at: [X(0.3), 0.66, 0.2], kind: 'bowler', tint: 'ink' });
  jar(b, { at: [X(0.5), 0.66, 0.2], r: 0.06, h: 0.16, tint: 'coral' });
  for (const [t, y, r] of [[0.68, 0.66, 0.3], [0.8, 0.66, -0.4], [0.1, 1.16, 0.2]]) glove(b, { at: [X(t), y, 0.22], ry: r });
  cup(b, { at: [X(0.95), 0.66, 0.2], tea: false });
  bookRow(b, { at: [X(0.36), 1.16, 0.2], w: 0.4, seed: 5 });
  parcel(b, { at: [X(0.72), 1.16, 0.2], size: [0.3, 0.2, 0.22] });
  b.at({ x: X(0.97), y: 1.16, z: 0.16, rz: 0.1 }, () => b.lathe('cloth', { profile: [[0.006, 0], [0.032, 0.1], [0.036, 0.44], [0.01, 0.5]], seg: 6, tint: 'bottle', crease: 1 }));
  sign(b, o.title || 'LOST PROPERTY\nIT IS NOT LOST. IT IS HERE.', { style: 'plate', at: [0, h + 0.04, 0.03], w: w * 0.86, h: 0.36 });
  if (o.list) sign(b, o.list, { style: 'notice', at: [w / 2 + 0.42, 0.95, 0.012], w: 0.58, h: 0.86, px: 190 });
  b.light({ at: [0, h + 0.5, 0.9], color: 0xffd9a8, power: o.power ?? 2.4, range: 4, size: 0.2, clear: 0.3 });
  b.wall({ at: [0, 0, 0.2], size: [w, h, 0.4], surf: 'wood' });
  return { stand: frameOf(b, [0, 0, 1.2]), list: frameOf(b, [w / 2 + 0.42, 1.38, 0.02]) };
});
/** A left glove. (60) */
export function glove(b, o = {}) {
  prop(b, o, () => {
    const t = o.tint || 'leather';
    const T = t === 'leather' ? 0x6b3c1e : t;
    b.box('leather', { at: [0, 0, 0], size: [0.085, 0.026, 0.1], tint: T, bevel: 0.01, skip: 'y-' });
    b.box('leather', { at: [0, 0, -0.085], size: [0.07, 0.03, 0.08], tint: T, bevel: 0.01, skip: 'y-' });
    for (let i = 0; i < 4; i++) b.box('leather', { at: [-0.032 + i * 0.021, 0, 0.083 + (i % 3 ? 0.008 : 0)], size: [0.017, 0.02, 0.07], tint: T, bevel: 0, skip: 'y- z-' });
    b.box('leather', { at: [0.056, 0, 0.02], ry: 0.6, size: [0.018, 0.02, 0.062], tint: T, bevel: 0, skip: 'y- z-' });
  });
}
