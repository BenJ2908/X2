// One bare room that goes straight into the proof mode and keeps its answer. See tools/hands.mjs.
import { Plan } from '../src/gfx/kit.js';
import { MODES } from '../src/levels/index.js';
import * as proof from './proofmode.js';

export default {
  start: 'start',
  ambient: [0.03, 0.028, 0.026],
  build(b, L) {
    const p = new Plan(b, L);
    p.room('hall', { x: [-6, 6], z: [-6, 8], h: 4, style: 'service' });
    p.build();
    L.mark('start', 0, 0, 6, 0);
  },
  async setup() {
    MODES.proof = async () => proof;
  },
  beats: [
    {
      id: 'mode',
      at: 'start',
      async run(S, L) {
        L.result = await S.mode('proof');
        await S.wait(600);
      },
    },
  ],
};
