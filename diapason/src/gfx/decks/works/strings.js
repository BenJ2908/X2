// THE STRING HALL. Glazed brick, riveted oxide iron, and cables as thick as oaks that come out of a pit and leave through the roof.
import { STYLES, face, rail, sign, floorSign, gauge, beacon } from '../../kit.js';
import { TAU, makeRng } from '../../../core/util.js';
import { bolts, chain, curvedSign, floorWithHoles, gear, ibeam, isModel, lane, mat, pairs, post, rect, ringPts, rivets, rope, section, spaced, strut, trios, wear } from './common.js'; // prettier-ignore
import { place, platedColumn, girder, guard, flywheel, runsOf } from './ironwork.js';
import { highbay, haloRing } from './lamps.js';

const LAMP = 0xffcb8c;

// ---- style ------------------------------------------------------------------------------------------------------
/** Room options read by this style: bay (5.8), holes [[x0,z0,x1,z1], …] cut in the floor, dado / tint (brick colours), levels [5, 10] (heights of the iron
 *  courses on tall walls), lights (false: no arched windows), glass ({ e: 0xbfd8c6 }: colour of the arched lights by side), lamp (power), lampY, girders (false), field (floor tint) */
STYLES.strings = {
  surf: 'stone',
  floor(b, r) {
    const { x, z, y } = r;
    const m = Math.min(0.9, r.w * 0.12);
    const inner = [x[0] + m, z[0] + m, x[1] - m, z[1] - m];
    floorWithHoles(b, 'plate', inner, r.holes || [], y, { tint: r.field || 0x9a917e, gloss: 0.72, seg: 1, solid: false });
    const edge = [
      [x[0], z[0], x[1], z[0] + m],
      [x[0], z[1] - m, x[1], z[1]],
      [x[0], z[0] + m, x[0] + m, z[1] - m],
      [x[1] - m, z[0] + m, x[1], z[1] - m],
    ];
    for (const e of edge) floorWithHoles(b, 'tread', e, r.holes || [], y, { seg: 1, solid: false });
    for (const s of [0, 1]) {
      b.box('brass', { at: [x[s] + (s ? -m : m), y - 0.02, (z[0] + z[1]) / 2], size: [0.04, 0.025, r.d - m * 2], bevel: 0.003 });
      b.box('brass', { at: [(x[0] + x[1]) / 2, y - 0.02, z[s] + (s ? -m : m)], size: [r.w - m * 2, 0.025, 0.04], bevel: 0.003 });
    }
    for (const q of floorWithHoles({ quad() {}, wall() {} }, '', [x[0] - 0.35, z[0] - 0.35, x[1] + 0.35, z[1] + 0.35], r.holes || [], y, { solid: false }))
      b.wall({ at: [(q[0] + q[2]) / 2, y - 0.4, (q[1] + q[3]) / 2], size: [q[2] - q[0], 0.4, q[3] - q[1]], surf: 'metal' });
  },
  wall(b, w, { rng, room }) {
    const H = w.h;
    const tall = H > 8;
    const D = tall ? 1.72 : 1.3;
    const lo = room.dado || 'bottle';
    const up = room.tint || 0xe2cfa6;
    const levels = tall ? room.levels || [5, 10] : [];
    const band = 0.166;
    for (const s of w.segs) {
      const lay = (y0, y1, tint, gloss) => {
        const a = Math.max(s.y0, y0);
        const c = Math.min(s.y1, y1);
        if (c - a > 0.01) face(b, 'brick', s.x0, s.x1, a, c, { tint, gloss, seg: a > 12 ? 2.2 : 1.2 });
      };
      lay(0, D, lo);
      lay(D, D + band, 'rust');
      lay(D + band, H, up);
    }
    rail(b, 'iron', w, 0, pairs([0.08, 0, 0.08, 0.2, 0.04, 0.26, 0, 0.26]), { tint: 'ink' });
    rail(b, 'enamel', w, D + band, pairs([0, 0, 0.05, 0.01, 0.07, 0.05, 0.05, 0.09, 0, 0.11]), { tint: 'cream', crease: 1 });
    const bay = room.bay || (tall ? 5.8 : 3.6);
    const cw = tall ? 0.52 : 0.26;
    for (const s of w.full) {
      const L = s.x1 - s.x0;
      const n = Math.max(1, Math.round(L / bay));
      for (let i = 0; i <= n; i++) {
        const x = s.x0 + (L * i) / n;
        if ((i === 0 && s.x0 > 0.01) || (i === n && s.x1 < w.len - 0.01)) continue;
        const px = Math.min(w.len - cw * 0.8, Math.max(cw * 0.8, x));
        if (tall) platedColumn(b, { at: [px, 0, 0.18], h: H - 0.02, w: cw, d: 0.36, back: false, rivetTo: 3.2, pitch: 0.42 });
        else pilaster(b, px, H);
      }
      for (let i = 0; i < n; i++) {
        const c = s.x0 + (L * (i + 0.5)) / n;
        const bw = L / n;
        if (tall && H > 14 && room.lights !== false && bw > 3.6) {
          const y0 = Math.max(...levels, 8) + 1.7;
          archLight(b, { at: [c, y0, 0], w: Math.min(3, bw - 2.2), h: Math.min(8, H - y0 - 2.6), seed: rng(), color: room.glass?.[w.side] });
        }
        if (bw < 2.2) continue;
        const k = rng();
        if (k < 0.26) windMain(b, c, D + band + 0.1, tall ? levels[0] - 0.4 : H - 0.2, rng);
        else if (k < 0.42) gaugeBoard(b, c, D + band + 0.32, rng);
        else if (k < 0.56 && tall) sign(b, rng.pick(MOTTOES), { at: [c, 2.55, 0.012], h: 0.62, w: 1.7, style: 'plate' });
        if (rng.chance(0.4)) wear(b, 'hands', { at: [c + rng.range(-0.8, 0.8), 1.02, 0.002], w: 1.3, h: 0.5, v: rng.int(0, 1) });
        if (rng.chance(0.5)) wear(b, 'runs', { at: [c + rng.range(-1.2, 1.2), D + 0.6 + rng(), 0.002], w: 0.5, h: 1.1, v: rng.int(0, 2) });
      }
    }
    for (const y of levels) {
      rail(b, 'enamel', w, y - 0.42, pairs([0, 0, 0.17, 0, 0.17, 0.04, 0.05, 0.04, 0.05, 0.3, 0.17, 0.3, 0.17, 0.34, 0, 0.34]), { tint: 'oxide', crease: 0.2, gap: 0.02, seg: 3 }); // prettier-ignore
    }
    if (tall) rail(b, 'enamel', w, H - 0.7, pairs([0, 0, 0.12, 0, 0.12, 0.1, 0.24, 0.24, 0.24, 0.34, 0.4, 0.5, 0.4, 0.7]), { tint: 'oxide', crease: 0.2, gap: 0.02, seg: 4 });
    else rail(b, 'enamel', w, H - 0.3, pairs([0, 0, 0.14, 0, 0.14, 0.05, 0.05, 0.05, 0.05, 0.3]), { tint: 'oxide', crease: 0.2, gap: 0.02 });
  },
  ceiling(b, r) {
    const { x, z } = r;
    const y = r.y + r.h;
    const tall = r.h > 8;
    b.quad('plate', { tint: tall ? 'slate' : 'bone', p: trios([x[0], y, z[0], x[1], y, z[0], x[1], y, z[1], x[0], y, z[1]]), seg: tall ? 2.4 : 1.3 });
    b.wall({ at: [(x[0] + x[1]) / 2, y, (z[0] + z[1]) / 2], size: [r.w + 0.7, 0.3, r.d + 0.7], noNav: true });
    const alongZ = r.d >= r.w;
    const L = alongZ ? r.d : r.w;
    const W = alongZ ? r.w : r.d;
    const n = Math.max(1, Math.round(L / (r.bay || (tall ? 5.8 : 3.6))));
    b.at({ x: alongZ ? (x[0] + x[1]) / 2 : x[0], y, z: alongZ ? z[0] : (z[0] + z[1]) / 2, ry: alongZ ? -Math.PI / 2 : 0 }, () => {
      if (r.girders !== false)
        for (let i = 0; i <= n; i++) {
          const q = Math.min(L - 0.2, Math.max(0.2, (L * i) / n));
          if (tall) girder(b, [q, -1.72, -W / 2 + 0.3], [q, -1.72, W / 2 - 0.3], { h: 1.7, w: 0.4, pitch: 2.1, seg: 3.4, single: true, solid: false });
          else ibeam(b, [q, -0.13, -W / 2], [q, -0.13, W / 2], { d: 0.26, w: 0.14 });
        }
      if (tall)
        for (const s of [-0.36, -0.12, 0.12, 0.36]) ibeam(b, [0, -0.14, W * s], [L, -0.14, W * s], { d: 0.28, w: 0.16, seg: 4.4, tint: 'rust' });
    });
  },
  lamps(b, r, { rng }) {
    const alongZ = r.d >= r.w;
    const L = alongZ ? r.d : r.w;
    const W = alongZ ? r.w : r.d;
    const tall = r.h > 8;
    const n = Math.max(1, Math.round(L / (r.bay || (tall ? 5.8 : 3.6))));
    const y = r.lampY || Math.min(r.h - (tall ? 1.7 : 0.75), 7.6);
    const cx = (r.x[0] + r.x[1]) / 2;
    const cz = (r.z[0] + r.z[1]) / 2;
    for (let i = 0; i < n; i += tall ? 1 : 2) {
      const t = (L * (i + (tall ? 0 : 0.5))) / n + (tall ? L / n / 2 : 0);
      for (const s of W > 9 ? [-0.32, 0.32] : [0]) {
        const px = alongZ ? cx + W * s : r.x[0] + t;
        const pz = alongZ ? r.z[0] + t : cz + W * s;
        highbay(b, { at: [px, r.y + y, pz], seg: tall ? 12 : 0, drop: r.h - y - (tall ? 0.2 : 0), r: tall ? 0.46 : 0.28, color: LAMP, power: r.lamp ?? (tall ? 30 : 7), range: tall ? 17 : 9, angle: tall ? 1.05 : 1.35, spill: tall ? 0.16 : 0.25, flicker: rng.chance(0.05) ? 0.4 : 0 }); // prettier-ignore
      }
      if (i % 3 === 1) {
        const px = alongZ ? r.x[0] + 0.5 : r.x[0] + t;
        const pz = alongZ ? r.z[0] + t : r.z[0] + 0.5;
        beacon(b, { at: [px, r.y + Math.min(4.2, r.h - 0.3), pz], up: tall, power: 12, range: 15 });
      }
    }
  },
};
const MOTTOES = [
  'STRINGS FIRST\nTEA SECOND',
  'DO NOT LEAN\nON THE A',
  'IF IT HUMS\nLET IT',
  'WASH HANDS\nAFTER ROSIN',
  'NOBODY WHISTLES\nIN HERE',
];
function pilaster(b, x, h) {
  b.box('enamel', { at: [x, 0, 0.06], size: [0.2, h, 0.12], tint: 'oxide', bevel: 0.016, skip: 'z- y-' });
  b.box('iron', { at: [x, 0, 0.08], size: [0.28, 0.32, 0.17], tint: 'ink', bevel: 0.016, skip: 'z- y-' });
  rivets(b, spaced([x, 0.5, 0.12], [x, h - 0.4, 0.12], 0.34), [0, 0, 1], { tint: 'oxide' });
}
/** Three wind mains climbing a wall. */
function windMain(b, x, y0, y1, rng) {
  const t = ['celadon', 'oxide', null];
  for (let i = 0; i < 3; i++) {
    const r = [0.085, 0.055, 0.04][i];
    const px = x + [-0.17, 0.03, 0.17][i];
    b.tube(i === 2 ? 'brass' : 'enamel', { path: trios([px, y0, -0.2, px, y0, 0.16, px, y1, 0.16]), r, tint: t[i], bend: 0.15, radial: i ? 6 : 8, seg: 2.2 });
    b.lathe(i === 2 ? 'brass' : 'iron', { at: [px, y0, 0.0], rot: [Math.PI / 2, 0, 0], tint: i === 2 ? null : 'soot', profile: pairs([r * 1.7, 0, r * 1.7, 0.03, r * 1.05, 0.04]), seg: 8 }); // prettier-ignore
  }
  for (let y = y0 + 0.7; y < y1 - 0.2; y += 1.5) {
    strut(b, 'iron', [x - 0.3, y, 0.255], [x + 0.26, y, 0.255], { w: 0.05, t: 0.016, up: [0, 0, 1], tint: 'soot', caps: true });
    for (const e of [-0.3, 0.26]) strut(b, 'iron', [x + e, y, 0], [x + e, y, 0.26], { w: 0.016, t: 0.05, tint: 'soot' });
  }
  if (rng.chance(0.6)) flywheel(b, { at: [x - 0.17, y0 + 0.42, 0.3], r: 0.15, spokes: 3, rim: 0.016 });
}
function gaugeBoard(b, x, y, rng) {
  b.box('walnut', { at: [x, y, 0.016], size: [1.02, 0.52, 0.04], bevel: 0.014, skip: 'z-' });
  for (const s of [-1, 1]) gauge(b, { at: [x + s * 0.25, y + 0.29, 0.036], r: 0.155, seed: rng() * 90 });
  sign(b, rng.pick(['UPPER WIND · LOWER WIND', 'PULL · PUSH', 'NOW · WHAT IT SHOULD BE', 'GOOD · LESS GOOD']), { at: [x, y + 0.03, 0.037], h: 0.07, w: 0.62, style: 'small' }); // prettier-ignore
}

/** Tall arched light: milk glass with a lamp room behind it. In a wall frame. at = bottom centre. o: w, h, power (1 = usual), color, seed, near (bevels, for one at eye level) */
export function archLight(b, o) {
  const { w, h } = o;
  const r = w / 2;
  const ys = h - r;
  const rng = makeRng(Math.floor((o.seed ?? 0.5) * 9999) + 3);
  const c = o.color || 0xffd296;
  b.at(place(o), () => {
    const half = (y) => (y <= ys ? r : Math.sqrt(Math.max(0, r * r - (y - ys) ** 2)));
    const lines = [];
    const n0 = Math.max(2, Math.round(ys / 0.95));
    for (let i = 0; i <= n0; i++) lines.push([(ys * i) / n0, r]);
    const n1 = b.detail ? 6 : 4;
    for (let i = 1; i <= n1; i++) lines.push([ys + r * Math.sin((i * Math.PI) / 2 / n1), Math.max(0.02, r * Math.cos((i * Math.PI) / 2 / n1))]);
    let pw = 1;
    for (let i = 1; i < lines.length; i++) {
      const [y0, a] = lines[i - 1];
      const [y1, e] = lines[i];
      if (i <= n0 + 1) pw = rng.range(0.78, 1.1);
      b.glow('quad', { p: trios([-a, y0, 0.02, a, y0, 0.02, e, y1, 0.02, -e, y1, 0.02]), tint: c, power: (o.glow || 1.15) * pw, nu: 1, nv: 1 });
    }
    // surround: brick on edge, standing out from the wall
    const n = o.near ? 12 : 8;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = Math.PI - (Math.PI * i) / n;
      pts.push([Math.cos(t) * (r + 0.26), ys + Math.sin(t) * (r + 0.26)]);
    }
    pts.push([r + 0.26, -0.02], [r, -0.02]);
    for (let i = n; i >= 0; i--) {
      const t = Math.PI - (Math.PI * i) / n;
      pts.push([Math.cos(t) * r, ys + Math.sin(t) * r]);
    }
    pts.push([-r, -0.02], [-r - 0.26, -0.02]);
    b.extrude('brick', { shape: pts.reverse(), d: 0.16, tint: 'bottle', bevel: o.near ? 0.02 : 0, back: false });
    b.box('enamel', { at: [0, -0.16, 0.13], size: [w + 0.8, 0.15, 0.27], tint: 'cream', bevel: o.near ? 0.03 : 0, skip: 'z-' });
    // glazing bars
    const bar = { w: 0.05, t: 0.05, up: [0, 0, 1], tint: 'soot' };
    const cols = Math.max(2, Math.round(w / 0.62));
    for (let i = 1; i < cols; i++) {
      const x = -r + (w * i) / cols;
      strut(b, 'iron', [x, 0, 0.05], [x, ys + Math.sqrt(Math.max(0, r * r - x * x)), 0.05], bar);
    }
    for (let y = 1.05; y < h - 0.3; y += 1.05) strut(b, 'iron', [-half(y), y, 0.052], [half(y), y, 0.052], bar);
    if (o.light !== false)
      b.light({ type: 'rect', at: [0, h * 0.45, 0.3], dir: [0, -0.25, 1], u: [1, 0, 0], w: w * 0.8, h: h * 0.7, color: c, power: 13 * (o.power ?? 1), range: 18, clear: 0.6 });
  });
}

// ---- the strings ----------------------------------------------------------------------------------------------------
/** A tension string: twisted cable from the pit to the roof, with its number, bands and roof collar.
 *  o: at (where it crosses the floor), r (0.075 to 0.55), up (to the ceiling), down (into the pit), n (its number), mark (tint of the painted strand),
 *     collar (true), halo (light power through the roof, 26), face (yaw the number plate looks toward), solid */
export function string(b, o) {
  const r = o.r || 0.3;
  const up = o.up ?? 24;
  const down = o.down ?? 24;
  const strands = r > 0.4 ? 8 : r > 0.13 ? 7 : 6;
  const pitch = Math.max(4.4, r * 14);
  b.at(place(o), () => {
    // three lengths of the same twist: fine by the walkways, coarser up in the roof and down in the dark
    const piece = (y0, y1, per, seg, step) =>
      y1 - y0 > 0.01 && rope(b, [0, y0, 0], [0, y1, 0], { r, strands, pitch, mark: o.mark ?? 'oxide', tint: o.tint, per, seg, step, phase: (((y0 + 100) / pitch) % 1) * TAU });
    const lo = -Math.min(down, 3.4);
    const hi = up > 13 ? up * 0.42 + 0.06 : up + 0.3;
    const thin = r < 0.18;
    piece(lo, hi, b.detail && r > 0.36 ? 4 : 3, thin ? 0.85 : 0.62, 1.6);
    piece(hi, up + 0.3, 2, thin ? 1.2 : 0.95, 2.4);
    piece(-down, lo, 2, 1.3, 2.8);
    // bands: brass at the working height, then every so often
    const band = (y, h, k = 1.06) =>
      b.lathe('brass', { at: [0, y, 0], profile: pairs([r * k, 0, r * k + 0.018, 0.012, r * k + 0.018, h * 0.34, r * k + 0.034, h * 0.42, r * k + 0.034, h * 0.58, r * k + 0.018, h * 0.66, r * k + 0.018, h - 0.012, r * k, h]), seg: Math.round(12 + r * 18) }); // prettier-ignore
    if (o.n !== undefined) {
      const h = Math.max(0.24, r * 0.8);
      band(2.05, h);
      const s = Math.max(0.22, r * 0.72);
      b.at({ y: 2.05 + h / 2 - s / 2, ry: o.face || 0 }, () => {
        b.box('enamel', { at: [0, -0.03, r * 1.06 + 0.03], size: [s * 1.25, s + 0.06, 0.05], tint: 'cream', bevel: 0.012 });
        sign(b, String(o.n), { at: [0, 0, r * 1.06 + 0.055], w: s * 1.05, h: s, style: 'small', bg: '#1f4a3f', fg: '#ece2c9' });
      });
    }
    for (let y = up * 0.42; y < up - 2; y += up * 0.24) {
      const h = Math.max(0.12, r * 0.45);
      b.lathe('brass', { at: [0, y, 0], profile: pairs([r * 1.05, 0, r * 1.06 + 0.03, h * 0.22, r * 1.06 + 0.03, h * 0.78, r * 1.05, h]), seg: Math.round(9 + r * 14), crease: 0.4 });
    }
    if (o.collar !== false) roofCollar(b, { at: [0, up, 0], r, halo: o.halo });
    if (o.solid !== false) b.wall({ at: [0, -Math.min(down, 3), 0], size: [r * 1.72, up + Math.min(down, 3), r * 1.72] });
  });
}
/** Cast collar where a string leaves through the roof, with light coming down round it. at = ceiling height. o: r, halo (power 26, 0 for none) */
export function roofCollar(b, o) {
  const r = o.r;
  const R = r * 1.25 + 0.16;
  b.at(place(o), () => {
    b.lathe('iron', { tint: 'soot', profile: pairs([R, -0.52, R + 0.1, -0.5, R + 0.13, -0.42, R + 0.13, -0.3, R + 0.2, -0.22, R + 0.56, -0.12, R + 0.6, -0.08, R + 0.6, 0]), seg: 16 }); // prettier-ignore
    b.lathe('iron', { tint: 'soot', profile: pairs([R, 0.4, R, -0.52]), seg: 12 });
    rivets(b, ringPts([0, -0.12, 0], R + 0.5, [0, -1, 0], 8), [0, -1, 0], { r: 0.05, h: 0.05, mat: 'steel' });
    haloRing(b, { at: [0, -0.28, 0], r: R - 0.13, w: 0.12, power: o.halo ?? 26, color: 0xffe0b0, glow: 7, light: o.halo !== 0 });
  });
}
/** Split guide ring with four rollers that steadies a string where it passes a floor or a bridge, on a beam spanning the pit.
 *  at = centre at floor height. o: r (string), span (beam length along local x), n (number painted on the beam) */
export function stringGuide(b, o) {
  const r = o.r;
  const R = r * 1.3 + 0.22;
  const span = o.span || 10;
  b.at(place(o), () => {
    for (const s of [-1, 1]) {
      const a = s * (R + 0.28);
      ibeam(b, [-span / 2, -0.3, a], [span / 2, -0.3, a], { d: 0.44, w: 0.24, tint: 'oxide' });
    }
    b.lathe('iron', { at: [0, -0.24, 0], tint: 'ink', profile: pairs([R, 0, R + 0.2, 0, R + 0.24, 0.05, R + 0.24, 0.2, R + 0.2, 0.25, R, 0.25, R, 0]), seg: 12, crease: 0.3 }); // prettier-ignore
    for (let i = 0; i < 4; i++)
      b.at({ ry: (i * Math.PI) / 2 + Math.PI / 4 }, () => {
        const k = 0.1 + r * 0.1;
        for (const s of [-1, 1]) b.box('iron', { at: [s * (r * 0.5 + 0.05), 0.0, r + k + 0.03], size: [0.05, 0.24, 0.24], tint: 'ink', bevel: 0, skip: 'y-' });
        b.at({ y: 0.15, z: r + k + 0.02, rz: Math.PI / 2 }, () =>
          b.lathe('brass', { at: [0, -r * 0.5, 0], profile: pairs([0, 0, k, 0.01, k * 0.8, r * 0.5, k, r - 0.01, 0, r]), seg: 8, crease: 1 }),
        );
      });
    for (const s of [-1, 1]) {
      strut(b, 'enamel', [s * (R + 0.1), -0.13, 0], [s * (R + 0.5), -0.13, 0], { w: R * 2 + 0.6, t: 0.03, tint: 'oxide', caps: true });
      if (o.n !== undefined) floorSign(b, String(o.n), { at: [s * (span / 2 - 0.9), -0.08, 0], h: 0.42, w: 0.6, ry: s > 0 ? Math.PI / 2 : -Math.PI / 2 });
    }
  });
}

// ---- pit ---------------------------------------------------------------------------------------------------------------
/** The pit. Rings of small lamps that crowd together as they go down, so it looks far deeper than it is.
 *  o: box [x0, z0, x1, z1], y (floor), depth (26), rail (true | list of gaps {side:'nesw', from, to}), tint, pipes, kerb, lamp (power 3.4), sign */
export function pit(b, o) {
  const [x0, z0, x1, z1] = o.box;
  const y = o.y || 0;
  const depth = o.depth || 26;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const W = x1 - x0;
  const D = z1 - z0;
  const tint = o.tint || 'bottle';
  // ring heights: each gap a little shorter than the last
  const ys = [];
  let g = 3.4;
  for (let v = 1.7; v < depth - 0.6; v += g, g = Math.max(1.05, g * 0.88)) ys.push(v);
  // the four walls, each in its own frame: x along, +z into the pit
  const walls = [
    [x0, z0, 0, W],
    [x1, z0, -Math.PI / 2, D],
    [x1, z1, Math.PI, W],
    [x0, z1, Math.PI / 2, D],
  ];
  const gaps = Array.isArray(o.rail) ? o.rail : [];
  // the same openings, measured along each wall's own frame
  const kerbGaps = (wi, len) => {
    const [sd, from, back] = [['n', x0], ['e', z0], ['s', x0, 1], ['w', z0, 1]][wi]; // prettier-ignore
    return gaps.filter((k) => k.side === sd).map((k) => (back ? [len - (k.to - from), len - (k.from - from)] : [k.from - from, k.to - from]));
  };
  walls.forEach(([wx, wz, ry, len], wi) =>
    b.at({ x: wx, y, z: wz, ry }, () => {
      const cuts = [0, 3, 8, 15, depth].filter((v) => v <= depth);
      for (let i = 0; i < cuts.length - 1; i++)
        face(b, 'brick', 0, len, -cuts[i + 1], -cuts[i], { tint, gloss: 1 + i * 0.12, seg: [1.2, 1.5, 2.2, 3][i] || 3 });
      rail(b, 'enamel', { segs: [{ x0: 0, x1: len, y0: 0 }], cuts: [], len }, -0.62, pairs([0, 0, 0.05, 0, 0.05, 0.16, 0, 0.16]), { tint: 'cream', crease: 0.3 });
      ys.forEach((v, i) => {
        const k = Math.pow(0.86, i);
        const d = 0.32 * (0.6 + 0.4 * k);
        if (i < 2) ibeam(b, [0, -v - 0.1, 0.1], [len, -v - 0.1, 0.1], { d, w: 0.22, seg: 2.4, tint: 'oxide' });
        else section(b, 'enamel', [0, -v - 0.1, 0.1], [len, -v - 0.1, 0.1], rect(0.22, d), { seg: 4.4, tint: i > 4 ? 'rust' : 'oxide', skip: [0] });
        const n = Math.max(2, Math.round(len / 3));
        for (let j = 0; j < n; j++) {
          const x = (len * (j + 0.5)) / n;
          const q = 0.085 * (0.55 + 0.45 * k);
          const w = { tint: LAMP, power: 5 * (0.45 + 0.55 * k) };
          if (i < 1) b.glow('sphere', { ...w, at: [x, -v - 0.42, 0.2], r: q, seg: 6, rings: 4 });
          else b.glow('quad', { ...w, p: trios([x - q, -v - 0.42, 0.3, x + q, -v - 0.42, 0.3, x + q, -v - 0.42 + q * 1.5, 0.3 - q * 1.5, x - q, -v - 0.42 + q * 1.5, 0.3 - q * 1.5]), nu: 1, nv: 1 }); // a glint, tipped up at whoever looks in
          if (i < 4 && j % 3 === (i + wi) % 3) b.light({ at: [x, -v - 0.45, 0.5], color: LAMP, power: (o.lamp ?? 3) * k, range: 7, size: 0.2, clear: 0.6 });
        }
      });
      if (o.kerb !== false)
        for (const [a, c] of runsOf(-0.15, len + 0.15, kerbGaps(wi, len))) {
          b.box('iron', { at: [(a + c) / 2, -0.24, -0.02], size: [c - a, 0.33, 0.34], tint: 'ink', bevel: 0.03, skip: 'y-' });
          b.box('brass', { at: [(a + c) / 2, 0.088, -0.02], size: [c - a - 0.1, 0.012, 0.07], bevel: 0.004 });
        }
    }),
  );
  // mains dropping away in two corners, and beams across at two depths
  if (o.pipes !== false)
    for (const [sx, sz, list] of [
      [x0, z0, [0.26, 0.15, 0.09]],
      [x1, z1, [0.22, 0.12, 0.12]],
    ])
      list.forEach((r, i) => {
        const px = sx + (sx === x0 ? 1 : -1) * (0.4 + i * 0.52);
        const pz = sz + (sz === z0 ? 1 : -1) * 0.46;
        b.tube(i === 1 ? 'brass' : 'enamel', { path: [[px, y - 0.7, sz - (sz === z0 ? 0.1 : -0.1)], [px, y - 0.7, pz], [px, y - depth, pz]], r, tint: i ? 'oxide' : 'celadon', bend: 0.3, seg: 2.4 }); // prettier-ignore
      });
  b.quad('iron', { tint: 'ink', p: trios([x0, y - depth, z1, x1, y - depth, z1, x1, y - depth, z0, x0, y - depth, z0]), seg: 4 });
  // colliders: the lining, a kerb you can stand beside, nothing underfoot
  for (const [px, pz, w, d] of [
    [cx, z0 - 0.2, W + 0.8, 0.4],
    [cx, z1 + 0.2, W + 0.8, 0.4],
    [x0 - 0.2, cz, 0.4, D],
    [x1 + 0.2, cz, 0.4, D],
  ])
    b.wall({ at: [px, y - depth, pz], size: [w, depth - 0.42, d], noNav: true });
  if (o.rail !== false) {
    const m = 0.3;
    const side = (sd, a, c, f) => {
      const cut = gaps.filter((k) => k.side === sd).map((k) => [k.from, k.to]);
      for (const [p, q] of runsOf(a, c, cut)) guard(b, f(p, q), y, o.guard);
    };
    side('n', x0 - m, x1 + m, (p, q) => [[p, z0 - m], [q, z0 - m]]); // prettier-ignore
    side('s', x0 - m, x1 + m, (p, q) => [[p, z1 + m], [q, z1 + m]]); // prettier-ignore
    side('w', z0 - m, z1 + m, (p, q) => [[x0 - m, p], [x0 - m, q]]); // prettier-ignore
    side('e', z0 - m, z1 + m, (p, q) => [[x1 + m, p], [x1 + m, q]]); // prettier-ignore
  }
}

// ---- capstan ------------------------------------------------------------------------------------------------------------
/** Both. The turning part of a capstan: ratchet, drum, cable turns, head with bar sockets. Origin on its axis at floor height. o: bars (2), tint */
export function capstanHead(b, o = {}) {
  const tint = o.tint || 'oxide';
  const seg = b.detail ? 30 : 22;
  gear(b, 'steel', { at: [0, 0.22, 0], r: 1.72, n: 26, h: 0.17, teeth: 'ratchet', depth: 0.15, bevel: 0.016, back: false });
  b.lathe('enamel', { at: [0, 0.39, 0], tint, seg, crease: 0.6, profile: pairs([1.42, 0, 1.42, 0.08, 1.3, 0.14, 0.92, 0.4, 0.86, 0.62, 0.92, 0.86, 1.18, 1.06, 1.24, 1.1]) }); // prettier-ignore
  const ribs = b.detail ? 8 : 6;
  for (let i = 0; i < ribs; i++)
    b.at({ ry: (TAU * i) / ribs }, () =>
      b.extrude('enamel', { tint, at: [0, 0.39, -0.06], shape: pairs([0.8, 0.05, 1.4, 0.05, 1.36, 0.16, 1.06, 0.36, 0.98, 0.6, 1.04, 0.86, 1.22, 1.04, 0.8, 1.06]), d: 0.12, bevel: 0.02 }), // prettier-ignore
    );
  for (let i = 0; i < 4; i++) b.torus(mat(b, 'strand'), { at: [0, 0.88 + i * 0.105, 0], R: 1.05 + Math.abs(i - 1.5) * 0.02, r: 0.056, seg: Math.round(seg * 0.8), tubeSeg: 5 });
  b.lathe('iron', { at: [0, 1.48, 0], tint: 'ink', seg, crease: 0.5, profile: pairs([1.2, 0, 1.36, 0.05, 1.36, 0.34, 1.26, 0.42, 0.9, 0.44]) });
  b.lathe('brass', { at: [0, 1.9, 0], seg, crease: 0.8, profile: pairs([0.94, 0, 0.94, 0.04, 0.8, 0.1, 0.42, 0.17, 0.2, 0.19, 0.2, 0.25, 0.1, 0.29, 0, 0.29]) }); // prettier-ignore
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = (TAU * i) / n;
    b.at({ ry: a }, () => {
      for (const [dx, dy, sx, sy] of [
        [0, 0.075, 0.2, 0.03],
        [0, 0.225, 0.2, 0.03],
        [-0.085, 0.15, 0.03, 0.13],
        [0.085, 0.15, 0.03, 0.13],
      ])
        b.box('brass', { at: [dx, 1.48 + dy - sy / 2 + 0.045, 1.365], size: [sx, sy, 0.035], bevel: 0.008, skip: 'z-' });
      b.box('iron', { at: [0, 1.61, 1.352], size: [0.13, 0.12, 0.02], tint: 'ink', bevel: 0, skip: 'z- y- x- x+ y+' });
    });
  }
  for (const i of (o.bars === 0 ? [] : [1, 6]).slice(0, o.bars ?? 2))
    b.at({ ry: (TAU * i) / n }, () => {
      b.at({ y: 1.67, z: 1.36, rx: Math.PI / 2 }, () => {
        b.lathe('walnut', { profile: pairs([0.05, -0.1, 0.052, 0.1, 0.044, 1.0, 0.036, 1.5, 0.04, 1.56]), seg: 10, vseg: 9 });
        b.lathe('brass', { profile: pairs([0.044, 1.5, 0.05, 1.52, 0.05, 1.62, 0.03, 1.66, 0, 1.66]), seg: 10 });
      });
    });
}
/** Capstan as big as a car: bed, ratchet, pawl, drum, brass plate. Turns one string; its line goes to a sheave at the pit edge (local +x).
 *  o: at, ry, n (string number), head (false leaves the turning part out, for a Mover built with capstanHead), line (metres to the sheave, 2.9; 0 none), tint */
export function capstan(b, o) {
  b.at(place(o), () => {
    b.lathe('iron', { tint: 'soot', seg: b.detail ? 28 : 18, crease: 0.4, profile: pairs([2.12, 0, 2.12, 0.1, 2.04, 0.16, 1.82, 0.18, 1.5, 0.2, 0, 0.2]) });
    bolts(b, ringPts([0, 0.16, 0], 1.95, [0, 1, 0], 12, 0.13), [0, 1, 0], { r: 0.045 });
    if (o.head !== false) capstanHead(b, { tint: o.tint, bars: o.bars });
    // pawl, on its own pedestal, engaged
    b.at({ ry: 0.62 }, () => {
      b.box('iron', { at: [0, 0.14, 2.02], size: [0.5, 0.3, 0.34], tint: 'ink', bevel: 0.04, skip: 'y-' });
      b.extrude('steel', { at: [0.08, 0.3, 2.02], rot: [-Math.PI / 2, 0, 0.1], shape: pairs([-0.12, -0.1, 0.1, -0.1, 0.16, 0.02, 0.1, 0.13, -0.3, 0.34, -0.42, 0.4, -0.46, 0.33, -0.18, 0.1]), d: 0.1, bevel: 0.014 }); // prettier-ignore
      b.lathe('brass', { at: [0.08, 0.38, 2.03], profile: pairs([0.07, 0, 0.07, 0.05, 0.05, 0.07, 0, 0.07]), seg: 10 });
      b.tube('steel', { path: trios([0.1, 0.46, 2.03, 0.16, 0.62, 2.16, 0.24, 0.98, 2.3]), r: 0.018, radial: 6 });
      b.sphere('leather', { at: [0.24, 0.94, 2.3], r: 0.045, tint: 'oxblood', seg: 8, rings: 5 });
    });
    // maker's plate on a little lectern, facing the person turning
    b.at({ ry: -0.5, z: 0 }, () => {
      post(b, 'iron', [0, 0.1, 2.06], [0, 0.98, 2.06], { w: 0.07, t: 0.07, tint: 'ink' });
      b.at({ y: 1.0, z: 2.08, rx: -0.7 }, () => {
        b.box('brass', { at: [0, -0.16, 0], size: [0.62, 0.36, 0.025], bevel: 0.008 });
        sign(b, `STRING ${o.n ?? 4}\nHAUL GENTLY`, { at: [0, -0.14, 0.0135], w: 0.56, h: 0.31, style: 'small', bg: '#c79a45', fg: '#231a10' });
      });
    });
    const line = o.line ?? 2.9;
    if (line) {
      rope(b, [0.2, 1.05, -1.06], [line, 0.62, -0.42], { r: 0.05, strands: 6, pitch: 1.4, seg: 0.8, fine: false });
      sheave(b, { at: [line + 0.02, 0.44, -0.2], ry: 0, r: 0.3, stand: 0.44 });
    }
    if (o.solid !== false) {
      b.wall({ size: [2.9, 1.9, 2.9], noNav: true, noBake: true });
      b.wall({ size: [2.9, 1.9, 2.9], ry: Math.PI / 4, noBake: true });
      b.wall({ size: [3.8, 0.42, 3.0], noNav: true, noBake: true });
      b.wall({ size: [3.0, 0.42, 3.8], noNav: true, noBake: true });
      b.wall({ size: [1.25, 1.75, 1.25], ghost: true });
      b.wall({ size: [2.6, 0.25, 2.6], ghost: true });
    }
  });
}
/** Grooved wheel in cheeks. at = axle centre. o: r (0.4), stand (height of a floor pedestal under it), hang (length of a strap above it), tint; axle along local z */
export function sheave(b, o) {
  const r = o.r || 0.4;
  const t = r * 0.34;
  const tint = o.tint || 'oxide';
  b.at(place(o), () => {
    b.at({ rx: Math.PI / 2 }, () => {
      b.lathe('steel', { profile: pairs([r * 0.3, -t * 0.4, r * 0.9, -t * 0.34, r, -t * 0.5, r, -t * 0.4, r * 0.8, -t * 0.12, r * 0.8, t * 0.12, r, t * 0.4, r, t * 0.5, r * 0.9, t * 0.34, r * 0.3, t * 0.4]), seg: b.detail ? 24 : 18, crease: 0.5 }); // prettier-ignore
      b.cyl('brass', { at: [0, -t * 1.05, 0], r: r * 0.16, h: t * 2.1, seg: 10 });
    });
    for (const s of [-1, 1]) {
      const z = s * t * 0.72;
      if (o.stand)
        b.extrude('iron', { at: [0, 0, z - 0.018], shape: pairs([-r * 0.8, -o.stand, r * 0.8, -o.stand, r * 0.3, r * 0.16, r * 0.14, r * 0.3, -r * 0.14, r * 0.3, -r * 0.3, r * 0.16]), d: 0.036, tint: 'ink', bevel: 0.008 }); // prettier-ignore
      else
        b.extrude('enamel', { at: [0, 0, z - 0.02], shape: pairs([-r * 0.2, -r * 0.36, r * 0.2, -r * 0.36, r * 0.42, 0, r * 0.26, r * 1.2, -r * 0.26, r * 1.2, -r * 0.42, 0]), d: 0.04, tint, bevel: 0.01 }); // prettier-ignore
    }
    if (o.stand) b.box('iron', { at: [0, -o.stand, 0], size: [r * 2, 0.05, t * 2.6], tint: 'ink', bevel: 0.012 });
    else {
      b.box('enamel', { at: [0, r * 1.02, 0], size: [r * 0.6, r * 0.3, t * 1.8], tint, bevel: 0.02 });
      if (o.hang) post(b, 'steel', [0, r * 1.3, 0], [0, r * 1.3 + o.hang, 0], { w: 0.05, t: 0.05 });
    }
  });
}

// ---- tuning stand ----------------------------------------------------------------------------------------------------------
/** Where a string is tuned: a round iron step, a walnut lectern with a scope and two dials, a brass ear trumpet pointed at the string.
 *  Stand at local +z, face -z. The string is at local z = -reach. o: at, ry, n, reach (1.9), wheel (true: a fixed hand wheel; false leaves room for toys.js Wheel) */
export function tuningStand(b, o) {
  const reach = o.reach || 1.9;
  b.at(place(o), () => {
    b.lathe('tread', { profile: pairs([1.12, 0, 1.12, 0.11, 1.08, 0.13, 0, 0.13]), seg: 26, crease: 0.4 });
    b.lathe('brass', { profile: pairs([1.13, 0.085, 1.15, 0.1, 1.15, 0.12, 1.1, 0.135]), seg: 26 });
    b.wall({ size: [1.9, 0.13, 1.9], surf: 'metal' });
    floorSign(b, 'STAND\nHERE', { at: [0, 0.13, 0.42], h: 0.4, w: 0.6 });
    b.at({ y: 0.13, z: -0.52 }, () => {
      b.lathe('iron', { tint: 'ink', profile: pairs([0.3, 0, 0.3, 0.05, 0.14, 0.1, 0.09, 0.18, 0.09, 0.72, 0.16, 0.8]), seg: 14 });
      b.at({ y: 0.8 }, () => {
        b.extrude('walnut', { at: [-0.5, 0, 0], ry: Math.PI / 2, shape: pairs([-0.3, 0, 0.24, 0, 0.24, 0.44, 0.14, 0.44, -0.3, 0.12]), d: 1, bevel: 0.02 });
        b.at({ y: 0.29, z: 0.085, rx: -Math.PI / 2 + 0.632 }, () => {
          b.box('brass', { at: [0, -0.15, 0.004], size: [0.46, 0.3, 0.02], bevel: 0.01 });
          b.screen({ at: [0, -0.13, 0.0155], size: [0.42, 0.26], kind: 6, param: 0.4, seed: (o.n || 1) * 7, tint: 0x9fe0c0, power: 1.8 });
          for (const s of [-1, 1]) gauge(b, { at: [s * 0.36, 0.0, 0.005], r: 0.082, seed: 9 + s + (o.n || 0) });
        });
        b.box('enamel', { at: [0, 0.44, -0.19], size: [0.5, 0.2, 0.05], tint: 'bottle', bevel: 0.01 });
        sign(b, `STRING ${o.n ?? 4}`, { at: [0, 0.465, -0.164], h: 0.15, w: 0.44, style: 'plate' });
        // the ear trumpet
        const m = reach - 0.72;
        b.tube('brass', { path: trios([0.38, 0.4, -0.06, 0.38, 0.86, -0.06, 0.3, 1.02, -0.3, 0.06, 0.92, -m * 0.62]), r: 0.034, bend: 0.16, radial: 9 });
        b.at({ x: 0.06, y: 0.92, z: -m * 0.62, rx: -Math.PI / 2 - 0.1, ry: 0.1 }, () => {
          b.lathe('brass', { profile: pairs([0.034, 0, 0.045, 0.08, 0.075, 0.2, 0.15, 0.32, 0.27, 0.4, 0.29, 0.405, 0.27, 0.396, 0.14, 0.31, 0.06, 0.2, 0.02, 0.05]), seg: 22, crease: 0.9 }); // prettier-ignore
        });
        if (o.wheel !== false) flywheel(b, { at: [0.62, 0.16, 0.02], ry: Math.PI / 2, r: 0.24, spokes: 5, rim: 0.02 });
        b.cyl('steel', { at: [0.5, 0.16, 0.02], rot: [0, 0, -Math.PI / 2], r: 0.022, h: 0.13, seg: 8 });
      });
      b.wall({ size: [1.0, 1.24, 0.5], noBake: true });
      b.wall({ at: [0, 0.8, 0], size: [0.9, 0.34, 0.4], noNav: true });
    });
  });
}

// ---- yard things --------------------------------------------------------------------------------------------------------------
/** Cable drum standing on its rims; cable still on it. Good cover. o: at, ry (axle along local x), r (0.95), w (0.9), tint, cable (r of the cable, 0.045; 0 for an empty drum), label */
export function cableDrum(b, o) {
  const r = o.r || 0.95;
  const w = o.w || 0.9;
  const tint = o.tint || 'ochre';
  const seg = b.detail ? 30 : 22;
  b.at(place(o), () => {
    b.at({ y: r, rz: Math.PI / 2 }, () => {
      for (const s of [-1, 1])
        b.at({ y: s * (w / 2) }, () => {
          b.lathe('enamel', { tint, seg, crease: 0.4, profile: pairs([0, -0.045, r * 0.3, -0.045, r * 0.32, -0.035, r * 0.86, -0.035, r * 0.86, 0.035, r * 0.32, 0.035, r * 0.3, 0.045, 0, 0.045]) }); // prettier-ignore
          b.lathe('steel', { seg, crease: 0.4, profile: pairs([r * 0.86, -0.05, r, -0.05, r, 0.05, r * 0.86, 0.05, r * 0.86, -0.05]) });
          b.lathe('iron', { at: [0, s * 0.045, 0], tint: 'ink', seg: 12, rot: s < 0 ? [Math.PI, 0, 0] : undefined, profile: pairs([0.16, 0, 0.16, 0.02, 0.07, 0.04, 0.07, 0.01, 0, 0.01]) }); // prettier-ignore
          if (b.detail) rivets(b, ringPts([0, s * 0.04, 0], r * 0.6, [0, s, 0], 8), [0, s, 0], { r: 0.03, mat: 'steel' });
        });
      const c = o.cable ?? 0.045;
      if (c) {
        const p = [];
        const n = Math.max(3, Math.floor((w - 0.12) / (c * 2)));
        const e = (w - 0.09) / n;
        for (let i = 0; i < n; i++) {
          const y = -w / 2 + 0.045 + e * i;
          p.push([r * 0.7, y], [r * 0.7 + c * 0.75, y + e * 0.28], [r * 0.7 + c * 0.75, y + e * 0.72]);
        }
        p.push([r * 0.7, w / 2 - 0.045]);
        b.lathe('strand', { profile: p, seg, crease: 1.2, vseg: 9 });
      } else b.cyl('enamel', { at: [0, -w / 2 + 0.03, 0], r: r * 0.42, h: w - 0.06, tint: 'soot', seg, caps: false });
    });
    if (o.label)
      for (const s of [-1, 1]) b.at({ x: s * (w / 2 + 0.036), y: r * 1.28, ry: (s * Math.PI) / 2 }, () => sign(b, o.label, { at: [0, 0, 0], h: r * 0.2, w: r * 0.8, style: 'stencil', fg: '#231a10' })); // prettier-ignore
    for (const s of [-1, 1]) b.box('walnut', { at: [0, 0, s * r * 0.44], rot: [s * 0.5, 0, 0], size: [w * 0.8, 0.09, 0.16], bevel: 0.015 });
    if (o.solid !== false) {
      b.wall({ size: [w, r * 1.94, r * 1.3], surf: 'wood', noBake: true });
      b.wall({ at: [0, r * 0.42, 0], size: [w, r * 1.1, r * 1.86], noNav: true, surf: 'wood', noBake: true });
      b.wall({ at: [0, r * 0.4, 0], size: [w * 0.6, r * 1.2, r * 1.1], ghost: true });
    }
  });
}
/** Rosin barrel. o: at, ry, open (lid off, amber lumps inside), r (0.3), h (0.86), label */
export function rosinBarrel(b, o) {
  const r = o.r || 0.3;
  const h = o.h || 0.86;
  const seg = b.detail ? 18 : 12;
  b.at(place(o), () => {
    const prof = pairs([r * 0.8, 0, r * 0.82, 0.03, r * 0.94, h * 0.25, r, h * 0.5, r * 0.94, h * 0.75, r * 0.82, h - 0.02, r * 0.8, h]);
    b.lathe('walnut', { profile: [...prof, [r * 0.72, h], ...(o.open ? [[r * 0.72, h - 0.16], [0, h - 0.16]] : [[r * 0.72, h - 0.04], [0, h - 0.04]])], seg, crease: 0.5, solid: true, solidR: r * 0.95, surf: 'wood' }); // prettier-ignore
    for (const y of [0.05, 0.27, 0.68, 0.9]) {
      const k = r * (0.8 + 0.2 * Math.sin(Math.PI * y)) + 0.006;
      b.lathe('brass', { profile: pairs([k, h * y, k + 0.008, h * y + 0.006, k + 0.008, h * y + 0.04, k, h * y + 0.046]), seg });
    }
    if (o.open) {
      const rng = makeRng(Math.round((o.at?.[0] || 0) * 13 + (o.at?.[2] || 0) * 7) + 9);
      for (let i = 0; i < 9; i++) {
        const a = rng() * TAU;
        const d = Math.sqrt(rng()) * r * 0.5;
        const k = rng.range(0.05, 0.1);
        b.box('leather', { at: [Math.cos(a) * d, h - 0.17 + rng() * 0.03, Math.sin(a) * d], rot: [rng(), rng() * 3, rng()], size: [k, k * 0.8, k * 1.1], tint: 0xc8771c, gloss: 0.3, bevel: k * 0.25 }); // prettier-ignore
      }
    }
    if (o.label !== false) curvedSign(b, o.label || 'ROSIN', { at: [0, h * 0.42, 0], ry: o.face || 0, r: r * 0.985, r1: r, h: 0.14, fg: '#ece2c9' });
  });
}
/** Both. The plate that rings: a bronze disc on two short chains. Origin = the pin it swings from; hangs down 1.05 m. o: r (0.42), text */
export function bellDisc(b, o = {}) {
  const r = o.r || 0.42;
  for (const s of [-1, 1]) chain(b, [s * r * 0.42, 0, 0], [s * r * 0.42, -0.22, 0], { r: 0.03 });
  b.at({ y: -0.2 - r, rx: Math.PI / 2 }, () => {
    b.lathe('brass', { seg: b.detail ? 32 : 20, crease: 0.7, profile: pairs([0, -0.035, r * 0.84, -0.035, r * 0.9, -0.05, r, -0.04, r, 0.04, r * 0.9, 0.05, r * 0.84, 0.035, r * 0.4, 0.03, r * 0.34, 0.05, r * 0.24, 0.075, 0, 0.085]) }); // prettier-ignore
  });
  if (!isModel(b) && o.text !== false) sign(b, o.text || 'RING ME', { at: [0, -0.2 - r * 1.8, 0.037], h: 0.1, w: r * 1.05, style: 'paint', fg: '#4a2f12' });
}
/** Bell-plate on a stand or a wall bracket: hit it with the key and whatever it belongs to opens. Faces +z. Its centre is `at` + [0, 1.62, 0.1].
 *  o: at, ry, wall (bracket instead of a stand), disc (false: leave the plate out and hang bellDisc on a Mover at [0, 2.24, 0.1]), text, lamp (glow colour, group), sign */
export function bellPlate(b, o) {
  b.at(place(o), () => {
    const y = 2.3;
    if (o.wall) {
      b.box('iron', { at: [0, y - 0.3, 0.02], size: [0.3, 0.5, 0.05], tint: 'ink', bevel: 0.012 });
      for (const s of [-1, 1]) post(b, 'iron', [s * 0.1, y - 0.2, 0.04], [s * 0.18, y, 0.2], { w: 0.04, t: 0.04, tint: 'ink' });
      post(b, 'iron', [-0.4, y, 0.2], [0.4, y, 0.2], { w: 0.06, t: 0.06, tint: 'ink', caps: true });
    } else {
      for (const s of [-1, 1]) {
        post(b, 'enamel', [s * 0.62, 0, 0.1], [s * 0.62, y + 0.06, 0.1], { w: 0.09, t: 0.09, tint: 'oxide' });
        b.box('iron', { at: [s * 0.62, 0, 0.1], size: [0.24, 0.1, 0.7], tint: 'ink', bevel: 0.025 });
        for (const e of [-1, 1]) strut(b, 'enamel', [s * 0.62, 0.08, 0.1 + e * 0.32], [s * 0.62, 0.72, 0.1 + e * 0.03], { w: 0.05, t: 0.03, up: [1, 0, 0], tint: 'oxide' });
        b.sphere('brass', { at: [s * 0.62, y + 0.05, 0.1], r: 0.06, seg: 10, rings: 6 });
        b.wall({ at: [s * 0.62, 0, 0.1], size: [0.16, y, 0.5], noNav: true });
      }
      post(b, 'enamel', [-0.62, y, 0.1], [0.62, y, 0.1], { w: 0.09, t: 0.07, tint: 'oxide' });
    }
    const z = o.wall ? 0.2 : 0.1;
    if (o.disc !== false) b.at([0, y - 0.04, z], () => bellDisc(b, { text: o.text }));
    const c = o.lamp ?? 0xffb040;
    b.lathe('brass', { at: [0, y + 0.05, z], profile: pairs([0.07, 0, 0.07, 0.02, 0.05, 0.035]), seg: 12 });
    b.glow('sphere', { at: [0, y + 0.08, z], r: 0.055, from: 0, tint: c, power: 5, seg: 10, rings: 5, group: 2 });
    if (o.sign) sign(b, o.sign, { at: [0, y + 0.24, z], h: 0.2, style: 'plate' });
  });
}
/** Rack of great tuning forks on a wall. One hook is empty; everybody knows which. at = bottom centre on the wall. o: w (3) */
export function forkRack(b, o) {
  const notes = ['A', 'B flat', 'B', 'C', 'D', 'E', 'F', 'G'];
  const n = o.n || 7;
  const w = o.w || 3;
  b.at(place(o), () => {
    b.box('walnut', { at: [0, 1.34, 0.03], size: [w, 0.16, 0.06], bevel: 0.016, skip: 'z-' });
    b.box('walnut', { at: [0, 0.02, 0.03], size: [w, 0.1, 0.06], bevel: 0.016, skip: 'z-' });
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (w * (i + 0.5)) / n;
      const k = 1.18 - i * 0.075;
      for (const s of [-1, 1]) b.cyl('brass', { at: [x + s * 0.035, 1.42, 0.05], rot: [Math.PI / 2 - 0.2, 0, 0], r: 0.011, h: 0.1, seg: 6 });
      sign(b, i === 1 ? 'B flat\nborrowed' : notes[i % 8], { at: [x, 0.03, 0.062], h: 0.08, w: 0.26, style: 'small' });
      if (i === 1) continue;
      b.at({ x, y: 1.42, z: 0.1, rx: 0.03 }, () => {
        const t = 0.034;
        const g = 0.07;
        b.tube('steel', { path: trios([-g, -1.1 * k, 0, -g, -0.2, 0, 0, -0.05, 0, g, -0.2, 0, g, -1.1 * k, 0]), r: t * 0.62, bend: 0.1, radial: 7, caps: true });
        b.lathe('steel', { at: [0, -0.07, 0], profile: pairs([0.03, 0, 0.018, 0.05, 0.016, 0.2, 0.026, 0.24, 0.026, 0.28, 0, 0.3]), seg: 9 });
      });
    }
    sign(b, 'FORKS. PUT THEM BACK.', { at: [0, 1.62, 0.004], h: 0.16, w: 1.7, style: 'plate' });
  });
}
/** Both. Crane block and ramshorn hook hanging from `at`. o: drop (rope length above it, 3), s (scale 1), tint */
export function craneHook(b, o = {}) {
  const s = o.s || 1;
  const drop = o.drop ?? 3;
  const tint = o.tint || 'mustard';
  b.at({ ...place(o), s: 1 }, () => {
    for (const x of [-0.11 * s, 0.11 * s]) b.tube('steel', { path: trios([x, 0, 0, x, -drop, 0]), r: 0.018 * s, radial: 6, seg: 3 });
    b.at({ y: -drop - 0.62 * s, s }, () => {
      for (const z of [-0.12, 0.09]) b.extrude('enamel', { at: [0, 0, z], tint, shape: pairs([-0.16, 0, 0.16, 0, 0.3, 0.24, 0.3, 0.5, 0.18, 0.7, -0.18, 0.7, -0.3, 0.5, -0.3, 0.24]), d: 0.03, bevel: 0.008 }); // prettier-ignore
      b.at({ y: 0.42, rx: Math.PI / 2 }, () => {
        b.lathe('steel', { profile: pairs([0.24, -0.08, 0.24, -0.06, 0.2, 0, 0.24, 0.06, 0.24, 0.08]), seg: 18 });
        b.cyl('brass', { at: [0, -0.15, 0], r: 0.05, h: 0.3, seg: 10 });
      });
      b.lathe('steel', { at: [0, -0.18, 0], profile: pairs([0.05, 0, 0.05, 0.1, 0.09, 0.12, 0.09, 0.2, 0.05, 0.24]), seg: 12 });
      for (const q of [-1, 1])
        b.tube('steel', { path: trios([0, -0.1, 0, 0, -0.34, 0, q * 0.12, -0.5, 0, q * 0.3, -0.46, 0, q * 0.36, -0.28, 0]), r: 0.055, taper: (t) => 1 - t * 0.62, bend: 0.12, radial: 9, caps: true }); // prettier-ignore
    });
  });
}
/** Painted working area round a pit or machine: hazard border with a cream line inside. pts: [[x, z], …] loop */
export function dangerZone(b, pts, y = 0) {
  lane(b, pts, { w: 0.26, hazard: true, loop: true, y });
}
/** Painted figure on the floor, eight feet from anything that matters. */
export function floorNumber(b, n, o) {
  floorSign(b, String(n), { at: o.at, ry: o.ry, h: o.h || 1.4, w: (o.h || 1.4) * 0.8 * String(n).length + 0.3, style: 'paint', fg: o.fg, px: 60 });
}
