// Work, worry, creeping about, the outside, and the note that gathers before a strike.
import { PHRASES, UNDER } from './theme.js';
import { rows, shift, weave } from './notation.js';

const P = PHRASES;
const low = (text) => shift(text, -12);

// ---- work -------------------------------------------------------------------------------------------------------------
// The Stringworks with its sleeves up. Valves keep the beat, somebody winds something, a celesta goes round like a cog, and
// Dunnock hums the tune under her breath and never notices that she leaves the holes in it. Only A B D E G F#, so that
// nobody tuning a pipe to A has to fight it.
const SHIFT_PLAN = 'A A A E  A E G A  A E G D  G A D E  A F G G  E D A A  A A G G  D D E E';

export const work = {
  kind: 'calm',
  key: 'A B D E F# G',
  bpm: 96,
  meter: 4,
  bars: 32,
  entries: [0, 8],
  wet: 0.22,
  level: 1.2,
  tracks: [
    { id: 'valve', i: 'valve', v: 0.42, hits: 'X---o---x---o--- | X---o---x--xo--- | %2 | %4 | %8 | %16' },
    { id: 'tick', i: 'tick', v: 0.2, pan: 0.4, hits: 'x-..o-..x-..o-.. | % | %2 | %4 | %8 | %16' },
    { id: 'mallet', i: 'tap', v: 0.34, pan: -0.3, hits: '----x-------x--- | % | ----x-------x--o | ----x-------x-o- | %4 | %8 | %16' },
    { id: 'winder', i: 'ratchet', v: 0.24, pan: 0.5, hits: 'R3 | --------o.xxxxx- | %4 | %8 | %16' },
    { id: 'rail', i: 'rail', v: 0.1, pan: -0.6, wet: 0.6, hits: 'R1 | ------o--o------ | R2 | %4 | %8 | %16' },
    {
      id: 'bass',
      i: 'bass',
      v: 0.5,
      line: 2,
      wet: 0.1,
      notes: rows(
        {
          A: '4.A2 8A2 4r 8G2 8E2',
          G: '4.G2 8G2 4r 4D3',
          D: '4.D3 8D3 4r 4A2',
          E: '4.E2 8E2 4r 8B2 8D3',
          F: '4.F#2 8F#2 4r 4D3',
        },
        SHIFT_PLAN,
      ),
    },
    {
      id: 'cog',
      i: 'celesta',
      v: 0.2,
      pan: 0.25,
      wet: 0.4,
      loose: 0.006,
      notes: [
        'R4 @70',
        weave(
          rows({ A: 'A4 B4 D5 E5', G: 'G4 B4 D5 E5', D: 'A4 B4 D5 F#5', E: 'G4 B4 D5 E5', F: 'F#4 A4 D5 E5' }, SHIFT_PLAN.slice(9)),
          ['3 1 0 2 1 3 2 0', '3 1 0 2 1 3 2 1'],
          8,
        ),
      ],
    },
    {
      id: 'chiff',
      i: 'flute',
      v: 0.17,
      pan: -0.25,
      wet: 0.3,
      notes: weave(
        rows({ A: 'E4 A4', G: 'D4 G4', D: 'D4 A4', E: 'D4 G4', F: 'D4 A4' }, SHIFT_PLAN),
        ["r 0' r 1' r 0' r 1'", "r 0' r 1' r 0' 1' r"],
        8,
      ),
    },
    { id: 'dunnock', i: 'mm', v: 0.34, line: 1, wet: 0.3, notes: ['R8 @82', low(P[0]), 'R2', low(P[1]), 'R2', low(P[2]), 'R2', low(P[3]), 'R10'] },
    { id: 'reply', i: 'principal', v: 0.16, wet: 0.4, notes: ['R24 @72', P[4], 'R2', P[7], 'R2'] },
  ],
};

// ---- worry -------------------------------------------------------------------------------------------------------------------
// A heart that misses. The tune is upside down: it falls where it used to reach, and B flat leans on everything.
const DREAD = 'A A F F A A G G D D b b A A E E';
const two = (list) =>
  list
    .split(' ')
    .map((n) => `1${n}~ | 1${n} |`)
    .join(' ');

export const tense = {
  kind: 'tense',
  key: 'A Bb B C D E F G',
  rub: true,
  bpm: 80,
  meter: 4,
  bars: 32,
  entries: [0, 16],
  wet: 0.35,
  level: 1.45,
  tracks: [
    { id: 'heart', i: 'piston', v: 0.5, lp: 900, hits: 'X--o----x------- | X--o------------ | X--o----x------- | R1 | %4 | %8 | %16' },
    {
      id: 'low',
      i: 'strings',
      v: 0.22,
      line: 2,
      a: 1.6,
      r: 1.6,
      notes: two('A2 A2 F2 F2 A2 A2 G2 G2 D2 D2 Bb2 Bb2 A2 A2 E2 E2'),
    },
    {
      id: 'mid',
      i: 'strings',
      v: 0.17,
      line: 3,
      a: 2.6,
      r: 2,
      notes: two('E3 E3 A3 A3 F3 E3 F3 F3 F3 F3 D3 D3 E3 E3 B3 G3'),
    },
    {
      id: 'whisper',
      i: 'oo',
      v: 0.07,
      a: 1.2,
      wet: 0.8,
      notes: 'R3 1E4 | R3 1F4 | R3 1D4 | R3 1C4 | R2 1Bb3 1A3 | R3 1E4 | R2 1F4 1E4 | R2 1D4 1E4 |',
    },
    {
      id: 'upside down',
      i: 'piano',
      v: 0.42,
      line: 1,
      r: 1.1,
      loose: 0.01,
      notes: [
        'R2 @70 2.A3 8G3 8E3 | 2D3 2r | R2 4.E3 8G3 4A3 4Bb3 | 2A3 2r | R4 2.A3 8G3 8E3 | 2C3 2r |',
        'R2 4.D3 8E3 4G3 4A3 | 2G3 2r | R4 2.A4 8G4 8E4 | 2D4 2r | R2 4.E4 8G4 4A4 4Bb4 | 2A4 2r |',
      ],
      short: true,
    },
    {
      id: 'nerves',
      i: 'short',
      v: 0.3,
      heat: 0.3,
      notes: weave(
        rows({ A: 'A2 Bb2 | %', F: 'F2 G2 | %', G: 'G2 A2 | %', D: 'D2 E2 | %', b: 'Bb2 A2 | %', E: 'E2 F2 | %' }, DREAD),
        ["0' 0' r 0' 0' r 1' 0'", "0' 0' r 0' r 0' 1' r"],
        8,
      ),
    },
    { id: 'clock', i: 'tick', v: 0.26, heat: 0.3, pan: 0.5, hits: 'x-.-x-.-x-.-x-.- | % | % | x-.-x-.-------.. | %4 | %8 | %16' },
    {
      id: 'growl',
      i: 'posaune',
      v: 0.2,
      heat: 0.6,
      lp: 700,
      a: 0.8,
      r: 0.6,
      notes: 'R3 2r 2A1 | R3 2r 2F2 | R3 2r 2A1 | R3 2r 2G1 | R3 2r 2D2 | R3 2r 2Bb1 | R3 2r 2A1 | R3 2r 2E2',
    },
    { id: 'wrench', i: 'rail', v: 0.14, wet: 0.9, dry: 0.4, pan: -0.5, hits: 'R3 | ------------o--- | R8 | R3 | ----o--------.-- | R16' },
  ],
};

// ---- creeping about ----------------------------------------------------------------------------------------------------------------
/** Hardly there. One note at a time, a long way apart; the tune again, too slow to notice. */
export const stealth = {
  kind: 'calm',
  bpm: 50,
  meter: 4,
  bars: 32,
  entries: [0, 16],
  room: 'nave',
  wet: 0.7,
  level: 1.3,
  tracks: [
    {
      id: 'touch',
      i: 'piano',
      v: 0.46,
      r: 3,
      loose: 0.03,
      notes: [
        '@54 1A4 | R1 | 2r 2B4 | 1D5 | 1E5 | R3 | 1D5 | 2r 2B4 | 1A4 | 1G4 | 1A4 | R3 |',
        '@48 1A3 | R1 | 2r 2B3 | 1D4 | 1F#4 | R3 | 1E4 | 2r 2D4 | 1B3 | 1A3 | 1B3 | R3 |',
      ],
    },
    // three low notes that you feel more than hear, each fading before the next has started
    {
      id: 'under',
      i: 'pedal',
      v: 0.15,
      a: 3,
      r: 5,
      notes: 'R1 1A1~ | 1A1~ | 2A1 2r | R4 1F1~ | 1F1~ | 2F1 2r | R5 | R1 1D2~ | 1D2~ | 2D2 2r | R4 1E2~ | 1E2~ | 2E2 2r | R5',
    },
    { id: 'air', i: 'oo', v: 0.05, a: 3, r: 4, lp: 900, wet: 1, notes: 'R5 1E4 | 1E4 | R6 1B3 | 1B3 | R5 1A3 | 1A3 | R7 1E4 | 1D4 | R1 |' },
    {
      id: 'breath',
      i: 'breath',
      v: 0.09,
      wet: 0.7,
      hits: 'R6 | --------o------- | R7 | ----o----------- | R6 | --------o------- | R8 | ----.----------- | R1',
    },
    { id: 'glass', i: 'celesta', v: 0.06, wet: 1, notes: 'R7 2r 2E6 | R6 4r 2.A5 | R7 2r 2B5 | R6 | 2r 2A5 | R2' },
    {
      id: 'drip',
      i: 'tick',
      v: 0.08,
      wet: 1,
      pan: 0.6,
      hits: 'R4 | ----------o----- | R7 | --o------------- | R9 | ------o--------- | R7 | ------------.--- | R1',
    },
  ],
};

// ---- outside ---------------------------------------------------------------------------------------------------------------------------------
/** Sound only comes up through your boots, so there is nothing above a few hundred hertz, and all of it is enormous. */
export const suit = {
  kind: 'calm',
  bpm: 42,
  meter: 4,
  bars: 32,
  entries: [0, 16],
  room: 'nave',
  wet: 0.8,
  tracks: [
    {
      id: 'ground',
      i: 'pedal',
      v: 0.42,
      line: 2,
      wet: 0.3,
      a: 1.4,
      r: 3,
      notes: [
        '1A1~ | 1A1~ | 1A1~ | 2.A1 4r | 1F1~ | 1F1 | 1G1~ | 2.G1 4r | 1F#1~ | 1F#1 | 1E1~ | 1E1 | 1F1~ | 1F1 | 1G1~ | 2.G1 4r |',
        '1A1~ | 1A1~ | 1A1~ | 2.A1 4r | 1D2~ | 1D2 | 1B1~ | 2.B1 4r | 1E1~ | 1E1 | 1F1~ | 1F1 | 1G1~ | 1G1 | 1E1~ | 2.E1 4r |',
      ],
    },
    {
      id: 'dark',
      i: 'celeste',
      v: 0.24,
      line: 3,
      lp: 620,
      a: 2.4,
      r: 4,
      notes: [
        'R1 1E3~ | 1E3~ | 2.E3 4r | 1E3~ | 1E3 | 1D3~ | 2.D3 4r | 1D3~ | 1D3 | 1D3~ | 1D3 | 1E3~ | 1E3 | 1D3~ | 2.D3 4r |',
        'R1 1E3~ | 1E3~ | 2.E3 4r | 1F3~ | 1F3 | 1F#3~ | 2.F#3 4r | 1G3~ | 1G3 | 1A3~ | 1A3 | 1B3~ | 1B3 | 1B3~ | 2.B3 4r |',
      ],
    },
    {
      id: 'bodies',
      i: 'strings',
      v: 0.2,
      line: 4,
      lp: 480,
      a: 3,
      r: 4,
      notes: [
        'R1 1B3~ | 1B3~ | 2.B3 4r | 1A3~ | 1A3 | 1B3~ | 2.B3 4r | 1A3~ | 1A3 | 1G3~ | 1G3 | 1A3~ | 1A3 | 1B3~ | 2.B3 4r |',
        'R1 1B3~ | 1B3~ | 2.B3 4r | 1A3~ | 1A3 | 1A3~ | 2.A3 4r | 1B3~ | 1B3 | 1E4~ | 1E4 | 1D4~ | 1D4 | 1D4~ | 2.D4 4r |',
      ],
    },
    {
      id: 'someone',
      i: 'vox',
      v: 0.2,
      line: 1,
      dry: 0,
      wet: 1,
      lp: 1500,
      a: 0.3,
      r: 1.2,
      notes: ['R4 @80', P[0], 'R2', P[2], 'R4', P[4], 'R8', P[5], 'R2', P[7], 'R2'],
    },
    { id: 'plates', i: 'boom', v: 0.3, lp: 260, hits: 'X--------------- | R3 | R2 | --------o------- | R1 | o--------------- | R3 | R4 | %16' },
  ],
};

// ---- the note that gathers ----------------------------------------------------------------------------------------------------------------------
// One A, and then more of it. New ranks come in by themselves every eight bars; G.music.intensity = 0..1 brings in the
// rest, so that whoever writes the strike can lean on it.
const held = (from, note, bars = 32) => `${from ? `R${from}` : ''} ${`1${note}~ | `.repeat(bars - from - 1)}1${note} |`;

export const strike = {
  kind: 'strike',
  bpm: 60,
  meter: 4,
  bars: 32,
  loop: [16, 32],
  room: 'nave',
  wet: 0.6,
  tracks: [
    { id: 'one', i: 'oo', v: 0.2, a: 3, notes: held(0, 'A3') },
    { id: 'floor', i: 'pedal', v: 0.24, a: 3, notes: held(2, 'A1') },
    { id: 'edge', i: 'celeste', v: 0.13, a: 4, notes: held(4, 'A4') },
    { id: 'bow', i: 'strings', v: 0.2, a: 4, notes: held(6, 'A2') },
    { id: 'flat', i: 'principal', v: 0.11, a: 4, cents: -7, notes: held(8, 'A3') },
    { id: 'sharp', i: 'principal', v: 0.11, a: 4, cents: 7, notes: held(8, 'A4') },
    { id: 'fifth', i: 'vox', v: 0.12, a: 5, notes: held(12, 'E4') },
    { id: 'chest', i: 'ah', v: 0.32, a: 5, heat: 0.2, gate: 4, notes: `R2 ${'1A3 | '.repeat(30)}`, legato: 1.1 },
    { id: 'open', i: 'plenum', v: 0.24, a: 2, r: 1, heat: 0.4, gate: 4, notes: '1A2+E3+A3 | '.repeat(32), legato: 1.1 },
    { id: 'brass', i: 'bombarde', v: 0.26, a: 2, r: 1, heat: 0.6, gate: 4, notes: '1A3+E4 | '.repeat(32), legato: 1.1 },
    { id: 'all', i: 'tutti', v: 0.34, a: 2, r: 1, heat: 0.8, gate: 4, notes: '1A3+E4+A4+B4 | '.repeat(32), legato: 1.1 },
    { id: 'depth', i: 'posaune', v: 0.36, a: 2, r: 1, heat: 0.7, gate: 4, notes: '1A1+E2 | '.repeat(32), legato: 1.1 },
    {
      id: 'heart',
      i: 'boom',
      v: 0.4,
      hits: 'X--------------- | R7 | X--------------- | R3 | X--------------- | R3 | X--------------- | R1 | % | % | % | % | % | % | % |',
      short: true,
    },
    { id: 'faster', i: 'boom', v: 0.34, heat: 0.5, hits: '--------x------- | '.repeat(32) },
    { id: 'wheel', i: 'ratchet', v: 0.14, heat: 0.3, wet: 0.8, hits: '.-.-.-.-.-.-.-.- | '.repeat(32) },
  ],
};
