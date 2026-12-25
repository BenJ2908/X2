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
    level(L, 0.62);
    await S.wait(0.5);
    await S.talk(T.action);
    S.music('tense');
    S.objective('Take the table.', 'table', { kind: 'use', up: 1.2 });
    people.get('plotter')?.watchFor(true);
    const teach = S.talk(T.action_teach);
    await S.reach('table', { r: 2.2 });
    await teach;
    await S.use({ at: tableTop(W), label: 'Take the table', text: 'Take the table.', reach: 2.6, cone: 0.6, sound: 'lever' });
    S.done();
    const r = await S.mode('command', { lesson: true, dark: true, onEvent: voices(S, W) });
    if (r?.let) S.flag('let', r.let);
    S.music('calm');
    level(L, 1);
    await S.talk(T.action_win);
  },
  skip(S, L) {
    level(L, 1);
  },
};
const tableTop = (W) => {
  const f = W.F.plot.chart;
  return { x: f.x, y: f.y + 0.1, z: f.z + 0.6 };
};
/** Battle lighting: the lamps go down and the table does not. */
export function level(L, k) {
  L.W5.wind.level = k;
  L.setPower('bridge', k * (L.W5.wind.lamp || 1));
}

/** Who says what about which thing. Returning true stops the bridge from saying its own, plainer version of it. */
function voices(S, W) {
  const low = teller(S, T.action_low, 26);
  const good = teller(S, T.action_good, 40);
  const bad = teller(S, T.action_bad, 30);
  const again = teller(S, T.action_again, 1);
  const once = new Set();
  const first = (k) => !once.has(k) && once.add(k);
  const hit = (e) => {
    const i = { Two: 0, Three: 1 }[e.word] ?? 2;
    return first(`hit${i}`) && S.bark(...T.action_hit[i]);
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
        if (e.big) return first('big') && S.bark(...T.action_wave[1]);
        return e.from === 'underneath' && first('under') && S.bark(...T.action_wave[0]);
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
        return e.left === 6 && first('last') && (S.talk(T.action_last), true);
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
