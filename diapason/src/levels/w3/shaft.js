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
    S.alert('red');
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

/** How many of them come: fewer by day. On Graveyard it is they that are worse, and not the number. */
const some = (S, list) => {
  const d = S.G.save?.data?.difficulty ?? 1;
  return d === 0 ? list.slice(0, Math.ceil(list.length * 0.6)) : list;
};

export const shaft = {
  id: 'shaft',
  at: 'gallery',
  async run(S, L) {
    const W = L.w3;
    const P = S.G.player;
    W.siege.on = true;
    S.alert('red');
    S.music('tense');
    const come = (group, marks, o) =>
      S.spawn(
        group,
        some(S, marks).map((m, i) => ['tick', m, typeof o === 'function' ? o(i) : o]),
      );
    come('nest', ['tick1', 'tick2', 'tick3', 'tick4', 'tick5'], { alert: false });
    S.talk(T.jam_caster);
    await arm(S, L, W);
    const chat = shouting(S);
    const groups = ['nest', 'behind', 'above', 'hole'];
    const left = () => (chat(), groups.reduce((n, g) => n + S.alive(g), 0));
    S.music('fight');
    // from the rail, with something large and brass
    S.objective('Clear the shaft.', 'floor', { kind: 'fight', up: 1 });
    await S.until(() => left() <= 1 || P.pos.y < -1.6, { fight: groups });
    // going down: they were not all at the bottom
    await S.until(() => (left(), P.pos.y < -1.6), { reach: L.marks.get('floor') });
    come('behind', ['behind1', 'behind2'], (i) => ({ drop: 2.4 + i * 0.4 }));
    come('behind', ['behind3'], { drop: 6 });
    await S.until(() => left() <= 1 && P.pos.y < -4.6, { fight: groups });
    // on the floor: the lamps duck, and the top of the shaft empties itself
    W.siege.thud();
    await S.wait(0.9);
    come('above', ['drop1', 'drop2', 'drop3', 'drop4', 'drop5'], (i) => ({ drop: 6 + i * 0.7 }));
    await S.until(() => left() <= 2, { fight: groups });
    S.sound('metal_crash', L.marks.get('hole1'), { vol: 0.8, rate: 0.8 });
    come('hole', ['hole1', 'hole2', 'hole3'], { alert: true });
    await S.until(() => left() === 0, { fight: groups });
    S.done();
    S.music('calm');
    await lever(S, W);
  },
  skip(S, L) {
    const W = L.w3;
    S.issue('bell');
    W.locker.set(1);
    W.lever.set(true);
    W.freed(true);
  },
};

async function lever(S, W) {
  S.talk(T.jam_lever);
  W.freeable = true;
  await S.work(W.lever, { text: 'Pull the lever.' });
  W.freed();
  S.alert('green');
  S.talk(T.jam_done);
}

/** Threlkeld and Bao, down the speaking tube, now and then. */
function shouting(S) {
  const idle = teller(S, T.jam_idle, 13);
  let t = S.time + 8;
  return () => {
    if (S.time > t && idle()) t = S.time + 13;
  };
}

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
