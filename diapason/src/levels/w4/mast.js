// The fourth beat: up the signal mast, four of them on the radiators, and then what the moon looks like.
import T from '../../story/lines/w4.js';
import { teller } from '../../story/say.js';
import { DECK, ground } from './map.js';

const SNIPERS = ['fin1b', 'fin3a', 'fin4a', 'fin5b'];

export const mast = {
  id: 'mast',
  at: 'mast',
  async run(S, L) {
    const W = L.w4;
    const P = S.G.player;
    const up = () => P.pos.y > DECK - 0.6;
    S.music('tense');
    S.spawn('radiators', SNIPERS.map((m) => ['stopper', m, { hold: 0.6 }])); // prettier-ignore
    S.talk(T.mast_go);
    S.objective('Climb the signal mast.', () => (P.pos.y > ground(P.pos.x, P.pos.z) + 2 || near(P, L.marks.get('mastfoot'), 1.5) ? L.marks.get('deck') : L.marks.get('mastfoot')));
    S.nag(T.mast_idle.slice(0, 1), 22);
    await S.until(up);
    S.done();
    await S.use({ at: W.reed.point, label: 'Take the long reed', text: 'Take the long reed.', reach: 2.4, cone: 0.6, sound: 'pickup' });
    W.arm();
    S.G.weapons.select('reed');
    S.talk(T.mast_rack);
    const good = teller(S, T.mast_good, 4);
    const off = S.G.events.on('down', (e) => e.actor.group === 'radiators' && S.wait(0.6).then(good));
    const text = 'Clear the radiators.';
    S.until(() => !S.goal || S.goal.text === text).then(() => S.nag(T.mast_idle.slice(1), 20));
    await S.clear('radiators', { text, markAt: 4 });
    off();
    await moon(S, L, W);
  },
  skip(S, L) {
    L.w4.arm();
  },
};
const near = (P, m, r) => Math.hypot(P.pos.x - m.x, P.pos.z - m.z) < r;

/** Nobody shooting, no music, nothing due. This is what the whole game turns on: do not hurry it, and do not point. */
async function moon(S, L, W) {
  const { scope } = W;
  W.pulse.stop();
  W.suit.free = true;
  S.music('silence');
  await S.wait(2.5);
  await S.talk(T.mast_scope);
  scope.open = true;
  S.objective('Tell Achterberg what the moon looks like.', null, { kind: 'look', look: () => scope.dir });
  let seen = false;
  const slow = [...T.mast_scope_idle];
  let t = S.time + 16;
  S.until(() => {
    if (!seen && slow.length && S.time > t && !S.G.talk.now) {
      S.bark(...slow.shift());
      t = S.time + 18;
    }
    return seen;
  });
  await S.until(() => scope.on && scope.k > 0.25);
  seen = true;
  for (const [i, l] of T.mast_scope_on.entries()) {
    await S.until(() => scope.on || S.G.talk.fast);
    scope.cue?.(i);
    await S.say(...l);
  }
  S.done();
  await S.wait(3);
  scope.open = false;
  W.suit.free = false;
}
