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
  steam: [0.98, 0.97, 0.95],
  dust: [0.5, 0.44, 0.36],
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
  ping: k(main, 0.5), // the ring it gets out of a hard surface
  faint: k(second, 0.9), // and the later, wider one
  heat: k(main, 0.4), // how the mark glows at first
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
  // reds are kept near 3: any brighter and the picture turns them pink
  verger: kind('lacquer', 0.9, [3.4, 0.5, 0.09], [2.2, 0.2, 0.04]),
  officer: kind('lacquer', 1.2, [4, 0.95, 0.16], [2.4, 0.3, 0.05]),
  mortar: kind('lacquer', 1.6, [3.6, 0.6, 0.11], [2.2, 0.22, 0.04]),
  metronome: kind('lacquer', 1, [3.6, 0.7, 0.12], [2.2, 0.26, 0.05]),
  grand: kind('lacquer', 1.6, [5, 2.3, 0.7], [3, 0.7, 0.16], { figure: 0.45 }),
};
export const kindOf = (name) => KIND[name] || KIND.tone;

const AIR = 0; // `add` for paint

/** `add` for small bright things: they glow, but they also cover what is behind them, so brass stays brass against cream. */
const HALF = 0.55;

/** Every sort of particle there is. */
export const P = {
  // ---- light ----
  spark: style({ add: HALF, cell: CELL.streak, life: [0.22, 0.62], size: [0.017, 0.008], grav: 9.8, drag: 1.4, stretch: 0.026, hot: [11, 7, 3], cool: [2.4, 0.55, 0.06], fade: [0, 0.55], land: true, hop: 0.4 }),
  splash: style({ add: HALF, cell: CELL.streak, life: [0.07, 0.17], size: [0.022, 0.007], drag: 7, stretch: 0.03, hot: [10, 7, 4], cool: [3, 1, 0.2], fade: [0, 0.3] }),
  redspark: style({ add: HALF, cell: CELL.streak, life: [0.14, 0.36], size: [0.017, 0.008], grav: 7, drag: 3, stretch: 0.022, hot: [8, 2.6, 0.7], cool: [2.4, 0.15, 0.02], fade: [0, 0.6], land: true, hop: 0.45 }),
  flash: style({ cell: CELL.dot, life: [0.055, 0.065], size: [0.13, 0.05], hot: [7, 4.6, 2.5], cool: [2, 1, 0.4], fade: [0, 0.1], vary: 0.1 }),
  wink: style({ cell: CELL.dot, life: [0.09, 0.12], size: [0.04, 0.1], hot: [3, 2.2, 1.2], cool: [0.4, 0.2, 0.06], fade: [0, 0], vary: 0.1 }),
  glint: style({ add: HALF, cell: CELL.fleck, cells: 2, life: [0.5, 1.2], size: [0.014, 0.008], grav: 2.6, drag: 3, spin: 14, hot: [5, 3, 1.1], cool: [1, 0.42, 0.08], fade: [0, 0.4], land: true, hop: 0.2 }),
  ember: style({ add: HALF, cell: CELL.dot, life: [0.5, 1.1], size: [0.018, 0.005], grav: -0.25, drag: 2.4, sway: 0.05, hot: [6, 2.2, 0.5], cool: [1, 0.12, 0.02], fade: [0, 0.3] }),
  seed: style({ add: HALF, cell: CELL.dot, life: [0.3, 0.8], size: [0.032, 0.005], drag: 4, sway: 0.05, hot: k(C.teal, 3), cool: k(C.indigo, 0.5), fade: [0, 0.2] }),
  bubble: style({ add: HALF, cell: CELL.ringlet, life: [0.25, 0.5], size: [0.02, 0.055], drag: 4, hot: k(C.white, 2.4), cool: k(C.brass, 0.5), fade: [0, 0.1] }),
  note: style({ add: HALF, cell: CELL.bar, life: [0.22, 0.55], size: [0.05, 0.02], drag: 3.5, stretch: 0.012, hot: [6, 4.2, 2], cool: [2, 0.6, 0.1], fade: [0, 0.4] }),
  zap: style({ add: HALF, cell: CELL.streak, life: [0.15, 0.4], size: [0.009, 0.005], grav: 8, drag: 1.2, stretch: 0.024, hot: [8, 9, 12], cool: [3, 1, 0.3], fade: [0, 0.6], land: true, hop: 0.45 }),
  spray: style({ add: HALF, cell: CELL.fleck, cells: 1, life: [0.25, 0.7], size: [0.016, 0.012], grav: 8, drag: 1.6, spin: 20, hot: k(C.glass, 2.6), cool: k(C.glass, 0.7), fade: [0, 0.6], land: true, hop: 0.3 }),
  soul: style({ add: HALF, cell: CELL.wisp, life: [1.1, 2.1], size: [0.07, 0.2], grav: -0.22, drag: 1.5, sway: 0.09, spin: 0.7, hot: k(C.teal, 1.1), cool: k(C.indigo, 0.5), fade: [0.16, 0.25], alpha: 0.75 }),

  // ---- paint ----
  dust: style({ add: AIR, cell: CELL.puff, cells: 3, life: [0.5, 1.2], size: [0.08, 0.4], grow: 3.6, grav: -0.12, drag: 4.5, spin: 0.7, hot: C.dust, alpha: 0.72, fade: [0.02, 0.05], haze: true }),
  puffet: style({ add: AIR, cell: CELL.puff, cells: 3, life: [0.3, 0.65], size: [0.04, 0.17], grow: 3, drag: 6, spin: 1, hot: C.dust, alpha: 0.65, fade: [0.02, 0.05], haze: true }),
  roll: style({ add: AIR, cell: CELL.puff, cells: 3, life: [0.8, 1.7], size: [0.24, 0.92], grow: 3.4, grav: -0.06, drag: 2.8, spin: 0.5, hot: k(C.dust, 0.85), alpha: 0.72, fade: [0.04, 0.1], haze: true }),
  leap: style({ add: AIR, cell: CELL.grains, cells: 1, life: [0.45, 0.9], size: [0.12, 0.19], grav: 6, drag: 1, spin: 0, hot: [0.46, 0.31, 0.16], alpha: 1, fade: [0, 0.6], land: true, haze: true, stretch: 0.035}),
  grit: style({ add: AIR, cell: CELL.grains2, life: [0.35, 0.8], size: [0.06, 0.16], grav: 8, drag: 1.6, spin: 3, hot: [0.36, 0.3, 0.23], alpha: 1, fade: [0, 0.6], land: true, hop: 0.2, haze: true }),
  steam: style({ add: AIR, cell: CELL.puff, cells: 3, life: [0.6, 1.3], size: [0.06, 0.5], grow: 1.6, grav: -0.9, drag: 2.8, spin: 1.2, hot: [1.25, 1.24, 1.22], alpha: 0.6, fade: [0.06, 0.1] }),
  wisp: style({ add: AIR, cell: CELL.wisp, life: [0.8, 1.6], size: [0.1, 0.42], grow: 1.6, grav: -0.35, drag: 1.6, spin: 0.8, sway: 0.05, hot: [1.15, 1.14, 1.12], alpha: 0.45, fade: [0.15, 0.3] }),
  smoke: style({ add: AIR, cell: CELL.puff, cells: 3, life: [0.9, 1.9], size: [0.1, 0.55], grow: 1.8, grav: -0.6, drag: 1.5, spin: 0.6, hot: [0.15, 0.14, 0.135], alpha: 0.6, fade: [0.08, 0.15] }),
  hushpuff: style({ add: AIR, cell: CELL.wool, life: [0.35, 0.8], size: [0.07, 0.22], grow: 2.4, drag: 4, spin: 0.9, hot: [0.06, 0.055, 0.15], cool: [0.13, 0.12, 0.29], alpha: 0.95, fade: [0.02, 0.1] }),
  hushroll: style({ add: AIR, cell: CELL.puff, cells: 3, life: [0.8, 1.7], size: [0.16, 0.66], grow: 2.6, drag: 2.6, spin: 0.5, hot: [0.05, 0.046, 0.13], cool: [0.11, 0.105, 0.25], alpha: 0.85, fade: [0.02, 0.12] }),
  lint: style({ add: AIR, cell: CELL.tuft, cells: 2, life: [0.9, 2.2], size: [0.042, 0.042], grav: 1.1, drag: 3.4, spin: 3, sway: 0.09, hot: [0.14, 0.13, 0.33], alpha: 1, fade: [0, 0.75], land: true, vary: 0.5 }),
  fluff: style({ add: AIR, cell: CELL.tuft, cells: 2, life: [1.2, 2.8], size: [0.05, 0.05], grav: 0.8, drag: 3.2, spin: 3, sway: 0.13, hot: [0.78, 0.72, 0.6], alpha: 1, fade: [0, 0.75], land: true, vary: 0.5 }),
  down: style({ add: AIR, cell: CELL.puff, cells: 3, life: [0.5, 1.1], size: [0.06, 0.22], grow: 2.6, drag: 4, spin: 0.8, hot: [0.62, 0.57, 0.5], alpha: 0.5, fade: [0.02, 0.05], haze: true }),
  chip: style({ add: AIR, cell: CELL.chip, cells: 2, life: [0.5, 1], size: [0.022, 0.022], grav: 9.8, drag: 0.7, spin: 16, hot: [0.42, 0.37, 0.3], fade: [0, 0.8], land: true, hop: 0.35, vary: 0.5 }),
  sliver: style({ add: AIR, cell: CELL.splinter, life: [0.5, 1.1], size: [0.05, 0.05], grav: 8, drag: 1.2, spin: 15, hot: [0.56, 0.36, 0.18], fade: [0, 0.8], land: true, hop: 0.25, vary: 0.5 }),
  crumb: style({ add: AIR, cell: CELL.crumb, life: [0.5, 1.1], size: [0.026, 0.026], grav: 7, drag: 1.4, spin: 10, hot: [0.05, 0.05, 0.052], fade: [0, 0.8], land: true, hop: 0.45, vary: 0.5 }),
  thread: style({ add: AIR, cell: CELL.stitch, life: [0.7, 1.4], size: [0.035, 0.035], grav: 2, drag: 3, spin: 6, sway: 0.05, hot: [0.5, 0.42, 0.3], fade: [0, 0.75], land: true, vary: 0.4 }),
  drop: style({ add: AIR, cell: CELL.drop, life: [1.5, 1.5], size: [0.02, 0.02], grav: 9.8, stretch: 0.012, hot: [0.5, 0.6, 0.6], alpha: 0.9, fade: [0.02, 0.98], land: true, vary: 0.2 }),
  // what pours off a ceiling: the body of the stream, and the grains in it
  pour: style({
    add: AIR, cell: CELL.puff, cells: 3, life: [1.2, 1.9], size: [0.06, 0.42], grow: 1.4, grav: 7, drag: 1.2, spin: 0,
    hot: C.dust, alpha: 0.9, fade: [0.02, 0.4], stretch: 0.09, haze: true,
  }),
  fall: style({ add: AIR, cell: CELL.grains, life: [1.4, 2.4], size: [0.13, 0.36], grow: 1, grav: 7.5, drag: 1.2, spin: 0.8, sway: 0.03, hot: [0.4, 0.34, 0.26], alpha: 1, fade: [0.02, 0.55], land: true, haze: true }),
  veil: style({ add: AIR, cell: CELL.puff, cells: 3, life: [1.6, 3], size: [0.2, 0.8], grow: 1.2, grav: 0.5, drag: 1.3, spin: 0.3, hot: k(C.dust, 0.8), alpha: 0.4, fade: [0.15, 0.35], haze: true }),
  chaff: style({ add: AIR, cell: CELL.chad, life: [1.4, 2.6], size: [0.016, 0.016], grav: 3, drag: 3.2, spin: 12, sway: 0.12, hot: [0.8, 0.74, 0.6], fade: [0, 0.85], land: true, vary: 0.3 }),
};
