// Outside: the hull, as a level author might lay it out.
import { Plan } from '../src/gfx/kit.js';
import * as W from '../src/gfx/decks/works.js';

const TRENCH = [[-60, -20, 40, -16.6], [22, -16.6, 25.2, 40]]; // prettier-ignore
const LAMPS = [];
for (let i = 0; i < 13; i++) for (const x of [-26, 14]) LAMPS.push({ at: [x, 0, 70 - i * 11.5] });
export default {
  id: 'works-hull',
  ambient: [0.004, 0.004, 0.005],
  sky: [[0.05, 0.03, 0.018], [0.004, 0.004, 0.005]], // prettier-ignore
  fog: { color: [0.0, 0.0, 0.0], density: 0.0001 },
  sunShadow: { dir: [-0.86, 0.3, 0.42], color: [1, 0.86, 0.66], power: 9, radius: 34, far: 160 },
  backdrop: 'hull',
  bake: { cell: 0.5, probe: 4 },
  build(b, L) {
    const p = new Plan(b, L);
    p.room('hull', {
      x: [-85, 85], z: [-85, 85], h: 42, style: 'hull', ceil: 'none', sky: true, reverb: 'hull', holes: TRENCH,
      numbers: [{ text: '4', at: [-8, 30], h: 16 }, { text: '07', at: [8, -42], h: 13, tint: 'oxblood', ry: 0.3 }], near: [[0, 66, 12], [-8, 50, 10]],
    }); // prettier-ignore
    p.build();
    b.inCell('hull', () => {
      W.lockHouse(b, { at: [0, 0, 82], ry: Math.PI });
      W.shutterFrame(b, { at: [0, 0, 82.4], ry: Math.PI, w: 2.4, h: 2.5, look: 'blast' });
      W.trench(b, TRENCH[0], { planks: [30, 60], steps: 'lo', gaps: [{ side: 's', at: 23.6, w: 3.2 }] });
      W.trench(b, TRENCH[1], { planks: [30], steps: 'hi', gaps: [{ side: 'n' }] });
      [
        [-9, 56, 1],
        [7, 26, 2],
        [-14, 2, 3],
        [10, -30, 4],
        [-34, -34, 5],
      ].forEach(([x, z, n]) => W.lee(b, { at: [x, 0, z], ry: 0, n }));
      for (const [x, z, len] of [
        [-22, 44, 12],
        [18, 52, 9],
        [0, 12, 12],
        [-34, 10, 15],
        [32, 4, 12],
        [-6, -8, 9],
        [36, -34, 15],
      ])
        W.ventRidge(b, { at: [x, 0, z], len });
      W.ventRidge(b, { at: [-46, 0, 40], ry: Math.PI / 2, len: 18, h: 2.3, w: 3 });
      W.radiatorFins(b, { at: [44, 0, 30], ry: 0.5, w: 14, h: 9 });
      W.radiatorFins(b, { at: [-52, 0, -44], w: 18, h: 11, d: 4 });
      W.hullHut(b, { at: [-38, 0, 58], ry: 0.5 });
      W.signalMast(b, { at: [4, 0, -58] });
      for (const l of LAMPS) W.lampPost(b, l);
      W.airPost(b, { at: [4.6, 0, 70], ry: Math.PI });
      W.airPost(b, { at: [-1, 0, -48] });
      W.lifeline(
        b,
        [
          [-2, 70],
          [-2, 40],
          [-11, 20],
          [-11, -10],
        ],
        0,
      );
      W.lifeline(
        b,
        [
          [2.6, 70],
          [6, 40],
          [6, -44],
        ],
        0,
      );
    });
    L.mark('start', 0, 0, 74, 0);
  },
  lab(G, L) {
    const run = new W.LampRun(L, { at: LAMPS.map(W.lampLens) });
    run.run(0.62);
    window.WK = { run };
  },
};

export const samples = [
  ['hullField 12 x 12', (b) => W.hullField(b, [-6, -6, 6, 6], 0, { near: [[0, 0, 9]], numbers: [{ text: '8', at: [0, 0], h: 9 }] }), { el: 0.7 }],
  ['trench 16 m', (b) => W.trench(b, [-8, -1.6, 8, 1.6], { y: 2.2, planks: [8] }), { el: 0.8, az: 0.4 }],
  ['ventRidge 12 m', (b) => W.ventRidge(b, {}), { az: 0.5 }],
  ['radiatorFins', (b) => W.radiatorFins(b, {}), { az: 0.7 }],
  ['lee', (b) => W.lee(b, { n: 4 }), { az: 0.4, el: 0.05 }],
  ['lee, back', (b) => W.lee(b, { n: 4, ry: Math.PI }), { az: 0.5 }],
  ['lampPost', (b) => W.lampPost(b, { at: [0, 0, 0] }), {}],
  ['airPost', (b) => W.airPost(b, {}), { az: 0.3 }],
  ['lifeline 10 m', (b) => W.lifeline(b, [[-5, 0], [5, 0]], 0), { az: 0.6 }], // prettier-ignore
  ['limpetMine (model)', (b) => W.limpetMine(b), { model: true, el: 0.5 }],
  ['limpetWheel (model)', (b) => W.limpetWheel(b), { model: true, el: 0.5 }],
  ['hullHut', (b) => W.hullHut(b, {}), { az: 0.5 }],
  ['signalMast', (b) => W.signalMast(b, {}), { az: 0.6, el: 0.05 }],
  ['lockHouse', (b) => W.lockHouse(b, {}), { az: 0.4 }],
];

export const walks = [
  ['out of the lock', [[0, 0, 79.5], [0, 66]]],
  ['down into the long trench and along', [[-64, 0, -18.3], [-55, -18.3], [10, -18.3], [23.6, -18.3], [23.6, 10]]],
  ['up out of the cross trench', [[23.6, -2.2, 20], [23.6, 43]]],
  ['footbridge over the trench', [[-30, 0, -13], [-30, -24]]],
  ['up the mast', [[2.1, 0, -53], [2.1, -56], [2.1, -59.9], [5.9, -59.9], [5.9, -56.1], [2.1, -56.1], [2.1, -59.9], [5.9, -59.9], [5.9, -56.1], [2.4, -56.1], [2.4, -58]]],
  ['into a lee', [[-9, 0, 60], [-9, 56.2]]],
  ['into the hut', [[-36.4, 0, 61.2], [-38, 58]]],
]; // prettier-ignore
