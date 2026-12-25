// Builds Watch Eight, still, and names the places in it. It is two buildings: the Bellows, the lift and the Choir in one, the antechamber,
// the bridge and a corner of the Great in the other. L.part says which ('console' is the second); see `part` in ../index.js.
import { Plan } from '../../gfx/kit.js';
import { bellowsHall, bellowsRooms } from './hall.js';
import { choir, choirRooms } from './choir-set.js';
import { anteRooms, bridge } from './bridge-set.js';
import { corner } from './great-set.js';
import { ANTE, CHOIR, GREAT, HALL, LOBBY, NOOKS, P, SHAFT, SILL1, SILL2, TOP, VESTRY, Y } from './map.js';

export function build(b, L) {
  return L.part === 'console' ? upstairs(b, L) : downstairs(b, L);
}

function downstairs(b, L) {
  const p = new Plan(b, L);
  bellowsRooms(p);
  choirRooms(p);
  p.build();
  bellowsHall(b, L);
  const [hx, hz] = [HALL.x, HALL.z];
  // where feet can go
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
    [VESTRY.x[0], Y - 0.5, SILL1.z[0], VESTRY.x[1], Y + 3.4, VESTRY.z[1]],
  ];
  return { choir: choir(b, L) };
}

function upstairs(b, L) {
  const p = new Plan(b, L);
  anteRooms(p);
  p.build();
  const W = { bridge: bridge(b, L), great: corner(b, L) };
  L.navBoxes = [
    [ANTE.x[0], Y - 0.5, 26.6, ANTE.x[1], Y + 4, SILL2.z[1]],
    [-23, -0.5, -27, 23, Y + 5, 26.6],
    [GREAT.x[0], -0.5, GREAT.z[0], GREAT.x[1], 7, GREAT.z[1]],
  ];
  return W;
}
