// Three ways to finish. Turn the key, and there is only the hum. Jam the yoke, and nine thousand people sing whatever they
// like. Turn it round, and somebody answers.
import { REPLY, PHRASES, THEME } from './theme.js';
import { rows, weave } from './notation.js';

const P = PHRASES;
/** Bars a to b of a written part (a part with a bar line after every bar). */
const cut = (part, a, b) => `${part.split('|').slice(a, b).join('|')} |`;

// ---- 1. the key ---------------------------------------------------------------------------------------------------------
export const end_strike = {
  kind: 'end',
  bpm: 60,
  meter: 4,
  bars: 24,
  room: 'nave',
  wet: 0.25,
  tracks: [{ id: 'hum', i: 'hum', v: 0.5, a: 4, r: 5, legato: 1.03, notes: `${'1A1~ | '.repeat(23)}1A1` }],
};

// ---- 2. the yoke ----------------------------------------------------------------------------------------------------------
// The tune in D, where it turns out to be a perfectly good walking song. They stamp on one and three, and in the holes, where
// everybody has always left a polite silence, they clap.
const GLAD = 'D A G D  D D E G  G D E G  b A GA D';
const STEP = {
  D: '4D3 A2 D3 A2',
  A: '4A2 E2 A2 E2',
  G: '4G2 D3 G2 D3',
  E: '4E2 B2 E2 B2',
  b: '4B2 F#2 B2 F#2',
  GA: '4G2 D3 A2 E2',
};
const VAMP = {
  D: "8r A3+D4+F#4' r A3+D4+F#4' r A3+D4+F#4' r A3+D4+F#4'",
  A: "8r A3+D4+E4' r A3+D4+E4' r A3+E4' r A3+E4'",
  G: "8r B3+D4+G4' r B3+D4+G4' r B3+D4+G4' r B3+D4+G4'",
  E: "8r B3+E4+G4' r B3+E4+G4' r B3+D4+G4' r B3+D4+G4'",
  b: "8r B3+D4+F#4' r B3+D4+F#4' r B3+D4+F#4' r B3+D4+F#4'",
  GA: "8r B3+D4+G4' r B3+D4+G4' r A3+D4+E4' r A3+E4'",
};
const DRONE = { D: '1A4+D5', A: '1A4+E5', G: '1G4+D5', E: '1G4+E5', b: '1F#4+D5', GA: '2G4+D5 2A4+E5' };
const LAST = 'b A GA D  b A GA D';

export const end_mute = {
  kind: 'end',
  key: 'D E F# G A B',
  bpm: 92,
  meter: 4,
  bars: 44,
  loop: [2, 44],
  wet: 0.3,
  tracks: [
    {
      id: 'everybody',
      i: 'crowd',
      v: 0.62,
      line: 1,
      loose: 0.02,
      legato: 0.97,
      notes: ['R2 @86', THEME, '@95', THEME, P[6], P[7], P[6], P[7], 'R2'],
    },
    { id: 'feet', i: 'stomp', v: 0.5, loose: 0.012, hits: `${'X-------X------- | '.repeat(42)} X-------X---X--- | X---------------` },
    { id: 'more feet', i: 'stomp', v: 0.34, note: 57, late: 0.03, loose: 0.03, pan: 0.5, hits: `R2 | ${'x-------x------- | '.repeat(42)}` },
    { id: 'hands', i: 'clap', v: 0.5, loose: 0.012, hits: `R2 | ${'R1 | --------X-X-X--- | '.repeat(20)} R1 | X---------------` },
    { id: 'more hands', i: 'clap', v: 0.32, note: 63, late: 0.025, loose: 0.03, pan: -0.5, hits: `R2 | ${'R1 | --------x-x-x--- | '.repeat(20)} R2` },
    // Mother Pell's lot turn up for the second verse with the piano on a trolley
    { id: 'squeeze', i: 'concertina', v: 0.24, loose: 0.02, pan: -0.3, notes: ['R18', rows(DRONE, `${GLAD} ${LAST}`), '| R1 | 4A4+D5+F#5 4r 2r |'] },
    {
      id: 'piano',
      i: 'pub',
      v: 0.3,
      loose: 0.014,
      pan: 0.3,
      notes: ['R18', rows(VAMP, `${GLAD} ${LAST}`), "| 4A4+D5+F#5' G4+B4+E5' A4+D5+F#5' 8A4' B4' | 4A3+D4+F#4+D5 4r 2r |"],
    },
    { id: 'bass', i: 'bass', v: 0.62, line: 2, loose: 0.01, notes: ['R18', rows(STEP, `${GLAD} ${LAST}`), '| 4D3 G2 D3 A2 | 4D2 4r 2r |'] },
    { id: 'tin', i: 'tap', v: 0.26, loose: 0.02, pan: 0.5, hits: `R18 | ${'--x---x---x---x- | '.repeat(24)} ----x---x-x-x--- | R1` },
  ],
};

// ---- 3. turned round ----------------------------------------------------------------------------------------------------------
/** What goes under the tune when it is not alone. No thirds of A here either: those belong to the other voice. */
const BASS = `1A2 | 2G#2 2E2 | 2F#2 2E2 | 1A2 | 2A2 2C#3 | 2.D3 4C#3 | 2B2 4B2 4C#3 | 2E3 2E2 |
  2D3 2G2 | 1A2 | 2B2 2D3 | 1G2 | 1F#2 | 1E2 | 2D2 4B1 4E2 | 1A1 |`;
const TENOR = `1E3 | 1E3 | 2D3 2E3 | 1E3 | 1E3 | 1F#3 | 2E3 4F#3 4E3 | 1G#3 |
  1D3 | 1A3 | 2G3 2F#3 | 1D3 | 1D3 | 1B2 | 1D3 | 1E3 |`;
const ALTO = `1A3 | 1B3 | 2D4 4A3 4B3 | 1A3 | 1A3 | 1A3 | 2B3 4D4 4E4 | 1B3 |
  2A3 2B3 | 1E4 | 2B3 2A3 | 1D4 | 1A3 | 1B3 | 2F#3 4G3 4G#3 | 1A3 |`;
/** The other voice when both sing together. A third above, and through every hole. */
const SECOND = `2.C#5 8D5 8F#5 | 2G#5 4G#5 8A5 8G#5 | 4.F#5 8D5 4C#5 4B4 | 2C#5 4C#5 8D5 8F#5 |
  2.E5 8D5 8F#5 | 2A5 4A5 8B5 8A5 | 4.G#5 8F#5 4D5 4C#5 | 2D5 4D5 8E5 8G#5 |
  4F#5 4F#5 8G5 8F#5 4D5 | 2C#5 4C#5 8E5 8F#5 | 4G5 4G5 8A5 8G5 4A5 | 2B5 4B5 8A5 8F#5 |
  2.E5 8D5 8F#5 | 2G#5 4G#5 8B5 8A5 | 4.F#5 8D5 4E5 4D5 | 2C#5 4C#5 8D5 8F#5 |`;
/** Answers in the holes: from the third beat of each phrase's second bar into the first of the next. */
const holes = (from) => REPLY.slice(from).map((a, i) => (i + from < 7 ? `2r ${a} 2r` : `2r ${a}`)); // prettier-ignore
/** Broken chords for celesta and piano, two chords to a bar. */
const LIGHT = weave(
  `A3 E4 A4 C#5 E5 | % | G#3 E4 B4 E5 G#5 | % | F#3 D4 A4 D5 F#5 | E3 B3 E4 A4 B4 | A3 E4 A4 C#5 E5 | % |
   A3 E4 A4 C#5 E5 | C#4 E4 A4 C#5 E5 | D4 F#4 A4 D5 F#5 | % | B3 E4 G#4 B4 E5 | B3 F#4 A4 B4 E5 | B3 D4 G#4 B4 E5 | % |
   A3 D4 F#4 A4 D5 | B3 D4 G4 B4 D5 | A3 E4 A4 C#5 E5 | % | B3 E4 G4 B4 E5 | A3 D4 F#4 A4 D5 | B3 D4 G4 B4 D5 | % |
   A3 D4 F#4 A4 E5 | A3 D4 F#4 A4 D5 | B3 E4 G#4 B4 E5 | % | A3 D4 F#4 A4 D5 | B3 D4 E4 B4 D5 | A3 E4 A4 C#5 E5 | %`,
  ['0 1 2 3 4 3 2 1', '2 3 4 3 2 3 2 1'],
  16,
  2,
);

// bars   0  the hum by itself
//        2  the first line, and its silence        4  the second, and its silence, and a whole bar more
//        7  somebody
//        9  lines three to eight, each one answered, and the building warming up round them
//       21  a breath in
//       25  both together, everybody
//       41  the end, for a long time
//       49  and afterwards, for as long as you like
export const end_listen = {
  kind: 'end',
  answer: true,
  key: 'A B C# D E F# G G#',
  tempo: [
    [0, 52],
    [7, 48],
    [9, 54],
    [21, 56],
    [25, 58, 'glide'],
    [39, 58],
    [41, 46, 'glide'],
    [47, 40, 'glide'],
    [49, 56],
  ],
  meter: 4,
  bars: 77,
  loop: [49, 77],
  room: 'nave',
  wet: 0.7,
  cues: [
    [7, 0, 'answer'],
    [25, 0, 'together'],
    [41, 0, 'coda'],
  ],
  tracks: [
    {
      id: 'hum',
      i: 'hum',
      v: 0.34,
      a: 3,
      r: 1.2,
      notes: '1A1~ | 1A1~ | 1A1~ | 1A1~ | 1A1~ | 2A1 2r | R43 1A1~ | '.concat('1A1~ | '.repeat(26), '1A1'),
    },
    { id: 'tune', i: 'open', v: 0.62, line: 1, wet: 0.8, notes: ['R2 @78', P[0], P[1], 'R3 @82', P.slice(2), 'R28 @66', THEME, 'R12'] },
    {
      id: 'somebody',
      i: 'far',
      v: 0.62,
      line: 6,
      wet: 1,
      r: 0.5,
      notes: [
        'R7 @82 2.C#5 8D5 8F#5 | 2E5 2r | R1 @84',
        holes(2),
        '| R3 @100',
        SECOND,
        '2E5 2C#5 | @84 1F#5 | 1E5 | 2.D5 4F#5 | 2G#5 4F#5 4D5 | @76 1C#5~ | 1C#5~ | 1C#5 |',
        'R1 @70',
        holes(0),
        'R11',
      ],
    },

    // warming up
    {
      id: 'pad low',
      i: 'celeste',
      v: 0.2,
      line: 3,
      a: 0.5,
      r: 1.2,
      notes: [
        'R9 @60',
        cut(TENOR, 4, 16),
        '@90 1E3 | 1F#3 | 1G#3 | 2E3 2r | R16 R8 @64',
        TENOR,
        '1E3~ | 1E3 | 1F#3~ | 1F#3 | 1E3~ | 1E3 | 1E3~ | 1E3 | 1F#3~ | 1F#3 | 1E3~ | 1E3 |',
      ],
    },
    {
      id: 'pad high',
      i: 'celeste',
      v: 0.2,
      line: 4,
      a: 0.7,
      r: 1.4,
      notes: [
        'R9 @60',
        cut(ALTO, 4, 16),
        '@90 1A3 | 1A3 | 1B3 | 2B3 2r | R16 R8 @64',
        ALTO,
        '1A3~ | 1A3 | 1A3~ | 1A3 | 1A3~ | 1A3 | 1B3~ | 1B3 | 1A3~ | 1A3 | 1A3~ | 1A3 |',
      ],
    },
    {
      id: 'pedal',
      i: 'pedal',
      v: 0.44,
      line: 2,
      wet: 0.3,
      notes: ['R11 @62', cut(BASS, 6, 16), '@90 1A1 | 1A1 | 1A1 | 2E2 2r | @100', BASS, 'R8 @60', BASS, 'R12'],
    },
    {
      id: 'celli',
      i: 'strings',
      v: 0.3,
      a: 0.4,
      r: 1,
      notes: ['R13 @70', cut(TENOR, 8, 16), '@84 1A2+E3 | @92 1A2+F#3 | @100 1A2+G#3 | 2E3+B3 2r | R52'],
    },
    {
      id: 'violins',
      i: 'strings',
      v: 0.3,
      a: 0.6,
      r: 1,
      notes: ['R15 @60', cut(ALTO, 10, 16), '@84 1A3+E4 | @92 1A3+F#4 | @100 1B3+E4 | 2B3+E4+A4 2r | R52'],
    },
    {
      id: 'breath',
      i: 'oo',
      v: 0.2,
      a: 1,
      r: 2,
      notes: ['R17 @70 1A3+D4 | 1B3+E4 | 1A3+D4 | 1A3+E4 | @85 1A3+E4 | @92 1D4+F#4 | @100 1E4+B4 | 2E4+B4 2r | R52'],
    },
    {
      id: 'glints',
      i: 'celesta',
      v: 0.12,
      wet: 0.9,
      notes: [
        'R19 @60',
        cut(LIGHT, 14, 16),
        '@70',
        cut(LIGHT, 0, 1),
        '@80 16A3 D4 A4 D5 F#5 D5 A4 F#4 A4 D5 F#5 A5 F#5 D5 A4 D5 | @95 16B3 E4 B4 E5 G#5 E5 B4 G#4 B4 E5 G#5 B5 G#5 E5 B4 E5 | R1 | R52',
      ],
    },
    { id: 'breath in', i: 'swell', v: 0.34, wet: 0.6, hits: 'R24 | ------X--------- | R52' },

    // both of them
    {
      id: 'organ tune',
      i: ['tutti', 'principal'],
      v: 0.44,
      line: 1,
      wet: 0.5,
      notes: ['R25 @92', THEME, '@84 R1 1D5 | @74 1A4 | @66 2.B4 4D5 | @58 1B4 | @50 1A4 | R30'],
    },
    {
      id: 'sung tune',
      i: 'ah',
      v: 0.5,
      line: 1,
      wet: 0.7,
      a: 0.05,
      notes: ['R25 @96', THEME, '@90 R1 1D5 | @84 1A4 | @76 2.B4 4D5 | @68 1B4 | @62 1A4~ | 1A4 | R29'],
    },
    {
      id: 'sung answer',
      i: ['ah', 'strings'],
      v: 0.5,
      line: 6,
      wet: 0.7,
      a: 0.05,
      notes: ['R25', SECOND, '2E5 2C#5 | @76 1F#5 | @72 1E5 | @66 2.D5 4F#5 | @62 2G#5 4F#5 4D5 | @58 1C#5~ | 1C#5 | R29'],
    },
    {
      id: 'reed answer',
      i: 'vox',
      v: 0.44,
      line: 6,
      wet: 0.6,
      notes: ['R25', SECOND, '2E5 2C#5 | @74 1F#5 | @66 1E5 | @58 2.D5 4F#5 | @50 2G#5 4F#5 4D5 | 1C#5 | R30'],
    },
    {
      id: 'chest',
      i: ['plenum', 'strings'],
      v: 0.26,
      line: 3,
      wet: 0.4,
      notes: ['R25', TENOR, '@80 1E3 | @72 1D3 | @64 1E3 | @58 1F#3 | @52 1E3 | @46 1E3 | R30'],
    },
    {
      id: 'chest 2',
      i: ['plenum', 'strings'],
      v: 0.26,
      line: 4,
      wet: 0.4,
      notes: ['R25', ALTO, '@80 1A3 | @72 1A3 | @64 1A3 | @58 1A3 | @52 1G#3 | @46 1A3 | R30'],
    },
    {
      id: 'floor',
      i: ['pedal', 'posaune'],
      v: 0.42,
      line: 2,
      wet: 0.2,
      notes: ['R25', BASS, '@84 1A1 | @76 1D2 | @70 1C#2 | @64 1B1 | @58 1E2 | @52 1A1~ | 1A1 | R29'],
    },
    { id: 'light', i: 'celesta', v: 0.2, up: 12, wet: 0.8, notes: ['R25', LIGHT, '| R1 | R7 | R28'] },
    {
      id: 'strike',
      i: 'boom',
      v: 0.5,
      wet: 0.8,
      hits: 'R25 | X--------------- | R7 | X--------------- | R7 | o--------------- | R4 | o--------------- | R30',
    },
    { id: 'rails', i: 'bell', v: 0.24, wet: 1, notes: ['R25 1A4 | R7 1A4 | R7 1A4 | R4 1A4 | R30'] },

    // afterwards
    { id: 'keys', i: 'piano', v: 0.3, r: 1.2, loose: 0.012, wet: 0.5, notes: ['R49 @56', after(LIGHT), '| R12'] },
  ],
};
/** The arpeggios again, at half the speed, for afterwards. */
function after(text) {
  return text
    .split('|')
    .map((bar) => {
      const n = bar.replace(/16/g, '').trim().split(/\s+/);
      return `8${n.slice(0, 4).join(' ')} ${n.slice(8, 12).join(' ')}`;
    })
    .join(' | ');
}
