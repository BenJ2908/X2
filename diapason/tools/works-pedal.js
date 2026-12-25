// The Bellows, as a level author might build it.
import { Plan, floorSign } from '../src/gfx/kit.js';
import {
  buildLung, Lung, bellows, floodlight, windTrunk, palletValve, palletDisc, pressureDial, dialHand, speakingTubes, puddle, floorDrain,
  gallery, ironStairs, platform, whaleRib,
} from '../src/gfx/decks/works.js'; // prettier-ignore

export default {
  id: 'works-pedal',
  ambient: [0.02, 0.022, 0.023],
  fog: { color: [0.075, 0.085, 0.083], density: 0.008 },
  build(b, L) {
    const p = new Plan(b, L);
    p.room('bellows', { x: [-20, 20], z: [-30, 30], h: 34, style: 'pedal', reverb: 'hall' });
    p.room('ante', { x: [-4, 4], z: [30.7, 40], h: 3.6, style: 'pedal' });
    p.link('bellows', 'ante', { w: 2.6, h: 2.8 });
    p.build();
    buildLung(b, L, 'lung', { cell: 'bellows', at: [0, 0, -7], w: 13, d: 17, h: 26, pleats: 14, base: 2 });
    for (const s of [-1, 1])
      buildLung(b, L, s < 0 ? 'feeder1' : 'feeder2', {
        cell: 'bellows',
        at: [s * 10.6, 0, 13],
        w: 2.6,
        d: 4,
        h: 4,
        pleats: 7,
        base: 0.5,
        low: 0.35,
        tint: 0x7a3a34,
      });
    b.inCell('bellows', () => {
      windTrunk(b, { at: [8.6, 0, -7], ry: -Math.PI / 2, len: 10.6 });
      windTrunk(b, { at: [-8.6, 0, -7], ry: Math.PI / 2, len: 10.6 });
      for (const s of [-1, 1]) {
        gallery(b, [s * 19.4, 7, 28], [s * 19.4, 7, -28], { side: [0, 0], w: 2.2, brackets: 7, tint: 0x262b2a, gaps: [[18, 20]] });
        platform(b, { at: [s * 16.2, 7, 9], size: [2, 2], rails: s > 0 ? 'nw' : 'ne', legs: 7, tint: 0x262b2a });
        ironStairs(b, { at: [s * 16.2, 0, 19.6], rise: 7, w: 1.6, tint: 0x262b2a, tread: 'slate', nose: 'steel' });
        palletValve(b, { at: [s * 12.5, 3.4, -29.95], n: s < 0 ? 1 : 3, r: 1.1, lift: s < 0 ? 0.3 : 0 });
        floorDrain(b, { at: [s * 8.4, 0, 6], size: [0.4, 14] });
        puddle(b, { at: [s * 9.4, 0, 3], w: 3.2, h: 2.4, v: s > 0 ? 1 : 0 });
      }
      palletValve(b, { at: [0, 3.4, -29.95], n: 2, r: 1.1 });
      floorSign(b, 'STAND HERE\nTO BE BLOWN OVER', { at: [0, 0, 5], h: 1.5, w: 4.4, style: 'paint' });
      puddle(b, { at: [2.4, 0, 18], w: 3.4, h: 2.6, v: 2 });
    });
    L.mark('start', 0, 0, 38, 0);
  },
  lab(G, L) {
    window.lungs = [
      new Lung(L, 'lung').breathe(),
      new Lung(L, 'feeder1').breathe({ in: 1.2, out: 1.4 }),
      new Lung(L, 'feeder2').breathe({ in: 1.2, out: 1.4, phase: 0.5 }),
    ];
  },
};

export const samples = [
  ['bellows (model) open', (b) => bellows(b, { open: 1 }), { model: true, az: 0.6 }],
  ['bellows (model) shut', (b) => bellows(b, { open: 0 }), { model: true, az: 0.6 }],
  ['windTrunk 8 m', (b) => windTrunk(b, { at: [0, 0, 4], len: 8 }), { az: 0.6 }],
  ['windTrunk lifted 1 m', (b) => windTrunk(b, { at: [0, 1, 3], len: 6, lift: 1 }), { az: 0.6 }],
  ['palletValve', (b) => palletValve(b, { at: [0, 2.2, 0], n: 2, lift: 0.2 }), { az: 0.5 }],
  ['palletDisc (model)', (b) => palletDisc(b), { model: true, y: 1.3, az: 0.7 }],
  ['pressureDial', (b) => pressureDial(b, { at: [0, 2.4, 0], name: 'UPPER LUNG', value: 0.62 }), { az: 0.2 }],
  ['pressureDial, no hand', (b) => pressureDial(b, { at: [0, 2.4, 0], name: 'PEDAL', hand: false }), { az: 0.2 }],
  ['dialHand (model)', (b) => dialHand(b), { model: true, y: 1.4 }],
  ['floodlight', (b) => floodlight(b, {}), { az: 0.6 }],
  ['speakingTubes', (b) => speakingTubes(b, {}), { az: 0.35 }],
  ['whaleRib 20 x 16', (b) => whaleRib(b, { x: 0, w: 20, h: 16 }), { az: 1.2 }],
  ['puddle', (b) => puddle(b, { w: 2, h: 1.4 }), { el: 0.7 }],
];

export const walks = [
  ['stairs to the gallery', [[16.2, 0, 21.4], [16.2, 9], [19, 9], [19, -20]]],
  ['through a wind trunk', [[9.6, 0.2, -7], [17.6, -7]]],
  ['hall to ante', [[0, 0, 26], [0, 36]]],
]; // prettier-ignore
