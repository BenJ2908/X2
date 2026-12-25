// DRAFT while Watch One is being built. src/levels/w1.js is what the game loads.
import { makeBackdrop } from '../../gfx/backdrop.js';
import { build } from './place.js';
import { hang } from './things.js';
import { punch, tram } from './wayin.js';
import { strings } from './work.js';
import { breach, shift } from './fight.js';
import { hangSnap, snap } from './snap.js';
import { tea } from './tea.js';
import { jobs, tour } from './visit.js';

export default {
  id: 'w1d',
  title: 'Clock In',
  start: 'start',
  ambient: [0.02, 0.019, 0.018],
  fog: { color: [0.075, 0.052, 0.032], density: 0.0085 },
  bake: { rays: 6 }, // DRAFT
  enemies: ['hush', 'tick', 'muffler', 'stopper'],
  crew: ['dunnock', 'mabbutt', 'binns', 'fipple'],
  build(b, L) {
    build(b, L);
    L.backdrop = makeBackdrop(L.G, L, { view: 'gap', yaw: Math.PI });
  },
  async setup(S, L) {
    hangSnap(L, hang(S, L));
  },
  beats: [tram, punch, strings, breach, shift, snap, tea],
  tour,
  jobs,
};
