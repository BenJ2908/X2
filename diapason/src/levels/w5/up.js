// The way up: a private lift, a badge, a question that is not about the view, and two people who have been told to stand by a door.
import T from '../../story/lines/w5.js';
import { addUse } from '../../world/script.js';
import { Y } from './map.js';

export const lift = {
  id: 'lift',
  at: 'start',
  async run(S, L) {
    const W = L.W5;
    S.music('silence');
    S.door('lift-door').lock();
    S.door('bridge-door').lock();
    const stroud = stroudIn(S, L);
    W.car.start();
    W.car.to(0.55);
    await S.wait(1.4);
    await S.talk(T.lift);
    await badge(S, L, stroud);
    await S.talk(T.lift_badge);
    await S.wait(1.6);
    stroud.hold('notebook');
    await S.talk(T.lift_mast);
    const answer = await S.ask(T.lift_mast_choice);
    if (answer === 'lights') S.flag('told_stroud', true);
    W.car.slow();
    await S.wait(0.8);
    await S.talk(T.lift_door);
    await W.car.stop();
    opened(S, L);
    S.objective('Go in.', 'ante-door');
    portrait(S, L);
    await S.wait(0.6);
    // she comes out as far as the wall, and no farther: she has never liked that carpet either
    stroud.goToMark('l-stroud-out', { do: 'idle' });
    await S.reach({ x: 0, y: Y, z: 32.4 }, { r: 2.3 });
    W.people.cobb.watchFor(true);
    W.people.lightowler.watchFor(true);
    await S.talk(T.lift_ante);
    stroud.leave('start');
  },
  skip(S, L) {
    opened(S, L);
    portrait(S, L);
    L.W5.car.there();
  },
};

function stroudIn(S, L) {
  const s = S.npc('stroud', 'l-stroud', { do: 'idle', held: 'notebook', alert: 'stay' });
  L.W5.stroud = s;
  return s;
}
/** She pins it on you herself. It takes three seconds and she does not blink. */
async function badge(S, L, stroud) {
  stroud.hold(null);
  await stroud.goToMark('l-badge', { near: 0.25, direct: true });
  stroud.watchFor(true);
  stroud.play('throw', { speed: 0.5 });
  await S.wait(0.8);
  S.sound('pick', stroud.pos, { vol: 0.7 });
  S.toast('A badge: Cantor of the Watch', { icon: 'card', sec: 4 });
  await S.wait(0.5);
  stroud.goToMark('l-stroud', { do: 'idle', direct: true });
}
function opened(S) {
  S.door('lift-door').unlock();
}

/** The pale square on the wall. */
export function portrait(S, L) {
  const f = L.W5.ante.missing;
  if (!f || L.W5.square) return;
  L.W5.square = addUse(L, {
    pos: { x: f.x, y: f.y, z: f.z },
    label: 'Look at the wall',
    reach: 2.6,
    cone: 0.8,
    once: true,
    when: () => !S.G.talk.now && !S.G.talk.choice,
    fn: () => S.talk(T.lift_portrait),
  });
}
