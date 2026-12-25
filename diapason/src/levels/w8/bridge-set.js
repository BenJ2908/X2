// The antechamber, and the bridge at half light. Its organ is not part of the building: that has to be able to stand up.
import { antechamber, buildBridge } from '../../gfx/decks/front.js';
import { makeBackdrop } from '../../gfx/backdrop.js';
import { ANTE, LEG, SEAT, SILL, Y } from './map.js';

const PI = Math.PI;

export function anteRooms(p) {
  p.room('sill', { ...SILL, y: Y, style: 'console', reverb: 'room', lampPower: 3 });
  p.room('ante', {
    ...ANTE, y: Y, style: 'console', runner: 'z', runnerW: 3.4, reverb: 'room', label: 'The Antechamber',
    dress: (b, r) => (p.L.ante = antechamber(b, r, { south: true })),
  }); // prettier-ignore
  p.link('ante', 'sill', { at: LEG, w: 1.6, h: 2.5, trim: 'oxblood', door: { type: 'louvre', tint: 'oxblood' }, id: 'last-door' });
}

export function bridge(b, L) {
  L.backdrop = makeBackdrop(L.G, L, { view: 'bridge' });
  // the thing that stands up is as heavy as the room: the room is built plainly to make place for it
  const fine = b.detail;
  b.detail = 0;
  const F = buildBridge(b, L, {
    live: true,
    organ: false,
    orrery: false,
    props: true,
    motto: 'ONE NOTE',
    from: { cell: 'ante', gap: 0.5, id: 'bridge-door', door: { type: 'louvre', tint: 'oxblood' } },
  });
  b.detail = fine;
  const m = (n, x, y, z, yaw = 0) => L.mark(n, x, y, z, yaw);
  m('sill', SILL.x[1] - 0.9, Y, LEG, PI / 2);
  m('ante', 3.6, Y, LEG, PI / 2);
  m('ante-door', 0, Y, 28.8, 0);
  m('carpet', 0, Y, 21.4, 0);
  m('seat', SEAT.at[0], Y, SEAT.at[2], SEAT.ry);
  m('stage', 0, 0, -20, PI);
  m('stage-port', -8.4, 0, -19.4, PI + 0.35);
  m('stage-starboard', 8.4, 0, -19.4, PI - 0.35);
  return F;
}
