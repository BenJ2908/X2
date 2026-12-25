// Test room for the valves mode (src/modes/valves.js): a service room with a bare wall to hang wind-chests on.
//   node tools/play.mjs --mod ../../tools/valveroom.js --beat hard
//   node tools/shot.mjs --mod ../tools/valveroom.js --eval "lab_chest('hard')" --cam a:0,1.6,-1.6,0,0,50
import { Plan, sign } from '../src/gfx/kit.js';
import { Chest } from '../src/modes/valves/chest.js';

export const WALL = -4; // z of the wall the chests hang on

/** The boards this room knows. */
export const BOARDS = {
  lesson: { size: [4, 3], seed: 11, outlets: 1, blanks: 0.6, lesson: true, labels: ['SHUTTER\nTHREE'], title: 'WIND CHEST 3' },
  pair: { size: [4, 3], seed: 5, outlets: 2, leaks: 1 },
  hard: { size: [5, 4], seed: 9, outlets: 2, leaks: 2, rust: 2, oneway: 1, labels: ['SHUTTER\nTHREE', 'SHUTTER\nFOUR'], title: 'WIND CHEST 3' },
  chord: { size: [5, 4], seed: 21, outlets: 3, leaks: 3, rust: 3, oneway: 1, cracked: 1, clock: 75 },
  late: { size: [5, 4], seed: 33, outlets: 2, leaks: 2, rust: 2, clock: 45 },
};

export default {
  id: 'valveroom',
  start: 'start',
  ambient: [0.03, 0.028, 0.026],
  build(b, L) {
    const p = new Plan(b, L);
    p.room('hall', { x: [-3.4, 3.4], z: [WALL, 3], h: 3.6, style: 'service' });
    p.build();
    b.inCell('hall', () => sign(b, 'WIND IS FREE. PIPE IS NOT.', { at: [0, 3.05, WALL + 0.02], h: 0.24 }));
    L.mark('start', 0, 0, -1.2, 0);
    L.mark('chest', 0, 0, WALL, 0);
  },
  async setup(S, L) {
    // one that belongs to the level, for the beat that takes it over
    S.chest = window.chest = new Chest(L, { at: [0, 0, WALL], ...BOARDS.lesson });
  },
  beats: [
    ...Object.keys(BOARDS).map((id) => ({
      id,
      at: 'start',
      async run(S, L) {
        if (id !== 'lesson') S.chest.dispose();
        const said = [];
        const o = id === 'lesson' ? { cabinet: S.chest, lesson: true } : { at: 'chest', ...BOARDS[id] };
        const r = await S.mode('valves', { ...o, onDone: () => said.push('done'), onWrong: (who, n) => said.push(`${who} ${n}`) });
        console.log('[valves]', id, JSON.stringify(r), said.join(', '));
        await S.wait(0.6);
      },
    })),
    {
      id: 'end',
      at: 'start',
      async run(S) {
        S.end({ next: null, rank: 1, notes: [['Proved', 1]] });
      },
    },
    // after the end, so only --beat idle gets here: an empty room to try things in
    { id: 'idle', at: 'start', run: (S) => S.wait(1e6) },
  ],
  lab(G, L) {
    window.lab_chest = (name = 'hard', o = {}) => {
      window.chest?.dispose();
      const c = (window.chest = new Chest(L, { at: [0, 0, WALL], ...BOARDS[name], ...o }));
      return [c.width, c.top, c.board.par];
    };
    /** Run the wind for a while; right: how many places of the answer to put right first ('all' for every one). */
    window.lab_run = (right, sec) => {
      const c = window.chest;
      c.open.set(1);
      c.main(true);
      let n = right === 'all' ? 99 : right;
      const order = c.answer();
      for (const i of order) {
        if (n-- <= 0) break;
        c.board.cells[i].rot = c.board.cells[i].want;
        c.fits[i].spin.set((c.board.cells[i].want * Math.PI) / 2);
        c.fits[i].dirty = true;
        c.board.seat(i);
      }
      for (let t = 0; t < sec; t += 1 / 60) c.update(1 / 60);
      return { ends: c.board.ends.n, solved: c.board.solved(c.mark) };
    };
    window.lab_tris = () => {
      let tris = 0;
      let draws = 0;
      window.chest.root.traverse((m) => {
        if (!m.isMesh) return;
        draws++;
        tris += (m.geometry.index.count / 3) * (m.isInstancedMesh ? m.count : 1);
      });
      return { tris, draws };
    };
  },
};
