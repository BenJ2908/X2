// The Echo, as a level author might build it.
import { Plan, sign, chair, bench } from '../src/gfx/kit.js';
import {
  wedges, wireFloor, hoodedLamp, cellDoor, cellFront, wedgeDoor, brigDesk, deskLamp, recordShelves, cot, notationWall, silentEar,
  slipperRack, keyBoard, guardDesk, pathLamp,
} from '../src/gfx/decks/works.js'; // prettier-ignore
import { Mover } from '../src/world/mover.js';

const PALE = 0xe2d9c6;

export default {
  id: 'works-echo',
  ambient: [0.03, 0.03, 0.033],
  fog: { color: [0.012, 0.011, 0.012], density: 0.02 },
  build(b, L) {
    const p = new Plan(b, L);
    p.room('desk', {
      x: [-5, 5],
      z: [10, 19],
      h: 3.7,
      style: 'echo',
      deck: 'lino',
      dado: 1.25,
      lamps: [
        [-2.6, 12],
        [2.6, 12],
        [0, 16.4],
      ],
      lamp: 26,
      spill: 0.6,
      reverb: 'dead',
      clear: [{ side: 'w', at: 14.4, w: 2, h: 1.1, y0: 1.25 }],
    });
    p.room('spoke', { x: [-1.6, 1.6], z: [-13, 9.3], h: 3.3, style: 'echo', reverb: 'dead' });
    p.room('ring', {
      x: [-15, 15], z: [-17.4, -13.7], h: 3.4, style: 'echo', reverb: 'dead', lamps: 5,
      cells: [[-12.4, 'HUMMED'], [-8.6, 'WHISTLED\nTWICE'], [-4.8, 'KNOWS WHY'], [4.8, 'EMPTY\nWE THINK'], [8.6, 'SANG'], [12.4, 'ASKED']].map(([at, name], i) => ({ side: 'n', at, n: i + 7, name, door: i !== 3 })),
    }); // prettier-ignore
    p.room('records', {
      x: [2.3, 10.5],
      z: [-5, 4],
      h: 3.5,
      style: 'echo',
      deck: 'lino',
      dado: 1.25,
      plain: 'ens',
      lamps: [
        [4.4, -2.4],
        [8.2, 1.6],
      ],
      lamp: 26,
      spill: 0.6,
      reverb: 'dead',
    });
    p.room('guard', {
      x: [-8.5, -2.3],
      z: [-4, 3],
      h: 3.3,
      style: 'echo',
      deck: 'lino',
      dado: 1.25,
      plain: 'nws',
      lamps: [[-6, -0.4]],
      lamp: 22,
      spill: 0.6,
      reverb: 'dead',
    });
    p.room('deep', {
      x: [-4.5, 4.5],
      z: [-28, -18.1],
      h: 5.2,
      style: 'echo',
      tint: PALE,
      tile: 0.9,
      depth: 0.6,
      plain: 'e',
      lamps: [[0.6, -23.6]],
      lamp: 24,
      spill: 1.3,
      lampY: 3.1,
      lampColor: 0xffdcae,
      glow: 0.9,
      reverb: 'dead',
    });
    p.link('desk', 'spoke', { w: 1.8, h: 2.4 });
    p.link('spoke', 'ring', { w: 1.8, h: 2.4 });
    p.link('spoke', 'records', { w: 1.3, h: 2.3, at: 0 });
    p.link('spoke', 'guard', { w: 1.3, h: 2.3, at: 1.6 });
    p.link('ring', 'deep', { w: 1.3, h: 2.4 });
    p.build();
    b.inCell('desk', () => {
      brigDesk(b, { at: [0, 0, 13.4], ry: 0 });
      slipperRack(b, { at: [-4.93, 1.36, 14.4], ry: Math.PI / 2, cols: 6 });
      bench(b, { at: [-4.45, 0, 14.4], ry: Math.PI / 2, w: 1.9 });
      sign(b, 'BEYOND THIS POINT\nYOU WILL HEAR YOURSELF', { at: [0, 2.72, 10.02], h: 0.34, w: 1.9, style: 'plate' });
    });
    b.inCell('ring', () => {
      silentEar(b, { at: [0.9, 0, -15.2] });
    });
    b.inCell('records', () => {
      recordShelves(b, { at: [10.46, 0, -0.5], ry: -Math.PI / 2, w: 6, ladder: true, letters: 'CCDEFGHABB' });
      recordShelves(b, { at: [6.4, 0, -4.96], w: 5, letters: 'JKLMNOPQRS' });
      recordShelves(b, { at: [6.4, 0, 3.96], ry: Math.PI, w: 5, letters: 'STUVWXYZ' });
      b.at([6.2, 0, -0.4], () => {
        b.box('walnut', { at: [0, 0.72, 0], size: [2.2, 0.05, 1.1], bevel: 0.016 });
        for (const sx of [-1, 1])
          for (const sz of [-1, 1]) b.box('walnut', { at: [sx * 1, 0, sz * 0.46], size: [0.07, 0.72, 0.07], bevel: 0.01, skip: 'y- y+' });
        deskLamp(b, 5, { at: [0.5, 0.77, 0] });
        b.wall({ size: [2.2, 0.77, 1.1], noBake: true });
      });
    });
    b.inCell('guard', () => {
      guardDesk(b, { at: [-7.7, 0, -0.4], ry: Math.PI / 2 });
      chair(b, { at: [-6.7, 0, -0.4], ry: -Math.PI / 2 });
      keyBoard(b, { at: [-5.4, 1.4, -3.97] });
    });
    b.inCell('deep', () => {
      cot(b, { at: [-2.9, 0, -25.8], ry: 0, tint: 'oxblood' });
      chair(b, { at: [0.6, 0, -23.8], ry: 0.4 });
      notationWall(b, { at: [4.485, 0.55, -23], ry: -Math.PI / 2, w: 7.4, h: 2.7 });
    });
    L.mark('start', 0, 0, 18, 0);
  },
  lab(G, L) {
    new Mover(L, {
      at: [4.8, 0.035, -16.97],
      ry: 0,
      build: (b) => b.at({ x: -0.55, ry: -1.2 }, () => b.at({ x: 0.55 }, () => cellDoor(b, { w: 1.11, n: 10 }))),
    });
  },
};

export const samples = [
  ['wedges 3 x 3', (b) => wedges(b, -1.5, 1.5, 0, 3), { az: 0.5 }],
  ['wedges 3 x 3, no caps', (b) => wedges(b, -1.5, 1.5, 0, 3, { tile: 1.05, caps: false }), { az: 0.5 }],
  ['wireFloor 3 x 3', (b) => wireFloor(b, -1.5, 1.5, -1.5, 1.5, 1), { el: 0.5 }],
  ['hoodedLamp', (b) => hoodedLamp(b, { at: [0, 2, 0] }), { el: -0.1 }],
  ['cellDoor (model)', (b) => cellDoor(b, { n: 9 }), { model: true, az: 0.5 }],
  ['cellDoor inside (model)', (b) => b.at({ ry: Math.PI }, () => cellDoor(b, {})), { model: true, az: 0.5 }],
  ['cellFront', (b) => cellFront(b, { n: 9, name: 'KNOWS WHY' }), { az: 0.45 }],
  ['wedgeDoor (model)', (b) => wedgeDoor(b), { model: true, az: 0.5 }],
  ['brigDesk', (b) => brigDesk(b), { az: 0.4, el: 0.3 }],
  ['deskLamp', (b) => deskLamp(b), { az: 0.5 }],
  ['recordShelves', (b) => recordShelves(b, { ladder: true }), { az: 0.35 }],
  ['cot', (b) => cot(b), { az: 0.7, el: 0.4 }],
  ['notationWall', (b) => notationWall(b, { w: 4, h: 2.2 }), { az: 0.1 }],
  ['silentEar', (b) => silentEar(b), { az: 0.5 }],
  ['slipperRack', (b) => slipperRack(b, { at: [0, 1, 0] }), { az: 0.35 }],
  ['keyBoard', (b) => keyBoard(b, { at: [0, 1, 0] }), { az: 0.3 }],
  ['guardDesk', (b) => guardDesk(b), { az: 0.5, el: 0.3 }],
  ['pathLamp', (b) => pathLamp(b), { az: 0.5 }],
];

export const walks = [
  ['desk to the deep cell', [[3, 0.1, 17], [3.4, 12], [0, 10.5], [0, -12], [0, -16], [0, -24]]],
  ['spoke to records', [[0, 0.1, 6], [0, 0], [3.4, 0]]],
  ['spoke to guard room', [[0, 0.1, 6], [0, 1.6], [-3.4, 1.6]]],
]; // prettier-ignore
