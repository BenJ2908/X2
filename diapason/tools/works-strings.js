// The String Hall, as a level author might build it. Look at it with:
//   node tools/shot.mjs --mod ../tools/works-strings.js --tier low --size 960x540 --out /tmp/x --cam in:0,1.7,33,0,0
import { Plan, crate, drum, sign } from '../src/gfx/kit.js';
import {
  string, stringGuide, roofCollar, pit, capstan, capstanHead, tuningStand, cableDrum, rosinBarrel, bellPlate, bellDisc, forkRack,
  craneHook, sheave,
  floorNumber, dangerZone, archLight, gallery, bridge, platform, ironStairs, lacedColumn, platedColumn, girder, guard, bracket, haze,
  wear, ladder, flywheel,
  highbay, swanLamp, uplight, rope, ibeam,
} from '../src/gfx/decks/works.js'; // prettier-ignore

const STRINGS = [
  // n, x, z, radius
  [1, -2.6, 27, 0.55],
  [2, 2.4, 22, 0.46],
  [3, -2.2, 16.5, 0.4],
  [4, 2.7, 11.5, 0.34],
  [5, -2.6, 6, 0.3],
  [6, 2.2, 1, 0.26],
  [7, -2.3, -4, 0.42],
  [8, 2.6, -9, 0.2],
  [9, -2.4, -14, 0.5],
  [10, 2.3, -19, 0.16],
  [11, -2.5, -24, 0.12],
  [12, 2.4, -28.5, 0.09],
];

export default {
  id: 'works-strings',
  ambient: [0.02, 0.019, 0.018],
  fog: { color: [0.075, 0.052, 0.032], density: 0.009 },
  build(b, L) {
    const p = new Plan(b, L);
    const H = 24;
    const pitBox = [-5, -32, 5, 31];
    p.room('hall', { x: [-15, 15], z: [-35, 35], h: H, style: 'strings', reverb: 'hall', sky: true, holes: [pitBox], glass: { e: 0xbfd8c6 } });
    p.room('crib', { x: [-4.5, 4.5], z: [35.7, 47], h: 4.4, style: 'strings' });
    p.link('hall', 'crib', { w: 3.2, h: 3 });
    p.build();
    b.inCell('hall', () => {
      const gate = (side, z) => ({ side, from: z - 1.15, to: z + 1.15 });
      pit(b, { box: pitBox, depth: 27, rail: [gate('w', 11.2), gate('e', 11.2), gate('w', -20), gate('e', -20)] });
      for (const [n, x, z, r] of STRINGS) {
        string(b, { at: [x, 0, z], r, n, up: H, down: 26, face: 0 });
        stringGuide(b, { at: [x, 0, z], r, span: (5 - Math.abs(x)) * 2, n });
      }
      // side galleries at +5, carried on laced columns, with a stair on each side
      for (const s of [-1, 1]) {
        for (let i = 0; i < 7; i++) lacedColumn(b, { at: [s * 7.7, 0, -29 + i * 9.6], h: H - 1.7, w: 0.56, d: 0.44, ry: Math.PI / 2 });
        const at = s > 0 ? 20.4 : 47.9; // metres from the south end where the stair platform joins
        gallery(b, [s * 7.4, 5, 33], [s * 7.4, 5, -33], {
          side: s > 0 ? -1 : 1,
          brackets: 9.6,
          wallRail: [[at, at + 1.6]],
          ends: 'both',
          gaps: s ? [[20.7, 22.9]] : [],
        });
        platform(b, { at: [s * 9.5, 5, 33 - at - 0.8], size: [4.2, 1.6], rails: 'n' + (s > 0 ? 'e' : 'w') });
        ironStairs(b, { at: [s * 10.8, 0, 33 - at + 6.75], rise: 5, w: 1.5 });
      }
      for (const z of [11.2, -20]) bridge(b, [-5.6, 0, z], [5.6, 0, z], { w: 2.2 });
      bridge(b, [-5.4, 5, 11.2], [5.4, 5, 11.2], { w: 2.2 });
      capstan(b, { at: [9.6, 0, 24.4], ry: Math.PI, n: 2 });
      capstan(b, { at: [-9.6, 0, -4], ry: 0, n: 7 });
      tuningStand(b, { at: [6.6, 0, 11.5 - 3], ry: Math.PI / 2, n: 4 });
      cableDrum(b, { at: [-12.4, 0, 30], ry: 0.3, label: 'No. 9 SPARE' });
      cableDrum(b, { at: [-10.4, 0, 30.6], ry: -0.2, r: 0.72, w: 0.7, tint: 'celadon' });
      cableDrum(b, { at: [12.6, 0, 29.4], ry: 1.3, r: 1.2, w: 1.1, tint: 'oxide', label: 'THE BIG ONE' });
      for (const [x, z, o] of [
        [12.9, 20.6, true],
        [13.4, 21.4, false],
        [12.6, 21.5, false],
      ])
        rosinBarrel(b, { at: [x, 0, z], open: o, face: -1.5 });
      bellPlate(b, { at: [-6.8, 0, 33.4], ry: Math.PI, sign: 'CRIB' });
      forkRack(b, { at: [9.2, 1.1, 34.98], ry: Math.PI });
      b.at([10.2, 12.5, 14], () => craneHook(b, { drop: 7.6, s: 1.3 }));
      floorNumber(b, 4, { at: [8.2, 0, 5.2], ry: 0 });
      floorNumber(b, 7, { at: [-7.4, 0, -8.2], ry: 0 });
      dangerZone(b, [[-6.1, 32], [6.1, 32], [6.1, -33], [-6.1, -33]]); // prettier-ignore
      crate(b, { at: [13, 0, 12], label: 'FELT' });
      drum(b, { at: [13.4, 0, 10.6], label: 'WHALE OIL' });
      ladder(b, { at: [-14.98, 0, 9], ry: Math.PI / 2, h: 9 });
      wear(b, 'blot', { at: [9.2, 0, 20.4], flat: true, w: 2.2, h: 1.6, gloss: 0.1 });
      haze(
        b,
        L,
        STRINGS.map(([, x, z, r]) => ({ at: [x, H - 0.4, z], r: r * 1.3 + 0.1, r2: 1.6 + r, h: 15, k: 0.13, color: 0xffe0b0 })),
      );
    });
    b.inCell('crib', () => {
      sign(b, 'STRING HALL', { at: [0, 3.2, 35.72], h: 0.5 });
      crate(b, { at: [-3.4, 0, 44], label: 'PAWLS' });
    });
  },
};

/** Close-ups for tools/works-studio.mjs and the cost table. [name, fn, { model, az, el, dist, y }] */
export const samples = [
  ['string r 0.55, 9 m', (b) => string(b, { r: 0.55, n: 1, up: 6, down: 3, collar: false }), { y: 3, el: 0.1 }],
  ['string r 0.30, 9 m', (b) => string(b, { r: 0.3, n: 5, up: 6, down: 3, collar: false }), { y: 3, el: 0.1 }],
  ['string r 0.09, 9 m', (b) => string(b, { r: 0.09, n: 12, up: 6, down: 3, collar: false }), { y: 3, el: 0.1 }],
  ['stringGuide', (b) => stringGuide(b, { r: 0.3, span: 5, n: 4 }), { y: 1, el: 0.5 }],
  ['roofCollar', (b) => roofCollar(b, { r: 0.4 }), { y: 3, el: -0.4 }],
  ['capstan', (b) => capstan(b, { n: 7 }), { el: 0.25 }],
  ['capstanHead (model)', (b) => capstanHead(b), { model: true, el: 0.5 }],
  ['tuningStand', (b) => tuningStand(b, { n: 4 }), { az: 0.6, el: 0.3 }],
  ['cableDrum', (b) => cableDrum(b, { label: 'No. 9 SPARE' }), { az: 0.9 }],
  ['rosinBarrel open', (b) => rosinBarrel(b, { open: true }), { el: 0.6 }],
  ['bellPlate', (b) => bellPlate(b, { sign: 'VAULT' })],
  ['bellPlate wall', (b) => bellPlate(b, { wall: true })],
  ['bellDisc (model)', (b) => bellDisc(b), { model: true, y: 1.6 }],
  ['forkRack', (b) => forkRack(b, { at: [0, 1, 0] })],
  ['craneHook', (b) => craneHook(b, { drop: 1.2 }), { y: 2.2 }],
  ['sheave stand', (b) => sheave(b, { at: [0, 0.6, 0], stand: 0.6, r: 0.5 })],
  ['sheave hung', (b) => sheave(b, { at: [0, 1.4, 0], hang: 0.6, r: 0.4 })],
  ['archLight', (b) => archLight(b, { w: 2.6, h: 6, light: false }), { az: 0.35 }],
  ['lacedColumn 6 m', (b) => lacedColumn(b, { h: 6 })],
  ['platedColumn 6 m', (b) => platedColumn(b, { h: 6 })],
  ['girder 8 m', (b) => girder(b, [-4, 3, 0], [4, 3, 0], { h: 1.4, rivet: true }), { el: -0.1 }],
  ['ibeam 6 m', (b) => ibeam(b, [-3, 2, 0], [3, 2, 0], { caps: true })],
  ['gallery 8 m', (b) => gallery(b, [-4, 3, 0], [4, 3, 0], { ends: 'both' }), { el: 0.05 }],
  ['platform 4 x 3', (b) => platform(b, { at: [0, 2.6, 0], size: [4, 3], legs: 2.6, gaps: { s: [[1, 2.4]] } })],
  ['bridge 8 m', (b) => bridge(b, [-4, 1, 0], [4, 1, 0]), { el: 0.3 }],
  ['ironStairs 3 m', (b) => ironStairs(b, { rise: 3, landing: 1.2 }), { az: 0.9 }],
  ['ladder 5 m', (b) => ladder(b, { h: 5 }), { az: 0.6 }],
  ['guard cross 5 m', (b) => guard(b, [[-2.5, 0], [2.5, 0]], 0), { az: 0.3 }], // prettier-ignore
  ['guard hoops 5 m', (b) => guard(b, [[-2.5, 0], [2.5, 0]], 0, { infill: 'hoops' }), { az: 0.3 }], // prettier-ignore
  ['guard mesh 5 m', (b) => guard(b, [[-2.5, 0], [2.5, 0]], 0, { infill: 'mesh' }), { az: 0.3 }], // prettier-ignore
  ['bracket', (b) => bracket(b, { at: [0, 2, 0] })],
  ['flywheel', (b) => flywheel(b, { at: [0, 1, 0], r: 0.8 })],
  ['highbay', (b) => highbay(b, { at: [0, 2, 0], drop: 1.4, power: 2 }), { el: -0.25 }],
  ['swanLamp', (b) => swanLamp(b, { at: [0, 1.8, 0], power: 1 }), { el: -0.1 }],
  ['uplight', (b) => uplight(b, { power: 2 }), { el: 0.5 }],
  ['rope 3 m', (b) => rope(b, [-1.5, 1, 0], [1.5, 1, 0], { r: 0.08 })],
];

export const walks = [
  ['stairs to the gallery, east', [[10.8, 0, 22.5], [10.8, 11.8], [6.3, 11.8], [6.3, -20]]],
  ['stairs to the gallery, west', [[-12.6, 0, -4], [-12.4, -6.6], [-10.8, -7.6], [-10.8, -15.7], [-6.3, -15.7], [-6.3, 20]]],
  ['bridge over the pit, low', [[-7.5, 0, 11.2], [7.5, 11.2]]],
  ['bridge over the pit, high', [[-6.3, 5, 8], [-6.3, 11.2], [6.3, 11.2]]],
  ['hall to crib', [[9, 0, 30], [9, 33.6], [0, 33.8], [0, 40]]],
]; // prettier-ignore
