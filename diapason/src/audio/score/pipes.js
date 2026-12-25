// Everything in the score that holds a note: the ranks of the organ, strings, voices, the concertina and the station's hum.
// A stop is { zones (the notes it is really made at), loop, attack, make(strip, midi, hz) } and becomes one looping sample
// per zone. The sequencer plays neighbours of a zone by running it a little faster or slower.
import { cycle, dB } from './dsp.js';

const every = (lo, hi, step) => Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
/** Partials given in decibels. No two pipes are voiced quite alike, so everything after the first wanders a little. */
const partials = (rng, list, tilt = 0, wander = 1.2) => list.map((v, i) => dB(v + tilt * i + (i ? (rng() - 0.5) * 2 * wander : 0)));
/** A peak in a spectrum. */
const peak = (f, c, w) => 1 / Math.sqrt(1 + ((f - c) / (w / 2)) ** 2);
/** Pipes stand on two chests, whole tones to the left, the others to the right. */
const side = (m) => (m % 2 ? 0.34 : -0.34);

// ---- flues -----------------------------------------------------------------------------------------------------------
const PRINCIPAL = [0, -4, -8, -13, -17, -22, -26, -30, -34, -38, -42, -46];
const OCTAVE = [0, -7, -12, -18, -24, -30, -36];
const TOP = [0, -10, -20, -30];

/** One flue pipe with its speech: the octave jumps out first, then the note settles under it. */
function flue(s, m, f, o = {}) {
  const tilt = -Math.max(0, (m - 57) / 24) * 1.6;
  const amps = partials(s.rng, o.amps || PRINCIPAL, tilt);
  const start = amps.map((a, i) => a * (i === 0 ? 0.45 : i === 1 ? 1.5 : 0.8));
  const slow = Math.min(0.12, 9 / f + 0.014); // low pipes take longer to speak
  s.wave({ f, amps, start, bloom: slow, rise: slow * 1.4, gain: o.gain ?? 1, pan: o.pan ?? side(m), cents: o.cents || 0, scoop: 8 });
  if (o.air !== 0)
    s.air(
      [
        [f * 2, 1.6, 0.03],
        [3200, 0.8, 0.006],
      ],
      { gain: (o.air ?? 1) * (o.gain ?? 1) },
    );
  return s;
}
/** Ranks of a mixture: octaves and fifths that keep to the same bright band however low the key is. */
function mixtureRanks(m) {
  const ranks = [0, 7, 12, 19, 24, 31, 36, 43, 48, 55, 60].filter((r) => m + r >= 79);
  return ranks.slice(0, 4);
}
function mixture(s, m, f, gain) {
  mixtureRanks(m).forEach((r, i) => {
    const amps = partials(s.rng, TOP);
    s.wave({ f: f * 2 ** (r / 12), amps, rise: 0.02, gain: gain * [1, 0.85, 0.62, 0.42][i], pan: side(m + i) * 1.6, cents: (s.rng() - 0.5) * 4 });
  });
}
function plenum(s, m, f, k = 1) {
  flue(s, m, f, { gain: k });
  flue(s, m, f * 2, { gain: 0.7 * k, amps: OCTAVE, cents: 0.8, pan: -side(m), air: 0.5 });
  flue(s, m, f * 3, { gain: 0.24 * k, amps: TOP, cents: -1.2, air: 0 });
  flue(s, m, f * 4, { gain: 0.42 * k, amps: TOP, cents: 1.5, pan: -side(m) * 1.4, air: 0 });
  mixture(s, m, f, 0.3 * k);
}

// ---- reeds ----------------------------------------------------------------------------------------------------------------
/** A tongue of brass and a resonator: partials follow the resonator, not the note. */
function reedAmps(s, f, o = {}) {
  const { body = 950, wide = 900, edge = 3900, top = 34 } = o;
  const a = [];
  for (let n = 1; n <= top && n * f < s.rate * 0.4; n++) {
    const h = n * f;
    const shape = 0.5 + 1.7 * peak(h, body, wide) + 0.7 * peak(h, body * 2.5, 1100);
    a.push((n ** -0.42 * shape * dB((s.rng() - 0.5) * 2.4)) / (1 + (h / edge) ** 2.6));
  }
  return a;
}
function reed(s, m, f, o = {}) {
  const amps = reedAmps(s, f, o);
  const start = amps.map((a, i) => a * (i < 3 ? 0.7 : 0.25));
  s.wave({ f, amps, start, bloom: 0.03, rise: o.rise ?? 0.04, gain: o.gain ?? 1, pan: o.pan ?? side(m), cents: o.cents || 0, scoop: 22, drift: 0.8 });
}
function reedChorus(s, m, f, k = 1) {
  if (m < 84) reed(s, m, f / 2, { gain: 0.55 * k, body: 620, wide: 600, edge: 2600, pan: -side(m) });
  reed(s, m, f, { gain: k, cents: 1 });
  if (m < 86) reed(s, m, f * 2, { gain: 0.36 * k, body: 1500, edge: 4600, cents: -1.5, pan: -side(m) * 1.5 });
}

// ---- strings and voices --------------------------------------------------------------------------------------------------------
const CELLO = [
  [118, 60, 0.8],
  [215, 90, 1],
  [330, 150, 0.8],
  [520, 240, 0.6],
  [820, 400, 0.45],
  [1250, 500, 0.24],
  [2600, 1400, 0.2],
];
function bowed(s, f, o = {}) {
  const a = [];
  for (let n = 1; n <= 40 && n * f < s.rate * 0.4; n++) {
    let body = 0.12;
    for (const [c, w, g] of CELLO) body += g * peak(n * f, c, w);
    a.push((body * (o.bright ?? 1) ** (n - 1)) / n ** 0.82);
  }
  return a;
}
export function section(s, m, f, o = {}) {
  const players = o.players ?? 7;
  const amps = bowed(s, f, o);
  for (let i = 0; i < players; i++) {
    const table = cycle(
      amps.map((a) => a * dB((s.rng() - 0.5) * 5)),
      s.rng,
    );
    const spread = players > 1 ? (i / (players - 1)) * 1.7 - 0.85 : 0;
    s.wave({
      f,
      table,
      gain: 1 / Math.sqrt(players),
      pan: spread,
      cents: (s.rng() - 0.5) * 13,
      rise: o.rise ?? 0.16,
      wait: s.rng() * (o.ragged ?? 0.035),
      vib: o.still ? null : [4.6 + s.rng() * 1.3, 6 + s.rng() * 8],
      drift: 3,
    });
  }
}

// Formants: [centre, width, gain] of each vowel for a low voice. Higher voices have smaller heads.
const VOWEL = {
  ah: [
    [680, 110, 1],
    [1080, 130, 0.55],
    [2500, 200, 0.16],
    [3300, 280, 0.09],
  ],
  oh: [
    [460, 90, 1],
    [820, 110, 0.42],
    [2450, 200, 0.07],
    [3200, 260, 0.04],
  ],
  oo: [
    [310, 80, 1],
    [760, 110, 0.16],
    [2300, 200, 0.028],
    [3100, 260, 0.015],
  ],
  mm: [
    [250, 90, 1],
    [900, 260, 0.05],
    [2100, 300, 0.018],
  ],
};
function sung(s, f, vowel, o = {}) {
  const head = o.head ?? (f > 330 ? 1.16 : f > 200 ? 1.06 : 1);
  const a = [];
  for (let n = 1; n <= 40 && n * f < s.rate * 0.42; n++) {
    let v = 0.012;
    for (const [c, w, g] of VOWEL[vowel]) v += g * peak(n * f, Math.max(c * head, f), w * (o.wide || 1.5));
    a.push((v * dB((s.rng() - 0.5) * (o.wander ?? 5))) / n ** (o.tilt ?? 0.9));
  }
  return a;
}
function choir(s, m, f, vowel, o = {}) {
  const n = o.singers ?? 10;
  for (let i = 0; i < n; i++) {
    const amps = sung(s, f, vowel, o);
    s.wave({
      f,
      amps,
      start: amps.map((a, k) => a / (1 + k * 0.7)),
      bloom: 0.18,
      rise: o.rise ?? 0.22,
      wait: s.rng() * 0.09,
      gain: 1 / Math.sqrt(n),
      pan: (i / (n - 1)) * 1.8 - 0.9,
      cents: (s.rng() - 0.5) * (o.spread ?? 15),
      vib: [4.9 + s.rng() * 1.4, 7 + s.rng() * (o.vib ?? 16)],
      drift: 4,
    });
  }
  s.air(
    VOWEL[vowel].map(([c, , g]) => [c * 1.1, 4, g]),
    { gain: o.breath ?? 0.05, rise: 0.25 },
  );
}
/** A pub-full. Nobody is quite on the note, nobody came in together, and they mean every word of it. */
function crowd(s, m, f) {
  const n = 34;
  const words = ['ah', 'oh', 'ah', 'oh', 'oo'];
  for (let i = 0; i < n; i++) {
    const low = i % 5 < 2; // the ones who sing it an octave down
    const fi = low ? f / 2 : f;
    const amps = sung(s, fi, words[i % 5], { wander: 9, tilt: 0.72, head: 0.92 + s.rng() * 0.3, wide: 1.9 });
    const off = (s.rng() + s.rng() + s.rng() - 1.5) * 52;
    s.wave({
      f: fi,
      amps,
      gain: (low ? 1.25 : 1) / Math.sqrt(n),
      pan: s.rng() * 1.9 - 0.95,
      cents: off,
      rise: 0.09 + s.rng() * 0.2,
      wait: s.rng() * s.rng() * 0.3,
      scoop: 30 + s.rng() * 90,
      vib: [4 + s.rng() * 2.4, 4 + s.rng() * 26],
      drift: 9,
    });
  }
  s.air(
    [
      [700, 1.2, 0.5],
      [1300, 1.4, 0.3],
      [2600, 1.6, 0.12],
    ],
    { gain: 0.16, rise: 0.3 },
  );
}
/** The voice that answers. One person, a very long way off, and very sure of the note. */
function far(s, m, f) {
  const amps = partials(s.rng, [0, -13, -19, -27, -30, -38, -44], -Math.max(0, (m - 69) / 12) * 1.5, 0.6);
  const start = amps.map((a, i) => a * (i ? 0.3 : 0.8));
  s.wave({ f, amps, start, bloom: 0.2, rise: 0.2, gain: 1, pan: -0.12, vib: [4.8, 13], trem: [4.8, 0.05], scoop: 26, drift: 2 });
  s.wave({ f, amps: amps.map((a, i) => a * (i ? 0.7 : 1)), rise: 0.34, wait: 0.05, gain: 0.3, pan: 0.65, cents: 3, vib: [4.5, 10], drift: 3 });
  s.air(
    [
      [f, 9, 0.6],
      [f * 2, 7, 0.3],
      [2900, 2.2, 0.1],
    ],
    { gain: 0.2, rise: 0.12 },
  );
}

// ---- free reeds and the hum ---------------------------------------------------------------------------------------------------
function concertina(s, m, f) {
  const list = [0, -1, -3, -8, -6, -11, -10, -15, -14, -19, -20, -24, -26, -29, -32];
  s.wave({ f, amps: partials(s.rng, list, -0.2, 2), rise: 0.035, gain: 0.8, pan: -0.25, cents: -5, trem: [1.1, 0.05], scoop: 10 });
  s.wave({ f, amps: partials(s.rng, list, -0.2, 2), rise: 0.045, gain: 0.7, pan: 0.3, cents: 7, trem: [1.6, 0.06], scoop: 14 });
  s.puff({ f: 1900, q: 2, gain: 0.2, dec: 0.006 }).air([[1400, 0.8, 0.02]], { gain: 0.5 });
}
/** The station's own note, A, with everything in it leaning very slightly against everything else. */
function hum(s) {
  const lines = [
    [55, 0.9, 0],
    [110, 0.62, -0.5],
    [110.17, 0.4, 0.5],
    [165, 0.2, 0.2],
    [220, 0.2, -0.7],
    [219.8, 0.16, 0.7],
    [330, 0.05, 0.4],
    [440, 0.034, -0.4],
    [440.4, 0.028, 0.4],
    [660, 0.008, 0],
  ];
  for (const [f, gain, pan] of lines) s.wave({ f, amps: [1, 0.05], gain, pan, rise: 1.2, trem: [0.17 + s.rng() * 0.2, 0.18] });
  s.air(
    [
      [75, 2.5, 0.5],
      [180, 1.2, 0.1],
    ],
    { gain: 0.35, rise: 1 },
  );
}

export const PIPES = {
  flute: {
    zones: every(38, 94, 7),
    loop: 1.4,
    attack: 0.3,
    rate: 22050,
    make(s, m, f) {
      const slow = Math.min(0.1, 7 / f + 0.016);
      s.wave({
        f,
        amps: partials(s.rng, [0, -34, -17, -42, -28, -46, -36]),
        start: partials(s.rng, [-10, -22, -7, -30, -14, -30, -22]),
        bloom: slow,
        rise: slow,
        pan: side(m),
        scoop: 10,
      });
      s.wave({ f, amps: [1, 0.01, 0.08], rise: 0.12, wait: 0.012, gain: 0.32, pan: -side(m) * 2 });
      s.puff({ f: f * 3, q: 3, gain: 0.16, dec: 0.022, pan: side(m) }).air(
        [
          [f, 2.5, 0.05],
          [f * 3, 2, 0.012],
        ],
        { gain: 0.7 },
      );
    },
  },
  /** The solo stop: an open flute with a breath behind it. This is who sings the Morning Note. */
  open: {
    zones: every(52, 88, 6),
    loop: 1.9,
    attack: 0.35,
    rate: 24000,
    make(s, m, f) {
      const tilt = -Math.max(0, (m - 69) / 12) * 2;
      const amps = partials(s.rng, [0, -11, -20, -28, -35, -42, -48], tilt, 0.8);
      s.wave({
        f,
        amps,
        start: amps.map((a, i) => a * [0.5, 1.7, 1.2, 0.6, 0.4, 0.3, 0.3][i]),
        bloom: 0.06,
        rise: 0.09,
        pan: -0.1,
        vib: [4.7, 5],
        trem: [4.7, 0.045],
        scoop: 14,
      });
      s.wave({ f: f * 2, amps: [1, 0.12, 0.03], rise: 0.14, gain: 0.1, cents: 2, pan: 0.5 });
      s.wave({ f, amps: [1, 0.2], rise: 0.2, wait: 0.02, gain: 0.26, cents: -2, pan: 0.7 });
      s.puff({ f: f * 2, q: 1.6, gain: 0.14, dec: 0.03 }).air(
        [
          [f, 3, 0.1],
          [f * 2, 2, 0.05],
          [2600, 1, 0.016],
        ],
        { gain: 0.8, rise: 0.1 },
      );
    },
  },
  principal: { zones: every(36, 92, 7), loop: 1.2, rate: 24000, make: (s, m, f) => flue(s, m, f) },
  octave: { zones: every(36, 92, 7), loop: 1, make: (s, m, f) => flue(s, m, f * 2, { amps: OCTAVE }) },
  super: { zones: every(36, 85, 7), loop: 0.9, make: (s, m, f) => flue(s, m, f * 4, { amps: TOP }) },
  mixture: { zones: every(36, 88, 4), loop: 0.8, make: (s, m, f) => mixture(s, m, f, 1) },
  plenum: { zones: every(40, 90, 5), loop: 1, make: (s, m, f) => plenum(s, m, f) },
  tutti: {
    zones: every(40, 85, 5),
    loop: 1,
    make(s, m, f) {
      plenum(s, m, f, 0.62);
      reedChorus(s, m, f, 0.8);
    },
  },
  reed: { zones: every(43, 85, 6), loop: 1.2, make: (s, m, f) => reed(s, m, f) },
  bombarde: { zones: every(43, 85, 6), loop: 1.2, make: (s, m, f) => reedChorus(s, m, f) },
  /** 16 foot under 8 foot. Written where it is read; it sounds an octave lower as well. */
  pedal: {
    zones: every(28, 58, 6),
    loop: 1.8,
    rate: 16000,
    make(s, m, f) {
      s.wave({ f: f / 2, amps: partials(s.rng, [0, -8, -13, -22, -25, -31, -34]), rise: 0.09, pan: -0.1 });
      s.wave({ f, amps: partials(s.rng, [0, -11, -18, -27, -33]), rise: 0.06, gain: 0.55, cents: 1, pan: 0.2 });
      s.puff({ f: f * 3, q: 1.5, gain: 0.05, dec: 0.03 }).air([[f, 1.5, 0.04]], { gain: 0.4 });
    },
  },
  posaune: {
    zones: every(28, 52, 6),
    loop: 1.4,
    rate: 22050,
    make(s, m, f) {
      reed(s, m, f / 2, { body: 420, wide: 500, edge: 1900, pan: -0.15, rise: 0.05 });
      reed(s, m, f, { body: 700, edge: 2400, gain: 0.4, pan: 0.25, cents: 2 });
      s.wave({ f: f / 2, amps: [1, 0.4, 0.2], rise: 0.05, gain: 0.8 });
    },
  },
  celeste: {
    zones: every(40, 88, 6),
    loop: 2.2,
    attack: 0.4,
    rate: 24000,
    make(s, m, f) {
      const amps = [0, -2, -5, -8, -11, -14, -17, -20, -23, -26, -29, -33];
      const tilt = -Math.max(0, (m - 60) / 24) * 2;
      s.wave({ f, amps: partials(s.rng, amps, tilt), rise: 0.2, gain: 0.8, pan: -0.6, cents: -2 });
      s.wave({ f, amps: partials(s.rng, amps, tilt), rise: 0.26, gain: 0.72, pan: 0.6, cents: 5.5 });
      s.air(
        [
          [f * 2, 1.4, 0.03],
          [3000, 0.9, 0.007],
        ],
        { rise: 0.2 },
      );
    },
  },
  vox: {
    zones: every(48, 84, 6),
    loop: 1.75,
    attack: 0.35,
    rate: 24000,
    make(s, m, f) {
      const amps = sung(s, f, 'ah', { wander: 3, tilt: 0.6, wide: 2.4 });
      s.wave({ f, amps, rise: 0.06, pan: -0.15, vib: [5.7, 13], trem: [5.7, 0.2], scoop: 16 });
      s.wave({ f, amps: [1, 0.1, 0.12], rise: 0.09, gain: 0.5 * amps[0], pan: 0.4, vib: [5.7, 9], trem: [5.7, 0.12] });
      s.air([[f * 2, 2, 0.05]], { gain: 0.6 * amps[0] });
    },
  },
  strings: { zones: every(33, 81, 6), loop: 2.4, attack: 0.4, rate: 24000, make: (s, m, f) => section(s, m, f) },
  ah: { zones: every(45, 81, 6), loop: 2.4, attack: 0.45, rate: 24000, make: (s, m, f) => choir(s, m, f, 'ah') },
  oo: { zones: every(45, 81, 6), loop: 2.4, attack: 0.45, rate: 22050, make: (s, m, f) => choir(s, m, f, 'oo') },
  mm: {
    zones: every(40, 70, 6),
    loop: 2.2,
    attack: 0.4,
    rate: 16000,
    make: (s, m, f) => choir(s, m, f, 'mm', { singers: 3, spread: 9, vib: 9, breath: 0.03 }),
  },
  crowd: { zones: every(62, 80, 6), loop: 3, attack: 0.7, rate: 24000, make: crowd },
  far: { zones: every(70, 86, 4), loop: 2.7, attack: 0.5, rate: 24000, make: far },
  concertina: { zones: every(53, 89, 6), loop: 1.8, attack: 0.25, make: concertina },
  hum: { zones: [33], loop: 12, attack: 2, rate: 11025, make: hum },
};
