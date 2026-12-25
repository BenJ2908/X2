// Builds Battery Six, still, and names the places in it.
import { Plan, crate, sign } from '../../gfx/kit.js';
import * as D from '../../gfx/decks/works.js';
import { gunHouse } from '../../modes/turret/house.js';
import { BAY, CAR, GALLERY, GUN, HOIST, LANDING, LEDGE, LEN, LOW, MESS, NECK, SHAFT, STAND, STEPS, STOVE, TABLE, TOP } from './map.js';

const E = -Math.PI / 2; // looking east, or standing against an east wall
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
  p.room('neck', { ...NECK, y: 0, style: 'battery', reverb: 'room', cove: 0.4, label: 'Ears' });
  p.room('mess', { ...MESS, y: 0, style: 'battery', reverb: 'room', label: 'Gunners’ Mess' });
  const [hx, , hz] = HOIST.at;
  p.room('shaft', { ...SHAFT, style: 'battery', shaft: true, holes: [[hx - 0.6, hz - 0.8, hx + 0.04, hz + 0.8]], reverb: 'hall', label: 'Hoist Shaft' });
  p.cut('neck', 'n', { at: 0, w: 1.66, h: 2.05, y0: 0, kind: 'hole' });
  p.link('neck', 'mess', { w: 1.4, h: 2.1, at: 0, trim: 'bottle' });
  p.link('mess', 'top', { w: 1.6, h: 2.2, at: 0, trim: 'bottle' });
  p.link('mess', 'shaft', { w: 1.3, h: 2.1, at: SHAFT.door, y0: 0, door: { type: 'heavy', locked: true }, id: 'shaft' });
  p.cut('low', 'n', { at: 0, w: 2.8, h: 3, y0: 0, kind: 'louvre' });
  p.cut('top', 's', { at: 0, w: 2.8, h: 3, y0: 0, kind: 'louvre' });
  p.build();
}

function low(b) {
  sign(b, 'BATTERY SIX.\nSTAND WELL BACK.\nFURTHER.', { at: [-2.2, LOW.y + 1.5, LOW.z[0] + 0.02], h: 0.5, w: 1.1, style: 'plate' });
  crate(b, { at: [2.6, LOW.y, LOW.z[0] + 3.6], ry: 0.2, size: [0.8, 0.6, 0.8], label: 'CHEESE' });
}

function top(b) {
  sign(b, 'PLEASE KNOCK LOUDLY.\nNO, LOUDER.', { at: [-1.75, 1.5, TOP.z[0] + 0.02], h: 0.4, w: 1.3, style: 'plate' });
}

function neck(b) {
  sign(b, 'EARS', { at: [NECK.x[0] + 0.01, 1.75, 6.95], ry: W, h: 0.22, w: 0.6, style: 'plate' });
}

function mess(b) {
  D.gunnersTable(b, TABLE);
  D.bunkRack(b, { at: [MESS.x[0] + 0.02, 0, 14.9], ry: W });
  D.messStove(b, { at: STOVE, pipe: MESS.h });
  D.scoreBoard(b, { at: [MESS.x[1] - 0.02, 1.32, 11.6], ry: E });
  D.roundRack(b, { at: [MESS.x[0] + 0.02, 0, 9.4], ry: W, w: 1.6 });
  D.coatPegs(b, { at: [1.9, 1.7, MESS.z[1] - 0.02], ry: S, w: 1.4, coats: ['bottle', 'slate', null] });
  sign(b, 'IT IS VERY QUIET IN HERE.\nWE THINK.', { at: [-2.1, 1.55, MESS.z[0] + 0.02], h: 0.36, w: 1.4, style: 'plate' });
  sign(b, 'HOIST', { at: [MESS.x[1] - 0.02, 2.4, SHAFT.door], ry: E, h: 0.26, w: 0.8, style: 'stencil' });
}

function shaft(b) {
  const { y } = SHAFT;
  D.hoistFrame(b, HOIST);
  D.feedStand(b, STAND);
  D.lockerBay(b, { at: BAY.at, ry: BAY.ry, n: BAY.n, first: 5, gap: [5 + BAY.green], tint: 'oxide' });
  const g = GALLERY;
  const w = g.x[1] - g.x[0];
  D.platform(b, {
    at: [(g.x[0] + g.x[1]) / 2, 0, (g.z[0] + g.z[1]) / 2],
    size: [w, g.z[1] - g.z[0]],
    legs: 0,
    rails: 'en',
    gaps: { n: [[-w / 2, STEPS.w - w / 2 + 0.06]] },
  });
  D.ironStairs(b, { at: [g.x[0] + STEPS.w / 2, LANDING.y, LANDING.z[1]], ry: S, ...STEPS });
  const l = LANDING;
  D.platform(b, {
    at: [(l.x[0] + l.x[1]) / 2, l.y, (l.z[0] + l.z[1]) / 2],
    size: [l.x[1] - l.x[0], l.z[1] - l.z[0]],
    legs: 0,
    rails: '',
  });
  D.ironStairs(b, { at: [l.x[1] + STEPS.run, y, (l.z[0] + l.z[1]) / 2], ry: W, ...STEPS });
  // nobody goes down the hole the chains go down
  b.wall({ at: [HOIST.at[0] - 0.3, y, HOIST.at[2]], size: [0.7, SHAFT.h, 1.7], see: true, shot: false, noBake: true });
  D.roundRack(b, { at: [9.2, y, SHAFT.z[1] - 0.02], ry: S, w: 1.7, rows: 2 });
  crate(b, { at: [7.4, y, 15.7], ry: 0.3, size: [0.8, 0.7, 0.8], label: 'LIDS' });
  b.box('iron', { at: [LEDGE[0], LEDGE[1] - 0.05, LEDGE[2]], size: [0.36, 0.05, 0.6], tint: 'soot', bevel: 0.01 });
}

function marks(L, foot) {
  const m = (n, x, y, z, yaw = 0) => L.mark(n, x, y, z, yaw);
  const [cx, cy, cz] = CAR;
  L.mark('foot', ...foot);
  m('start', cx, cy + 0.8, cz, 0.35);
  m('car', cx, cy, cz + 1.8, 0);
  m('top', 0, 0, 19.6, 0);
  m('messdoor', 0, 0, 16.0, 0);
  m('mess', -0.3, 0, 12.6, 0.6);
  m('neck', 0, 0, 7.3, 0);
  m('seat', 0, 0, 3.5, 0);
  m('shaftdoor', 3.2, 0, SHAFT.door, E);
  m('gallery', 5.5, 0, SHAFT.door, E);
  m('locker', BAY.at[0], 0, BAY.at[2] - 1.0, S);
  m('floor', 8.4, SHAFT.y, 12.2, E);
  m('lever', STAND.at[0] - 0.75, SHAFT.y, STAND.at[2], E);
  m('tea', -0.75, 0, 11.4, W);
  // Threlkeld and Bao
  m('t-mess', -0.55, 0, 10.4, S - 0.25);
  m('b-mess', STOVE[0] - 0.75, 0, STOVE[2] + 0.35, S + 0.5);
  m('t-neck', 0.62, 0, 8.75, S);
  m('t-gun', 1.75, 0, 4.0, 0.5);
  m('b-gun', -2.35, 0, 3.55, -0.6);
  m('t-tea', 0.7, 0, 12.2, W);
  m('t-door', 0.75, 0, 15.6, W);
  m('sleeper', -3.55, 0.52, 14.9, 0);
  // Ticks: round the cradle, and where the rest of them fall
  m('tick1', 9.9, SHAFT.y, 11.3, W);
  m('tick2', 9.6, SHAFT.y, 12.2, W);
  m('tick3', 9.9, SHAFT.y, 13.1, W);
  m('tick4', 10.2, SHAFT.y, 10.7, W);
  m('tick5', 9.2, SHAFT.y, 12.8, W);
  m('drop1', 7.6, SHAFT.y, 11.4, W);
  m('drop2', 8.6, SHAFT.y, 13.9, W);
  m('drop3', 7.2, SHAFT.y, 13.4, W);
  m('drop4', 9.2, SHAFT.y, 10.2, W);
  m('drop5', 5.4, 0, 13.0, 0);
}
