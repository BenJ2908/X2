// Swell Deck, as a level author might build it.
import { Plan, crate, drum, floorSign } from '../src/gfx/kit.js';
import {
  louvreBlade, louvreFrame, LouvreBay, PressureCurtain, swellDial, swellPointer, overheadRail, cutterHanger, gantryCrane, craneTrolley,
  craneHook, controlBooth,
  toolChest, fuelCart, cableReel, chocks, boardingSteps, crankStand, windChest, deckLamps, floorDrain, fireHose, rib, gallery, platform,
  ironStairs, lane, wear,
} from '../src/gfx/decks/works.js'; // prettier-ignore
import { Mover } from '../src/world/mover.js';

const BAYS = [-19, 0, 19];

export default {
  id: 'works-hangar',
  ambient: [0.022, 0.021, 0.022],
  fog: { color: [0.13, 0.085, 0.062], density: 0.006 },
  build(b, L) {
    const p = new Plan(b, L);
    p.room('deck', { x: [-32, 32], z: [-50, 50], h: 28, style: 'hangar', reverb: 'hall', sky: true });
    p.room('lobby', { x: [-5, 5], z: [50.7, 59], h: 3.6, style: 'hangar' });
    p.link('deck', 'lobby', { w: 3.6, h: 3 });
    for (const x of BAYS) p.cut('deck', 'n', { at: x, w: 16, h: 20, y0: 0, kind: 'louvre' });
    p.build();
    b.inCell('deck', () => {
      BAYS.forEach((x, i) => {
        louvreFrame(b, { at: [x, 0, -50], w: 16, h: 20, n: i + 1 });
        b.light({
          type: 'rect',
          at: [x, 10, -50.4],
          dir: [0, -0.12, 1],
          u: [1, 0, 0],
          w: 15,
          h: 18,
          color: i === 1 ? 0xffb488 : 0xffa27c,
          power: 620,
          range: 105,
          clear: 2.2,
        });
      });
      for (const s of [-1, 1]) {
        gallery(b, [s * 31.2, 6, 46], [s * 31.2, 6, -44], { side: [0, 0], w: 2.6, brackets: 10, gaps: [[20, 22]] });
        platform(b, { at: [s * 27.6, 6, 25], size: [2, 2], rails: s > 0 ? 'nw' : 'ne', legs: 6 });
        ironStairs(b, { at: [s * 27.6, 0, 34.1], rise: 6, w: 1.7 });
        for (const x of [9.5, 19]) overheadRail(b, [[s * x, 15.5, 44], [s * x, 15.5, -46]], { hang: 12, step: 10 }); // prettier-ignore
        for (const z of [18, -4, -26]) cutterHanger(b, { at: [s * 14.2, 15.2, z], span: 3 });
      }
      controlBooth(b, { at: [0, 6, 45.6], ry: Math.PI, w: 9, d: 4, under: 6 });
      gantryCrane(b, { at: [0, 0, 12], span: 15, h: 10, rails: 70 });
      lane(b, [[-7, 44], [-7, -44]], { w: 0.2 }); // prettier-ignore
      lane(b, [[7, 44], [7, -44]], { w: 0.2 }); // prettier-ignore
      lane(b, [[-31, -44.5], [31, -44.5]], { w: 0.5, hazard: true }); // prettier-ignore
      for (const [x, z] of [
        [-20, 30],
        [20, 8],
        [-20, -14],
        [20, -34],
      ])
        lane(
          b,
          [
            [x - 5, z - 7],
            [x + 5, z - 7],
            [x + 5, z + 7],
            [x - 5, z + 7],
          ],
          { w: 0.16, loop: true, fg: '#d9a441' },
        );
      floorSign(b, '4', { at: [0, 0, 26], h: 7, w: 6, style: 'paint', px: 60 });
      floorSign(b, 'KEEP CLEAR\nOR BE CLEARED', { at: [0, 0, -39], h: 2.6, w: 9, style: 'paint' });
      deckLamps(b, [[-7.5, 40], [-7.5, -42]], { pitch: 4 }); // prettier-ignore
      deckLamps(b, [[7.5, 40], [7.5, -42]], { pitch: 4 }); // prettier-ignore
      for (const [x, i] of [[-29.5, 1], [9.5, 2], [28.6, 3]]) crankStand(b, { at: [x, 0, -46.8], n: i }); // prettier-ignore
      fuelCart(b, { at: [-12, 0, 20], ry: 0.4 });
      fuelCart(b, { at: [15.5, 0, -8], ry: 1.9, tint: 'celadon', label: 'BREATHABLE (ISH)' });
      toolChest(b, { at: [-17, 0, 26.4], ry: 0.2, label: 'NOT YOURS' });
      toolChest(b, { at: [-15.7, 0, 26.7], ry: -0.1, tint: 'mustard', open: false });
      toolChest(b, { at: [18, 0, 2], ry: 2.2, tint: 'bottle' });
      cableReel(b, { at: [-24, 0, 8], ry: 0.6 });
      cableReel(b, { at: [23, 0, 20], ry: -0.4, tint: 'oxide', r: 0.8, w: 0.9 });
      boardingSteps(b, { at: [-13.5, 0, 12], ry: -Math.PI / 2 });
      boardingSteps(b, { at: [21, 0, -14], ry: Math.PI / 2, tint: 'mustard' });
      chocks(b, { at: [-10, 0, 14], ry: 0.3 });
      windChest(b, { at: [30.6, 0, -30], ry: -Math.PI / 2 });
      crate(b, { at: [-28, 0, 40], label: 'PIES' });
      crate(b, { at: [-26.8, 0, 40.4], ry: 0.4, label: 'SPARE SKY' });
      for (const [x, z] of [[25, 38], [25.7, 38.6], [24.7, 38.9]]) drum(b, { at: [x, 0, z] }); // prettier-ignore
      floorDrain(b, { at: [0, 0, 0], size: [10, 0.4] });
      wear(b, 'blot', { at: [-11, 0, 17], flat: true, w: 3, h: 2.2, gloss: 0.1 });
      wear(b, 'blot', { at: [14, 0, -5], flat: true, w: 2.4, h: 2, gloss: 0.1, v: 1 });
    });
  },
  lab(G, L) {
    window.lab_bays = BAYS.map((x) => new LouvreBay(L, { at: [x, 0, -50], w: 16, h: 20, open: 1, dial: [8.75, 2.2, 0.95] }));
    new PressureCurtain(L, { at: [-19, 0, -49.1], w: 16, h: 20 });
    new PressureCurtain(L, { at: [0, 0, -49.1], w: 16, h: 20 });
    new PressureCurtain(L, { at: [19, 0, -49.1], w: 16, h: 20 });
    new Mover(L, { at: [2, 10.6, 12], build: (b) => (craneTrolley(b), craneHook(b, { at: [0, -0.35, 0], drop: 4 })) });
  },
};

export const samples = [
  ['louvreBlade (model)', (b) => louvreBlade(b, { w: 8, chord: 1.7 }), { model: true, y: 1.4, az: 0.5 }],
  ['louvreFrame 6 x 8', (b) => louvreFrame(b, { w: 6, h: 8, blades: 5, n: 2 }), { az: 0.4 }],
  ['swellDial', (b) => swellDial(b, { at: [0, 1, 0] }), { az: 0.2 }],
  ['swellPointer (model)', (b) => swellPointer(b), { model: true, y: 1.2 }],
  ['rib 24 x 12', (b) => rib(b, { x: 0, w: 24, h: 12 }), { az: 1.2 }],
  ['overheadRail 10 m', (b) => overheadRail(b, [[-5, 3, 0], [5, 3, 0]], { hang: 1.6 }), { el: -0.1 }], // prettier-ignore
  ['cutterHanger', (b) => cutterHanger(b, { at: [0, 4, 0] }), { el: -0.05, az: 0.9 }],
  ['gantryCrane 12 x 7', (b) => gantryCrane(b, { span: 12, h: 7, rails: 8 }), { az: 0.6 }],
  ['craneTrolley (model)', (b) => craneTrolley(b), { model: true, y: 1.2 }],
  ['controlBooth 6 m', (b) => controlBooth(b, {}), { az: 0.45, el: 0.12 }],
  ['toolChest', (b) => toolChest(b, { label: 'NOT YOURS' }), { az: 0.6, el: 0.35 }],
  ['fuelCart', (b) => fuelCart(b, {}), { az: 0.5, el: 0.25 }],
  ['cableReel', (b) => cableReel(b, {}), { az: 0.9 }],
  ['chocks', (b) => chocks(b, {}), { el: 0.5 }],
  ['boardingSteps', (b) => boardingSteps(b, {}), { az: 0.9 }],
  ['crankStand', (b) => crankStand(b, { n: 3 }), { az: 0.5 }],
  ['windChest', (b) => windChest(b, {}), { az: 0.35 }],
  ['fireHose', (b) => fireHose(b, { at: [0, 1, 0] }), { az: 0.4 }],
  ['floorDrain', (b) => floorDrain(b, { size: [2, 0.4] }), { el: 0.8 }],
  ['deckLamps 7 m', (b) => deckLamps(b, [[-3.5, 0], [3.5, 0]], {}), { el: 0.4 }], // prettier-ignore
];

export const walks = [
  ['stairs to the gallery', [[27.6, 0, 36], [27.6, 25], [29.9, 25], [29.9, -30]]],
  ['boarding steps', [[-15.2, 0, 12], [-11.6, 12]]],
  ['deck to lobby', [[0, 0, 40], [0, 56]]],
]; // prettier-ignore
