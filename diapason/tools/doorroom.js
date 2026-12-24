// Test room for doors: one of each kind, shut, half open and open.
import { Plan } from '../src/gfx/kit.js';
export default {
  id: 'doors',
  ambient: [0.03, 0.028, 0.026],
  build(b, L) {
    const p = new Plan(b, L);
    p.room('a', { x: [-8, 8], z: [-6, 0], h: 3.6, style: 'service' });
    p.room('b', { x: [-8, 8], z: [-13, -6.7], h: 3.6, style: 'service' });
    p.link('a', 'b', { at: -5, w: 2.4, h: 2.6, id: 'one', door: { type: 'louvre' } });
    p.link('a', 'b', { at: 0, w: 2.4, h: 2.6, id: 'two', door: { type: 'louvre', locked: true } });
    p.link('a', 'b', { at: 5, w: 3, h: 2.8, id: 'three', door: { type: 'heavy' } });
    p.build();
    L.mark('start', 0, 0, -1, 0);
  },
};
