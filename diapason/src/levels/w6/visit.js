// The visitor's pass: everybody at work, nobody after you, and a cell with nobody in it.
import T from '../../story/lines/w6.js';
import { addUse } from '../../world/script.js';
import { C11 } from './map.js';
import { canteen } from './ask.js';
import { onDuty } from './guards.js';
import { climb } from './stage.js';

export async function tour(S, L) {
  const D = L.w6;
  S.G.combat.setHostile('verger', 'player', false);
  canteen(S, L);
  D.cart.pos.z = 25.4;
  D.cart._place();
  D.hatch.set(1);
  D.passed = D.walk = true;
  onDuty(S, L);
  S.G.player.spawn(L.marks.get('start'));
  const free = () => !S.G.cineCam && !S.G.player.frozen;
  addUse(L, { pos: { x: -11.05, y: 8, z: 27.2 }, label: 'Climb down', reach: 2.2, cone: 0.5, thru: true, when: free, fn: () => climb(S, false) });
  addUse(L, { pos: { x: -10.2, y: 1.4, z: 27.2 }, label: 'Climb up', reach: 1.9, cone: 0.6, thru: true, when: free, fn: () => climb(S, true) });
  let n = 0;
  addUse(L, { pos: { x: C11.x, y: 1.2, z: C11.z + 0.45 }, label: 'Knock', reach: 2, cone: 0.7, when: () => !S.G.talk.now, fn: () => { S.sound('breach_knock', { x: C11.x, y: 1.2, z: C11.z }); S.talk(T.tour_knock[Math.min(n++, T.tour_knock.length - 1)]); } }); // prettier-ignore
  await S.wait(1.5);
  await S.talk(T.tour);
  await S.until(() => false);
}
