// The last beat: a pulse nobody has put on the sheet, and sixty seconds to the door.
import T from '../../story/lines/w4.js';
import { LOCK, ground } from './map.js';
import { FAST, FROM } from './pulse.js';

const CLOCK = 60;

export const back = {
  id: 'back',
  at: 'back',
  async run(S, L) {
    const W = L.w4;
    const P = S.G.player;
    S.music('fight');
    S.alert('red');
    W.outer.set(1);
    const her = S.npc('achterberg', 'achterberg', { do: 'sit' });
    wedge(W.inner);
    // the clock is honest: it is at the door when the clock says so, and it has come the length of the hull to get there
    W.pulse.stop();
    W.pulse.call({ lead: CLOCK - (LOCK.z - FROM) / FAST, big: true });
    // everybody who was out here has run for a lee. These three have not been told
    S.spawn('last', [
      ['hush', 'h-a', { alert: false }],
      ['hush', 'h-b', { alert: false }],
      ['tick', 'h-c', { alert: false }],
    ]);
    // a light to run to, and she says so
    W.lamp.show();
    S.talk(T.back).then(() => clock.left > 43 && S.talk(T.back_lamp));
    S.objective('Get back to the lock.', 'inside', { up: 1.6 });
    const clock = S.timer('THE WAVE', CLOCK);
    const at = (sec, lines) => S.until(() => clock.left < sec || !clock.on).then(() => clock.on && S.talk(lines));
    at(41, T.back_40);
    at(21, T.back_20);
    at(11, T.back_10);
    vent(S, P, clock, W.suit);
    const home = () => P.pos.z > LOCK.z + 1.4 && Math.abs(P.pos.x) < 2;
    const got = await Promise.race([S.until(home).then(() => true), clock.out.then((dry) => !dry)]);
    if (!got) {
      P.hurt({ dmg: 9999, kind: 'wave', from: { x: P.pos.x, y: P.pos.y, z: P.pos.z - 5 } });
      if (P.dead) return S.until(() => false);
      await S.until(home); // nothing hurts them (tests): late, but home
    }
    clock.stop();
    S.done();
    S.sound('shutter_big', { x: 0, y: LOCK.F + 1, z: LOCK.z });
    await W.outer.to(0, 0.7);
    await over(S, W, P);
    W.lamp.show(false);
    S.G.audio?.mix?.('play');
    W.suit.wear(false);
    S.alert('green');
    her.face?.(P.pos);
    await S.talk(T.back_in);
    await S.wait(1.2);
    S.end({ next: 'hub', rank: 4, notes: [['Tip, from Pell', 2]] });
  },
};

/** It has to come out somewhere. Between the plates, ahead of you, more and more of it. */
function vent(S, P, clock, suit) {
  let t = S.time + 2.5;
  S.until(() => {
    if (!clock.on) return true;
    if (S.time < t || !suit.outside) return false;
    const late = 1 - clock.left / CLOCK;
    t = S.time + (0.25 + 1.3 * (1 - late) ** 2) * (0.6 + 0.8 * Math.random());
    const a = P.yaw + (Math.random() - 0.5) * 1.7;
    const d = 5 + Math.random() * 15;
    const at = { x: P.pos.x - Math.sin(a) * d, z: P.pos.z - Math.cos(a) * d };
    if (at.z > LOCK.z - 3) return false;
    at.y = ground(at.x, at.z) + 0.1;
    S.G.fx?.burst?.('steam_burst', at, { r: 0.8 + late, dir: { x: 0, y: 1, z: 0.35 } });
    if (d < 13) S.sound('steam_burst', at, { vol: 0.35 + 0.4 * late, rate: 0.9 + Math.random() * 0.5 });
    return false;
  });
}

/** It goes over the roof, and you are under the roof. */
async function over(S, W, P) {
  S.music('silence');
  W.pulse.hurry(LOCK.z, 1.9);
  await S.until(() => W.pulse.phase === 'rest' || W.pulse.at(P.pos.x) > P.pos.z);
  S.sound('metal_crash', { x: 0, y: LOCK.F + 2.6, z: LOCK.z + 2 }, { vol: 0.5, rate: 0.6 });
  await S.wait(3);
}

/** The inner door, with a boot in it. */
function wedge(door) {
  door.set(0.17);
  door.col.on = true;
  door.update = () => {};
}
