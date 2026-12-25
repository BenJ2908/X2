// The String Hall, still: thirty metres by seventy, a pit down the middle, twelve strings, three heights to walk at.
// Built as two halves ('hall' is the south, 'north' the end the Quiet come through) so that the half behind you is not drawn.
import { Plan, crate, sign, bench } from '../../gfx/kit.js';
import * as W from '../../gfx/decks/works.js';
import { stand, stringHole } from '../../modes/tuning.js';
import { daylight, lampDust } from './light.js';
import { ALCOVE, BRIDGES, DUCT, F, GALLERY, GANTRY, H, HIGH, LANDING, PITS, STAIRS, STRINGS, WELLS, stringAt } from './map.js';

const LIVE = [4, 7, 9]; // these move: things.js hangs them
const LAMP = 0xffcf94;

/** The two halves and their openings, before the plan is built. */
export function hallRooms(p) {
  const room = { x: [-15, 15], h: H, style: 'strings', reverb: 'hall', ambience: 'strings', bay: 11.66, holes: [PITS.south, PITS.north, ALCOVE, ...WELLS], lights: false, lamp: 86, tint: 0xeaddbf, field: 0x978f7c }; // prettier-ignore
  p.room('hall', { ...room, z: [0, 35], bare: 'n', sky: true, label: 'String Hall' });
  p.room('north', { ...room, z: [-35, 0], bare: 's', label: 'String Hall' });
  p.window('hall', 'w', { at: 17.5, w: 15, h: 2.5, y0: 1.1 });
  p.cut('hall', 'e', { at: HIGH.east.z, w: 1.7, h: 2.4, y0: 10 });
  p.cut('north', 'w', { at: HIGH.west.z, w: 1.7, h: 2.4, y0: 10 });
}

export function hall(b, L) {
  L.portal('hall', 'north', [-15, -2, -0.05, 15, H, 0.05]);
  for (const cell of ['hall', 'north']) {
    b.inCell(cell, () => {
      const s = cell === 'hall' ? 1 : -1;
      pits(b, s);
      strings(b, L, s);
      galleries(b, s);
      stairs(b, s);
      bridges(b, s);
      machines(b, s);
      cover(b, s);
      signs(b, s);
      daylight(b, s);
    });
  }
  b.inCell('hall', () => {
    landing(b);
    windowBay(b);
    niche(b, HIGH.east, -1);
  });
  b.inCell('north', () => {
    strip(b);
    gantry(b);
    niche(b, HIGH.west, 1);
  });
  duct(b, L);
}
/** Which half does a z belong to? */
const mine = (s, z) => z * s > 0;

function pits(b, s) {
  const gap = (side, z, w = 1.15) => ({ side, from: z - w, to: z + w });
  const z = BRIDGES.floor[s > 0 ? 0 : 1];
  const box = s > 0 ? PITS.south : PITS.north;
  shaft(b, box, [gap('w', z), gap('e', z), gap('e', stringAt(s > 0 ? 4 : 9)[2], 1.05)]);
}
/**
 * The pit, and how deep it is. The kit's own is finer and costs three times as much, and there are two of these in every view:
 * the first three metres are the ones you see, and below that rings of small lamps crowd together until there is only dark.
 */
function shaft(b, [x0, z0, x1, z1], gaps) {
  const deep = 21;
  const rings = [1.5, 4.4, 7, 9.3, 11.3, 13, 14.5, 15.8, 17];
  const walls = [[x0, z0, 0, x1 - x0, 'n'], [x1, z0, -Math.PI / 2, z1 - z0, 'e'], [x1, z1, Math.PI, x1 - x0, 's'], [x0, z1, Math.PI / 2, z1 - z0, 'w']]; // prettier-ignore
  walls.forEach(([wx, wz, ry, len, side], wi) =>
    b.at({ x: wx, z: wz, ry }, () => {
      const panel = (y0, y1, tint, seg, mat = 'brick', d = 0) => b.quad(mat, { tint, seg, p: [[0, y0, d], [len, y0, d], [len, y1, d], [0, y1, d]] }); // prettier-ignore
      panel(-3, 0, 'bottle', 1.5);
      panel(-9, -3, 'bottle', 3);
      panel(-deep, -9, 'bottle', 6);
      b.box('enamel', { at: [len / 2, -0.62, 0.025], size: [len, 0.16, 0.05], tint: 'cream', bevel: 0, skip: 'z- x- x+', seg: 3 });
      rings.forEach((v, i) => {
        const k = Math.pow(0.86, i);
        b.box('enamel', {
          at: [len / 2, -v - 0.3 * k, 0.12],
          size: [len, 0.3 * k, 0.24],
          tint: i > 4 ? 'rust' : 'oxide',
          bevel: 0,
          skip: 'z- x- x+',
          seg: i < 3 ? 2.4 : 5,
        });
        const n = Math.max(2, Math.round(len / 3));
        const burns = (i === 0 || i === 2) && (n > 4 && wi === 3 ? 2 : 1); // which of them give light: one stands for the six round it
        for (let j = 0; j < n; j++) {
          const x = (len * (j + 0.5)) / n;
          const q = 0.09 * (0.5 + 0.5 * k);
          b.glow('quad', { tint: 0xffcf94, power: 5 * (0.4 + 0.6 * k), nu: 1, nv: 1, p: [[x - q, -v - 0.5, 0.3], [x + q, -v - 0.5, 0.3], [x + q, -v - 0.5 + q * 1.5, 0.3 - q * 1.5], [x - q, -v - 0.5 + q * 1.5, 0.3 - q * 1.5]] }); // prettier-ignore
          if (j % 4 === burns) b.light({ at: [x, -v - 0.45, 0.5], color: LAMP, power: 16 * k, range: 10, size: 0.2, clear: 0.6 });
        }
      });
      // the kerb, with a strip of brass for boots
      const cut = gaps
        .filter((g) => g.side === side)
        .map((g) => (side === 'w' || side === 's' ? [z1 - g.to, z1 - g.from] : [g.from - z0, g.to - z0]));
      for (const [a, c] of W.runsOf(-0.15, len + 0.15, cut)) {
        b.box('iron', { at: [(a + c) / 2, -0.24, -0.02], size: [c - a, 0.33, 0.34], tint: 'ink', bevel: 0.02, skip: 'y- x- x+' });
        b.box('brass', { at: [(a + c) / 2, 0.088, -0.02], size: [c - a - 0.1, 0.012, 0.07], bevel: 0, skip: 'y- x- x+' });
      }
    }),
  );
  b.quad('iron', { tint: 'ink', seg: 8, p: [[x0, -deep, z1], [x1, -deep, z1], [x1, -deep, z0], [x0, -deep, z0]] }); // prettier-ignore
  const [cx, cz, w, d] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0];
  for (const [px, pz, sx, sz] of [[cx, z0 - 0.2, w + 0.8, 0.4], [cx, z1 + 0.2, w + 0.8, 0.4], [x0 - 0.2, cz, 0.4, d], [x1 + 0.2, cz, 0.4, d]]) b.wall({ at: [px, -deep, pz], size: [sx, deep - 0.42, sz], noNav: true }); // prettier-ignore
  const m = 0.3;
  const rail = (side, a, c, f) =>
    W.runsOf(
      a,
      c,
      gaps.filter((g) => g.side === side).map((g) => [g.from, g.to]),
    ).forEach(([p, q]) => W.guard(b, f(p, q), 0, { infill: 'cross' }));
  rail('n', x0 - m, x1 + m, (p, q) => [[p, z0 - m], [q, z0 - m]]); // prettier-ignore
  rail('s', x0 - m, x1 + m, (p, q) => [[p, z1 + m], [q, z1 + m]]); // prettier-ignore
  rail('w', z0 - m, z1 + m, (p, q) => [[x0 - m, p], [x0 - m, q]]); // prettier-ignore
  rail('e', z0 - m, z1 + m, (p, q) => [[x1 + m, p], [x1 + m, q]]); // prettier-ignore
}

function strings(b, L, s) {
  const cones = [];
  for (const [n, x, z, r] of STRINGS) {
    if (!mine(s, z)) continue;
    if (LIVE.includes(n)) stringHole(b, { at: [x, 0, z], r, up: H });
    else if (r < 0.22) thin(b, n, x, z, r);
    else W.string(b, { at: [x, 0, z], r, n, up: H, down: 15 });
    if (r > 0.18) W.stringGuide(b, { at: [x, 0, z], r, span: (5 - Math.abs(x)) * 2, n });
    cones.push({ at: [x, H - 0.4, z], r: r * 1.3 + 0.1, r2: 1.5 + r, h: 15, k: 0.13, color: 0xffe0b0 });
  }
  W.haze(b, L, [...cones, ...lampDust(s)]);
  if (s > 0) {
    stand(b, { at: [6, 0, 15.8], ry: Math.PI / 2 });
    lowBar(b, [5.3, 0, 15.8], 2.1);
  } else {
    stand(b, { at: [6, 0, -16], ry: Math.PI / 2 });
    lowBar(b, [5.3, 0, -16], 2.1);
    // Seven is tuned from a pulpit on the five
    W.platform(b, { at: [-4.95, 5, -7], size: [0.6, 2.4], rails: 'ns' });
    stand(b, { at: [-5.5, 5, -7], ry: -Math.PI / 2 });
    lowBar(b, [-4.68, 5, -7], 2.4);
  }
}
/** Where the rail is left open so that a string can be got at: a bar at the knee, and nobody walks over it by accident. */
function lowBar(b, [x, y, z], w) {
  W.guard(b, [[x, z - w / 2], [x, z + w / 2]], y, { infill: 'none', h: 0.56, pitch: w, balls: false }); // prettier-ignore
  b.wall({ at: [x, y, z], size: [0.08, 1.15, w], see: true, shot: false, noNav: true });
}

/** The light ones, Eight and Ten to Twelve: nobody can see the lay of a cable as thin as that from the rail. */
function thin(b, n, x, z, r) {
  b.at({ x, z }, () => {
    const strand = W.mat(b, 'strand');
    for (const [y0, y1, seg] of [[-15, -2, 5], [-2, 12, 2], [12, H, 4]]) b.cyl(strand, { at: [0, y0, 0], r, h: y1 - y0, seg: 7, vseg: Math.round((y1 - y0) / seg), caps: false }); // prettier-ignore
    b.lathe('brass', { at: [0, 2.05, 0], profile: [[r * 1.06, 0], [r + 0.04, 0.03], [r + 0.04, 0.2], [r * 1.06, 0.24]], seg: 12 }); // prettier-ignore
    b.box('enamel', { at: [0, 2.03, r + 0.05], size: [0.28, 0.28, 0.05], tint: 'cream', bevel: 0.01 });
    sign(b, String(n), { at: [0, 2.06, r + 0.076], w: 0.23, h: 0.22, style: 'small', bg: '#1f4a3f', fg: '#ece2c9' });
    b.wall({ at: [0, -3, 0], size: [r * 1.72, H + 3, r * 1.72] });
  });
  W.roofCollar(b, { at: [x, H, z], r });
}

/** World z of openings to metres along a gallery that starts at z0 and runs north. */
const along = (z0, gaps) => gaps.map(([a, c]) => [z0 - c, z0 - a]);
const span = (z, w = 1.15) => [z - w, z + w];

function galleries(b, s) {
  const G = GALLERY;
  for (const [y, zs, zn] of [
    [5, G.south, G.north],
    [10, G.topSouth, G.topNorth],
  ]) {
    const [from, to] = s > 0 ? [zs, 0] : [0, zn];
    for (const e of [-1, 1]) {
      const inner = (y === 5 ? BRIDGES.five : BRIDGES.ten).map((z) => span(z, y === 5 ? 1.15 : 0.95));
      if (y === 5 && e < 0) inner.push(span(-7, 1.2));
      const wall = [];
      for (const st of Object.values(STAIRS)) if (Math.sign(st.x) === e && st.y + 5 === y) wall.push([st.z - 6.75 - 2.05, st.z - 6.75]);
      if (y === 10 && e > 0) wall.push(span(HIGH.east.z, 0.95));
      const on = (list) => along(from, list.filter(([a, c]) => (a + c) * s > 0)); // prettier-ignore
      W.gallery(b, [e * G.wall, y, from], [e * G.wall, y, to], {
        side: e > 0 ? -1 : 1,
        w: G.w,
        brackets: 0,
        rail: y === 5 ? 'cross' : 'mesh',
        gaps: on(inner),
        ends: s > 0 ? 'p' : 'q',
      });
      const open = wall.filter(([a, c]) => (a + c) * s > 0).map(([a, c]) => [a, c]);
      for (const [a, c] of W.runsOf(Math.min(from, to), Math.max(from, to), open)) W.guard(b, [[e * (G.wall - 0.06), a], [e * (G.wall - 0.06), c]], y, { infill: 'none', pitch: 2.6 }); // prettier-ignore
    }
  }
  // the columns that carry them, clear up to the roof girders
  for (const z of [4.4, 13.1, 21.9, 30.6])
    for (const e of [-1, 1]) W.lacedColumn(b, { at: [e * 7.72, 0, z * s], h: H - 1.7, w: 0.56, d: 0.44, ry: Math.PI / 2, pitch: 1.1 });
}

function stairs(b, s) {
  for (const { x, z, y } of Object.values(STAIRS)) {
    const top = z - 6.75;
    if (!mine(s, top + 3)) continue;
    const e = Math.sign(x);
    W.ironStairs(b, { at: [x, y, z], rise: 5, w: 1.5 });
    // the flight below arrives on the south edge, the one above leaves from the north
    const flight = [[e > 0 ? 2.7 : 0, e > 0 ? 4.2 : 1.5]];
    const last = y === 5;
    W.platform(b, {
      at: [e * 9.5, y + 5, top - 1.025],
      size: [4.2, 2.05],
      rails: e > 0 ? 'nes' : 'nws',
      gaps: last ? { s: flight } : { s: flight, n: flight },
    });
  }
}

function bridges(b, s) {
  for (const z of BRIDGES.floor) if (mine(s, z)) W.bridge(b, [-5.5, 0, z], [5.5, 0, z], { w: 2.2 });
  for (const z of BRIDGES.five) if (mine(s, z)) W.bridge(b, [-5.7, 5, z], [5.7, 5, z], { w: 2.2 });
  for (const z of BRIDGES.ten) if (mine(s, z)) W.bridge(b, [-5.7, 10, z], [5.7, 10, z], { w: 1.8 });
  if (s > 0) {
    // from the door in the wall to the top walkway
    W.platform(b, { at: [11.2, 10, HIGH.east.z], size: [7.6, 1.8], rails: 'ns' });
    // somewhere far up, for somebody small to walk on
    catwalk(b, [-14.98, 17, 6], [14.98, 17, 6], 1.3);
  }
}
/** The cheapest thing that can be walked on: two beams, a grating, a wire either side. */
function catwalk(b, p, q, w) {
  W.along(b, p, q, (len) => {
    for (const e of [-1, 1]) {
      W.ibeam(b, [0, -0.15, (e * w) / 2], [len, -0.15, (e * w) / 2], { d: 0.26, w: 0.12, tint: 'oxide', seg: 6 });
      W.guard(b, [[0, (e * w) / 2], [len, (e * w) / 2]], 0, { infill: 'none', pitch: 3, h: 1.02 }); // prettier-ignore
    }
    b.quad('grate', { p: [[0, 0, w / 2], [len, 0, w / 2], [len, 0, -w / 2], [0, 0, -w / 2]], seg: 3 }); // prettier-ignore
    b.wall({ at: [len / 2, -0.14, 0], size: [len, 0.14, w], noBake: true });
  });
}

function landing(b) {
  const { x, z, steps } = LANDING;
  W.platform(b, { at: [0, F, (z + 35) / 2], size: [x * 2, 35 - z], rails: 'new', legs: F, cross: false, gaps: { n: [[x - steps - 0.9, x - steps + 0.9], [x + steps - 0.9, x + steps + 0.9]] } }); // prettier-ignore
  for (const e of [-1, 1]) W.ironStairs(b, { at: [e * steps, 0, z - F * 1.35], ry: Math.PI, rise: F, w: 1.8 });
  // what they keep under it
  crate(b, { at: [-1.6, 0, 33.6], label: 'FELT', ry: 0.1 });
  crate(b, { at: [-0.4, 0, 33.9], label: 'OTHER FELT', ry: -0.08 });
  // and on it: a parapet of plate either side of the middle, for leaning on, and later for keeping behind
  for (const e of [-1, 1]) b.box('enamel', { at: [e * 2.75, F, z + 0.16], size: [1.5, 0.94, 0.05], tint: 'bottle', bevel: 0.012, solid: true });
  // low on the rail: from the doors the hall is over it, not behind it
  sign(b, 'TWELVE STRINGS.\nPLEASE DO NOT ASK THEM TO STOP.', { at: [0, F + 0.42, z + 0.13], h: 0.4, w: 1.9, style: 'plate' });
  const c = 0xffdca6;
  for (const e of [-1, 1]) W.swanLamp(b, { at: [e * 2.7, F + 3.1, 34.98], ry: Math.PI, power: 9, range: 9, color: c });
}

/** The long window onto the Gap, the bench nobody sits on, and the pillars between the panes. */
function windowBay(b) {
  for (const z of [12.5, 17.5, 22.5])
    W.platedColumn(b, { at: [-14.8, 0, z], ry: Math.PI / 2, h: H - 0.02, w: 0.46, d: 0.34, back: false, rivetTo: 3, pitch: 0.5 });
  bench(b, { at: [-13.9, 0, 17.5], ry: Math.PI / 2, w: 2.4 });
  sign(b, 'THE GAP.\nIT IS STILL THERE.', { at: [-14.98, 4.05, 17.5], ry: Math.PI / 2, h: 0.5, w: 2.2, style: 'plate' });
}

function machines(b, s) {
  if (s > 0) {
    W.capstan(b, { at: [10.4, 0, 23], ry: Math.PI, n: 2, line: 2.9 });
    W.cableDrum(b, { at: [-12.2, 0, 29.6], ry: 1.2, r: 1.3, w: 1.1, tint: 'oxide', label: 'THE BIG ONE' });
    W.forkRack(b, { at: [11, 1.1, 34.98], ry: Math.PI });
    b.at([-10.8, 13.4, 11.6], () => W.craneHook(b, { drop: 8, s: 1.2 }));
    W.floorNumber(b, 4, { at: [8.6, 0, 16.4], ry: Math.PI / 2 });
  } else {
    W.floorNumber(b, 9, { at: [8.6, 0, -16], ry: Math.PI / 2 });
    W.floorNumber(b, 7, { at: [-9, 0, -5.4], ry: -Math.PI / 2 });
    b.at([11, 14, -20], () => W.craneHook(b, { drop: 7, s: 1.2 }));
  }
}

/** Things to be behind. Nothing here is higher than it needs to be. [x, z, what, turn] */
const COVER = [
  [12.6, 17.4, 'chests', 0.2], [6.4, 11.4, 'drum', 1.57], [13, 9.6, 'barrels', 0], [8.9, 2.6, 'chests', 1.4], [-6.4, 13.6, 'chests', 1.4],
  [-12.4, 8.2, 'chests', -0.3], [-9.6, 25.4, 'chests', 0.1], [-9.4, 3.4, 'barrels', 0], [8.6, 28.8, 'chests', 0.3],
  [12.4, -6.4, 'chests', 0.3], [8.7, -8.6, 'chests', 1.2], [13, -13.4, 'barrels', 0], [9.4, -20.4, 'chests', -0.2], [6.5, -23.4, 'drum', 1.4],
  [12.4, -25.6, 'chests', 0.5], [-12.8, -6.2, 'barrels', 0], [-8.4, -13.4, 'chests', 0.2], [-13, -16.4, 'chests', -0.4], [-6.6, -17.6, 'drum', 1.7],
  [-6.8, -27.4, 'chests', 0.1], [7.2, -28.4, 'chests', 0.4],
]; // prettier-ignore
const WORDS = ['PAWLS', 'FELT', 'ROSIN', 'WHALE OIL', 'MORE PAWLS', 'B FLATS (EMPTY)', 'TEA', 'STRING (SHORT)'];
const TINTS = ['oxide', 'bottle', 'mustard', 'celadon'];

/** An enamelled tool chest with iron corners: a fifth of the price of a crate, and there are thirty. */
function chest(b, { at, ry = 0, w = 1, h = 0.86, d = 0.72, i = 0 }) {
  b.at({ x: at[0], y: at[1], z: at[2], ry }, () => {
    const tint = TINTS[i % 4];
    b.box('enamel', { at: [0, 0.05, 0], size: [w, h - 0.17, d], tint, bevel: 0.014, skip: 'y- y+' });
    b.box('enamel', { at: [0, h - 0.12, 0], size: [w + 0.03, 0.12, d + 0.03], tint, bevel: 0.02, skip: 'y-' });
    for (const x of [-0.3, 0.3]) b.box('iron', { at: [x * w, 0.02, 0], size: [0.07, h - 0.13, d + 0.012], tint: 'ink', bevel: 0, skip: 'y- y+' });
    b.box('iron', { size: [w - 0.06, 0.06, d - 0.06], tint: 'ink', bevel: 0, skip: 'y- y+' });
    sign(b, WORDS[i % WORDS.length], { at: [0, h * 0.42, d / 2 + 0.002], h: 0.13, w: w * 0.42, style: 'small' });
    b.wall({ size: [w, h, d], surf: 'metal' });
  });
}

function cover(b, s) {
  COVER.forEach(([x, z, what, ry], i) => {
    if (!mine(s, z)) return;
    if (what === 'drum')
      return W.cableDrum(b, {
        at: [x, 0, z],
        ry,
        r: 0.82,
        w: 0.8,
        cable: 0.08,
        tint: i % 2 ? 'oxide' : 'celadon',
        label: `No. ${1 + (i % 12)} SPARE`,
      });
    if (what === 'barrels') {
      W.rosinBarrel(b, { at: [x, 0, z], open: i % 2 === 0, face: 1 });
      W.rosinBarrel(b, { at: [x + 0.66, 0, z + 0.14], face: 2 });
      return;
    }
    chest(b, { at: [x, 0, z], ry, i });
    chest(b, { at: [x + Math.cos(ry) * 1.08, 0, z - Math.sin(ry) * 1.08], ry: ry + 0.05, i: i + 3 });
    if (i % 2) chest(b, { at: [x + Math.cos(ry) * 0.5, 0.86, z - Math.sin(ry) * 0.5], ry: ry - 0.12, w: 0.8, h: 0.6, d: 0.6, i: i + 1 });
  });
  // up on the walkways: tool chests, left where somebody will need them
  for (const [x, y, z] of [
    [6.9, 5, 19],
    [-6.9, 5, 14.5],
    [6.9, 5, -4.4],
    [-6.9, 5, -16.4],
    [6.9, 5, -19],
    [6.9, 10, 14],
    [-6.9, 10, 18],
    [-6.9, 10, 3.6],
    [6.9, 10, -10.6],
    [-6.9, 10, -13],
  ])
    // prettier-ignore
    if (mine(s, z)) chest(b, { at: [x, y, z], ry: Math.PI / 2 + z * 0.01, w: 0.9, h: 0.92, d: 0.6, i: Math.round(z + 40) });
}

/** The deck between the two halves of the pit. Drums either side of it: nobody goes this way. */
function strip(b) {
  for (const e of [-1, 1])
    for (const z of [-1.04, 1.04])
      W.cableDrum(b, {
        at: [e * 3.92, 0, z],
        ry: z > 0 ? 0.03 : -0.04,
        r: 1.02,
        w: 0.84,
        cable: 0.09,
        tint: e * z > 0 ? 'oxide' : 'bottle',
        label: z > 0 ? 'SPARE' : 'NOT SPARE',
      });
  sign(b, 'NO WAY THROUGH.\nTHERE IS A DUCT.', { at: [5.08, 1.2, 0], ry: Math.PI / 2, h: 0.46, w: 1.5, style: 'note' });
}

/** Under the strip: two wells, a crawl, and the alcove that nobody sweeps. */
function duct(b, L) {
  const { y, h, z, x, well } = DUCT;
  const [ax0, az0, ax1, az1] = ALCOVE;
  // the kit's own duct, laid into this cell instead of one of its own
  const p = new Plan(b, { cell: () => L.cells.get('north'), portal() {} });
  p.room('north', { x: [-x, x], z: [-z, z], y, h, style: 'duct', bare: 'ew', lamp: 1.7, lampEvery: 4.3, seed: 'duct' });
  p.cut('north', 'n', { at: (ax0 + ax1) / 2, w: ax1 - ax0, h, y0: 0 });
  p.build();
  b.inCell('north', () => {
    const steel = { tint: 0x8a918c, seg: 0.9 };
    const side = (x0, z0, x1, z1, y0 = y, y1 = 0) => b.quad('steel', { ...steel, p: [[x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0]] }); // prettier-ignore
    for (const e of [-1, 1]) {
      const [a, c] = e < 0 ? [-well, -x] : [x, well];
      side(a, -0.8, c, -0.8);
      side(c, 0.8, a, 0.8);
      if (e < 0) side(-well, 0.8, -well, -0.8);
      else side(well, -0.8, well, 0.8);
      // the wall round the mouth of the duct
      for (const q of [-1, 1])
        if (e < 0)
          side(-x, q > 0 ? z : -0.8, -x, q > 0 ? 0.8 : -z, y, 0); // prettier-ignore
        else side(x, q > 0 ? 0.8 : -z, x, q > 0 ? z : -0.8, y, 0);
      if (e < 0) side(-x, -z, -x, z, y + h, 0);
      else side(x, z, x, -z, y + h, 0);
      b.quad('tread', { p: [[a, y, 0.8], [c, y, 0.8], [c, y, -0.8], [a, y, -0.8]], seg: 0.9 }); // prettier-ignore
      b.wall({ at: [(a + c) / 2, y - 0.3, 0], size: [c - a + 0.6, 0.3, 2.2], surf: 'metal' });
      for (const q of [-1, 1]) b.wall({ at: [(a + c) / 2, y, q * 1.0], size: [c - a, -y - 0.4, 0.4], surf: 'metal' });
      for (let i = 0; i < 3; i++) {
        const top = -0.375 * (i + 1);
        b.box('tread', { at: [e * (well - 0.2 - 0.4 * i), y, 0], size: [0.4, top - y, 1.6], bevel: 0.01, solid: true });
      }
      W.ramp(b, [e * (well - 2), y, 0], [e * well, 0, 0], 1.6); // what feet walk on: the steps are higher than a person climbs
      W.guard(b, [[e * (well - 0.1), -0.92], [e * (x - 0.1), -0.92], [e * (x - 0.1), 0.92], [e * (well - 0.1), 0.92]], 0, { infill: 'lines', tint: 'mustard' }); // prettier-ignore
      W.ductHatch(b, {
        at: [e * (x + 0.005), y, 0],
        ry: (e * Math.PI) / 2,
        w: 1.3,
        h: 1.25,
        grille: 0,
        text: e < 0 ? 'NOT A SHORT CUT' : 'YOU TOOK IT, THEN',
      });
      b.light({ at: [e * 8.2, -0.3, 0], color: 0xffc37a, power: 3.4, range: 4.5, size: 0.3 });
    }
    // the alcove: three steps up into the middle of the strip
    side(ax0, az0, ax1, az0);
    side(ax1, az0, ax1, az1);
    side(ax0, az1, ax0, az0);
    side(ax1, az1 + 0.001, ax0, az1 + 0.001, y + h, 0);
    b.quad('tread', { p: [[ax0, y, az1], [ax1, y, az1], [ax1, y, az0], [ax0, y, az0]], seg: 0.9 }); // prettier-ignore
    b.wall({ at: [(ax0 + ax1) / 2, y - 0.3, (az0 + az1) / 2], size: [ax1 - ax0 + 0.4, 0.3, az1 - az0 + 0.4], surf: 'metal' });
    b.wall({ at: [(ax0 + ax1) / 2, y, az0 - 0.2], size: [ax1 - ax0, -y - 0.4, 0.4], surf: 'metal' });
    b.wall({ at: [ax1 + 0.2, y, (az0 + az1) / 2], size: [0.4, -y - 0.4, az1 - az0 - 0.1], surf: 'metal' });
    for (let i = 0; i < 3; i++) {
      const top = -0.375 * (3 - i);
      b.box('tread', { at: [ax0 + 1.25 - 0.45 * i - 0.05, y, (az0 + az1) / 2], size: [0.45, top - y, az1 - az0], bevel: 0.01, solid: true });
    }
    W.ramp(b, [ax0 + 2, y, (az0 + az1) / 2], [ax0, 0, (az0 + az1) / 2], az1 - az0);
    hideout(b);
  });
}
/** Somebody has been sitting here. Dunnock sweeps round it. */
function hideout(b) {
  b.box('walnut', { at: [3.18, 0.62, -1.02], size: [0.34, 0.04, 1.3], bevel: 0.01, solid: true });
  for (const z of [-1.5, -0.54]) b.box('iron', { at: [3.24, 0, z], size: [0.2, 0.62, 0.05], tint: 'ink', bevel: 0.006 });
  b.box('cloth', { at: [2.5, 0, 1.5], ry: 0.3, size: [1.3, 0.12, 0.62], tint: 'slate', bevel: 0.05 });
  b.box('cloth', { at: [3.0, 0.1, 1.42], ry: 0.3, size: [0.34, 0.12, 0.44], tint: 'cream', bevel: 0.05 });
  W.teaFlask(b, { at: [3.14, 0.66, -0.62], ry: 0.4 });
  sign(b, 'NINE DAYS', { at: [2.48, 0.012, 0.2], rot: [-Math.PI / 2, 0, 0.2], h: 0.12, w: 0.4, style: 'small' });
  b.glow('sphere', { at: [3.4, 1.5, 0.02], r: 0.05, tint: LAMP, power: 5, seg: 8, rings: 6 });
  b.light({ at: [3.0, 1.5, 0.02], color: LAMP, power: 3.2, range: 4.5, size: 0.2 });
}

/** The far gantry: out from a door in the west wall, across the end of the hall, and nowhere. */
function gantry(b) {
  const { y, z, x0, x1, w } = GANTRY;
  W.along(b, [x0, y, z], [x1, y, z], (len) => {
    for (const e of [-1, 1]) {
      W.ibeam(b, [0, -0.24, (e * w) / 2], [len, -0.24, (e * w) / 2], { d: 0.46, w: 0.2, tint: 'mustard', seg: 4 });
      W.guard(b, [[0, e * (w / 2 - 0.06)], [len, e * (w / 2 - 0.06)]], 0, { infill: 'lines', tint: 'mustard' }); // prettier-ignore
    }
    W.guard(b, [[len - 0.06, -w / 2], [len - 0.06, w / 2]], 0, { infill: 'lines', tint: 'mustard' }); // prettier-ignore
    b.quad('grate', { p: [[0, 0, w / 2], [len, 0, w / 2], [len, 0, -w / 2], [0, 0, -w / 2]], seg: 2 }); // prettier-ignore
    b.wall({ at: [len / 2, -0.14, 0], size: [len, 0.14, w], noBake: true });
    for (const x of [6, 13.5, 20.5])
      for (const e of [-1, 1]) W.strut(b, 'iron', [x, 0, (e * w) / 2], [x, H - y - 1.7, (e * w) / 2], { w: 0.05, t: 0.05, tint: 'ink' });
  });
  sign(b, 'FAR GANTRY\nNO STAIRS. DO NOT ASK.', { at: [-1.4, y - 0.02, z + w / 2 + 0.13], h: 0.62, w: 3.4, style: 'plate' });
}
/** A dark lobby behind a door high up in the wall. dir: which way out of the wall the hall lies. */
function niche(b, { x, y, z }, dir) {
  const d = 2.1;
  const w = 1.7;
  const h = 2.4;
  b.at({ x, y, z, ry: (dir * Math.PI) / 2 }, () => {
    const t = { tint: 'ink', seg: 1.4 };
    const back = -d;
    b.quad('iron', { ...t, p: [[-w / 2, 0, back], [w / 2, 0, back], [w / 2, h, back], [-w / 2, h, back]] }); // prettier-ignore
    b.quad('iron', { ...t, p: [[-w / 2, 0, 0], [-w / 2, 0, back], [-w / 2, h, back], [-w / 2, h, 0]] }); // prettier-ignore
    b.quad('iron', { ...t, p: [[w / 2, 0, back], [w / 2, 0, 0], [w / 2, h, 0], [w / 2, h, back]] }); // prettier-ignore
    b.quad('tread', { ...t, p: [[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, 0, back], [-w / 2, 0, back]] }); // prettier-ignore
    b.quad('iron', { ...t, p: [[-w / 2, h, back], [w / 2, h, back], [w / 2, h, 0], [-w / 2, h, 0]] }); // prettier-ignore
    b.wall({ at: [0, -0.2, -d / 2], size: [w + 0.4, 0.2, d + 0.2], surf: 'metal' });
    b.wall({ at: [0, 0, -d - 0.15], size: [w + 0.4, h, 0.3] });
    for (const e of [-1, 1]) b.wall({ at: [e * (w / 2 + 0.15), 0, -d / 2 - 0.2], size: [0.3, h, d - 0.4] });
    b.wall({ at: [0, h, -d / 2], size: [w + 0.4, 0.2, d], noNav: true });
    W.shutterFrame(b, { w, h, n: 3, look: 'crib', text: dir > 0 ? 'FAR GANTRY' : 'TOP WALK' });
    b.light({ at: [0, 2.8, 0.7], color: LAMP, power: 5, range: 6, size: 0.2 });
  });
}

function signs(b, s) {
  if (s > 0) {
    sign(b, 'DAYS SINCE A STRING LET GO\n11,322', { at: [14.98, 2.6, 13], ry: -Math.PI / 2, h: 0.9, w: 2.9, style: 'plate' });
    sign(b, 'IF YOU CAN HEAR THIS SIGN\nYOU ARE STANDING TOO CLOSE', { at: [-14.98, 2.6, 5], ry: Math.PI / 2, h: 0.7, w: 2.9, style: 'plate' });
  } else {
    sign(b, 'OUTSIDE WALL. PERFECTLY SAFE.', { at: [0, 4.75, -34.98], h: 0.7, w: 5.6, style: 'plate' });
    sign(b, 'STRING NINE IS NOT SULKING.\nIT IS RESTING.', { at: [14.98, 2.6, -16], ry: -Math.PI / 2, h: 0.7, w: 2.9, style: 'plate' });
    sign(b, 'HELMETS WILL NOT HELP', { at: [-14.98, 2.6, -18], ry: Math.PI / 2, h: 0.5, w: 2.9, style: 'plate' });
  }
}
