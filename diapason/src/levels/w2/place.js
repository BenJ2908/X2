// The deck as the level script sees it: still things, and the marks people stand on.
import { building } from './deck.js';
import { BOOTH, CHEST, CRANKS, FORT, LIFT, LIP, STORES, UP, WALK } from './map.js';

const Q = Math.PI / 2;

export function build(b, L) {
  building(b, L);
  const m = (name, x, y, z, yaw = 0) => L.mark(name, x, y, z, yaw);
  // the lift
  m('start', -0.45, LIFT.top, LIFT.z + 0.35, 0);
  m('lift', -0.45, 0, LIFT.z + 0.35, 0);
  m('lobby', 0, 0, 52.4, 0);
  m('out', 0, 0, 47, 0);
  // the work
  m('chest', CHEST[0] - 3.4, 0, CHEST[2], -Q);
  m('chest-her', CHEST[0] - 3.6, 0, CHEST[2] + 2.3, -1.2);
  m('three', 19, 0, -34, 0);
  CRANKS.forEach(([x, z], i) => m(`crank${i + 1}`, x, 0, z + 1.25, 0));
  // the booth and what is under it
  m('booth', BOOTH[0] - 0.75, UP, -3.1, Q);
  m('booth-door', 29.9, UP, -5.75, Q);
  m('booth-her', BOOTH[0] - 1.1, UP, -4.9, 1.2);
  m('stores', STORES.x + 1.7, 0, STORES.z, Q);
  m('under', STORES.x + 0.9, 0, STORES.z + 1.2, Q);
  m('counter', STORES.x - 1.4, 0, STORES.z, -Q);
  // where they come from
  m('ramp', 0, 0, LIP + 2, Math.PI);
  m('fort', FORT.x, 0, FORT.z, Math.PI);
  m('gang', -27, UP, -44.6, Math.PI);
  m('view', WALK.x, WALK.y, WALK.z1 - 0.6, 0);
  m('spot', 4.6, 0, -27.6, 0.5); // where it is signed for
  L.zone('deck', [-31, -1, -49, 31, 27, 49.4]);
}
