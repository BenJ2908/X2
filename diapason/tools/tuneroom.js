// Test level for src/modes/tuning.js: a slice of the String Hall with two stands, and an organ pipe in a side room.
//   node tools/play.mjs --mod ../../tools/tuneroom.js [--beat lesson|plain|quick|clamped|clock|pipe] [--job strings]
//   node tools/tunehands.mjs look|hands|leave|try      pictures of the mode, real hands, restarts half way
import { Plan, crate, sign } from '../src/gfx/kit.js';
import { cableDrum, capstan, pit, rosinBarrel, string, stringGuide } from '../src/gfx/decks/works.js';
import { tuningPipe } from '../src/gfx/decks/front/organ.js';
import { placeRound, placeStrobe, placeString, stand, stringHole, stringRound } from '../src/modes/tuning.js';

const H = 18;
const PIT = [-5, -16, 5, -1];
/** n, x, z, radius: strings that only stand there. */
const OTHERS = [
  [1, -3.2, -5.2, 0.5],
  [2, 1.4, -6.6, 0.42],
  [3, -2.4, -10.6, 0.3],
  [5, 2.2, -13.2, 0.24],
  [6, -3.4, -14.2, 0.16],
  [7, 4.3, -8, 0.34],
];

const level = {
  id: 'tuneroom',
  title: 'Tuning room',
  start: 'start',
  ambient: [0.02, 0.019, 0.018],
  fog: { color: [0.075, 0.052, 0.032], density: 0.009 },
  build(b, L) {
    const p = new Plan(b, L);
    p.room('hall', { x: [-13, 13], z: [-18, 12], h: H, style: 'strings', reverb: 'hall', holes: [PIT], glass: { e: 0xbfd8c6 } });
    p.room('loft', { x: [-4, 4], z: [12.7, 20], h: 4.2, style: 'strings' });
    p.link('hall', 'loft', { w: 2.4, h: 2.6 });
    p.build();
    b.inCell('hall', () => {
      pit(b, { box: PIT, depth: 26, rail: [{ side: 's', from: -1.3, to: 1.3 }] });
      for (const [n, x, z, r] of OTHERS) {
        string(b, { at: [x, 0, z], r, n, up: H, down: 24, face: 0 });
        stringGuide(b, { at: [x, 0, z], r, span: (5 - Math.abs(x)) * 2, n });
      }
      stringHole(b, { at: [0, 0, -1.9], r: 0.34, up: H });
      stand(b, { at: [0, 0, 0], ry: 0 });
      capstan(b, { at: [9.2, 0, 4.6], ry: Math.PI, n: 4 });
      cableDrum(b, { at: [-11.4, 0, 10.4], ry: 0.3, label: 'No. 9 SPARE' });
      for (const [x, z, o] of [[-11.4, 1.6, true], [-10.7, 1.0, false]]) rosinBarrel(b, { at: [x, 0, z], open: o, face: 1.2 }); // prettier-ignore
      crate(b, { at: [-12, 0, 3.6], label: 'FELT', ry: 0.4 });
    });
    b.inCell('loft', () => {
      this.pipe = tuningPipe(b, { at: [2.2, 0, 17], ry: -0.6, live: true });
      b.light({ at: [0, 3.4, 17.6], power: 7, range: 9, color: 0xffe2b8 });
      sign(b, 'PIPES', { at: [0, 2.9, 12.72], h: 0.4 });
    });
    L.mark('start', 0, 0, 5, 0);
    L.mark('string4', 0, 0, 0, 0);
    L.mark('string7', 6.2, 0, -8, Math.PI / 2);
    L.mark('round', -4.6, 0, 6.6, Math.PI / 2);
    L.mark('pipe', 1.4, 0, 18.2, -0.6);
  },
  setup(S, L) {
    place(L);
  },
  /** For tools/shot.mjs: the hall as it stands. The mode itself is photographed with tools/tunehands.mjs look. */
  lab(G, L) {
    place(L).sing(0.8);
    placeRound(L, 'round');
  },
  jobs: { strings: (S, L) => stringRound(S, L, 'round', { seconds: S.args.seconds }) },
  beats: [
    { id: 'lesson', at: 'string4', run: (S, L) => tune(S, L, { string: 4, at: 'string4', lesson: true }) },
    { id: 'plain', at: 'string4', run: (S, L) => tune(S, L, { string: 4, at: 'string4' }) },
    { id: 'quick', at: 'string4', run: (S, L) => tune(S, L, { string: 4, at: 'string4', partials: 1, quick: true }) },
    { id: 'clamped', at: 'string7', run: (S, L) => tune(S, L, { string: 7, at: 'string7', clamped: [4.3, 9, -8] }) },
    { id: 'clock', at: 'string4', run: (S, L) => tune(S, L, { string: 4, at: 'string4', clock: 5 }) },
    { id: 'pipe', at: 'pipe', run: (S, L) => tune(S, L, { kind: 'pipe', string: 'F SHARP', frame: level.pipe }) },
    { id: 'end', run: (S, L) => S.end({ next: null, slip: false, notes: [['Tuned', L.log?.length || 0]] }) },
    { id: 'round', at: 'round', run: (S, L) => stringRound(S, L, 'round', { seconds: 30 }) },
  ],
};
/** What a level puts there in setup(): a string that can move, and the instrument in front of it. */
function place(L) {
  placeStrobe(L, { at: 'string4', string: 4 });
  return placeString(L, { at: [0, 0, -1.9], r: 0.34, n: 4, up: H });
}
/** Run the mode once and write down what it said. */
async function tune(S, L, o) {
  const heard = [];
  await S.wait(0.4);
  const r = await S.mode('tuning', { ...o, on: (w, i) => heard.push(i?.n ? `${w}${i.n}` : w) });
  (L.log ||= []).push(r);
  console.log(`[tune] ${JSON.stringify(o)} -> ${JSON.stringify(r)} | ${heard.join(' ')}`);
  await S.wait(0.6);
}
export default level;
