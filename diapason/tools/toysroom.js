// Test room for the controls in src/world/toys.js and the tone card.
import { Plan, sign } from '../src/gfx/kit.js';
import { Wheel, Lever, Stop, Button, Gauge, Lamp } from '../src/world/toys.js';
import { placeCard } from '../src/world/card.js';

export default {
  id: 'toys',
  start: 'start',
  ambient: [0.03, 0.028, 0.026],
  build(b, L) {
    const p = new Plan(b, L);
    p.room('toys', { x: [-4, 4], z: [-6, 0], h: 3.4, style: 'service', bare: 'n' });
    p.build();
    b.inCell('toys', () => {
      b.box('walnut', { at: [0, 0, -5.6], size: [6.4, 2.2, 0.5], solid: true });
      sign(b, 'PLEASE DO TOUCH', { at: [0, 2.45, -5.7], h: 0.26 });
    });
    L.mark('start', 0, 0, -1.5, 0);
  },
  hang(L) {
    const z = -5.34;
    const log = (n) => (v) => console.log('[toy]', n, typeof v === 'object' ? '' : v);
    const g = new Gauge(L, { at: [-1.9, 1.75, z], text: 'WIND', value: 0.1 });
    new Gauge(L, { at: [-1.4, 1.75, z], r: 0.16, text: 'PEDAL', value: 0.7 });
    const wheel = new Wheel(L, { at: [-2.5, 1.2, z], hold: 3, onTurn: (k) => (g.value = k), onDone: log('wheel') });
    const small = new Wheel(L, { at: [-1.6, 1.1, z], r: 0.18, spokes: 4, tint: 'bottle', hold: 2, keep: false });
    const lever = new Lever(L, { at: [-0.6, 1.3, z], onThrow: log('lever') });
    new Lever(L, { at: [-0.2, 1.3, z], on: true, tint: 'bottle' });
    const stops = ['Bourdon\n16', 'Vox\nHumana', 'Nason\n4', 'Tuba\nMirabilis'].map(
      (text, i) => new Stop(L, { at: [0.45 + (i % 2) * 0.14, 1.45 - Math.floor(i / 2) * 0.14, z], text, out: i === 1, onPull: log(text) }),
    );
    const button = new Button(L, { at: [1.1, 1.35, z], onPress: log('button') });
    new Button(L, { at: [1.35, 1.35, z], tint: 'celadon', lit: false });
    const lamps = ['mustard', 'coral', 'celadon'].map((tint, i) => new Lamp(L, { at: [1.1 + i * 0.12, 1.6, z], tint, on: i !== 1 }));
    return { wheel, small, lever, stops, button, lamps, g };
  },
  lab(G, L) {
    window.toys = this.hang(L);
    placeCard({ G, L }, L, [2.2, 2.2, -5.5], { ry: 0, level: 'w1' });
  },
  async setup(S, L) {
    window.toys = this.hang(L);
    placeCard(S, L, [2.2, 2.2, -5.5], { ry: 0, level: 'w1' });
  },
};
