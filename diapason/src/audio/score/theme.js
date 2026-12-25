// The Morning Note, and what has always been missing from it.
//
// Sixteen bars in A, eight short phrases, and after every phrase two beats of nothing. The tune never touches a third of
// any kind: not C, not C sharp. In every state of the game its last chord is a bare fifth, and the bar it ends on is half
// empty. Eight tone cards hold eight phrases that fit those eight holes, each one starting a third above the note the tune
// has just let go of, and the first thing they bring is C sharp. Only the third ending ever plays both at once.
//
//   phrase  1  reach         2  fall        3  reach further   4  fall, unfinished
//           5  ask           6  ask higher  7  reach again     8  come home
//
// C sharp is not to be used anywhere else in the score. tools/score.mjs checks.

/** The tune, one string per phrase (two bars of four each). */
export const PHRASES = [
  '2.A4 8B4 8D5 | 2E5 2r |',
  '4.D5 8B4 4A4 4G4 | 2A4 2r |',
  '2.A4 8B4 8D5 | 2F#5 2r |',
  '4.E5 8D5 4B4 4A4 | 2B4 2r |',
  '4D5 4D5 8E5 8D5 4B4 | 2A4 2r |',
  '4E5 4E5 8F#5 8E5 4F#5 | 2G5 2r |',
  '2.A4 8B4 8D5 | 2E5 2r |',
  '4.D5 8B4 4G4 4E4 | 2A4 2r |',
];
export const THEME = PHRASES.join(' ');

/**
 * The answer, phrase by phrase, as the tone cards hold it. Each begins on beat three of the empty bar and settles as the
 * tune starts again. Same rhythm as the tune's own call, long short short long, only quicker: somebody has been listening.
 */
export const ANSWER = [
  '4G#5 8A5 8G#5 2F#5',
  '4C#5 8D5 8F#5 2E5',
  '4A5 8B5 8A5 2G#5',
  '4D5 8E5 8G#5 2F#5',
  '4C#5 8E5 8F#5 2G5',
  '4B5 8A5 8F#5 2E5',
  '4G#5 8B5 8A5 2F#5',
  '4C#5 8D5 8F#5 2E5 2C#5',
];

/**
 * What stands under the tune all game long: bass, tenor and alto for the same sixteen bars. Fifths, sevenths and ninths,
 * never a third over A. The F natural in bars two and twelve is the station's own shadow; the third ending takes it away.
 */
export const UNDER = {
  bass: `1A2 | 2F2 2r | 2G2 2E2 | 2A2 2r | 1A2 | 2D3 2r | 1E3 | 2E2 2r |
         1G2 | 2F#2 2r | 1E2 | 2F2 2r | 1F#2 | 2G2 2r | 2B2 2E2 | 2A1 2r |`,
  tenor: `1A3 | 2A3 2r | 2B3 2B3 | 2A3 2r | 1A3 | 2A3 2r | 1G3 | 2B3 2r |
          2B3 2G3 | 2A3 2r | 1G3 | 2A3 2r | 1A3 | 2B3 2r | 2A3 2B3 | 2A3 2r |`,
  alto: `1E4 | 2E4 2r | 2D4 2E4 | 2E4 2r | 1E4 | 2D4 2r | 1D4 | 2D4 2r |
         1D4 | 2D4 2r | 1B3 | 2E4 2r | 1D4 | 2D4 2r | 2D4 2D4 | 2E4 2r |`,
};
/** The same sixteen bars as broken chords for the piano. It stops where the tune stops. */
export const BROKEN = `8A2 E3 A3 B3 E4 B3 A3 E3 | 8F2 E3 A3 E4 2r | 8G2 D3 B3 D4 E2 B2 G3 B3 | 8A2 E3 A3 E4 2r |
  8A2 E3 B3 E4 A4 E4 B3 E3 | 8D3 A3 D4 F#4 2r | 8E3 G3 D4 G4 D4 B3 G3 D3 | 8E2 B2 E3 B3 2r |
  8G2 D3 B3 D4 G4 D4 B3 D3 | 8F#2 D3 A3 D4 2r | 8E2 B2 G3 B3 E4 B3 G3 B2 | 8F2 E3 A3 E4 2r |
  8F#2 D3 A3 D4 F#4 D4 A3 D3 | 8G2 D3 B3 E4 2r | 8B2 F#3 A3 D4 E2 B2 G3 D4 | 8A1 E3 A3 E4 2r |`;

/** The tune at half speed, four bars to a phrase, for music that is going twice as fast. Its holes are whole bars. */
export const BROAD = [
  '1A4~ | 2A4 4B4 4D5 | 1E5 | R1 |',
  '2.D5 4B4 | 2A4 2G4 | 1A4 | R1 |',
  '1A4~ | 2A4 4B4 4D5 | 1F#5 | R1 |',
  '2.E5 4D5 | 2B4 2A4 | 1B4 | R1 |',
  '2D5 2D5 | 4E5 4D5 2B4 | 1A4 | R1 |',
  '2E5 2E5 | 4F#5 4E5 2F#5 | 1G5 | R1 |',
  '1A4~ | 2A4 4B4 4D5 | 1E5 | R1 |',
  '2.D5 4B4 | 2G4 2E4 | 1A4 | R1 |',
];

/**
 * What the Precentor plays in the holes. He heard the recording once, a long time ago, and has been improving it ever
 * since: the same shape, in the right place, with the sharps ironed out. It is very nearly right.
 */
export const AMBRY = [
  '4G5 8A5 8G5 2F5',
  '4C5 8D5 8F5 2E5',
  '4A5 8B5 8A5 2G5',
  '4D5 8E5 8G5 2F5',
  '4C5 8E5 8F5 2G5',
  '4B5 8A5 8F5 2E5',
  '4G5 8B5 8A5 2F5',
  '4C5 8D5 8F5 2E5 2C5',
];
