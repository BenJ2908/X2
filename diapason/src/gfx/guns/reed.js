// Long reed. Black grenadilla and nickel like an oboe, nearly as long as you are, with a cane double reed for a muzzle and
// a surveyor's telescope on top. The keys down its left side close one after another as it draws breath.
import { C, ball, band, block, loft, rod, row, screw, soften, spindle, plate, turn } from './shapes.js';
import { pad, pistolGrip, trigger } from './parts.js';

const Y = 0.068; // axis of the bore
const SCOPE_Y = 0.1285;

function stock(b) {
  pistolGrip(b, { tint: C.ebony, cap: C.nickel, lean: 1.15 });
  loft(
    b,
    'walnut',
    [
      [0, 0.069, 0.05, 0.0175, 0.029, 3],
      [0, 0.066, 0.09, 0.0155, 0.0235, 2.6],
      [0, 0.058, 0.15, 0.0155, 0.0245, 2.5],
      [0, 0.046, 0.215, 0.018, 0.038, 2.5],
      [0, 0.04, 0.268, 0.0195, 0.0475, 2.6],
    ],
    { tint: C.ebony, n: 12, lo: 7 },
  );
  // cheek rest
  loft(b, 'leather', [[0, 0.093, 0.13, 0.013, 0.007, 2.2], [0, 0.0955, 0.175, 0.017, 0.0105, 2.2], [0, 0.0945, 0.23, 0.0155, 0.009, 2.2]],
    { tint: C.hide, n: 10, lo: 6, round0: 0.004, round1: 0.004 }); // prettier-ignore
  band(b, 0.272, 0.04, 0.0205, 0.0485, 0.006, { p: 2.6, tint: C.nickel, mat: 'steel' });
  pad(b, [
    [0, 0.04, 0.272, 0.0198, 0.048, 2.7],
    [0, 0.0395, 0.291, 0.0205, 0.0495, 2.7],
  ]);
}

/** Receiver and three joints of tube, each with its nickel ferrules. */
function tube(b) {
  loft(
    b,
    'walnut',
    [
      [0, 0.0675, 0.058, 0.0195, 0.0335, 3.6],
      [0, 0.0675, -0.02, 0.0205, 0.0345, 3.6],
      [0, 0.0665, -0.13, 0.0205, 0.0335, 3.4],
      [0, Y, -0.178, 0.0185, 0.0235, 2.6],
    ],
    { tint: C.ebony, n: 14, lo: 8, sub: 1 },
  );
  trigger(b, 0.035, { mat: 'steel', tint: C.nickel, blade: C.nickel });
  turn(b, 'walnut', [[0.0165, 0.18], [0.0165, 0.5], [0.0148, 0.52], [0.0142, 0.72], [0.0128, 0.74], [0.0118, 0.93]],
    { at: [0, Y, 0], tint: C.ebony, n: 14, lo: 7, crease: 0.9 }); // prettier-ignore
  for (const [f, r, l] of [
    [0.176, 0.0208, 0.012],
    [0.494, 0.0186, 0.009],
    [0.512, 0.0186, 0.006],
    [0.716, 0.0162, 0.009],
    [0.734, 0.0162, 0.006],
    [0.918, 0.0142, 0.012],
  ])
    // prettier-ignore
    band(b, -f, Y, r, r, l, { mat: 'steel', tint: C.nickel, n: 14, lo: 7 });
  // fore-end
  loft(
    b,
    'walnut',
    [
      [0, 0.046, -0.186, 0.0165, 0.0165, 2.6],
      [0, 0.0445, -0.25, 0.0175, 0.0165, 2.5],
      [0, 0.0455, -0.36, 0.0162, 0.0155, 2.4],
      [0, 0.05, -0.47, 0.0125, 0.0105, 2.3],
    ],
    { tint: C.rosewood, n: 12, lo: 7, round1: 0.008 },
  );
}

/** The cane: a staple, a red thread binding and two blades scraped thin. */
function cane(b) {
  turn(
    b,
    'steel',
    [
      [0.0108, 0.93],
      [0.0085, 0.945],
      [0.0068, 0.975],
    ],
    { at: [0, Y, 0], tint: C.nickel, n: 12, lo: 6 },
  );
  const thread = [[0.0066, 0.964]];
  const n = b.fine ? 7 : 2;
  for (let i = 0; i < n; i++) thread.push([0.0084, 0.967 + i * (0.05 / n)], [0.0074, 0.967 + (i + 0.6) * (0.05 / n)]);
  thread.push([0.0066, 1.018]);
  turn(b, 'cloth', thread, { at: [0, Y, 0], tint: C.wax, n: 11, lo: 6, crease: 0.4 });
  for (const s of [-1, 1])
    loft(
      b,
      'walnut',
      [
        [0, Y + s * 0.0021, -1.012, 0.0072, 0.0042, 2.2],
        [0, Y + s * 0.002, -1.04, 0.0108, 0.0028, 2.4],
        [0, Y + s * 0.0014, -1.07, 0.0138, 0.0013, 2.8],
        [0, Y + s * 0.0009, -1.088, 0.0142, 0.0006, 3],
      ],
      { tint: 0xd8b26a, finish: false, n: 12, lo: 7, round0: 0, round1: 0 },
    );
}

/** Telescope: eye-cup, three draws, a leather coat and a sun hood. */
function scope(b) {
  turn(
    b,
    'brass',
    [
      [0.0085, 0.062],
      [0.0142, 0.064],
      [0.0162, 0.06],
      [0.0162, 0.05],
      [0.0118, 0.044],
      [0.0118, 0.018],
      [0.0136, 0.016],
      [0.0136, 0.008],
    ].map(([r, f]) => [r, -f]),
    { at: [0, SCOPE_Y, 0], tint: C.brass, n: 16, lo: 8 },
  );
  turn(
    b,
    'leather',
    [
      [0.0146, -0.008],
      [0.0146, 0.122],
    ],
    { at: [0, SCOPE_Y, 0], tint: C.oxblood, n: 14, lo: 7 },
  );
  turn(
    b,
    'brass',
    [
      [0.0146, 0.12],
      [0.0164, 0.122],
      [0.0164, 0.132],
      [0.0152, 0.134],
      [0.0158, 0.165],
      [0.0198, 0.205],
      [0.0205, 0.245],
      [0.0218, 0.247],
      [0.0218, 0.256],
      [0.0186, 0.257],
      [0.0182, 0.235],
    ],
    { at: [0, SCOPE_Y, 0], tint: C.brass, n: 16, lo: 8 },
  );
  turn(
    b,
    'glass',
    [
      [0.0184, 0.238],
      [0.011, 0.2435],
      [0, 0.2455],
    ],
    { at: [0, SCOPE_Y, 0], tint: 0x9fd0c4, n: 14, lo: 7 },
  );
  spindle(
    b,
    'glass',
    [0, SCOPE_Y, 0.06],
    [0, SCOPE_Y, 0.0625],
    [
      [0.0105, 0],
      [0, 0.4],
    ],
    { tint: 0x31464a, n: 12, lo: 6 },
  );
  // range drum on the left, and two feet
  spindle(b, 'steel', [-0.013, SCOPE_Y, -0.06], [-0.0295, SCOPE_Y, -0.06],
    [[0.0075, 0], [0.0075, 0.4], [0.0098, 0.45], [0.0098, 0.95], [0, 1]],
    { tint: C.nickel, n: 12, lo: 6, crease: 0.4 }); // prettier-ignore
  for (const z of [0.004, -0.128]) {
    band(b, z, SCOPE_Y, 0.0166, 0.0166, 0.008, { mat: 'steel', tint: C.nickel });
    block(b, 'steel', [0, 0.107, z - 0.004], [0.009, 0.02, 0.007], { tint: C.nickel });
  }
}

const KEYS = row(0.235, 0.455, 5);
const HINGE = [-0.0195, Y + 0.0075];
/** One long rod in posts, which every key turns on. */
function keywork(b) {
  rod(b, 'steel', [HINGE[0], HINGE[1], -0.208], [HINGE[0], HINGE[1], -0.482], 0.0019, { tint: C.nickel, n: 6, lo: 4 });
  for (const f of row(0.21, 0.48, b.fine ? 4 : 2)) ball(b, 'steel', [HINGE[0], HINGE[1], -f], 0.0032, { n: 7, lo: 5, rings: 5, tint: C.nickel });
  // little finger plates by the trigger, right side, where nobody looks but the maker
  if (b.fine) for (const f of [0.02, 0.12]) screw(b, [-0.0202, 0.055, -f], [-1, 0, 0], 0.003, C.nickel);
}
/** Key cup on its arm. Turns about z at the hinge; at rest it stands open. */
const keyCup = (b) => {
  loft(b, 'steel', [[0, 0, 0, 0.0022, 0.0016, 2.4], [0.007, 0.0105, 0, 0.0026, 0.0014, 2.4], [0.0165, 0.0135, 0, 0.003, 0.0013, 2.4]],
    { tint: C.nickel, n: 6, lo: 5, round0: 0, round1: 0, ref: [0, 0, 1] }); // prettier-ignore
  spindle(b, 'steel', [0.0195, 0.0108, 0], [0.0195, 0.015, 0], [[0.0076, 0], [0.0084, 0.3], [0.0074, 0.9], [0, 1.1]],
    { tint: C.nickel, n: 11, lo: 6 }); // prettier-ignore
  spindle(
    b,
    'leather',
    [0.0195, 0.0092, 0],
    [0.0195, 0.011, 0],
    [
      [0, 0],
      [0.0068, 0.05],
      [0.0068, 1],
    ],
    { tint: C.cream, n: 9, lo: 5 },
  );
};

/** Comb of five cane tongues in a nickel clip on the left cheek. */
const COMB = [-0.0232, 0.064, -0.052];
const TONGUES = row(-0.026, 0.026, 5);
function comb(b) {
  const shape = soften([[-0.036, -0.012, 0.004], [0.036, -0.012, 0.004], [0.036, 0.017, 0.003], [-0.036, 0.017, 0.003]], 0.003, 2); // prettier-ignore
  plate(b, 'steel', shape, 0.0088, { x: -0.0012, tint: C.nickel, bevel: 0.0012 });
  plate(
    b,
    'enamel',
    shape.map(([f, y]) => [f * 0.84, (y - 0.002) * 0.6 + 0.002]),
    0.0006,
    { x: -0.0058, tint: C.oxblood, bevel: 0 },
  );
}
const tongue = (b) => {
  loft(
    b,
    'walnut',
    [
      [0, -0.01, 0, 0.0046, 0.0024, 3.5],
      [0, 0.012, 0, 0.0046, 0.0021, 3.5],
      [0, 0.0265, 0, 0.0042, 0.0009, 3.5],
    ],
    { tint: 0xe2bd76, finish: false, n: 8, lo: 6, sub: 1, round0: 0, round1: 0.0012, ref: [0, 0, 1] },
  );
};

/** Side bolt: a nickel arm with a black ball. Slides back and turns up. */
const bolt = (b) => {
  spindle(
    b,
    'steel',
    [0, 0, 0.012],
    [0, 0, -0.03],
    [
      [0, 0],
      [0.0062, 0.02],
      [0.0062, 1],
      [0, 1],
    ],
    { tint: C.nickel, n: 10, lo: 6 },
  );
  rod(b, 'steel', [0.004, 0, 0], [0.028, -0.016, 0.004], 0.0036, { tint: C.nickel, n: 8, lo: 5 });
  ball(b, 'enamel', [0.0325, -0.0195, 0.005], 0.0088, { n: 12, lo: 6, tint: C.lacquer, gloss: 0.4 });
};

export const reed = {
  muzzle: [0, Y, -1.09],
  left: [0, 0.031, -0.32],
  sight: [0, SCOPE_Y, 0.062],
  body(b) {
    stock(b);
    tube(b);
    cane(b);
    scope(b);
    keywork(b);
    block(b, 'steel', [0.0205, 0.0785, 0.0], [0.0024, 0.0135, 0.09], { bevel: 0.0008, tint: C.nickel });
  },
  parts: {
    bolt: { at: [0.0235, 0.0785, -0.028], build: bolt },
    comb: { at: COMB, build: comb },
    ...Object.fromEntries(TONGUES.map((z, i) => [`t${i}`, { parent: 'comb', at: [-0.0012, 0.0165, z], build: tongue }])),
    ...Object.fromEntries(KEYS.map((f, i) => [`k${i}`, { at: [HINGE[0], HINGE[1], -f], build: keyCup }])),
  },
};
