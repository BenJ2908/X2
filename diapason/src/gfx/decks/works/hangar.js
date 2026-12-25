// SWELL DECK. An upturned hull of cream ribs, and at the far end the station's great shutters: louvres sixteen metres long that open on nothing.
import { STYLES, face, rail, sign, beacon, caged } from '../../kit.js';
import { strut, post, ibeam, iShape, bend, arc, rivets, bolts, spaced, wear, pairs, trios } from './common.js';
import { place } from './ironwork.js';
import { highbay } from './lamps.js';

const LAMP = 0xffdcae;

/** Where the ribs stand along a room's long side. Shared by floor, walls and roof so that everything lines up. */
export function ribLines(r) {
  const alongZ = r.d >= r.w;
  const L = alongZ ? r.d : r.w;
  const pitch = r.bay || (r.h > 9 ? 10 : 4);
  const n = Math.max(1, Math.round((L - 1.2) / pitch));
  return { alongZ, L, W: alongZ ? r.w : r.d, n, at: Array.from({ length: n + 1 }, (_, i) => 0.6 + ((L - 1.2) * i) / n) };
}

/** Room options read by this style: bay (10 between ribs), haunch (radius of the rib's shoulder), number (true: bay numbers), lamp (power), lampY,
 * lampRows (3),
 *  uplights (true), field / dado / tint (paint), ribs (false for none) */
STYLES.hangar = {
  surf: 'metal',
  floor(b, r) {
    const { x, z, y } = r;
    const { alongZ, at, L } = ribLines(r);
    const lo = alongZ ? z[0] : x[0];
    const s = r.h > 9 ? 0.42 : 0.2;
    const strip = (m, a, c, o) =>
      alongZ
        ? b.quad(m, { ...o, p: trios([x[0], y, lo + c, x[1], y, lo + c, x[1], y, lo + a, x[0], y, lo + a]) })
        : b.quad(m, { ...o, p: trios([lo + a, y, z[1], lo + c, y, z[1], lo + c, y, z[0], lo + a, y, z[0]]) });
    let v = 0;
    for (const q of at) {
      const a = Math.max(0, q - s);
      const c = Math.min(L, q + s);
      if (a - v > 0.01) strip('plate', v, a, { tint: r.field || 0x93897a, gloss: 0.8, seg: r.h > 9 ? 1.9 : 1.2 });
      strip('tread', a, c, { seg: r.h > 9 ? 1.9 : 1.2 });
      v = c;
    }
    if (L - v > 0.01) strip('plate', v, L, { tint: r.field || 0x93897a, gloss: 0.8, seg: 1.9 });
    b.wall({ at: [(x[0] + x[1]) / 2, y - 0.4, (z[0] + z[1]) / 2], size: [r.w + 0.7, 0.4, r.d + 0.7], surf: 'metal' });
  },
  wall(b, w, { rng, room }) {
    const H = w.h;
    const tall = H > 9;
    const D = tall ? 2.4 : 1.25;
    const lo = room.dado || 'celadon';
    const up = room.tint || 'cream';
    const { alongZ, at } = ribLines(room);
    const ribbed = alongZ ? w.side === 'e' || w.side === 'w' : w.side === 'n' || w.side === 's';
    // wall x runs the other way on two sides
    const lines = !ribbed ? null : at.map((q) => (w.side === 'e' || w.side === 'n' ? q : w.len - q));
    for (const s of w.segs) {
      const lay = (m, y0, y1, tint, seg) => {
        const a = Math.max(s.y0, y0);
        const c = Math.min(s.y1, y1);
        if (c - a > 0.01) face(b, m, s.x0, s.x1, a, c, { tint, seg });
      };
      lay('panel', 0, D, lo, 1.2);
      lay('enamel', D, D + 0.28, 'oxide', 1.6);
      lay('corrugated', D + 0.28, tall ? 9 : H, up, 1.6);
      if (tall) lay('corrugated', 9, H, 'celadon', 2.6);
    }
    rail(b, 'iron', w, 0, pairs([0.08, 0, 0.08, 0.24, 0.03, 0.3, 0, 0.3]), { tint: 'ink' });
    rail(b, 'enamel', w, D + 0.28, pairs([0, 0, 0.06, 0, 0.06, 0.05, 0, 0.07]), { tint: 'cream' });
    rail(b, 'rubber', w, 0.92, pairs([0, 0, 0.045, 0.02, 0.06, 0.08, 0.045, 0.14, 0, 0.16]), { crease: 1, gap: 0.04 });
    if (tall)
      for (const y of [6.2, 9, 13.5].filter((v) => v < H - 3))
        rail(b, 'enamel', w, y - 0.12, pairs([0, 0, 0.2, 0, 0.2, 0.04, 0.05, 0.04, 0.05, 0.2, 0.2, 0.2, 0.2, 0.24, 0, 0.24]), {
          tint: up,
          crease: 0.2,
          gap: 0.03,
        });
    else rail(b, 'enamel', w, H - 0.26, pairs([0, 0, 0.12, 0, 0.12, 0.05, 0.04, 0.05, 0.04, 0.26]), { tint: up, crease: 0.2, gap: 0.03 });
    const list =
      lines ||
      Array.from(
        { length: Math.max(2, Math.round(w.len / (tall ? 10 : 4)) + 1) },
        (_, i, n) => (w.len * i) / Math.max(1, Math.round(w.len / (tall ? 10 : 4))),
      );
    const xs = [...list].sort((p, q) => p - q);
    const clash = (x, k) => w.cuts.find((c) => x + k > c.x0 && x - k < c.x1);
    for (const x of xs) {
      if (lines && tall) continue; // the ribs stand here; ceiling() draws them whole
      const k = tall ? 0.3 : 0.14;
      const px = Math.min(w.len - k, Math.max(k, x));
      if (clash(px, k + 0.12)) continue;
      ibeam(b, [px, 0.02, k * 0.7], [px, H - 0.02, k * 0.7], { d: k * 1.4, w: k * 1.6, tint: up, seg: 1.8 });
      b.box('iron', { at: [px, 0, k * 0.75], size: [k * 2.3, 0.32, k * 1.6], tint: 'ink', bevel: 0.025, skip: 'y- z-' });
    }
    for (let i = 0; i + 1 < xs.length; i++) {
      const c = (xs[i] + xs[i + 1]) / 2;
      const bw = xs[i + 1] - xs[i];
      if (bw < 2 || clash(c, 1.4)) continue;
      if (tall && room.number !== false && ribbed)
        sign(b, String(i + 1), { at: [c, 3.2, 0.01], h: 2.5, w: 2.4, style: 'paint', fg: '#3a6156', px: 70 });
      const k = rng();
      if (k < 0.3) ductBox(b, c + bw * 0.24, tall ? 5.4 : H - 0.6, rng);
      else if (k < 0.55) sign(b, rng.pick(MOTTOES), { at: [c - bw * 0.27, 1.42, 0.012], h: 0.6, w: 1.6, style: 'plate' });
      else if (k < 0.75) fireHose(b, { at: [c + bw * 0.27, 1.25, 0.01] });
      if (rng.chance(0.6)) wear(b, 'scuffs', { at: [c + rng.range(-2, 2), 0.3, 0.003], w: 1.8, h: 0.55, v: rng.int(0, 1) });
      if (rng.chance(0.5)) wear(b, 'runs', { at: [c + rng.range(-3, 3), D - 1.2, 0.003], w: 0.6, h: 1.2, v: rng.int(0, 2) });
    }
  },
  ceiling(b, r) {
    const { x, z } = r;
    const y = r.y + r.h;
    const tall = r.h > 9;
    const { alongZ, at, L, W } = ribLines(r);
    b.quad('corrugated', {
      tint: tall ? 'slate' : r.tint || 'cream',
      p: trios([x[0], y, z[0], x[1], y, z[0], x[1], y, z[1], x[0], y, z[1]]),
      seg: tall ? 3 : 1.4,
    });
    b.wall({ at: [(x[0] + x[1]) / 2, y, (z[0] + z[1]) / 2], size: [r.w + 0.7, 0.3, r.d + 0.7], noNav: true });
    // frame: u along the room, v across it
    b.at({ x: alongZ ? (x[0] + x[1]) / 2 : x[0], y: r.y, z: alongZ ? z[0] : (z[0] + z[1]) / 2, ry: alongZ ? -Math.PI / 2 : 0 }, () => {
      if (!tall) {
        for (const q of at) ibeam(b, [q, r.h - 0.12, -W / 2], [q, r.h - 0.12, W / 2], { d: 0.24, w: 0.16, tint: r.tint || 'cream' });
        return;
      }
      if (r.ribs !== false)
        at.forEach((q, i) => {
          const cuts = [];
          for (const s of alongZ ? ['e', 'w'] : ['n', 's'])
            for (const c of r.cuts[s]) {
              const len = alongZ ? r.d : r.w;
              const [a, e] = s === 'e' || s === 'n' ? [c.x0, c.x1] : [len - c.x1, len - c.x0];
              if (q + 0.5 > a && q - 0.5 < e) cuts.push([s === 'e' || s === 's' ? 1 : -1, c.y1 + 0.5]);
            }
          rib(b, { x: q, w: W, h: r.h, haunch: r.haunch, tint: r.tint, cuts, plain: i % 2 === 1 && !b.detail });
        });
      for (const s of [-0.4, -0.24, -0.08, 0.08, 0.24, 0.4])
        ibeam(b, [0, r.h - 0.16, W * s], [L, r.h - 0.16, W * s], { d: 0.3, w: 0.18, seg: 3.2, tint: 'celadon' });
    });
  },
  lamps(b, r, { rng }) {
    const { alongZ, at, W } = ribLines(r);
    const tall = r.h > 9;
    const rows = r.lampRows || (tall ? Math.max(1, Math.round(W / 20)) : W > 7 ? 2 : 1);
    const y = r.lampY || (tall ? Math.min(r.h - 6, 15) : r.h - 0.5);
    const spot = (u, v) => (alongZ ? [(r.x[0] + r.x[1]) / 2 + v, r.z[0] + u] : [r.x[0] + u, (r.z[0] + r.z[1]) / 2 + v]);
    for (let i = 0; i + 1 < at.length; i++) {
      const u = (at[i] + at[i + 1]) / 2;
      for (let j = 0; j < rows; j++) {
        const v = W * ((j + 0.5) / rows - 0.5);
        const [px, pz] = spot(u, v);
        if (!tall) {
          caged(b, { at: [px, r.y + r.h - 0.02, pz], power: r.lamp ?? 5.5, color: LAMP });
          continue;
        }
        const P = r.lamp ?? 175;
        highbay(b, {
          at: [px, r.y + y, pz],
          drop: r.h - y - 0.3,
          r: 0.72,
          tint: 'celadon',
          color: LAMP,
          power: P,
          range: y * 2.2,
          angle: 0.44, // narrow, so that each lamp leaves its own pool on the floor
          soft: 0.6,
          spill: 0.15,
          glow: 9,
          flicker: rng.chance(0.06) ? 0.5 : 0,
        });
      }
    }
    if (tall && r.uplights !== false && r.ribs !== false)
      at.forEach((u, i) => {
        for (const s of [-1, 1]) {
          const [px, pz] = spot(u, s * (W / 2 - 2.2));
          b.light({
            type: 'spot',
            at: [px, r.y + 3.4, pz],
            dir: alongZ ? [s * 0.42, 1, 0] : [0, 1, s * 0.42],
            angle: 0.62,
            soft: 0.3,
            color: i % 2 ? 0xffb676 : 0xffc58e,
            power: 62,
            range: 26,
            size: 0.4,
            clear: 1,
          });
          if (i % 3 === 1)
            beacon(b, { at: [spot(u, s * (W / 2 - 1.5))[0], r.y + 4.4, spot(u, s * (W / 2 - 1.5))[1]], up: true, power: 26, range: 26 });
        }
      });
  },
};
const MOTTOES = [
  'CUTTERS HAVE\nRIGHT OF WAY',
  'IF YOU CAN SEE STARS\nSTEP BACK',
  'NO PIES\nPAST THIS LINE',
  'HATS WILL\nBE LOST',
  'SOUND HORN\nTHEN SORRY',
];

/** One great rib: foot, post, shoulder, roof beam, all from one bent I-section. In a frame with x along the room, z across it, y up from the floor.
 *  o: x, w (span), h, haunch, d (depth 0.9), tint, cuts [[side ±1, y], …] start that leg higher, plain */
export function rib(b, o) {
  const d = o.d || Math.min(1.1, o.h * 0.035);
  const tint = o.tint || 'cream';
  const R = o.haunch || Math.min(o.h * 0.42, o.w * 0.3, 11);
  const half = o.w / 2 - d / 2 - 0.03;
  const top = o.h - d / 2 - 0.34;
  const y0 = (s) => o.cuts?.find((c) => c[0] === s)?.[1] ?? 0.5;
  const n = b.detail ? 7 : 5;
  b.at({ x: o.x, ry: -Math.PI / 2 }, () => {
    // now local x runs across the room, y up
    const pts = [
      [-half, y0(-1), 0],
      ...arc(-half + R, top - R, R, Math.PI, Math.PI / 2, n),
      ...arc(half - R, top - R, R, Math.PI / 2, 0, n),
      [half, y0(1), 0],
    ];
    bend(b, 'enamel', pts, [0, 0, 1], iShape(d, d * 0.5, d * 0.07, d * 0.055), { tint, seg: 2.6 });
    // plates riveted into the shoulders
    for (const s of [-1, 1]) {
      const c = [s * (half - R), top - R];
      const a = s > 0 ? [0.12, Math.PI / 2 - 0.12] : [Math.PI / 2 + 0.12, Math.PI - 0.12];
      const m = n + 2;
      const crescent = [];
      for (let i = 0; i <= m; i++) crescent.push([a[0] + ((a[1] - a[0]) * i) / m, R - d / 2 + 0.02]);
      for (let i = m - 1; i > 0; i--) crescent.push([a[0] + ((a[1] - a[0]) * i) / m, R - d / 2 - d * 1.1 * Math.sin((Math.PI * i) / m)]);
      if (!o.plain)
        b.extrude('enamel', {
          at: [0, 0, -0.03],
          shape: crescent.map(([t, q]) => [c[0] + Math.cos(t) * q, c[1] + Math.sin(t) * q]),
          d: 0.06,
          tint,
          bevel: 0,
        });
      const px = s * half;
      const f = y0(s);
      if (f < 1) {
        b.box('iron', { at: [px, 0, 0], size: [d * 1.35, 0.5, d * 0.86], tint: 'ink', bevel: 0.05, skip: 'y-' });
        bolts(b, trios([px - s * d * 0.5, 0.5, d * 0.32, px - s * d * 0.5, 0.5, -d * 0.32]), [0, 1, 0], { r: 0.05 });
        b.wall({ at: [px, 0, 0], size: [d * 1.05, o.h - R, d * 0.6] });
      } else b.box('iron', { at: [px, f - 0.12, 0], size: [d * 1.2, 0.18, d * 0.7], tint: 'ink', bevel: 0.03 });
      for (const e of [-1, 1])
        rivets(b, spaced([px - s * (d * 0.4), Math.max(0.8, f + 0.2), e * d * 0.18], [px - s * (d * 0.4), 5, e * d * 0.18], 0.42), [-s, 0, 0], {
          tint,
          r: 0.03,
        });
      // hazard sleeve at bumper height
      b.at({ x: px - s * (d / 2 + 0.012), y: 0.62, ry: (-s * Math.PI) / 2 }, () => sign(b, '', { h: 1.1, w: d * 0.5, style: 'hazard' }));
    }
  });
}
function ductBox(b, x, h, rng) {
  const y = rng.range(1.5, 1.8);
  b.box('enamel', { at: [x, y, 0.09], size: [0.62, 0.86, 0.18], tint: 'celadon', bevel: 0.018, skip: 'z-' });
  b.box('enamel', { at: [x, y + 0.06, 0.185], size: [0.52, 0.72, 0.02], tint: 'cream', bevel: 0.008 });
  for (let i = 0; i < 3; i++) {
    b.box('brass', { at: [x - 0.16 + i * 0.16, y + 0.42, 0.2], size: [0.05, 0.14, 0.03], bevel: 0.008 });
    b.glow('sphere', { at: [x - 0.16 + i * 0.16, y + 0.66, 0.196], r: 0.022, tint: i ? 0x60ff9a : 0xff6040, power: 3, seg: 8, rings: 4, group: 2 });
  }
  sign(b, rng.pick(['BLOWERS', 'TROLLEY', 'LAMPS 4 TO 9', 'NOT THIS ONE']), { at: [x, y + 0.12, 0.196], h: 0.1, w: 0.44, style: 'small' });
  for (const s of [-0.2, 0, 0.2]) b.tube('steel', { path: trios([x + s, y + 0.85, 0.08, x + s, h, 0.08]), r: 0.022, radial: 6, seg: 2.2 });
}
/** Hose on a drum in a red ring. at = bottom of the drum on a wall. */
export function fireHose(b, o) {
  b.at(place(o), () => {
    b.at({ y: 0.42, z: 0.02, rx: Math.PI / 2 }, () => {
      b.lathe('enamel', {
        tint: 'oxide',
        seg: 20,
        crease: 0.4,
        profile: pairs([0.42, 0, 0.42, 0.03, 0.4, 0.05, 0.12, 0.05, 0.12, 0.2, 0.36, 0.2, 0.38, 0.22, 0.36, 0.24, 0, 0.24]),
      });
      for (let i = 0; i < 3; i++)
        b.torus('cloth', { at: [0, 0.08 + i * 0.045, 0], R: 0.3 - i * 0.012, r: 0.028, tint: 0xc9b48a, seg: 18, tubeSeg: 6 });
    });
    b.tube('cloth', { path: trios([0.28, 0.4, 0.14, 0.3, 0.1, 0.14, 0.26, -0.24, 0.12]), r: 0.026, tint: 0xc9b48a, radial: 6, bend: 0.1 });
    b.lathe('brass', {
      at: [0.26, -0.24, 0.12],
      rot: [Math.PI, 0, 0],
      profile: pairs([0.034, 0, 0.034, 0.06, 0.02, 0.1, 0.018, 0.24, 0.026, 0.26, 0, 0.26]),
      seg: 10,
    });
    sign(b, 'NOT FOR TEA', { at: [0, 0.96, 0.002], h: 0.13, w: 0.7, style: 'small' });
  });
}

// ---- things overhead ---------------------------------------------------------------------------------------------------------
/** Overhead rail (monorail I-beam) along [[x, y, z], …] with hangers up to the roof. o: hang (metres up to the roof; 0 none), step (5), tint, stops
 */
export function overheadRail(b, pts, o = {}) {
  const tint = o.tint || 'mustard';
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1];
    const q = pts[i];
    ibeam(b, p, q, { d: 0.42, w: 0.22, tint, seg: 3, caps: true });
    strut(b, 'steel', [p[0], p[1] - 0.224, p[2]], [q[0], q[1] - 0.224, q[2]], { w: 0.12, t: 0.024, seg: 4 });
    if (o.hang)
      for (const c of spaced(p, q, o.step || 5)) {
        b.box('iron', { at: [c[0], c[1] + 0.2, c[2]], size: [0.34, 0.1, 0.34], tint: 'ink', bevel: 0.02 });
        post(b, 'steel', [c[0], c[1] + 0.28, c[2]], [c[0], c[1] + o.hang, c[2]], { w: 0.07, t: 0.07 });
      }
  }
}
/** Hanger for a cutter: two padded arms on a yoke, hanging from an overhead rail. at = underside of the rail; the cutter's spine goes `drop` below.
 *  o: drop (2.4), len (5 between arms), span (2.6 between pads), tint */
export function cutterHanger(b, o) {
  const drop = o.drop || 2.4;
  const len = o.len || 5;
  const span = o.span || 2.6;
  const tint = o.tint || 'mustard';
  b.at(place(o), () => {
    ibeam(b, [0, -0.62, -len / 2], [0, -0.62, len / 2], { d: 0.34, w: 0.2, tint, caps: true });
    for (const z of [-len * 0.3, len * 0.3]) {
      b.box('iron', { at: [0, -0.44, z], size: [0.3, 0.44, 0.5], tint: 'ink', bevel: 0.03 });
      for (const e of [-1, 1])
        b.at({ x: e * 0.13, y: -0.09, z, rz: (e * Math.PI) / 2 }, () =>
          b.lathe('steel', { profile: pairs([0.11, -0.03, 0.12, 0, 0.12, 0.05, 0.05, 0.07, 0, 0.07]), seg: 12 }),
        );
    }
    for (const z of [-len / 2 + 0.2, len / 2 - 0.2]) {
      const a = [0, -0.8, z];
      for (const e of [-1, 1]) {
        const k = [e * span * 0.5, -drop * 0.72, z];
        const f = [e * span * 0.36, -drop - 0.5, z];
        post(b, 'enamel', a, k, { w: 0.16, t: 0.13, tint });
        post(b, 'enamel', k, f, { w: 0.15, t: 0.12, tint });
        b.at({ x: k[0], y: k[1], z, rx: Math.PI / 2 }, () =>
          b.lathe('steel', { at: [0, -0.13, 0], profile: pairs([0, 0, 0.12, 0, 0.12, 0.26, 0, 0.26]), seg: 10 }),
        );
        b.box('leather', { at: [f[0] - e * 0.07, f[1] - 0.12, z], size: [0.14, 0.36, 0.56], tint: 'oxblood', bevel: 0.05 });
      }
      b.lathe('brass', { at: [0, -0.9, z - 0.1], rot: [Math.PI / 2, 0, 0], profile: pairs([0, 0, 0.14, 0, 0.14, 0.2, 0, 0.2]), seg: 12 });
    }
  });
}
/** Gantry crane, everything but the trolley: two A-legs on floor rails and a pair of girders between them. Spans local x. at = floor, centre.
 *  o: span (16), h (9), rails (length of floor rail along z, 0 none), n, tint. The trolley runs along x at y = h with its wheels 1.5 m apart
 *  (craneTrolley). */
export function gantryCrane(b, o) {
  const S = o.span || 16;
  const h = o.h || 9;
  const tint = o.tint || 'mustard';
  b.at(place(o), () => {
    for (const s of [-1, 1]) {
      const x = s * (S / 2);
      if (o.rails) {
        strut(b, 'steel', [x, 0.03, -o.rails / 2], [x, 0.03, o.rails / 2], { w: 0.11, t: 0.06, seg: 2.4, caps: true });
        strut(b, 'iron', [x, 0.004, -o.rails / 2], [x, 0.004, o.rails / 2], { w: 0.34, t: 0.012, seg: 2.4, tint: 'ink' });
      }
      b.box('enamel', { at: [x, 0.26, 0], size: [0.5, 0.5, 4.4], tint, bevel: 0.05 });
      sign(b, '', { at: [x + s * 0.252, 0.34, 0], ry: (s * Math.PI) / 2, h: 0.32, w: 3.4, style: 'hazard' });
      for (const z of [-1.7, 1.7])
        b.at({ x, y: 0.24, z, rz: Math.PI / 2 }, () =>
          b.lathe('steel', {
            at: [0, -0.1, 0],
            profile: pairs([0, 0, 0.26, 0, 0.26, 0.03, 0.21, 0.05, 0.21, 0.15, 0.26, 0.17, 0.26, 0.2, 0, 0.2]),
            seg: 16,
          }),
        );
      for (const z of [-1, 1]) post(b, 'enamel', [x, 0.7, z * 1.9], [x, h - 0.2, z * 0.62], { w: 0.3, t: 0.26, tint, seg: 2 });
      strut(b, 'enamel', [x, h * 0.45, -1.42], [x, h * 0.45, 1.42], { w: 0.16, t: 0.14, up: [1, 0, 0], tint });
      for (const z of [-1, 1]) {
        b.wall({ at: [x, 0, z * 1.8], size: [0.5, h * 0.5, 0.5], noBake: true });
        strut(b, 'enamel', [x, h - 0.4, z * 0.7], [x - s * 1.7, h - 0.1, z * 0.75], { w: 0.14, t: 0.12, tint });
      }
      b.wall({ at: [x, 0, 0], size: [0.5, 0.76, 4.4] });
    }
    for (const z of [-0.75, 0.75]) {
      ibeam(b, [-S / 2 - 0.8, h + 0.2, z], [S / 2 + 0.8, h + 0.2, z], { d: 0.72, w: 0.3, tint, caps: true, seg: 2.4 });
      strut(b, 'steel', [-S / 2 - 0.7, h + 0.585, z], [S / 2 + 0.7, h + 0.585, z], { w: 0.09, t: 0.05, seg: 4 });
      b.wall({ at: [0, h - 0.16, z], size: [S + 1.6, 0.72, 0.3], noNav: true });
    }
    for (const x of [-S / 2 - 0.7, S / 2 + 0.7]) b.box('enamel', { at: [x, h + 0.02, 0], size: [0.24, 0.4, 1.3], tint, bevel: 0.03 });
    if (o.text !== false)
      for (const s of [-1, 1])
        sign(b, o.text || 'TWENTY TONS OR ONE PIANO', {
          at: [0, h + 0.02, s * 0.774],
          ry: s > 0 ? 0 : Math.PI,
          h: 0.36,
          w: 5.4,
          style: 'paint',
          fg: '#231a10',
        });
  });
}
/** Model. Crane trolley: rides two rails 1.5 m apart (z = ±0.75) along x. Origin = top of the rails; the rope drum hangs between them. Add
 * craneHook(b, { at: [0, -0.4, 0], drop }). */
export function craneTrolley(b, o = {}) {
  const tint = o.tint || 'oxide';
  for (const z of [-0.75, 0.75])
    for (const x of [-0.6, 0.6])
      b.at({ x, y: 0.15, z, rx: Math.PI / 2 }, () =>
        b.lathe('steel', { at: [0, -0.05, 0], profile: pairs([0, 0, 0.18, 0, 0.18, 0.02, 0.15, 0.03, 0.15, 0.1, 0, 0.1]), seg: 14 }),
      );
  for (const z of [-0.68, 0.68]) b.box('enamel', { at: [0, 0.12, z * 0.88], size: [1.7, 0.26, 0.1], tint, bevel: 0.02 });
  for (const x of [-0.8, 0.8]) b.box('enamel', { at: [x, 0.12, 0], size: [0.12, 0.26, 1.3], tint, bevel: 0.02 });
  b.at({ y: 0.12, rx: Math.PI / 2 }, () => {
    b.lathe('iron', {
      at: [0, -0.42, 0],
      tint: 'soot',
      seg: 18,
      profile: pairs([0, 0, 0.3, 0, 0.3, 0.04, 0.2, 0.05, 0.2, 0.79, 0.3, 0.8, 0.3, 0.84, 0, 0.84]),
    });
    for (let i = 0; i < 9; i++) b.torus('steel', { at: [0, -0.32 + i * 0.08, 0], R: 0.205, r: 0.03, seg: 14, tubeSeg: 5 });
  });
  b.box('enamel', { at: [0.42, 0.36, 0.1], size: [0.52, 0.42, 0.8], tint: 'cream', bevel: 0.05 });
  b.box('glowing', { at: [0.42, 0.79, 0.1], size: [0.12, 0.08, 0.12], tint: 0xffa030, power: 5, bevel: 0.02 });
  for (const z of [-0.2, 0.3]) b.box('iron', { at: [0.42, 0.4, z], size: [0.54, 0.3, 0.03], tint: 'soot', bevel: 0.006 });
}
