// The way in, still: the tram car, the Yoke, the punch hall and the tool crib. The Yoke's kit does most of the work.
import { sign, bench, chair, crate } from '../../gfx/kit.js';
import * as W from '../../gfx/decks/works.js';
import { CRIB, DESK, F, PUNCH, TRAM_AT, YOKE } from './map.js';

const E = -Math.PI / 2; // on an east wall, facing west
const O = Math.PI / 2; // on a west wall, facing east

export function officeRooms(p) {
  p.room('yoke', {
    x: YOKE.x,
    z: YOKE.z,
    y: F,
    h: 6.2,
    style: 'yoke',
    slot: { side: 'w', w: 4, open: ['s'] },
    title: 'THE YOKE',
    reverb: 'hall',
    ambience: 'tram',
    label: 'The Yoke',
  });
  p.room('punch', { x: PUNCH.x, z: PUNCH.z, y: F, h: 4.2, style: 'yoke', reverb: 'room', ambience: 'works', label: 'Punch Hall' });
  p.room('crib', {
    x: CRIB.x,
    z: CRIB.z,
    y: F,
    h: 3.2,
    style: 'yoke',
    lamp: 1.1,
    reverb: 'room',
    ambience: 'works',
    field: 0xb9ab8f,
    label: 'Tool Crib',
  });
  p.link('yoke', 'punch', { w: 2.4, h: 2.7, at: YOKE.door, trim: 'bottle', id: 'in', door: { type: 'louvre', locked: true } });
  p.link('punch', 'crib', { w: 2.2, h: 2.4, at: CRIB.door, trim: 'bottle', id: 'crib' });
  p.link('hall', 'punch', { w: 3.4, h: 3.2, at: 0, trim: 'bottle', id: 'strings', door: { type: 'louvre', locked: true } });
  p.cut('yoke', 's', { at: -15.2, w: 3.6, h: 4.4, y0: 0, kind: 'louvre' });
}

export function offices(b, L) {
  const [tx, ty, tz] = TRAM_AT;
  const car = [tx - 1.6, ty - 0.6, tz - 6.2, tx + 1.52, ty + 4, tz + 6.2];
  L.cell('tram', { box: car, sky: true, reverb: 'cabin', ambience: 'tram', label: 'Tram' });
  L.portal('tram', 'yoke', car, 'tram');
  // the crib has a shutter for a door: what is behind it is not drawn while it is down
  for (const [n, po] of L.cells.get('punch').links) if (n === 'crib') po.door = 'crib';
  b.inCell('tram', () => {
    W.tramCar(b, { at: TRAM_AT, straps: false, lamps: 2.6 });
    canBracket(b);
  });
  b.inCell('yoke', () => platform(b));
  b.inCell('punch', () => punch(b));
  b.inCell('crib', () => crib(b));
}

/** Where the oil can lives: on the wall over the long bench. See ride.js for the can. */
export const CAN = [TRAM_AT[0] - 1.27, F + 1.16, TRAM_AT[2] - 1.6];
function canBracket(b) {
  const [x, y, z] = CAN;
  b.box('brass', { at: [x + 0.015, y - 0.22, z], size: [0.03, 0.2, 0.24], bevel: 0.006 });
  b.box('brass', { at: [x + 0.07, y - 0.12, z], size: [0.12, 0.014, 0.16], bevel: 0.004 });
  sign(b, 'TRAM ONLY', { at: [x + 0.034, y - 0.21, z], ry: O, h: 0.07, w: 0.22, style: 'small' });
}

function platform(b) {
  const x = YOKE.x[1];
  W.tramRail(b, [TRAM_AT[0], F + 3.52, YOKE.z[0]], [TRAM_AT[0], F + 3.52, YOKE.z[1]], { up: 1.9 });
  W.stationClock(b, { at: [-9.4, F + 5.9, 50], ry: O, drop: 1.9, r: 0.36 });
  W.teaKiosk(b, { at: [x - 0.06, F, 56.4], ry: E });
  W.tramBench(b, { at: [x - 0.06, F, 40.2], ry: E, len: 3.2, tint: 'bottle' });
  W.tramBench(b, { at: [x - 0.06, F, 52.4], ry: E, len: 3.2, tint: 'bottle' });
  W.tunnelMouth(b, { at: [-15.2, F, YOKE.z[1] - 0.02], ry: Math.PI, text: 'OTTAVA PIER' });
  W.punchClock(b, { at: [x - 0.04, F, YOKE.clock], ry: E });
  sign(b, 'THE GAP IS FOUR KILOMETRES.\nDO MIND IT.', { at: [-9, F + 1.75, YOKE.z[1] - 0.02], ry: Math.PI, h: 0.6, w: 2.9, style: 'plate' });
  sign(b, 'PUNCH IN', { at: [x - 0.02, F + 2.95, YOKE.clock], ry: E, h: 0.42, w: 1.7, style: 'station' });
  sign(b, 'STAFF', { at: [x - 0.02, F + 2.95, YOKE.door], ry: E, h: 0.36, w: 1.3, style: 'station' });
  sign(b, 'LOST PROPERTY\nB FLAT (1). ENQUIRE.', { at: [-8.4, F + 1.7, YOKE.z[0] + 0.02], h: 0.5, w: 2.2, style: 'plate' });
  // somebody is moving out, or in
  crate(b, { at: [-7, F, 38], ry: 0.2, label: 'TEA' });
  crate(b, { at: [-7.1, F + 0.92, 38.1], ry: -0.1, label: 'MORE TEA' });
  // a pool of light on the clock: it is the first thing to do
  b.light({ type: 'spot', at: [x - 2.6, F + 5, YOKE.clock], dir: [0.55, -1, 0], angle: 0.5, color: 0xffe0b0, power: 34, range: 9, size: 0.2 });
}

function punch(b) {
  const [x0, x1] = PUNCH.x;
  const [z0] = PUNCH.z;
  W.lockerBay(b, { at: LOCKERS.at, ry: Math.PI, n: LOCKERS.n, first: LOCKERS.first, gap: [40], open: { 36: 1.5 }, coats: { 40: 'mustard', 36: 'slate' }, names: { 33: 'O. PELL', 38: 'NOT MINE', 41: 'STUCK SINCE MARCH', 35: 'SPARE HAT' } }); // prettier-ignore
  bench(b, { at: [2.5, F, 48.2], ry: 0, w: 1.7 });
  W.dunnockDesk(b, { at: DESK, ry: E });
  W.noticeBoard(b, { at: [x0 + 0.04, F + 1.15, 47.8], ry: O });
  W.coatPegs(b, { at: [x0 + 0.04, F + 1.72, 41.2], ry: O, w: 2 });
  W.shutterFrame(b, { at: [x1 - 0.04, F, CRIB.door], ry: E, w: 2.2, h: 2.4, text: 'TOOL CRIB' });
  W.bellPlate(b, { at: BELL, ry: E, wall: true, disc: false });
  W.stationClock(b, { at: [-1.4, F + 4.2, 42], ry: O, drop: 0.6, r: 0.26 });
  sign(b, 'STRINGS', { at: [0, F + 3.5, z0 + 0.02], h: 0.42, w: 1.9, style: 'station' });
  sign(b, 'EARS IN. HATS OFF.\nSTAND WHERE THE STRINGS ARE NOT.', { at: [-3.2, F + 1.7, z0 + 0.02], h: 0.46, w: 1.7, style: 'plate' });
  stove(b);
  chair(b, { at: TEA_CHAIR, ry: 1.3 });
}
export const LOCKERS = { at: [0.7, F, PUNCH.z[1] - 0.02], n: 12, first: 31 };
export const BELL = [PUNCH.x[1] - 0.04, F, 41.7];
export const TEA_CHAIR = [-0.1, F, 45.6];
/** Where the kettle stands. */
export const KETTLE = [4.12, F + 0.94, 46.6];

function stove(b) {
  const [x, y, z] = KETTLE;
  b.box('iron', { at: [x, F + 0.1, z], size: [0.62, 0.8, 0.7], tint: 'ink', bevel: 0.04, solid: true });
  for (const [dx, dz] of [[-0.24, -0.28], [0.24, -0.28], [-0.24, 0.28], [0.24, 0.28]]) b.box('iron', { at: [x + dx, F, z + dz], size: [0.07, 0.1, 0.07], tint: 'ink', bevel: 0.01 }); // prettier-ignore
  b.box('brass', { at: [x, y - 0.055, z], size: [0.66, 0.03, 0.74], bevel: 0.01 });
  b.cyl('iron', { at: [x, y - 0.022, z], r: 0.17, h: 0.02, seg: 16 });
  b.box('iron', { at: [x - 0.315, F + 0.3, z], size: [0.02, 0.32, 0.42], tint: 'soot', bevel: 0.006 });
  for (let i = 0; i < 4; i++) b.glow('box', { at: [x - 0.328, F + 0.36 + i * 0.06, z], size: [0.006, 0.02, 0.32], tint: 0xff8a3c, power: 3.4 });
  b.cyl('iron', { at: [x + 0.16, y, z + 0.2], r: 0.06, h: F + 4.2 - y, seg: 10, tint: 'ink' });
  b.light({ at: [x - 0.7, F + 0.5, z], color: 0xff9a4c, power: 1.6, range: 3, size: 0.2 });
}

/** The crib: tools, bins, and one long thing on a rack with a light on it. */
export const RACK = { at: [CRIB.x[1] - 0.04, F, CRIB.door], ry: E, slot: 1 };
function crib(b) {
  W.gunRack(b, { at: RACK.at, ry: RACK.ry });
  W.toolWall(b, { at: [7.6, F + 0.95, CRIB.z[1] - 0.04], ry: Math.PI, w: 3.3 });
  W.binShelves(b, { at: [7.6, F, CRIB.z[0] + 0.02], w: 3 });
  W.cribCounter(b, { at: [6.6, F, 40.72], ry: Math.PI, w: 1.6 });
  b.light({
    type: 'spot',
    at: [CRIB.x[1] - 1.7, F + 3.05, CRIB.door],
    dir: [0.86, -1, 0],
    angle: 0.52,
    color: 0xfff0d0,
    power: 46,
    range: 7,
    size: 0.06,
  });
}
