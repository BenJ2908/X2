// Everything in the score that is struck, plucked, blown once or dropped: felted piano, celesta, bells, bass, short
// strings, the building's own percussion (pistons, hammers, valves, shutters, ratchets), and the rooms it all rings in.
import { Strip, dB, hiss, run, filter } from './dsp.js';
import { makeRng } from '../../core/util.js';
import { section } from './pipes.js';

const every = (lo, hi, step) => Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => lo + i * step);

// ---- keys ------------------------------------------------------------------------------------------------------------------
/** A piano string set: stiff strings, two decays (a quick one you hear, a slow one you remember), felt that eats the top. */
function strings(s, m, f, o) {
  const stiff = 0.00022 * 2 ** ((m - 48) / 14);
  const long = o.long * 2 ** (-(m - 45) / 20);
  const parts = [];
  for (let n = 1; n <= 22; n++) {
    const fn = n * f * Math.sqrt(1 + stiff * n * n);
    if (fn > s.rate * 0.42) break;
    const strike = Math.abs(Math.sin((Math.PI * n) / 7.4)) + 0.05; // the hammer sits a seventh of the way along
    const g = (strike * dB((s.rng() - 0.5) * 3)) / n ** 0.75 / (1 + (fn / o.felt) ** 2.2);
    const t = long / (1 + 0.28 * (n - 1));
    const lean = 0.18 * Math.sin(n * 2.1);
    parts.push([fn * 2 ** (-o.wonky / 1200), g * 0.62, t * 0.42, lean], [fn * 2 ** (o.wonky / 1200), g * 0.3, t, -lean]);
  }
  s.ring(parts, { soft: o.soft });
}
function felt(s, m, f) {
  strings(s, m, f, { long: 9, felt: 900 + (m - 40) * 12, wonky: 0.5, soft: 0.006 });
  s.puff({ f: 210, q: 0.8, gain: 0.5, dec: 0.012, type: 'lp' }).puff({ f: 1700, q: 1.2, gain: 0.02, dec: 0.01, at: 0.004 });
}
/** The canteen piano. It was tuned once. */
function pub(s, m, f) {
  strings(s, m, f, { long: 5.5, felt: 2300 + (m - 40) * 20, wonky: 5 + 3 * s.rng(), soft: 0.002 });
  s.puff({ f: 300, q: 0.9, gain: 0.6, dec: 0.01, type: 'lp' }).puff({ f: 2600, q: 1.5, gain: 0.12, dec: 0.006 });
}
function celesta(s, m, f) {
  const t = 2.4 * 2 ** (-(m - 72) / 26);
  s.ring(
    [
      [f, 1, t, -0.1],
      [f * 1.0012, 0.32, t * 1.3, 0.3],
      [f * 2.003, 0.1, t * 0.5],
      [f * 2.76, 0.13, t * 0.22, 0.3],
      [f * 5.4, 0.07, t * 0.07, -0.3],
    ],
    { soft: 0.0015 },
  );
  s.puff({ f: 950, q: 2, gain: 0.35, dec: 0.006 }).puff({ f: 4200, q: 1.2, gain: 0.06, dec: 0.004 });
}
/** A church bell without the minor third bells usually have: that note is kept for later. */
function bell(s, m, f) {
  const p = [
    [0.5, 0.5, 7],
    [1, 1, 5.5],
    [1.004, 0.5, 5],
    [1.5, 0.4, 3],
    [2, 0.85, 3.4],
    [2.007, 0.4, 3],
    [2.67, 0.3, 1.7],
    [3, 0.36, 1.6],
    [4.02, 0.3, 1.2],
    [5.43, 0.2, 0.7],
    [6.8, 0.14, 0.4],
    [8.2, 0.1, 0.25],
  ];
  s.ring(p.map(([r, g, t], i) => [f * r, g, t, i % 2 ? 0.3 : -0.3]));
  s.puff({ f: 2400, q: 1, gain: 0.3, dec: 0.006 });
}
/** Double bass, plucked with the side of a big finger. */
function pluck(s, m, f) {
  const t = 2.2 * 2 ** (-(m - 33) / 20);
  const p = [];
  for (let n = 1; n <= 12; n++) p.push([f * n * Math.sqrt(1 + 0.0002 * n * n), 1 / n ** 1.25 / (1 + (n * f) / 900), t / (1 + 0.5 * (n - 1))]);
  s.ring(p, { soft: 0.004 }).puff({ f: 120, q: 0.9, gain: 1.1, dec: 0.022, type: 'lp' }).puff({ f: 1100, q: 1, gain: 0.05, dec: 0.012 });
}
/** Five cellos, one short stroke. */
function short(s, m, f) {
  section(s, m, f, { players: 5, rise: 0.022, ragged: 0.01, still: true, bright: 1.03 });
  s.puff({ f: 2300, q: 0.7, gain: 0.32, dec: 0.02 });
  s.shape((t) => (t < 0.05 ? 1 : Math.exp(-(t - 0.05) / 0.09)));
}

// ---- the building -----------------------------------------------------------------------------------------------------------
const PLATE = [
  [1, 1, 1],
  [1.58, 0.7, 0.8],
  [2.41, 0.62, 0.6],
  [3.16, 0.5, 0.5],
  [4.02, 0.42, 0.4],
  [5.28, 0.3, 0.28],
  [6.63, 0.2, 0.2],
];
const TIN = [
  [1, 1, 1],
  [1.34, 0.8, 0.7],
  [1.83, 0.7, 0.8],
  [2.51, 0.6, 0.5],
  [3.17, 0.5, 0.4],
  [4.3, 0.4, 0.3],
  [5.9, 0.3, 0.2],
];
const BAR = [
  [1, 1, 1],
  [2.76, 0.6, 0.5],
  [5.4, 0.36, 0.24],
  [8.93, 0.2, 0.12],
];
const metal = (modes, f, t, k = 1) => modes.map(([r, g, d], i) => [f * r, g * k, t * d, i % 2 ? 0.25 : -0.25]);

const BUILDING = {
  /** Bass drum: a piston the size of a barrel coming home. */
  piston: [
    0.7,
    (s) => {
      s.drop({ from: 128, to: 54, fall: 0.032, dec: 0.42 }).drop({ from: 300, to: 110, fall: 0.012, dec: 0.12, gain: 0.35 });
      s.puff({ f: 620, q: 0.8, gain: 0.5, dec: 0.014 }).ring(metal(PLATE, 1450, 0.05, 0.05));
    },
  ],
  /** Backbeat: a riveter's hammer on a plate with something hollow behind it. */
  hammer: [
    0.6,
    (s) => {
      s.ring(metal(PLATE, 392, 0.2, 0.34)).drop({ from: 240, to: 165, fall: 0.02, dec: 0.13, gain: 0.8 });
      s.puff({ f: 1700, q: 0.6, gain: 1.1, dec: 0.022 }).puff({ f: 5200, q: 0.7, gain: 0.5, dec: 0.035 });
    },
  ],
  rail: [
    1.8,
    (s) =>
      s
        .ring(metal(BAR, 880, 1.5, 0.8))
        .ring(metal(BAR, 884.5, 1.3, 0.4))
        .ring(metal(TIN, 1980, 0.16, 0.2))
        .puff({ f: 5200, q: 1, gain: 0.35, dec: 0.007 }),
  ],
  /** Hat: a valve letting go of a little air. */
  valve: [
    0.14,
    (s) =>
      s
        .puff({ f: 7600, q: 0.7, gain: 1, dec: 0.012 })
        .puff({ f: 3300, q: 1.6, gain: 0.3, dec: 0.006 })
        .ring([[2150, 0.05, 0.03]]),
  ],
  /** Open hat: the same valve, left open. */
  gasp: [
    0.5,
    (s) =>
      s
        .puff({ f: 6200, q: 0.6, gain: 1, dec: 0.075, rise: 0.008 })
        .puff({ f: 2400, q: 1, gain: 0.4, dec: 0.045, rise: 0.012 })
        .ring([[1720, 0.04, 0.05]]),
  ],
  /** Louvres falling shut one after another. */
  shutter: [
    0.7,
    (s) => {
      [0, 0.024, 0.045, 0.071, 0.102, 0.139].forEach((at, i) => {
        s.ring(metal(TIN, 540 + i * 26 + s.rng() * 40, 0.09, 0.8 - i * 0.09), { at });
        s.puff({ f: 2300 + i * 200, q: 0.9, gain: 0.7 - i * 0.07, dec: 0.008, at });
      });
      s.drop({ from: 210, to: 130, fall: 0.03, dec: 0.16, gain: 0.5, at: 0.139 });
    },
  ],
  ratchet: [
    0.09,
    (s) =>
      s
        .ring([
          [1900, 0.7, 0.022],
          [3140, 0.6, 0.016],
          [4720, 0.4, 0.012],
          [760, 0.35, 0.03],
        ])
        .puff({ f: 5000, q: 1, gain: 0.4, dec: 0.003 }),
  ],
  /** A ratchet wound up to breaking point. Played so that it ends on the beat. */
  wind: [
    2,
    (s) => {
      for (let t = 0, gap = 0.16; t < 1.96; t += gap, gap = Math.max(0.03, gap * 0.93)) {
        const k = 0.2 + 0.8 * (t / 2) ** 1.5;
        s.ring(
          [
            [1500 + 500 * t, 0.7 * k, 0.03],
            [2700 + 800 * t, 0.5 * k, 0.02],
            [640 + 160 * t, 0.4 * k, 0.05],
          ],
          { at: t },
        );
        s.puff({ f: 3600 + 900 * t, q: 1, gain: 0.5 * k, dec: 0.004, at: t });
      }
    },
  ],
  /** Something very big, a long way down. */
  boom: [
    3.4,
    (s) => {
      s.drop({ from: 74, to: 36.7, fall: 0.09, dec: 3 }).drop({ from: 150, to: 73.4, fall: 0.05, dec: 1.3, gain: 0.4 });
      s.puff({ f: 160, q: 0.7, gain: 1.6, dec: 0.09, type: 'lp' }).ring(metal(PLATE, 146, 1.2, 0.05));
    },
  ],
  tick: [
    0.08,
    (s) =>
      s
        .ring([
          [2340, 0.7, 0.02],
          [3910, 0.4, 0.014],
          [1180, 0.3, 0.03],
        ])
        .puff({ f: 6000, q: 1, gain: 0.2, dec: 0.002 }),
  ],
  /** Brushes on a tea tray: a sweep and a tap. */
  brush: [0.42, (s) => s.puff({ f: 4300, q: 0.55, gain: 1, dec: 0.16, rise: 0.07 }).puff({ f: 1500, q: 0.8, gain: 0.2, dec: 0.1, rise: 0.05 })],
  tap: [
    0.2,
    (s) =>
      s
        .puff({ f: 3700, q: 0.6, gain: 1, dec: 0.028, rise: 0.003 })
        .puff({ f: 900, q: 1, gain: 0.35, dec: 0.012 })
        .ring([[410, 0.12, 0.06]]),
  ],
  /** Air going in. */
  breath: [
    2.6,
    (s) => {
      s.puff({ f: 1300, q: 1.1, gain: 1, dec: 0.62, rise: 1.0 })
        .puff({ f: 3400, q: 1.3, gain: 0.4, dec: 0.5, rise: 0.9 })
        .puff({ f: 480, q: 1.5, gain: 0.5, dec: 0.5, rise: 0.8 });
      s.shape((t) => Math.sin(Math.min(1, t / 2.5) * Math.PI) ** 1.2);
    },
  ],
  /** A whole deck putting its boot down, more or less together. */
  stomp: [
    0.6,
    (s) =>
      crowded(s, 26, 0.013, (at, g, pan) =>
        s
          .drop({ from: 170, to: 66 + s.rng() * 34, fall: 0.02, dec: 0.17, gain: g, at, pan })
          .puff({ f: 420, q: 0.8, gain: g * 0.5, dec: 0.014, at, pan }),
      ),
  ],
  clap: [0.4, (s) => crowded(s, 30, 0.012, (at, g, pan) => s.puff({ f: 900 + s.rng() * 1500, q: 1.4, gain: g, dec: 0.011, at, pan }))],
};
function crowded(s, n, spread, hit) {
  for (let i = 0; i < n; i++) hit(0.03 + Math.abs((s.rng() + s.rng() + s.rng() - 1.5) * spread * 1.6), 0.3 + 0.7 * s.rng(), s.rng() * 1.8 - 0.9);
}
/** Metal swelling out of nothing. Its last sample is its loudest, so it can be timed to arrive on a beat. */
function swell(s) {
  const p = [];
  for (let i = 0; i < 30; i++) p.push([310 * 1.137 ** i * (0.97 + s.rng() * 0.06), 0.5 * 0.93 ** i, 30, s.rng() * 1.6 - 0.8]);
  s.ring(p);
  for (const side of [s.L, s.R]) {
    const x = run(hiss(s.n, s.rng), filter('bp', 5200, 0.6, s.rate));
    for (let i = 0; i < s.n; i++) side[i] += x[i] * 1.4;
  }
  s.shape((t) => Math.min(1, t / 2.4) ** 3.2);
}

/** Tones that are made once per zone and die away by themselves. */
const keyed = (lo, hi, step, len, rate, make) => ({ zones: every(lo, hi, step), len, rate, make, window: 0.3, mono: true, fade: 0.3 });
export const STRUCK = {
  piano: keyed(28, 94, 6, 4.4, 22050, felt),
  pub: keyed(40, 88, 6, 2.2, 24000, pub),
  celesta: keyed(60, 102, 6, 2.2, 32000, celesta),
  bell: keyed(45, 81, 12, 5, 24000, bell),
  bass: keyed(28, 52, 6, 1.6, 12000, pluck),
  short: { ...keyed(36, 84, 6, 0.6, 32000, short), mono: false, fade: 0.1 },
};
for (const [name, [len, make]] of Object.entries(BUILDING)) STRUCK[name] = { zones: [60], len, rate: 44100, make, loud: -18, drum: true };
STRUCK.swell = { zones: [60], len: 2.4, rate: 44100, make: swell, loud: -18, drum: true, fade: 0.004 };
for (const n of ['piston', 'boom']) Object.assign(STRUCK[n], { rate: 22050, mono: true });
for (const n of ['hammer', 'valve', 'gasp', 'ratchet', 'tick', 'tap', 'wind']) STRUCK[n].mono = true;

// ---- rooms --------------------------------------------------------------------------------------------------------------------
// Reverberation is noise that dies away, the top first. [seconds to fall 60 dB: low, middle, high], gap before it starts, size of the first echoes
const ROOMS = {
  hall: { t: [1.9, 1.6, 0.7], gap: 0.012, first: 0.055, len: 1.9 },
  nave: { t: [5.2, 4.4, 1.6], gap: 0.034, first: 0.13, len: 4.6 },
};
/** An impulse response at exactly the context's sample rate. */
export function room(name, rate) {
  const o = ROOMS[name];
  const s = new Strip({ rate, len: o.len, seed: name });
  const bands = [
    ['lp', 260, 0.8],
    ['bp', 900, 0.45],
    ['hp', 3200, 0.5],
  ];
  const gap = Math.floor(o.gap * rate);
  const rng = makeRng(name + rate);
  for (const x of [s.L, s.R]) {
    bands.forEach(([type, f, g], b) => {
      const n = run(hiss(s.n, rng), filter(type, f, type === 'bp' ? 0.5 : 0.7, rate));
      const k = -6.91 / (o.t[b] * rate);
      for (let i = gap; i < s.n; i++) x[i] += n[i] * g * Math.exp(k * (i - gap)) * (1 - Math.exp(-(i - gap) / (0.03 * rate)));
    });
    for (let e = 0; e < 9; e++) x[gap + Math.floor((o.first * rng() ** 0.7 + 0.002) * rate)] += (rng() < 0.5 ? -1 : 1) * 1.6 * (1 - e / 11);
  }
  const fade = Math.floor(rate * 0.2);
  for (let i = 0; i < fade; i++) {
    s.L[s.n - 1 - i] *= i / fade;
    s.R[s.n - 1 - i] *= i / fade;
  }
  return [s.L, s.R];
}
