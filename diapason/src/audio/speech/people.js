// Nobody aboard speaks in words. Everybody is an instrument, and plays what they mean. This is the band.
//
// base: the middle of the voice, Hz. span: how far it moves (1 is ordinary speech). fit: how much of the reading time a line fills.
// unit: [shortest, longest] syllable, seconds. snap: 0..1 how strictly it keeps to the station's scale. glide: seconds between notes.
// reeds: [{ wave, ratio, det (cents), g }]. air: [{ ratio, q, g }] breath tuned to the note. mouth: how much the vowels show.
// size: 1 is a middling person; bigger is duller. body: filters. a, r: attack and release. vib: [rate, cents, delay].
// keys: cannot slide, plays the notes in between. floor: nothing below this, Hz. scoop: cents under the note it starts from.
// Habits (see phrase.js): hums, pickup, rush, stammer, gasp, turn, lift, legato, asks.
import { CAST } from '../../story/cast.js';
import { hashStr } from '../../core/util.js';

export const BAND = {
  /** Forty: chalumeau clarinet. Dry, level, does not waste a note. */
  clarinet: {
    base: 233,
    span: 0.72,
    fit: 0.66,
    unit: [0.085, 0.175],
    snap: 0.85,
    glide: 0.018,
    reeds: [{ wave: 'clarinet', ratio: 1, g: 1 }, { wave: 'clarinet', ratio: 1, det: 7, g: 0.25 }], // prettier-ignore
    air: [{ ratio: 2, q: 1.2, g: 0.05 }],
    mouth: 0.5,
    size: 1,
    body: [['highpass', 130], ['lowpass', 3600, 0.6]], // prettier-ignore
    a: 0.014,
    r: 0.03,
    vib: [4.6, 6, 0.35],
    spit: 0.5,
    gain: 0.42,
  },
  /** Dunnock: an old bassoon that hums while it thinks. */
  bassoon: {
    base: 123,
    span: 0.9,
    fit: 0.92,
    unit: [0.12, 0.23],
    snap: 0.6,
    glide: 0.045,
    reeds: [{ wave: 'bassoon', ratio: 1, g: 1 }, { wave: 'bassoon', ratio: 1, det: -9, g: 0.3 }], // prettier-ignore
    air: [{ ratio: 3, q: 1, g: 0.06 }],
    mouth: 0.75,
    size: 0.82,
    body: [['peaking', 500, 1.4, 6], ['lowpass', 2700, 0.6]], // prettier-ignore
    a: 0.026,
    r: 0.05,
    vib: [4.2, 11, 0.22],
    spit: 0.35,
    gain: 0.33,
    hums: 0.75,
    pickup: 0.35,
    legato: true,
  },
  /** Mother Pell: two rows of reeds that never quite agree, and a bellows with opinions. */
  concertina: {
    base: 311,
    span: 1.05,
    fit: 0.8,
    unit: [0.09, 0.18],
    snap: 0.95,
    glide: 0.004,
    reeds: [
      { wave: 'free', ratio: 1, det: -7, g: 0.7 },
      { wave: 'free', ratio: 1, det: 8, g: 0.7 },
      { wave: 'free', ratio: 0.5, det: 3, g: 0.22 },
    ],
    air: [{ ratio: 1.5, q: 0.8, g: 0.04 }],
    mouth: 0.35,
    size: 0.95,
    body: [['highpass', 200], ['peaking', 1300, 1.2, 4], ['lowpass', 5200, 0.6]], // prettier-ignore
    a: 0.016,
    r: 0.028,
    vib: [0, 0, 0],
    spit: 0.7,
    button: 0.5,
    bellows: 0.45,
    chord: { ratio: 1.5, wave: 'free', g: 0.5, on: 'final' },
    gain: 0.39,
    keys: true,
  },
  /** Achterberg: a cornet, slightly in front of the beat, with a flourish for anybody watching. */
  cornet: {
    base: 415,
    span: 1.15,
    fit: 0.68,
    unit: [0.08, 0.165],
    snap: 0.95,
    glide: 0.012,
    reeds: [{ wave: 'brass', ratio: 1, g: 1 }], // prettier-ignore
    air: [{ ratio: 2, q: 1, g: 0.03 }],
    mouth: 0.4,
    size: 1.1,
    body: [['highpass', 260], ['peaking', 1500, 1.3, 5], ['lowpass', 5600, 0.7]], // prettier-ignore
    a: 0.012,
    r: 0.03,
    vib: [6, 16, 0.16],
    spit: 0.7,
    swell: 0.35,
    gain: 0.385,
    turn: 0.55,
  },
  /** Captain Stroud: a cello. She has never once raised it. */
  cello: {
    base: 156,
    span: 0.66,
    fit: 0.9,
    unit: [0.115, 0.21],
    snap: 0.75,
    glide: 0.05,
    reeds: [{ wave: 'bowed', ratio: 1, g: 1 }, { wave: 'bowed', ratio: 1, det: 5, g: 0.35 }], // prettier-ignore
    air: [{ ratio: 5, q: 1, g: 0.05 }],
    mouth: 0.35,
    size: 0.85,
    body: [['peaking', 270, 1.6, 4], ['peaking', 640, 2, 4], ['peaking', 1350, 1.8, 3], ['lowpass', 3800, 0.6]], // prettier-ignore
    a: 0.034,
    r: 0.045,
    vib: [5.2, 13, 0.28],
    spit: 0.3,
    gain: 0.4,
    asks: 0.72,
    legato: true,
  },
  /** Precentor Ambry: one organ flue with the tremulant on, who ends every thought with a cadence. */
  organ: {
    base: 262,
    span: 0.85,
    fit: 0.95,
    unit: [0.12, 0.22],
    snap: 1,
    glide: 0.006,
    reeds: [
      { wave: 'flue', ratio: 1, g: 1 },
      { wave: 'stopped', ratio: 2, det: 3, g: 0.34 },
      { wave: 'stopped', ratio: 0.5, g: 0.26 },
    ],
    air: [{ ratio: 4, q: 1.5, g: 0.07 }],
    mouth: 0.3,
    size: 0.95,
    body: [['highpass', 110], ['lowpass', 4200, 0.6]], // prettier-ignore
    a: 0.024,
    r: 0.06,
    vib: [5.8, 13, 0.02],
    trem: 0.24,
    spit: 0.55,
    chord: { ratio: 1.5, wave: 'flue', g: 0.6, on: 'final' },
    gain: 0.33,
    keys: true,
    legato: true,
  },
  /** Cantor Obuya: an oboe with somewhere to be. */
  oboe: {
    base: 466,
    span: 1.1,
    fit: 0.6,
    unit: [0.07, 0.145],
    snap: 0.8,
    glide: 0.01,
    reeds: [{ wave: 'oboe', ratio: 1, g: 1 }],
    air: [{ ratio: 2, q: 1.4, g: 0.03 }],
    mouth: 0.55,
    size: 1.1,
    body: [['highpass', 280], ['peaking', 1150, 1.6, 5], ['peaking', 2900, 2, 3], ['lowpass', 6000, 0.6]], // prettier-ignore
    a: 0.012,
    r: 0.022,
    vib: [6.4, 17, 0.12],
    spit: 0.6,
    gain: 0.41,
    rush: 0.52,
    stammer: 0.16,
    gasp: true,
    breathe: 0.7,
  },
  /** Caesura: a struck glass, a long way down a corridor. Every word is placed. */
  glass: {
    base: 784,
    span: 0.95,
    fit: 1.0,
    unit: [0.17, 0.25],
    snap: 1,
    extra: 1, // the only voice allowed the missing note
    struck: [[1, 1, 1.15], [2.32, 0.3, 0.5], [4.25, 0.13, 0.22], [6.6, 0.05, 0.1]], // prettier-ignore
    mouth: 0,
    a: 0.003,
    gain: 0.175,
    swing: 0.3,
    breathe: 1.25,
    send: 1.5,
  },
  /** Vergers: trombones who would rather be at home. */
  trombone: {
    base: 175,
    span: 1,
    fit: 0.7,
    unit: [0.09, 0.18],
    snap: 0.4,
    glide: 0.06,
    reeds: [{ wave: 'brass', ratio: 1, g: 1 }, { wave: 'brass', ratio: 1, det: -11, g: 0.3 }], // prettier-ignore
    air: [{ ratio: 2, q: 0.9, g: 0.05 }],
    mouth: 0.7,
    size: 0.86,
    body: [['highpass', 90], ['peaking', 700, 1.2, 4], ['lowpass', 3000, 0.7]], // prettier-ignore
    a: 0.02,
    r: 0.035,
    vib: [5, 10, 0.3],
    spit: 0.6,
    swell: 0.4,
    drive: 1.6,
    gain: 0.38,
  },
  /** The Quiet: breath through felt and a bowed cork, a semitone under everybody else, always rising, always polite. */
  breath: {
    base: 207.65,
    span: 0.62,
    fit: 0.9,
    unit: [0.105, 0.2],
    snap: 0.8,
    shift: -1,
    glide: 0.05,
    reeds: [{ wave: 'stopped', ratio: 1, g: 0.3 }, { wave: 'free', ratio: 2, det: 14, g: 0.05 }], // prettier-ignore
    air: [{ ratio: 1, q: 11, g: 1.5 }, { ratio: 2, q: 13, g: 1.1 }, { ratio: 3, q: 12, g: 0.8 }, { ratio: 5.02, q: 9, g: 0.4 }], // prettier-ignore
    cork: 0.5,
    mouth: 0.6,
    size: 1,
    body: [['highpass', 170], ['lowpass', 4600, 0.6]], // prettier-ignore
    a: 0.04,
    r: 0.07,
    vib: [3.4, 9, 0.3],
    spit: 0.8,
    gain: 0.95,
    lift: 1.6,
    legato: true,
  },
  /** The station itself: a chime organ through a horn loudspeaker, delighted to help. */
  tannoy: {
    base: 440,
    span: 0.95,
    fit: 0.92,
    unit: [0.11, 0.2],
    snap: 1,
    glide: 0.003,
    reeds: [
      { wave: 'flue', ratio: 1, g: 0.8 },
      { wave: 'flue', ratio: 2, det: 4, g: 0.36 },
      { wave: 'stopped', ratio: 3, g: 0.12 },
    ],
    air: [],
    chime: 0.4,
    mouth: 0.4,
    size: 1.05,
    body: [['highpass', 420, 0.8], ['peaking', 1600, 1.1, 8], ['lowpass', 3200, 0.8]], // prettier-ignore
    drive: 1.8,
    a: 0.008,
    r: 0.05,
    vib: [0, 0, 0],
    spit: 0.3,
    chord: { ratio: 1.5, wave: 'flue', g: 0.5, on: 'final' },
    gain: 0.24,
    keys: true,
    floor: 400,
    lift: 1.8,
    swing: 0.4,
    send: 1.7,
    everywhere: true,
  },
  /** Fipple: a tin whistle that cannot sit still on a note. Its lines are stage directions, see whistle.js. */
  whistle: {
    base: 1108,
    span: 1,
    fit: 0.6,
    unit: [0.09, 0.17],
    snap: 0,
    glide: 0.035,
    reeds: [{ wave: 'whistle', ratio: 1, g: 0.8 }],
    air: [{ ratio: 1, q: 14, g: 0.5 }, { ratio: 2.02, q: 11, g: 0.2 }], // prettier-ignore
    mouth: 0,
    size: 1,
    scoop: 140,
    body: [['highpass', 520]], // prettier-ignore
    a: 0.02,
    r: 0.05,
    vib: [6.5, 46, 0.1],
    spit: 0.7,
    gain: 0.26,
    signs: true,
  },
};
const CROWD = ['clarinet', 'bassoon', 'oboe', 'cornet', 'trombone', 'concertina'];

const made = new Map();
/** The instrument for a name in the cast. Strangers are given one of their own and keep it. */
export function person(who) {
  let p = made.get(who);
  if (p) return p;
  const c = CAST[who];
  const h = hashStr(String(who));
  const voice = c && BAND[c.voice] ? c.voice : CROWD[h % CROWD.length];
  const pitch = c?.pitch || (c && who === c.voice ? 1 : c ? 1 : 0.82 + ((h >> 8) % 40) / 100);
  p = { ...BAND[voice], voice, who };
  p.base *= pitch;
  if (p.size) p.size *= Math.pow(pitch, 0.45);
  // people who share an instrument should not sound like twins
  if (pitch !== 1 || !c) {
    p.fit *= 0.92 + ((h >> 4) % 17) / 100;
    p.span *= 0.88 + ((h >> 12) % 26) / 100;
  }
  made.set(who, p);
  return p;
}
