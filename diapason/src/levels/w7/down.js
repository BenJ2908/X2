// Inside. The flight leaves the screen black, and this opens it.
import T from '../../story/lines/w7.js';
import { INTAKE, WRECK } from './map.js';
import { empty } from './people.js';
import { road } from './scramble.js';
import { gloves } from './things.js';

export const down = {
  id: 'down',
  at: 'intake',
  save: false,
  async run(S, L) {
    const W = L.w7;
    const { G } = S;
    const loyal = road(S) === 'loyal';
    G.engine.post.u.fade.value = 1;
    empty(S, W);
    S.alert('green');
    S.music('silence');
    W.hers.land(loyal);
    const y = INTAKE.y;
    G.player.spawn(L.marks.get('intake'));
    G.weapons.stow(true);
    const her = (W.her = S.npc(
      'achterberg',
      loyal ? { x: WRECK.x - 2.3, y, z: WRECK.z + 0.4, yaw: -1.9 } : { x: WRECK.x - 2.5, y, z: WRECK.z - 0.4, yaw: -2.2 },
      { do: loyal ? 'idle' : 'sit', seat: 0.1, alert: 'stay' },
    ));
    await S.wait(loyal ? 0.6 : 1.8);
    if (!loyal) S.sound('metal_crash', { x: WRECK.x + 4, y, z: WRECK.z + 7 }, { vol: 0.5, rate: 1.5 });
    S.fade(0, loyal ? 1.2 : 2.6);
    await S.wait(loyal ? 1.6 : 2.4);
    if (loyal) {
      await S.talk(T.squeeze_done_loyal.slice(0, 2));
      W.gloves = gloves(L, [WRECK.x - 1.1, y + 2.9, WRECK.z + 0.9]);
      S.sound('impact_leather', W.gloves.pos, { vol: 0.5 });
      her.play?.('give');
      await S.talk(T.squeeze_done_loyal.slice(2));
    } else await S.talk(T.squeeze_done_dissent);
    S.music('sad');
    await S.reach('ledge', { text: 'Go on up.', r: 1.6, up: 1.5 });
    S.done();
    S.end({ next: 'hub', rank: 7 });
  },
};
