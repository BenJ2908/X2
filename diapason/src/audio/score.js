// The whole score, by name. The notes themselves are in score/, the tune and its answer in score/theme.js.
import { AMBRY, ANSWER, PHRASES, THEME } from './score/theme.js';
import { title, calm, sad, dead } from './score/calm.js';
import { work, tense, stealth, suit, strike } from './score/machines.js';
import { hub } from './score/hub.js';
import { fight, boss } from './score/toccata.js';
import { flight } from './score/flight.js';
import { bridge } from './score/bridge.js';
import { end_strike, end_mute, end_listen } from './score/ends.js';
import { goal, secret, promote, reveal, down, win, card, CARDS } from './score/stings.js';

export { AMBRY, ANSWER, CARDS, PHRASES, THEME };

const silence = { kind: 'none', bpm: 96, meter: 4, bars: 4, tracks: [] };
/** Everything Music.set() knows. 'end' is one of the three endings, whichever the save says. */
export const STATES = {
  ...{ silence, title, calm, sad, dead, work, tense, stealth, suit, strike, hub, fight, boss, flight, bridge },
  ...{ end_strike, end_mute, end_listen },
};
export const STINGS = { goal, secret, promote, reveal, down, win, card };

/** What each level is likely to need, so that its instruments can be made while nobody is waiting. */
export const LIKELY = {
  hub: ['hub', 'calm'],
  sim: ['fight', 'work'],
  w1: ['calm', 'work', 'tense', 'fight'],
  w2: ['work', 'calm', 'tense', 'fight'],
  w3: ['calm', 'fight', 'boss', 'tense'],
  w4: ['suit', 'tense', 'fight'],
  w5: ['calm', 'bridge', 'fight', 'strike'],
  w6: ['stealth', 'sad', 'tense', 'fight'],
  w7: ['tense', 'flight', 'fight'],
  w8: ['tense', 'fight', 'boss', 'strike', 'end_strike', 'end_mute', 'end_listen'],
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
      hit: [['piston', 0.7], ['rail', 0.34], ['boom', 0.5]], // prettier-ignore
    };
  }
  if (from === 'fight') {
    const last = [['piston', 0.6], ['boom', 0.5], ['pedal', 0.4, 33], ['plenum', 0.22, 57], ['plenum', 0.22, 64], ['plenum', 0.2, 69]]; // prettier-ignore
    return { on: 'bar', wait: 2.4, out: 0.3, gap: to === 'tense' ? 1.2 : 2.6, fade: to === 'end' ? 0 : 2.4, hit: last };
  }
  if (to === 'end') return { on: 'bar', wait: 1.6, out: 3, gap: 1, fade: 0 };
  if (to === 'strike') return { on: 'bar', wait: 2, out: 3.4, fade: 0 };
  if (to === 'tense') return { on: 'bar', wait: 1.6, out: 1.8, fade: 0.8 };
  return { on: 'bar', wait: 2.8, out: 2, fade: 1.6 };
}
