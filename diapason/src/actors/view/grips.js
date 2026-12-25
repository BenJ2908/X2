// How every gun is held: where it hangs, how it is carried at a run, and where the two hands go.
// The gun itself is placed in view space (x right, y up, -z away from you; metres and degrees). Hands are placed in gun
// space (right-hand grip at the origin, barrel along -z): f is where the fingers point, p is where the palm faces.
// Finger angles were found by closing each finger on the model until it touched, then tidied by eye.
// Order: index, middle, ring, little, thumb; [spread, first joint, second, third] in degrees.

/** The ordinary way to hold a pistol grip, trigger finger along the guard. */
const RIGHT = {
  at: [0.05, -0.014, 0.069],
  f: [-0.26, -0.2, -0.95],
  p: [-0.95, 0.04, 0.28],
  pose: [2, 12, 22, 14, 0, 51, 75, 46, -2, 48, 73, 42, -4, 42, 61, 37, 0, -20, 4, 20],
};

export const HOLDS = {
  carbine: {
    hip: { p: [0.104, -0.134, -0.33], r: [1.2, 4.5, -2] },
    run: { p: [0.045, -0.175, -0.27], r: [-16, 42, 12] },
    relief: 0.17,
    reach: 0.62,
    right: RIGHT,
    left: {
      at: [-0.036, -0.004, -0.236],
      f: [0.66, 0.24, -0.7],
      p: [0.24, 0.95, 0.16],
      pose: [2, 8, 30, 40, 0, 43, 66, 37, -2, 51, 78, 46, -4, 58, 85, 50, 0, -12, 24, 26],
    },
  },
  shutter: {
    hip: { p: [0.108, -0.14, -0.33], r: [1.2, 4.5, -2.5] },
    run: { p: [0.045, -0.18, -0.27], r: [-14, 40, 12] },
    relief: 0.18,
    reach: 0.62,
    right: RIGHT,
    left: {
      on: 'pump',
      at: [-0.036, -0.012, -0.239],
      f: [0.66, 0.24, -0.7],
      p: [0.24, 0.95, 0.16],
      pose: [2, 24, 46, 34, 0, 40, 64, 38, -2, 50, 75, 41, -4, 60, 82, 48, 0, -16, 18, 20],
    },
  },
  bell: {
    hip: { p: [0.134, -0.16, -0.37], r: [1, 3.5, -1] }, // that mouth must not hide what it is pointed at
    run: { p: [0.05, -0.2, -0.3], r: [-14, 34, 10] },
    relief: 0.2,
    reach: 0.6,
    right: RIGHT,
    left: {
      at: [-0.044, -0.038, -0.099],
      f: [0.26, -0.18, -0.95],
      p: [0.95, 0.04, 0.28],
      pose: [2, 53, 80, 49, 0, 56, 82, 46, -2, 48, 80, 44, -4, 44, 72, 40, 0, -20, 4, 10],
    },
  },
  reed: {
    hip: { p: [0.104, -0.13, -0.31], r: [1, 3.6, -2] },
    run: { p: [0.03, -0.17, -0.25], r: [-10, 30, 14] },
    relief: 0.075,
    reach: 1.0,
    right: RIGHT,
    left: {
      at: [-0.036, -0.001, -0.272],
      f: [0.66, 0.24, -0.7],
      p: [0.24, 0.95, 0.16],
      pose: [2, 26, 50, 40, 0, 47, 68, 40, -2, 53, 78, 50, -4, 56, 81, 50, 0, -14, 24, 28],
    },
  },
  chorus: {
    hip: { p: [0.085, -0.205, -0.38], r: [2, 3.5, 0] },
    run: { p: [0.04, -0.25, -0.33], r: [-12, 24, 8] },
    relief: 0.3,
    reach: 0.6,
    right: RIGHT,
    left: {
      at: [-0.252, 0.118, 0.02],
      f: [0.9, -0.2, -0.3],
      p: [0.05, -0.97, 0.1],
      pose: [6, 20, 26, 16, 1, 17, 26, 16, -4, 19, 26, 16, -10, 24, 28, 16, -24, 6, 14, 8],
    },
  },
  key: {
    hip: { p: [0.178, -0.186, -0.375], r: [40, -2, 20] }, // clear of the crosshair
    run: { p: [0.17, -0.2, -0.36], r: [32, 10, 28] },
    relief: 0.4,
    reach: 0,
    right: {
      at: [0.034, 0.056, 0.004],
      f: [-0.06, -0.98, 0.12],
      p: [-1, 0.05, 0],
      pose: [2, 56, 82, 53, 0, 58, 85, 49, -2, 55, 82, 45, -4, 51, 73, 41, -6, 24, 34, 30],
    },
    left: { on: 'view', at: [-0.25, -0.33, -0.24], f: [0.25, 0.25, -0.93], p: [0.75, -0.6, 0.1], pose: 'rest' },
  },
};

/** Everywhere else a hand can go. `grip` gives the middle and radius of what is in the palm; the wrist follows from it. */
export const HANDS = {
  // the key and the clapper when the left hand has them, in the space of the thing itself
  key: {
    on: 'key',
    at: [-0.034, 0.056, 0.004],
    f: [0.06, -0.98, 0.12],
    p: [1, 0.05, 0],
    pose: [2, 58, 82, 48, 0, 58, 85, 48, -2, 55, 82, 46, -4, 50, 73, 41, -6, 24, 34, 30],
  },
  clapper: {
    on: 'clapper',
    at: [-0.055, -0.02, 0.05],
    f: [0.4, 0.05, -0.9],
    p: [0.9, 0.05, 0.4],
    pose: [2, 44, 62, 38, 0, 40, 70, 40, -2, 34, 70, 40, -4, 30, 63, 38, 0, -10, 8, 10],
  },
  open: { on: 'view', at: [-0.05, -0.06, -0.46], f: [0.25, 0.35, -0.9], p: [0.3, -0.9, -0.3], pose: 'open' },
  belt: { on: 'view', at: [-0.17, -0.4, -0.22], f: [0.3, -0.5, -0.8], p: [0.9, -0.1, 0.3], pose: 'rest' },
  guard: { on: 'view', at: [-0.045, -0.115, -0.4], f: [0.9, 0.3, -0.3], p: [-0.1, -0.35, 0.93], pose: 'fist' },

  // carbine
  cylinder: { on: 'cyl', grip: [-0.0874, 0.0222, -0.1402, 0.024], f: [0.1, 0.16, -1], p: [-0.47, 0.88, 0], pose: 'fist' },
  slapBack: { on: 'gun', grip: [-0.19, -0.034, -0.131, 0], f: [0.25, 0.5, -0.83], p: [0.88, 0.47, -0.08], pose: 'slap' },
  slapOn: { on: 'gun', grip: [-0.126, 0.0015, -0.1366, 0], f: [0.25, 0.5, -0.83], p: [0.88, 0.47, -0.08], pose: 'slap' },

  // shutter gun
  // (the shell stands on its foot in its own space, and lies along the gun when it goes in)
  shell: { on: 'shell', grip: [-0.002, 0.014, 0, 0.008], deep: 0.108, f: [0.34, 0.9, 0.28], p: [0.9, -0.36, 0.14], pose: 'pinch' },
  press: { on: 'gun', grip: [-0.05, 0.05, -0.03, 0.012], deep: 0.09, f: [0.2, 0.42, -0.88], p: [0.95, 0.1, 0.25], pose: 'point' },

  // bell-caster
  drum: { on: 'drum', grip: [0, 0.072, -0.108, 0.058], f: [0.05, 0.3, -0.95], p: [0.8, 0.58, 0.2], pose: 'cup' },

  // long reed
  comb: { on: 'comb', grip: [-0.032, 0.046, -0.054, 0.004], deep: 0.104, f: [0.14, 0.78, -0.6], p: [0.98, -0.1, 0.1], pose: 'cup' },
  bolt: { on: 'bolt', grip: [0.056, 0.059, -0.023, 0.0088], deep: 0.09, f: [-0.12, 0.74, -0.66], p: [-0.86, -0.2, -0.3], pose: 'pinch' },

  // chorus
  board: { on: 'board', grip: [-0.022, 0.082, 0.116, 0.008], f: [0.86, 0.46, -0.05], p: [0.1, 0, -1], pose: 'cup' },
};
