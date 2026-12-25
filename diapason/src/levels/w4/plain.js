// The third beat: two and three, out on the flat, and somebody else's shift going the other way.
import T from '../../story/lines/w4.js';
import { dawdle } from './slow.js';

export const plain = {
  id: 'plain',
  at: 'plain',
  async run(S, L) {
    const W = L.w4;
    const P = S.G.player;
    S.music('suit');
    const quiet = S.talk(T.plain).then(() => S.wait(2)).then(() => S.talk(T.plain_fish)); // prettier-ignore
    S.spawn('two', [
      ['hush', 'p-a', { alert: false, chat: true }],
      ['hush', 'p-c', { alert: false, chat: true }],
      ['hush', 'p-b', { alert: false }],
    ]);
    const two = W.mines.deal(1, { text: 'Find the second mine.' });
    dawdle(S, T.plain_idle, 32);
    fight(S, 'two');
    await two;
    await quiet;
    await S.talk(T.plain_two);
    const owing = S.wait(3).then(() => S.talk(T.plain_owing));
    S.spawn('three', [
      ['hush', 'q-a', { alert: false }],
      ['hush', 'q-b', { alert: false, chat: true }],
      ['hush', 'q-c', { alert: false, chat: true }],
      ['tick', 'q-e', { alert: false }],
      ['tick', 'q-d', { alert: false }],
    ]);
    const three = W.mines.deal(2, { text: 'Find the third mine.' });
    dawdle(S, T.plain_idle.slice(1), 40);
    fight(S, 'three');
    const here = () => S.beat === 'plain';
    S.until(() => near(P, L.marks.get('plate'), 9) || !here()).then(() => here() && S.talk(T.plain_plate));
    await three;
    await owing;
    await S.talk(T.plain_three);
  },
  skip(S, L) {
    L.w4.mines.clear(1, 2);
  },
};
const near = (P, m, r) => Math.hypot(P.pos.x - m.x, P.pos.z - m.z) < r;

/** The music follows them: tense while they are looking for you, louder while they have found you. */
function fight(S, g) {
  const on = () => (S.groups.get(g) || []).some((e) => !e.down && !e.dead && e.state === 'fighting');
  let was = null;
  const here = () => S.beat === 'plain';
  S.until(() => {
    if (!here()) return true;
    const now = on() ? 'fight' : 'suit';
    if (now !== was) S.music((was = now));
    return !S.alive(g);
  }).then(() => here() && S.music('suit'));
}
