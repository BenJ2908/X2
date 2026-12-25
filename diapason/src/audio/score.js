// The whole score, by name. The notes themselves are in score/, the tune and its answer in score/theme.js.
import { readNotes, nameOf } from './score/notation.js';
import { PHRASES, REPLY } from './score/theme.js';
import { title, calm, sad, dead } from './score/calm.js';
import { work, tense, stealth, suit, strike } from './score/machines.js';
import { hub } from './score/hub.js';
import { fight, boss } from './score/toccata.js';
import { flight } from './score/flight.js';
import { bridge } from './score/bridge.js';
import { end_strike, end_mute, end_listen } from './score/ends.js';
import { goal, secret, promote, reveal, down, win, card, CARDS } from './score/stings.js';

export { CARDS, PHRASES };

// ---- the tune and its answer, for people who want to draw them, tune to them or listen for them ----------------------------
const LETTERS = 'CDEFGAB';
/** Places above the bottom line of a treble stave: E4 is 0, F4 is 1, and even numbers sit on a line. */
const step = (name) => LETTERS.indexOf(name[0]) + 7 * +name.at(-1) - 30;
const spell = (text) =>
  readNotes(text).ev.map((e) => {
    const name = nameOf(e.m);
    return { midi: e.m, name, at: e.b, beats: e.d, step: step(name), sharp: name[1] === '#' };
  });
/**
 * The Morning Note, eight phrases of eight beats: [{ midi, name, at, beats, step, sharp }]. `at` is the beat a note starts on, from 0.
 * Nothing is ever written on beats 6 and 7.
 */
export const TUNE = PHRASES.map(spell);
/** What belongs in the hole after each phrase, in the same form, `at` counted from its own first note: that is beat 6 of the phrase. */
export const ANSWER = REPLY.map(spell);
/** The four notes on the wall of the cell: C sharp, D, F sharp, E. They begin the last phrase of the answer (and are all of the second). */
export const FOUR = ANSWER[7].slice(0, 4).map((n) => n.midi);
/** Have the last keys pressed spelled this? keys: midi numbers in order. what: a list of midi numbers, or a phrase 0..7. Any octave will do. */
export function plays(keys, what = FOUR) {
  const want = typeof what === 'number' ? ANSWER[what].map((n) => n.midi) : what;
  const got = keys.slice(-want.length);
  return got.length === want.length && got.every((k, i) => (((k - want[i]) % 12) + 12) % 12 === 0);
}
/** Stops worth fitting to an organ that somebody can play: what noteOn calls them, what to print on the knob, and their lowest and highest keys. */
export const ORGAN = [
  { stop: 'flute', label: 'Stopped Flute 8', lo: 36, hi: 96 },
  { stop: 'principal', label: 'Principal 8', lo: 36, hi: 96 },
  { stop: 'octave', label: 'Octave 4', lo: 36, hi: 96 },
  { stop: 'mixture', label: 'Mixture IV', lo: 36, hi: 91 },
  { stop: 'celeste', label: 'Voix Celeste 8', lo: 40, hi: 91 },
  { stop: 'vox', label: 'Vox Humana 8', lo: 45, hi: 87 },
  { stop: 'reed', label: 'Trumpet 8', lo: 40, hi: 88 },
  { stop: 'pedal', label: 'Bourdon 16', lo: 28, hi: 60 },
];

const silence = { kind: 'none', bpm: 96, meter: 4, bars: 4, tracks: [] };
/** Everything Music.set() knows. 'end' is one of the three endings, whichever the save says. */
export const STATES = {
  ...{ silence, title, calm, sad, dead, work, tense, stealth, suit, strike, hub, fight, boss, flight, bridge },
  ...{ end_strike, end_mute, end_listen },
};
export const STINGS = { goal, secret, promote, reveal, down, win, card };

/** What each level is likely to need, so that its instruments can be made while nobody is waiting. */
export const LIKELY = {
  hub: ['hub', 'stop/flute', 'stop/principal', 'calm'],
  sim: ['fight', 'work'],
  w1: ['calm', 'work', 'tense', 'fight'],
  w2: ['work', 'calm', 'tense', 'fight'],
  w3: ['calm', 'fight', 'boss', 'tense'],
  w4: ['suit', 'tense', 'fight'],
  w5: ['calm', 'bridge', 'fight', 'strike'],
  w6: ['stealth', 'sad', 'tense', 'fight'],
  w7: ['tense', 'flight', 'fight'],
  w8: ['tense', 'fight', 'stop/flute', 'boss', 'strike'], // the endings are asked for when the strike begins
};

/**
 * How one kind of piece gives way to another. on: 'bar' | 'beat' | 'now', wait: the longest the player can be kept waiting,
 * out: how long the old one takes to die away, gap: silence between, fade: how gently the new one comes in, fill: a noise
 * that ends on the change [stop, loudness, seconds], hit: what lands on it [stop, loudness, note], sag: the wind runs out.
 */
export function crossing(from = 'none', to) {
  if (to === 'dead') return { on: 'now', wait: 0, out: 1.1, gap: 1.2, fade: 2.5, sag: true };
  if (from === 'dead') return { on: 'now', wait: 0, out: 0.5, gap: 0.05, fade: to === 'fight' ? 0 : 0.8 };
  if (to === 'none') return { on: 'beat', wait: 1, out: 2.6 };
  if (to === 'fight') {
    const again = from === 'fight';
    return {
      on: 'beat',
      wait: again ? 1.2 : 0.9,
      out: again ? 0.2 : 0.35,
      fill: [['wind', 0.42, 2]],
      hit: [
        ['piston', 0.7],
        ['rail', 0.34],
        ['boom', 0.5],
      ],
    };
  }
  if (from === 'fight') {
    const last = [
      ['piston', 0.6],
      ['boom', 0.5],
      ['pedal', 0.4, 33],
      ['plenum', 0.22, 57],
      ['plenum', 0.22, 64],
      ['plenum', 0.2, 69],
    ];
    return { on: 'bar', wait: 2.4, out: 0.3, gap: to === 'tense' ? 1.2 : 2.6, fade: to === 'end' ? 0 : 2.4, hit: last };
  }
  if (to === 'end') return { on: 'bar', wait: 1.6, out: 3, gap: 1, fade: 0 };
  if (to === 'strike') return { on: 'bar', wait: 2, out: 3.4, fade: 0 };
  if (to === 'tense') return { on: 'bar', wait: 1.6, out: 1.8, fade: 0.8 };
  return { on: 'bar', wait: 2.8, out: 2, fade: 1.6 };
}
