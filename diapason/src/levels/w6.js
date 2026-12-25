// WATCH SIX: THE ECHO. (map to come)
import { build } from './w6/place.js';

export default {
  id: 'w6',
  title: 'The Echo',
  start: 'start',
  ambient: [0.014, 0.0135, 0.014],
  fog: { color: [0.012, 0.011, 0.012], density: 0.016 },
  enemies: ['verger', 'officer', 'timpanist', 'hush', 'stopper', 'muffler'],
  crew: ['obuya', 'caesura', 'fipple', 'stroud'],
  build(b, L) {
    build(b, L);
  },
  async setup() {},
  beats: [{ id: 'ask', at: 'ask', async run(S) { await S.wait(1e9); } }], // prettier-ignore
};
