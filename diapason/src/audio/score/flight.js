// Down the Gap in a cutter. Seven to the bar, two and two and three, so that it always seems to be leaning into a turn.
// Strings and reeds, no hands on the brakes. The tune is on top; at the end of every line the strings run through the hole.
import { rows, weave } from './notation.js';

const FIRST = 'A A F F  G E A A  A g D D  E G e e  G G D D  E D F F  D d G G  b E A A';
const SECOND = 'D D G G  E E A A  F F G G  A A e e  F G A A  F G D D  d d G G  b E A A';
const SET = {
  A: 'A3 E4 A4 B4',
  F: 'A3 E4 F4 A4',
  G: 'B3 D4 G4 B4',
  E: 'B3 E4 G4 B4',
  g: 'A3 D4 G4 B4',
  D: 'A3 D4 F#4 A4',
  d: 'B3 D4 F#4 A4',
  b: 'B3 D4 F#4 B4',
  e: 'B3 E4 F#4 B4',
};
const LOW = {
  A: '4A1 A1 A1 8E2',
  F: '4F2 F2 F2 8E2',
  G: '4G1 G1 G1 8B1',
  E: '4E2 E2 E2 8B1',
  g: '4G1 G1 G1 8A1',
  D: '4F#2 F#2 F#2 8E2',
  d: '4D2 D2 D2 8F#2',
  b: '4B1 B1 B1 8F#2',
  e: '4E2 E2 D2 8B1',
};
/** The tune, four bars to a line. The fourth is the hole. */
const TUNE = `2A4~ 4.A4 | 2B4 4.D5 | 2E5~ 4.E5 | R1 | 2D5 4.B4 | 4A4 A4 4.G4 | 2A4~ 4.A4 | R1 |
  2A4~ 4.A4 | 2B4 4.D5 | 2F#5~ 4.F#5 | R1 | 2E5 4.D5 | 4B4 B4 4.A4 | 2B4~ 4.B4 | R1 |
  4D5 D5 4.E5 | 4D5 D5 4.B4 | 2A4~ 4.A4 | R1 | 4E5 E5 4.F#5 | 4E5 E5 4.F#5 | 2G5~ 4.G5 | R1 |
  2A4~ 4.A4 | 2B4 4.D5 | 2E5~ 4.E5 | R1 | 2D5 4.B4 | 4G4 G4 4.E4 | 2A4~ 4.A4 | R1 |`;
/** A second tune, all sky, before the reeds take the first one up again. */
const SKY = `2F#5~ 4.F#5 | 2E5 4.D5 | 2G5~ 4.G5 | 2D5 4.B4 | 2G5~ 4.G5 | 2F#5 4.E5 | 2A5~ 4.A5 | 2E5 4.D5 |
  2A5~ 4.A5 | 2G5 4.F5 | 2B5~ 4.B5 | 2A5 4.D5 | 2E5~ 4.E5 | 2D5 4.B4 | 2B4~ 4.B4 | R1 |`;
const RUNS = [
  '16A3 B3 D4 E4 F4 E4 F4 A4 B4 A4 B4 D5 E5 F5 |',
  '16E5 D5 B4 A4 G4 A4 B4 A4 G4 E4 D4 E4 G4 A4 |',
  '16A3 D4 E4 F#4 A4 F#4 A4 B4 D5 B4 D5 E5 F#5 A5 |',
  '16B4 A4 F#4 E4 D4 E4 F#4 E4 D4 B3 A3 B3 D4 E4 |',
];

export const flight = {
  kind: 'fight',
  bpm: 216,
  meter: 3.5,
  pulse: [1, 1, 1.5],
  strong: [0],
  bars: 64,
  entries: [0, 32],
  wet: 0.22,
  cues: [3, 7, 11, 15, 19, 23, 27, 31].map((b) => [b, 0, 'hole']),
  tracks: [
    {
      id: 'wings',
      i: 'short',
      v: 0.42,
      wet: 0.16,
      pan: -0.2,
      notes: [weave(rows(SET, `${FIRST} ${SECOND}`), ["0 2 1 2 0' 1' 2", "0 2 1 2 0' 3' 2"], 8)],
    },
    { id: 'low', i: ['bass', 'pedal'], v: 0.44, line: 2, legato: 0.6, wet: 0.06, notes: rows(LOW, `${FIRST} ${SECOND}`) },
    { id: 'tune', i: ['reed', 'strings'], v: 0.36, line: 1, wet: 0.3, notes: [TUNE, 'R16', 'R8', TUNE.split('|').slice(24, 32).join('|'), '|'] },
    { id: 'sky', i: 'strings', v: 0.56, line: 1, wet: 0.36, notes: ['R32', SKY, 'R16'] },
    {
      id: 'runs',
      i: 'short',
      v: 0.5,
      wet: 0.22,
      pan: 0.25,
      legato: 0.8,
      notes: [RUNS.map((r) => `R3 ${r}`), RUNS.map((r) => `R3 ${r}`), 'R15', RUNS[2], 'R16'],
    },
    { id: 'engine', i: 'piston', v: 0.46, wet: 0.05, hits: 'X---x---x----- | '.repeat(64) },
    { id: 'pawl', i: 'ratchet', v: 0.24, pan: 0.4, hits: 'x-o-x-o-x-o-o- | '.repeat(64) },
    { id: 'spring', i: 'tick', v: 0.2, pan: -0.5, hits: '--x---x---x-x- | '.repeat(64) },
    {
      id: 'gusts',
      i: 'swell',
      v: 0.2,
      wet: 0.5,
      late: 0.03,
      hits: 'R13 | -------x------ | R15 | -------x------ | R15 | -------x------ | R15 | -------x------ | R2',
    },

    {
      id: 'shutters',
      i: 'hammer',
      v: 0.36,
      layer: 1,
      wet: 0.14,
      hits: '--------X----- | --------X----- | --------X----- | ----x---X-x-x- | '.repeat(16),
    },
    { id: 'chords', i: ['principal', 'octave'], v: 0.24, layer: 1, wet: 0.2, notes: weave(rows(SET, `${FIRST} ${SECOND}`), "r r r r 2' r 1'", 8) },
    {
      id: 'reeds',
      i: 'bombarde',
      v: 0.5,
      line: 1,
      layer: 2,
      gate: 14,
      wet: 0.3,
      notes: [TUNE, SKY, 'R8', TUNE.split('|').slice(24, 32).join('|'), '|'],
    },
    { id: 'cables', i: 'rail', v: 0.24, layer: 2, wet: 0.5, hits: 'X------------- | R3 | '.repeat(16) },
  ],
};
