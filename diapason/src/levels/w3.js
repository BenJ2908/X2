// WATCH THREE: Battery Six.
import { makeBackdrop, sunIn } from '../gfx/backdrop.js';
import { build } from './w3/place.js';
import { hang } from './w3/things.js';
import { climb } from './w3/climb.js';
import { moths, rest, seat, tenders } from './w3/gun.js';
import { jam, shaft } from './w3/shaft.js';
import { kettle } from './w3/kettle.js';
import { jobs, tour } from './w3/visit.js';

export default {
  id: 'w3',
  title: 'Battery Six',
  start: 'start',
  ambient: [0.05, 0.042, 0.038],
  hour: 'haze', // golden cloud, lavender shadows
  sky: [[0.6, 0.45, 0.42], [0.2, 0.14, 0.15]], // prettier-ignore
  sunShadow: { dir: sunIn('battery'), color: [1, 0.82, 0.58], power: 2.5, radius: 10 },
  fog: { color: [0.05, 0.04, 0.03], density: 0.004 },
  enemies: ['tick'],
  crew: ['threlkeld', 'bao', 'merriweather', 'gunner'],
  build(b, L) {
    build(b, L);
    L.backdrop = makeBackdrop(L.G, L, { view: 'battery' });
  },
  async setup(S, L) {
    hang(S, L);
  },
  beats: [climb, seat, moths, jam, shaft, tenders, rest, kettle],
  tour,
  jobs,
};
