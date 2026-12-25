// The first three beats: down in the lift, wind for Shutter Three, and a visitor.
import T from '../../story/lines/w2.js';
import { teller } from '../../story/say.js';
import { arrived } from './things.js';
import { BAY, LIFT } from './map.js';

// ---- the lift --------------------------------------------------------------------------------------------------------------

export const lift = {
  id: 'lift',
  at: 'start',
  async run(S, L) {
    const W = L.w2;
    const { car, her, form } = W;
    L.w2kept = null; // a new shift: every shutter is open again
    S.G.weapons.stow(true);
    S.alert('green');
    S.music('calm');
    car.set(LIFT.top);
    her.warp({ x: LIFT.x + 0.92, y: LIFT.top, z: LIFT.z + 0.62, yaw: 0.9 }, 0.9);
    const down = car.start();
    await S.wait(1.2);
    await S.talk(T.lift_in);
    const said = S.talk(T.lift_form);
    await signing(S, form);
    car.want = 2.6;
    await said;
    await S.talk(T.lift_signed);
    await down;
    await open(S, L, W);
  },
  skip(S, L) {
    arrived(L, L.w2);
  },
};

/** Hold the key down and the name goes on. */
async function signing(S, form) {
  const p = form.at;
  const live = { ...p };
  S.until(() => Object.assign(live, form.at) && form.k >= 1);
  const done = S.use({
    at: live, label: 'Sign the form', text: 'Sign the hazard form.', hold: 1.3, reach: 2.2, cone: 0.5, sound: 'stamp',
    onHold: (k) => {
      if (k - form.k > 0.03) {
        form.sign(k);
        S.sound('pen', live, { vol: 0.4 });
      }
    },
  }); // prettier-ignore
  S.nag(T.lift_idle, 14);
  await done;
  form.sign(1);
}

async function open(S, L, W) {
  const d = S.door('lift');
  W.car.open();
  S.sound('bell', { x: 0, y: 2.4, z: LIFT.z - 1.6 }, { vol: 0.5, range: 20 });
  await S.wait(0.5);
  d.unlock();
  d.force(true);
  S.sound('shutter_big', { x: 0, y: 1.4, z: LIFT.z - 1.7 }, { vol: 0.8, range: 40 });
  S.G.music?.sting?.('reveal');
  await S.wait(0.9);
  W.her.set('idle');
  await S.talk(T.lift_open);
}

// ---- no wind ----------------------------------------------------------------------------------------------------------------

export const jam = {
  id: 'jam',
  at: 'lobby',
  async run(S, L) {
    const W = L.w2;
    S.G.weapons.stow(true);
    S.alert('green');
    S.music('work');
    W.her.goToMark('chest-her', { do: 'drink' });
    const talk = S.talk(T.jam);
    const chest = W.chest;
    S.objective('Open the wind-chest. Send wind to Shutter Three.', chest.front, { kind: 'use', up: 0.5 });
    S.nag(T.jam_idle, 24);
    await S.use({ at: chest.front, label: 'Open the wind-chest', text: 'Open the wind-chest. Send wind to Shutter Three.' });
    talk.catch(() => {});
    const wrong = teller(S, T.jam_wrong);
    S.objective('Send wind to Shutter Three.', null); // opening it was only the half of it; no marker, it would hang in front of the pipes
    await S.mode('valves', { cabinet: chest, lesson: true, onWrong: () => wrong(), show: [19, 9, BAY.z], onDone: () => wind(S, L, W) });
    S.done();
    await S.talk(T.jam_done);
    await S.wait(1.2);
  },
  skip(S, L) {
    const W = L.w2;
    for (const s of W.shutters) s.put(0, 0);
    W.shutters[2].crook = 0;
    W.shutters[2]._pose();
  },
};

/** Three comes down, straightens itself, and then all forty metres of it turn over, one bay after another. */
async function wind(S, L, W) {
  const [one, two, three] = W.shutters;
  S.sound('steam_burst', { x: 19, y: 4, z: -48 }, { vol: 0.8, range: 90 });
  three.crook = 0.4;
  S.shake(0.12);
  await S.wait(0.5);
  S.sound('shutter_big', { x: 19, y: 8, z: -49 }, { vol: 1, range: 120 });
  await three.glide(0, 1, 2.6);
  three.crook = 0;
  S.shake(0.1);
  one.glide(0, 0, 2.6).then(() => S.sound('shutter_small', { x: -19, y: 8, z: -49 }, { vol: 1, range: 120 }));
  await S.wait(0.8);
  two.glide(0, 0, 2.6).then(() => S.sound('shutter_small', { x: 0, y: 8, z: -49 }, { vol: 1, range: 120 }));
  await S.wait(0.8);
  three.glide(0, 0, 2.6).then(() => S.sound('shutter_big', { x: 19, y: 8, z: -49 }, { vol: 1, range: 120 }));
}

// ---- a visitor ------------------------------------------------------------------------------------------------------------------

export const curtain = {
  id: 'curtain',
  at: 'chest',
  async run(S, L) {
    const W = L.w2;
    S.G.weapons.stow(true);
    S.alert('green');
    S.music('calm');
    await S.wait(1);
    // somebody has rung the bell, and the deck is polite: everything opens
    S.sound('bell', { x: 0, y: 10, z: -46 }, { vol: 1, range: 140 });
    S.music('silence');
    await S.wait(1.1);
    W.shutters.forEach((s, i) => S.wait(i * 0.5).then(() => s.glide(1, 1, 4.6)));
    S.sound('louvre_motor', { x: 0, y: 8, z: -49 }, { vol: 1, range: 120, rate: 0.65 });
    S.objective('Look at that.', () => ({ x: W.whale.pos.x, y: 4, z: Math.max(-46, W.whale.nose) }), { kind: 'info', up: 4 });
    const in_ = W.whale.arrive(13);
    S.until(() => W.whale.nose > -49.1).then(() => {
      W.shutters[1].curtain.touch(0, 3.6);
      S.sound('whiz', { x: 0, y: 4, z: -49 }, { vol: 0.8, range: 90, rate: 0.4 });
      S.G.music?.sting?.('reveal');
    });
    S.talk(T.curtain_nose);
    W.leave();
    await in_;
    S.music('tense');
    S.alert('amber');
    W.her.goToMark('booth-her', { run: true, do: 'type' });
    await gun(S, L, W);
    // down it comes
    S.talk(T.curtain_ramp);
    await S.wait(1.4);
    W.whale.ramp();
    W.wicks.goToMark('under', { run: true, do: 'hide' });
    S.alert('red');
    await S.wait(1.8);
  },
  skip(S, L) {
    const W = L.w2;
    for (const s of W.shutters) s.put(1, 1);
    W.whale.dock();
    W.whale.ramp(true);
    W.leave(true);
    W.her.warp(L.marks.get('booth-her'), L.marks.get('booth-her').yaw);
    W.wicks.warp(L.marks.get('under'), L.marks.get('under').yaw);
    W.wicks.set('hide');
    S.G.weapons.stow(false);
    S.issue('shutter');
    S.alert('red');
  },
};

/** He runs at you with it held out in front of him. */
async function gun(S, L, W) {
  const { wicks } = W;
  const P = S.G.player;
  const hand = { x: 0, y: 1.2, z: 0 };
  let taken = false;
  wicks.hold('shutter');
  S.until(() => {
    const a = wicks.yaw;
    Object.assign(hand, { x: wicks.pos.x - Math.sin(a) * 0.45, y: wicks.pos.y + 1.15, z: wicks.pos.z - Math.cos(a) * 0.45 });
    return taken;
  });
  const near = () => Math.hypot(P.pos.x - wicks.pos.x, P.pos.z - wicks.pos.z) < 2.6;
  // as near as he dares
  S.until(() => {
    if (taken) return true;
    if (S.time > (hand.next || 0) && !near()) {
      hand.next = S.time + 0.8;
      wicks.goTo({ x: P.pos.x, y: P.pos.y, z: P.pos.z }, { run: true, near: 1.7 });
    }
    return false;
  });
  await S.until(near);
  wicks.face?.(P);
  const talk = S.talk(T.curtain_wicks);
  const use = S.use({ at: hand, label: 'Take the shutter gun', text: 'Take the shutter gun.', reach: 2.8, cone: 0.35, sound: 'pickup' });
  S.nag(T.curtain_idle, 12);
  await use;
  taken = true;
  wicks.hold(null);
  S.G.weapons.stow(false);
  S.give('shutter');
  S.G.weapons.select?.('shutter');
  await talk;
}
