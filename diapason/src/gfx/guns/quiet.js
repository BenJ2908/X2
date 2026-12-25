// What the Quiet carry. Nothing shines and nothing rattles: indigo felt sewn over cork, wax over every seam, and one
// teal glass somewhere for the thing inside to look out of.
import { C, ball, band, block, loft, rod, row, spindle, turn } from './shapes.js';

const FELT = { tint: C.indigo };
const TEAL = 0x63e6cf;

/** Cork grip, the same on all three. */
function grip(b, y = 0.034) {
  loft(b, 'rubber', [[0, y, 0.002, 0.0165, 0.022, 2.4], [0, -0.012, 0.008, 0.0185, 0.0225, 2.3], [0, -0.06, 0.024, 0.0175, 0.022, 2.3],
    [0, -0.088, 0.034, 0.0195, 0.0245, 2.3]], { tint: C.cork, gloss: 1.15, n: 11, lo: 6, round1: 0.007 }); // prettier-ignore
  loft(b, 'felt', [[0, -0.044, 0.018, 0.0192, 0.0238, 2.3], [0, -0.058, 0.0232, 0.0192, 0.0238, 2.3]],
    { tint: C.indigoDark, n: 11, lo: 6, sub: 1, ends: 1, round0: 0.002, round1: 0.002 }); // prettier-ignore
}
const cork = (b, prof, y, o = {}) => turn(b, 'rubber', prof, { at: [0, y, 0], tint: C.cork, gloss: 1.2, n: 14, lo: 8, ...o });
const wax = (b, at, r) => ball(b, 'rubber', at, r, { tint: C.wax, gloss: 0.45, n: 9, lo: 6, rings: 5, sy: 0.7 });
/** Cord whipped round a felt body. */
const cord = (b, z, y, w, h, tint = C.cork) => band(b, z, y, w, h, 0.0055, { mat: 'cloth', tint, p: 2.3, n: 14, lo: 8 });
/** Glass vial with a light in it, lying along the gun. */
function vial(b, at, r, len) {
  const [x, y, z] = at;
  turn(b, 'glowing', [[0, z ? -z - len : 0], [r * 0.7, -z - len + r * 0.4], [r, -z - len + r], [r, -z - r], [r * 0.7, -z - r * 0.4],
    [0, -z]], { at: [x, y, 0], tint: TEAL, power: 1.6, n: 10, lo: 6, crease: 1.2 }); // prettier-ignore
}

/** Stubby felt carbine with a cork in the end. */
export const hush = {
  muzzle: [0, 0.066, -0.325],
  left: [0, 0.032, -0.17],
  sight: [0, 0.125, 0],
  body(b) {
    grip(b);
    loft(
      b,
      'felt',
      [
        [0, 0.066, 0.135, 0.021, 0.03, 2.4],
        [0, 0.068, 0.06, 0.0275, 0.0375, 2.6],
        [0, 0.067, -0.05, 0.0335, 0.0415, 2.5],
        [0, 0.066, -0.15, 0.0345, 0.0395, 2.3],
        [0, 0.066, -0.235, 0.0275, 0.029, 2.1],
      ],
      { ...FELT, n: 14, lo: 8, round0: 0.012, round1: 0.007 },
    );
    cork(b, [[0.0215, 0.234], [0.0262, 0.244], [0.0275, 0.288], [0.0255, 0.318], [0.0215, 0.324], [0.0135, 0.324], [0.0125, 0.3],
      [0, 0.299]], 0.066); // prettier-ignore
    cord(b, -0.012, 0.0675, 0.0326, 0.0418);
    cord(b, -0.196, 0.066, 0.0332, 0.0362);
    if (b.fine) cord(b, -0.205, 0.066, 0.0325, 0.0352);
    vial(b, [-0.0345, 0.079, -0.062], 0.0115, 0.075);
    for (const z of [-0.06, -0.134]) band(b, z, 0.079, 0.0132, 0.0132, 0.006, { x: -0.0345, mat: 'rubber', tint: C.cork, n: 10, lo: 6 });
    wax(b, [0, 0.107, -0.105], 0.0105);
    // shoulder roll
    spindle(b, 'felt', [0, 0.028, 0.148], [0, 0.104, 0.144], [[0, -0.02], [0.013, 0.02], [0.0175, 0.16], [0.0175, 0.84], [0.013, 0.98],
      [0, 1.02]], { tint: C.indigoDark, n: 11, lo: 7, crease: 1 }); // prettier-ignore
    trigger(b);
  },
};
function trigger(b) {
  b.tube('cloth', { tint: C.cork, r: 0.0036, radial: b.fine ? 6 : 4, bend: 0.014, seg: 1,
    path: [[0, 0.034, -0.02], [0, -0.004, -0.026], [0, -0.006, -0.064], [0, 0.034, -0.082]] }); // prettier-ignore
}

/** Long and slim, for putting a quiet word in someone's ear from the far end of a gallery. */
export const stopper = {
  muzzle: [0, 0.062, -1.02],
  left: [0, 0.034, -0.32],
  sight: [0, 0.118, 0.02],
  body(b) {
    grip(b);
    loft(
      b,
      'felt',
      [
        [0, 0.034, 0.27, 0.0185, 0.042, 2.4],
        [0, 0.05, 0.19, 0.0165, 0.029, 2.4],
        [0, 0.062, 0.09, 0.018, 0.027, 2.4],
        [0, 0.064, -0.02, 0.0215, 0.0305, 2.4],
        [0, 0.062, -0.17, 0.0195, 0.025, 2.3],
        [0, 0.061, -0.4, 0.0155, 0.0185, 2.2],
      ],
      { ...FELT, n: 12, lo: 7, round0: 0.012, round1: 0.004 },
    );
    turn(
      b,
      'felt',
      [
        [0.0125, 0.39],
        [0.0115, 0.93],
        [0, 0.931],
      ],
      { at: [0, 0.062, 0], tint: C.indigoDark, n: 11, lo: 6 },
    );
    // corks strung along the barrel like floats on a line
    for (const f of row(0.44, 0.86, b.fine ? 5 : 4)) cork(b, [[0.0115, f - 0.015], [0.0178, f - 0.011], [0.0195, f], [0.0178, f + 0.011],
      [0.0115, f + 0.015]], 0.062, { n: 11, lo: 7 }); // prettier-ignore
    cork(b, [[0.0118, 0.918], [0.0205, 0.93], [0.0245, 0.965], [0.0205, 1.005], [0.0128, 1.018], [0.0058, 1.018], [0.0055, 1.0],
      [0, 1.0]], 0.062); // prettier-ignore
    // the eye: a teal lens in a felt hood
    turn(b, 'felt', [[0.0115, -0.03], [0.0165, -0.03], [0.0165, 0.1], [0.021, 0.125], [0.0185, 0.127], [0.0135, 0.105], [0, 0.104]],
      { at: [0, 0.118, 0], tint: C.indigoDark, n: 13, lo: 8, crease: 0.6 }); // prettier-ignore
    turn(
      b,
      'glowing',
      [
        [0.0142, 0.113],
        [0.0085, 0.118],
        [0, 0.12],
      ],
      { at: [0, 0.118, 0], tint: TEAL, power: 2.2, n: 12, lo: 7, crease: 1.2 },
    );
    for (const z of [0.0, -0.07]) block(b, 'rubber', [0, 0.0975, z], [0.0115, 0.017, 0.013], { tint: C.cork, bevel: 0.002 });
    cord(b, -0.158, 0.062, 0.0208, 0.0262);
    cord(b, 0.076, 0.0625, 0.0192, 0.0284);
    wax(b, [0.0205, 0.066, -0.05], 0.0085);
    trigger(b);
  },
};

/** A drum of quilted felt as wide as its owner's chest, for smothering a whole room. */
export const muffler = {
  muzzle: [0, 0.055, -0.37],
  left: [-0.142, 0.062, -0.195],
  sight: [0, 0.2, 0],
  body(b) {
    grip(b);
    // breech
    loft(
      b,
      'felt',
      [
        [0, 0.058, 0.13, 0.03, 0.032, 2.4],
        [0, 0.06, 0.05, 0.045, 0.047, 2.4],
        [0, 0.058, -0.05, 0.052, 0.054, 2.2],
        [0, 0.055, -0.12, 0.066, 0.066, 2],
      ],
      { tint: C.indigoDark, n: 14, lo: 8, round0: 0.014, round1: 0 },
    );
    // the drum, padded in three rolls between cords
    turn(
      b,
      'felt',
      [
        [0.05, 0.108],
        [0.092, 0.114],
        [0.113, 0.132],
        [0.118, 0.15],
        [0.112, 0.166],
        [0.121, 0.182],
        [0.1245, 0.204],
        [0.117, 0.224],
        [0.1255, 0.242],
        [0.13, 0.268],
        [0.124, 0.292],
        [0.104, 0.302],
        [0.094, 0.296],
      ],
      { at: [0, 0.055, 0], tint: C.indigo, n: 24, lo: 14, crease: 1.1 },
    );
    for (const [f, r] of [[0.166, 0.1155], [0.224, 0.1205]]) band(b, -f + 0.003, 0.055, r, r, 0.006,
      { mat: 'cloth', tint: C.cork, n: 24, lo: 14 }); // prettier-ignore
    // cork face with sound holes round one teal eye
    turn(
      b,
      'rubber',
      [
        [0.1, 0.29],
        [0.1, 0.3],
        [0.036, 0.306],
        [0.036, 0.3],
      ],
      { at: [0, 0.055, 0], tint: C.cork, gloss: 1.2, n: 22, lo: 14, crease: 0.5 },
    );
    const holes = b.fine ? 12 : 8;
    for (let i = 0; i < holes; i++) {
      const a = (i / holes) * Math.PI * 2;
      spindle(b, 'rubber', [Math.sin(a) * 0.07, 0.055 + Math.cos(a) * 0.07, -0.3],
        [Math.sin(a) * 0.07, 0.055 + Math.cos(a) * 0.07, -0.3042], [[0.0115, 0], [0.0115, 1], [0, 1]],
        { tint: C.void, n: 9, lo: 6 }); // prettier-ignore
    }
    ball(b, 'glowing', [0, 0.055, -0.296], 0.0335, { tint: TEAL, power: 1.5, n: 16, lo: 10, rings: 8 });
    // handle on the near side
    for (const z of [-0.155, -0.235]) rod(b, 'cloth', [-0.108, 0.058, z], [-0.143, 0.062, z], 0.0062, { tint: C.cork, n: 7, lo: 5 });
    spindle(b, 'rubber', [-0.142, 0.062, -0.145], [-0.142, 0.062, -0.245],
      [[0, 0], [0.0125, 0.02], [0.0142, 0.3], [0.0142, 0.7], [0.0125, 0.98], [0, 1]],
      { tint: C.cork, gloss: 1.2, n: 11, lo: 7 }); // prettier-ignore
    wax(b, [0, 0.176, -0.196], 0.015);
    trigger(b);
  },
};
