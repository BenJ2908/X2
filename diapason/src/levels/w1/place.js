// Builds the whole of Watch One, still, and names the places in it.
import { Plan } from '../../gfx/kit.js';
import { breachPoint } from '../../world/breach.js';
import { hall, hallRooms } from './hall.js';
import { offices, officeRooms } from './arrival.js';
import { BREACH, DESK, F, GANTRY, HIGH, TRAM_AT, stringAt } from './map.js';

export function build(b, L) {
  const p = new Plan(b, L);
  hallRooms(p);
  officeRooms(p);
  p.build();
  hall(b, L);
  offices(b, L);
  breachPoint(b, L, 'north', { cell: 'north', at: BREACH, ry: 0 });
  marks(L);
}

const E = -Math.PI / 2; // looking east
const W = Math.PI / 2; // looking west

function marks(L) {
  const [tx, , tz] = TRAM_AT;
  const m = (n, x, y, z, yaw = 0) => L.mark(n, x, y, z, yaw);
  // the way in
  m('start', tx + 0.1, F, tz + 3.6, 0);
  m('tramdoor', tx + 1.0, F, tz, E);
  m('alight', -11.4, F, 50, E);
  m('clock', -6.6, F, 47.6, E);
  m('in', -6.8, F, 44.6, E);
  m('desk', DESK[0] - 1.35, F, DESK[2], E);
  m('dunnock', DESK[0] + 0.95, F, DESK[2] - 0.1, W);
  m('locker', 1.62, F, 48.4, Math.PI);
  m('plate', 2.7, F, 41.7, E);
  m('crib', 3.2, F, 39.2, E);
  m('rack', 8.9, F, 39.2, E);
  m('doors', 0, F, 37.6, 0);
  // the hall
  m('landing', 0, F, 33.2, 0);
  m('string4', 6, 0, 15.8, W);
  m('string7', -5.5, 5, -7, E);
  m('string9', 6, 0, -16, W);
  m('round', 11.2, 0, 27.6, 0.35);
  m('ductwest', -9.9, 0, 0, E);
  m('ducteast', 9.9, 0, 0, W);
  m('gantry', -1, GANTRY.y, GANTRY.z, Math.PI);
  m('gantrydoor', HIGH.west.x - 1.3, HIGH.west.y, HIGH.west.z, E);
  m('topdoor', HIGH.east.x + 1.3, HIGH.east.y, HIGH.east.z, W);
  L.zone('hall', [-15, -2, -35, 15, 24, 35]);
  L.zone('offices', [-4.5, F - 0.2, 35.7, 10.2, F + 4, 49.7]);
  L.zone('duct', [-6.4, -1.7, -1.62, 6.4, -0.3, 0.8]);
  void stringAt;
}
