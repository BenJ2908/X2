// The bridge at half light, without its organ: that has to be able to stand up.
import { buildBridge } from '../../gfx/decks/front.js';
import { makeBackdrop } from '../../gfx/backdrop.js';
import { SEAT, Y } from './map.js';

export function bridgeRooms() {}

export function bridge(b, L) {
  L.backdrop = makeBackdrop(L.G, L, { view: 'bridge' });
  const F = buildBridge(b, L, {
    live: true,
    organ: false,
    orrery: false,
    props: true,
    motto: 'ONE NOTE',
    from: { cell: 'ante', gap: 0.5, id: 'bridge-door', door: { type: 'louvre', tint: 'oxblood' } },
  });
  const m = (n, x, y, z, yaw = 0) => L.mark(n, x, y, z, yaw);
  m('seat', SEAT.at[0], Y, SEAT.at[2], SEAT.ry);
  m('stage', 0, 0, -20, Math.PI);
  m('stage-port', -8.4, 0, -19.4, Math.PI + 0.35);
  m('stage-starboard', 8.4, 0, -19.4, Math.PI - 0.35);
  return F;
}
