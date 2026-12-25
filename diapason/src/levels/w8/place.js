// Builds the whole of Watch Eight, still, and names the places in it.
import { Plan } from '../../gfx/kit.js';
import { bellowsHall, bellowsRooms } from './hall.js';
import { choirRooms, choir } from './choir-set.js';
import { bridgeRooms, bridge } from './bridge-set.js';
import { corner } from './great-set.js';
import { ANTE, CHOIR, GREAT, HALL, LOBBY, NOOKS, P, SHAFT, TOP, VESTRY, Y } from './map.js';

export function build(b, L) {
  const p = new Plan(b, L);
  bellowsRooms(p);
  choirRooms(p);
  bridgeRooms(p);
  p.build();
  const W = {};
  bellowsHall(b, L);
  W.choir = choir(b, L);
  W.bridge = bridge(b, L);
  W.great = corner(b, L);
  // where feet can go
  const [hx, hz] = [HALL.x, HALL.z];
  L.navBoxes = [
    [hx[0], P - 0.5, hz[0], hx[1], TOP + 3.4, hz[1]],
    [-4, P - 0.5, hz[1], 4, P + 3.4, 170],
    ...NOOKS.map((n) => [n.x[0], n.y - 0.5, n.z[0], n.x[1], n.y + 3, n.z[1]]),
    [-20.4, P - 0.5, 147, -20, P + 3, 152],
    [20, P - 0.5, 134, 20.4, P + 3, 139],
    [-19.9, NOOKS[2].y - 0.5, 105.6, -16.7, NOOKS[2].y + 3, 106],
    [16.7, NOOKS[3].y - 0.5, 105.6, 19.9, NOOKS[3].y + 3, 106],
    [SHAFT.x - 1.9, TOP - 0.5, SHAFT.z - 2, SHAFT.x + 1.9, TOP + 3, hz[0]],
    [LOBBY.x[0], Y - 0.5, CHOIR.z[1], LOBBY.x[1], Y + 3.4, SHAFT.z + 2],
    [CHOIR.x[0], Y - 0.5, VESTRY.z[1], CHOIR.x[1], Y + 5, CHOIR.z[1]],
    [ANTE.x[1], Y - 0.5, VESTRY.z[0], VESTRY.x[1], Y + 3.4, VESTRY.z[1]],
    [ANTE.x[0], Y - 0.5, 26.6, ANTE.x[1], Y + 4, ANTE.z[1]],
    [-23, -0.5, -27, 23, Y + 5, 26.6],
    [GREAT.x[0], -0.5, GREAT.z[0], GREAT.x[1], 7, GREAT.z[1]],
  ];
  return W;
}
