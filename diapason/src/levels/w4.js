// WATCH FOUR: OUTSIDE WORK. (map to come)
import { makeBackdrop, sunIn } from '../gfx/backdrop.js';
import { build } from './w4/place.js';
import { hang } from './w4/things.js';
import { first, lock } from './w4/wayout.js';
import { plain } from './w4/plain.js';
import { mast } from './w4/mast.js';
import { field } from './w4/field.js';
import { back } from './w4/home.js';
import { tour } from './w4/visit.js';

export default {
  id: 'w4',
  title: 'Outside Work',
  start: 'start',
  ambient: [0.004, 0.004, 0.005],
  sky: [
    [0.05, 0.03, 0.018],
    [0.004, 0.004, 0.005],
  ],
  sunShadow: { dir: sunIn('hull'), color: [1, 0.86, 0.66], power: 9, radius: 34, far: 170 },
  bake: { cell: 0.5, probe: 5 },
  killY: -80,
  enemies: ['hush', 'stopper', 'tick', 'muffler', 'damper'],
  crew: ['achterberg'],
  speakers: ['achterberg'],
  build(b, L) {
    build(b, L);
    L.backdrop = makeBackdrop(L.G, L, { view: 'hull' });
  },
  async setup(S, L) {
    hang(S, L);
  },
  beats: [lock, first, plain, mast, field, back],
  tour,
};
