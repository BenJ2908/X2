// The best minute and a half to be in this room. Nobody says a word until you have had a look; then he turns round and asks after your
// mother; then there are four desks with four things on them that you are allowed to touch.
import T from '../../story/lines/w5.js';
import { C, H, Y } from './map.js';
import { STATIONS, allDone, clothUse, stations } from './stations.js';

export const rounds = {
  id: 'rounds',
  at: 'ante-door',
  async run(S, L) {
    const W = L.W5;
    const { G } = S;
    const P = G.player;
    const { ambry } = W.people;
    S.music('silence');
    W.hands_off = true;
    const tea = W.people.get('tansley');
    tea?.set('idle', { at: tea.was.at, route: null }); // nobody carries a tray across the first look
    S.objective('Go in.', 'in', { sound: false });
    W.wind.dim(0.3); // the window first, and then the room round it, as your eyes get used to the idea
    S.door('bridge-door').force(true);
    W.wind.dim(1, 7);
    S.sound('door_heavy', L.marks.get('in'), { vol: 0.7 });
    await S.until(() => P.pos.z < 25.4);
    S.done();
    // nobody speaks for five seconds. Longer, if you stand still
    const t0 = S.time;
    await S.until(() => S.time - t0 > 5 && (P.pos.z < 23.5 || S.time - t0 > 8.5));
    W.people.sit('round');
    ambry.watchFor(true);
    await S.wait(1.1);
    S.music('calm');
    const said = S.talk(T.rounds);
    await said;
    W.people.back('tansley');
    ambry.goToMark('a-steps', { do: 'idle' });
    await S.wait(0.4);
    const post = S.talk(T.rounds_post);
    await post;
    S.door('bridge-door').force(null);
    W.hands_off = false;
    await desks(S, L);
  },
  skip(S, L) {
    S.door('bridge-door').unlock();
    allDone(S, L);
    stations(S, L);
  },
};

async function desks(S, L) {
  const W = L.W5;
  const P = S.G.player;
  const left = () => STATIONS.filter((q) => !W.did.has(q.id));
  const spot = (q) => {
    const [x, y, z] = q.at(W);
    return { x, y, z };
  };
  /** The nearest one that is left, going by the steps rather than through the floor. */
  const next = () => {
    let best = null;
    let far = 1e9;
    for (const q of left()) {
      const p = spot(q);
      const d = Math.hypot(p.x - P.pos.x, p.z - P.pos.z) + Math.abs(p.y - 1 - P.pos.y) * 4;
      if (d < far) [best, far] = [p, d];
    }
    return S.G.mode ? null : best;
  };
  const goal = (sound = true) => S.objective('Go round the desks.', next, { kind: 'use', up: 0.45, note: `${W.did.size} of four`, sound });
  clothUse(S, L);
  stations(S, L, { done: () => W.did.size < 4 && goal(false) });
  goal();
  S.nag(T.rounds_idle, 30);
  await S.until(() => W.did.size >= 4 && !W.busy);
  S.done();
}
export { C, H, Y };
