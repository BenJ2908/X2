// WATCH FOUR: OUTSIDE WORK. (map to come)
import { makeBackdrop, sunIn } from '../gfx/backdrop.js';
import { build } from './w4/place.js';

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
  enemies: ['hush', 'stopper', 'tick', 'damper'],
  crew: ['achterberg'],
  speakers: ['achterberg'],
  build(b, L) {
    build(b, L);
    L.backdrop = makeBackdrop(L.G, L, { view: 'hull' });
  },
  beats: [],
};
