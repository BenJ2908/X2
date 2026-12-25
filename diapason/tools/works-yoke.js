// The Yoke: tram, platform, punch hall, tool crib. Watch One's front door.
import { Plan, sign, bench, chair, STYLES } from '../src/gfx/kit.js';
import * as W from '../src/gfx/decks/works.js';

const TRAM_AT = [-3.57, 0, 1];
export default {
  id: 'works-yoke',
  ambient: [0.022, 0.02, 0.018],
  fog: { color: [0.07, 0.058, 0.04], density: 0.007 },
  backdrop: 'gap',
  build(b, L) {
    const p = new Plan(b, L);
    p.room('platform', {
      x: [-6, 6],
      z: [-13, 13],
      h: 6.2,
      style: 'yoke',
      slot: { side: 'w', w: 4, open: ['n'] },
      title: 'THE YOKE',
      reverb: 'hall',
    });
    p.room('punch', { x: [6.4, 15.4], z: [-7, 7], h: 4.2, style: 'yoke', reverb: 'room' });
    p.room('crib', { x: [15.8, 20.8], z: [-3, 1.6], h: 3.2, style: 'yoke', lamp: 2.6, reverb: 'room', field: 0xb9ab8f });
    p.room('duct', { x: [9, 15.4], z: [7.4, 8.8], h: 1.4, style: 'duct', reverb: 'room' });
    p.link('platform', 'punch', { w: 2.4, h: 2.7, at: 3, trim: 'bottle' });
    p.link('punch', 'crib', { w: 2.2, h: 2.4, at: -1, trim: 'bottle' });
    p.link('punch', 'duct', { w: 1.1, h: 1.3, at: 10.5, trim: 'mustard' });
    p.cut('platform', 'n', { at: -4, w: 3.6, h: 4.4, y0: 0, kind: 'louvre' });
    L.cell('tram', { box: [-5.1, -0.6, -5.1, -2.0, 4, 7.1], sky: true, reverb: 'room' });
    p.build();
    L.portal('tram', 'platform', [-5.1, 0, -5, -2, 2.6, 7], 'tram');
    b.inCell('tram', () => W.tramCar(b, { at: TRAM_AT, straps: false }));
    b.inCell('platform', () => {
      W.tramRail(b, [-3.57, 3.52, -13], [-3.57, 3.52, 13], { up: 1.9 });
      W.stationClock(b, { at: [1.2, 5.9, -4], ry: 0, drop: 1.9, r: 0.34 });
      W.teaKiosk(b, { at: [5.94, 0, 8.4], ry: -Math.PI / 2 });
      W.tramBench(b, { at: [5.94, 0, -3.4], ry: -Math.PI / 2, len: 3.2, tint: 'bottle' });
      W.tramBench(b, { at: [5.94, 0, -9.6], ry: -Math.PI / 2, len: 3.2, tint: 'bottle' });
      W.tunnelMouth(b, { at: [-4, 0, -12.98], text: 'OTTAVA PIER' });
      sign(b, 'THE GAP IS FOUR KILOMETRES.\nDO MIND IT.', { at: [2.6, 1.75, -12.98], h: 0.6, w: 2.9, style: 'plate' });
      sign(b, 'PUNCH IN ›', { at: [5.98, 2.95, 3], ry: -Math.PI / 2, h: 0.42, w: 2.2, style: 'station' });
    });
    b.inCell('punch', () => {
      W.lockerBay(b, {
        at: [9.6, 0, -6.98],
        n: 12,
        first: 31,
        gap: [40],
        open: { 36: 1.5 },
        coats: { 40: 'mustard', 36: 'slate' },
        names: { 33: 'O. PELL', 38: 'NOT MINE', 41: 'STUCK SINCE MARCH', 35: 'SPARE HAT' },
      });
      bench(b, { at: [9.6, 0, -4.9], ry: Math.PI, w: 2.4 });
      W.punchClock(b, { at: [6.44, 0, -1.2], ry: Math.PI / 2 });
      W.dunnockDesk(b, { at: [12.2, 0, 3.2], ry: Math.PI });
      W.noticeBoard(b, { at: [15.36, 1.15, 4], ry: -Math.PI / 2 });
      W.coatPegs(b, { at: [6.44, 1.72, 5.4], ry: Math.PI / 2, w: 2 });
      W.shutterFrame(b, { at: [15.36, 0, -1], ry: -Math.PI / 2, w: 2.2, h: 2.4, text: 'TOOL CRIB' });
      W.bellPlate(b, { at: [15.36, 0, 1.3], ry: -Math.PI / 2, wall: true });
      W.ductHatch(b, { at: [10.5, 0, 6.98], ry: Math.PI });
      W.stationClock(b, { at: [10.9, 4.2, -1], ry: Math.PI / 2, drop: 0.6, r: 0.26 });
    });
    b.inCell('crib', () => {
      W.toolWall(b, { at: [18.4, 0.95, 1.56], ry: Math.PI, w: 3.3 });
      W.binShelves(b, { at: [18.3, 0, -2.98], w: 3 });
      W.gunRack(b, { at: [20.76, 0, -0.7], ry: -Math.PI / 2 });
      W.cribCounter(b, { at: [17.3, 0, 0.75], ry: -Math.PI / 2, w: 1.5 });
    });
    L.mark('start', 3, 0, 11, 0);
  },
  lab(G, L) {
    const door = new W.TramDoors(L, { at: TRAM_AT, id: 'tram' });
    const straps = new W.TramStraps(L, { at: TRAM_AT });
    const crib = new W.Shutter(L, { at: [15.36, 0, -1], ry: -Math.PI / 2, w: 2.2, h: 2.4, id: 'crib' });
    const clock = new W.PunchClock(L, { at: [6.44, 0, -1.2], ry: Math.PI / 2 });
    const [x, y, z] = W.lockerAt(9, 12);
    const locker = new W.Hinged(L, {
      at: [9.6 + x, y, -6.98 + z],
      w: 0.45,
      h: 1.84,
      build: (b) => W.lockerDoor(b),
      label: 'Open your locker',
      open: 0.0,
    });
    window.WK = { door, crib, clock, straps, locker };
    door.set(globalThis.__open ?? 1);
    crib.set(globalThis.__crib ?? 0.62);
  },
};
void [chair, STYLES];

export const samples = [
  ['tramCar', (b) => W.tramCar(b), { az: 0.9, el: 0.2 }],
  ['tramDoor (model)', (b) => W.tramDoor(b), { model: true, az: 0.5 }],
  ['tramBench 3 m', (b) => W.tramBench(b, { len: 3 }), { az: 0.6 }],
  ['strapRow, 6 (model)', (b) => W.strapRow(b, { len: 2.4, n: 6 }), { model: true, az: 0.8 }],
  ['handPole', (b) => W.handPole(b, [0, 0, 0], 2.5), {}],
  ['lunchTin', (b) => W.lunchTin(b), {}],
  ['umbrella', (b) => W.umbrella(b), {}],
  ['stationClock', (b) => W.stationClock(b, { at: [0, 2, 0] }), { az: 0.4 }],
  ['nameBoard', (b) => W.nameBoard(b, {}), {}],
  ['teaKiosk', (b) => W.teaKiosk(b, {}), { az: 0.5 }],
  ['tramRail 7 m', (b) => W.tramRail(b, [0, 0, -3.5], [0, 0, 3.5]), { az: 0.6 }],
  ['tunnelMouth', (b) => W.tunnelMouth(b, { at: [0, 1.5, 0], text: 'OTTAVA PIER' }), { az: 0.4 }],
  ['shutterFrame crib', (b) => W.shutterFrame(b, { text: 'TOOL CRIB' }), { az: 0.5 }],
  ['shutterLeaf crib (model)', (b) => W.shutterLeaf(b, { w: 2.4, h: 0.92, i: 0 }), { model: true, az: 0.4 }],
  ['shutterFrame blast', (b) => W.shutterFrame(b, { look: 'blast', w: 3, h: 3, text: '9' }), { az: 0.5 }],
  ['shutterLeaf blast (model)', (b) => W.shutterLeaf(b, { w: 3, h: 1.06, i: 0, look: 'blast' }), { model: true, az: 0.4 }],
  [
    'lockerBay 6',
    (b) => W.lockerBay(b, { n: 6, first: 35, gap: [40], open: { 37: 1.3 }, coats: { 40: 'mustard', 37: 'slate' }, names: { 38: 'NOT MINE' } }),
    { az: 0.45 },
  ],
  ['lockerDoor (model)', (b) => W.lockerDoor(b), { model: true, az: 0.4 }],
  ['coatPegs', (b) => W.coatPegs(b, { at: [0, 1.7, 0] }), { az: 0.3 }],
  ['punchClock', (b) => W.punchClock(b, {}), { az: 0.35 }],
  ['dunnockDesk', (b) => W.dunnockDesk(b, {}), { az: 0.4, el: 0.35 }],
  ['dunnockDesk, his side', (b) => W.dunnockDesk(b, { ry: Math.PI }), { az: 0.4, el: 0.45 }],
  ['teaFlask', (b) => W.teaFlask(b), { el: 0.3 }],
  ['noticeBoard', (b) => W.noticeBoard(b, {}), {}],
  ['toolWall', (b) => W.toolWall(b, {}), { az: 0.3 }],
  ['binShelves', (b) => W.binShelves(b, {}), { az: 0.35 }],
  ['gunRack', (b) => W.gunRack(b, {}), { az: 0.5 }],
  ['cribCounter', (b) => W.cribCounter(b, {}), { az: 0.4, el: 0.3 }],
  ['ductHatch', (b) => W.ductHatch(b, {}), { az: 0.4 }],
];

export const walks = [
  ['tram to platform, punch hall, crib', [[-3.57, 0, 1], [-1, 1], [2, 3], [8, 3], [12.6, -1], [17, -1]]],
  ['duct, crouched', [[10.5, 0, 5.4], [10.5, 8.1], [14.4, 8.1]], { low: true }],
]; // prettier-ignore
