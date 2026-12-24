// Colours, and what sort of particle everything is. Colours are linear light; anything above 1 glows.
import { CELL } from './atlas.js';
import { style } from './particles.js';

const k = (c, n) => c.map((v) => v * n);

/** Base colours, each about 1 bright. */
export const C = {
  brass: [1, 0.62, 0.2],
  white: [1, 0.9, 0.74],
  bronze: [1, 0.42, 0.12],
  teal: [0.12, 0.95, 0.78],
  ice: [0.55, 1, 0.92],
  indigo: [0.24, 0.22, 0.75],
  wool: [0.045, 0.042, 0.1],
  red: [1, 0.12, 0.03],
  ember: [1, 0.36, 0.07],
  glass: [0.6, 1, 0.92],
  steam: [0.92, 0.9, 0.86],
  dust: [0.62, 0.56, 0.47],
};
export const glow = k;

/**
 * What each kind of shot looks like. team decides how it lands: 'brass' rings, 'wool' muffles, 'lacquer' cracks.
 * power: how hard it hits, for counts and sizes.
 */
const kind = (team, power, main, second, o = {}) => ({
  team,
  power,
  main,
  second,
  ping: k(main, 0.75), // the ring it gets out of a hard surface
  faint: k(second, 0.8), // and the later, wider one
  heat: k(main, 0.45), // how the mark glows at first
  ...o,
});
export const KIND = {
  tone: kind('brass', 1, k(C.brass, 5), k(C.brass, 1.5)),
  scatter: kind('brass', 0.5, k(C.white, 4), k(C.brass, 1.4)),
  reed: kind('brass', 1.5, k(C.white, 3.4), k(C.brass, 1.9), { figure: 0.17 }),
  bell: kind('brass', 2, k(C.bronze, 4), k(C.bronze, 1.8), { figure: 0.42 }),
  chorus: kind('brass', 0.6, [5, 3.1, 1.1], [4.4, 1.5, 0.5]),
  clapper: kind('brass', 1.2, k(C.brass, 4), k(C.bronze, 1.8)),
  ring: kind('brass', 1.6, k(C.white, 4), k(C.brass, 1.6)),
  key: kind('brass', 1.5, k(C.white, 4), k(C.brass, 1.8)),
  turret: kind('brass', 2.2, k(C.white, 5), k(C.brass, 2), { figure: 0.5 }),
  hush: kind('wool', 0.8, k(C.teal, 3), k(C.wool, 1)),
  stopper: kind('wool', 1.7, k(C.teal, 4), k(C.wool, 1)),
  tick: kind('wool', 0.8, k(C.teal, 3), k(C.wool, 1)),
  mine: kind('wool', 1.6, k(C.teal, 3), k(C.wool, 1)),
  verger: kind('lacquer', 0.9, [7, 1.5, 0.35], [3.2, 0.34, 0.07]),
  officer: kind('lacquer', 1.2, [8, 2.3, 0.6], [3.4, 0.5, 0.08]),
  mortar: kind('lacquer', 1.6, [7, 1.7, 0.4], [3, 0.36, 0.07]),
  metronome: kind('lacquer', 1, [7, 1.9, 0.45], [3, 0.4, 0.07]),
  grand: kind('lacquer', 1.6, [7, 3.4, 1.2], [4, 0.9, 0.25], { figure: 0.45 }),
};
export const kindOf = (name) => KIND[name] || KIND.tone;

const AIR = 0; // `add` for paint

/** Every sort of particle there is. */
export const P = {
  // ---- light ----
  spark: style({ cell: CELL.streak, life: [0.22, 0.6], size: [0.011, 0.006], grav: 9.8, drag: 1.4, stretch: 0.026, hot: [11, 7, 3], cool: [2.4, 0.55, 0.06], fade: [0, 0.55], land: true, hop: 0.4 }),
  splash: style({ cell: CELL.streak, life: [0.07, 0.16], size: [0.014, 0.004], drag: 7, stretch: 0.03, hot: [10, 7, 4], cool: [3, 1, 0.2], fade: [0, 0.3] }),
  redspark: style({ cell: CELL.streak, life: [0.12, 0.32], size: [0.011, 0.005], grav: 7, drag: 3, stretch: 0.022, hot: [11, 4, 1.4], cool: [2.6, 0.15, 0.02], fade: [0, 0.6], land: true, hop: 0.45 }),
  flash: style({ cell: CELL.dot, life: [0.06, 0.07], size: [0.16, 0.05], hot: [8, 5.4, 3], cool: [2, 1, 0.4], fade: [0, 0.1], vary: 0.1 }),
  wink: style({ cell: CELL.dot, life: [0.09, 0.12], size: [0.04, 0.1], hot: [3, 2.2, 1.2], cool: [0.4, 0.2, 0.06], fade: [0, 0], vary: 0.1 }),
  glint: style({ cell: CELL.fleck, cells: 2, life: [0.5, 1.2], size: [0.012, 0.006], grav: 2.6, drag: 3, spin: 14, hot: [5, 3, 1.1], cool: [1, 0.42, 0.08], fade: [0, 0.4], land: true, hop: 0.2 }),
  ember: style({ cell: CELL.dot, life: [0.5, 1.1], size: [0.016, 0.004], grav: -0.25, drag: 2.4, sway: 0.05, hot: [6, 2.2, 0.5], cool: [1, 0.12, 0.02], fade: [0, 0.3] }),
  seed: style({ cell: CELL.dot, life: [0.3, 0.8], size: [0.03, 0.004], drag: 4, sway: 0.05, hot: k(C.teal, 3), cool: k(C.indigo, 0.5), fade: [0, 0.2] }),
  bubble: style({ cell: CELL.ringlet, life: [0.25, 0.5], size: [0.02, 0.055], drag: 4, hot: k(C.white, 2.4), cool: k(C.brass, 0.5), fade: [0, 0.1] }),
  note: style({ cell: CELL.bar, life: [0.2, 0.5], size: [0.05, 0.02], drag: 3.5, stretch: 0.012, hot: [6, 4.2, 2], cool: [2, 0.6, 0.1], fade: [0, 0.4] }),
  zap: style({ cell: CELL.streak, life: [0.15, 0.4], size: [0.007, 0.004], grav: 8, drag: 1.2, stretch: 0.024, hot: [8, 9, 12], cool: [3, 1, 0.3], fade: [0, 0.6], land: true, hop: 0.45 }),
  spray: style({ cell: CELL.fleck, cells: 1, life: [0.25, 0.7], size: [0.014, 0.01], grav: 8, drag: 1.6, spin: 20, hot: k(C.glass, 2.6), cool: k(C.glass, 0.7), fade: [0, 0.6], land: true, hop: 0.3 }),
  soul: style({ cell: CELL.wisp, life: [1.1, 2.1], size: [0.05, 0.16], grav: -0.22, drag: 1.5, sway: 0.09, spin: 0.7, hot: k(C.teal, 0.8), cool: k(C.indigo, 0.16), fade: [0.16, 0.25], alpha: 0.7 }),

  // ---- paint ----
  dust: style({ add: AIR, cell: CELL.puff, cells: 3, life: [0.5, 1.1], size: [0.04, 0.24], grow: 3, grav: -0.12, drag: 4.5, spin: 0.7, hot: C.dust, alpha: 0.46, fade: [0.02, 0.05] }),
  puffet: style({ add: AIR, cell: CELL.puff, cells: 3, life: [0.3, 0.6], size: [0.02, 0.1], grow: 3, drag: 6, spin: 1, hot: C.dust, alpha: 0.5, fade: [0.02, 0.05] }),
  roll: style({ add: AIR, cell: CELL.puff, cells: 3, life: [0.9, 1.9], size: [0.1, 0.62], grow: 2.6, grav: -0.06, drag: 2.8, spin: 0.5, hot: C.dust, alpha: 0.34, fade: [0.04, 0.1] }),
  leap: style({ add: AIR, cell: CELL.grains, cells: 1, life: [0.4, 0.85], size: [0.05, 0.1], grav: 6, drag: 1, spin: 1.5, hot: [0.6, 0.47, 0.28], alpha: 0.9, fade: [0, 0.6], land: true }),
  grit: style({ add: AIR, cell: CELL.grains2, life: [0.35, 0.8], size: [0.03, 0.09], grav: 8, drag: 1.6, spin: 3, hot: [0.42, 0.37, 0.3], alpha: 0.9, fade: [0, 0.6], land: true, hop: 0.2 }),
  steam: style({ add: AIR, cell: CELL.puff, cells: 3, life: [0.6, 1.3], size: [0.035, 0.3], grow: 1.6, grav: -0.9, drag: 2.2, spin: 1.2, hot: C.steam, alpha: 0.34, fade: [0.06, 0.1] }),
  wisp: style({ add: AIR, cell: CELL.wisp, life: [0.8, 1.6], size: [0.06, 0.24], grow: 1.6, grav: -0.35, drag: 1.6, spin: 0.8, sway: 0.05, hot: C.steam, alpha: 0.26, fade: [0.15, 0.3] }),
  smoke: style({ add: AIR, cell: CELL.puff, cells: 3, life: [0.9, 1.9], size: [0.07, 0.4], grow: 1.8, grav: -0.6, drag: 1.5, spin: 0.6, hot: [0.16, 0.15, 0.145], alpha: 0.5, fade: [0.08, 0.15] }),
  hushpuff: style({ add: AIR, cell: CELL.wool, life: [0.35, 0.8], size: [0.06, 0.2], grow: 2.4, drag: 4, spin: 0.9, hot: [0.05, 0.046, 0.12], cool: [0.12, 0.11, 0.26], alpha: 0.85, fade: [0.02, 0.1] }),
  hushroll: style({ add: AIR, cell: CELL.puff, cells: 3, life: [0.8, 1.7], size: [0.14, 0.6], grow: 2.6, drag: 2.6, spin: 0.5, hot: [0.035, 0.033, 0.09], cool: [0.09, 0.09, 0.22], alpha: 0.72, fade: [0.02, 0.12] }),
  lint: style({ add: AIR, cell: CELL.tuft, cells: 2, life: [0.9, 2.2], size: [0.035, 0.035], grav: 1.1, drag: 3.4, spin: 3, sway: 0.09, hot: [0.115, 0.11, 0.27], alpha: 1, fade: [0, 0.75], land: true, vary: 0.5 }),
  fluff: style({ add: AIR, cell: CELL.tuft, cells: 2, life: [1.2, 2.8], size: [0.04, 0.04], grav: 0.8, drag: 3.2, spin: 3, sway: 0.13, hot: [0.72, 0.68, 0.6], alpha: 1, fade: [0, 0.75], land: true, vary: 0.5 }),
  down: style({ add: AIR, cell: CELL.puff, cells: 3, life: [0.5, 1.1], size: [0.05, 0.2], grow: 2.6, drag: 4, spin: 0.8, hot: [0.6, 0.57, 0.52], alpha: 0.4, fade: [0.02, 0.05] }),
  chip: style({ add: AIR, cell: CELL.chip, cells: 2, life: [0.5, 1], size: [0.016, 0.016], grav: 9.8, drag: 0.7, spin: 16, hot: [0.5, 0.46, 0.38], fade: [0, 0.8], land: true, hop: 0.35, vary: 0.5 }),
  sliver: style({ add: AIR, cell: CELL.splinter, life: [0.5, 1.1], size: [0.036, 0.036], grav: 8, drag: 1.2, spin: 15, hot: [0.56, 0.36, 0.18], fade: [0, 0.8], land: true, hop: 0.25, vary: 0.5 }),
  crumb: style({ add: AIR, cell: CELL.crumb, life: [0.5, 1.1], size: [0.018, 0.018], grav: 7, drag: 1.4, spin: 10, hot: [0.05, 0.05, 0.052], fade: [0, 0.8], land: true, hop: 0.45, vary: 0.5 }),
  thread: style({ add: AIR, cell: CELL.stitch, life: [0.7, 1.4], size: [0.035, 0.035], grav: 2, drag: 3, spin: 6, sway: 0.05, hot: [0.5, 0.42, 0.3], fade: [0, 0.75], land: true, vary: 0.4 }),
  drop: style({ add: AIR, cell: CELL.drop, life: [1.5, 1.5], size: [0.012, 0.012], grav: 9.8, stretch: 0.012, hot: [0.5, 0.6, 0.6], alpha: 0.8, fade: [0.02, 0.98], land: true, vary: 0.2 }),
  fall: style({ add: AIR, cell: CELL.grains, life: [1.2, 2.4], size: [0.03, 0.14], grow: 1, grav: 3.2, drag: 1.7, spin: 0.8, sway: 0.03, hot: [0.5, 0.45, 0.37], alpha: 0.7, fade: [0.02, 0.55], land: true }),
  veil: style({ add: AIR, cell: CELL.puff, cells: 3, life: [1.6, 3], size: [0.12, 0.55], grow: 1.2, grav: 0.5, drag: 1.3, spin: 0.3, hot: C.dust, alpha: 0.16, fade: [0.15, 0.35] }),
  chaff: style({ add: AIR, cell: CELL.chad, life: [1.4, 2.6], size: [0.016, 0.016], grav: 3, drag: 3.2, spin: 12, sway: 0.12, hot: [0.8, 0.74, 0.6], fade: [0, 0.85], land: true, vary: 0.3 }),
};
