// The hoist has stopped. Out of the seat, through the mess, and down the shaft to see what is in it.
import T from '../../story/lines/w3.js';
import { teller } from '../../story/say.js';
import { caster } from './things.js';

/** More of them, after Plot has said there are none, for a gun with nothing in it. */
const LATE = [
  { wave: 'late', breath: 0.2, music: 'tense' },
  { t: 0, call: 'moths', from: [22, 24, 2600], n: 7 },
  { t: 1.2, kind: 'moth', n: 7, from: [22, 26, 2300], at: [8, 20, 420], pack: 1, every: 5 },
];

export const jam = {
  id: 'jam',
  at: 'foot',
  async run(S, L) {
    const W = L.w3;
    W.hoist.jam();
    let click = false;
    const go = W.seat.play(LATE, (name) => {
      if (name === 'empty') click = true;
    });
    void go;
    await S.until(() => W.seat.T);
    W.seat.T.empty = true;
    W.seat.T.mount.write('#0\nrounds');
    const t = S.time;
    await S.until(() => click || S.time - t > 5);
    await S.talk(T.jam);
    open(S, W);
    S.objective('See what has stopped the hoist.', 'gallery', { up: 1.4 });
    await W.seat.up();
    W.siege.on = true;
    await S.until(() => S.G.player.pos.x > 4, { reach: L.marks.get('gallery') });
    S.done();
  },
  skip(S, L) {
    const W = L.w3;
    W.hoist.jam();
    open(S, W);
  },
};

/** The door to the shaft, and what the player carries. */
function open(S, W) {
  S.door('shaft').unlock();
  S.G.weapons.stow(false);
  W.lockerOn = true;
}

export const shaft = {
  id: 'shaft',
  at: 'gallery',
  async run(S, L) {
    const W = L.w3;
    W.siege.on = true;
    S.music('tense');
    const all = [];
    const drop = (group, marks, o) => all.push(...S.spawn(group, marks.map((m) => ['tick', m, o])));
    drop('nest', ['tick1', 'tick2', 'tick3', 'tick4', 'tick5'], { alert: false });
    S.talk(T.jam_caster);
    await arm(S, L, W);
    const idle = teller(S, T.jam_idle, 13);
    let t = S.time + 9;
    const chat = () => {
      if (S.time > t && idle()) t = S.time + 13;
    };
    S.music('fight');
    S.objective('Clear the shaft.', 'floor', { kind: 'fight', up: 1 });
    await S.until(() => (chat(), S.alive('nest') <= 1), { fight: ['nest'] });
    drop('more', ['drop1', 'drop2', 'drop3', 'drop4'], { drop: 6 });
    drop('more', ['drop5'], { drop: 2.6 });
    await S.until(() => (chat(), S.alive('nest') + S.alive('more') === 0), { fight: ['nest', 'more'] });
    S.done();
    S.music('calm');
    S.talk(T.jam_lever);
    W.freeable = true;
    await S.work(W.lever, { text: 'Pull the lever.' });
    W.freed();
    await S.talk(T.jam_done);
  },
  skip(S, L) {
    const W = L.w3;
    S.issue('bell');
    W.locker.set(1);
    W.lever.set(true);
    W.freed(true);
  },
};

/** Green locker. Big brass thing. */
async function arm(S, L, W) {
  let have = false;
  const gun = caster(S, L, W, () => (have = true));
  gun.use.off = true;
  W.onLocker = async () => {
    W.locker.use.off = true;
    S.sound('locker', W.locker.use.pos);
    await W.locker.to(1, 0.7);
    gun.use.off = false;
  };
  S.objective('Take the bell-caster.', W.locker.use.pos, { kind: 'use', up: 0.4 });
  await S.until(() => have);
  S.done();
  S.hint('Lob it over the rail. It bounces before it goes off.', 6);
}
