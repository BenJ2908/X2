// Bell-caster. A bronze bell the size of a dinner plate, thrown wide open at the front with its clapper still in it, and a
// four-chamber drum behind. The ends of the bells you have left look back at you out of the drum.
import { C, ball, band, block, lining, inset, loft, plate, rod, screw, soften, spindle, turn } from './shapes.js';
import { escutcheons, pad, pistolGrip, trigger } from './parts.js';

const Y = 0.078; // axis of the bell and the drum
const SIGHT_Y = 0.176;
const DRUM_Z = -0.108;

/** The bell itself, cast in one piece: sound bow, waist, shoulder. */
function bell(b) {
  turn(
    b,
    'brass',
    [
      [0.0265, 0.168],
      [0.0285, 0.178],
      [0.0345, 0.188],
      [0.0375, 0.202],
      [0.0385, 0.23],
      [0.0405, 0.262],
      [0.0455, 0.296],
      [0.0545, 0.328],
      [0.0675, 0.352],
      [0.0775, 0.364],
      [0.0825, 0.37],
      [0.0845, 0.378],
      [0.0815, 0.385],
      [0.0755, 0.383],
      [0.0605, 0.36],
      [0.0465, 0.33],
      [0.0375, 0.296],
      [0.0325, 0.25],
      [0.0305, 0.21],
      [0, 0.208],
    ],
    { at: [0, Y, 0], tint: C.bronze, n: 26, lo: 12, crease: 0.9 },
  );
  // raised lines round the waist, as every founder leaves
  for (const [f, r] of [[0.222, 0.0394], [0.231, 0.0399]]) band(b, -f, Y, r, r, 0.0035, { n: 20, lo: 10, tint: C.copper }); // prettier-ignore
  // clapper
  rod(b, 'iron', [0, Y, -0.21], [0, Y - 0.006, -0.335], 0.0045, { tint: C.steel, n: 8, lo: 5 });
  ball(b, 'iron', [0, Y - 0.0065, -0.346], 0.0165, { n: 14, lo: 7, tint: C.steel });
}

const FRAME = soften(
  [
    [-0.072, 0.098, 0.016],
    [-0.078, 0.056, 0.012],
    [-0.05, 0.029, 0.014],
    [0.044, 0.027, 0.006],
    [0.044, 0.052, 0.004],
    [0.05, 0.13, 0.004],
    [0.036, 0.142, 0.01],
    [-0.02, 0.138, 0.02],
  ],
  0.01,
  2,
);
/** Bottle-green breech, the bridge over the drum and the brass collar the bell screws into. */
function frame_(b) {
  plate(b, 'enamel', FRAME, 0.046, { tint: C.cream, bevel: 0.0085, crease: 0.9 });
  for (const s of [-1, 1]) lining(b, inset(FRAME, 0.0125), s * 0.0233, 0.0013, { tint: C.gilt });
  trigger(b, 0.03);
  // recoil shield behind the drum: a ring you can see the chambers through
  turn(b, 'brass', [[0.0195, 0.047], [0.0195, 0.0535], [0.0215, 0.0555], [0.0275, 0.0555], [0.0275, 0.047]],
    { at: [0, Y, 0], tint: C.brass, n: 16, lo: 8 }); // prettier-ignore
  // yoke round the front of the drum
  turn(b, 'brass', [[0.012, 0.154], [0.031, 0.154], [0.034, 0.158], [0.034, 0.167], [0.029, 0.172], [0.012, 0.172]],
    { at: [0, Y, 0], tint: C.brass, n: 18, lo: 9 }); // prettier-ignore
  for (const [y, w] of [[Y + 0.0655, 0.013], [Y - 0.0655, 0.015]]) block(b, 'steel', [0, y, -0.108], [w, 0.0075, 0.126],
    { bevel: 0.002, tint: C.nickel }); // prettier-ignore
  for (const s of [-1, 1]) block(b, 'steel', [0, Y + s * 0.0475, -0.163], [0.013, 0.0435, 0.0105], { bevel: 0.002, tint: C.nickel });
  if (b.fine) for (const s of [-1, 1]) for (const [f, y] of [[-0.056, 0.08], [0.03, 0.126], [0.03, 0.042]]) screw(b, [s * 0.0232, y, -f],
    [s, 0, 0], 0.0033); // prettier-ignore
}

/** Turned walnut fore-grip for the left hand, and the slide of a trombone for a stock. */
function handles(b) {
  pistolGrip(b, { tint: C.walnut });
  escutcheons(b);
  spindle(b, 'brass', [0, Y - 0.066, -0.142], [0, Y - 0.082, -0.146], [[0.0125, 0], [0.0125, 0.6], [0.0165, 0.7], [0.0165, 1]],
    { tint: C.brass, n: 12, lo: 6 }); // prettier-ignore
  spindle(
    b,
    'walnut',
    [0, Y - 0.082, -0.146],
    [0, Y - 0.178, -0.167],
    [
      [0.0145, 0],
      [0.0178, 0.12],
      [0.0165, 0.35],
      [0.0182, 0.62],
      [0.0175, 0.82],
      [0.0205, 0.95],
      [0.018, 1.02],
      [0, 1.05],
    ],
    { tint: C.walnut, n: 12, lo: 6 },
  );
  for (const s of [-1, 1]) {
    rod(b, 'brass', [s * 0.0155, 0.082, 0.062], [s * 0.0155, 0.072, 0.262], 0.0058, { tint: C.brass, n: 9, lo: 5 });
    spindle(b, 'steel', [s * 0.0155, 0.0815, 0.07], [s * 0.0155, 0.0775, 0.15], [[0.0072, 0], [0.0072, 1]],
      { tint: C.nickel, n: 9, lo: 5 }); // prettier-ignore
  }
  block(b, 'brass', [0, 0.0745, 0.212], [0.042, 0.0085, 0.0085], { bevel: 0.0024, tint: C.brass });
  loft(b, 'walnut', [[0, 0.118, 0.256, 0.0175, 0.013, 2.4], [0, 0.075, 0.262, 0.0205, 0.0155, 2.4], [0, 0.03, 0.256, 0.0175, 0.013, 2.4]],
    { tint: C.walnut, n: 12, lo: 6, round0: 0.008, round1: 0.008 }); // prettier-ignore
  pad(b, [[0, 0.075, 0.273, 0.0195, 0.044, 2.3], [0, 0.0745, 0.283, 0.0185, 0.043, 2.3]]); // prettier-ignore
}

/** Ladder sight: a tall frame on the left of the breech. The slider is a separate part. */
function ladder(b) {
  const z = 0.004;
  for (const s of [-1, 1]) rod(b, 'brass', [s * 0.0115, 0.136, z], [s * 0.0115, SIGHT_Y + 0.017, z], 0.0017, { tint: C.brass, n: 6, lo: 4 });
  rod(b, 'brass', [-0.0115, SIGHT_Y + 0.017, z], [0.0115, SIGHT_Y + 0.017, z], 0.0017, { tint: C.brass, n: 6, lo: 4 });
  block(b, 'brass', [0, 0.1395, z], [0.034, 0.007, 0.012], { tint: C.brass });
  // front: a post on the collar
  rod(b, 'brass', [0, Y + 0.03, -0.162], [0, SIGHT_Y - 0.006, -0.162], 0.0021, { tint: C.brass, n: 6, lo: 4 });
  ball(b, 'enamel', [0, SIGHT_Y - 0.0025, -0.162], 0.0036, { n: 9, tint: C.ivory, gloss: 0.5 });
}
const slider = (b) => {
  block(b, 'steel', [0, -0.0045, 0], [0.0272, 0.0034, 0.0046], { bevel: 0.0006, tint: C.nickel });
  for (const s of [-1, 1]) block(b, 'steel', [s * 0.0068, 0.0008, 0], [0.0072, 0.0075, 0.0034], { bevel: 0.0006, tint: C.nickel });
};

/** The drum, built along its own axis: +y runs back toward the shooter. Four open chambers. */
const CH = 0.0315;
const spot = (i) => [Math.sin((i * Math.PI) / 2 + Math.PI / 4) * CH, Math.cos((i * Math.PI) / 2 + Math.PI / 4) * CH];
function drum(b) {
  const h = 0.044;
  spindle(
    b,
    'enamel',
    [0, -h, 0],
    [0, h, 0],
    [
      [0, 0],
      [0.054, 0],
      [0.0585, 0.04],
      [0.0585, 0.3],
      [0.0555, 0.36],
      [0.0555, 0.64],
      [0.0585, 0.7],
      [0.0585, 0.96],
      [0.0555, 1],
      [0, 1],
    ],
    { tint: C.green, n: 24, lo: 12, crease: 0.5 },
  );
  spindle(b, 'brass', [0, h, 0], [0, h + 0.0085, 0], [[0.0125, 0], [0.0125, 0.6], [0.0085, 1], [0, 1.1]],
    { tint: C.brass, n: 12, lo: 6 }); // prettier-ignore
  for (let i = 0; i < 4; i++) {
    const [x, z] = spot(i);
    b.at({ x, z }, () => {
      spindle(b, 'brass', [0, h - 0.0008, 0], [0, h + 0.0022, 0], [[0.0195, 0], [0.0195, 1], [0.0162, 1], [0.0158, 0.2]],
        { tint: C.brass, n: 14, lo: 7, crease: 0.4 }); // prettier-ignore
      spindle(
        b,
        'iron',
        [0, h, 0],
        [0, h + 0.0004, 0],
        [
          [0.0162, 0],
          [0.0162, 1],
          [0, 1],
        ],
        { tint: C.void, n: 10, lo: 6 },
      );
    });
  }
}
/** The crown of one little bell, standing in its chamber. */
function round(b) {
  spindle(
    b,
    'brass',
    [0, 0, 0],
    [0, 0.0115, 0],
    [
      [0.015, 0],
      [0.0146, 0.35],
      [0.0112, 0.62],
      [0.0056, 0.72],
      [0.0052, 0.95],
      [0, 1.02],
    ],
    { tint: C.gilt, n: 12, lo: 7, crease: 0.7 },
  );
}

export const bellGun = {
  muzzle: [0, Y, -0.39],
  left: [0, Y - 0.13, -0.156],
  sight: [0, SIGHT_Y, 0.004],
  body(b) {
    frame_(b);
    bell(b);
    handles(b);
    ladder(b);
  },
  parts: {
    slider: { at: [0, SIGHT_Y, 0.004], build: slider },
    drum: { at: [0, Y, DRUM_Z], rot: [Math.PI / 2, 0, 0], build: drum },
    ...Object.fromEntries(
      [0, 1, 2, 3].map((i) => {
        const [x, z] = spot(i);
        return [`round${i}`, { parent: 'drum', at: [x, 0.0442, z], build: round }];
      }),
    ),
  },
};
