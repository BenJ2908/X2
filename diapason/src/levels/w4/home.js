// The last beat: a pulse nobody has put on the sheet, and sixty seconds to the door.
import T from '../../story/lines/w4.js';
import { LOCK } from './map.js';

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
    W.pulse.stop();
    W.pulse.call({ lead: 60, big: true });
    S.talk(T.back);
    S.objective('Get back to the lock.', 'inside', { up: 1.6 });
    const clock = S.timer('THE WAVE', 60);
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
    S.talk = S.talk.bind(S);
    S.sound('shutter_big', { x: 0, y: LOCK.F + 1, z: LOCK.z });
    await W.outer.to(0, 0.7);
    S.music('silence');
    S.sound('pulse_wave');
    await S.wait(1.7);
    P.shake(0.8);
    await S.wait(3.4);
    S.G.audio?.mix?.('play');
    W.suit.wear(false);
    S.alert('green');
    her.face?.(P.pos);
    await S.talk(T.back_in);
    await S.wait(1.2);
    S.end({ next: 'hub', rank: 4, notes: [['Tip, from Pell', 2]] });
  },
};
