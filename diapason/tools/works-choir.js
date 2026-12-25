// The Choir, as a level author might lay it out: four bays of horns either side, a wide place at the end, and the great one.
import { Plan, sign } from '../src/gfx/kit.js';
import * as W from '../src/gfx/decks/works.js';

const BAYS = [15.6, 4.6, -6.4, -17.4];
const PIERS = [];
for (const z of BAYS) for (const s of [-1, 1]) PIERS.push({ at: [s * 2.95, 0, z - 5.5], ry: -s * (Math.PI / 2) });
const CASE = { at: [-9.6, 0, -33], ry: Math.PI / 2 };
let throats = [];
export default {
  id: 'works-choir',
  ambient: [0.014, 0.013, 0.012],
  fog: { color: [0.055, 0.036, 0.022], density: 0.009 },
  build(b, L) {
    throats = [];
    const p = new Plan(b, L);
    p.room('choir', { x: [-13, 13], z: [-45, 24], h: 17, style: 'choir', reverb: 'hall', label: 'The Choir' });
    p.room('door', { x: [-2, 2], z: [24.4, 28.4], h: 3.4, style: 'yoke', reverb: 'room' });
    p.link('choir', 'door', { w: 2.4, h: 2.7, at: 0, trim: 'bottle' });
    p.build();
    b.inCell('choir', () => {
      BAYS.forEach((z, i) => {
        for (const s of [-1, 1])
          throats.push(
            ...W.choirTiers(b, { at: [s * 2.95, 0, z], ry: -s * (Math.PI / 2), len: 8.4, turn: s * 0.45, seed: i * 2 + s + 2, hush: 0.03 }),
          );
        W.choirShell(b, { at: [0, 16.9, z], drop: 6 + (i % 2) * 1.2 });
      });
      for (const q of PIERS) W.choirPier(b, { ...q, depth: 9.95 });
      W.greatHorn(b, { at: [0, 0, -38.6] });
      W.conductorStand(b, { at: [0, 0, -28.4] });
      for (const s of [-1, 1]) W.tuningRail(b, [s * 2.2, 0, 20], [s * 2.2, 0, -21], {});
      W.tuningTrolley(b, { at: [-2.2, 0, 1.6] });
      W.tuningTrolley(b, { at: [2.2, 0, -13], ry: Math.PI });
      W.velvetRope(b, [[-1.35, 19], [-1.35, 17], [-1.35, 15]]); // prettier-ignore
      W.velvetRope(b, [[1.35, 19], [1.35, 17], [1.35, 15]]); // prettier-ignore
      W.velvetRope(b, [[-3.4, -33.6], [-1.6, -32.9], [0.2, -32.7], [2, -33], [3.6, -33.8]]); // prettier-ignore
      W.chorusCase(b, CASE);
      W.choirShell(b, { at: [0, 16.9, -30], drop: 6.6, r: 2.4, power: 90 });
      W.haze(
        b,
        L,
        BAYS.map((z, i) => ({ at: [0, 10.3 - (i % 2) * 1.2, z], r: 0.9, r2: 3.4, h: 9, k: 0.05 })),
      );
      sign(b, 'THE CHOIR IS NOT TO BE\nJOINED IN WITH.', { at: [2.6, 1.6, 23.98], ry: Math.PI, h: 0.46, w: 1.6, style: 'plate' });
    });
    L.mark('start', 0, 0, 22, 0);
  },
  lab(G, L) {
    const tone = new W.ChoirTone(L, { throats });
    window.WK = { tone, PIERS };
  },
};

export const samples = [
  ['horn r 0.055 (static)', (b) => W.horn(b, { r: 0.055, full: false })],
  ['horn r 0.36', (b) => W.horn(b, { r: 0.36, neck: true }), { az: 0.5 }],
  ['horn r 1.45', (b) => W.horn(b, { r: 1.45, neck: true }), { az: 0.6 }],
  ['choirTiers 8.4 m, 8 rows', (b) => W.choirTiers(b, {}), { az: 0.3, el: 0.25 }],
  ['choirTiers 8.4 m, 5 rows', (b) => W.choirTiers(b, { rows: W.RANKS.slice(0, 5) }), { az: 0.3, el: 0.25 }],
  ['choirPier', (b) => W.choirPier(b, {}), { az: 0.3 }],
  ['greatHorn', (b) => W.greatHorn(b, {}), { az: 0.4 }],
  ['conductorStand', (b) => W.conductorStand(b, {}), { az: 0.4, el: 0.35 }],
  ['tuningRail 10 m', (b) => W.tuningRail(b, [0, 0, -5], [0, 0, 5]), { az: 0.5 }],
  ['tuningTrolley', (b) => W.tuningTrolley(b), { az: 0.6 }],
  ['velvetRope, 3 posts', (b) => W.velvetRope(b, [[-2, 0], [0, 0], [2, 0]]), { az: 0.3 }], // prettier-ignore
  ['choirShell', (b) => W.choirShell(b, { at: [0, 5, 0], drop: 3.5 }), { el: -0.2 }],
  ['chorusCase', (b) => W.chorusCase(b), { az: 0.4 }],
  ['caseDoor (model)', (b) => W.caseDoor(b), { model: true }],
];

export const walks = [
  ['up the podium', [[0, 0, -23.5], [0, -28.2]]],
  ['up the dais', [[0, 0, -31], [0, -35.6]]],
  ['down the aisle', [[0, 0, 27], [0, 23], [0, -23]]],
  ['into a niche', [[0, 0, 10], [3.8, 10.1]]],
]; // prettier-ignore
