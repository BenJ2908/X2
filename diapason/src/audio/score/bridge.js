// Precentor Ambry's evening voluntary. Four parts, strict, not a hair out of place, and a fifth on another keyboard that
// fills in what the tune leaves out. He has been working on that part for thirty years. It is very beautiful and it is
// wrong: every one of its thirds is a semitone flat.
import { AMBRY, PHRASES } from './theme.js';

const TUNE = PHRASES.join(' ');
const ALTO = `2.E4 4E4 | 2G4 4G4 4E4 | 2F4 4E4 4E4 | 2E4 2D4 | 2.E4 4G4 | 2A4 4A4 4F#4 | 2.G4 4E4 | 2G#4 2G4 |
  1G4 | 1E4 | 2G4 2F#4 | 2E4 2D4 | 2.C4 4D4 | 1C4 | 1D4 |`;
const TENOR = `2.C4 4B3 | 1C4 | 2.A3 4B3 | 1C4 | 4C4 4D4 4E4 4D4 | 1D4 | 2B3 4D4 4C4 | 1B3 |
  2B3 2D4 | 1C4 | 2E4 2D4 | 2B3 2A3 | 2.A3 4G3 | 1G3 | 2A3 2B3 |`;
const BASS = `2.A2 4G2 | 1C3 | 2D3 4C3 4B2 | 2A2 2F2 | 4A2 4B2 4C3 4G2 | 1D3 | 2E3 4B2 4C3 | 1E2 |
  2G2 2B2 | 2C3 2F2 | 2E2 2B2 | 2E3 4F3 4D3 | 4E3 4D3 4C3 4B2 | 1C3 | 2F2 4G2 4G#2 |`;
/** Round the circle and home again, one step to the bar, like a man going up a staircase he had built himself. */
const TURN = {
  tune: 'R1 | 4.F5 8E5 4D5 4A4 | 2B4 4D5 4G5 | 4.E5 8D5 4C5 4G4 | 2A4 4C5 4F5 | 4.D5 8C5 4B4 4A4 | 2G#4 2B4 | 2.D5 4r |',
  alto: '1C4 | 2D4 2F4 | 2F4 2D4 | 1E4 | 2F4 2C4 | 1F4 | 1E4 | 1E4 |',
  tenor: '1A3 | 1A3 | 1G3 | 2G3 2C4 | 1C4 | 1B3 | 1B3 | 1B3 |',
  bass: '1A2 | 1D3 | 1G2 | 1C3 | 1F2 | 1D3 | 1E3 | 2E3 4D3 4B2 |',
};
const own = AMBRY.map((a, i) => `2r ${a} ${i < 7 ? '2r' : ''}`).join(' ');

export const bridge = {
  kind: 'calm',
  key: 'A B C D E F F# G G#',
  bpm: 69,
  meter: 4,
  bars: 42,
  room: 'nave',
  wet: 0.4,
  tracks: [
    { id: 'tune', i: ['principal', 'open'], v: 0.34, line: 1, show: true, notes: ['@84', TUNE, TURN.tune, 'R18'] },
    { id: 'tune 2', i: ['reed', 'principal'], v: 0.3, line: 1, show: true, notes: ['R24 @84', TUNE, 'R2'] },
    { id: 'alto', i: 'flute', v: 0.32, line: 2, show: true, notes: ['@80', ALTO, '2C4 2D4 |', TURN.alto, ALTO, '1C4 | 1C4 | R1'] },
    { id: 'tenor', i: 'flute', v: 0.32, line: 3, show: true, notes: ['@80', TENOR, '1A3 |', TURN.tenor, TENOR, '1A3 | 1A3 | R1'] },
    { id: 'bass', i: 'pedal', v: 0.42, line: 4, show: true, wet: 0.24, notes: ['@80', BASS, '1A2 |', TURN.bass, BASS, '1A2 | 1A1 | R1'] },
    { id: 'his part', i: 'vox', v: 0.36, line: 5, show: true, wet: 0.5, notes: ['R1 @80', own, 'R7 R1', own, 'R1'] },
  ],
};
