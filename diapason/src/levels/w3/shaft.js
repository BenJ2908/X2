// The hoist has stopped. Out of the seat, through the mess, and down the shaft to see what is in it.
import T from '../../story/lines/w3.js';
import { caster } from './things.js';

export const jam = {
  id: 'jam',
  at: 'foot',
  async run(S, L) {
    const W = L.w3;
    if (W.seat.T) W.seat.T.empty = true;
    W.hoist.jam();
    await S.talk(T.jam);
    await W.seat.up();
    open(S, W);
    S.objective('See what has stopped the hoist.', 'shaftdoor', { up: 1.4 });
    await S.until(() => S.G.player.pos.x > 4.5, { reach: L.marks.get('gallery') });
    S.done();
  },
  skip(S, L) {
    const W = L.w3;
    W.hoist.jam();
    open(S, W);
  },
};

/** The door to the shaft, the lamps in it, and what the player carries. */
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
    S.music('tense');
    const nest = ['tick1', 'tick2', 'tick3', 'tick4', 'tick5'];
    S.spawn('nest', nest.map((m) => ['tick', m, { alert: false }]));
    S.talk(T.jam_caster);
    await arm(S, L, W);
    S.music('fight');
    const nag = S.nag(T.jam_idle, 14);
    S.objective('Clear the shaft.', () => L.marks.get('floor'), { kind: 'fight', up: 1 });
    await S.clear('nest', { text: 'Clear the shaft.', left: 1 });
    S.spawn('more', ['drop1', 'drop2', 'drop3', 'drop4'].map((m) => ['tick', m, { drop: 6 }]));
    S.spawn('more', [['tick', 'drop5', { drop: 2.6 }]]);
    await S.clear(['nest', 'more'], { text: 'Clear the shaft.' });
    nag?.stop?.();
    S.music('calm');
    S.talk(T.jam_lever);
    W.freeable = true;
    await S.work(W.lever, { text: 'Pull the lever.' });
    freed(W);
    S.sound('hoist', W.lever.use.pos);
    await S.talk(T.jam_done);
  },
  skip(S, L) {
    const W = L.w3;
    S.issue('bell');
    W.locker.set(1);
    W.lever.set?.(true);
    W.freeable = true;
    freed(W);
  },
};

function freed(W) {
  W.hoist.free();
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
}
