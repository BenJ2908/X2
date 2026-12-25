// Mother Pell's canteen band: a concertina, an upright that has had soup in it, a bass and a pair of brushes. The Morning
// Note as a waltz in F, which is the one place on the station where chords are allowed to have a middle. They play over the
// hole at the end of each line with whatever comes to hand, because nobody likes a silence at teatime.
import { rows } from './notation.js';

const chapter = (G) => G.save?.data?.chapter ?? 0;
const early = (n) => (G) => chapter(G) < n;
const late = (n) => (G) => chapter(G) >= n;

/** The tune, four bars to a phrase, up a minor third from where it lives. */
const TUNE = [
  '2.C5~ | 4C5 4D5 4F5 | 2.G5 | R1 |',
  '2F5 4D5 | 2C5 4Bb4 | 2.C5 | R1 |',
  '2.C5~ | 4C5 4D5 4F5 | 2.A5 | R1 |',
  '2G5 4F5 | 2D5 4C5 | 2.D5 | R1 |',
  '4F5 4F5 8G5 8F5 | 2.D5 | 2.C5 | R1 |',
  '4G5 4G5 8A5 8G5 | 2.A5 | 2.Bb5 | R1 |',
  '2.C5~ | 4C5 4D5 4F5 | 2.G5 | R1 |',
  '2F5 4D5 | 2Bb4 4G4 | 2.C5 | R1 |',
];
const FIRST = 'F f C c  B g F f  F f d d  g B G G';
const SECOND = 'B B a a  g a B C  F f C c  B C F f';
const MIDDLE = 'd d C c  B B F f  g g d d  G G C c';
const PLAN = `F c F c  ${FIRST} ${SECOND}  ${MIDDLE}  ${SECOND}  F C F f`;

const BASS = {
  F: '4F2 2r',
  f: '4C3 4r 4A2',
  C: '4C3 2r',
  c: '4G2 4r 4E2',
  B: '4Bb2 2r',
  g: '4G2 2r',
  d: '4D3 4r 4A2',
  G: '4G2 4r 4B2',
  a: '4A2 4r 4F2',
};
const PAH = {
  F: "4r 4A3+C4+F4' A3+C4+F4'",
  f: "4r 4A3+C4+F4' C4+F4'",
  C: "4r 4Bb3+C4+E4' Bb3+C4+E4'",
  c: "4r 4Bb3+C4+E4' G3+E4'",
  B: "4r 4Bb3+D4+F4' Bb3+D4+F4'",
  g: "4r 4Bb3+D4+G4' Bb3+D4+G4'",
  d: "4r 4A3+D4+F4' A3+D4+F4'",
  G: "4r 4B3+D4+F4' B3+D4+F4'",
  a: "4r 4C4+F4' A3+C4+F4'",
};
/** What the piano finds to put in the holes. It is never the right thing. */
const FILLS = [
  "R3 8r E5' 8r C5' 4G4' | R3 8F4 A4 C5 A4 4F4' |",
  "R3 4r 8D5' C5' A4' F4' | R3 8D5 B4 G4 F4 4D4' |",
  "R3 4r 4C5' C5' | R3 8Bb4 C5 D5 E5 F5' E5' |",
  "R3 8r G4' 4r 4E4' | R3 4F4' C5' F5' |",
];
/** The middle eight, twice, by a pianist who has plainly played it before and is thinking about pudding. */
const SOLO = `8D5 E5 F5 A5 F5 E5 | 2D5 4A4 | 8C5 D5 E5 G5 E5 D5 | 2C5 4G4 | 8Bb4 C5 D5 F5 D5 C5 | 4Bb4 D5 F5 |
  8A5 G5 F5 C5 A4 C5 | 2F5 4r | 8G4 A4 Bb4 D5 G5 F5 | 4D5 8r Bb4 4G4 | 8A4 Bb4 A4 F4 A4 D5 | 2F5 4E5 |
  4D5 8F5 D5 4B4 | 8G4 B4 D5 F5 D5 B4 | 2C5 4Bb4 | 4G4 8r C5 4E5 |`;

export const hub = {
  kind: 'calm',
  key: 'F G A Bb B C D E',
  up: 3, // stings played over the hub move up with it
  bpm: 138,
  meter: 3,
  strong: [0],
  bars: 72,
  loop: [4, 72],
  entries: [0, 36, 4, 52],
  wet: 0.16,
  tracks: [
    {
      id: 'tune',
      i: 'concertina',
      v: 0.42,
      line: 1,
      late: 0.015,
      loose: 0.02,
      pan: -0.25,
      who: early(6),
      notes: ['R4 @82', TUNE, 'R16', TUNE.slice(4), '2.A4+C5+F5~ | 2.A4+C5+F5 | R2'],
    },
    // later on there is nobody to play the concertina, and the piano has a go by itself
    { id: 'tune alone', i: 'piano', v: 0.42, line: 1, loose: 0.025, r: 0.9, who: late(6), notes: ['R4 @74', TUNE, 'R16', TUNE.slice(4), 'R4'] },
    {
      id: 'squeeze',
      i: 'concertina',
      v: 0.15,
      loose: 0.03,
      pan: -0.25,
      who: early(6),
      notes: [
        'R36',
        rows({ d: '2.F4+A4', C: '2.E4+G4', B: '2.D4+F4', F: '2.C4+F4', g: '2.D4+G4', G: '2.D4+F4', c: '2.E4+Bb4', f: '2.C4+A4' }, MIDDLE),
        'R20',
      ],
    },
    { id: 'solo', i: 'pub', v: 0.42, loose: 0.022, swing: 0.58, pan: 0.25, notes: ['R36 @84', SOLO, 'R20'] },
    { id: 'fills', i: 'pub', v: 0.34, loose: 0.03, swing: 0.6, pan: 0.25, pass: '-x', notes: ['R4 @70', FILLS, 'R16', FILLS.slice(2), 'R4'] },
    { id: 'pah', i: 'pub', v: 0.2, loose: 0.014, pan: 0.25, notes: rows(PAH, PLAN) },
    { id: 'bass', i: 'bass', v: 0.62, line: 2, loose: 0.012, pan: 0.08, wet: 0.06, who: early(7), notes: rows(BASS, PLAN) },
    {
      id: 'brushes',
      i: 'brush',
      v: 0.3,
      loose: 0.01,
      swing: 0.6,
      pan: -0.45,
      who: early(5),
      hits: `R2 ${'o---x---x-o- | o---x---x--- | '.repeat(35)}`,
    },
    {
      id: 'spoon',
      i: 'tap',
      v: 0.18,
      loose: 0.02,
      pan: 0.6,
      wet: 0.3,
      who: early(5),
      hits: `R7 | ----x---o--- | ${'R3 | ----x---o--- | '.repeat(7)} R16 | ${'R3 | ----x---o--- | '.repeat(4)} R4`,
    },
    { id: 'boots', i: 'stomp', v: 0.34, loose: 0.015, who: early(4), hits: `R52 | ${'X----------- | '.repeat(18)} R2` },
    { id: 'hands', i: 'clap', v: 0.16, loose: 0.02, who: early(4), hits: `R52 | ${'----x---x--- | '.repeat(16)} R4` },
    { id: 'hummers', i: 'mm', v: 0.2, line: 1, up: -12, loose: 0.03, who: early(6), notes: ['R52 @80', TUNE.slice(4), 'R4'] },
  ],
};
