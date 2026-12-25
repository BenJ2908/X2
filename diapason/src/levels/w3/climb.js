// Up the hill, through the mess, and as far as the seat.
import T from '../../story/lines/w3.js';
import { addUse } from '../../world/script.js';
import { STOVE } from './map.js';

export const climb = {
  id: 'climb',
  at: 'start',
  async run(S, L) {
    const W = L.w3;
    const P = S.G.player;
    S.G.weapons.stow(true);
    S.music('calm');
    await ride(S, L, W);
    S.objective('Report to the gunners.', 'mess', { up: 1.5 });
    await S.until(() => P.pos.z < 15.2, { reach: L.marks.get('mess') });
    S.done();
    W.threl.watchFor(P);
    W.bao.watchFor(P);
    W.talking = true;
    await S.talk(T.climb);
    W.talking = false;
    asides(S, L, W);
    await ears(S, L, W);
  },
  skip(S, L) {
    const W = L.w3;
    arrived(W);
    W.eared = true;
    W.atGun(true);
  },
};

/** The car stands at the top with its gate open. */
export function arrived(W) {
  W.car.shift.bottom = 0;
  W.car.shift.top = 1;
  W.car.ride(1, 0.01);
}

async function ride(S, L, W) {
  const { car } = W;
  const P = S.G.player;
  // the car is not on the floor plan, because it leaves
  S.objective('Report to the gunners.', 'car', { up: 1.2, sound: false, direct: () => true });
  await S.until(() => Math.abs(P.pos.x) < 1 && P.pos.z < L.marks.get('car').z + 1.7, { reach: L.marks.get('car') });
  S.done();
  await car.gate('bottom', 0);
  S.sound('tram_bell', L.marks.get('car'), { vol: 0.5 });
  await S.wait(0.4);
  await car.ride(1, 15);
  W.bell.ring();
  await car.gate('top', 1);
  S.talk(T.climb_tannoy);
}

/** Tea for whoever goes to the stove, and a word about the sleeper for whoever goes to look. */
function asides(S, L, W) {
  const P = S.G.player;
  const m = L.marks.get('sleeper');
  let done = false;
  S.until(() => {
    if (done || W.seated) return true;
    if (!S.G.talk.now && Math.hypot(P.pos.x - m.x, P.pos.z - m.z) < 1.7) {
      done = true;
      S.talk(T.climb_sleeper);
    }
    return false;
  });
  const tea = addUse(L, {
    pos: { x: STOVE[0] - 0.1, y: 1.0, z: STOVE[2] + 0.1 },
    label: 'Look at the kettle',
    reach: 1.9,
    when: () => !W.seated && !S.G.talk.now,
    fn: () => {
      tea.remove();
      S.talk(T.climb_tea);
    },
  });
}

/** A pair, still in their paper, held out at the door of the gun-house. */
async function ears(S, L, W) {
  const P = S.G.player;
  S.objective('Go through to the gun.', 'neck', { up: 1.4 });
  S.nag(T.climb_idle, 16);
  W.threl.goToMark('t-neck', { do: 'idle' });
  W.bao.goToMark('b-gun', { do: 'watch' });
  await S.until(() => P.pos.z < 10.4 && Math.abs(P.pos.x) < 2.2, { reach: L.marks.get('neck') });
  await W.threl.goToMark('t-neck', { do: 'idle' });
  W.threl.play('carry', { hold: true, wide: 0.09 });
  W.pair.root.visible = true;
  const [first, ...more] = T.climb_ears;
  S.talk([first]);
  let on = false;
  const take = addUse(L, { pos: W.pair.pos, label: 'Put them on', reach: 2.2, fn: () => (on = true) });
  S.objective('Go through to the gun.', W.pair.pos, { kind: 'use', up: 0.3, sound: false });
  await S.until(() => on || P.pos.z < 5);
  take.remove();
  W.pair.root.visible = false;
  W.threl.play('idle');
  S.sound('impact_leather');
  S.done();
  W.eared = true;
  await S.talk(more);
  W.threl.goToMark('t-gun', { do: 'watch' });
}
