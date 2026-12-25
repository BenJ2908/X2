// The Bellows: a hall of white tile and black iron with a lung thirty metres high in it, and the lift that is fed by it.
import { floorSign, sign } from '../../gfx/kit.js';
import {
  bridge, buildLung, floodlight, floorDrain, gallery, haloRing, highbay, ironStairs, platform, pressureDial, puddle, speakingTubes, swanLamp, windTrunk, // prettier-ignore
} from '../../gfx/decks/works.js'; // prettier-ignore
import { fanFrames } from './fans.js';
import { BRIDGE1, FEEDERS, G1, G2, HALL, LUNG, NOOKS, P, SHAFT, STOPS, TOP, WEIGHTS, Y } from './map.js';

const PI = Math.PI;
const IRON = 0x262b2a;
const DOOR = { type: 'heavy', tint: 'oxblood', auto: false };

export function bellowsRooms(p) {
  p.room('bellows', { ...HALL, y: P, style: 'pedal', bay: 9, reverb: 'hall', ambience: 'bellows', label: 'The Bellows', probe: [0, P + 12, 150] });
  p.room('blowers', { x: [-4, 4], z: [160.5, 170], y: P, h: 3.6, style: 'pedal', reverb: 'room', label: 'Pedal' });
  p.link('bellows', 'blowers', { w: 2.8, h: 2.8, door: { type: 'louvre', tint: 'bottle' }, id: 'pedal-door' });
  for (const n of NOOKS) {
    p.room(n.id, { x: n.x, z: n.z, y: n.y, h: 3, style: 'pedal', reverb: 'room', lamp: 4 });
    if (n.y === P) p.link('bellows', n.id, { at: n.at, w: 2, h: 2.4, door: DOOR, id: `door-${n.id}` });
    else upper(p, n);
  }
  p.cut('bellows', 'n', { at: 0, y0: TOP - P, w: SHAFT.w - 0.5, h: 3.4 });
}
/** The two little rooms at the ends of the first gallery: their floor is seven metres above the hall's, so the plan cannot join them by itself. */
function upper(p, n) {
  const o = { at: n.at, w: 1.6, h: 2.3 };
  p.cut('bellows', 'n', { ...o, y0: G1 - P });
  p.cut(n.id, 's', o);
}

export function bellowsHall(b, L) {
  buildLung(b, L, 'lung', { cell: 'bellows', ...LUNG, floods: 95 });
  FEEDERS.forEach((at, i) =>
    buildLung(b, L, `feeder${i}`, { cell: 'bellows', at, w: 2.6, d: 4, h: 4, pleats: 7, base: 0.5, low: 0.35, tint: 0x7a3a34, weights: true }),
  );
  b.inCell('bellows', () => {
    galleries(b);
    floor(b);
    signs(b);
    floodlight(b, { at: [-15.2, P, 109.4], ry: 0.62, tilt: 0.7, power: 80, range: 40, angle: 0.6 });
    for (const n of NOOKS.slice(2)) lining(b, L, n);
  });
  b.inCell('blowers', () => lowShelf(b));
  shaft(b, L);
  marks(L);
}

function galleries(b) {
  const g = { side: [0, 131], w: 2.2, brackets: 7, tint: IRON };
  // west and east, seven metres up, with a bridge between them behind the lung
  gallery(b, [-19.4, G1, 158], [-19.4, G1, 106.1], { ...g, gaps: [[34.6, 37], [43.7, 46.3]], ends: 'p' }); // prettier-ignore
  gallery(b, [19.4, G1, 158], [19.4, G1, 106.1], { ...g, gaps: [[10.2, 12.6], [43.7, 46.3]], ends: 'p' }); // prettier-ignore
  bridge(b, [-17.4, G1, BRIDGE1], [17.4, G1, BRIDGE1], { w: 2.6, tint: IRON });
  // up from the floor on the right
  platform(b, { at: [16.2, G1, 146.6], size: [2, 2.2], rails: 'nw', legs: 7.2, tint: IRON });
  ironStairs(b, { at: [16.2, P, 157.2], rise: 7.2, run: 9.5, w: 1.7, tint: IRON, tread: 'slate', nose: 'steel' });
  // and from the first gallery on the left up to the one beside the lung
  platform(b, { at: [-16.2, G1, 122.2], size: [2, 2.4], rails: 'en', legs: 7.2, tint: IRON });
  ironStairs(b, { at: [-16.2, G1, 123.4], ry: PI, rise: 9.9, run: 12.2, w: 1.7, tint: IRON, tread: 'slate', nose: 'steel' });
  platform(b, { at: [-16.2, G2, 137], size: [3.4, 2.8], rails: 'nesw', gaps: { n: [[0.8, 2.6]], e: [[0.35, 2.45]] }, legs: 17, tint: IRON });
  bridge(b, [-14.6, G2, 137], [-7.3, G2, 137], { w: 2, tint: IRON });
  // the landing at the top, hung from the roof, and the way across to the lift
  platform(b, { at: [0, TOP, 119.3], size: [7.4, 4.8], rails: 'ewn', gaps: { n: [[2.4, 5]] }, tint: IRON }); // prettier-ignore
  bridge(b, [0, TOP, 117.1], [0, TOP, 105.9], { w: 2.4, tint: IRON });
  const top = P + HALL.h;
  for (const [x, z] of [[-3.6, 121.6], [3.6, 121.6], [-3.6, 117], [3.6, 117], [-1.3, 111.5], [1.3, 111.5]]) // prettier-ignore
    b.cyl('iron', { at: [x, TOP, z], r: 0.035, h: top - TOP, seg: 6, caps: false, tint: 'soot' });
}

function floor(b) {
  for (const [x, z, ry, n] of WEIGHTS) weight(b, x, z, ry, n);
  windTrunk(b, { at: [-8.6, P, 129.5], ry: PI / 2, len: 10.6 });
  for (const s of [-1, 1]) floorDrain(b, { at: [s * 5.2, P, 150], size: [0.4, 16] });
  for (const [x, z, w, h, v] of [[3.8, 155, 3.2, 2.2, 0], [-6.2, 147, 3, 2.4, 1], [9.4, 134, 3.2, 2.6, 2], [0.4, 143.6, 2.4, 1.4, 1]]) puddle(b, { at: [x, P, z], w, h, v }); // prettier-ignore
  floorSign(b, 'STAND HERE\nTO BE BLOWN OVER', { at: [0, P, 150.8], h: 1.4, w: 4.2, style: 'paint' });
  speakingTubes(b, { at: [-6.6, P, 159.95], ry: PI, n: 5, top: 6 });
  pressureDial(b, { at: [0, P + 9.6, 106.05], r: 1.5, name: 'EIGHT BELLS', hand: true });
  pressureDial(b, { at: [0, P + 7.4, 159.95], ry: PI, r: 1.2, name: 'PEDAL', hand: false });
  highbay(b, { at: [0, P + 25, 146], drop: 8.4, power: 56, range: 32 });
  haloRing(b, { at: [0, TOP + 5.9, 119.4], r: 1.2, power: 16, range: 12 });
  for (const [x, z, ry] of [[-19.9, 126, PI / 2], [-19.9, 152, PI / 2], [19.9, 130, -PI / 2], [19.9, 153, -PI / 2]]) // prettier-ignore
    swanLamp(b, { at: [x, G1 + 2.3, z], ry, power: 8, range: 9 });
  floodlight(b, { at: [0, P, 158.8], ry: PI, tilt: 0.62, power: 90, range: 40, angle: 0.55 });
  fanFrames(b);
  for (const s of STOPS) post(b, s);
}
/** Where the cups go. Everybody has done as they were asked, and it was a small shelf. */
function lowShelf(b) {
  b.at({ x: -3.86, y: P, z: 164.6, ry: PI / 2 }, () => {
    b.box('walnut', { at: [0, 0.34, 0.16], size: [2.5, 0.05, 0.3], bevel: 0.012 });
    for (const x of [-1.05, 0, 1.05]) b.box('iron', { at: [x, 0.1, 0.13], size: [0.04, 0.24, 0.24], tint: 'soot', bevel: 0.008 });
    const cup = (x, y, z, i) => b.cyl('enamel', { at: [x, y, z], r: 0.045, r2: 0.05, h: 0.1, seg: 9, tint: ['ivory', 'bottle', 'cream', 'oxblood'][(i * 5) % 4] }); // prettier-ignore
    for (let i = 0; i < 26; i++) cup(-1.16 + (i % 13) * 0.193, 0.39, 0.09 + Math.floor(i / 13) * 0.13, i);
    for (let i = 0; i < 11; i++) cup(-0.98 + (i % 11) * 0.193, 0.49, 0.15, i + 2);
    for (let i = 0; i < 9; i++) cup(-1.3 + i * 0.31 + Math.sin(i * 9) * 0.06, 0, 0.5 + Math.abs(Math.sin(i * 4)) * 0.22, i);
    sign(b, 'LOW SHELF', { at: [0, 0.72, 0.01], w: 0.9, h: 0.2, style: 'plate' });
    sign(b, 'HIGH SHELF\n(CLOSED DURING STRIKES)', { at: [0, 1.62, 0.01], w: 1.3, h: 0.34, style: 'plate' });
    b.box('walnut', { at: [0, 1.5, 0.13], size: [2.5, 0.04, 0.26], bevel: 0.012 });
  });
}
/** An iron counterweight: slabs with their weight cast in them, on a trolley nobody has moved since. Something heavy to be behind. */
function weight(b, x, z, ry, n) {
  b.at({ x, y: P, z, ry }, () => {
    b.box('iron', { at: [0, 0.02, 0], size: [2.1, 0.16, 1.1], tint: 'soot', bevel: 0.02 });
    for (let i = 0; i < n; i++)
      b.box('iron', { at: [(i % 2) * 0.05 - 0.02, 0.18 + i * 0.5, 0], size: [1.9, 0.47, 0.95], tint: IRON, bevel: 0.045, seg: 0.8 });
    const top = 0.18 + n * 0.5;
    for (const s of [-1, 1]) b.cyl('steel', { at: [s * 0.6, 0.1, 0], r: 0.045, h: top + 0.12, seg: 10 });
    sign(b, 'HALF A TON', { at: [0, top - 0.44, 0.482], w: 0.9, h: 0.24, style: 'plate' });
    b.wall({ at: [0, 0, 0], size: [2, top, 1], surf: 'metal' });
  });
}
/** What the big brass handles stand in. The handles themselves move, so they are hung in setup. */
function post(b, { at, ry }) {
  b.at({ x: at[0], y: at[1], z: at[2], ry }, () => {
    b.box('iron', { size: [0.9, 0.12, 0.62], tint: 'soot', bevel: 0.03 });
    b.box('walnut', { at: [0, 0.12, 0], size: [0.72, 1.34, 0.44], bevel: 0.03, seg: 0.8 });
    b.box('brass', { at: [0, 0.3, 0.222], size: [0.56, 1.0, 0.012], bevel: 0.006 });
    b.box('walnut', { at: [0, 1.46, 0], size: [0.84, 0.08, 0.56], bevel: 0.02 });
    b.glow('sphere', { at: [0, 1.68, 0], r: 0.11, tint: 0xffd9a0, power: 5, seg: 12, rings: 8 });
    b.light({ at: [0, 1.7, 0.3], color: 0xffcf94, power: 9, range: 9, size: 0.15 });
    b.wall({ at: [0, 0, 0], size: [0.84, 1.54, 0.6], surf: 'wood', noNav: true }); // or the way to it would end on top of it
  });
}

function signs(b) {
  sign(b, 'NO WHISTLING.\nIT GETS IN.', { at: [4.6, P + 1.7, 159.94], ry: PI, h: 0.5, w: 1.5, style: 'plate' });
  sign(b, 'BREATHING IN: WALK.\nBREATHING OUT: DO NOT WALK.', { at: [2.6, P + 1.5, 159.94], ry: PI, h: 0.5, w: 2.1, style: 'plate' });
  sign(b, 'MIND THE GAP.\nIT COMES AND GOES.', { at: [-9.2, G2 + 0.35, 138.2], ry: 0, h: 0.42, w: 1.5, style: 'plate' });
  sign(b, 'LIFT TO THE CHOIR', { at: [0, TOP + 3.55, 106.06], h: 0.42, w: 2.6, style: 'plate' });
}

/** Lining of an opening between the hall and a room whose floor is higher. */
function lining(b, L, n) {
  const [y, w, h] = [n.y, 1.6, 2.3];
  const [z0, z1] = [n.z[1], HALL.z[0]];
  const q = (p) => b.quad('tile', { p, tint: 'cream', seg: 1.2 });
  const [a, c] = [n.at - w / 2, n.at + w / 2];
  q([[a, y, z1], [a, y, z0], [a, y + h, z0], [a, y + h, z1]]); // prettier-ignore
  q([[c, y, z0], [c, y, z1], [c, y + h, z1], [c, y + h, z0]]); // prettier-ignore
  q([[a, y + h, z0], [c, y + h, z0], [c, y + h, z1], [a, y + h, z1]]); // prettier-ignore
  b.quad('tread', { p: [[a, y, z1 + 0.1], [c, y, z1 + 0.1], [c, y, z0], [a, y, z0]], seg: 1 }); // prettier-ignore
  b.wall({ at: [n.at, y - 0.3, (z0 + z1) / 2], size: [w + 0.4, 0.3, z1 - z0 + 0.6], surf: 'metal' });
  const id = `door-${n.id}`;
  L.portal('bellows', n.id, [a, y, z0 - 0.05, c, y + h, z1 + 0.05], id);
  L.doorSpecs = [...(L.doorSpecs || []), { id, x: n.at, y, z: (z0 + z1) / 2, ry: 0, w, h, dep: z1 - z0, cells: ['bellows', n.id], ...DOOR }];
}

// ---- the lift shaft: from the landing at the top of the hall to the floor of the Choir ------------------------------------------------
function shaft(b, L) {
  const { x, z, w, d, y0, y1 } = SHAFT;
  const [x0, x1, z0, z1] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
  L.cell('shaft', { box: [x0, y0, z0, x1, y1, z1], reverb: 'room', label: 'Lift', probe: [x, Y + 1.6, z] });
  L.portal('bellows', 'shaft', [x0 + 0.25, TOP, z1 - 0.05, x1 - 0.25, TOP + 3.4, HALL.z[0] + 0.05]);
  L.portal('shaft', 'lobby', [x0 + 0.35, Y, 101.15, x1 - 0.35, Y + 2.9, z0 + 0.05]);
  const q = (p, o) => b.quad('tile', { p, tint: 'cream', seg: 1.2, ...o });
  b.inCell('shaft', () => {
    q([[x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1]]); // prettier-ignore
    q([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]]); // prettier-ignore
    // north: the Choir's end, with the door high up in it; south: the hall's
    const wall = (zz, turn, holeY, hw, hh) => {
      const s = turn ? -1 : 1;
      const f = (a, c, u, v) => q(s > 0 ? [[a, u, zz], [c, u, zz], [c, v, zz], [a, v, zz]] : [[c, u, zz], [a, u, zz], [a, v, zz], [c, v, zz]]); // prettier-ignore
      f(x0, x1, y0, holeY);
      f(x0, x1, holeY + hh, y1);
      f(x0, x - hw, holeY, holeY + hh);
      f(x + hw, x1, holeY, holeY + hh);
    };
    wall(z0, false, Y, w / 2 - 0.35, 2.9);
    wall(z1, true, TOP, w / 2 - 0.25, 3.4);
    b.quad('iron', { p: [[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0]], tint: 'soot', seg: 1 }); // prettier-ignore
    b.quad('iron', { p: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], tint: 'soot', seg: 1 }); // prettier-ignore
    for (const s of [-1, 1]) b.box('steel', { at: [x + s * (w / 2 - 0.05), y0, z], size: [0.08, y1 - y0, 0.12], bevel: 0.01 });
    // lamps, one every three metres, so that you can see how fast you are going
    for (let y = TOP + 4.4; y < Y - 1; y += 3)
      for (const s of [-1, 1]) {
        b.glow('box', { at: [x + s * (w / 2 - 0.03), y, z + 0.9], size: [0.05, 0.12, 0.5], tint: 0xffdca8, power: 4 });
        if (s > 0) b.light({ at: [x + 1.5, y, z + 0.9], color: 0xffd3a0, power: 6, range: 6, size: 0.2 });
      }
    b.light({ at: [x, Y + 4.6, z], color: 0xffcf94, power: 10, range: 9, size: 0.2 });
    // the bottom and the top of the way through each wall
    b.quad('tread', { p: [[x0 + 0.25, TOP, HALL.z[0] + 0.1], [x1 - 0.25, TOP, HALL.z[0] + 0.1], [x1 - 0.25, TOP, z1], [x0 + 0.25, TOP, z1]], seg: 1 }); // prettier-ignore
    b.quad('tread', { p: [[x0 + 0.35, Y, z0], [x1 - 0.35, Y, z0], [x1 - 0.35, Y, 101.1], [x0 + 0.35, Y, 101.1]], seg: 1 }); // prettier-ignore
  });
  b.wall({ at: [x, TOP - 0.3, (z1 + HALL.z[0]) / 2], size: [w, 0.3, HALL.z[0] - z1 + 0.3], surf: 'metal' });
  b.wall({ at: [x, Y - 0.3, (z0 + 101.2) / 2], size: [w, 0.3, 0.8], surf: 'metal' });
  for (const s of [-1, 1]) b.wall({ at: [x + s * (w / 2 + 0.1), y0, z], size: [0.2, y1 - y0, d + 0.4], noNav: true });
  b.wall({ at: [x, y0, z0 - 0.1], size: [w, Y - y0 - 0.02, 0.2], noNav: true });
  b.wall({ at: [x, TOP + 3.4, z1 + 0.1], size: [w, y1 - TOP - 3.4, 0.2], noNav: true });
}

function marks(L) {
  const m = (n, x, y, z, yaw = 0) => L.mark(n, x, y, z, yaw);
  m('start', 0, P, 167.6, 0);
  m('in', 0, P, 157.6, 0);
  STOPS.forEach((s, i) => m(`stop${i}`, s.at[0] + Math.sin(s.ry) * 1.1, s.at[1], s.at[2] + Math.cos(s.ry) * 1.1, s.ry));
  m('foot', 16.2, P, 158.2, 0);
  m('gallery', 18.3, G1, 144, 0);
  m('behind', 13, G1, BRIDGE1, PI / 2);
  m('up', -16.2, G1, 121.8, PI);
  m('ledge', -16.2, G2, 137, -PI / 2);
  m('edge', -7.7, G2 + 0.02, 137, -PI / 2);
  m('landing', 0, TOP, 119.1, 0);
  m('lift', SHAFT.x, TOP, SHAFT.z, 0);
  m('lift-out', SHAFT.x, Y, SHAFT.z, 0);
  // where people come from
  m('west', -22.4, P, 149.5, -PI / 2);
  m('east', 22.4, P, 136.5, PI / 2);
  m('high-west', -18.3, G1, 103.4, PI);
  m('high-east', 18.3, G1, 103.4, PI);
  m('floor-a', -12, P, 139.6, PI);
  m('floor-b', 11, P, 140, PI);
  m('floor-c', 14.6, P, 151, PI);
  m('floor-d', -14.8, P, 154, PI);
  m('up-a', -18.2, G1, 140, PI);
  m('up-b', 18.2, G1, 126, 0);
  m('up-c', -11, G1, BRIDGE1, -PI / 2);
  m('up-d', 9, G1, BRIDGE1, PI / 2);
}
