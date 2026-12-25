// Everything in a wind-chest that is made of brass, enamel, walnut and iron.
//
// The board's own frame: x right, y up, z out at whoever is working it, z = 0 on the face of the green panel. Fittings are
// built lying as they were cast (see SHAPES in board.js), centred on their own seat.
import { ModelBuilder } from '../../gfx/builder.js';
import { SHAPES } from './board.js';

export const PITCH = 0.2; // from one fitting to the next
export const AXIS = 0.046; // how far the middle of the pipe stands off the panel
const R = 0.0262; // pipe
const RF = 0.0375; // flange
const END = PITCH / 2 - 0.007; // outer face of a flange
const Q = Math.PI / 2;

const model = (fn, o) => {
  const b = new ModelBuilder(o);
  fn(b);
  return b.geometry();
};
/** Build along +y as if pointing up, then turn to face side s (0 up, 1 right, 2 down, 3 left). */
const toward = (b, s, fn) => b.at({ rz: -s * Q }, fn);

// ---- fittings -----------------------------------------------------------------------------------------------------------
/** Half a pipe: from y0 out to its flange, with the two bolts you can see. m: { body, trim, tint, trimTint, gloss } */
function arm(b, y0, m) {
  const f = END;
  b.lathe(m.body, {
    tint: m.tint,
    gloss: m.gloss,
    seg: 14,
    crease: 0.9,
    profile: [
      [R, y0],
      [R, f - 0.022],
      [R + 0.004, f - 0.017],
      [R + 0.004, f - 0.011],
    ],
  });
  b.lathe(m.trim, {
    tint: m.trimTint,
    gloss: m.gloss,
    seg: 18,
    crease: 0.5,
    profile: [
      [R, f - 0.011],
      [RF - 0.0015, f - 0.011],
      [RF, f - 0.0095],
      [RF, f - 0.0015],
      [RF - 0.0015, f],
      [0, f],
    ],
  });
  for (const a of [-0.86, 0.86]) {
    const r = RF - 0.0052;
    b.cyl(m.bolt, {
      at: [Math.sin(a) * r, f - 0.0175, Math.cos(a) * r],
      r: 0.0046,
      h: 0.0068,
      seg: 6,
      bevel: 0.001,
      caps: 'bottom',
      tint: m.boltTint,
      crease: 0.3,
    });
  }
}
/** The raised frame round the glass that runs along the front of a pipe. */
function bezel(b, y0, y1, m) {
  const a = 0.62;
  for (const s of [-1, 1])
    b.box(m.trim, {
      at: [s * Math.sin(a) * (R + 0.0006), y0, Math.cos(a) * (R + 0.0006)],
      rot: [0, s * a, 0],
      size: [0.0036, y1 - y0, 0.0042],
      bevel: 0.0011,
      tint: m.trimTint,
      gloss: m.gloss,
    });
}
const BRASS = { body: 'brass', trim: 'brass', bolt: 'steel', trimTint: 0xe2b566, tint: 0xc4934a };
const RUST = { body: 'iron', trim: 'iron', bolt: 'iron', tint: 0x7d4a2f, trimTint: 0x8f5a36, boltTint: 0x5f3a28, gloss: 1.5 };

const BUILD = {
  straight(b, m) {
    for (const s of [0, 2]) toward(b, s, () => (arm(b, 0.016, m), bezel(b, 0.017, END - 0.014, m)));
    b.at({ y: -0.016 }, () =>
      b.lathe(m.trim, {
        tint: m.trimTint,
        gloss: m.gloss,
        seg: 14,
        crease: 0.6,
        profile: [
          [R, 0],
          [R + 0.0055, 0.004],
          [R + 0.0055, 0.028],
          [R, 0.032],
        ],
      }),
    );
  },
  elbow(b, m) {
    const k = 0.052; // radius of the bend
    for (const s of [0, 1]) toward(b, s, () => (arm(b, k, m), bezel(b, k, END - 0.014, m)));
    const n = 7;
    const path = (r, z) => Array.from({ length: n + 1 }, (_, i) => [k - Math.cos((i / n) * Q) * r, k - Math.sin((i / n) * Q) * r, z]);
    b.tube(m.body, { path: path(k, 0), r: R, bend: 0, seg: 9, radial: 14, tint: m.tint, gloss: m.gloss });
    for (const e of [-1, 1])
      b.tube(m.trim, { path: path(k + e * 0.0154, 0.0224), r: 0.0026, bend: 0, seg: 9, radial: 6, tint: m.trimTint, gloss: m.gloss });
  },
  tee(b, m) {
    for (const s of [0, 1, 2]) toward(b, s, () => (arm(b, 0.012, m), bezel(b, 0.026, END - 0.014, m)));
    hub(b, m);
  },
  cross(b, m) {
    for (const s of [0, 1, 2, 3]) toward(b, s, () => (arm(b, 0.012, m), bezel(b, 0.026, END - 0.014, m)));
    hub(b, m);
  },
};
/** The boss where three or four ways meet: a round porthole in a ring. */
function hub(b, m) {
  b.at({ rx: Q }, () => {
    b.lathe(m.body, {
      tint: m.tint,
      gloss: m.gloss,
      seg: 20,
      crease: 0.7,
      profile: [
        [0.0, -0.034],
        [0.026, -0.03],
        [0.0365, -0.012],
        [0.0365, 0.012],
        [0.033, 0.024],
        [0.0305, 0.0265],
      ],
    });
    b.lathe(m.trim, {
      tint: m.trimTint,
      gloss: m.gloss,
      seg: 20,
      crease: 0.5,
      profile: [
        [0.0325, 0.024],
        [0.0325, 0.03],
        [0.0305, 0.032],
        [0.0245, 0.032],
        [0.0235, 0.0285],
      ],
    });
  });
}
/** Geometry of one kind of fitting. rusty ones are iron and have not moved for years. */
export const fitting = (shape, rusty) => model((b) => BUILD[shape](b, rusty ? RUST : BRASS));

/** One-way valve: a straight with a painted arrow on a boss. The arrow points up. */
export const oneWay = (rusty) =>
  model((b) => {
    const m = rusty ? RUST : BRASS;
    BUILD.straight(b, m);
    b.at({ rx: Q }, () => {
      b.lathe(m.trim, {
        tint: m.trimTint,
        gloss: m.gloss,
        seg: 24,
        crease: 0.5,
        profile: [
          [0.03, -0.01],
          [0.0395, -0.006],
          [0.0395, 0.0295],
          [0.0375, 0.0325],
          [0.0335, 0.0325],
          [0.0335, 0.03],
        ],
      });
      b.lathe('enamel', {
        tint: rusty ? 'rust' : 0xb4402c,
        seg: 24,
        profile: [
          [0.0338, 0.03],
          [0, 0.0305],
        ],
      });
    });
    b.extrude('enamel', {
      at: [0, 0, 0.0305],
      d: 0.0034,
      bevel: 0.0008,
      tint: 'ivory',
      shape: [
        [-0.0052, -0.0235],
        [0.0052, -0.0235],
        [0.0052, 0.003],
        [0.0165, 0.003],
        [0, 0.0265],
        [-0.0165, 0.003],
        [-0.0052, 0.003],
      ],
    });
  });
/** What somebody did about a split pipe: two turns of tape and a knot. */
export const bandage = () =>
  model((b) => {
    for (const [a, y, t] of [
      [0.42, 0.004, 'bone'],
      [-0.55, -0.006, 'cream'],
    ])
      b.at({ rz: a, y }, () =>
        b.lathe('cloth', {
          tint: t,
          seg: 16,
          crease: 0.9,
          profile: [
            [R + 0.001, -0.0135],
            [R + 0.0075, -0.012],
            [R + 0.0085, 0],
            [R + 0.0072, 0.012],
            [R + 0.001, 0.0135],
          ],
        }),
      );
    b.sphere('cloth', { at: [0.006, -0.012, R + 0.003], r: 0.0085, tint: 'bone', seg: 8, rings: 5, sy: 0.8 });
    b.box('cloth', { at: [0.016, -0.03, R + 0.004], rot: [0.2, 0, 0.7], size: [0.008, 0.026, 0.002], tint: 'bone', bevel: 0 });
    b.box('cloth', { at: [-0.004, -0.036, R + 0.004], rot: [0.2, 0, -0.35], size: [0.008, 0.024, 0.002], tint: 'bone', bevel: 0 });
  });

// ---- the board they sit on ----------------------------------------------------------------------------------------------
/** Cradle between two places, for a pipe running along x (turn it for the others). Only the back half, so flanges swing past. */
function cradle(b) {
  b.at({ rz: Q }, () => {
    b.lathe('brass', {
      at: [0, -0.0055, AXIS],
      seg: 12,
      arc: [Q * 1.08, Q * 2.92],
      crease: 0.5,
      tint: 0xa87b3c,
      profile: [
        [RF + 0.0015, 0],
        [RF + 0.0065, 0],
        [RF + 0.0065, 0.011],
        [RF + 0.0015, 0.011],
      ],
    });
  });
  b.box('brass', { at: [0, -0.052, 0], size: [0.011, 0.104, 0.005], bevel: 0.0015, tint: 0xa87b3c });
  for (const s of [-1, 1])
    b.at({ y: s * 0.047, z: 0.005, rx: Q }, () => b.cyl('steel', { r: 0.0035, h: 0.0025, seg: 6, bevel: 0.0008, caps: 'top' }));
}
/** A round brass plate over a place where nothing is fitted. */
function blankPlate(b) {
  b.at({ rx: Q }, () =>
    b.lathe('brass', {
      seg: 28,
      crease: 0.5,
      tint: 0xb98b48,
      profile: [
        [0.062, 0],
        [0.062, 0.004],
        [0.058, 0.0075],
        [0.047, 0.0075],
        [0.045, 0.006],
        [0, 0.006],
      ],
    }),
  );
  for (let i = 0; i < 4; i++) {
    const a = Q * (i + 0.5);
    b.at({ x: Math.cos(a) * 0.0525, y: Math.sin(a) * 0.0525, z: 0.0075, rx: Q }, () =>
      b.cyl('steel', { r: 0.0042, h: 0.003, seg: 6, bevel: 0.001, caps: 'top' }),
    );
  }
}
/** Dark round seat a fitting turns on. */
function seat(b) {
  b.at({ rx: Q }, () => {
    b.lathe('enamel', {
      seg: 30,
      crease: 0.4,
      tint: 0x2b4b42,
      profile: [
        [0.0905, 0],
        [0.0905, 0.0024],
        [0.0885, 0.0042],
        [0, 0.0042],
      ],
    });
    b.lathe('brass', {
      seg: 30,
      crease: 0.4,
      tint: 0xa87b3c,
      profile: [
        [0.081, 0.0042],
        [0.081, 0.0054],
        [0.0785, 0.0054],
        [0.0785, 0.0042],
      ],
    });
  });
}

/**
 * The inside of the chest, all of it that never moves. board: Board, D: the measurements from chest.js.
 */
export function inside(board, D) {
  return model(
    (b) => {
      const { w, h } = board;
      const x = (i) => (i - (w - 1) / 2) * PITCH;
      const y = (j) => (j - (h - 1) / 2) * PITCH;
      const mid = (D.x0 + D.x1) / 2;
      const span = D.x1 - D.x0;
      const seg = 0.12;
      b.quad('enamel', {
        p: [
          [D.x0, D.y0, 0],
          [D.x1, D.y0, 0],
          [D.x1, D.y1, 0],
          [D.x0, D.y1, 0],
        ],
        seg,
        tint: 0x3f6b5e,
        gloss: 1.15,
      });
      // the green panel has a brass edge of its own round the working part
      const e = 0.012;
      const X = (w * PITCH) / 2 + e;
      const Y = (h * PITCH) / 2 + e;
      for (const s of [-1, 1]) {
        b.box('brass', { at: [0, s * Y - 0.002, 0], size: [X * 2 + 0.004, 0.004, 0.0035], bevel: 0.001, tint: 0xb98b48 });
        b.box('brass', { at: [s * X, -Y, 0], size: [0.004, Y * 2, 0.0035], bevel: 0.001, tint: 0xb98b48 });
      }
      for (const c of board.cells) b.at({ x: x(c.x), y: y(c.y) }, () => (c.shape === 'blank' ? blankPlate(b) : seat(b)));
      for (let j = 0; j < h; j++) for (let i = 0; i < w - 1; i++) b.at({ x: x(i) + PITCH / 2, y: y(j) }, () => cradle(b));
      for (let i = 0; i < w; i++) for (let j = 0; j < h - 1; j++) b.at({ x: x(i), y: y(j) + PITCH / 2, rz: Q }, () => cradle(b));
      main(b, board, D, x, y);
      for (const q of board.outs) riser(b, x(q.cell % w), y(h - 1) + PITCH / 2, D);
      for (const q of board.leaks) spill(b, q, x(q.cell % w), y((q.cell / w) | 0), D);
      // the lamp: a milk-glass tube in a brass trough along the top
      b.box('enamel', { at: [mid, D.y1 - 0.02, D.lamp], size: [span - 0.06, 0.02, 0.07], tint: 'cream', bevel: 0.006 });
      b.at({ x: mid - (span - 0.16) / 2, y: D.y1 - 0.034, z: D.lamp, rz: -Q }, () =>
        b.cyl('glowing', { r: 0.011, h: span - 0.16, seg: 8, bevel: 0.003, tint: 0xffe0ae, power: 4.5 }),
      );
      for (const s of [-1, 1])
        b.box('brass', { at: [mid + s * (span / 2 - 0.075), D.y1 - 0.05, D.lamp], size: [0.012, 0.034, 0.034], bevel: 0.004 });
      // side walls, ceiling and sill of the opening, a hair inside the carcass
      const wood = { tint: 0x7a5233, seg };
      const [a, c, lo, hi] = [D.x0 + 0.003, D.x1 - 0.003, D.y0 + 0.003, D.y1 - 0.003];
      const f = D.front - 0.004;
      b.quad('walnut', {
        p: [
          [a, lo, f],
          [a, lo, 0],
          [a, hi, 0],
          [a, hi, f],
        ],
        ...wood,
      });
      b.quad('walnut', {
        p: [
          [c, lo, 0],
          [c, lo, f],
          [c, hi, f],
          [c, hi, 0],
        ],
        ...wood,
      });
      b.quad('walnut', {
        p: [
          [a, lo, f],
          [c, lo, f],
          [c, lo, 0],
          [a, lo, 0],
        ],
        ...wood,
      });
      b.quad('walnut', {
        p: [
          [a, hi, 0],
          [c, hi, 0],
          [c, hi, f],
          [a, hi, f],
        ],
        ...wood,
      });
      // dust strip of felt where the board meets the sill
      b.box('felt', { at: [mid, D.y0, 0.012], size: [span, 0.006, 0.02], tint: 'oxblood', bevel: 0.002 });
    },
    { seg: 99 },
  );
}
/** The main: in through the left wall, past a cock with a hand wheel (which is a separate, moving part), to the board. */
function main(b, board, D, x, y) {
  const s = board.source;
  const py = y((s.cell / board.w) | 0);
  const px = x(0) - PITCH / 2;
  const r = 0.034;
  b.at({ x: px, y: py, z: AXIS, rz: Q }, () => {
    const L = px - D.x0;
    b.lathe('brass', {
      seg: 18,
      crease: 0.6,
      tint: 0xc4934a,
      profile: [
        [RF, 0.007],
        [RF, 0.017],
        [R + 0.003, 0.018],
        [R + 0.003, 0.03],
        [r, 0.044],
        [r, L],
      ],
    });
    b.lathe('brass', {
      seg: 20,
      crease: 0.5,
      tint: 0xe2b566,
      profile: [
        [r, L - 0.02],
        [r + 0.022, L - 0.018],
        [r + 0.022, L - 0.004],
        [r + 0.016, L],
        [r, L],
      ],
    });
    // body of the cock
    b.lathe('brass', {
      at: [0, L * 0.5 - 0.035, 0],
      seg: 20,
      crease: 0.6,
      tint: 0xd7a856,
      profile: [
        [r, 0],
        [r + 0.012, 0.006],
        [r + 0.016, 0.02],
        [r + 0.016, 0.05],
        [r + 0.012, 0.064],
        [r, 0.07],
      ],
    });
  });
  b.at({ x: px - (px - D.x0) * 0.5, y: py, z: AXIS, rx: Q }, () => {
    b.lathe('brass', {
      seg: 16,
      crease: 0.5,
      tint: 0xe2b566,
      profile: [
        [0.026, 0.03],
        [0.026, 0.056],
        [0.02, 0.06],
        [0.02, 0.066],
        [0.011, 0.068],
        [0.011, 0.082],
      ],
    });
  });
}
/** Up from an outlet, past its gauge and out through the top of the chest. */
function riser(b, x, y, D) {
  const m = BRASS;
  b.at({ x, y, z: AXIS }, () => {
    b.lathe(m.trim, {
      seg: 18,
      crease: 0.5,
      tint: m.trimTint,
      profile: [
        [0, 0.007],
        [RF - 0.0015, 0.007],
        [RF, 0.0085],
        [RF, 0.0165],
        [RF - 0.0015, 0.018],
        [R, 0.018],
      ],
    });
    b.lathe(m.body, {
      seg: 16,
      crease: 0.6,
      tint: m.tint,
      profile: [
        [R, 0.018],
        [R, D.y1 - y],
      ],
    });
    b.lathe(m.trim, {
      seg: 18,
      crease: 0.5,
      tint: m.trimTint,
      profile: [
        [R, D.y1 - y - 0.02],
        [R + 0.014, D.y1 - y - 0.018],
        [R + 0.014, D.y1 - y],
      ],
    });
    bezel(b, 0.022, 0.052, m);
  });
  // gauge case, clamped to the pipe
  b.at({ x, y: y + D.dialY, z: AXIS + R - 0.004 }, () => dialCase(b, D.dialR));
}
export function dialCase(b, r) {
  b.at({ rx: Q }, () => {
    b.lathe('brass', {
      seg: 32,
      crease: 0.5,
      tint: 0xd7a856,
      profile: [
        [r * 0.6, 0],
        [r * 1.02, 0.004],
        [r * 1.1, 0.012],
        [r * 1.1, 0.024],
        [r * 1.05, 0.0295],
        [r * 0.985, 0.0295],
        [r * 0.97, 0.0245],
      ],
    });
    b.lathe('enamel', {
      seg: 24,
      tint: 'bone',
      profile: [
        [r * 0.98, 0.0235],
        [0, 0.0235],
      ],
    });
  });
}
/** Where a printed dial goes in front of dialCase, and its needle in front of that. */
export const DIAL_Z = AXIS + R - 0.004 + 0.0242;

/** A pipe that belongs to somebody else: out past the edge of the board to a brass cap with a loose lid. */
function spill(b, q, x, y, D) {
  const m = { ...BRASS, tint: 0xa9874f, trimTint: 0xb79558 };
  const s = q.side;
  const px = x + (s === 1 ? PITCH / 2 : 0);
  const py = y + (s === 0 ? PITCH / 2 : 0);
  b.at({ x: px, y: py, z: AXIS, rz: -s * Q }, () => {
    b.lathe(m.trim, {
      seg: 18,
      crease: 0.5,
      tint: m.trimTint,
      profile: [
        [0, 0.007],
        [RF - 0.0015, 0.007],
        [RF, 0.0085],
        [RF, 0.0165],
        [RF - 0.0015, 0.018],
        [R, 0.018],
      ],
    });
    b.lathe(m.body, {
      seg: 14,
      crease: 0.6,
      tint: m.tint,
      profile: [
        [R, 0.018],
        [R, D.spill - 0.014],
        [R + 0.007, D.spill - 0.01],
        [R + 0.007, D.spill],
        [R - 0.004, D.spill],
        [R - 0.004, D.spill - 0.02],
        [0, D.spill - 0.02],
      ],
    });
    bezel(b, 0.022, D.spill - 0.018, m);
  });
}
/** Its lid, hinged at the origin and lying shut along +x. */
export const lid = () =>
  model((b) => {
    b.lathe('brass', {
      at: [0, 0, 0],
      seg: 16,
      crease: 0.5,
      tint: 0xd7a856,
      profile: [
        [R + 0.006, 0],
        [R + 0.008, 0.002],
        [R + 0.006, 0.006],
        [R * 0.5, 0.012],
        [0.006, 0.013],
        [0.006, 0.018],
        [0, 0.02],
      ],
    });
    b.box('brass', { at: [-R - 0.008, 0, 0], size: [0.012, 0.006, 0.018], bevel: 0.002 });
  });

// ---- moving parts ------------------------------------------------------------------------------------------------------------
/** Hand wheel of the main cock, hub at the origin, facing +z. */
export const handWheel = () =>
  model((b) => {
    b.at({ rx: Q }, () => b.torus('enamel', { R: 0.052, r: 0.0085, tint: 0xa8392a, seg: 28, tubeSeg: 8 }));
    for (let i = 0; i < 5; i++)
      b.at({ rz: (i / 5) * Math.PI * 2 }, () => b.box('enamel', { at: [0, 0.008, 0], size: [0.008, 0.04, 0.007], tint: 0xa8392a, bevel: 0.002 }));
    b.at({ rx: Q }, () =>
      b.lathe('brass', {
        at: [0, -0.008, 0],
        seg: 14,
        crease: 0.5,
        profile: [
          [0.0145, 0],
          [0.0145, 0.012],
          [0.011, 0.016],
          [0.007, 0.017],
          [0.007, 0.021],
          [0, 0.022],
        ],
      }),
    );
  });
/** Gauge needle of length 1, pointing up. */
export const needle = (tint = 0x231d17) =>
  model((b) => {
    b.extrude('enamel', {
      d: 0.03,
      bevel: 0.006,
      tint,
      shape: [
        [-0.045, -0.24],
        [0.045, -0.24],
        [0.03, 0],
        [0.012, 0.8],
        [0, 0.86],
        [-0.012, 0.8],
        [-0.03, 0],
      ],
    });
    b.at({ rx: Q }, () =>
      b.lathe('brass', {
        seg: 12,
        crease: 0.6,
        profile: [
          [0.1, 0],
          [0.1, 0.05],
          [0.06, 0.08],
          [0, 0.085],
        ],
      }),
    );
  });

/** The drain: a brass frog on a brass pad, looking out at you with its mouth a little open. 9 cm across. Eyes are separate. */
export const frog = () =>
  model((b) => {
    const back = { tint: 0x6f9a7e, metal: 0.55, gloss: 1.1 };
    const belly = { tint: 0xd7a856 };
    b.lathe('brass', {
      seg: 24,
      crease: 0.5,
      tint: 0xb98b48,
      profile: [
        [0.056, 0],
        [0.056, 0.004],
        [0.05, 0.008],
        [0, 0.008],
      ],
    });
    b.at({ y: 0.008 }, () => {
      // body: a squat pear leaning back
      b.at({ y: 0.002, z: -0.004, rx: -0.34 }, () => {
        b.lathe('brass', {
          ...back,
          seg: 20,
          crease: 1.2,
          profile: [
            [0, 0],
            [0.024, 0.002],
            [0.034, 0.012],
            [0.034, 0.024],
            [0.028, 0.038],
            [0.02, 0.048],
            [0, 0.052],
          ],
        });
      });
      b.sphere('brass', { ...belly, at: [0, 0.006, 0.012], r: 0.022, sy: 0.95, seg: 16, rings: 8 });
      // head, wide and flat, with the lip
      b.at({ y: 0.04, z: 0.01, rx: 0.1, s: 1 }, () => {
        b.lathe('brass', {
          ...back,
          seg: 22,
          crease: 1.2,
          profile: [
            [0, -0.002],
            [0.026, 0.001],
            [0.0305, 0.007],
            [0.028, 0.014],
            [0.017, 0.02],
            [0, 0.022],
          ],
        });
        b.lathe('brass', {
          ...belly,
          at: [0, -0.0075, 0.001],
          seg: 22,
          crease: 1.2,
          profile: [
            [0, 0],
            [0.02, 0.001],
            [0.0285, 0.0055],
            [0.0295, 0.0075],
          ],
        });
        b.at({ y: 0.0, z: 0.027, rx: Q }, () =>
          b.lathe('brass', {
            ...belly,
            seg: 10,
            crease: 0.6,
            profile: [
              [0.006, 0],
              [0.006, 0.008],
              [0.0045, 0.009],
              [0.0035, 0.004],
              [0, 0.003],
            ],
          }),
        );
        for (const s of [-1, 1]) b.sphere('brass', { ...back, at: [s * 0.0165, 0.0095, 0.006], r: 0.0098, seg: 12, rings: 7 });
      });
      for (const s of [-1, 1]) {
        // haunches folded up beside it, long feet, forelegs like a bulldog
        b.at({ x: s * 0.031, y: 0.0, z: -0.006, rz: s * -0.24, rx: -0.2 }, () =>
          b.sphere('brass', { ...back, r: 0.0165, sy: 1.1, seg: 12, rings: 7 }),
        );
        b.tube('brass', {
          ...back,
          path: [
            [s * 0.034, 0.006, -0.012],
            [s * 0.043, 0.004, 0.008],
            [s * 0.04, 0.0025, 0.03],
          ],
          r: 0.0042,
          bend: 0.02,
          radial: 7,
          caps: true,
        });
        for (const t of [-0.5, 0, 0.5])
          b.tube('brass', {
            ...back,
            path: [
              [s * 0.04, 0.0025, 0.027],
              [s * 0.04 + Math.sin(t) * 0.013, 0.002, 0.027 + Math.cos(t) * 0.013],
            ],
            r: 0.0022,
            bend: 0,
            radial: 5,
            caps: true,
          });
        b.tube('brass', {
          ...back,
          path: [
            [s * 0.021, 0.026, 0.02],
            [s * 0.026, 0.012, 0.031],
            [s * 0.021, 0.002, 0.036],
          ],
          r: 0.0046,
          bend: 0.012,
          radial: 7,
          caps: true,
        });
        for (const t of [-0.6, 0, 0.6])
          b.tube('brass', {
            ...back,
            path: [
              [s * 0.021, 0.0025, 0.035],
              [s * 0.021 + Math.sin(t) * 0.011, 0.002, 0.035 + Math.cos(t) * 0.011],
            ],
            r: 0.002,
            bend: 0,
            radial: 5,
            caps: true,
          });
      }
    });
  });
/** One frog eye: a black bead with a gold rim, looking along +z. */
export const frogEye = () =>
  model((b) => {
    b.at({ rx: Q, z: 0.0035 }, () => {
      b.lathe('brass', {
        seg: 12,
        crease: 0.9,
        tint: 0xf0c060,
        profile: [
          [0.0072, 0],
          [0.0068, 0.0032],
          [0.0052, 0.005],
        ],
      });
      b.lathe('glass', {
        seg: 12,
        crease: 1.2,
        tint: 0x0c0d0c,
        profile: [
          [0.0055, 0.0046],
          [0.004, 0.0066],
          [0, 0.0074],
        ],
      });
    });
  });
/** Its eyelid: half a shell that rolls down over the bead. */
export const frogLid = () =>
  model((b) =>
    b.at({ y: 0, z: 0 }, () =>
      b.lathe('brass', {
        tint: 0x6f9a7e,
        metal: 0.55,
        seg: 12,
        crease: 1.2,
        profile: Array.from({ length: 6 }, (_, i) => [Math.cos((i / 5) * Q) * 0.0108, Math.sin((i / 5) * Q) * 0.0108]),
      }),
    ),
  );

// ---- the cabinet -------------------------------------------------------------------------------------------------------------
/** Walnut carcass, seen from the room. D as above, but in the cabinet's frame (see chest.js). */
export function carcass(b, D) {
  const mid = (D.x0 + D.x1) / 2;
  const w = D.x1 - D.x0 + 0.12;
  const t = 0.06;
  const d = D.depth;
  const wood = { tint: 'white', bevel: 0.01 };
  b.box('walnut', { at: [mid, 0.1, d / 2], size: [w, D.y0 - 0.1, d], ...wood, bevel: 0.014, skip: 'z-' });
  for (const s of [-1, 1]) b.box('walnut', { at: [mid + s * (w / 2 - t / 2), D.y0, d / 2], size: [t, D.y1 - D.y0, d], ...wood, skip: 'z-y-' });
  b.box('walnut', { at: [mid, D.y1, d / 2], size: [w, 0.1, d], ...wood, skip: 'z-' });
  b.box('walnut', { at: [mid, D.y1 + 0.1, d / 2 + 0.015], size: [w + 0.07, 0.045, d + 0.05], ...wood, bevel: 0.018, skip: 'z-' });
  // moulding above the lower cupboard, panels on its two doors
  b.box('walnut', { at: [mid, D.y0 - 0.055, d / 2 + 0.012], size: [w + 0.03, 0.05, d + 0.024], ...wood, bevel: 0.016, skip: 'z-' });
  for (const s of [-1, 1]) {
    const pw = w / 2 - 0.07;
    b.box('walnut', { at: [mid + s * (w / 4 - 0.008), 0.17, d - 0.004], size: [pw + 0.03, D.y0 - 0.29, 0.02], ...wood, bevel: 0.007, skip: 'z-' });
    b.box('walnut', { at: [mid + s * (w / 4 - 0.008), 0.22, d + 0.002], size: [pw - 0.07, D.y0 - 0.39, 0.022], ...wood, bevel: 0.012, skip: 'z-' });
  }
}
/** The metal on the outside: plinth, hinges, knobs, the trunk below and the pipes above. */
export function fixings(b, D, notes) {
  const mid = (D.x0 + D.x1) / 2;
  const w = D.x1 - D.x0 + 0.12;
  const d = D.depth;
  b.box('iron', { at: [mid, 0, d / 2 - 0.01], size: [w + 0.02, 0.1, d - 0.02], tint: 'ink', bevel: 0.016, skip: 'z-y-' });
  for (const s of [-1, 1]) {
    b.at({ x: mid + s * 0.05, y: D.y0 * 0.55, z: d + 0.016, rx: Q }, () =>
      b.lathe('brass', {
        seg: 14,
        profile: [
          [0.014, 0],
          [0.01, 0.006],
          [0.008, 0.016],
          [0.016, 0.024],
          [0.015, 0.033],
          [0, 0.036],
        ],
      }),
    );
    for (const f of [0.14, 0.86]) {
      const y = D.y0 + (D.y1 - D.y0) * f;
      b.box('brass', { at: [mid + s * (w / 2 - 0.028), y - 0.045, d], size: [0.04, 0.09, 0.006], bevel: 0.002 });
      b.cyl('brass', { at: [mid + s * (w / 2 - 0.0555), y - 0.05, d + 0.004], r: 0.0075, h: 0.1, seg: 10 });
    }
  }
  // organ pipes standing on the lid, one for each outlet, as long as their note is low
  for (const p of notes) flue(b, p, D);
  // the trunk that brings the wind, up the left side
  b.lathe('brass', {
    at: [D.x0 - 0.06 - 0.05, 0, d * 0.42],
    seg: 16,
    crease: 0.6,
    tint: 0xb98b48,
    profile: [
      [0.05, 0],
      [0.05, 0.03],
      [0.036, 0.04],
      [0.036, D.mainY - 0.06],
    ],
  });
  b.tube('brass', {
    path: [
      [D.x0 - 0.11, D.mainY - 0.07, d * 0.42],
      [D.x0 - 0.11, D.mainY, d * 0.42],
      [D.x0 - 0.05, D.mainY, d * 0.42],
    ],
    r: 0.036,
    bend: 0.055,
    radial: 14,
    tint: 0xb98b48,
  });
}
/** A flue pipe with a mouth: x, its height above the chest and its radius. */
function flue(b, p, D) {
  const y = D.y1 + 0.145;
  const r = p.r;
  b.at({ x: p.x, y, z: D.depth * 0.5 }, () => {
    b.lathe('brass', {
      seg: 14,
      crease: 0.5,
      tint: 0xb98b48,
      profile: [
        [r * 1.1, 0],
        [r * 1.1, 0.012],
        [r * 0.5, 0.02],
      ],
    });
    b.lathe('steel', {
      seg: 18,
      crease: 0.5,
      gloss: 0.8,
      tint: 0xcfc8b8,
      profile: [
        [r * 0.34, 0.012],
        [r, 0.12],
        [r, p.h],
        [r * 1.05, p.h + 0.003],
        [r * 1.05, p.h + 0.012],
        [r * 0.93, p.h + 0.014],
        [r * 0.9, p.h - 0.05],
      ],
    });
    // mouth: dark slot, leaf above it cut to a bow, two ears
    b.extrude('rubber', {
      at: [0, 0.126, r * 0.86],
      d: 0.02,
      bevel: 0,
      tint: 0x14110e,
      shape: [
        [-r * 0.62, 0],
        [r * 0.62, 0],
        [r * 0.62, r * 0.5],
        [-r * 0.62, r * 0.5],
      ],
    });
    b.extrude('steel', {
      at: [0, 0.126 + r * 0.5, r * 0.94],
      rx: -0.1,
      d: 0.004,
      bevel: 0.001,
      gloss: 0.7,
      tint: 0xe0d8c4,
      shape: [
        [-r * 0.64, 0],
        [r * 0.64, 0],
        [r * 0.5, r * 1.1],
        [0, r * 1.9],
        [-r * 0.5, r * 1.1],
      ],
    });
    for (const s of [-1, 1]) b.box('steel', { at: [s * r * 0.7, 0.12, r * 0.86], size: [0.003, r * 1.2, 0.018], bevel: 0, tint: 0xe0d8c4 });
  });
}
/** One leaf of the louvred cover, hinged at x = 0 and reaching along +x (or, with s = -1, along -x). w by h. Wood, then brass. */
export function leaf(b, w, h, s) {
  const d = 0.028;
  const e = 0.05;
  const wood = { tint: 'white', bevel: 0.005 };
  for (const x of [e / 2, w - e / 2]) b.box('walnut', { at: [s * x, 0, 0], size: [e, h, d], ...wood });
  for (const y of [0, h - e * 1.2]) b.box('walnut', { at: [(s * w) / 2, y, 0], size: [w - e * 2, e * 1.2, d], ...wood });
  b.box('walnut', { at: [(s * w) / 2, h * 0.5 - e * 0.4, 0], size: [w - e * 2, e * 0.8, d], ...wood });
  const n = Math.round((h - e * 2) / 0.052);
  for (let i = 0; i < n; i++) {
    const y = e * 1.2 + ((h - e * 2.4) * (i + 0.5)) / n;
    if (Math.abs(y - h * 0.5) < e * 0.65) continue;
    b.box('walnut', {
      at: [(s * w) / 2, y, 0],
      rot: [0.62, 0, 0],
      size: [w - e * 2 + 0.004, 0.0065, 0.052],
      tint: 'white',
      bevel: 0.002,
      center: true,
    });
  }
}
export function leafMetal(b, w, h, s) {
  b.at({ x: s * (w - 0.026), y: h * 0.48, z: 0.014, rx: Q }, () =>
    b.lathe('brass', {
      seg: 14,
      profile: [
        [0.013, 0],
        [0.009, 0.005],
        [0.007, 0.014],
        [0.0135, 0.021],
        [0.0125, 0.029],
        [0, 0.031],
      ],
    }),
  );
  if (s > 0) b.box('brass', { at: [w - 0.004, h * 0.62, 0.0145], size: [0.03, 0.05, 0.004], bevel: 0.0015 });
}

export { SHAPES, R as PIPE, END };
