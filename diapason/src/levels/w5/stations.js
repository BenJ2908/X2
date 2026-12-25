// The four desks as places to go and do something. Used by the rounds, by the tour, and for the rest of the Watch by anybody who liked one.
import T from '../../story/lines/w5.js';
import { addUse } from '../../world/script.js';
import { ASTRAY } from './helm.js';
import { pointOf } from './live.js';
import { crossing } from './outside.js';

export const STATIONS = [
  {
    id: 'helm', who: 'helm', mode: 'helm5', label: 'Take the wheel', again: 'Take the wheel',
    at: (W) => pointOf(W.F.helm.wheel, 0, 0.1, 0),
    before(S, L) {
      L.W5.trim.want(ASTRAY.roll, ASTRAY.pitch);
    },
  },
  { id: 'signals', who: 'signals', mode: 'signals5', label: 'Answer the lamps', again: 'Send something', at: (W) => pointOf(W.F.signals.lamps[1], 0, -0.12, 0.1) },
  { id: 'wind', who: 'wind', mode: 'wind5', label: 'Draw the stops', again: 'Draw some stops', at: (W) => pointOf(W.F.wind.stops[8], 0, 0.05, 0.05) },
  {
    id: 'plot', who: 'obuya', mode: 'plot5', label: 'Look at the chart', again: 'Pick up the pencil',
    at: (W) => [W.plot.f.x, W.plot.f.y + 0.05, W.plot.f.z - 0.1],
    async after(S, L) {
      crossing(S, L);
      await cloth(S, L);
    },
  },
]; // prettier-ignore

/** What is under the cloth. Once, whoever asks first. */
export async function cloth(S, L) {
  const W = L.W5;
  if (W.asked) return;
  W.asked = true;
  W.people.obuya.watchFor(W.clothy.cloth.position);
  await S.talk(T.rounds_cloth);
  W.people.obuya.watchFor(null);
}
export function clothUse(S, L) {
  const p = L.W5.clothy.cloth.position;
  return addUse(L, {
    pos: { x: p.x, y: p.y + 0.02, z: p.z },
    label: 'Look under the cloth',
    reach: 2.3,
    cone: 0.86,
    once: true,
    when: () => !S.G.talk.now && !S.G.mode && !L.W5.asked,
    fn: () => cloth(S, L),
  });
}

/**
 * Put the four of them out. o.free: no lesson and no end (the tour, and once you have done it). o.done(id): one has been done properly.
 */
export function stations(S, L, o = {}) {
  const W = L.W5;
  W.did ||= new Set();
  W.uses ||= [];
  for (const u of W.uses) u.remove();
  W.uses = STATIONS.map((q) => {
    const [x, y, z] = q.at(W);
    return addUse(L, {
      pos: { x, y, z },
      label: () => (o.free || W.did.has(q.id) ? q.again : q.label),
      reach: 2.7,
      cone: 0.74,
      keep: true,
      when: () => !S.G.mode && !W.busy && !S.G.talk.choice && !W.hands_off,
      fn: () => go(S, L, q, o),
    });
  });
}

async function go(S, L, q, o) {
  const W = L.W5;
  const free = o.free || W.did.has(q.id);
  W.busy = q.id;
  if (free) {
    await S.mode(q.mode, { free: true });
    if (q.id === 'helm') W.trim.want(0, 0);
    W.busy = null;
    return;
  }
  W.people.get(q.who)?.watchFor(W.plot.f && q.id === 'plot' ? { x: 0, y: 2.3, z: 0.9 } : true);
  q.before?.(S, L);
  const intro = S.talk(T[`rounds_${q.id}`]);
  const r = await S.mode(q.mode, { intro, miss: T[`rounds_${q.id}_miss`] });
  await intro;
  W.people.get(q.who)?.watchFor(null);
  if (r?.win) {
    W.did.add(q.id);
    await S.talk(T[`rounds_${q.id}_done`]);
    await q.after?.(S, L);
    o.done?.(q.id);
  }
  W.busy = null;
}
/** As if it had all been done, for a restart farther on. */
export function allDone(S, L) {
  const W = L.W5;
  W.did = new Set(STATIONS.map((q) => q.id));
  W.asked = true;
  W.trim.put(0, 0);
  W.wind.asCard();
}
