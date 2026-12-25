// Battery Six without the Watch: a visitor's go on the gun, and the gun again from the duty board, for as long as it lasts.
import T from '../../story/lines/w3.js';
import { teller } from '../../story/say.js';
import { addUse } from '../../world/script.js';
import { arrived } from './climb.js';

export async function tour(S, L) {
  const W = L.w3;
  arrived(W);
  W.atGun(true);
  S.door('shaft').unlock();
  S.G.weapons.stow(false);
  W.lockerOn = true;
  W.onLocker = () => {
    W.locker.toggle();
    S.sound('locker', W.locker.use.pos);
  };
  W.freeable = true;
  W.onLever = () => (W.hoist.jammed ? W.hoist.free() : W.hoist.jam());
  car(S, L, W);
  let busy = false;
  addUse(L, {
    pos: { x: 0, y: 1.0, z: 2.5 },
    label: 'Sit down',
    reach: 2.2,
    cone: 0.3,
    when: () => !busy,
    fn: async () => {
      busy = true;
      await W.seat.play('drill', null, { lesson: true });
      await W.seat.up();
      busy = false;
    },
  });
  await S.wait(1.5);
  await S.talk(T.tour);
  await S.until(() => false);
}

/** The car goes where the visitor sends it, with or without them. */
function car(S, L, W) {
  let busy = false;
  const go = async () => {
    if (busy) return;
    busy = true;
    const [from, to, k] = W.car.k > 0.5 ? ['top', 'bottom', 0] : ['bottom', 'top', 1];
    await W.car.gate(from, 0);
    S.sound('tram_bell', L.marks.get(k ? 'car' : 'top'), { vol: 0.5 });
    await W.car.ride(k, 14);
    if (k) W.bell.ring();
    await W.car.gate(to, 1);
    busy = false;
  };
  addUse(L, {
    follow: () => ({ x: 0.95, y: W.car.car.pos.y + 1.9, z: W.car.car.pos.z }),
    label: 'Ring for the driver',
    reach: 1.7,
    cone: 0,
    when: () => !busy,
    fn: go,
  });
  for (const [m, x] of [
    ['top', 1.75],
    ['start', 1.75],
  ]) {
    const p = L.marks.get(m);
    const top = m === 'top';
    addUse(L, {
      pos: { x, y: p.y + 1.3, z: top ? p.z + 0.95 : p.z - 2.7 },
      label: 'Call the car',
      reach: 1.8,
      when: () => !busy && W.car.k > 0.5 !== top,
      fn: go,
    });
  }
}

/** Raiders brought down. */
const MEDALS = [
  ['Gold', 100],
  ['Silver', 55],
  ['Bronze', 20],
];
const PAY = { Gold: 60, Silver: 35, Bronze: 15 };

export const jobs = {
  /** Battery Six again: waves without end, each a little quicker, until the glass gives out. */
  async survival(S, L) {
    const W = L.w3;
    arrived(W);
    W.atGun(true);
    S.G.weapons.stow(true);
    S.G.player.spawn(L.marks.get('foot'));
    S.G.snapCamera?.();
    const good = teller(S, T.moths_good, 14);
    const bad = teller(S, T.moths_bad, 14);
    const talk = S.talk(T.again);
    const r = await S.mode('turret', {
      house: L.six,
      survival: true,
      onEvent(name) {
        if (name === 'wave') return talk;
        if (name === 'multi' || name === 'streak') good();
        if (name === 'hurt') bad();
        return undefined;
      },
    });
    S.music('calm');
    const was = S.G.save?.data.best?.battery;
    if (was !== undefined && r.kills > was) await S.talk(T.again_best);
    const medal = MEDALS.find(([, k]) => r.kills >= k)?.[0];
    S.jobDone({
      key: 'battery',
      title: 'Battery Six, again',
      score: r.kills,
      unit: r.kills === 1 ? 'raider' : 'raiders',
      pay: Math.round(r.kills * 0.6) + (PAY[medal] || 0),
      medal,
      lines: [
        ['Points', r.score],
        ['Waves', r.wave],
        ['Of shots that hit', `${Math.round(r.accuracy * 100)}%`],
        ['The longest run', r.streak],
      ],
    });
  },
};
