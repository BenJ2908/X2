// The corner of Swell Deck behind the stores, with the hole in the floor that rail four goes to; and the throat of the Pedal intake.
// Still things only, and the marks people stand on.
import { Plan, bench, crate, drum, floorSign, locker, sign } from '../../gfx/kit.js';
import {
  boardingSteps, bridge, cableReel, chocks, cutterHanger, deckLamps, fireHose, floorDrain, fuelCart, gallery, ironStairs, lane, overheadRail,
  platform, pressureDial, puddle, speakingTubes, swanLamp, toolChest, wear,
} from '../../gfx/decks/works.js'; // prettier-ignore
import { cutRects, floorWithHoles, pairs, strut, trios } from '../../gfx/decks/works/common.js';
import { guard } from '../../gfx/decks/works/ironwork.js';
import { ribLines } from '../../gfx/decks/works/hangar.js';
import { COUNTER, CROSS, DECK, DOOR, GALLERY, GANTRY, HERS, INTAKE, LEDGE, RAILS, RAIL_Y, STAIRS, STORES, UP, WELL, WRECK } from './map.js';

const Q = Math.PI / 2;
const HOLE = [WELL.x0, WELL.z0, WELL.x1, WELL.z1];

export function build(b, L) {
  const p = new Plan(b, L);
  p.room('deck', {
    ...DECK, style: 'hangar', lamp: 215, reverb: 'hall', ambience: 'hangar', floorFn: floor, label: 'Swell Deck', probe: [0, 5, 6], number: false,
  }); // prettier-ignore
  p.room('stores', { ...STORES, style: 'hangar', lamp: 4.4, reverb: 'room', ambience: 'hangar', label: 'Stores' });
  p.link('deck', 'stores', { at: DOOR, w: 3.4, h: 2.8 });
  // the rest of the deck, as far as anybody here needs it: two doors, and whoever comes through them
  for (const [id, at, x] of [['way-w', -11, [-31, -24.4]], ['way-e', -16, [24.4, 31]]]) {
    p.room(id, { x, z: [at - 2.6, at + 2.6], h: 3.2, style: 'hangar', lamp: 2.6, reverb: 'room', ambience: 'hangar' });
    p.link('deck', id, { at, w: 2.8, h: 2.6 });
  }
  p.room('intake', { ...INTAKE, style: 'pedal', reverb: 'hall', ambience: 'bellows', label: 'Pedal Intake', wet: 0.8, lamp: 0.42, uplights: 0, laylight: 0, dials: false, rose: false });
  p.build();
  L.cells.get('deck').box[1] = -WELL.deep; // the hole belongs to it too
  b.inCell('deck', () => {
    well(b);
    ways(b);
    rails(b);
    paint(b);
    clutter(b);
    talk(b);
  });
  b.inCell('stores', () => stores(b));
  b.inCell('intake', () => intake(b));
  marks(L);
}

// ---- floor and hole --------------------------------------------------------------------------------------------------------
/** The hangar's own floor (a strip of tread plate under each rib), with the well left out of it. */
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
  for (const q of cutRects([r.x[0] - 0.35, r.z[0] - 0.35, r.x[1] + 0.35, r.z[1] + 0.35], [HOLE]))
    b.wall({ at: [(q[0] + q[2]) / 2, -0.4, (q[1] + q[3]) / 2], size: [q[2] - q[0], 0.4, q[3] - q[1]], surf: 'metal' });
}

/** Ninety-six metres of nothing, ribbed and lamp-lit all the way down to where the light is. */
function well(b) {
  const { x0, x1, z0, z1, deep } = WELL;
  const [cx, cz, w, d] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0];
  const y = -deep;
  const side = (p) => b.quad('plate', { tint: 0x7d7568, gloss: 0.7, seg: 4.6, p: trios(p) });
  side([x0, y, z1, x0, y, z0, x0, 0, z0, x0, 0, z1]);
  side([x1, y, z0, x1, y, z1, x1, 0, z1, x1, 0, z0]);
  side([x0, y, z0, x1, y, z0, x1, 0, z0, x0, 0, z0]);
  side([x1, y, z1, x0, y, z1, x0, 0, z1, x1, 0, z1]);
  for (let i = 0; i < 11; i++) {
    const yy = -1.6 - i * 9;
    const tint = i % 2 ? 'cream' : 'mustard';
    for (const s of [-1, 1]) {
      b.box('enamel', { at: [cx + s * (w / 2 - 0.3), yy, cz], size: [0.6, 0.8, d], tint, bevel: 0 });
      b.box('enamel', { at: [cx, yy, cz + s * (d / 2 - 0.3)], size: [w - 1.2, 0.8, 0.6], tint, bevel: 0 });
      for (const t of [-0.62, 0, 0.62]) {
        const power = 7 - i * 0.3;
        b.glow('box', { at: [cx + s * (w / 2 - 0.66), yy + 0.25, cz + t * (d / 2)], size: [0.12, 0.3, 0.9], tint: 0xffc27a, power, group: 2 });
        b.glow('box', { at: [cx + t * (w / 2), yy + 0.25, cz + s * (d / 2 - 0.66)], size: [0.9, 0.3, 0.12], tint: 0xffc27a, power, group: 2 });
      }
    }
    if (i < 4) b.light({ at: [cx, yy + 0.4, cz], color: 0xffb765, power: 30, range: 16 });
  }
  // the light at the end of it, and what of it gets up here
  b.glow('box', { at: [cx, y - 0.4, cz], size: [w, 0.2, d], tint: 0xffa468, power: 5 });
  b.light({ type: 'rect', at: [cx, -0.6, cz], dir: [0, 1, 0], u: [1, 0, 0], w: w - 1, h: d - 1, color: 0xff9c60, power: 330, range: 34, clear: 1.2 });
  // the edge: a brass lip, a rail, and air you cannot walk through
  for (const [px, pz, sx, sz] of [[cx, z0 - 0.1, w + 0.4, 0.2], [cx, z1 + 0.1, w + 0.4, 0.2], [x0 - 0.1, cz, 0.2, d], [x1 + 0.1, cz, 0.2, d]]) { // prettier-ignore
    b.box('brass', { at: [px, 0, pz], size: [sx, 0.05, sz], bevel: 0.01 });
  }
  const e = 0.45;
  for (const s of [-1, 1]) {
    b.wall({ at: [cx, 0.2, cz + s * (d / 2 + e)], size: [w + 2 * e + 0.3, 3, 0.3], surf: 'metal', noNav: true, noBake: true });
    b.wall({ at: [cx + s * (w / 2 + e), 0.2, cz], size: [0.3, 3, d + 2 * e], surf: 'metal', noNav: true, noBake: true });
  }
  guard(b, [[x0 - e, z0 - e], [x1 + e, z0 - e], [x1 + e, z1 + e], [x0 - e, z1 + e]], 0, { loop: true, infill: 'cross', tint: 'mustard' }); // prettier-ignore
}

// ---- up one floor -----------------------------------------------------------------------------------------------------------
function ways(b) {
  const g = GALLERY;
  const along = (z) => g.z1 - z;
  const w = DECK.x[1] - g.x;
  gallery(b, [DECK.x[1], UP, g.z1], [DECK.x[1], UP, g.z0], {
    side: [0, 0], w, brackets: 9, gaps: [[along(17.9), along(15.9)], [along(CROSS + 1), along(CROSS - 1)]], ends: 'both',
  }); // prettier-ignore
  platform(b, { at: [STAIRS.x, UP, 16.9], size: [2, 2], rails: 'nw', legs: UP });
  ironStairs(b, { at: [STAIRS.x, 0, STAIRS.z], rise: UP, w: 1.7 });
  // across, over everybody's heads
  bridge(b, [g.x + 0.4, UP, CROSS], [GANTRY.x + 1.1, UP, CROSS], { w: 1.9 });
  for (const x of [13, 4.4])
    for (const s of [-1, 1]) strut(b, 'steel', [x, UP, CROSS + s * 1.03], [x, DECK.h - 0.3, CROSS + s * 1.03], { w: 0.07, t: 0.07, seg: 6 });
  // the gantry: stairs, landing, and a gangway out over the hole
  const { x, foot, z } = GANTRY;
  ironStairs(b, { at: [x, 0, foot], rise: UP, w: 2 });
  platform(b, { at: [x, UP, CROSS], size: [2.6, 2.2], rails: 'w', legs: UP });
  bridge(b, [x, UP, CROSS - 0.7], [x, UP, z + 0.9], { w: 1.9 });
  platform(b, { at: [x + 1.1, UP, z], size: [4.2, 2.8], rails: 'nw' });
  for (const [px, pz] of [[x - 0.9, z - 1.3], [x + 3.1, z - 1.3], [x - 0.9, z + 1.3]]) // prettier-ignore
    strut(b, 'steel', [px, UP, pz], [px, DECK.h - 0.3, pz], { w: 0.08, t: 0.08, seg: 6 });
  sign(b, 'RAIL FOUR\nHAS YOUR PILOT EATEN?', { at: [x - 1.02, UP + 1.55, z + 0.2], ry: Q, h: 0.55, w: 1.9, style: 'plate' });
  b.light({ at: [x + 0.6, UP + 3.4, z + 0.4], color: 0xffd9a0, power: 26, range: 11 });
  b.glow('sphere', { at: [x + 0.6, UP + 3.6, z + 0.4], r: 0.13, tint: 0xffdcae, power: 10, seg: 12, rings: 8, group: 2 });
  strut(b, 'brass', [x + 0.6, UP + 3.7, z + 0.4], [x + 0.6, DECK.h - 0.3, z + 0.4], { w: 0.025, t: 0.025, seg: 9 });
}

function rails(b) {
  for (const r of RAILS) {
    overheadRail(b, [[DECK.x[0] + 0.6, RAIL_Y, r.z], [DECK.x[1] - 0.6, RAIL_Y, r.z]], { hang: DECK.h - RAIL_Y - 0.3, step: 9 }); // prettier-ignore
    for (const x of r.x) cutterHanger(b, { at: [x, RAIL_Y - 0.24, r.z], span: 3 });
  }
  overheadRail(b, [[HERS.x, HERS.rail, -7.4], [HERS.x, HERS.rail, DECK.z[0] + 0.8]], { hang: DECK.h - HERS.rail - 0.3, step: 6, tint: 'mustard' }); // prettier-ignore
}

// ---- paint and things --------------------------------------------------------------------------------------------------------
function paint(b) {
  const { x0, x1, z0, z1 } = WELL;
  const e = 1.35;
  lane(b, [[x0 - e, z0 - e], [x1 + e, z0 - e], [x1 + e, z1 + e], [x0 - e, z1 + e]], { w: 0.55, hazard: true, loop: true }); // prettier-ignore
  // the way: from the stores, past one, two and three, to four
  lane(b, [[DOOR, 27.4], [DOOR, 24], [1, 14], [-1, 2], [GANTRY.x, -1.6]], { w: 0.22 }); // prettier-ignore
  deckLamps(b, [[DOOR - 1.4, 27], [DOOR - 1.4, 23.6], [-0.6, 13.6], [-2.4, 2], [GANTRY.x - 1.6, -1.8]], { pitch: 2.4 }); // prettier-ignore
  floorSign(b, '1', { at: [0, 0, RAILS[0].z], h: 6, w: 4.6, style: 'paint', px: 60 });
  floorSign(b, '2', { at: [-5, 0, RAILS[1].z - 0.6], h: 6, w: 4.6, style: 'paint', px: 60 });
  floorSign(b, '3', { at: [4.6, 0, RAILS[2].z], h: 6, w: 4.6, style: 'paint', px: 60 });
  const box = (x, z, hx, hz) => lane(b, [[x - hx, z - hz], [x + hx, z - hz], [x + hx, z + hz], [x - hx, z + hz]], { w: 0.16, loop: true, fg: '#d9a441' }); // prettier-ignore
  for (const r of RAILS) for (const x of r.x) box(x, r.z, 3.6, 4.4);
  floorSign(b, 'WET PAINT', { at: [3.6, 0, 2.7], h: 0.8, w: 3.6, style: 'paint', px: 90 });
  floorSign(b, 'MIND THE DROP', { at: [6.2, 0, -7.6], h: 0.85, w: 4.6, style: 'paint' });
  floorDrain(b, { at: [0, 0, 24.6], size: [8, 0.4] });
  for (const [x, z, w, v] of [[-12, 12, 3, 0], [9, 3, 2.4, 1], [-3, 6, 2.8, 0], [17, -6, 2.6, 1], [2, 21, 3.4, 0]]) // prettier-ignore
    wear(b, 'blot', { at: [x, 0, z], flat: true, w, h: w * 0.75, gloss: 0.1, v });
}

/** What the walls have to say. */
function talk(b) {
  const n = DECK.z[0] + 0.03;
  sign(b, '4', { at: [0, 10.4, n], h: 5.4, w: 5, style: 'paint', fg: '#d9a441', px: 80 });
  sign(b, 'MIND THE DROP.\nIT HAS NEVER MINDED YOU.', { at: [-14.8, 5.4, n], h: 1.7, w: 8.6, style: 'paint', fg: '#26332f', px: 90 });
  sign(b, 'ONE WAY', { at: [14, 5.6, n], h: 1.3, w: 5.4, style: 'paint', fg: '#26332f', px: 90 });
  sign(b, 'CUTTERS ARE NOT\nTO BE BORROWED,\nMENDED OR NAMED', { at: [DECK.x[0] + 0.03, 2, 3], ry: Q, h: 0.95, w: 2.4, style: 'plate' });
  sign(b, 'IF FOUND\nRETURN TO RAIL', { at: [DECK.x[0] + 0.03, 1.9, 14], ry: Q, h: 0.62, w: 1.8, style: 'plate' });
  sign(b, 'STORES', { at: [DOOR, 3.5, DECK.z[1] - 0.03], ry: Math.PI, h: 0.7, w: 3, style: 'plate' });
  fireHose(b, { at: [9.4, 1.25, DECK.z[1] - 0.02], ry: Math.PI });
}

function clutter(b) {
  const chest = (x, z, ry, tint, label, open) => toolChest(b, { at: [x, 0, z], ry, tint, label, open });
  const box = (x, z, ry, label, size) => crate(b, { at: [x, 0, z], ry, label, size });
  // by the door: something to stand behind while you look at who is about
  box(11.6, 23.4, 0.15, 'SPARE SKY');
  box(10.3, 23.9, -0.2, 'PIES');
  chest(18.4, 24.4, -0.3, 'oxide', 'WICKS');
  // the middle: two docks with a lane between them, so that there is a left way and a right way
  dock(b, 7.6, 14.6, 6.5, 0);
  dock(b, -9.6, 3.6, 6, 0);
  cableReel(b, { at: [-3.4, 0, 16.4], ry: 0.6 });
  cableReel(b, { at: [15.4, 0, 1.8], ry: 1.1, tint: 'mustard' });
  cableReel(b, { at: [-18.4, 0, -6.6], ry: 0.3, tint: 'oxide' });
  chest(-2.2, 5.2, 1.3, 'bottle', 'RAIL TWO');
  chest(3.4, -5.4, 0.2, 'mustard', 'RAIL THREE');
  chest(-16.8, 12.6, 1.5, 'oxide', 'NOT YOURS');
  boardingSteps(b, { at: [-19.6, 0, 18.4], ry: -Q });
  boardingSteps(b, { at: [17.6, 0, 8.6], ry: Q, tint: 'mustard' });
  chocks(b, { at: [2.6, 0, 7.4], ry: 0.5 });
  chocks(b, { at: [-13, 0, 23], ry: -0.4 });
  fuelCart(b, { at: [-21.2, 0, 7.4], ry: 0.1, tint: 'celadon', label: 'BREATHABLE (ISH)' });
  fuelCart(b, { at: [9.4, 0, -4.2], ry: 1.35, tint: 'oxide', label: 'DO NOT INHALE' });
  box(-0.8, 10.9, 0.3, 'HALF A CUTTER');
  box(0.6, 11.3, -0.15, 'OTHER HALF');
  box(-12.6, -4.6, 0.2, 'WIND, BAGGED');
  box(-11.4, -5.4, -0.1, 'DO NOT SHAKE');
  box(16.8, -13.6, 0.1, 'BRAKES');
  box(18, -14.2, 0.35, 'BRAKES (OLD)');
  box(-15.4, -19.4, 0.1, 'NOTICES');
  box(12.8, -21.4, -0.2, 'MORE NOTICES');
  for (const [x, z] of [[-20.8, 24.8], [-21.5, 25.5], [-20.6, 25.7], [18.6, -3.4], [19.3, -2.8], [-7.6, 10.4], [-8.3, 9.9], [12.4, 5.9], [-19.8, -16.4]]) drum(b, { at: [x, 0, z] }); // prettier-ignore
  locker(b, { at: [-23.7, 0, -2.2], ry: Q });
  locker(b, { at: [-23.7, 0, -2.75], ry: Q });
  bench(b, { at: [-23.4, 0, 0], w: 2, ry: Q });
}
const DOCK_Y = 1.5;
/** A low stage under a cutter: over it, or round it. */
function dock(b, x, z, d) {
  platform(b, { at: [x, DOCK_Y, z], size: [3.4, d], rails: '', legs: DOCK_Y });
  ironStairs(b, { at: [x, 0, z + d / 2 + DOCK_Y * 1.35], rise: DOCK_Y, w: 1.7 });
  ironStairs(b, { at: [x, 0, z - d / 2 - DOCK_Y * 1.35], ry: Math.PI, rise: DOCK_Y, w: 1.7 });
  crate(b, { at: [x - 0.9, DOCK_Y, z + 1.2], ry: 0.2, label: 'NOT A STEP' });
  crate(b, { at: [x + 0.8, DOCK_Y, z - 1.6], ry: -0.15, label: 'STEP' });
}

// ---- the stores --------------------------------------------------------------------------------------------------------------
function stores(b) {
  const { x, z } = STORES;
  // Wicks's counter, with a book on a string and a tray of washers that is always being counted
  b.at({ x: COUNTER.x, z: COUNTER.z, ry: Q }, () => {
    b.box('panel', { at: [0, 0, 0], size: [4.2, 0.98, 0.12], tint: 'celadon', bevel: 0.012 });
    b.box('walnut', { at: [0, 0.98, -0.28], size: [4.5, 0.07, 0.86], bevel: 0.02 });
    b.wall({ at: [0, 0, 0], size: [4.3, 1.05, 0.16], surf: 'wood' });
    b.wall({ at: [0, 0.98, -0.28], size: [4.5, 0.07, 0.86], surf: 'wood', noNav: true });
    sign(b, 'STORES', { at: [0, 0.3, 0.063], h: 0.44, w: 2, style: 'plate' });
    b.lathe('brass', { at: [1.5, 1.05, -0.2], profile: pairs([0.09, 0, 0.09, 0.015, 0.07, 0.05, 0.03, 0.075, 0.012, 0.08, 0.012, 0.1, 0, 0.1]), seg: 16 });
    b.box('leather', { at: [-0.9, 1.05, -0.3], size: [0.44, 0.05, 0.32], tint: 'bottle', bevel: 0.01, ry: 0.15 });
    b.box('steel', { at: [0.5, 1.05, -0.3], size: [0.5, 0.05, 0.34], bevel: 0.01 });
    for (let i = 0; i < 14; i++)
      b.cyl('brass', { at: [0.32 + (i % 5) * 0.09, 1.1, -0.42 + Math.floor(i / 5) * 0.1], r: 0.03, h: 0.012, seg: 10 });
  });
  sign(b, 'WASHERS ARE COUNTED.\nSO ARE YOU.', { at: [x[0] + 0.03, 2.3, COUNTER.z], ry: Q, h: 0.5, w: 2.2, style: 'plate' });
  const shelf = (sx, sz, ry, n) =>
    b.at({ x: sx, z: sz, ry }, () => {
      for (const s of [-1, 1]) b.box('enamel', { at: [s * 1.05, 0, 0], size: [0.06, 2.4, 0.6], tint: 'oxide', bevel: 0.01 });
      for (let r = 0; r < 4; r++) b.box('enamel', { at: [0, 0.12 + r * 0.72, 0], size: [2.1, 0.05, 0.6], tint: 'oxide', bevel: 0.01 });
      for (let i = 0; i < 9; i++) {
        const [px, r] = [((i % 3) - 1) * 0.62, Math.floor(i / 3)];
        b.box((i + n) % 4 === 1 ? 'walnut' : 'enamel', { at: [px, 0.17 + r * 0.72, ((i * 5) % 3) * 0.05 - 0.05], size: [0.46, 0.3 + (((i + n) * 7) % 4) * 0.07, 0.42], tint: ['cream', 'mustard', 'bottle', 'slate'][(i * 3 + n) % 4], bevel: 0.02 }); // prettier-ignore
      }
      b.wall({ at: [0, 0, 0], size: [2.2, 2.4, 0.6] });
    });
  shelf(x[1] - 0.4, 31, -Q, 0);
  shelf(x[1] - 0.4, 33.6, -Q, 2);
  shelf(12.6, z[1] - 0.4, Math.PI, 1);
  shelf(9.8, z[1] - 0.4, Math.PI, 3);
  crate(b, { at: [19.6, 0, 36.2], ry: 0.2, label: 'HANDLES' });
  crate(b, { at: [18.2, 0, 36.5], ry: -0.1, label: 'KNOBS' });
}

// ---- down there ----------------------------------------------------------------------------------------------------------------
/** The throat of the Pedal intake: tile, iron, something breathing behind the wall, and the shutter that has just come down behind you. */
function intake(b) {
  const { x, z, y } = INTAKE;
  const cx = (x[0] + x[1]) / 2;
  const s = z[1] - 0.05;
  // the shutter: shut, all but the slat you came through
  for (let i = 0; i < 9; i++) {
    const yy = y + 0.5 + i * 0.95;
    const bent = i === 1 || i === 2;
    b.box('enamel', { at: [cx, yy, s - 0.25], size: [15, 0.86, 0.12], tint: i % 3 ? 'cream' : 'oxide', bevel: 0.03, rx: bent ? 0.75 : 0.16 });
    b.glow('box', { at: [cx, yy + 0.46, s - 0.08], size: [15, bent ? 0.34 : 0.07, 0.03], tint: 0xffa468, power: bent ? 5 : 3.4 });
  }
  b.light({ type: 'rect', at: [cx, y + 3.4, s - 0.5], dir: [0, -0.1, -1], u: [1, 0, 0], w: 14, h: 5, color: 0xffa06a, power: 60, range: 34, clear: 1 });
  for (const e of [-1, 1]) b.box('iron', { at: [cx + e * 7.8, y, s - 0.3], size: [0.6, 9.4, 0.7], tint: 'soot', bevel: 0.05 });
  b.wall({ at: [cx, y, s - 0.3], size: [16, 9.4, 0.7], surf: 'metal' });
  // where the paint went
  for (const [px, pz, w, v] of [[70.4, 12, 3.4, 0], [71, 8.6, 4, 1], [71.4, 5.4, 3.6, 0]]) wear(b, 'blot', { at: [px, y, pz], flat: true, w, h: w * 1.2, gloss: 0.2, v }); // prettier-ignore
  for (const [px, pz, w] of [[66, -6, 3], [77, 6, 2.6], [74.6, -10, 2.4]]) puddle(b, { at: [px, y, pz], w, h: w * 0.7, v: 1 }); // prettier-ignore
  // on up
  platform(b, { at: [cx, LEDGE.y, INTAKE.z[0] + 3.1], size: [7, 5.2], rails: 'swe', gaps: { s: [[2.5, 4.5]] }, legs: LEDGE.y - y, tint: 0x262b2a });
  ironStairs(b, { at: [cx, y, INTAKE.z[0] + 5.7 + (LEDGE.y - y) * 1.35], rise: LEDGE.y - y, w: 1.9, tint: 0x262b2a, tread: 'slate', nose: 'steel' });
  sign(b, 'PEDAL', { at: [cx, LEDGE.y + 3.1, z[0] + 0.03], h: 0.7, w: 2.6, style: 'plate' });
  b.light({ at: [cx, LEDGE.y + 3.6, z[0] + 1.4], color: 0xffe2b4, power: 15, range: 13 });
  b.glow('sphere', { at: [cx, LEDGE.y + 3.9, z[0] + 1.2], r: 0.14, tint: 0xffe6c0, power: 10, seg: 12, rings: 8, group: 2 });
  sign(b, 'IF IT BREATHES IN,\nHOLD ON TO SOMETHING', { at: [cx - 4.6, y + 1.7, z[0] + 0.03], h: 0.7, w: 2.6, style: 'plate' });
  sign(b, 'MAX. HEIGHT\nLESS THAN THAT', { at: [x[0] + 0.03, y + 2.2, 11], ry: Q, h: 0.7, w: 2.2, style: 'plate' });
  pressureDial(b, { at: [cx + 4.6, y + 4.4, z[0] + 0.06], r: 0.9, name: 'INTAKE', hand: true });
  speakingTubes(b, { at: [x[1] - 0.06, y, -4], ry: -Q, n: 4, top: 5 });
  for (const [px, pz, ry] of [[x[0] + 0.1, -9, Q], [x[1] - 0.1, -9, -Q], [x[0] + 0.1, 5, Q], [x[1] - 0.1, 5, -Q]]) // prettier-ignore
    swanLamp(b, { at: [px, y + 3, pz], ry, power: 1.1, range: 9 });
  crate(b, { at: [64, y, -11.6], ry: 0.2, label: 'AIR (LARGE)' });
}

function marks(L) {
  const m = (name, x, y, z, yaw = 0) => L.mark(name, x, y, z, yaw);
  m('start', 18.4, 0, 35, 0.35);
  m('counter', COUNTER.x - 1.5, 0, COUNTER.z + 0.4, -Q);
  m('door', DOOR, 0, 26.4, 0.2);
  m('one', 0.6, 0, 17, 0.1);
  m('two', -1.4, 0, 6.6, 0);
  m('stairs', GANTRY.x, 0, GANTRY.foot + 1.6, 0);
  m('landing', GANTRY.x, UP, CROSS, 0);
  m('gantry', GANTRY.x + 0.9, UP, GANTRY.z + 0.5, -Q);
  m('bridge-east', GALLERY.x + 1.1, UP, CROSS, Q);
  m('way-w', -28, 0, -11, -Q);
  m('way-e', 28, 0, -16, Q);
  m('intake', WRECK.x - 4.2, INTAKE.y, WRECK.z + 2.6, -0.9);
  m('ledge', (INTAKE.x[0] + INTAKE.x[1]) / 2, LEDGE.y, INTAKE.z[0] + 2, 0);
  L.zone('deck', [DECK.x[0], -1, DECK.z[0], DECK.x[1], DECK.h, DECK.z[1]]);
}
