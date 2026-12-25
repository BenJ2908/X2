// The loud ones. Full organ over the station's own machinery.
import { AMBRY, BROAD } from './theme.js';
import { rows, weave } from './notation.js';

// ---- a fight -----------------------------------------------------------------------------------------------------------
// Sixteenths in threes and twos against a pedal that never lands where you expect. The tune is on top in long notes, but only
// when things are really hot (see LAYERS in deck.js), and at the end of each of its lines everything stops dead for a bar
// and the hammers fill the hole. Three stretches of sixteen bars; the third has no tune and climbs.
//
//   layer 0  pedal, stabs, pistons, and the hammers in the holes
//   layer 1  the sixteenths, spiccato strings on the pedal's line, a back beat
//   layer 2  reeds and voices with the tune, bells of rail, everything
const PEDAL = {
  A: '8.A1 A1 A1 A1 8B1 D2',
  F: '8.F2 F2 F2 F2 8E2 D2',
  G: '8.G2 G2 G2 G2 8F#2 E2',
  E: '8.E2 E2 E2 E2 8B1 D2',
  g: '8.G1 G1 G1 G1 8A1 B1',
  D: '8.F#2 F#2 F#2 F#2 8E2 D2',
  d: '8.D2 D2 D2 D2 8F#2 A2',
  b: '8.B1 B1 B1 B1 8D2 F#2',
  e: '8.E2 E2 E2 E2 8B1 E2',
  a: '8.A1 A1 A1 A1 8G2 F#2',
  1: '8F#2 F#2 E2 E2 D2 D2 B1 D2',
  2: '8F2 F2 E2 E2 D2 E2 F2 E2',
  3: '8G2 G2 F#2 F#2 E2 E2 D2 B1',
};
const RIFF = rows(
  PEDAL,
  `A A F .  G E A .  A g D .  E G e .
   G b D 1  E D F 2  D d G 3  b E A .
   A A F F  G G d d  E F G a  e e e e`,
);
const STABS = weave(
  rows(
    {
      A: 'A3+E4+A4',
      F: 'A3+E4+F4',
      G: 'B3+D4+G4',
      E: 'B3+D4+E4',
      g: 'A3+D4+G4',
      D: 'A3+D4+F#4',
      d: 'A3+D4+F#4',
      b: 'B3+D4+F#4',
      e: 'B3+E4+F#4',
      r: 'r',
    },
    `A A F r  G E A r  A g D r  E G e r
     G b D r  E D F r  D d G r  b E A r
     A A F F  G G d d  E F G A  e e e e`,
  ),
  ["r r r 0' r r 0' r r r r 0' r r 0' r", "r r r 0' r r 0' r r r r 0' r 0' r 0'"],
);
const FALLING = ['4 2 1 4 2 1 4 1 3 2 1 3 2 1 3 0', '4 2 1 4 2 1 4 1 3 2 0 3 2 0 3 1'];
const TOCCATA = [
  weave(
    `E4 A4 B4 D5 E5 | E4 A4 B4 E5 A5 | F4 A4 B4 E5 A5 | r | D4 G4 B4 D5 G5 | E4 G4 B4 D5 E5 | E4 A4 B4 E5 A5 | r |
     E4 A4 B4 D5 E5 | D4 G4 A4 D5 G5 | F#4 A4 D5 E5 F#5 | r | E4 G4 B4 D5 E5 | D4 G4 B4 D5 G5 | E4 F#4 B4 E5 F#5 | r |
     D4 G4 B4 D5 G5 | D4 F#4 B4 D5 F#5 | D4 F#4 A4 D5 A5 | r | E4 G4 B4 E5 G5 | F#4 A4 D5 F#5 A5 | F4 A4 D5 G5 A5 | r |
     F#4 A4 D5 F#5 A5 | F#4 A4 B4 D5 F#5 | G4 B4 D5 E5 G5 | r | F#4 A4 B4 D5 F#5 | E4 G4 B4 D5 E5 | E4 A4 B4 E5 A5 | r`,
    FALLING,
  ),
  '|',
  weave(
    `A3 B3 D4 E4 A4 | A3 B3 D4 E4 B4 | A3 B3 E4 F4 A4 | A3 B3 E4 F4 B4 | B3 D4 E4 G4 B4 | B3 D4 E4 G4 D5 | D4 E4 F#4 A4 D5 | D4 E4 F#4 A4 E5 |
     E4 G4 A4 B4 E5 | F4 A4 B4 D5 F5 | G4 A4 B4 E5 G5 | A4 B4 D5 E5 A5`,
    ['0 1 2 0 1 2 3 1 2 3 1 2 3 4 3 2', '0 1 2 0 1 2 3 1 4 3 2 4 3 2 4 1'],
  ),
  '|',
  weave('E4 B4 D5 E5 B5 | E4 A4 D5 E5 A5 | E4 G4 B4 D5 B5 | E4 F#4 B4 D5 F#5', [
    '4 3 4 2 4 3 4 1 4 3 4 2 4 3 4 0',
    '4 3 2 4 3 2 4 1 4 3 2 4 3 2 4 0',
  ]),
];
/** Where the tune leaves off and the machine answers instead. */
const HOLES = [3, 7, 11, 15, 19, 23, 27, 31];
const inHoles = (a, b, rest = 'R3') => `${rest} | ${a} | ${rest} | ${b} | `.repeat(4) + 'R16';

export const fight = {
  kind: 'fight',
  bpm: 140,
  meter: 4,
  bars: 48,
  entries: [0, 16, 32],
  wet: 0.2,
  cues: HOLES.map((b) => [b, 0, 'hole']),
  tracks: [
    { id: 'pedal', i: 'pedal', v: 0.62, line: 2, legato: 0.86, wet: 0.08, notes: RIFF },
    { id: 'stabs', i: ['principal', 'octave'], v: 0.36, wet: 0.24, notes: STABS },
    {
      id: 'pistons',
      i: 'piston',
      v: 0.62,
      wet: 0.05,
      hits: `${'X--x--x--x--X-x- | X--x--x--x--X-x- | X--x--x--x--X-xo | X------------xXx | '.repeat(8)} ${'X--x--x--x--X-x- | %3 | '.repeat(4)}`,
    },
    {
      id: 'valves',
      i: 'ratchet',
      v: 0.24,
      pan: 0.45,
      hits: `${'--x---x---x---x- | % | % | R1 | '.repeat(8)} ${'--x---x---x---x- | % | % | % | '.repeat(4)}`,
    },
    { id: 'holes', i: 'hammer', v: 0.52, wet: 0.3, hits: inHoles('X--X--X-X--X--X-', 'X--X--X-X-XX-XXX') },
    { id: 'shut', i: 'shutter', v: 0.34, wet: 0.3, pan: -0.4, hits: inHoles('--o--x---x-o-x-x', '--o--x---x--x---') },
    { id: 'clank', i: 'rail', v: 0.3, wet: 0.5, pan: 0.3, hits: inHoles('X-------x-------', 'X---------------') },

    { id: 'hands', i: 'plenum', v: 0.38, layer: 1, wet: 0.18, legato: 0.92, r: 0.09, notes: TOCCATA },
    { id: 'spiccato', i: 'short', v: 0.36, layer: 1, up: 12, wet: 0.14, notes: RIFF },
    {
      id: 'back beat',
      i: 'hammer',
      v: 0.44,
      layer: 1,
      wet: 0.12,
      hits: [
        '----X-------X--- | ----X-------X-o- | ----X-------X--- | R1 | '.repeat(8),
        '----X-------X--- | ----X--o----X-o- | ----X-------X--- | ----X--o-o--X-xx | '.repeat(4),
      ],
    },
    {
      id: 'wheels',
      i: 'tick',
      v: 0.26,
      layer: 1,
      pan: -0.4,
      hits: `${'x.o.x.o.x.o.x.oo | % | % | x-x-x-x-xxxxxxxx | '.repeat(8)} ${'x.o.x.o.x.o.x.oo | %3 | '.repeat(4)}`,
    },

    {
      id: 'tune',
      i: 'bombarde',
      v: 0.62,
      line: 1,
      layer: 2,
      gate: 16,
      wet: 0.28,
      notes: [BROAD, 'R8', '1E5 | 1F5 | 1G5 | 1A5 | 2.B5 4A5 | 2.A5 4G5 | 2G5 2F#5 | R1'],
    },
    {
      id: 'voices',
      i: 'ah',
      v: 0.28,
      layer: 2,
      gate: 16,
      wet: 0.4,
      notes: [
        '1A3+E4 | 1A3+E4 | 1A3+E4 | R1 | 1B3+D4 | 1B3+E4 | 1A3+E4 | R1 | 1A3+E4 | 1A3+D4 | 1A3+D4 | R1 | 1B3+E4 | 1B3+D4 | 1B3+E4 | R1 |',
        '1B3+D4 | 1B3+D4 | 1A3+D4 | R1 | 1B3+E4 | 1A3+D4 | 1A3+D4 | R1 | 1A3+D4 | 1A3+D4 | 1B3+D4 | R1 | 1B3+D4 | 1B3+E4 | 1A3+E4 | R1 |',
        '1A3+E4 | 1A3+E4 | 1A3+E4 | 1A3+E4 | 1B3+D4 | 1B3+D4 | 1A3+D4 | 1A3+D4 |',
        '1B3+E4 | 1A3+F4 | 1B3+G4 | 1D4+A4 | 1E4+B4 | 1D4+A4 | 1D4+G4 | 1B3+F#4 |',
      ],
    },
    { id: 'brass', i: 'posaune', v: 0.42, line: 2, layer: 2, legato: 0.8, wet: 0.12, notes: RIFF },
    {
      id: 'rails',
      i: 'rail',
      v: 0.26,
      layer: 2,
      wet: 0.5,
      pan: -0.3,
      hits: `${'X--------------- | R1 | --------x------- | R1 | '.repeat(8)} ${'X--------------- | R3 | '.repeat(4)}`,
    },
    { id: 'depth', i: 'boom', v: 0.4, layer: 2, hits: `${'X--------------- | R3 | '.repeat(8)} ${'X--------------- | R3 | '.repeat(4)}` },
    {
      id: 'winding',
      i: 'wind',
      v: 0.3,
      late: 0.143,
      hits: 'R14 | ------------X--- | R15 | R1 | ------------X--- | R14 | ------------X--- | R1',
      short: true,
    },
  ],
};

// ---- the Grand -----------------------------------------------------------------------------------------------------------
// The Precentor's organ has got up and is walking, so everything is in threes with a tread of two. The tune is in the reeds,
// and in its holes he plays his own wrong answer, louder each time. Tracks marked `lung` are the instrument itself: when its
// chests stand open it cannot play, and there is only the walking (Music listens for the 'boss' event).
const SWUNG = {
  A: '4tA1 8tA1 4tA1 8tE2 4tA1 8tG1 4tA1 8tB1',
  F: '4tF1 8tF1 4tF1 8tC2 4tF1 8tE1 4tF1 8tG1',
  G: '4tG1 8tG1 4tG1 8tD2 4tG1 8tF1 4tG1 8tB1',
  C: '4tC2 8tC2 4tC2 8tG2 4tC2 8tB1 4tC2 8tD2',
  D: '4tD2 8tD2 4tD2 8tA2 4tD2 8tC2 4tD2 8tF#2',
  d: '4tD2 8tD2 4tD2 8tA2 4tD2 8tC2 4tD2 8tF2',
  E: '4tE2 8tE2 4tE2 8tB2 4tE2 8tD2 4tE2 8tG1',
  b: '4tB1 8tB1 4tB1 8tF#2 4tB1 8tA1 4tB1 8tD2',
};
const HANDS = {
  A: 'E4 A4 C5 E5 A5',
  F: 'F4 A4 C5 F5 A5',
  G: 'D4 G4 B4 D5 G5',
  C: 'E4 G4 C5 E5 G5',
  D: 'F#4 A4 D5 F#5 A5',
  d: 'F4 A4 D5 F5 A5',
  E: 'E4 G4 B4 E5 G5',
  b: 'D4 F#4 B4 D5 F#5',
};
const WALK = 'A A F G  A A D E  A A F C  b D E E';
const SUNG = 'A G F C  d C F d  A G D D  C G E E  d E A F  C D E F  A G C E  d E A F';
const CHASE = 'A A E E  A A F F  D D E E  F G E E';
const VOICED = { A: '1A3+C4+E4', F: '1A3+C4+F4', G: '1B3+D4+G4', C: '1C4+E4+G4', D: '1A3+D4+F#4', d: '1A3+D4+F4', E: '1B3+E4+G4', b: '1B3+D4+F#4' };
/** The same notes held twice as long. */
const twice = (text) => text.replace(/(^|\s)(\d+)(?=[A-G])/g, (_, a, n) => `${a}${n / 2}`);

export const boss = {
  kind: 'fight',
  key: 'A B C D E F F# G',
  bpm: 132,
  meter: 4,
  bars: 64,
  level: 1.18,
  phases: [0.3, 0.62, 1], // heat for each of its three movements
  wet: 0.24,
  cues: [19, 23, 27, 31, 35, 39, 43, 47].map((b) => [b, 0, 'hole']),
  tracks: [
    { id: 'tread', lung: true, i: 'pedal', v: 0.6, line: 2, legato: 0.8, wet: 0.08, notes: `${rows(SWUNG, WALK)} | ${rows(SWUNG, SUNG)} | R16` },
    {
      id: 'pedals',
      i: ['pedal', 'posaune'],
      v: 0.56,
      lung: true,
      wet: 0.14,
      notes: 'R48 | 1A1~ | 2.A1 8B1 8D2 | 1E2~ | 1E2 | 1A1~ | 2.A1 8B1 8D2 | 1F2~ | 1F2 | 1D2~ | 1D2 | 1E2~ | 1E2 | 1F2 | 1G2 | 1E2~ | 1E2',
    },
    { id: 'feet', i: 'piston', v: 0.66, wet: 0.06, grid: 1 / 3, hits: 'X-----x---x- | X-----x---xx | '.repeat(32) },
    { id: 'weight', i: 'boom', v: 0.42, grid: 1 / 3, hits: 'X-----x----- | '.repeat(64) },
    { id: 'pawls', i: 'ratchet', v: 0.22, pan: 0.4, grid: 1 / 3, hits: '--o--x--o--x | '.repeat(64) },
    {
      id: 'hands',
      i: 'plenum',
      v: 0.36,
      lung: true,
      wet: 0.2,
      legato: 0.94,
      r: 0.1,
      notes: [
        weave(rows(HANDS, WALK), ['4 3 2 1 2 3 4 3 2 0 1 2', '4 2 1 3 2 1 4 2 1 3 1 0'], '8t'),
        '|',
        weave(rows(HANDS, SUNG), ['4 2 1 3 2 1 4 2 0 3 2 0', '4 2 1 3 2 1 4 2 1 3 1 0'], '8t'),
        '|',
        weave(rows(HANDS, CHASE), ['0 1 2 1 2 3 2 3 4 3 2 1', '4 3 2 3 2 1 2 1 0 1 2 3'], '8t'),
      ],
    },
    {
      id: 'knocks',
      i: 'hammer',
      v: 0.46,
      layer: 1,
      wet: 0.16,
      grid: 1 / 3,
      hits: '---X-----X-- | ---X-----X-x | ---X-----X-- | ---X--x--X-x | '.repeat(16),
    },
    {
      id: 'saws',
      lung: true,
      i: 'short',
      v: 0.32,
      layer: 1,
      up: 12,
      wet: 0.14,
      notes: `${rows(SWUNG, WALK)} | ${rows(SWUNG, SUNG)} | ${rows(SWUNG, CHASE)}`,
    },
    {
      id: 'tune',
      i: 'bombarde',
      v: 0.6,
      line: 1,
      layer: 1,
      gate: 16,
      lung: true,
      wet: 0.3,
      notes: [
        'R16',
        BROAD,
        'R2 4A4 B4 D5 E5 | 2G5 2r | 4B4 D5 E5 F#5 | 2A5 2r | 4D5 E5 F5 A5 | 2B5 2r | 1A5 | 1B5 | 2E5 2F#5 | 2G5 2B5 | 1A5 | 1G5 | R2',
      ],
    },
    {
      id: 'after',
      i: 'reed',
      v: 0.4,
      layer: 1,
      gate: 16,
      lung: true,
      wet: 0.3,
      notes: 'R50 2r 4E5 F#5 | 4A5 B5 2r | 2r 4F#5 A5 | 4B5 A5 2r | 2r 4A5 B5 | 4D5 E5 2r | R8',
    },
    {
      id: 'his answer',
      i: 'tutti',
      v: 0.42,
      layer: 2,
      gate: 16,
      lung: true,
      wet: 0.36,
      notes: ['R19', AMBRY.map((a, i) => `${twice(a)} | ${i < 7 ? 'R2' : 'R14'}`)],
    },
    {
      id: 'voices',
      i: 'ah',
      v: 0.26,
      layer: 2,
      lung: true,
      wet: 0.4,
      notes: `${rows(VOICED, WALK)} | ${rows(VOICED, SUNG)} | ${rows(VOICED, CHASE)}`,
    },
    { id: 'rails', i: 'rail', v: 0.26, layer: 2, wet: 0.5, pan: -0.3, hits: 'X--------------- | R3 | '.repeat(16) },
    { id: 'winding', i: 'wind', v: 0.3, late: 0.273, hits: 'R14 | ------------X--- | R31 | ------------X--- | R15 | ------------X--- | R1' },
  ],
};
