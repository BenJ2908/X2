// What the Vergers carry. Parade-ground lacquer, engraved brass, a slip of oxide red, and three small pipes.
import { C, ball, band, block, inset, lining, loft, plate, rod, row, soften, spindle, turn } from './shapes.js';
import { pad, pistolGrip, trigger } from './parts.js';

const LACQUER = { tint: C.lacquer, gloss: 0.45, finish: false };

/** One organ pipe with a mouth, running forward from f0. */
function pipe(b, x, y, r, f0, len, tint = C.gilt) {
  turn(
    b,
    'brass',
    [
      [r * 0.6, f0],
      [r, f0 + r * 2.6],
      [r, f0 + len - r * 1.6],
      [r * 1.16, f0 + len - r * 1.5],
      [r * 1.16, f0 + len],
      [r * 0.78, f0 + len],
      [r * 0.74, f0 + len - r * 2.4],
    ],
    { at: [x, y, 0], tint, n: 13, lo: 8, crease: 0.5 },
  );
  turn(
    b,
    'iron',
    [
      [r * 0.75, f0 + len - r * 2.2],
      [0, f0 + len - r * 2.19],
    ],
    { at: [x, y, 0], tint: C.void, n: 10, lo: 6 },
  );
  block(b, 'iron', [x, y + r * 0.95, -f0 - r * 3.6], [r * 1.2, r * 0.22, r * 0.9], { tint: C.void, bevel: 0 });
}

const BODY = soften(
  [
    [-0.07, 0.096, 0.016],
    [-0.076, 0.06, 0.01],
    [-0.05, 0.03, 0.014],
    [0.12, 0.034, 0.012],
    [0.17, 0.05, 0.012],
    [0.17, 0.092, 0.01],
    [0.1, 0.1, 0.02],
  ],
  0.01,
  2,
);
/** Line infantry carbine: black lacquer, three pipes in a triangle. */
export const verger = {
  muzzle: [0, 0.07, -0.46],
  left: [0, 0.03, -0.235],
  sight: [0, 0.134, 0.01],
  body(b) {
    pistolGrip(b, { tint: C.oxide, mat: 'leather' });
    plate(b, 'enamel', BODY, 0.044, { ...LACQUER, bevel: 0.0085, crease: 0.9 });
    for (const s of [-1, 1]) {
      lining(b, inset(BODY, 0.012), s * 0.0223, 0.0013, { tint: C.brass });
      // crest on the cheek
      for (const [i, h] of [[-1, 0.02], [0, 0.028], [1, 0.02]]) block(b, 'brass', [s * 0.0226, 0.066 + h * 0.1, -0.05 + i * 0.0105],
        [0.0022, h, 0.0064], { tint: C.gilt, bevel: 0.0007 }); // prettier-ignore
    }
    trigger(b, 0.032);
    pipe(b, 0, 0.0845, 0.0112, 0.162, 0.296);
    for (const s of [-1, 1]) pipe(b, s * 0.0128, 0.0615, 0.0112, 0.162, 0.262);
    for (const z of [-0.25, -0.37]) band(b, z, 0.0702, 0.0282, 0.0282, 0.009, { p: 2.2, n: 16, lo: 9 });
    loft(b, 'enamel', [[0, 0.036, -0.165, 0.0175, 0.0125, 2.6], [0, 0.033, -0.24, 0.0185, 0.0135, 2.5],
      [0, 0.037, -0.33, 0.0135, 0.0085, 2.4]], { ...LACQUER, n: 12, lo: 7, round1: 0.006 }); // prettier-ignore
    loft(b, 'enamel', [[0, 0.07, 0.062, 0.017, 0.0275, 2.6], [0, 0.062, 0.11, 0.0145, 0.0235, 2.5], [0, 0.046, 0.18, 0.0165, 0.034, 2.5],
      [0, 0.037, 0.24, 0.0185, 0.047, 2.6]], { ...LACQUER, n: 12, lo: 7 }); // prettier-ignore
    pad(b, [[0, 0.037, 0.24, 0.0195, 0.0485, 2.8], [0, 0.0365, 0.256, 0.0195, 0.0485, 2.8]], C.oxide); // prettier-ignore
    // sights
    plate(b, 'brass', [[-0.018, 0.098], [-0.002, 0.098], [-0.007, 0.128], [-0.013, 0.128]], 0.014, { tint: C.brass }); // prettier-ignore
    rod(b, 'brass', [0, 0.094, -0.435], [0, 0.132, -0.435], 0.002, { tint: C.brass, n: 6, lo: 4 });
  },
};

/** One slim pipe on a duelling grip, with a bell for a guard. */
export const officer = {
  muzzle: [0, 0.062, -0.3],
  left: [0, -0.02, 0.0],
  sight: [0, 0.102, 0.03],
  body(b) {
    loft(b, 'enamel', [[0, 0.05, 0.0, 0.0155, 0.021, 2.5], [0, 0.012, 0.004, 0.0162, 0.0205, 2.4],
      [0, -0.035, 0.019, 0.0165, 0.0205, 2.3], [0, -0.078, 0.042, 0.0185, 0.0225, 2.2]],
      { ...LACQUER, n: 12, lo: 7, round1: 0.012 }); // prettier-ignore
    ball(b, 'brass', [0, -0.0905, 0.0475], 0.0125, { tint: C.gilt, n: 11, lo: 7 });
    loft(b, 'enamel', [[0, 0.066, 0.048, 0.013, 0.0155, 2.6], [0, 0.065, 0.0, 0.0165, 0.021, 2.8],
      [0, 0.0625, -0.075, 0.0155, 0.0175, 2.6]], { ...LACQUER, n: 12, lo: 7, round0: 0.008 }); // prettier-ignore
    // the guard: a shallow bell in front of the fingers
    turn(b, 'brass', [[0.0175, 0.05], [0.021, 0.052], [0.029, 0.064], [0.043, 0.071], [0.0445, 0.074], [0.042, 0.0752], [0.028, 0.069],
      [0.0165, 0.06]], { at: [0, 0.038, 0], tint: C.brass, n: 20, lo: 11, crease: 0.8 }); // prettier-ignore
    b.tube('brass', { tint: C.brass, r: 0.0036, radial: b.fine ? 7 : 5, bend: 0.03, seg: b.fine ? 3 : 2,
      path: [[0, 0.002, -0.066], [0, -0.052, -0.055], [0, -0.086, 0.032]] }); // prettier-ignore
    trigger(b, 0.05, { z: 0.006 });
    pipe(b, 0, 0.0635, 0.0098, 0.076, 0.224);
    band(b, -0.084, 0.0635, 0.0128, 0.0128, 0.007, { n: 13, lo: 8 });
    for (const s of [-1, 1]) for (const i of row(-1, 1, 3)) block(b, 'brass', [s * 0.0167, 0.063, -0.022 + i * 0.0085],
      [0.002, 0.014 - Math.abs(i) * 0.004, 0.005], { tint: C.gilt, bevel: 0.0006 }); // prettier-ignore
    rod(b, 'brass', [0, 0.07, -0.282], [0, 0.0835, -0.282], 0.0018, { tint: C.gilt, n: 6, lo: 4 });
  },
};

/** A kettledrum on a pole. Carried at the hip and fired from the knee. */
export const mortar = {
  muzzle: [0, 0.095, -0.37],
  left: [-0.02, 0.243, -0.13],
  sight: [0, 0.26, 0],
  body(b) {
    pistolGrip(b, { tint: C.oxide, mat: 'leather' });
    loft(b, 'enamel', [[0, 0.075, 0.3, 0.022, 0.036, 2.6], [0, 0.074, 0.17, 0.021, 0.028, 2.5], [0, 0.078, 0.06, 0.031, 0.045, 2.6],
      [0, 0.084, -0.03, 0.044, 0.056, 2.4]], { ...LACQUER, n: 13, lo: 8, round0: 0.012, round1: 0 }); // prettier-ignore
    trigger(b, 0.036);
    // copper bowl, brass hoop, and the head it throws from
    turn(
      b,
      'brass',
      [
        [0.03, 0.02],
        [0.062, 0.034],
        [0.094, 0.066],
        [0.116, 0.112],
        [0.1255, 0.17],
        [0.127, 0.23],
      ],
      { at: [0, 0.095, 0], tint: C.copper, n: 26, lo: 16, crease: 1.1 },
    );
    turn(b, 'brass', [[0.127, 0.222], [0.1345, 0.225], [0.1345, 0.244], [0.128, 0.247]],
      { at: [0, 0.095, 0], tint: C.gilt, n: 26, lo: 16, crease: 0.4 }); // prettier-ignore
    turn(
      b,
      'leather',
      [
        [0.128, 0.2465],
        [0.12, 0.249],
        [0.066, 0.2505],
        [0.066, 0.24],
      ],
      { at: [0, 0.095, 0], tint: C.cream, n: 26, lo: 16, crease: 0.5 },
    );
    // short barrel through the head
    turn(b, 'brass', [[0.062, 0.235], [0.0595, 0.262], [0.0595, 0.345], [0.067, 0.352], [0.067, 0.368], [0.054, 0.37], [0.052, 0.29],
      [0, 0.289]], { at: [0, 0.095, 0], tint: C.brass, n: 20, lo: 12, crease: 0.5 }); // prettier-ignore
    turn(
      b,
      'iron',
      [
        [0.0525, 0.292],
        [0, 0.2925],
      ],
      { at: [0, 0.095, 0], tint: C.void, n: 14, lo: 9 },
    );
    // tuning rods
    const rods = b.fine ? 8 : 6;
    for (let i = 0; i < rods; i++) {
      const a = ((i + 0.5) / rods) * Math.PI * 2;
      const at = (r, f) => [Math.sin(a) * r, 0.095 + Math.cos(a) * r, -f];
      rod(b, 'brass', at(0.114, 0.085), at(0.1405, 0.236), 0.0036, { tint: C.gilt, n: 6, lo: 4 });
      ball(b, 'brass', at(0.1405, 0.24), 0.0072, { tint: C.gilt, n: 8, lo: 5, rings: 5 });
    }
    // carrying handle over the top, and red wool where the strap runs
    for (const z of [-0.075, -0.185])
      rod(b, 'brass', [-0.012, 0.2 - (z + 0.13) * 0.16, z], [-0.02, 0.243, z], 0.0052, { tint: C.brass, n: 7, lo: 5 });
    spindle(b, 'leather', [-0.02, 0.243, -0.07], [-0.02, 0.243, -0.19],
      [[0, 0], [0.0125, 0.02], [0.0142, 0.3], [0.0142, 0.7], [0.0125, 0.98], [0, 1]], { tint: C.oxide, n: 11, lo: 7 }); // prettier-ignore
    band(b, 0.215, 0.0745, 0.0222, 0.0315, 0.016, { p: 2.5 });
    pad(b, [[0, 0.075, 0.302, 0.023, 0.038, 2.6], [0, 0.075, 0.318, 0.0235, 0.039, 2.6]], C.oxide); // prettier-ignore
  },
};
