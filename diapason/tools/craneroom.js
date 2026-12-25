// Test room for the crane (src/modes/crane.js): the end of a hangar with a gantry across it, a booth up on legs, and some
// people of the Quiet who have dug in behind crates and never looked up.
//   node tools/play.mjs --mod ../../tools/craneroom.js --beat squad
import { Plan, crate, drum, sign } from '../src/gfx/kit.js';
import {
  gantryCrane,
  controlBooth,
  louvreFrame,
  overheadRail,
  cutterHanger,
  fuelCart,
  toolChest,
  cableReel,
  lane,
  deckLamps,
} from '../src/gfx/decks/works.js';
import { Crane } from '../src/modes/crane.js';

const Z = -8; // the gantry stands here
const H = 15;
const TOP = H + 0.6; // of the rails
const RAIL = [
  [-11, TOP, Z],
  [11, TOP, Z],
];
// a second pair of rails, running away from the booth
const AWAY = [
  [-8.5, TOP, 12],
  [-8.5, TOP, -24],
];
const SQUAD = [
  [6, -9.5],
  [7.6, -7.4],
  [4.6, -7.2],
  [8.8, -9.8],
];

export default {
  id: 'craneroom',
  start: 'start',
  ambient: [0.022, 0.021, 0.022],
  fog: { color: [0.13, 0.085, 0.062], density: 0.006 },
  build(b, L) {
    const p = new Plan(b, L);
    p.room('deck', { x: [-23, 23], z: [-34, 34], h: 22, style: 'hangar', reverb: 'hall', sky: true });
    p.cut('deck', 'n', { at: 0, w: 16, h: 16, y0: 0, kind: 'louvre' });
    p.build();
    b.inCell('deck', () => {
      louvreFrame(b, { at: [0, 0, -34], w: 16, h: 16, n: 3 });
      b.light({
        type: 'rect',
        at: [0, 8, -34.4],
        dir: [0, -0.12, 1],
        u: [1, 0, 0],
        w: 15,
        h: 14,
        color: 0xffb488,
        power: 420,
        range: 80,
        clear: 2,
      });
      gantryCrane(b, { at: [0, 0, Z], span: 34, h: H, rails: 30 });
      controlBooth(b, { at: [0, 6, 31], ry: Math.PI, w: 9, d: 4, under: 6, desk: false });
      for (const s of [-1, 1]) {
        overheadRail(
          b,
          [
            [s * 18.5, 17, 32],
            [s * 18.5, 17, -30],
          ],
          { hang: 5, step: 10 },
        );
        cutterHanger(b, { at: [s * 18.5, 16.7, 12], span: 3 });
        lane(
          b,
          [
            [s * 11, 30],
            [s * 11, -30],
          ],
          { w: 0.2 },
        );
        deckLamps(
          b,
          [
            [s * 11.5, 28],
            [s * 11.5, -28],
          ],
          { pitch: 4 },
        );
      }
      for (const s of [-1, 1]) b.box('enamel', { at: [-8.5 + s * 0.75, TOP - 0.5, -6], size: [0.24, 0.5, 44], tint: 'mustard', bevel: 0.02 });
      // what they are hiding behind
      crate(b, { at: [5.2, 0, -5.4], label: 'PIES' });
      crate(b, { at: [7.4, 0, -5.2], ry: 0.3, label: 'SPARE SKY' });
      crate(b, { at: [9.8, 0, -5.8], ry: -0.2 });
      fuelCart(b, { at: [-12, 0, -3], ry: 0.4 });
      toolChest(b, { at: [-6, 0, -14], ry: 0.2, label: 'NOT YOURS' });
      cableReel(b, { at: [-15, 0, 6], ry: 0.6 });
      for (const [x, z] of [
        [14, 2],
        [14.7, 2.6],
        [13.7, 2.9],
      ])
        drum(b, { at: [x, 0, z] });
      sign(b, 'MIND YOUR HEAD.\nIT IS THE ONLY ONE ISSUED.', { at: [-22.96, 3, -4], ry: Math.PI / 2, h: 1.2, w: 5 });
    });
    L.mark('start', 0, 0, 20, 0);
    L.mark('booth', 0, 6, 30.6, 0);
    SQUAD.forEach(([x, z], i) => L.mark(`q${i}`, x, 0, z, 0.2 * i - 0.3));
    L.mark('q4', -2.5, 0, -9.4, 0);
    L.mark('q5', -9.4, 0, -14, 0.4);
    L.mark('q6', -7.6, 0, -13, -0.4);
  },
  async setup(S, L) {
    S.crane = window.crane = new Crane(L, { rail: RAIL, load: 'cutter' });
  },
  beats: [
    beat('squad', { lesson: true }),
    beat('zone', { zone: [-8, 0, -12, -2, 5, -4], targets: () => [] }, false),
    beat('piano', { load: 'crate', drops: 2 }),
    beat('away', { rail: AWAY, lesson: true }),
    beat('visitors', { free: true }, false),
    { id: 'end', at: 'start', run: (S) => S.end({ next: null, rank: 1, notes: [['Dropped', 1]] }) },
    // after the end, so only --beat idle gets here: an empty room to try things in
    { id: 'idle', at: 'start', run: (S) => S.wait(1e6) },
  ],
};

function beat(id, o, foes = true) {
  return {
    id,
    at: 'start',
    async run(S, L) {
      if (o.load || o.rail) {
        S.crane.dispose();
        S.crane = window.crane = new Crane(L, { rail: o.rail || RAIL, load: o.load });
      }
      if (foes)
        S.spawn('squad', [
          ...SQUAD.map((q, i) => [i === 1 ? 'muffler' : 'hush', `q${i}`, { calm: true }]),
          ...(o.rail ? ['q5', 'q6'] : ['q4']).map((q) => ['hush', q, { calm: true }]),
        ]);
      const said = [];
      const note =
        (k) =>
        (...a) =>
          said.push(`${k}:${a.map((v) => (typeof v === 'object' ? (v?.kind ?? '') : v)).join('/')}`);
      const r = await S.mode('crane', {
        crane: S.crane,
        booth: 'booth',
        ...o,
        load: undefined,
        onMiss: note('miss'),
        onHit: note('hit'),
        onNotice: note('notice'),
        onIdle: note('idle'),
      });
      console.log('[crane]', id, JSON.stringify(r), said.join(' '));
      for (const a of [...L.actors]) if (!a.isPlayer) L.removeActor?.(a);
      await S.wait(0.5);
      if (id !== 'away') {
        S.crane.dispose();
        S.crane = window.crane = new Crane(L, { rail: RAIL, load: 'cutter' });
      }
    },
  };
}
