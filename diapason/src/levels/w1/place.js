// Builds the whole of Watch One, still, and names the places in it.
import { Plan } from '../../gfx/kit.js';
import { breachPoint } from '../../world/breach.js';
import { hall, hallRooms } from './hall.js';
import { offices, officeRooms } from './arrival.js';
import { BREACH, CRIB, DESK, F, GANTRY, H, HIGH, PUNCH, TRAM_AT, YOKE } from './map.js';

export function build(b, L) {
  const p = new Plan(b, L);
  hallRooms(p);
  officeRooms(p);
  p.build();
  hall(b, L);
  offices(b, L);
  breachPoint(b, L, 'north', { cell: 'north', at: BREACH, ry: 0 });
  // where feet can go: the rooms, the thickness of the walls between them, and down as far as the mouths of the duct
  L.navBoxes = [
    [-15, -1.2, -35, 15, H, 35],
    [YOKE.x[0], F, YOKE.z[0], YOKE.x[1], F + 6.2, YOKE.z[1]],
    [PUNCH.x[0], F, PUNCH.z[0], PUNCH.x[1], F + 4.2, PUNCH.z[1]],
    [CRIB.x[0], F, CRIB.z[0], CRIB.x[1], F + 3.2, CRIB.z[1]],
    [YOKE.x[1], F, YOKE.door - 1, PUNCH.x[0], F + 2.4, YOKE.door + 1],
    [PUNCH.x[1], F, CRIB.door - 1, CRIB.x[0], F + 2.4, CRIB.door + 1],
    [-1.6, F, 35, 1.6, F + 2.6, PUNCH.z[0]],
  ];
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
  m('desk', DESK[0] - 1.2, F, DESK[2] - 0.25, E);
  m('dunnock', DESK[0] + 0.95, F, DESK[2] - 0.1, W);
  m('locker', -0.91, F, 48.3, Math.PI);
  m('plate', 2.7, F, 41.7, E);
  m('crib', 3.2, F, 39.2, E);
  m('rack', 8.9, F, 39.2, E);
  m('doors', 0, F, 37.6, 0);
  // the hall
  m('landing', 0, F, 33.2, 0);
  m('string4', 6.13, 0, 15.8, W);
  m('string7', -5.63, 5, -7, E);
  m('string9', 6.13, 0, -16, W);
  m('round', 2.9, 0, 28.6, W);
  m('ductwest', -9.9, 0, 0, E);
  m('ducteast', 9.9, 0, 0, W);
  m('well-w', -7.9, -1.1, 0, W); // down on the ramps, out of sight
  m('well-e', 7.9, -1.1, 0, E);
  m('gantry', -1, GANTRY.y, GANTRY.z, Math.PI);
  m('gantrydoor', HIGH.west.x - 1.3, HIGH.west.y, HIGH.west.z, E);
  m('topdoor', HIGH.east.x + 1.3, HIGH.east.y, HIGH.east.z, W);
  // Dunnock
  m('d-plate', 3.3, F, 43.4, 0.5);
  m('d-doors', 1.7, F, 37.2, 0.2);
  m('d-landing', -5.8, F, 33.9, -0.4);
  m('d-four', 7.7, 0, 17.7, 0.9);
  m('d-seven', -6.9, 5, -4.6, -0.6);
  m('d-nine', 7.9, 0, -13.9, 0.6);
  m('d-crib', 3.0, F, 43.4, 0.2);
  // the shift
  m('crew-a0', -0.8, F, 36.8, 0);
  m('crew-b0', 0.8, F, 37.4, 0);
  m('crew-a', -9.4, 0, 24, 0);
  m('crew-b', 9.2, 0, 27.2, 0);
  m('top-a', 6.6, 10, 16, 0.6);
  m('top-b', 6.6, 10, 21, 0.6);
  m('top-c', 6.6, 10, 9, 0.6);
  m('duct-a', -8.6, 0, 6.6, Math.PI);
  m('duct-b', 8.6, 0, 6.6, Math.PI);
  m('duct-c', -11.6, 0, 4, Math.PI);
  m('duct-d', 11.6, 0, 4, Math.PI);
  m('snap', 7.4, 0, -11.5, 0.9);
  m('round-door', 5, 0, 29, Math.PI);
  L.zone('hall', [-15, -2, -35, 15, 24, 35]);
  L.zone('offices', [-4.5, F - 0.2, 35.7, 10.2, F + 4, 49.7]);
  L.zone('duct', [-6.4, -1.7, -1.62, 6.4, -0.3, 0.8]);
}
