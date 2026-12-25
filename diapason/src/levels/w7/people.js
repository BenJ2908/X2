// Who is about on a Friday night. Wicks, who has not seen anybody. Hands, all of whom are owed money.
import T from '../../story/lines/w7.js';
import { UP } from './map.js';

const line = (i) => [T.scramble_walk_dissent[i][1]];

/** Against you: everybody helps. */
export function helpers(S, L, W) {
  W.wicks = S.npc('wicks', 'counter', { do: 'work', alert: 'stay' });
  const at = (x, z, yaw) => ({ x, y: 0, z, yaw });
  W.hands = [
    S.npc('rigger', at(13.1, 21.8, -2.4), { do: 'sweep', wander: 1, seed: 2, name: 'Sweeper', chat: line(0), alert: 'stay' }),
    S.npc('rigger', at(3.2, 18.6, -1.2), { do: 'idle', held: 'lamp', seed: 1, name: 'Rigger', chat: line(1), alert: 'stay' }),
    S.npc('tuner', at(-5.8, 6.2, -1.4), { do: 'work', seed: 0, name: 'Fitter', chat: line(2), alert: 'stay' }),
    S.npc('rigger', at(-1.6, 1.8, -2), { do: 'work', seed: 3, name: 'Painter', chat: line(3), alert: 'stay' }),
  ];
}

/** For you: nobody stops you. They get out of the way, and look at the floor. */
export function bystanders(S, L, W) {
  W.wicks = S.npc('wicks', 'counter', { do: 'idle', alert: 'stay' });
  const at = (x, z, yaw) => ({ x, y: 0, z, yaw });
  const spots = [
    ['rigger', at(14.6, 20.6, 0), at(18.2, 20.4, 1.4), 2],
    ['tuner', at(7.4, 20.4, 0.6), at(5.4, 22.6, -2.4), 0],
    ['rigger', at(0.6, 13.2, 0.4), at(-4.4, 13.6, -1.6), 1],
    ['cook', at(-1.2, 5, 0), at(2.9, 4, 1.7), 1],
    ['rigger', at(-4.6, -1.2, 0), at(-8.4, -3, -1.6), 3],
  ];
  W.hands = spots.map(([who, a, , seed]) => S.npc(who, a, { do: 'idle', held: seed === 1 ? 'lamp' : undefined, seed, glance: false, alert: 'stay' }));
  const P = S.G.player;
  W.hands.forEach((n, i) => {
    const aside = spots[i][2];
    S.until(() => Math.hypot(P.pos.x - n.pos.x, P.pos.z - n.pos.z) < 8.5).then(() => n.goTo?.(aside, { run: true, near: 0.3 }));
  });
}

/** Nobody left on the deck: the flight is somewhere else, and so is everybody who was shooting. */
export function empty(S, W) {
  for (const list of S.groups.values()) for (const e of list) e.remove?.();
  S.groups.clear();
  for (const n of W.hands || []) n.remove();
  W.hands = [];
}
void UP;
