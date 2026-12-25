// Short things over the top. Each fits in a breath, uses the tune's own notes, and gets out of the way.
import { REPLY } from './theme.js';

const over = (o) => ({ kind: 'over', meter: 4, once: true, wet: 0.35, ...(o.answer && { key: 'A B C# D E F# G G#' }), ...o });

/** Job done: the first four notes, as neat as a stamp on a form. */
export const goal = over({
  bpm: 104,
  bars: 1,
  dip: 0.35,
  tracks: [
    { i: 'celesta', v: 0.42, notes: '16A4 B4 8D5 2.E5' },
    { i: ['principal', 'octave'], v: 0.24, notes: '16A4 B4 8D5 2.E5' },
    { i: 'flute', v: 0.3, notes: "4r 2.A3+E4+A4" }, // prettier-ignore
    { i: 'pedal', v: 0.4, notes: '4E2 2.A1' },
    { i: 'valve', v: 0.5, hits: 'X---x-----------' },
  ],
});

/** Somewhere you were not meant to look. The last note is not one of ours. */
export const secret = over({
  bpm: 84,
  bars: 2,
  dip: 0.5,
  answer: true,
  room: 'nave',
  wet: 0.8,
  tracks: [
    { i: 'celesta', v: 0.4, loose: 0.01, notes: '16E5 A5 B5 D6 4.E6 16D6 B5 4A5 | R1' },
    { i: 'celeste', v: 0.26, a: 0.3, r: 1.5, notes: '4r 2.E4+A4 | 2E4+A4 2r' },
    { i: 'far', v: 0.3, notes: '4r 4r 2r | @70 2G#5 2r' },
    { i: 'ratchet', v: 0.2, hits: 'x-xx------------ | R1' },
  ],
});

/** Personnel has pressed a button marked CONGRATULATIONS. */
export const promote = over({
  bpm: 112,
  bars: 2,
  dip: 0.7,
  tracks: [
    { i: 'tutti', v: 0.3, wet: 0.4, notes: "8F#4+A4+D5' 16F#4+A4+D5' F#4+A4+D5' 4G4+B4+D5 4F#4+A4+D5' 8r G4+B4+E5' | 1A4+D5+F#5" },
    { i: ['pedal', 'posaune'], v: 0.42, notes: "8D2' 16D2' D2' 4G2 4D2' 8r E2' | 1D2" },
    { i: 'ah', v: 0.24, a: 0.1, notes: 'R1 1A3+D4+F#4' },
    { i: 'bell', v: 0.34, wet: 0.8, notes: 'R1 1A5' },
    { i: 'hammer', v: 0.4, hits: 'X-xxX---X-----x- | X---------------' },
    { i: 'ratchet', v: 0.3, hits: 'R1 | ----xxxxxxx-----' },
    { i: 'rail', v: 0.3, wet: 0.7, hits: 'R1 | X---------------' },
  ],
});

/** Look at that. */
export const reveal = over({
  bpm: 60,
  level: 0.76,
  bars: 2,
  dip: 0.85,
  linger: 1,
  tail: 5,
  room: 'nave',
  wet: 0.8,
  tracks: [
    { i: ['pedal', 'posaune'], v: 0.4, r: 3, notes: '1F1~ | 2F1 2r' },
    { i: 'tutti', v: 0.24, a: 0.6, r: 2.5, notes: '1F3+A3+E4+A4+B4~ | 2F3+A3+E4+A4+B4 2r' },
    { i: 'ah', v: 0.34, a: 0.9, r: 3, notes: '1A3+E4+B4~ | 2A3+E4+B4 2r' },
    { i: 'strings', v: 0.3, a: 1.2, r: 3, notes: '1E5+A5~ | 2E5+A5 2r' },
    { i: 'boom', v: 0.7, hits: 'X--------------- | R1' },
    { i: 'rail', v: 0.2, wet: 1, hits: 'X--------------- | R1' },
  ],
});

/** Wind going out of something. */
export const down = over({
  bpm: 72,
  bars: 1,
  dip: 0.6,
  room: 'nave',
  tracks: [
    { i: 'vox', v: 0.34, notes: '8E4 D4 4B3 2A3' },
    { i: 'piano', v: 0.5, r: 1.4, notes: '8E3 D3 4B2 2A2' },
    { i: 'pedal', v: 0.4, r: 1.2, notes: '2F2 2D2' },
    { i: 'gasp', v: 0.4, hits: '----------o-----' },
  ],
});

/** The tune's last line with every stop out, and even now it ends on a bare fifth. */
export const win = over({
  bpm: 92,
  bars: 2,
  dip: 0.85,
  linger: 0.6,
  tail: 4,
  wet: 0.5,
  tracks: [
    { i: 'tutti', v: 0.34, r: 0.8, notes: '4.F#4+A4+D5 8D4+G4+B4 4D4+G4 4B3+E4 | 1E4+A4' },
    { i: 'bombarde', v: 0.36, r: 0.8, notes: '4.D5 8B4 4G4 4E4 | 1A4' },
    { i: 'ah', v: 0.34, r: 1.4, notes: '4.A3+D4 8B3+D4 4B3+D4 4B3+E4 | 1A3+E4' },
    { i: ['pedal', 'posaune'], v: 0.46, r: 0.9, notes: '4.B1 8G1 4G2 4E2 | 1A1' },
    { i: 'piston', v: 0.7, hits: 'X-----x-x---x--- | X---------------' },
    { i: 'boom', v: 0.5, hits: 'R1 | X---------------' },
    { i: 'rail', v: 0.3, wet: 0.7, hits: 'R1 | X---------------' },
    { i: 'hammer', v: 0.4, hits: '------x-x-xxxxxx | X---------------' },
  ],
});

/** A brass card going into a slot, and the little comb inside it waking up. */
export const card = over({
  bpm: 96,
  bars: 1,
  dip: 0.5,
  tracks: [
    { i: 'ratchet', v: 0.5, hits: 'x-x-xxxx--------' },
    { i: 'celesta', v: 0.3, wet: 0.7, notes: '4r 16r E6 r A5 2E5' },
    { i: 'tick', v: 0.4, hits: '--------x-------' },
  ],
});

/** One phrase each of the voice Caesura heard. Thin, and a long way away, and never transposed. */
export const CARDS = REPLY.map((phrase, i) =>
  over({
    bpm: 58,
    level: 1.45,
    bars: 2,
    dip: 0.8,
    linger: 1.2,
    tail: 5,
    fixed: true,
    answer: true,
    room: 'nave',
    wet: 1,
    tracks: [
      { i: 'far', v: 0.56, dry: 0.7, hp: 260, notes: `2r ${phrase}${i < 7 ? ' 2r' : ''}` },
      { i: 'celeste', v: 0.06, a: 0.8, r: 2, lp: 1800, notes: '1A3+E4~ | 2.A3+E4 4r' },
      { i: 'ratchet', v: 0.16, wet: 0.4, hits: 'x-.-x-.-x-.-x-.- | x-.-x-.-.-------' },
      { i: 'tick', v: 0.1, pan: 0.3, hits: '..-...-..-...-.. | ..-...-.--------' },
    ],
  }),
);
