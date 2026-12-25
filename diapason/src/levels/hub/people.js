// Who is about, where, and what they are getting on with. What the named ones say is in talk.js.
//
// The numbers are mornings: [0, 6] is there from the visitor's pass to the sixth, and has gone to their post by the last one.
import { lookThinner } from './thin.js';

const E = Math.PI / 2; // facing port, at the shops under the gallery
const W = -Math.PI / 2; // facing starboard
const N = 0; // facing the window
const S_ = Math.PI; // facing the lifts

/** Everybody nobody has named. rich: only where the machine has room for them. */
const CROWD = [
  // Pell's stools, and the card table that has been going since March
  { look: 'tuner', seed: 1, at: [-7.14, -40.6, E], do: 'sit', held: 'pie', seat: 0.72, on: [0, 6] },
  { look: 'rigger', seed: 0, at: [-7.14, -42.33, E], do: 'sit', held: 'mug', seat: 0.72, on: [0, 4] },
  { look: 'gunner', seed: 2, at: [-7.14, -49.27, E], do: 'sit', held: 'mug', seat: 0.72, on: [0, 7] },
  { look: 'pilot', seed: 1, at: [-7.14, -51.0, E], do: 'sit', held: 'pie', seat: 0.72, on: [1, 5], rich: true },
  { look: 'gunner', seed: 0, table: ['lot', 0], do: 'sit', on: [0, 5] },
  { look: 'rigger', seed: 2, table: ['lot', 1], do: 'sit', held: 'mug', on: [0, 5] },
  { look: 'tuner', seed: 3, table: ['lot', 2], do: 'sit', on: [0, 5] },
  // benches
  { look: 'clerk', seed: 1, seat: 1, do: 'sit', held: 'book', on: [0, 6] },
  { look: 'medic', seed: 0, seat: 9, do: 'sit', held: 'mug', on: [0, 6] },
  { look: 'tuner', seed: 0, seat: 10, do: 'sit', on: [0, 6] },
  { look: 'pilot', seed: 0, seat: 27, do: 'sleep', on: [0, 6], rich: true },
  { look: 'rigger', seed: 1, seat: 21, do: 'sit', held: 'pie', on: [1, 5], rich: true },
  // behind counters
  { look: 'clerk', seed: 2, mark: 'g.stores.in', do: 'type', height: 1.0, on: [0, 7], keeper: true },
  { look: 'cook', seed: 1, mark: 'g.buns.in', do: 'work', low: false, on: [0, 6], keeper: true },
  { look: 'clerk', seed: 0, at: [6.85, -49.2, E], do: 'idle', held: 'notebook', on: [0, 6], keeper: true },
  // in front of them
  { look: 'rigger', seed: 3, at: [6.45, -42.35, W], do: 'idle', on: [0, 6] },
  { look: 'tuner', seed: 2, at: [5.55, -42.62, W], do: 'idle', held: 'clipboard', on: [0, 5] },
  { look: 'gunner', seed: 1, at: [4.7, -42.3, W], do: 'idle', on: [1, 4], rich: true },
  { look: 'medic', seed: 1, at: [-6.4, -35.5, E], do: 'idle', on: [0, 6] },
  { look: 'clerk', seed: 3, at: [5.35, -49.7, W + 0.5], do: 'idle', held: 'book', on: [0, 5] },
  // busy with something
  { look: 'rigger', seed: 1, at: [1.2, -63, N], do: 'sweep', radius: 2.2, on: [0, 7] },
  { look: 'rigger', seed: 0, at: [-9.3, -31, E, 4.2], do: 'work', low: false, held: 'wrench', on: [0, 6] },
  { look: 'officer', seed: 0, at: [-7.5, -50.4, W, 4.2], do: 'watch', on: [2, 7] },
  { look: 'tuner', seed: 1, at: [2.35, -9.5, W], do: 'idle', on: [0, 5] },
  { look: 'pilot', seed: 2, at: [7.7, -66.3, W], do: 'idle', on: [0, 6] },
  { look: 'medic', seed: 2, at: [7.6, -70.9, W + 0.3], do: 'idle', held: 'book', on: [0, 5], rich: true },
  { look: 'crew', seed: 0, at: [-1.9, -93.3, N], do: 'watch', on: [0, 3] },
  { look: 'medic', seed: 0, at: [-3.0, -93.4, N - 0.2], do: 'watch', on: [0, 3] },
  { look: 'clerk', seed: 1, at: [-2.2, -92.6, N], do: 'watch', on: [7, 7] },
  { look: 'tuner', seed: 2, at: [2.4, -93.1, N + 0.2], do: 'watch', on: [7, 7] },
  // on their way
  {
    look: 'tuner',
    seed: 1,
    route: [
      [1.9, -8],
      [1.8, -44],
      [6.4, -66.8],
    ],
    pause: [3, 9],
    on: [0, 6],
  },
  {
    look: 'clerk',
    seed: 2,
    route: [
      [-1.7, -88],
      [-1.6, -58],
      [-1.9, -14],
      [-6.6, -18.6],
    ],
    pause: [2, 6],
    held: 'clipboard',
    on: [0, 7],
  },
  {
    look: 'rigger',
    seed: 3,
    route: [
      [6.2, -43.9],
      [1.2, -34],
      [3.3, -4.2],
    ],
    pause: [2, 4],
    do: 'carry',
    on: [0, 6],
  },
  {
    look: 'pilot',
    seed: 1,
    route: [
      [-8.4, -18, 4.2],
      [-8.4, -80, 4.2],
    ],
    pause: [4, 10],
    on: [0, 6],
  },
  {
    look: 'cook',
    seed: 0,
    route: [
      [-6.3, -46.2],
      [-5.6, -72],
      [2.1, -78],
    ],
    pause: [3, 6],
    held: 'tray',
    on: [0, 5],
    rich: true,
  },
  {
    look: 'medic',
    seed: 3,
    route: [
      [2.4, -30],
      [2.2, -84],
    ],
    pause: [3, 8],
    on: [1, 5],
    rich: true,
  },
];

/** Vergers, in twos. One more pair every other morning. */
const PAIRS = [
  {
    from: 2,
    route: [
      [1.0, -26],
      [1.2, -56],
      [-1.4, -70],
      [-1.2, -30],
    ],
  },
  {
    from: 4,
    route: [
      [-8.3, -84, 4.2],
      [-8.3, -20, 4.2],
    ],
  },
  {
    from: 5,
    route: [
      [5.6, -62],
      [2.6, -86],
      [-2.4, -86],
      [0.4, -64],
    ],
  },
];

const mark = (q) => ({ x: q[0], y: q[3] || 0, z: q[1], yaw: q[2] || 0 });
const stop = (q) => ({ x: q[0], y: q[2] || 0, z: q[1] });

/** Put the crowd in. Returns the list, each with its .q (the line above that asked for them). */
export function crowd(S, L) {
  const { n } = L.tonight;
  const low = S.G.engine.tier.name === 'low';
  const { F } = L;
  const out = [];
  for (const q of CROWD) {
    if (n < q.on[0] || n > q.on[1] || (low && q.rich)) continue;
    let at;
    let seat = q.at ? q.seat : undefined;
    if (q.table) {
      at = F.tables[q.table[0]].seats[q.table[1]];
      seat = 0.47;
    } else if (q.mark) at = q.mark;
    else if (q.route) at = { ...stop(q.route[0]), yaw: 0 };
    else if (q.at) at = mark(q.at);
    else {
      at = { ...F.seats[q.seat], y: 0 };
      seat = 0.45;
    }
    const npc = S.npc('crew', at, {
      look: q.look,
      seed: q.seed,
      do: q.do || 'idle',
      held: q.held,
      seat,
      radius: q.radius,
      height: q.height,
      low: q.low,
      pause: q.pause,
      route: q.route?.map(stop),
      alert: 'stay',
      glance: !L.tonight.hidden,
    });
    npc.q = q;
    lookThinner(npc.body);
    out.push(npc);
  }
  return out;
}

/** The pairs on patrol. The second keeps to the first one's shoulder. */
export function redCoats(S, L) {
  const { n } = L.tonight;
  const out = [];
  for (const [i, p] of PAIRS.entries()) {
    if (n < p.from) continue;
    const a = stop(p.route[0]);
    const lead = S.npc('verger', { ...a, yaw: 0 }, { seed: i, route: p.route.map(stop), pause: [4, 9], do: 'watch', alert: 'stay' });
    const mate = S.npc('verger', { x: a.x + 0.9, y: a.y, z: a.z + 0.6, yaw: 0 }, { seed: i + 1, alert: 'stay' });
    for (const v of [lead, mate]) lookThinner(v.body);
    out.push(new Pair(S, L, lead, mate));
  }
  return out;
}
class Pair {
  constructor(S, L, lead, mate) {
    Object.assign(this, { S, L, lead, mate, t: 0 });
    L.add(this);
  }
  /** Where the second one ought to be: a pace to the side of the first and half a pace behind. */
  update(dt) {
    if ((this.t -= dt) > 0) return;
    this.t = 0.6;
    const { lead: a, mate: b } = this;
    if (!a.pos || !b.pos || b.chatting || a.chatting) return;
    const s = Math.sin(a.yaw);
    const c = Math.cos(a.yaw);
    const p = { x: a.pos.x + c * 0.85 + s * 0.4, y: a.pos.y, z: a.pos.z - s * 0.85 + c * 0.4 };
    const d = Math.hypot(p.x - b.pos.x, p.z - b.pos.z);
    if (d > 0.7) b.goTo(p, { direct: d < 4, near: 0.35 });
    else if (!b.errand) b.face(a.yaw);
  }
}
