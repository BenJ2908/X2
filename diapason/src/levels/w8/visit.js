// A visitor's pass for the last evening: walk about, nobody minds. The door at the end of the corridor goes on to the bridge.
import { T } from './say.js';
import { gather } from './desk.js';
import { pulledTo } from './pedal.js';
import { addUse } from '../../world/script.js';

export async function visit(S, L) {
  const { G } = S;
  if (L.part === 'console') {
    S.power('bridge', 0.85);
    S.music('bridge');
    gather(S, L);
    return S.wait(1e6);
  }
  pulledTo(S, L, 3);
  L.lift.gates[0].open(true);
  S.door('stroud-door').unlock();
  S.door('last-door').unlock();
  if (T.tour) S.talk(T.tour);
  lift(S, L);
  await S.reach('sill', { r: 1.3 });
  await S.fade(1, 0.5);
  G.goto('w8', 'console', { tour: true });
}
/** Up and down as often as they like. */
function lift(S, L) {
  let busy = false;
  addUse(L, {
    follow: L.lift.car.pos,
    pos: { x: L.lift.car.pos.x + 1.2, y: L.lift.car.pos.y + 1.2, z: L.lift.car.pos.z },
    label: 'Work the lift',
    reach: 2,
    keep: true,
    fn: async () => {
      if (busy) return;
      busy = true;
      await L.lift.go(9);
      busy = false;
    },
  });
}
