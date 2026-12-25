// The antechamber, and the bridge at half light. Its organ is not part of the building: that has to be able to stand up.
import { antechamber, buildBridge } from '../../gfx/decks/front.js';
import { makeBackdrop } from '../../gfx/backdrop.js';
import { dressBridge } from './dress.js';
import { ANTE, SEAT, SILL2, Y } from './map.js';

const PI = Math.PI;

export function anteRooms(p) {
  p.room('sill', { ...SILL2, y: Y, style: 'console', reverb: 'room', lampPower: 3 });
  p.room('ante', {
    ...ANTE, y: Y, style: 'console', runner: 'z', runnerW: 3.4, reverb: 'room', label: 'The Antechamber',
    dress: (b, r) => (p.L.ante = antechamber(b, r, { south: true })),
  }); // prettier-ignore
  p.link('ante', 'sill', { at: 0, w: 1.6, h: 2.5, trim: 'oxblood', door: { type: 'louvre', tint: 'oxblood' }, id: 'last-door' });
  p.cut('ante', 'n', { at: 0, w: 3.2, h: 3.4 }); // the bridge's own door goes in here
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
    windowLight: 0.3, // the rest of what comes in at the window comes through blue glass: see dress.js
    from: { cell: 'ante', gap: 0.5, id: 'bridge-door', door: { type: 'louvre', tint: 'oxblood' } },
  });
  dressBridge(b);
  b.detail = fine;
  const m = (n, x, y, z, yaw = 0) => L.mark(n, x, y, z, yaw);
  m('sill', 0, Y, SILL2.z[1] - 1);
  m('ante', 0, Y, 37.6);
  m('ante-door', 0, Y, 28.8, 0);
  m('carpet', 0, Y, 21.4, 0);
  m('seat', SEAT.at[0], Y, SEAT.at[2], SEAT.ry);
  m('stage', 0, 0, -20, PI);
  m('stage-port', -8.4, 0, -19.4, PI + 0.35);
  m('stage-starboard', 8.4, 0, -19.4, PI - 0.35);
  return F;
}
