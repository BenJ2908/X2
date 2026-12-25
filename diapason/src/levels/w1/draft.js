// DRAFT while Watch One is being built. src/levels/w1.js is what the game loads.
import { build } from './place.js';
import { placeString, placeStrobe } from '../../modes/tuning.js';
import { H, stringAt } from './map.js';

export default {
  id: 'w1d',
  title: 'Clock In',
  start: 'landing',
  ambient: [0.02, 0.019, 0.018],
  fog: { color: [0.075, 0.052, 0.032], density: 0.0085 },
  build,
  async setup(S, L) {
    for (const n of [4, 7, 9]) {
      const [, x, z, r] = stringAt(n);
      placeString(L, { at: [x, 0, z], r, n, up: H, ry: n === 7 ? -Math.PI / 2 : Math.PI / 2 });
      placeStrobe(L, { at: `string${n}`, string: n });
    }
  },
  beats: [{ id: 'look', at: 'landing', run: (S) => S.wait(5) }],
};
