// The pitch key in the right hand. Paths are places in view space, since a swing is about where the head of it goes.

const READY = [0.178, -0.186, -0.375, 40, -2, 20]; // HOLDS.key.hip

export const KEY = {
  // down across from the right shoulder
  swing0: {
    dur: 0.56,
    abs: true,
    gun: [
      [0, ...READY],
      [0.09, 0.225, -0.055, -0.3, 92, -16, -26],
      [0.165, 0.1, -0.06, -0.43, 24, 10, 34],
      [0.23, -0.06, -0.15, -0.43, -6, 50, 72],
      [0.33, -0.12, -0.28, -0.34, -26, 72, 92],
      [0.44, 0.06, -0.34, -0.32, 20, 40, 40],
      [0.56, ...READY],
    ],
    cues: [
      [0.02, 'snd', 'melee_swing'],
      [0.04, 'cam', [0.05, -0.28]],
      [0.165, 'hit'],
    ],
  },
  // and back again
  swing1: {
    dur: 0.56,
    abs: true,
    gun: [
      [0, ...READY],
      [0.1, -0.09, -0.08, -0.32, 66, 56, 44],
      [0.17, 0.04, -0.07, -0.43, 18, 6, -52],
      [0.24, 0.2, -0.12, -0.41, 0, -48, -84],
      [0.34, 0.26, -0.22, -0.34, 10, -60, -70],
      [0.56, ...READY],
    ],
    cues: [
      [0.02, 'snd', 'melee_swing'],
      [0.05, 'cam', [0.02, 0.28]],
      [0.17, 'hit'],
    ],
  },
  // left forearm up, and the key comes down on the brass at the wrist
  ring: {
    dur: 0.86,
    abs: true,
    gun: [
      [0, ...READY],
      [0.09, 0.2, -0.045, -0.34, 84, 24, 6],
      [0.17, 0.142, -0.09, -0.345, 2, 72, 20],
      [0.23, 0.165, -0.075, -0.35, 34, 52, 22],
      [0.5, 0.17, -0.09, -0.36, 46, 40, 20],
      [0.86, ...READY],
    ],
    left: [
      { t: 0, hold: 'home' },
      { t: 0.12, hold: 'guard', ease: 'out' },
      { t: 0.56, hold: 'guard' },
      { t: 0.84, hold: 'home' },
    ],
    cues: [[0.17, 'ring']],
  },
  inspect: {
    dur: 1.9,
    abs: true,
    gun: [
      [0, ...READY],
      [0.4, 0.09, -0.1, -0.36, 78, 50, 6],
      [0.85, 0.085, -0.095, -0.36, 74, 90, 0],
      [1.3, 0.1, -0.1, -0.37, 66, -20, -14],
      [1.9, ...READY],
    ],
    cues: [[0.1, 'snd', 'swap']],
  },
};
