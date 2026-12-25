// The quiet states: the title, walking about, bad news, and lying on the floor.
import { PHRASES, THEME, UNDER, BROKEN } from './theme.js';
import { shift } from './notation.js';

const P = PHRASES;
const low = (text) => shift(text, -12);

/**
 * The title. The tune, whole, twice: one flute alone in a very large room, then sung, with everybody else holding their
 * breath under it. Each phrase stops and so does everything else, and the room is all that answers.
 */
export const title = {
  kind: 'calm',
  bpm: 58,
  meter: 4,
  bars: 42,
  loop: [2, 42],
  room: 'nave',
  wet: 0.7,
  tracks: [
    { id: 'tune', i: 'open', v: 0.6, line: 1, wet: 0.85, notes: ['R2', '@84', THEME, 'R24'] },
    { id: 'sung', i: ['oo', 'principal'], v: 0.3, line: 1, wet: 0.8, notes: ['R18 @80', THEME, 'R8'] },
    { id: 'glint', i: 'celesta', v: 0.13, line: 1, up: 12, notes: ['R18 @70', THEME, 'R8'] },
    {
      id: 'bass',
      i: 'pedal',
      v: 0.36,
      line: 2,
      wet: 0.4,
      notes: ['1A2~ | 2.A2 4r |', UNDER.bass, UNDER.bass, '1F2 | 1G2 | 1A2~ | 1A2 | 1F#2 | 1D3 | 1E2 | 2.A2 4r |'],
    },
    {
      id: 'tenor',
      i: 'celeste',
      v: 0.17,
      line: 3,
      notes: ['R10', low8(UNDER.tenor), UNDER.tenor, '1A3 | 1B3 | 1E3~ | 1E3 | 1A3 | 1F#3 | 1B3 | 2.A3 4r |'],
    },
    {
      id: 'alto',
      i: 'celeste',
      v: 0.17,
      line: 4,
      notes: ['R10', low8(UNDER.alto), UNDER.alto, '1E4 | 1D4 | 1A3~ | 1A3 | 1D4 | 1A3 | 1D4 | 2.E4 4r |'],
    },
    { id: 'piano', i: 'piano', v: 0.3, r: 0.6, loose: 0.01, notes: ['R18 @70', BROKEN, 'R8'] },
    // between the two times through, the low strings try the first two phrases to themselves
    { id: 'cellos', i: 'strings', v: 0.34, line: 5, notes: ['R34 R2 @85', low(P[0]), low(P[1]), 'R2'] },
    { id: 'bell', i: 'bell', v: 0.1, wet: 1, notes: ['@80 1A3 | R1 | R31 | 1A3 | R8'] },
  ],
};
/** Bars nine to sixteen only. */
function low8(part) {
  return part.trim().split('|').slice(8, 16).join('|') + '|';
}

// ---- walking about ------------------------------------------------------------------------------------------------------
// The same sixteen bars stretched to thirty-two. Somebody is always about to play the next phrase and then thinks better
// of it. Three times round before anything repeats exactly.
const breathe = (list) =>
  list
    .split(' ')
    .map((n) => (n.includes('/') ? `2.${n.replace('/', ' 4r | 2.')} 4r |` : `1${n}~ | 2${n} 2r |`))
    .join(' ');
const gap2 = (a, b) => `${a} R2 ${b} R2`;

export const calm = {
  kind: 'calm',
  bpm: 63,
  meter: 4,
  bars: 32,
  entries: [0, 16, 8, 24],
  room: 'nave',
  wet: 0.5,
  level: 1.25,
  tracks: [
    { id: 'bass', i: 'pedal', v: 0.3, line: 2, wet: 0.3, a: 0.5, r: 2.6, notes: breathe('A2 F2 G2 F#2 E2 F2 G2 A2 D3 B2 E2 A2 F2 G2 E2 A2') },
    { id: 'tenor', i: 'celeste', v: 0.15, line: 3, a: 1.3, r: 3, notes: breathe('E3 F3 D3 D3 D3 F3 D3 D3/E3 F3 F#3 G3 E3 F3 D3 D3 E3') },
    { id: 'alto', i: 'celeste', v: 0.15, line: 4, a: 1.6, r: 3.2, notes: breathe('B3 A3 B3 A3 G3 A3 B3 A3 A3 A3 B3 A3 A3 B3 A3/G3 A3') },
    { id: 'top', i: 'oo', v: 0.08, line: 5, pass: 'xx-', a: 2, r: 3.6, notes: breathe('E4 E4 E4 E4 F#4 E4 E4 E4 E4 D4 D4 D4/E4 E4 E4 E4 E4') },
    // first time round
    { id: 'piano a', i: 'piano', v: 0.42, pass: 'x--', r: 1.2, loose: 0.012, notes: ['@72', gap2(P[0], P[1]), 'R8', 'R8', gap2(P[6], P[7])] },
    { id: 'flute a', i: 'open', v: 0.3, pass: 'x--', notes: ['R6 @78', P[2], P[3], 'R2', P[4], 'R18'] },
    { id: 'celli a', i: 'strings', v: 0.24, pass: 'x--', notes: ['R20 @80', low(P[5]), 'R10'] },
    // second time: fewer
    { id: 'flute b', i: 'open', v: 0.3, pass: '-x-', notes: ['@78', P[0], 'R6', P[3], 'R14', P[6], 'R2', P[7], 'R2'] },
    { id: 'piano b', i: 'piano', v: 0.4, pass: '-x-', r: 1.2, loose: 0.012, notes: ['R4 @66', P[1], 'R6', P[4], 'R6', P[5], 'R10'] },
    // third time: nobody plays the tune, they only touch the notes of it
    {
      id: 'piano c',
      i: 'piano',
      v: 0.4,
      pass: '--x',
      r: 2,
      loose: 0.015,
      notes: [
        '@60 2.A4 4r | R1 1E5 | R1 2.D5 4r | R1 1A4 | R1',
        '1B4 | R1 1E4 | R1 2.D5 4A4 | R1 1E4 | R1',
        '1A3 | R1 1D5 | R1 1G4 | R1 1E5 | R1',
        '1A4 | R1 1B4 | R1 2G4 2E4 | R1 1A4 | R1',
      ],
    },
    {
      id: 'glint',
      i: 'celesta',
      v: 0.1,
      pass: 'xxx',
      wet: 0.9,
      notes: ['R10 @70 4r 4E5 4B5 4r | R1', 'R4 4r 4A5 2E5 | R1', 'R4 2r 4D5 4A5 | R1', 'R8'],
    },
  ],
};

// ---- bad news --------------------------------------------------------------------------------------------------------------
/** The falling half of the tune, over and over, each time from somewhere lower. Here C natural is let in: the wrong third. */
export const sad = {
  kind: 'calm',
  key: 'A B C D E F F# G G#',
  bpm: 54,
  meter: 4,
  bars: 24,
  room: 'nave',
  wet: 0.5,
  level: 1.15,
  tracks: [
    {
      id: 'voice',
      i: 'piano',
      v: 0.5,
      line: 1,
      r: 1.4,
      loose: 0.014,
      notes: [
        '@62 R1 | 4r 4E5 4.D5 8B4 | 4A4 4G4 2A4 | R1 | 4r 4D5 4.C5 8A4 | 4G4 4F4 2G4 | R1 | 4r 4C5 4B4 4A4 |',
        '4G#4 4B4 2E4 | R1 | 4r 4E5 4.F5 8E5 | 4D5 4C5 2D5 | R1 | 4r 4B4 4.C5 8B4 | 4A4 4F#4 2A4 | R1 |',
        'R1 | 4r 4E5 4.D5 8B4 | 4G4 4E4 2A4 | R1 | R4 |',
      ],
    },
    {
      id: 'top',
      i: 'strings',
      v: 0.15,
      line: 2,
      notes: [
        '1C4 | 2.E4 4D4 | 1D4 | 1C4 | 1C4 | 1B3 | 1C4 | 1E4 |',
        '1D4 | 1E4 | 1C4 | 1C4 | 1B3 | 1D4 | 1C4 | 1B3 |',
        '1C4 | 1B3 | 1B3 | 1C4 | 1D4 | 1C4 | 1B3 | 1B3 |',
      ],
    },
    {
      id: 'inner',
      i: 'strings',
      v: 0.15,
      line: 3,
      notes: [
        '1A3 | 2B3 2G3 | 1A3 | 1A3 | 1F3 | 1F3 | 1E3 | 1A3 |',
        '1B3 | 1G#3 | 1A3 | 1F3 | 1F3 | 1G#3 | 1A3 | 1G3 |',
        '1A3 | 1G3 | 1G3 | 1A3 | 1A3 | 1A3 | 1G3 | 1G#3 |',
      ],
    },
    {
      id: 'bass',
      i: ['strings', 'pedal'],
      v: 0.2,
      line: 4,
      notes: [
        '1A2 | 1G2 | 1F#2 | 1F2 | 1D2 | 1G2 | 1C3 | 1F2 |',
        '1E2 | 1E2 | 1F2 | 1D2 | 1G2 | 1E2 | 1F#2 | 1G2 |',
        '1F2 | 1G2 | 1E2 | 1A2 | 1F2 | 1D2 | 1E2 | 1E2 |',
      ],
    },
    { id: 'breath', i: 'mm', v: 0.1, pass: '-x', notes: ['R16 @80 1A3 | 1B3 | 1B3 | 1A3~ | 1A3 | 1A3 | 1G3 | 1E3 |'] },
  ],
};

// ---- out cold ----------------------------------------------------------------------------------------------------------------
/** Flat on your back, and the tune going round at half speed on one stop with the wind low. */
export const dead = {
  kind: 'dead',
  bpm: 40,
  meter: 4,
  bars: 16,
  room: 'nave',
  wet: 0.8,
  level: 0.9,
  tracks: [
    { id: 'tune', i: 'vox', v: 0.36, up: -12, lp: 1400, notes: ['@80', P[0], P[1], 'R2 @70', P[6], P[7], 'R6'] },
    { id: 'floor', i: 'pedal', v: 0.26, notes: ['1A2~ | 1A2~ | 1A2~ | 1A2~ | 1A2 | R1 | 1F2~ | 1F2 | 1E2~ | 1E2 | 1A2~ | 1A2~ | 1A2~ | 1A2 | R2'] },
  ],
};
