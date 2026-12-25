// The clapper: a bronze teardrop with a wax seal over the pin. Pull the ring, throw it, and stand well back.
import { C, seg, spindle } from './shapes.js';

export const clapper = {
  muzzle: [0, 0, -0.05],
  left: [0, 0, 0],
  sight: [0, 0.08, 0],
  body(b) {
    spindle(
      b,
      'brass',
      [0, -0.052, 0],
      [0, 0.052, 0],
      [
        [0, 0],
        [0.013, 0.01],
        [0.03, 0.09],
        [0.0375, 0.24],
        [0.036, 0.38],
        [0.028, 0.56],
        [0.0185, 0.72],
        [0.0135, 0.84],
        [0.0135, 0.9],
        [0.0165, 0.92],
        [0.0165, 0.97],
        [0.012, 1],
        [0, 1],
      ],
      { tint: C.bronze, n: 18, lo: 9, crease: 0.7 },
    );
    spindle(b, 'brass', [0, -0.0305, 0], [0, -0.021, 0], [[0.0372, 0], [0.0402, 0.1], [0.0402, 0.9], [0.038, 1]],
      { tint: C.brass, n: 18, lo: 9 }); // prettier-ignore
    // wax over the pin
    spindle(b, 'rubber', [0.0125, 0.024, 0], [0.024, 0.029, 0], [[0.0085, 0], [0.0095, 0.4], [0.006, 1], [0, 1.05]],
      { tint: C.wax, n: 10, lo: 6, gloss: 0.5 }); // prettier-ignore
  },
  parts: {
    ring: {
      at: [0, 0.0575, 0],
      build(b) {
        b.torus('steel', {
          at: [0, 0.0135, 0],
          rot: [Math.PI / 2, 0, 0],
          R: 0.0125,
          r: 0.0017,
          seg: seg(b, 16, 8),
          tubeSeg: seg(b, 5, 3),
          tint: C.nickel,
        });
        spindle(
          b,
          'steel',
          [0, -0.006, 0],
          [0, 0.002, 0],
          [
            [0.0035, 0],
            [0.0035, 1],
            [0, 1.2],
          ],
          { tint: C.nickel, n: 8, lo: 5 },
        );
      },
    },
  },
};
