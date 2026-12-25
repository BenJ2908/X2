// Who is about on a Saturday morning. Most of them have better things to do than you.
import { Fipple } from './fipple.js';
import { F, YOKE } from './map.js';

const E = -Math.PI / 2;
const W_ = Math.PI / 2;

export function people(S, L, W) {
  const all = [];
  /** cell: they never leave it, so they are only drawn when it is. */
  const add = (who, at, o = {}) => {
    const n = S.npc(who, at, o);
    if (o.cell) L.cells.get(o.cell).group.add(n.body.root);
    all.push(n);
    return n;
  };
  W.dunnock = S.npc('dunnock', 'dunnock', { do: 'drink', held: 'mug', alert: 'stay' });
  W.fipple = new Fipple(S, L, W);
  W.ride.people = platform(add);
  punchHall(add);
  W.hands = hall(add);
  /** Everybody whose job this is not goes home. now: as if they had gone already. */
  W.leave = (now) => {
    for (const n of W.hands) {
      if (n.gone) continue;
      if (now) n.remove();
      else n.leave('doors', { run: true });
    }
    W.hands.length = 0;
  };
  /** Mabbutt and Binns, who fight as if it were a queue. */
  W.crew = (running) => {
    if (W.mabbutt) return;
    W.mabbutt = S.npc('mabbutt', running ? 'crew-a0' : 'crew-a', { fight: { hold: 'crew-a', radius: 6 } });
    W.binns = S.npc('binns', running ? 'crew-b0' : 'crew-b', { fight: { hold: 'crew-b', radius: 6 } });
  };
}

function platform(add) {
  const x = YOKE.x[1];
  return [
    add('rigger', { x: x - 0.62, y: F, z: 53.2, yaw: W_ }, { do: 'sit', cell: 'yoke', seed: 1, name: 'Rigger', seat: 0.44 }),
    add('cook', { x: x - 1.9, y: F, z: 57, yaw: 0.3 }, { do: 'drink', held: 'mug', cell: 'yoke', seed: 0, name: 'Cook' }),
    add('clerk', { x: x - 2.7, y: F, z: 56.2, yaw: -2.4 }, { do: 'idle', held: 'pie', cell: 'yoke', seed: 2, name: 'Clerk' }),
    add('rigger', { x: -9.4, y: F, z: 41.5, yaw: 0 }, { do: 'sweep', wander: 2.2, cell: 'yoke', seed: 3, name: 'Sweeper' }),
  ];
}

function punchHall(add) {
  add('tuner', { x: -3.4, y: F, z: 43.4, yaw: -0.6 }, { do: 'drink', held: 'mug', seed: 0, name: 'Tuner', cell: 'punch' });
  add('gunner', { x: -3.2, y: F, z: 47.6, yaw: W_ }, { do: 'watch', seed: 3, name: 'Gunner', cell: 'punch' });
}

function hall(add) {
  return [
    // somebody tiny, seventeen metres up, going about it
    add(
      'rigger',
      { x: -9, y: 17, z: 6, yaw: E },
      {
        do: 'carry',
        route: [
          { at: { x: 9, y: 17, z: 6 }, wait: 3 },
          { at: { x: -9, y: 17, z: 6 }, wait: 4 },
        ],
        seed: 2,
        name: 'Rigger',
        cell: 'hall',
      },
    ),
    add('tuner', { x: 9.6, y: 0, z: 25.4, yaw: 0 }, { do: 'work', seed: 0, name: 'Tuner', cell: 'hall' }),
    add('rigger', { x: -10.6, y: 0, z: 20.6, yaw: W_ }, { do: 'sweep', wander: 3, seed: 1, name: 'Sweeper', cell: 'hall' }),
    add('tuner', { x: -6.8, y: 5, z: 22, yaw: W_ }, { do: 'watch', seed: 1, name: 'Tuner', cell: 'hall' }),
  ];
}
