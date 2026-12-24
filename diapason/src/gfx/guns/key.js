// The tuner's pitch key: a T-handled socket wrench as long as a forearm, and a tuning fork besides. Held by the shaft it
// makes a very good hammer. The slot down its middle glows when it has settled and can be struck again.
import { C, band, loft, row, seg, spindle, turn } from './shapes.js';

export const HEAD = -0.262; // where the cross-bar sits
export const key = {
  muzzle: [0, 0, HEAD],
  left: [0, 0, -0.12],
  sight: [0, 0.05, 0],
  body(b) {
    // leather-bound handle
    const wrap = [[0.0098, -0.062]];
    const n = b.fine ? 9 : 3;
    for (let i = 0; i <= n; i++) {
      const c = -0.06 + (i / n) * 0.122;
      wrap.push([0.0136, c], [0.0124, c + 0.0052]);
    }
    turn(b, 'leather', wrap, { tint: C.hide, n: 12, lo: 6, crease: 0.4 });
    band(b, 0.063, 0, 0.0142, 0.0142, 0.006);
    // square socket at the foot
    loft(
      b,
      'steel',
      [
        [0, 0, 0.062, 0.0105, 0.0105, 2],
        [0, 0, 0.072, 0.0155, 0.0155, 4],
        [0, 0, 0.098, 0.0162, 0.0162, 7],
      ],
      { tint: C.nickel, n: 16, lo: 8, sub: 1, round0: 0, round1: 0.0015 },
    );
    b.box('iron', { at: [0, 0, 0.0996], size: [0.0215, 0.0215, 0.0012], bevel: 0, tint: C.void });
    // the shaft: two tines with daylight between them
    turn(b, 'brass', [[0.0125, 0.064], [0.0152, 0.068], [0.0152, 0.078], [0.0118, 0.084]], { tint: C.brass, n: 14, lo: 7 }); // prettier-ignore
    for (const s of [-1, 1])
      loft(
        b,
        'brass',
        [
          [0, s * 0.0066, -0.08, 0.0088, 0.0036, 3],
          [0, s * 0.0064, -0.16, 0.0078, 0.0034, 3],
          [0, s * 0.0062, -0.232, 0.0074, 0.0034, 3],
        ],
        { tint: C.gilt, n: 10, lo: 6, sub: 1, round0: 0, round1: 0 },
      );
    head(b);
  },
  parts: {
    glow: {
      at: [0, 0, -0.156],
      build: (b) => b.box('glowing', { size: [0.0034, 0.0052, 0.142], bevel: 0.0004, tint: 0xffc070, power: 5 }),
    },
  },
};

/** The cross-bar: turned brass with walnut grips and a ball on each end. */
function head(b) {
  loft(
    b,
    'brass',
    [
      [0, 0, HEAD + 0.036, 0.0092, 0.0106, 3],
      [0, 0, HEAD + 0.024, 0.0135, 0.0145, 2.6],
      [0, 0, HEAD, 0.0165, 0.0175, 2.4],
      [0, 0, HEAD - 0.017, 0.0125, 0.0135, 2.2],
    ],
    { tint: C.brass, n: 14, lo: 7, round0: 0.001, round1: 0.007 },
  );
  for (const s of [-1, 1]) {
    spindle(
      b,
      'walnut',
      [s * 0.012, 0, HEAD],
      [s * 0.082, 0, HEAD],
      [[0.0118, 0], [0.0128, 0.12], [0.0108, 0.42], [0.0118, 0.75], [0.0112, 1]], // prettier-ignore
      { tint: C.rosewood, n: 12, lo: 6 },
    );
    for (const t of row(0.018, 0.074, 2))
      spindle(b, 'brass', [s * t, 0, HEAD], [s * (t + 0.005), 0, HEAD], [[0.0132, 0], [0.0132, 1]], { tint: C.brass, n: 12, lo: 6 }); // prettier-ignore
    spindle(b, 'brass', [s * 0.081, 0, HEAD], [s * 0.088, 0, HEAD], [[0.0128, 0], [0.0128, 0.5], [0.008, 1]], { tint: C.brass, n: 12, lo: 6 }); // prettier-ignore
    b.sphere('brass', { at: [s * 0.0985, 0, HEAD], r: 0.0142, seg: seg(b, 14, 7), rows: seg(b, 9, 5), tint: C.gilt });
  }
  b.sphere('enamel', { at: [0, 0.0168, HEAD], r: 0.0056, seg: seg(b, 10, 6), rows: seg(b, 6, 4), tint: C.cream, gloss: 0.4 });
}
