// Shutter gun. A square wooden organ pipe with louvres across its mouth, like the swell-box of an organ. The slats snap
// open when it fires. Six ivory pins on its back stand for the six shells inside.
import { C, band, inset, lining, loft, plate, rod, row, screw, seg, soften, spindle, turn } from './shapes.js';
import { escutcheons, pad, pistolGrip, trigger } from './parts.js';

const Y = 0.082; // axis of the pipe
const SIGHT_Y = 0.1405;
const BODY = soften(
  [
    [-0.082, 0.112, 0.02],
    [-0.09, 0.07, 0.014],
    [-0.058, 0.03, 0.016],
    [0.1, 0.028, 0.01],
    [0.152, 0.04, 0.008],
    [0.152, 0.116, 0.006],
    [0.02, 0.118, 0.03],
  ],
  0.01,
  2,
);

function stock(b) {
  pistolGrip(b, { swell: 0.0015 });
  escutcheons(b);
  loft(
    b,
    'walnut',
    [
      [0, 0.074, 0.074, 0.019, 0.031, 2.6],
      [0, 0.062, 0.12, 0.0168, 0.027, 2.5],
      [0, 0.043, 0.18, 0.0185, 0.034, 2.5],
      [0, 0.03, 0.236, 0.021, 0.05, 2.6],
    ],
    { tint: C.walnut, n: 12, lo: 7 },
  );
  pad(b, [
    [0, 0.03, 0.236, 0.022, 0.0515, 2.8],
    [0, 0.029, 0.247, 0.023, 0.0535, 2.8],
    [0, 0.0285, 0.258, 0.022, 0.0525, 2.8],
  ]);
}

function receiver(b) {
  plate(b, 'enamel', BODY, 0.054, { tint: C.oxide, bevel: 0.009, crease: 0.9 });
  for (const s of [-1, 1]) lining(b, inset(BODY, 0.0145), s * 0.0273, 0.0013, { tint: C.gilt });
  trigger(b, 0.031);
  // loading port under the left cheek, a brass lip round a dark hole
  b.at({ x: -0.0268, y: 0.052, z: -0.058, rz: 0 }, () => {
    const lip = soften([[-0.031, -0.0125, 0.012], [0.031, -0.0125, 0.012], [0.031, 0.0125, 0.012], [-0.031, 0.0125, 0.012]], 0.012, 2); // prettier-ignore
    plate(b, 'brass', lip, 0.003, { tint: C.brass, bevel: 0.0009, back: false });
    plate(b, 'iron', inset(lip, 0.0036), 0.0002, { x: -0.00175, tint: C.void, bevel: 0 });
  });
  // rail the pins stand on
  loft(
    b,
    'brass',
    [
      [0, 0.1165, 0.066, 0.0095, 0.0042, 3.4],
      [0, 0.1165, -0.146, 0.0095, 0.0042, 3.4],
    ],
    { tint: C.brass, n: 8, lo: 6, sub: 1, round0: 0.002, round1: 0.002 },
  );
  if (b.fine) for (const s of [-1, 1]) for (const [f, y] of [[-0.062, 0.092], [0.136, 0.104], [0.136, 0.05]]) screw(b, [s * 0.0272, y, -f], [s, 0, 0], 0.0032); // prettier-ignore
}

/** The pipe: walnut boards with a cream face let into each side, brass straps, and the louvre box on the end. */
function pipe(b) {
  const w = 0.0235;
  b.box('walnut', { at: [0, Y, -0.3], size: [w * 2, w * 2, 0.3], bevel: 0.004, tint: C.walnut });
  for (const s of [-1, 1]) b.box('enamel', { at: [s * (w + 0.0004), Y, -0.3], size: [0.002, 0.026, 0.235], bevel: 0.0008, tint: C.cream });
  for (const z of [-0.158, -0.436]) b.box('brass', { at: [0, Y, z], size: [w * 2 + 0.006, w * 2 + 0.006, 0.013], bevel: 0.0018, tint: C.brass });
  // louvre box
  const d = 0.05;
  const z = -0.444 - d / 2;
  const [hw, hh, t] = [0.0375, 0.033, 0.0042];
  for (const s of [-1, 1]) {
    b.box('brass', { at: [0, Y + s * (hh - t / 2), z], size: [hw * 2, t, d], bevel: 0.0014, tint: C.gilt });
    b.box('brass', { at: [s * (hw - t / 2), Y, z], size: [t, hh * 2 - t * 2 + 0.0006, d], bevel: 0.0008, tint: C.brass });
  }
  b.box('iron', { at: [0, Y, -0.4452], size: [hw * 2 - t, hh * 2 - t, 0.0024], bevel: 0, tint: C.void });
  if (b.fine) for (const s of [-1, 1]) for (const y of row(-0.022, 0.022, 5)) screw(b, [s * hw, Y + y, z - 0.008], [s, 0, 0], 0.0024);
}

/** Magazine tube the pump slides on. */
function tube(b) {
  turn(
    b,
    'brass',
    [
      [0.0105, 0.14],
      [0.0105, 0.42],
      [0.0142, 0.422],
      [0.0142, 0.434],
      [0.009, 0.441],
      [0, 0.442],
    ],
    { at: [0, 0.0395, 0], tint: C.brass, n: 12, lo: 6 },
  );
}
const PUMP = [0, 0.0395, -0.285];
function pump(b) {
  // turned walnut with five grooves
  const n = b.fine ? 5 : 2;
  const prof = [
    [0.0112, -0.062],
    [0.0205, -0.06],
    [0.0225, -0.052],
  ];
  for (let i = 0; i < n; i++) {
    const c = -0.036 + (i / (n - 1)) * 0.072;
    prof.push([0.0232, c - 0.0055], [0.0205, c], [0.0232, c + 0.0055]);
  }
  prof.push([0.0225, 0.052], [0.0205, 0.06], [0.0112, 0.062]);
  turn(b, 'walnut', prof, { at: [0, 0, 0], tint: C.rosewood, n: 14, lo: 7, crease: 0.5 });
  for (const f of [-0.066, 0.06])
    turn(
      b,
      'brass',
      [
        [0.0112, f],
        [0.0192, f],
        [0.0192, f + 0.006],
        [0.0112, f + 0.006],
      ],
      { tint: C.brass, n: 12, lo: 6 },
    );
}
const slat = (b) => {
  loft(
    b,
    'brass',
    [
      [-0.0325, 0, 0, 0.0074, 0.0015, 2.2],
      [0.0325, 0, 0, 0.0074, 0.0015, 2.2],
    ],
    { tint: C.gilt, n: 8, lo: 6, sub: 1, round0: 0, round1: 0, ref: [0, 1, 0] },
  );
};
const pin = (b) => {
  spindle(
    b,
    'enamel',
    [0, -0.006, 0],
    [0, 0.0125, 0],
    [
      [0.0026, 0],
      [0.0026, 0.55],
      [0.0052, 0.68],
      [0.0052, 0.86],
      [0.003, 1],
      [0, 1.02],
    ],
    { tint: C.ivory, n: 9, lo: 5, gloss: 0.6 },
  );
};
/** A shell looks like the draw-stop of an organ: ivory face, walnut shank, brass foot. Built pointing up from its foot. */
export function shell(b) {
  spindle(b, 'brass', [0, 0, 0], [0, 0.016, 0], [[0, 0], [0.0112, 0.02], [0.0112, 0.2], [0.0098, 0.26], [0.0098, 1]], { tint: C.brass, n: 12, lo: 6 }); // prettier-ignore
  spindle(b, 'walnut', [0, 0.016, 0], [0, 0.043, 0], [[0.0094, 0], [0.0094, 1]], { tint: C.oxide, n: 12, lo: 6 });
  spindle(b, 'enamel', [0, 0.043, 0], [0, 0.05, 0], [[0.0102, 0], [0.0102, 0.6], [0.0085, 1], [0, 1.1]], { tint: C.ivory, n: 12, lo: 6, gloss: 0.5 }); // prettier-ignore
}

function sights(b) {
  // bridge at the back with a notch, ivory bead at the front
  for (const s of [-1, 1]) {
    plate(b, 'brass', [[-0.031, 0.119], [-0.024, 0.119], [-0.0255, SIGHT_Y + 0.004], [-0.0295, SIGHT_Y + 0.004]], 0.0052, { x: s * 0.0056, tint: C.brass, bevel: 0.0008 }); // prettier-ignore
  }
  rod(b, 'brass', [0, Y + 0.032, -0.47], [0, SIGHT_Y - 0.0025, -0.47], 0.0022, { tint: C.brass, n: 6, lo: 4 });
  b.sphere('enamel', { at: [0, SIGHT_Y, -0.47], r: 0.0034, seg: seg(b, 10, 6), rows: seg(b, 6, 4), tint: C.ivory, gloss: 0.5 });
}

export const PINS = row(0.05, -0.122, 6);
const SLATS = row(-0.0225, 0.0225, 5);

export const shutter = {
  muzzle: [0, Y, -0.5],
  left: PUMP,
  sight: [0, SIGHT_Y, 0.0275],
  port: [-0.028, 0.052, -0.058],
  body(b) {
    stock(b);
    receiver(b);
    pipe(b);
    tube(b);
    sights(b);
    band(b, -0.408, 0.0395, 0.0148, 0.0148, 0.009);
    b.box('brass', { at: [0, 0.0555, -0.4125], size: [0.007, 0.012, 0.009], bevel: 0.0008, tint: C.brass });
  },
  parts: {
    pump: { at: PUMP, build: pump },
    ...Object.fromEntries(SLATS.map((y, i) => [`slat${i}`, { at: [0, Y + y, -0.482], build: slat }])),
    ...Object.fromEntries(PINS.map((z, i) => [`pin${i}`, { at: [0, 0.119, z], build: pin }])),
    shell: { at: [0, 0, 0], build: shell, fpOnly: true },
  },
};
