// Watch One without the Watch: a visitor's afternoon in the Stringworks, and the String round from the duty board.
import T from '../../story/lines/w1.js';
import { teller } from '../../story/say.js';
import { addUse } from '../../world/script.js';
import { stringRound } from '../../modes/tuning.js';
import { KETTLE } from './arrival.js';

const NAMES = { 4: 'Four', 7: 'Seven', 9: 'Nine' };

/** Everything unlocked, everybody at work, nobody coming through the wall. */
function open(S, W) {
  W.ride.arrived();
  W.tram.doors.set(1);
  W.fipple.free();
  W.fighting = false;
  for (const id of ['in', 'strings']) S.door(id).unlock();
  S.alert('green');
}

export async function tour(S, L) {
  const W = L.w1;
  open(S, W);
  W.clamp.away();
  W.clockOn = W.lockerOn = true;
  S.G.weapons.stow(false);
  // the plate still works the crib, both ways
  let up = false;
  W.bell.onRung = () => {
    up = !up;
    S.sound('shutter_big', W.bell.pos, { vol: 0.7 });
    W.crib.to(up ? 1 : 0, 1.4);
  };
  W.onLocker = () => {
    W.locker.toggle();
    S.sound('locker', W.locker.use.pos);
  };
  kettle(S, L, W);
  for (const n of [4, 7, 9]) string(S, L, W, n);
  W.dunnock.setTalk?.(T.tour[1][1]);
  await S.wait(1.5);
  await S.talk(T.tour);
  await S.until(() => false);
}

/** One string you may try, as often as you like. */
function string(S, L, W, n) {
  const m = L.marks.get(`string${n}`);
  const miss = teller(S, T.strings_4_miss, 8);
  addUse(L, {
    pos: { x: m.x - Math.sin(m.yaw) * 0.5, y: m.y + 1.35, z: m.z },
    label: `Tune string ${NAMES[n]}`,
    reach: 2.2,
    cone: 0.7,
    fn: () =>
      S.mode('tuning', {
        string: n,
        at: `string${n}`,
        cable: W.strings[n],
        strobe: W.strobes[n],
        partials: n === 4 ? 1 : 2,
        on: (what) => what === 'over' && miss(),
      }),
  });
}

function kettle(S, L, W) {
  let on = false;
  addUse(L, {
    pos: { x: KETTLE[0], y: KETTLE[1] + 0.1, z: KETTLE[2] },
    label: 'Put the kettle on',
    reach: 2.2,
    fn: async () => {
      if (on) return;
      on = true;
      W.kettle.boil = 1;
      await S.wait(9);
      W.kettle.boil = 0.3;
      on = false;
    },
  });
}

export const jobs = {
  /** As many strings as you can before the kettle boils. */
  async strings(S, L) {
    const W = L.w1;
    open(S, W);
    W.clamp.away();
    S.G.weapons.stow(false);
    S.G.player.spawn(L.marks.get('round'));
    W.dunnock.warp({ x: 0.9, y: 0, z: 30.7 }, Math.PI * 0.85);
    S.music('work');
    await stringRound(S, L, 'round', { seconds: 90 });
  },
};
