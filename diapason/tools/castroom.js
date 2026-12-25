// Test level for people: a lit room for line-ups, close-ups, walks, poses and falls.
import * as THREE from 'three';
import { Plan } from '../src/gfx/kit.js';

export default {
  id: 'cast',
  title: 'Cast room',
  ambient: [0.05, 0.047, 0.043],
  build(b, L) {
    const p = new Plan(b, L);
    p.room('cast', { x: [-10, 10], z: [-7, 7], h: 4.4, style: 'service' });
    p.window('cast', 'e', { at: 0, w: 5, h: 2.6, y0: 1, light: { color: 0xffd0a0, power: 16 } });
    p.build();
    L.mark('start', 0, 0, 5, 0);
  },
  async lab(G, L) {
    try {
      const m = await import('/tools/castdev.js');
      await m.dev(G, L);
    } catch (e) {
      console.log('[lab] FAILED', e.stack);
    }
  },
};
