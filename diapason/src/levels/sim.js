// THE SIMULATOR. Under construction: see sim/map.js.
import { build } from './sim/room.js';
import { Blocks, prepare } from './sim/blocks.js';

export default {
  id: 'sim',
  title: 'The Simulator',
  start: 'start',
  ambient: [0.022, 0.022, 0.022],
  enemies: ['hush', 'muffler', 'stopper', 'tick', 'damper', 'verger', 'officer', 'timpanist', 'metronome', 'grand', 'rest'],
  crew: ['pell', 'binns'],
  build(b, L) {
    build(b, L);
  },
  async setup(S, L) {
    L.sim ||= prepare(L);
    L.blocks = new Blocks(S, L);
  },
  /** For tools/shot.mjs. */
  lab(G, L) {
    L.sim ||= prepare(L);
    L.script = { until: () => {}, dead: false };
    L.blocks = new Blocks(L.script, L);
    window.blocks = L.blocks;
  },
  beats: [],
};
