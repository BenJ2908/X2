// The last beat: a pulse nobody has put on the sheet, and sixty seconds to the door.
import T from '../../story/lines/w4.js';
import { LOCK } from './map.js';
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
    S.spawn('last', [
      ['hush', 'h-a', { alert: false }],
      ['hush', 'h-b', { alert: false }],
      ['tick', 'h-c', { alert: false }],
    ]);
    // the clock is honest: it is at the door when the clock says so, and it has come the length of the hull to get there
    W.pulse.stop();
    W.pulse.call({ lead: CLOCK - (LOCK.z - FROM) / FAST, big: true });
    S.talk(T.back);
    S.objective('Get back to the lock.', 'inside', { up: 1.6 });
    const clock = S.timer('THE WAVE', CLOCK);
    const at = (sec, lines) => S.until(() => clock.left < sec || !clock.on).then(() => clock.on && S.talk(lines));
    at(41, T.back_40);
    at(21, T.back_20);
    at(11, T.back_10);
    const home = () => P.pos.z > LOCK.z + 1.4 && Math.abs(P.pos.x) < 2;
    const got = await Promise.race([S.until(home).then(() => true), clock.out.then((dry) => !dry)]);
    if (!got) {
      P.hurt({ dmg: 9999, kind: 'wave', from: { x: P.pos.x, y: P.pos.y, z: P.pos.z - 5 } });
      return S.until(() => false);
    }
    clock.stop();
    S.done();
    S.sound('shutter_big', { x: 0, y: LOCK.F + 1, z: LOCK.z });
    await W.outer.to(0, 0.7);
    await over(S, W, P);
    S.G.audio?.mix?.('play');
    W.suit.wear(false);
    S.alert('green');
    her.face?.(P.pos);
    await S.talk(T.back_in);
    await S.wait(1.2);
    S.end({ next: 'hub', rank: 4, notes: [['Tip, from Pell', 2]] });
  },
};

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
