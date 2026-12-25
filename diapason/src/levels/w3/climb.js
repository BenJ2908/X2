// Up the hill, through the mess, and as far as the seat.
import T from '../../story/lines/w3.js';
import { teller } from '../../story/say.js';
import { addUse } from '../../world/script.js';
import { STOVE } from './map.js';

export const climb = {
  id: 'climb',
  at: 'start',
  async run(S, L) {
    const W = L.w3;
    S.G.weapons.stow(true);
    S.music('calm');
    await ride(S, L, W);
    S.objective('Report to the gunners.', 'mess', { up: 1.5 });
    optional(S, L, W);
    await S.until(() => L.cellAt(S.G.player.pos.x, 1, S.G.player.pos.z)?.name === 'mess', { reach: L.marks.get('mess') });
    S.done();
    W.threl.watchFor?.(S.G.player);
    W.bao.watchFor?.(S.G.player);
    W.talking = true;
    await S.talk(T.climb);
    W.talking = false;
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
  const { car } = W;
  car.ride(1, 0.01);
  car.gate('bottom', 0, 0.01);
  car.gate('top', 1, 0.01);
}

async function ride(S, L, W) {
  const { car } = W;
  await S.wait(1.2);
  await car.gate('bottom', 0);
  S.sound('tram_bell', L.marks.get('car'), { vol: 0.5 });
  await S.wait(0.5);
  await car.ride(1, 15);
  S.sound('bell', L.marks.get('top'), { vol: 1.2, rate: 0.5 });
  S.shake?.(0.3);
  await car.gate('top', 1);
  S.talk(T.climb_tannoy);
}

/** Tea for whoever goes to the stove, and a word about the sleeper for whoever goes to look. */
function optional(S, L, W) {
  const once = (at, r, list) => {
    let said = false;
    S.event?.(list, () => 0);
    const tick = async () => {
      await S.until(() => {
        const p = S.G.player.pos;
        return !W.talking && !S.G.talk.now && Math.hypot(p.x - at.x, p.z - at.z) < r;
      });
      if (said || W.seated) return;
      said = true;
      S.talk(list);
    };
    tick();
  };
  once(L.marks.get('sleeper'), 1.7, T.climb_sleeper);
  const tea = addUse(L, {
    pos: { x: STOVE[0] - 0.1, y: 1.0, z: STOVE[2] + 0.1 },
    label: 'Look at the kettle',
    reach: 1.9,
    when: () => !W.talking && !W.seated,
    fn: () => {
      tea.remove();
      S.talk(T.climb_tea);
    },
  });
}

async function ears(S, L, W) {
  S.objective('Go through to the gun.', 'neck', { up: 1.4 });
  const nag = S.nag(T.climb_idle, 16);
  W.threl.goToMark('t-neck', { do: 'idle' });
  W.bao.goToMark('b-gun', { do: 'watch' });
  await S.until(() => S.G.player.pos.z < 9.6, { reach: L.marks.get('neck') });
  await S.talk(T.climb_ears);
  W.eared = true;
  W.threl.goToMark('t-gun', { do: 'watch' });
  await S.until(() => S.G.player.pos.z < 5.6, { reach: L.marks.get('foot') });
  S.done();
  nag?.stop?.();
}

/** Used by the next beat and by the tour. */
export const idles = (S) => teller(S, T.climb_idle, 14);
