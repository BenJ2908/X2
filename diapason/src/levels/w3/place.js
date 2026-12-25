// Builds Battery Six, still, and names the places in it.
import { Plan, beacon, bench, crate, sign } from '../../gfx/kit.js';
import * as D from '../../gfx/decks/works.js';
import { cup, posterFrame, radio, ragRug, shelfOfThings, sofa, suitcase, telephone, washingLine } from '../../gfx/decks/front.js';
import { gunHouse } from '../../modes/turret/house.js';
import { outsides } from './outside.js';
import { BAY, BELL, CAR, GALLERY, GUN, HOIST, LANDING, LEDGE, LEN, LOW } from './map.js';
import { MESS, NECK, SHAFT, SLATE, SOFA, STAND, STEPS, STOVE, TABLE, TOP } from './map.js';

const E = -Math.PI / 2; // looking east, or hung on an east wall
const W = Math.PI / 2;
const S = Math.PI;

export function build(b, L) {
  L.cell('gunhouse', { box: GUN.cell, sky: true, probe: [0, 3.4, 1], reverb: 'hall', label: 'The Gun' });
  L.cell('tine', { box: [-3, LOW.y - 4, TOP.z[1], 4, 6, LOW.z[0]], sky: true, reverb: 'hall', label: 'The Outer Tine' });
  rooms(b, L);
  L.portal('gunhouse', 'neck', [-0.8, 0, 5.5, 0.8, 2.05, 6.05]);
  L.portal('low', 'tine', [-1.4, LOW.y, LOW.z[0] - 0.4, 1.4, LOW.y + 3, LOW.z[0] + 0.4]);
  L.portal('top', 'tine', [-1.4, 0, TOP.z[1] - 0.4, 1.4, 3, TOP.z[1] + 0.4]);
  let foot;
  b.inCell('gunhouse', () => {
    foot = gunHouse(b, L, { cell: false, door: 'open' }).foot;
  });
  b.inCell('tine', () => D.funicularWay(b, { at: CAR, len: LEN }));
  b.inCell('low', () => low(b));
  b.inCell('top', () => top(b));
  b.inCell('neck', () => neck(b));
  b.inCell('mess', () => mess(b));
  b.inCell('shaft', () => shaft(b));
  outsides(b);
  L.navBoxes = [
    [-5.5, 0, -5.5, 5.5, 2.2, 5.5],
    [NECK.x[0], 0, 5.4, NECK.x[1], NECK.h, 8.3],
    [MESS.x[0], 0, MESS.z[0], MESS.x[1], MESS.h, MESS.z[1]],
    [TOP.x[0], 0, TOP.z[0], TOP.x[1], TOP.h, TOP.z[1]],
    [-0.8, 0, MESS.z[1], 0.8, 2.3, TOP.z[0]],
    [MESS.x[1], 0, SHAFT.door - 0.7, SHAFT.x[0], 2.2, SHAFT.door + 0.7],
    [SHAFT.x[0], SHAFT.y, SHAFT.z[0], SHAFT.x[1], SHAFT.y + SHAFT.h, SHAFT.z[1]],
    [LOW.x[0], LOW.y, LOW.z[0], LOW.x[1], LOW.y + 3, LOW.z[1]],
  ];
  marks(L, foot);
}

function rooms(b, L) {
  const p = new Plan(b, L);
  p.room('low', { ...LOW, style: 'yoke', title: 'TINE FOOT', reverb: 'room', label: 'Tine Foot' });
  p.room('top', { ...TOP, y: 0, style: 'yoke', title: 'BATTERY SIX', reverb: 'room', label: 'Battery Six' });
  p.room('neck', { ...NECK, y: 0, style: 'battery', reverb: 'room', cove: 0.4, lamp: 3, label: 'Ears' });
  p.room('mess', { ...MESS, y: 0, style: 'battery', reverb: 'room', cove: 0.7, lamp: 2.6, label: 'Gunners’ Mess' });
  const [hx, , hz] = HOIST.at;
  const hole = [hx - 0.6, hz - 0.8, hx + 0.04, hz + 0.8]; // where the chains go
  p.room('shaft', { ...SHAFT, style: 'battery', shaft: true, lamp: 3.6, holes: [hole], reverb: 'hall', label: 'Hoist Shaft' });
  p.cut('neck', 'n', { at: 0, w: 1.66, h: 2.05, y0: 0, kind: 'hole' });
  p.link('neck', 'mess', { w: 1.4, h: 2.1, at: 0, trim: 'bottle' });
  p.link('mess', 'top', { w: 1.6, h: 2.2, at: 0, trim: 'bottle' });
  p.link('mess', 'shaft', { w: 1.3, h: 2.1, at: SHAFT.door, y0: 0, door: { type: 'heavy', locked: true }, id: 'shaft' });
  p.cut('low', 'n', { at: 0, w: 2.8, h: 3, y0: 0, kind: 'louvre' });
  p.cut('top', 's', { at: 0, w: 2.8, h: 3, y0: 0, kind: 'louvre' });
  p.build();
}

/** Where the car waits at the bottom. The cheese has been here for some time. */
function low(b) {
  const { x, y, z } = LOW;
  sign(b, 'BATTERY SIX.\nSTAND WELL BACK.\nFURTHER.', { at: [-2.1, y + 1.5, z[0] + 0.02], h: 0.5, w: 1.1, style: 'plate' });
  bench(b, { at: [x[0] + 0.45, y, z[0] + 2.5], ry: W, w: 1.7 });
  crate(b, { at: [x[1] - 0.55, y, z[0] + 1.2], ry: 0.1, size: [0.8, 0.6, 0.8], label: 'CHEESE' });
  crate(b, { at: [x[1] - 0.6, y + 0.6, z[0] + 1.25], ry: -0.2, size: [0.6, 0.4, 0.6], label: 'CHEESE' });
  sign(b, 'FOR SIX.\nWE RANG.\nNOBODY HEARD.', { at: [x[1] - 0.02, y + 1.45, z[0] + 1.2], ry: E, h: 0.34, w: 0.5, style: 'note' });
  posterFrame(b, { at: [x[1] - 0.02, y + 1.2, z[0] + 3.1], ry: E, w: 0.8, h: 1.1, text: 'SPEAK UP|and be asked again', art: 'ear' });
  suitcase(b, { at: [x[0] + 0.95, y, z[0] + 3.55], ry: 0.5 });
}

/** Where it stops at the top, and the bell that nobody up here has ever remarked on. */
function top(b) {
  const { x, z, h } = TOP;
  sign(b, 'PLEASE KNOCK LOUDLY.\nNO, LOUDER.', { at: [1.75, 1.5, z[0] + 0.02], h: 0.4, w: 1.3, style: 'plate' });
  const [bx, by, bz] = BELL;
  b.box('iron', { at: [bx, by + 0.14, bz], size: [0.16, 0.14, 1.5], tint: 'soot', bevel: 0.02 });
  for (const s of [-1, 1]) b.box('iron', { at: [bx, by + 0.28, bz + s * 0.62], size: [0.08, h - by - 0.28, 0.08], tint: 'soot', bevel: 0.01 });
  sign(b, 'ARRIVALS BELL.\nIF YOU CAN HEAR THIS\nYOU ARE NEW.', { at: [x[0] + 0.02, 1.35, bz - 1.02], ry: W, h: 0.4, w: 0.9, style: 'plate' });
  bench(b, { at: [x[1] - 0.45, 0, 17.5], ry: E, w: 1.7 });
  posterFrame(b, { at: [x[1] - 0.02, 1.15, 17.5], ry: E, w: 0.8, h: 1.1, text: 'EARS|You will miss them', art: 'ear' });
  crate(b, { at: [x[0] + 0.55, 0, z[1] - 0.6], ry: 0.12, size: [0.75, 0.55, 0.75], label: 'TEA' });
}

/** Ear defenders, hung up. One hook has a name and nothing on it. */
function neck(b) {
  const x = NECK.x[0];
  sign(b, 'EARS.\nONE PAIR EACH.\nTHAT IS BOTH.', { at: [x + 0.01, 1.72, 6.95], ry: W, h: 0.3, w: 0.62, style: 'plate' });
  b.box('walnut', { at: [x + 0.02, 1.5, 6.95], size: [0.03, 0.08, 1.3], bevel: 0.008 });
  for (let i = 0; i < 4; i++) {
    const z = 6.48 + i * 0.31;
    b.cyl('brass', { at: [x + 0.03, 1.54, z], rot: [0, 0, -Math.PI / 2], r: 0.011, h: 0.09, seg: 6 });
    if (i !== 2) ears(b, [x + 0.075, 1.38, z]);
  }
  sign(b, 'SPRAKE', { at: [x + 0.04, 1.42, 6.48 + 0.62], ry: W, h: 0.05, w: 0.2, style: 'small' });
}
/** Two felt cups on a sprung band. at = the middle, between the cups. */
export function ears(b, at, tint = 'mustard') {
  const [x, y, z] = at;
  const band = [];
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI;
    band.push([x, y + 0.02 + Math.sin(a) * 0.12, z + Math.cos(a) * 0.085]);
  }
  b.tube('steel', { path: band, r: 0.007, radial: 5, bend: 0.03 });
  for (const s of [-1, 1]) {
    b.cyl('leather', { at: [x, y, z + s * 0.05], rot: [(s * Math.PI) / 2, 0, 0], r: 0.045, h: 0.022, seg: 12, tint: 'ink' });
    b.cyl('enamel', { at: [x, y, z + s * 0.07], rot: [(s * Math.PI) / 2, 0, 0], r: 0.042, r2: 0.03, h: 0.034, seg: 12, tint });
  }
}

function mess(b) {
  const { x, z, h } = MESS;
  D.gunnersTable(b, TABLE);
  D.messStove(b, { at: STOVE, pipe: h, power: 4 });
  // Merriweather's sofa, and what has been written over it
  sofa(b, { ...SOFA, tint: 'rust', throw: false });
  sign(b, 'DO NOT WAKE MERRIWEATHER.\nIT HAS BEEN TRIED.', { at: [x[1] - 0.02, 2.2, SOFA.at[2]], ry: E, h: 0.26, w: 1.2, style: 'plate' });
  D.scoreBoard(b, { at: [x[1] - 0.02, 1.1, SOFA.at[2]], ry: E, w: 1.7, h: 1.0 });
  sign(b, 'HOIST', { at: [x[1] - 0.02, 2.32, SHAFT.door], ry: E, h: 0.22, w: 0.7, style: 'stencil' });
  // the west side: bunks, rounds, washing
  D.bunkRack(b, { at: [x[0] + 0.02, 0, 14.15], ry: W });
  D.roundRack(b, { at: [x[0] + 0.02, 0, 9.3], ry: W, w: 1.5 });
  const washing = ['johns', 'sock', 'sock', 'vest', 'towel', 'johns'];
  washingLine(b, { from: [x[0] + 0.1, 2.32, 12.7], to: [-0.95, 2.36, z[0] + 0.1], sag: 0.12, items: washing });
  ragRug(b, { at: [1.6, 0.004, 11.45], ry: W, w: 2, d: 1.2 });
  // the north wall
  shelfOfThings(b, { at: [2.65, 0, z[0] + 0.02], w: 1.1, ys: [1.5], seed: 'six', things: ['jar', 'cup', 'cup', 'plates', 'cup'] });
  sign(b, 'IT IS VERY QUIET IN HERE.\nWE THINK.', { at: [-2.05, 1.5, z[0] + 0.02], h: 0.36, w: 1.4, style: 'plate' });
  // the south wall
  D.coatPegs(b, { at: [1.95, 1.7, z[1] - 0.02], ry: S, w: 1.3, coats: ['bottle', null, 'slate'] });
  b.box('walnut', { at: [-1.35, 0.98, z[1] - 0.16], size: [0.5, 0.03, 0.28], bevel: 0.008 });
  telephone(b, { at: [-1.35, 1.01, z[1] - 0.16], ry: S });
  sign(b, 'TELEPHONE.\nIF IT IS RINGING,\nSAY SO.', { at: [-1.35, 1.6, z[1] - 0.02], ry: S, h: 0.36, w: 0.6, style: 'plate' });
  radio(b, { at: [3.05, 1.53, z[0] + 0.14], ry: -0.2 });
  cup(b, { at: [TABLE.at[0] + 0.22, 0.77, 12.0], tea: true });
  beacon(b, { at: [x[1] - 0.02, 1.5, 12.5], wall: true, ry: E, power: 4 }); // beside the door to the shaft
  slate(b);
  D.swanLamp(b, { at: [x[1] - 0.02, 1.95, 9.75], ry: E, power: 3.4, range: 5, reach: 0.4, r: 0.16 });
}

/** Nobody mentions it. things.js keeps a clean face over it until the tea is made. */
function slate(b) {
  b.at({ x: SLATE.at[0], y: SLATE.at[1], z: SLATE.at[2], ry: E }, () => {
    const { w, h } = SLATE;
    b.box('walnut', { at: [0, -0.03, 0.012], size: [w + 0.06, h + 0.06, 0.024], bevel: 0.008 });
    b.box('rubber', { at: [0, 0, 0.022], size: [w, h, 0.01], tint: 'soot', bevel: 0.002 });
    const chalk = { style: 'note', bg: 'rgba(0,0,0,0)', fg: '#e4e0d0' };
    sign(b, 'TODAY: 21.\nNOT BAD\nFOR A GUESS.', { at: [0, 0.03, 0.0285], h: h - 0.06, w: w - 0.06, ...chalk });
  });
}

function shaft(b) {
  const { x, y, z } = SHAFT;
  D.hoistFrame(b, HOIST);
  D.feedStand(b, STAND);
  D.lockerBay(b, { at: BAY.at, ry: BAY.ry, n: BAY.n, first: 5, gap: [5 + BAY.green], tint: 'oxide' });
  ironwork(b);
  // nobody goes down the hole the chains go down
  b.wall({ at: [HOIST.at[0] - 0.3, y, HOIST.at[2]], size: [0.7, SHAFT.h, 1.7], see: true, shot: false, noBake: true });
  D.roundRack(b, { at: [8.6, y, z[1] - 0.02], ry: S, w: 1.7, rows: 2 });
  crate(b, { at: [6.7, y, 15.7], ry: 0.3, size: [0.8, 0.7, 0.8], label: 'LIDS' });
  crate(b, { at: [6.4, y, 9.6], ry: -0.2, size: [0.9, 0.8, 0.9], label: 'CHAIN' });
  crate(b, { at: [7.3, y, 9.4], ry: 0.4, size: [0.6, 0.5, 0.6] });
  // light where there is work: the trough, the lever, the bench under the gallery
  D.swanLamp(b, { at: [x[1] - 0.02, y + 3.1, 13.7], ry: E, power: 7, range: 8, reach: 0.7 });
  D.swanLamp(b, { at: [x[0] + 0.02, y + 2.75, 12.6], ry: W, power: 5, range: 7 });
  D.swanLamp(b, { at: [x[0] + 0.02, 2.55, 12.5], ry: W, power: 5, range: 7 });
  // somebody has stood a flood on a crate, to look at what has stopped it: a colder light than any other in the building, and
  // what is in the works stands out against it
  D.floodlight(b, { at: [6.4, y + 0.8, 9.6], ry: 1.06, tilt: 0.1, r: 0.15, glow: 2.2, power: 60, range: 16, angle: 0.8, color: 0x8fece0 });
  beacon(b, { at: [x[1] - 0.02, y + 3.9, 10.3], wall: true, ry: E, power: 9 });
  beacon(b, { at: [x[0] + 0.02, 2.95, 15.6], wall: true, ry: W, power: 6 });
  // under the gallery, where the work is done; and how the gun-house can be heard down here
  D.toolWall(b, { at: [x[0] + 0.02, y + 1.0, 11.7], ry: W, w: 2.2, h: 1.4, gone: [5] });
  D.toolChest(b, { at: [x[0] + 0.5, y, 13.7], ry: W, open: 1 });
  D.cableReel(b, { at: [10.5, y, 9.7], ry: 1.4 });
  D.speakingTubes(b, { at: [x[0] + 0.02, 0, 15.2], ry: W, n: 2, top: 3.2, labels: ['GUN', 'MESS'] });
  sign(b, 'IF IT STOPS, SHOUT.', { at: [x[1] - 0.02, y + 2.5, 14.9], ry: E, h: 0.24, w: 1.2, style: 'plate' });
  sign(b, 'IF IT STARTS, SHOUT.', { at: [x[1] - 0.02, y + 2.2, 14.9], ry: E, h: 0.24, w: 1.2, style: 'plate' });
  sign(b, 'BATTERY SIX. SHELLS UP. CREW DOWN.', { at: [x[0] + 0.02, 2.4, 14.1], ry: W, h: 0.2, w: 1.7, style: 'stencil' });
  b.box('iron', { at: [LEDGE[0], LEDGE[1] - 0.05, LEDGE[2]], size: [0.42, 0.05, 0.7], tint: 'soot', bevel: 0.01 });
  for (const s of [-1, 1])
    b.box('iron', { at: [x[0] + 0.1, LEDGE[1] - 0.25, LEDGE[2] + s * 0.25], size: [0.16, 0.2, 0.03], tint: 'soot', bevel: 0.004 });
}

/** A gallery at the height of the door, and two flights down from it. */
function ironwork(b) {
  const g = GALLERY;
  const w = g.x[1] - g.x[0];
  D.platform(b, {
    at: [(g.x[0] + g.x[1]) / 2, 0, (g.z[0] + g.z[1]) / 2],
    size: [w, g.z[1] - g.z[0]],
    legs: 0,
    rails: 'en',
    gaps: { n: [[0, STEPS.w + 0.06]] }, // measured from its west end
  });
  D.ironStairs(b, { at: [g.x[0] + STEPS.w / 2, LANDING.y, LANDING.z[1]], ry: S, ...STEPS });
  const l = LANDING;
  D.platform(b, { at: [(l.x[0] + l.x[1]) / 2, l.y, (l.z[0] + l.z[1]) / 2], size: [l.x[1] - l.x[0], l.z[1] - l.z[0]], legs: 0, rails: '' });
  D.ironStairs(b, { at: [l.x[1] + STEPS.run, SHAFT.y, (l.z[0] + l.z[1]) / 2], ry: W, ...STEPS });
}

function marks(L, foot) {
  const m = (n, x, y, z, yaw = 0) => L.mark(n, x, y, z, yaw);
  const [cx, cy, cz] = CAR;
  L.mark('foot', ...foot);
  m('start', 0.2, cy, LOW.z[0] + 2.9, 0);
  m('car', cx, cy + 0.8, cz, 0);
  m('top', 0, 0, TOP.z[1] - 1.1, 0);
  m('messdoor', 0, 0, MESS.z[1] - 0.6, 0);
  m('mess', 0, 0, 12.4, 0.2);
  m('neck', 0, 0, 7.3, 0);
  m('shaftdoor', 2.7, 0, SHAFT.door, E);
  m('gallery', 4.9, 0, SHAFT.door, E);
  m('locker', BAY.at[0], 0, BAY.at[2] - 1.0, S);
  m('landing', 4.5, LANDING.y, 8.2, E);
  m('floor', 7.8, SHAFT.y, 12.2, E);
  m('lever', STAND.at[0] - 0.75, SHAFT.y, STAND.at[2], E);
  m('tea', -0.55, 0, 10.9, W);
  // the crew
  m('sprake', LOW.x[0] + 0.45, cy, LOW.z[0] + 2.5, E);
  m('t-mess', 0.5, 0, 10.5, S);
  m('b-mess', STOVE[0] + 0.72, 0, STOVE[2] + 0.58, 0.92);
  m('t-neck', 0.62, 0, 8.75, S);
  m('t-gun', 1.75, 0, 4.0, 0.5);
  m('t-kettle', 1.02, 0, 4.98, 0.55); // either side of the way out, and neither of them in it
  m('b-kettle', -1.2, 0, 4.9, -0.6);
  m('b-gun', -2.35, 0, 3.55, -0.6);
  m('t-tea', 0.6, 0, 11.6, W);
  m('t-door', 0.75, 0, 14.6, W);
  m('sleeper', SOFA.at[0] - 0.46, 0.46, SOFA.at[2], 0);
  m('g-one', TABLE.at[0] - 0.78, 0, 10.35, E);
  m('g-two', TABLE.at[0] - 0.78, 0, 11.6, E);
  ticks(m);
}

/** Round the cradle, and where the rest of them fall. */
function ticks(m) {
  const { y } = SHAFT;
  m('tick1', 9.6, y, 11.3, W);
  m('tick2', 9.3, y, 12.2, W);
  m('tick3', 9.6, y, 13.1, W);
  m('tick4', 9.9, y, 10.7, W);
  m('tick5', 8.9, y, 12.8, W);
  // behind whoever is on the stairs
  m('behind1', 4.9, 0, 13.4, 0);
  m('behind2', 5.2, 0, 14.6, 0);
  m('behind3', 7.4, y, 11.6, W);
  // all round whoever is on the floor
  m('drop1', 7.0, y, 13.6, W);
  m('drop2', 8.2, y, 14.4, W);
  m('drop3', 6.4, y, 11.0, E);
  m('drop4', 9.4, y, 10.2, W);
  m('drop5', 7.8, y, 10.6, W);
  // out of the works
  m('hole1', 9.9, y, 11.6, W);
  m('hole2', 9.9, y, 12.8, W);
  m('hole3', 9.7, y, 13.6, W);
}
