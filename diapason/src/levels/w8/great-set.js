// A corner of the Great, for one of the endings: the bottom of the big stairs, an urn, a banner that is still wet.
import { GREAT } from './map.js';

export function corner(b, L) {
  L.cell('great', { box: [GREAT.x[0], 0, GREAT.z[0], GREAT.x[1], GREAT.h, GREAT.z[1]], reverb: 'hall', label: 'The Great' });
  b.inCell('great', () => {
    b.box('parquet', { at: [120, -0.2, 0.5], size: [16, 0.2, 17], solid: true, seg: 0.8, surf: 'wood' });
    b.light({ at: [120, 6, 2], color: 0xffd9a6, power: 60, range: 18, size: 0.3 });
  });
  L.mark('g.step', 120, 0, 2, 0);
}
