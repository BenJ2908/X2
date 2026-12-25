// The deck itself, everything about it that does not move: floor and trench, galleries, stairs, the catwalk by the crane, the
// booth with the stores underneath, rails, paint, and what people have left standing about.
import { Plan, bench, caged, crate, drum, floorSign, locker, sign } from '../../gfx/kit.js';
import {
  boardingSteps, cableReel, chocks, controlBooth, crankStand, cutterHanger, deckLamps, fireHose, floorDrain, fuelCart, gallery, bridge,
  ironStairs, lane, louvreFrame, overheadRail, platform, toolChest, wear,
} from '../../gfx/decks/works.js'; // prettier-ignore
import { cutRects, floorWithHoles, pairs, ramp, spaced, strut, trios } from '../../gfx/decks/works/common.js';
import { guard, place } from '../../gfx/decks/works/ironwork.js';
import { ribLines } from '../../gfx/decks/works/hangar.js';
import { mend, planShaft, shaft } from './shaft.js';
import { BAY, BAYS, BOOTH, CRANKS, EAST, GRATES, H, HALF, HERS, LOBBY, LONG, RAIL_Y, RUN, SIDE, STORES, TRENCH, UP, WALK, WEST } from './map.js';

const HOLE = [TRENCH.x0, TRENCH.z0, TRENCH.x1, TRENCH.z1];
const Q = Math.PI / 2;

export function building(b, L) {
  const p = new Plan(b, L);
  p.room('deck', {
    x: [-HALF, HALF], z: [-LONG, LONG], h: H, style: 'hangar', reverb: 'hall', ambience: 'hangar', sky: true, floorFn: floor, label: 'Swell Deck',
  }); // prettier-ignore
  p.room('lobby', { ...LOBBY, style: 'hangar', lamp: 3.4, reverb: 'room', ambience: 'hangar', label: 'Crew Lobby' });
  p.link('deck', 'lobby', { w: 4.4, h: 3 });
  for (const x of BAYS) p.cut('deck', 'n', { at: x, w: BAY.w, h: BAY.h, y0: 0, kind: 'louvre' });
  planShaft(p);
  p.build();
  cool(b);
  L.cells.get('deck').box[1] = -2.6; // the service way belongs to it too
  shaft(b, L);
  b.inCell('deck', () => {
    ends(b);
    galleries(b);
    catwalk(b);
    booth(b);
    trench(b);
    rails(b);
    paint(b);
    docks(b);
    clutter(b);
  });
  b.inCell('lobby', () => lobby(b));
}

/** What washes the walls is cooler than what falls on the floor, or the whole deck would be the colour of tea. */
function cool(b) {
  const c = [[0.3, 0.68, 0.8], [0.42, 0.74, 0.78]]; // prettier-ignore
  b.lights.filter((l) => l.cell === 'deck' && l.type === 'spot' && l.dir[1] === 1).forEach((l, i) => ((l.color = c[i % 2]), (l.power = 84)));
}

// ---- floor ---------------------------------------------------------------------------------------------------------------
/** The hangar's own floor (a strip of tread plate under each rib), with a slot left out of it for the trench. */
function floor(b, r) {
  const { at, L } = ribLines(r);
  const z0 = r.z[0];
  const strip = (m, a, c, o) => floorWithHoles(b, m, [r.x[0], z0 + a, r.x[1], z0 + c], [HOLE], 0, { ...o, solid: false });
  let v = 0;
  for (const q of at) {
    const [a, c] = [Math.max(0, q - 0.42), Math.min(L, q + 0.42)];
    if (a - v > 0.01) strip('plate', v, a, { tint: 0x93897a, gloss: 0.8, seg: 1.9 });
    strip('tread', a, c, { seg: 1.9 });
    v = c;
  }
  if (L - v > 0.01) strip('plate', v, L, { tint: 0x93897a, gloss: 0.8, seg: 1.9 });
  for (const q of cutRects([r.x[0] - 0.35, r.z[0] - 1.4, r.x[1] + 0.35, r.z[1] + 0.35], [HOLE]))
    b.wall({ at: [(q[0] + q[2]) / 2, -0.4, (q[1] + q[3]) / 2], size: [q[2] - q[0], 0.4, q[3] - q[1]], surf: 'metal' });
}

function trench(b) {
  const { x0, x1, z0, z1, y, run } = TRENCH;
  const [cx, w] = [(x0 + x1) / 2, x1 - x0];
  const [a, c] = [z0 + run, z1 - run];
  b.quad('tread', { tint: 'slate', seg: 1.4, p: trios([x0, y, c, x1, y, c, x1, y, a, x0, y, a]) });
  b.wall({ at: [cx, y - 0.3, (a + c) / 2], size: [w + 0.6, 0.3, c - a + 0.4], surf: 'metal' });
  for (const [foot, top] of [
    [c, z1],
    [a, z0],
  ]) {
    // prettier-ignore
    const s = Math.sign(top - foot);
    const p = s > 0 ? trios([x0, 0, top, x1, 0, top, x1, y, foot, x0, y, foot]) : trios([x0, y, foot, x1, y, foot, x1, 0, top, x0, 0, top]);
    b.quad('tread', { seg: 1.4, p });
    ramp(b, [cx, y, foot], [cx, 0, top], w, { over: 0.02 });
    for (const x of [x0 - 0.12, x1 + 0.12]) guard(b, [[x, foot - s * 0.4], [x, top - s * 0.25]], 0, { h: 1 }); // prettier-ignore
  }
  // sides, with a pipe along one of them and a lamp every so often
  for (const s of [-1, 1]) {
    const x = s < 0 ? x0 : x1;
    const p = [[x, y, z0], [x, y, z1], [x, 0, z1], [x, 0, z0]]; // prettier-ignore
    b.quad('corrugated', { tint: 'oxide', seg: 2.2, p: s < 0 ? [p[1], p[0], p[3], p[2]] : p });
    b.wall({ at: [x + s * 0.15, y - 0.2, (z0 + z1) / 2], size: [0.3, -y + 0.16, z1 - z0], noNav: true });
    strut(b, 'brass', [x + s * 0.05, 0.012, z0], [x + s * 0.05, 0.012, z1], { w: 0.1, t: 0.03, seg: 4 });
  }
  for (const [px, py, r, m] of [
    [x1 - 0.12, -0.42, 0.075, 'brass'],
    [x1 - 0.1, -0.66, 0.05, 'steel'],
  ])
    b.at({ x: px, y: py, z: c, rx: -Q }, () => b.cyl(m, { r, h: c - a, seg: 10 }));
  for (const z of [5, -3, -11, -19, -27, -35]) {
    b.glow('box', { at: [x0 + 0.05, -0.62, z], size: [0.07, 0.1, 0.4], tint: 0xb4ffe4, power: 6, group: 2 });
    b.light({ at: [x0 + 0.3, -0.66, z], color: 0x9df0d4, power: 7, range: 7 });
  }
  for (const [g0, g1] of GRATES) {
    b.quad('grate', { seg: 1.1, p: trios([x0, 0.004, g1, x1, 0.004, g1, x1, 0.004, g0, x0, 0.004, g0]) });
    b.quad('grate', { seg: 1.1, p: trios([x0, -0.05, g0, x1, -0.05, g0, x1, -0.05, g1, x0, -0.05, g1]) });
    for (const z of [g0, g1]) strut(b, 'iron', [x0, -0.03, z], [x1, -0.03, z], { w: 0.08, t: 0.06, tint: 'soot' });
    b.wall({ at: [cx, -0.07, (g0 + g1) / 2], size: [w + 0.02, 0.07, g1 - g0], surf: 'metal', noBake: true });
  }
}

// ---- the far end, and the way in --------------------------------------------------------------------------------------------
function ends(b) {
  mend(b);
  BAYS.forEach((x, i) => {
    louvreFrame(b, { at: [x, 0, BAY.z], w: BAY.w, h: BAY.h, blades: BAY.blades, n: i + 1 });
    // paler and cooler than the cloud it comes from, for everything else in here is brown, or red
    const [color, power] = i === 1 ? [[0.84, 0.95, 1], 370] : [[0.93, 0.95, 0.9], 320];
    b.light({ type: 'rect', at: [x, 10, -50.4], dir: [0, -0.12, 1], u: [1, 0, 0], w: 15, h: 18, color, power, range: 105, clear: 2.2 });
  });
  CRANKS.forEach(([x, z], i) => {
    crankStand(b, { at: [x, 0, z], n: i + 1, wheel: false });
    // a lamp on a stalk over each, so that they can be found from the other end of the deck
    b.tube('enamel', { path: [[x, 0, z - 0.5], [x, 3.6, z - 0.5], [x, 3.6, z + 0.02]], r: 0.045, radial: 8, bend: 0.4, tint: 'oxide' }); // prettier-ignore
    caged(b, { at: [x, 3.56, z - 0.02], power: 13, range: 8, glow: 14, color: 0x7ff0ea }); // the one thing in a red hall that is not
  });
  // a corner to turn it in, between two screens, on the sides the weather comes from. The way in is from the side of the hull
  CRANKS.forEach(([x, z], i) => {
    const s = i ? -1 : 1;
    windScreen(b, x + s * 1.75, z + 0.85, s * Q, 3.5);
    windScreen(b, x + s * 0.75, z + 2.65, 0, 2.1);
  });
  sign(b, 'SWELL DECK', { at: [0, 7.4, LONG - 0.03], ry: Math.PI, h: 2.1, w: 15, style: 'paint', fg: '#3a6156', px: 90 });
  sign(b, 'LIFT. DOWN ONLY.\nFOR UP, SEE STAIRS.', { at: [3.9, 1.5, LONG - 0.02], ry: Math.PI, h: 0.62, w: 1.9, style: 'plate' });
  fireHose(b, { at: [-4.2, 1.25, LONG - 0.02], ry: Math.PI });
}

/** Chest high, so that whoever is on the crank does not lose a hat. */
function windScreen(b, x, z, ry, w = 2.3) {
  const h = 1.44; // covers a chest, not a pair of eyes
  b.at({ x, y: 0, z, ry }, () => {
    b.box('panel', { at: [0, 0.14, 0], size: [w - 0.1, h - 0.2, 0.05], tint: 'bottle', bevel: 0.008 });
    for (const y of [0.1, h - 0.08]) b.box('enamel', { at: [0, y, 0], size: [w, 0.08, 0.1], tint: 'oxide', bevel: 0.02 });
    for (const s of [-1, 1]) {
      b.box('enamel', { at: [(s * (w - 0.08)) / 2, 0, 0], size: [0.08, h, 0.1], tint: 'oxide', bevel: 0.02 });
      b.box('iron', { at: [(s * (w - 0.4)) / 2, 0, 0], size: [0.12, 0.07, 0.7], tint: 'ink', bevel: 0.02 });
    }
    for (const [d, r] of [[0.031, 0], [-0.031, Math.PI]]) sign(b, 'MIND THE DRAUGHT', { at: [0, 0.8, d], ry: r, h: 0.24, w: 1.5, style: 'plate' }); // prettier-ignore
    b.wall({ at: [0, 0, 0], size: [w, h, 0.14], surf: 'metal' });
  });
}

function lobby(b) {
  const [z0, z1] = LOBBY.z;
  for (const x of [-5.4, 5.4]) bench(b, { at: [x, 0, z1 - 0.45], w: 1.9, ry: Math.PI });
  for (let i = 0; i < 3; i++) locker(b, { at: [-6.7, 0, z0 + 0.7 + i * 0.52], ry: Q });
  sign(b, 'COATS ON\nBEFORE THE DOOR,\nNOT AFTER', { at: [-2.55, 1.35, z0 + 0.004], h: 0.62, w: 1.2, style: 'plate' });
  sign(b, 'HAZARD PAY IS PAID\nIN ARREARS.\nHAZARD IS PAID\nIN ADVANCE.', { at: [2.9, 1.3, z0 + 0.004], h: 0.74, w: 1.4, style: 'plate' });
  crate(b, { at: [6.2, 0, z0 + 0.8], ry: 0.2, label: 'PIES' });
  floorSign(b, 'MIND THE VIEW', { at: [0, 0, z0 + 1.4], h: 0.5, w: 2.6, style: 'paint' });
}

// ---- up one floor -----------------------------------------------------------------------------------------------------------
const L_ = (z) => LONG - z; // how far along a side gallery a z is

function galleries(b) {
  const w = 2.6;
  const mid = [0, 0];
  gallery(b, [-SIDE, UP, LONG], [-SIDE, UP, -44], { side: mid, w, brackets: 10, gaps: [[0, 2.65], [L_(26), L_(24)], [L_(-31), L_(-33)], [L_(-41.4), L_(-44)]] }); // prettier-ignore
  gallery(b, [SIDE, UP, LONG], [SIDE, UP, -44], { side: mid, w, brackets: 10, ends: 'q', gaps: [[0, 2.65], [L_(6), L_(4)], [L_(2.25), L_(-6.75)], [L_(-31), L_(-33)]] }); // prettier-ignore
  gallery(b, [-SIDE + w, UP, LONG], [SIDE - w, UP, LONG], { side: mid, w, brackets: 10 });
  // stairs: at the south end and at the north end of both
  const x = SIDE - w - 1;
  const stairs = (at, turn) => ironStairs(b, { at, ry: turn, rise: UP, w: 1.7 });
  for (const [s, z] of [
    [-1, 25],
    [1, 5],
  ]) {
    // prettier-ignore
    platform(b, { at: [s * x, UP, z], size: [2, 2], rails: s > 0 ? 'nw' : 'ne', legs: UP });
    stairs([s * x, 0, z + 9.1], 0);
  }
  for (const s of [-1, 1]) {
    platform(b, { at: [s * x, UP, -32], size: [2, 2], rails: s > 0 ? 'sw' : 'se', legs: UP });
    stairs([s * x, 0, -41.1], Math.PI);
  }
  // the keepers' landing, over crank One: where a gangway would come in, if anybody had one
  platform(b, { at: [-27.1, UP, -44.6], size: [3.1, 3.4], rails: 'sen', gaps: { n: [[1.95, 3.1]] }, legs: UP });
}

/** Up over everything: two flights along the south wall, then along beside the crane to where the view is. */
function catwalk(b) {
  const z = LONG - 0.72;
  const w = 1.25;
  const rise = (WALK.y - UP) / 2;
  const run = rise * 1.35;
  let x = WALK.x - 1.1 - run * 2 - 1.8;
  ironStairs(b, { at: [x, UP, z], ry: -Q, rise, run, w });
  x += run;
  platform(b, { at: [x + 0.9, UP + rise, z], size: [1.8, 1.4], rails: 'n' });
  x += 1.8;
  ironStairs(b, { at: [x, UP + rise, z], ry: -Q, rise, run, w });
  x += run;
  platform(b, { at: [WALK.x, WALK.y, LONG - 1.25], size: [2.2, 2.4], rails: 'e' });
  bridge(b, [WALK.x, WALK.y, LONG - 2.0], [WALK.x, WALK.y, WALK.z1], { w: 1.5 });
  platform(b, { at: [WALK.x, WALK.y, WALK.z1 - 1.1], size: [3.4, 3], rails: 'nwe' });
  for (let s = 38; s > WALK.z1; s -= 10)
    for (const e of [-1, 1]) strut(b, 'steel', [WALK.x + e * 0.83, WALK.y, s], [WALK.x + e * 0.83, H, s], { w: 0.07, t: 0.07, seg: 6 });
  for (const e of [-1, 1])
    strut(b, 'steel', [WALK.x + e * 1.6, WALK.y, WALK.z1 - 1.1], [WALK.x + e * 1.6, H, WALK.z1 - 1.1], { w: 0.07, t: 0.07, seg: 6 });
  crate(b, { at: [WALK.x - 1.05, WALK.y, WALK.z1 - 2], ry: 0.1, size: [0.6, 0.45, 0.6], label: 'LUNCH' });
}

/** Swell Control upstairs, Stores downstairs. */
function booth(b) {
  controlBooth(b, { at: BOOTH, ry: -Q, w: 9, d: 4, under: UP, desk: false });
  const { x, z } = STORES;
  // the counter: long, low and paid for
  b.at({ x, z, ry: -Q }, () => {
    b.box('panel', { at: [0, 0, 0], size: [4.6, 0.98, 0.12], tint: 'celadon', bevel: 0.012 });
    b.box('walnut', { at: [0, 0.98, -0.28], size: [4.9, 0.07, 0.86], bevel: 0.02 });
    for (const s of [-1, 1]) b.box('panel', { at: [s * 2.27, 0, -0.34], size: [0.08, 0.98, 0.7], tint: 'celadon', bevel: 0.01 });
    b.wall({ at: [0, 0, 0], size: [4.7, 1.05, 0.16], surf: 'wood' });
    b.wall({ at: [0, 0.98, -0.28], size: [4.9, 0.07, 0.86], surf: 'wood', noNav: true });
    sign(b, 'STORES', { at: [0, 0.3, 0.063], h: 0.44, w: 2, style: 'plate' });
    // a brass bell nobody is to ring, a book on a string, and a tray of washers sorted by mood
    b.lathe('brass', {
      at: [1.7, 1.05, -0.2],
      profile: pairs([0.09, 0, 0.09, 0.015, 0.07, 0.05, 0.03, 0.075, 0.012, 0.08, 0.012, 0.1, 0, 0.1]),
      seg: 16,
    });
    b.box('leather', { at: [-0.7, 1.05, -0.3], size: [0.44, 0.05, 0.32], tint: 'bottle', bevel: 0.01, ry: 0.15 });
    b.box('steel', { at: [0.8, 1.05, -0.34], size: [0.5, 0.05, 0.34], bevel: 0.01 });
    sign(b, 'IF YOU NEED IT NOW\nYOU NEEDED IT YESTERDAY', { at: [0, 2.35, 0.1], h: 0.5, w: 2.6, style: 'plate' });
    b.box('enamel', { at: [0, 2.32, 0.05], size: [2.74, 0.56, 0.06], tint: 'bottle', bevel: 0.02 });
    for (const s of [-1, 1]) strut(b, 'steel', [s * 1.2, 2.86, 0.05], [s * 1.2, UP - 0.26, 0.05], { w: 0.04, t: 0.04 });
  });
  // shelves against the wall, in the light of one lamp
  for (const sz of [z - 2.2, z + 0.1, z + 2.4])
    b.at({ x: HALF - 0.7, z: sz, ry: -Q }, () => {
      for (const s of [-1, 1]) b.box('enamel', { at: [s * 1.05, 0, 0], size: [0.06, 2.5, 0.7], tint: 'oxide', bevel: 0.01 });
      for (let r = 0; r < 4; r++) b.box('enamel', { at: [0, 0.12 + r * 0.72, 0], size: [2.1, 0.05, 0.7], tint: 'oxide', bevel: 0.01 });
      for (let i = 0; i < 9; i++) {
        const [px, r] = [((i % 3) - 1) * 0.62, Math.floor(i / 3)];
        const h = 0.3 + ((i * 7) % 4) * 0.07;
        b.box(i % 4 === 1 ? 'walnut' : 'enamel', {
          at: [px, 0.17 + r * 0.72, ((i * 5) % 3) * 0.06 - 0.05],
          size: [0.46, h, 0.46],
          tint: ['cream', 'mustard', 'bottle', 'slate'][(i * 3) % 4],
          bevel: 0.02,
        });
      }
      b.wall({ at: [0, 0, 0], size: [2.2, 2.5, 0.7] });
    });
  b.glow('sphere', { at: [28, 3.4, z], r: 0.13, tint: 0xffcf8c, power: 9, seg: 12, rings: 8, group: 2 });
  strut(b, 'brass', [28, 3.5, z], [28, UP - 0.1, z], { w: 0.02, t: 0.02 });
  b.light({ at: [28, 3.2, z], color: 0xffc98a, power: 26, range: 11 });
}

// ---- overhead ---------------------------------------------------------------------------------------------------------------
export const COATS = {
  west: [37, 28.4, 19.8, 11.2],
  east: [40, 31.4, 22.8],
};
function rails(b) {
  for (const x of [WEST, EAST]) overheadRail(b, [[x, RAIL_Y, 46], [x, RAIL_Y, -47]], { hang: H - RAIL_Y - 0.3, step: 10 }); // prettier-ignore
  overheadRail(b, [[HERS.x, HERS.rail, 44], [HERS.x, HERS.rail, -47]], { hang: H - HERS.rail - 0.3, step: 10 }); // prettier-ignore
  // across the deck just inside the shutters, from one line to the other: Ticks think it is there for them
  overheadRail(b, [[WEST, RAIL_Y, -45], [EAST, RAIL_Y, -45]], { hang: H - RAIL_Y - 0.3, step: 10 }); // prettier-ignore
  for (const z of COATS.west) cutterHanger(b, { at: [WEST, RAIL_Y - 0.24, z], ry: Q, span: 3 });
  for (const z of COATS.east) cutterHanger(b, { at: [EAST, RAIL_Y - 0.24, z], ry: Q, span: 3 });
  // the crane: two rails a metre and a half apart
  for (const s of [-1, 1]) {
    const x = RUN.x + s * 0.75;
    overheadRail(b, [[x, RUN.y - 0.215, RUN.z0 + 3], [x, RUN.y - 0.215, RUN.z1 - 5]], { hang: H - RUN.y - 0.1, step: 10, tint: 'oxide' }); // prettier-ignore
  }
  for (const z of [RUN.z0 + 3, RUN.z1 - 5]) b.box('enamel', { at: [RUN.x, RUN.y - 0.1, z], size: [2, 0.6, 0.3], tint: 'mustard', bevel: 0.04 });
}

// ---- paint and things ---------------------------------------------------------------------------------------------------------
function paint(b) {
  lane(b, [[-6.6, 46], [-6.6, -31]], { w: 0.2 }); // prettier-ignore
  lane(b, [[6.6, 46], [6.6, -31]], { w: 0.2 }); // prettier-ignore
  lane(b, [[-30, -44.2], [30, -44.2]], { w: 0.5, hazard: true }); // prettier-ignore
  const box = (x, z, hx, hz, fg) =>
    lane(b, [[x - hx, z - hz], [x + hx, z - hz], [x + hx, z + hz], [x - hx, z + hz]], { w: 0.16, loop: true, fg }); // prettier-ignore
  for (const z of COATS.west) box(WEST, z, 6, 3.7, '#d9a441');
  for (const z of COATS.east) box(EAST, z, 6, 3.7, '#d9a441');
  box(HERS.x, HERS.z, 3.8, 6, '#a33a2c');
  deckLamps(b, [[-7.2, 42], [-7.2, -30]], { pitch: 4 }); // prettier-ignore
  deckLamps(b, [[7.2, 42], [7.2, -30]], { pitch: 4 }); // prettier-ignore
  floorSign(b, '4', { at: [0, 0, 36], h: 6, w: 5, style: 'paint', px: 60 });
  floorSign(b, 'KEEP CLEAR\nOR BE CLEARED', { at: [0, 0, -36], h: 2.6, w: 9, style: 'paint' });
  floorSign(b, 'LOOK UP', { at: [RUN.x, 0, 4], h: 1.2, w: 4.2, style: 'paint' });
  floorSign(b, 'NOW LOOK DOWN', { at: [RUN.x, 0, 0], h: 0.9, w: 4.6, style: 'paint' });
  floorDrain(b, { at: [0, 0, 8], size: [8, 0.4] });
  for (const [x, z, w, v] of [
    [-12, 17, 3, 0],
    [15, -5, 2.4, 1],
    [-3, -14, 2.8, 0],
    [19, -33, 2.6, 1],
    [2, 27, 3.4, 0],
  ])
    // prettier-ignore
    wear(b, 'blot', { at: [x, 0, z], flat: true, w, h: w * 0.75, gloss: 0.1, v });
}

/** Low stages for people working on cutters: something to stand on, something to crawl under. */
export const DOCKS = [
  { x: -19.4, z: -8, d: 10 },
  { x: 18.6, z: -28, d: 8 },
];
const DOCK_Y = 1.6;
function docks(b) {
  for (const { x, z, d } of DOCKS) {
    platform(b, { at: [x, DOCK_Y, z], size: [3.6, d], rails: '', legs: DOCK_Y });
    ironStairs(b, { at: [x, 0, z + d / 2 + DOCK_Y * 1.35], rise: DOCK_Y, w: 1.7 });
    ironStairs(b, { at: [x, 0, z - d / 2 - DOCK_Y * 1.35], ry: Math.PI, rise: DOCK_Y, w: 1.7 });
    crate(b, { at: [x - 0.9, DOCK_Y, z + 1.4], ry: 0.2, label: 'NOT A STEP' });
    crate(b, { at: [x + 0.8, DOCK_Y, z - 1.9], ry: -0.15, label: 'STEP' });
    toolChest(b, { at: [x + 0.9, DOCK_Y, z + 2.6], ry: Q, label: 'YOURS', tint: 'mustard' });
  }
}

/** Broken up so that nobody can see right across, with something solid every seven or eight metres. */
function clutter(b) {
  const chest = (x, z, ry, tint, label, open) => toolChest(b, { at: [x, 0, z], ry, tint, label, open });
  chest(-16.6, 25.6, 0.2, 'oxide', 'NOT YOURS');
  chest(-15.3, 25.9, -0.1, 'mustard', undefined, false);
  chest(15.2, 4.5, 2.2, 'bottle', 'ALSO NOT YOURS');
  chest(-2.6, 3.4, 1.4, 'oxide', 'SPARE SPARES');
  chest(4.4, -20.4, 0.3, 'mustard', 'HANDLES, ASSORTED');
  chest(-26.4, -41, 0.1, 'bottle', 'SHUTTER ONE');
  chest(24.6, -41.4, -0.2, 'bottle', 'SHUTTER THREE');
  cableReel(b, { at: [-24.6, 0, 3], ry: 0.6 });
  cableReel(b, { at: [23, 0, 12.6], ry: -0.4, tint: 'oxide', r: 0.8, w: 0.9 });
  cableReel(b, { at: [-14.6, 0, -27.5], ry: 1.2 });
  cableReel(b, { at: [15.6, 0, -13.4], ry: 0.2, tint: 'mustard' });
  cableReel(b, { at: [-24, 0, -25], ry: -0.5, tint: 'oxide' });
  boardingSteps(b, { at: [-13.4, 0, 12.6], ry: -Q });
  boardingSteps(b, { at: [5.4, 0, -9.5], ry: 0.5, tint: 'mustard' });
  boardingSteps(b, { at: [23.4, 0, -18.6], ry: Q, tint: 'mustard' });
  chocks(b, { at: [-10, 0, 14], ry: 0.3 });
  chocks(b, { at: [3.6, 0, 22.4], ry: -0.4 });
  const box = (x, z, ry, label, size) => crate(b, { at: [x, 0, z], ry, label, size });
  box(-28, 40, 0, 'PIES');
  box(-26.8, 40.4, 0.4, 'SPARE SKY');
  box(-4.4, -4.6, 0.3, 'WIND, BAGGED');
  box(-3.2, -5.2, -0.1, 'DO NOT SHAKE');
  box(12.8, -22.6, 0.2, 'SHAKE');
  box(14, -22.2, -0.3, 'LEFT WINGS');
  box(-20.6, -34.4, 0.1, 'RIGHT WINGS');
  box(-19.4, -34.9, -0.25, 'MIDDLES');
  box(-28.4, -19, 0.2, 'SMALL SIGNS');
  box(23.4, -35.6, 0.1, 'LARGE SIGNS');
  for (const [x, z] of [[25, 38], [25.7, 38.6], [24.7, 38.9], [-24.6, -14], [-25.3, -14.5], [13.4, -36.2], [14.1, -36.5], [-6, 9.4], [-6.6, 9.9]]) drum(b, { at: [x, 0, z] }); // prettier-ignore
  fuelCart(b, { at: [-29.4, 0, 31], ry: 0.1, tint: 'celadon', label: 'BREATHABLE (ISH)' });
}
export { guard, place, spaced };
