// The Quiet's fleet, and you have the table. Every handle on this bridge has somebody's hand on it already; all you do is say who gets
// the wind. What they shout back is what you learnt about them in the rounds.
import T from '../../story/lines/w5.js';
import { teller } from '../../story/say.js';

export const action = {
  id: 'action',
  at: 'b.landing',
  async run(S, L) {
    const W = L.W5;
    const { people } = W;
    // the evening stops in the middle of a bar
    if (people.playing) {
      S.music('silence');
      people.play(false);
      people.still(false);
      people.sit('round');
    }
    S.sound('bell_plate', people.obuya.pos);
    W.wind.dim(0.72, 2); // battle lighting: the lamps go down, and the table does not
    await S.wait(0.5);
    await S.talk(T.action);
    S.music('tense');
    S.objective('Take the table.', 'table', { kind: 'use', up: 1.2 });
    people.get('plotter')?.watchFor(true);
    let taken = false;
    S.talk(T.action_teach, { unless: () => taken }); // whoever knows it all already need not stand and listen
    await S.reach('table', { r: 2.2 });
    await S.use({ at: tableTop(W), label: 'Take the table', text: 'Take the table.', reach: 2.6, cone: 0.6, sound: 'lever' });
    taken = true;
    S.done();
    W.plot.show(false); // the paper goes under the table, with the pencil
    const r = await S.mode('command', { lesson: true, dark: true, onEvent: voices(S, W) });
    if (r?.let) S.flag('let', r.let);
    W.plot.show(true);
    S.music('calm');
    W.wind.dim(1, 3);
    await S.talk(T.action_win);
  },
  skip() {},
};
const tableTop = (W) => {
  const f = W.F.plot.chart;
  return { x: f.x, y: f.y + 0.1, z: f.z + 0.6 };
};
/** Who says what about which thing. Returning true stops the bridge from saying its own, plainer version of it. */
function voices(S, W) {
  const low = teller(S, T.action_low, 26);
  const good = teller(S, T.action_good, 40);
  const bad = teller(S, T.action_bad, 30);
  const again = teller(S, T.action_again, 1);
  const once = new Set();
  const first = (k) => !once.has(k) && !!once.add(k);
  /** Say it, once, if nobody else is speaking. False: the bridge says it in its own words. */
  const say = (k, line) => !once.has(k) && S.G.talk.bark(...line) && first(k);
  const hit = (e) => {
    const i = { Two: 0, Three: 1 }[e.word] ?? 2;
    return say(`hit${i}`, T.action_hit[i]);
  };
  const later = async (list, sec) => {
    await S.wait(sec);
    await S.until(() => !S.G.talk.now);
    await S.talk(list);
  };
  return (what, e = {}) => {
    switch (what) {
      case 'phase':
        if (e.index === 1) S.music('fight');
        if (e.index === 1 && !e.again && first('six')) later(T.action_six, 4);
        return false;
      case 'phase_won':
        if (e.index === 0 && first('quiet')) later(T.action_quiet, 1.2);
        return good();
      case 'wave':
        if (e.big) return say('big', T.action_wave[1]);
        return e.from === 'underneath' && say('under', T.action_wave[0]);
      case 'battery_hit':
      case 'battery_out':
        return hit(e);
      case 'empty':
        return low();
      case 'district_lost':
      case 'through':
        return bad();
      case 'district_back':
      case 'big_down':
        return good();
      case 'last':
        // she counts them as they go, so it cannot wait; and she has counted the next two already
        if (e.left === 6 && first('last')) (S.hush(), S.talk(T.action_last));
        return e.left > 3 && once.has('last');
      case 'won':
        return true; // she says it when you look up from the table
      case 'again':
        return again();
      case 'phase_lost':
      case 'failed':
        return true; // Ambry says it, on 'again'
      default:
        return false;
    }
  };
}
