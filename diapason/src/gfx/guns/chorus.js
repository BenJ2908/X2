// The chorus. A portative organ slung from the shoulder: seven pipes on a cream wind-chest, bellows at the back, and five
// keys on the left that you play with your left hand while the right one holds on.
import { C, ball, band, block, loft, rod, row, screw, seg, soften, spindle, turn } from './shapes.js';
import { pistolGrip, trigger } from './parts.js';

const Y = 0.083; // axis of the pipes
const HW = 0.0835; // half the width of the chest
const [Z0, Z1] = [0.052, -0.128]; // back and front of the chest
const SIGHT_Y = 0.168;
export const PIPES = row(-0.066, 0.066, 7).map((x, i) => ({ x, r: 0.0106 - i * 0.00045, len: 0.41 - i * 0.034 }));

/** Rounded box between two heights. */
function slab(b, mat, y0, y1, w, z0, z1, r, o = {}) {
  const [zc, d] = [(z0 + z1) / 2, z0 - z1];
  const shape = soften([[-w, -d / 2, r], [w, -d / 2, r], [w, d / 2, r], [-w, d / 2, r]], r, b.fine ? 3 : 1); // prettier-ignore
  b.extrude(mat, { crease: 0.7, bevel: 0.0022, ...o, shape, d: y1 - y0, center: true, at: [0, (y0 + y1) / 2, zc], rot: [-Math.PI / 2, 0, 0] });
}

function chest(b) {
  slab(b, 'enamel', 0.058, 0.111, HW, Z0, Z1, 0.014, { tint: C.cream, bevel: 0.004 });
  slab(b, 'walnut', 0.045, 0.0585, HW + 0.003, Z0 + 0.003, Z1 - 0.003, 0.014, { tint: C.walnut });
  slab(b, 'brass', 0.1105, 0.1145, HW - 0.012, Z0 - 0.012, Z1 + 0.012, 0.008, { tint: C.brass, bevel: 0.0012 });
  // the hole the wind blows off through, under its three flaps
  block(b, 'iron', [0, 0.1147, -0.074], [0.108, 0.0008, 0.068], { bevel: 0, tint: C.void });
  if (b.fine) for (const x of [-0.064, 0.064]) for (const z of [0.03, -0.106]) screw(b, [x, 0.1143, z], [0, 1, 0], 0.0032);
  pistolGrip(b, { swell: 0.001 });
  block(b, 'brass', [0, 0.0395, 0.006], [0.036, 0.014, 0.056], { bevel: 0.0025, tint: C.brass });
  trigger(b, 0.046);
}

/** Seven pipes, longest on the left, in two brass stays. */
function pipes(b) {
  for (const { x, r, len } of PIPES) {
    const f0 = -Z1 - 0.004;
    turn(
      b,
      'brass',
      [
        [r * 0.62, f0],
        [r * 0.72, f0 + 0.006],
        [r, f0 + 0.034],
        [r, f0 + len - 0.03],
        [r * 1.12, f0 + len - 0.029],
        [r * 1.12, f0 + len],
        [r * 0.82, f0 + len],
        [r * 0.8, f0 + len - 0.03],
        [0, f0 + len - 0.03],
      ],
      { at: [x, Y, 0], tint: C.gilt, n: 11, lo: 6, crease: 0.5 },
    );
    // mouth
    block(b, 'iron', [x, Y + r * 0.93, Z1 - 0.044], [r * 1.25, 0.0022, 0.0085], { bevel: 0, tint: C.void });
    if (b.fine) block(b, 'brass', [x, Y + r * 1.02, Z1 - 0.0505], [r * 1.35, 0.0016, 0.0042], { bevel: 0.0005, tint: C.brass });
  }
  for (const [f, n] of [
    [0.2, 7],
    [0.302, 5],
  ]) {
    // stays get shorter as the pipes run out
    const a = PIPES[0].x - 0.012;
    const c = PIPES[n - 1].x + 0.012;
    for (const s of [-1, 1]) block(b, 'brass', [(a + c) / 2, Y + s * 0.0128, -f], [c - a, 0.0036, 0.009], { bevel: 0.001, tint: C.brass });
  }
}
/** Hot end of each pipe, lit from inside by the heat. */
const tips = (b) => {
  for (const { x, r, len } of PIPES)
    turn(b, 'glowing', [[r * 0.8, -Z1 - 0.004 + len - 0.004], [r * 0.79, -Z1 - 0.004 + len - 0.0295], [0, -Z1 - 0.004 + len - 0.0292]],
      { at: [x, Y, 0], tint: 0xff7a2c, power: 6, n: 8, lo: 6 }); // prettier-ignore
};

export const KEYZ = row(-0.066, 0.03, 5);
const key = (b) => {
  loft(b, 'enamel', [[-0.001, 0, 0, 0.0088, 0.0038, 5], [-0.046, 0, 0, 0.0088, 0.0038, 5]],
    { tint: C.ivory, gloss: 0.5, n: 10, lo: 6, sub: 1, round0: 0, round1: 0.0015, ref: [0, 0, 1] }); // prettier-ignore
};
function keyboard(b) {
  block(b, 'walnut', [-HW - 0.0245, 0.0605, -0.018], [0.052, 0.007, 0.128], { bevel: 0.002, tint: C.walnut });
  for (const z of [0.049, -0.085]) block(b, 'walnut', [-HW - 0.0245, 0.0695, z], [0.052, 0.024, 0.0075], { bevel: 0.0022, tint: C.walnut });
  for (const z of KEYZ.slice(0, 4)) if (z !== KEYZ[2]) block(b, 'enamel', [-HW - 0.0135, 0.0775, z + 0.012], [0.026, 0.0075, 0.0075],
    { bevel: 0.0012, tint: C.lacquer, gloss: 0.5 }); // prettier-ignore
}

/** Five folds of leather and the board that squeezes them. */
const fold = (b) => slabZ(b, 'leather', 0.0715, 0.0245, 0.0052, C.oxblood);
const board = (b) => {
  slabZ(b, 'walnut', 0.0765, 0.0285, 0.008, C.walnut);
  spindle(
    b,
    'brass',
    [0, 0, 0.004],
    [0, 0, 0.0085],
    [
      [0.0165, 0],
      [0.0165, 0.5],
      [0.011, 1],
      [0, 1],
    ],
    { tint: C.brass, n: 14, lo: 7 },
  );
};
function slabZ(b, mat, w, h, d, tint) {
  const shape = soften([[-w, -h, 0.008], [w, -h, 0.008], [w, h, 0.008], [-w, h, 0.008]], 0.008, 2); // prettier-ignore
  b.extrude(mat, { tint, shape, d, center: true, bevel: 0.0022, crease: 0.7 });
}
export const FOLDS = row(Z0 + 0.0055, Z0 + 0.0405, 5);
export const BOARD = [0, 0.083, Z0 + 0.0505];

const flap = (b) => block(b, 'brass', [0, 0.0014, -0.0108], [0.106, 0.0026, 0.0205], { bevel: 0.0009, tint: C.gilt });

/** Glass thermometer along the back edge of the lid; the red creeps from left to right. */
const TUBE = [-0.052, 0.1212, 0.0295];
function thermometer(b) {
  for (const s of [0, 1]) spindle(b, 'brass', [TUBE[0] + s * 0.104, 0.113, TUBE[2]], [TUBE[0] + s * 0.104, 0.1255, TUBE[2]],
    [[0.0062, 0], [0.0062, 1], [0, 1.1]], { tint: C.brass, n: 9, lo: 5 }); // prettier-ignore
  block(b, 'enamel', [0, 0.1152, TUBE[2] + 0.004], [0.094, 0.0016, 0.017], { bevel: 0.0005, tint: C.ivory });
  if (b.fine) for (let i = 0; i <= 8; i++) block(b, 'enamel', [-0.042 + i * 0.0105, 0.1162, TUBE[2] + 0.0085],
    [i > 5 ? 0.0024 : 0.0011, 0.0006, i % 2 ? 0.004 : 0.0065], { bevel: 0, tint: i > 5 ? C.wax : C.lacquer }); // prettier-ignore
}
const mercury = (b) => rod(b, 'glowing', [0, 0, 0], [0.1, 0, 0], 0.0031, { tint: 0xff5a34, power: 2.2, n: 8, lo: 5 });

/** Lyre in brass wire with a bead on its middle string. */
function lyre(b) {
  const z = -0.112;
  for (const s of [-1, 1])
    b.tube('brass', {
      tint: C.brass,
      r: 0.002,
      radial: seg(b, 6, 4),
      bend: 0.012,
      seg: 1,
      caps: true,
      path: [
        [s * 0.004, 0.113, z],
        [s * 0.021, 0.128, z],
        [s * 0.0115, 0.156, z],
        [s * 0.0195, 0.184, z],
      ],
    });
  rod(b, 'brass', [-0.0175, 0.1795, z], [0.0175, 0.1795, z], 0.0015, { tint: C.brass, n: 6, lo: 4 });
  rod(b, 'steel', [0, 0.116, z], [0, 0.1795, z], 0.0007, { tint: C.nickel, n: 5, lo: 3 });
  ball(b, 'enamel', [0, SIGHT_Y, z], 0.0028, { n: 9, tint: C.ivory, gloss: 0.5 });
}

export const chorus = {
  muzzle: [-0.02, Y, -0.5],
  left: [-HW - 0.04, 0.083, -0.018],
  sight: [0, SIGHT_Y, -0.112],
  body(b) {
    chest(b);
    pipes(b);
    keyboard(b);
    thermometer(b);
    lyre(b);
    band(b, Z0 + 0.0065, 0.083, 0.0765, 0.0285, 0.007, { p: 6, n: 16, lo: 8 });
  },
  parts: {
    tips: { at: [0, 0, 0], build: tips },
    ...Object.fromEntries(KEYZ.map((z, i) => [`key${i}`, { at: [-HW, 0.0715, z], build: key }])),
    ...Object.fromEntries(FOLDS.map((z, i) => [`fold${i}`, { at: [0, 0.083, z], build: fold }])),
    board: { at: BOARD, build: board },
    ...Object.fromEntries([0, 1, 2].map((i) => [`flap${i}`, { at: [0, 0.1156, -0.0405 - i * 0.0225], build: flap }])),
    mercury: { at: TUBE, build: mercury },
  },
};
