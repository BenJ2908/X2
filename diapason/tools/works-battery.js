// Battery Six, as a level author might lay it out: up the outer tine in the funicular, through the mess, into the hoist shaft.
import { Plan, sign, crate } from '../src/gfx/kit.js';
import * as W from '../src/gfx/decks/works.js';
import { Lever } from '../src/world/toys.js';

const LEN = 24;
const CAR = [0, 0, 24]; // the car at the bottom; the top platform's edge is at z = 24 - 24 - 2.4, y = 13.6
const Y = LEN / 2 + 1.6;
const HOIST = { at: [0, Y, -21.9], down: 9, up: 9.4 };
const BAY = { at: [2.77, Y, -17.6], ry: -Math.PI / 2, n: 3 };
export default {
  id: 'works-battery',
  ambient: [0.018, 0.017, 0.016],
  sky: [[0.03, 0.022, 0.016], [0.004, 0.004, 0.006]], // prettier-ignore
  fog: { color: [0.05, 0.04, 0.03], density: 0.006 },
  build(b, L) {
    const p = new Plan(b, L);
    p.room('low', { x: [-3.4, 3.4], z: [26.4, 31.4], h: 3.4, style: 'yoke', title: 'TINE FOOT', reverb: 'room' });
    p.room('top', { x: [-3.4, 3.4], y: Y, z: [-6.4, -2.4], h: 3.4, style: 'yoke', title: 'BATTERY SIX', reverb: 'room' });
    p.room('mess', { x: [-3.6, 3.6], y: Y, z: [-15, -6.8], h: 3.1, style: 'battery', reverb: 'room', label: 'Gunners’ Mess' });
    p.room('shaft', {
      x: [-2.8, 2.8],
      y: Y,
      z: [-22, -15.4],
      h: 9.6,
      style: 'battery',
      shaft: true,
      holes: [[-0.8, -22, 0.8, -21.35]],
      reverb: 'hall',
      label: 'Hoist Shaft',
    });
    p.link('top', 'mess', { w: 1.5, h: 2.2, at: 0, trim: 'bottle' });
    p.link('mess', 'shaft', { w: 1.5, h: 2.2, at: 0, trim: 'bottle' });
    p.cut('low', 'n', { at: 0, w: 2.8, h: 3, y0: 0, kind: 'louvre' });
    p.cut('top', 's', { at: 0, w: 2.8, h: 3, y0: 0, kind: 'louvre' });
    L.cell('tine', { box: [-3, -4, -2.4, 4, Y + 5, 26.4], sky: true, reverb: 'hall', label: 'The Outer Tine' });
    p.build();
    L.portal('low', 'tine', [-1.4, 0, 26, 1.4, 3, 26.8]);
    L.portal('top', 'tine', [-1.4, Y, -2.8, 1.4, Y + 3, -2]);
    b.inCell('tine', () => W.funicularWay(b, { at: CAR, len: LEN }));
    b.inCell('mess', () => {
      W.gunnersTable(b, { at: [0.2, Y, -10.8], ry: Math.PI / 2 });
      W.bunkRack(b, { at: [-3.58, Y, -12.6], ry: Math.PI / 2 });
      W.messStove(b, { at: [3.05, Y, -13.9], pipe: 3.05 });
      W.scoreBoard(b, { at: [3.58, Y + 1.32, -10.6], ry: -Math.PI / 2 });
      W.roundRack(b, { at: [-3.58, Y, -8.6], ry: Math.PI / 2, w: 1.9 });
      W.coatPegs(b, { at: [3.58, Y + 1.7, -8], ry: -Math.PI / 2, w: 1.5, coats: ['bottle', 'slate', null] });
      crate(b, { at: [-2.9, Y, -14.4], ry: 0.1, size: [0.8, 0.6, 0.8], label: 'CHEESE' });
      sign(b, 'PLEASE KNOCK LOUDLY.\nNO, LOUDER.', { at: [-1.7, Y + 1.5, -6.82], ry: Math.PI, h: 0.4, w: 1.3, style: 'plate' });
      sign(b, 'IT IS VERY QUIET IN HERE.\nWE THINK.', { at: [1.9, Y + 1.5, -14.98], h: 0.36, w: 1.4, style: 'plate' });
    });
    b.inCell('shaft', () => {
      W.hoistFrame(b, HOIST);
      W.feedStand(b, { at: [-2.1, Y, -20.4], ry: Math.PI / 2 });
      W.lockerBay(b, { ...BAY, first: 1, gap: [2] });
      W.roundRack(b, { at: [2.78, Y, -20.2], ry: -Math.PI / 2, w: 1.7, rows: 2 });
      W.ironStairs(b, { at: [-2.05, Y, -16.8], rise: 3.2, run: 3.4, w: 1 });
      W.platform(b, { at: [0, Y + 3.2, -20.75], size: [5.4, 1.1], rails: 's', gaps: { s: [[0.1, 1.2]] } });
      sign(b, 'HOIST', { at: [1.9, Y + 1.9, -21.97], h: 0.36, w: 1.2, style: 'stencil' });
      crate(b, { at: [1.2, Y, -16.2], ry: 0.5, size: [0.8, 0.7, 0.8], label: 'LIDS' });
    });
    L.mark('start', 0, 0, 30, 0);
  },
  lab(G, L) {
    const car = new W.Funicular(L, { at: CAR, len: LEN, open: 'bottom' });
    const hoist = new W.Hoist(L, HOIST);
    const lever = new Lever(L, { at: [-2.1 + 0.16, Y + 1.05, -20.4], ry: Math.PI / 2, label: 'Free the feed' });
    const [x, , z] = W.lockerAt(1, BAY.n);
    void x;
    const door = new W.Hinged(L, {
      at: [BAY.at[0] - z, Y + W.lockerAt(1, BAY.n)[1], BAY.at[2] + W.lockerAt(1, BAY.n)[0]],
      ry: BAY.ry,
      w: 0.45,
      h: 1.84,
      build: (m) => W.lockerDoor(m),
      label: 'Open the locker',
    });
    door.set(0.8);
    window.WK = { car, hoist, lever, door };
  },
};

export const samples = [
  ['gunnersTable', (b) => W.gunnersTable(b), { az: 0.5, el: 0.4 }],
  ['bunkRack', (b) => W.bunkRack(b), { az: 0.4 }],
  ['messStove', (b) => W.messStove(b), { az: 0.4 }],
  ['scoreBoard', (b) => W.scoreBoard(b), {}],
  ['round (model)', (b) => W.round(b), { model: true }],
  ['roundRack 1.6 m, 2 rows', (b) => W.roundRack(b, { rows: 2 }), { az: 0.5 }],
  ['hoistFrame 15 m', (b) => W.hoistFrame(b, { down: 1, up: 3 }), { az: 0.5 }],
  ['hoistCradle (model)', (b) => W.hoistCradle(b), { model: true, az: 0.5 }],
  ['feedStand', (b) => W.feedStand(b), { az: 0.4 }],
  ['funicularCar (model)', (b) => W.funicularCar(b), { model: true, az: 0.9, el: 0.3 }],
  ['funicularGate (model)', (b) => W.funicularGate(b), { model: true, az: 0.4 }],
  ['funicularWay 24 m', (b) => W.funicularWay(b, { len: 24 }), { az: 0.9, el: 0.4 }],
];

export const walks = [
  ['bottom platform into the car', [[0, 0, 30], [0, 25.6], [0, 23.6], [0, 22.1]]],
  ['mess, shaft, up to the landing', [[0, 13.6, -4], [0, -7.4], [2.3, -9], [2.3, -12.6], [0, -14.2], [0, -16.2], [-1.6, -16.1], [-2.05, -16.2], [-2.05, -20.7], [1.5, -20.7]]],
]; // prettier-ignore
/** The car standing at the bottom, for tools/works-walk.mjs. */
export const extra = () =>
  W.funicularCols().map((k) => {
    const [u, v] = [Math.cos(k.tilt || 0), Math.sin(k.tilt || 0)];
    return {
      type: 'box',
      c: k.c.map((q, i) => q + CAR[i]),
      h: k.h,
      ax: [
        [1, 0, 0],
        [0, u, v],
        [0, -v, u],
      ],
      see: k.see,
      surf: k.surf,
    };
  });
