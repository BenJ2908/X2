import { Plan, sign, floorSign, crate, drum, locker, bench, desk, chair, pipeRank, railing, stairs, walkway, valve, globe } from '../src/gfx/kit.js';
export default {
  id: 'test',
  ambient: [0.03, 0.028, 0.026],
  build(b, L) {
    const p = new Plan(b, L);
    p.room('hall', { x: [-7, 7], z: [-34, 0], h: 7, style: 'great', ceil: 'vault', rise: 2.6 });
    p.room('corr', { x: [-1.6, 1.6], z: [0.7, 22], h: 3.2, style: 'service' });
    p.link('hall', 'corr', { w: 2.4, h: 2.6 });
    p.window('hall', 'e', { at: -17, w: 6.4, h: 3.6, y0: 1.4, light: { color: 0xffd0a0, power: 14 } });
    p.build();
    b.inCell('hall', () => {
      bench(b, { at: [-5.2, 0, -10], ry: Math.PI / 2 });
      bench(b, { at: [-5.2, 0, -14], ry: Math.PI / 2 });
      pipeRank(b, { at: [0, 0, -33.2], w: 5.2, h: 6, n: 13, shape: 'v' });
      sign(b, 'STRINGWORKS', { at: [0, 3.2, -0.02], ry: Math.PI, h: 0.55 });
      for (const z of [-8, -16, -24]) sign(b, 'SING\nON PITCH', { at: [-6.75, 3, z], ry: Math.PI / 2, style: 'banner', w: 1.2, h: 3 });
    });
    b.inCell('corr', () => {
      crate(b, { at: [1, 0, 9], label: 'ROSIN' });
      crate(b, { at: [0.95, 0.9, 9.05], size: [0.7, 0.6, 0.7], ry: 0.3, tint: 'celadon' });
      drum(b, { at: [-1.1, 0, 12], label: 'WHALE OIL' });
      drum(b, { at: [-1.05, 0, 12.7], tint: 'oxide' });
      locker(b, { at: [-1.3, 0, 6], ry: Math.PI / 2, n: 4, first: 21 });
      desk(b, { at: [1.2, 0, 15], ry: -Math.PI / 2, w: 2 });
      chair(b, { at: [0.4, 0, 15], ry: Math.PI / 2 });
      floorSign(b, 'KEEP LEFT', { at: [0, 0, 4], h: 0.5, w: 2.2 });
      sign(b, 'NO WHISTLING', { at: [-1.58, 1.7, 17], ry: Math.PI / 2, h: 0.3 });
    });
  },
};
