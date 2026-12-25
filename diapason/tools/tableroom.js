// Test level for src/modes/command.js: the plot table on the real bridge, with the real outside.
//   node tools/play.mjs --mod ../../tools/tableroom.js [--beat lesson|two|let|whole|early] --sec 400 --tier low
//   node tools/play.mjs --mod "../../tools/tableroom.js?room=small" …     a small room instead: loads in a few seconds
//   node tools/shot.mjs --mod ../tools/tableroom.js --out dir --cam table:0,3.6,3.05,0,-0.6
import { Plan } from '../src/gfx/kit.js';
import { buildBridge } from '../src/gfx/decks/front/bridge.js';
import '../src/gfx/decks/front/console.js';
import { plotTable } from '../src/gfx/decks/front/desks.js';
import { makeBackdrop } from '../src/gfx/backdrop.js';
import { placeTable } from '../src/modes/command.js';
import { Battle } from '../src/modes/command/battle.js';
import { Pilot } from '../src/modes/command/pilot.js';
import { skyCard } from './frontsky.js';

const ask = new URL(import.meta.url).searchParams;
const small = ask.get('room') === 'small';

const ring = (n, kind, gap) => Array.from({ length: n }, (_, i) => [i * gap, kind, (i % 2 ? -1 : 1) * (28 + i * 7), `d${(i * 3) % 8}`, 0]);
/** Far more than anybody could deal with: to see it lost, offered, handed over and finished. */
const HOPELESS = {
  name: 'hopeless',
  title: 'Hopeless',
  waves: [
    { at: 1, from: 'everywhere', ships: ring(12, 'bombers', 0.5) },
    { at: 6, from: 'everywhere', ships: ring(8, 'tender', 0.8) },
    { at: 14, from: 'everywhere', ships: ring(12, 'bombers', 0.5) },
  ],
};

const level = {
  id: 'tableroom',
  title: 'Table room',
  start: 'start',
  ambient: small ? [0.03, 0.026, 0.026] : [0.028, 0.022, 0.024],
  sky: [0.6, 0.38, 0.3],
  build(b, L) {
    if (small) {
      const p = new Plan(b, L);
      p.room('hall', { x: [-7, 7], z: [-9, 7], h: 6, style: 'console' });
      p.build();
      b.inCell('hall', () => (this.table = plotTable(b, { at: [0, 0, 0] }).chart));
      L.mark('start', 0, 0, 3.2, 0);
      return;
    }
    L.backdrop = L.G ? makeBackdrop(L.G, L, { view: 'bridge' }) : skyCard();
    const p = new Plan(b, L);
    p.room('ante', { x: [-5.5, 5.5], z: [27.1, 40], y: 4.05, h: 4.6, style: 'console' });
    p.cut('ante', 'n', { at: 0, w: 3.2, h: 3.4 });
    p.build();
    const F = buildBridge(b, L, { from: { cell: 'ante', gap: 0.5, door: { type: 'louvre', tint: 'oxblood' } } });
    this.table = F.plot.chart;
    L.mark('start', 0, 1.35, 3.6, 0);
  },
  setup(S, L) {
    placeTable(L, { frame: this.table });
  },
  /** For tools/shot.mjs: the table some way into a battle, without anybody playing. ?t=seconds ?phase=let */
  lab(G, L) {
    const T = placeTable(L, { frame: this.table });
    const b = new Battle({ phases: [ask.get('phase') || 'two'], seed: 'lab' });
    const p = new Pilot(b, { skill: 0.8, seed: 'lab' });
    b.start(0);
    T.use(b);
    T.wake = 1;
    T.desk.rise = 1;
    for (let t = 0; t < +(ask.get('t') || 14); t += 1 / 30) {
      b.step(1 / 30);
      const a = p.next(1 / 30);
      if (a) p.apply(a);
      for (const e of b.take()) T.tell(e);
      T.desk.update(1 / 30, b.wind);
      T.update(1 / 30);
    }
    T.draw(G.engine.camera);
  },
  beats: [
    { id: 'lesson', at: 'start', run: (S, L) => run(S, L, { phases: ['lesson'], lesson: true }) },
    { id: 'two', at: 'start', run: (S, L) => run(S, L, { phases: ['two'] }) },
    { id: 'let', at: 'start', run: (S, L) => run(S, L, { phases: ['let'] }) },
    { id: 'whole', at: 'start', run: (S, L) => run(S, L, { lesson: true, dark: true }) },
    { id: 'lose', at: 'start', run: (S, L) => run(S, L, { phases: [HOPELESS], hard: 2, skill: 0.1 }) },
    { id: 'end', run: (S, L) => S.end({ next: null, rank: 1, notes: [['Battles', L.log?.length || 0]] }) },
  ],
};
/** Run the mode once and write down what it said. */
async function run(S, L, o) {
  const heard = {};
  await S.wait(0.4);
  const onEvent = (w, i) => {
    heard[w] = (heard[w] || 0) + 1;
    (L.said ||= []).push([w, i]);
  };
  const r = await S.mode('command', { ...o, ...level.with, onEvent });
  (L.log ||= []).push(r);
  console.log(`[table] ${JSON.stringify(o)} -> ${JSON.stringify(r)} | ${Object.entries(heard).map((e) => e.join(' ')).join(', ')}`); // prettier-ignore
  await S.wait(0.6);
}
export default level;
