// The Choir: three bays of horns stepping away like a congregation, a wide place at the end of them, and the great one. Then the door
// Captain Stroud stands at, and a corridor with another door in it.
import { sign } from '../../gfx/kit.js';
import {
  RANKS, choirPier, choirShell, choirTiers, chorusCase, greatHorn, haze, tuningRail, tuningTrolley, velvetRope,
} from '../../gfx/decks/works.js'; // prettier-ignore
import { practiceOrgan, torchere } from '../../gfx/decks/front.js';
import { BAYS, CASE_AT, CHAIR, CHOIR, HORN, LOBBY, ORGAN, PIERS, SILL1, VESTRY, WAYOUT, Y } from './map.js';

const PI = Math.PI;

export function choirRooms(p) {
  p.room('lobby', { ...LOBBY, y: Y, style: 'yoke', reverb: 'room', label: 'The Choir' });
  p.cut('lobby', 's', { at: 0, w: 3, h: 2.9 });
  p.room('choir', { ...CHOIR, y: Y, style: 'choir', reverb: 'hall', ambience: 'choir', label: 'The Choir', probe: [0, Y + 5, 56] });
  p.link('choir', 'lobby', { w: 2.4, h: 2.7, at: 0, trim: 'bottle', door: { type: 'louvre', tint: 'bottle' }, id: 'choir-door' });
  p.room('vestry', { ...VESTRY, y: Y, style: 'console', reverb: 'room', runner: 'z', runnerW: 1.5, lampPower: 4.5, label: 'To the Console' });
  p.link('choir', 'vestry', { at: WAYOUT, w: 1.6, h: 2.5, trim: 'oxblood', door: { type: 'louvre', tint: 'oxblood', locked: true }, id: 'stroud-door' }); // prettier-ignore
  // the next building begins behind the last door
  p.room('sill', { ...SILL1, y: Y, style: 'console', reverb: 'room', lampPower: 3 });
  p.link('vestry', 'sill', { at: WAYOUT, w: 1.6, h: 2.5, trim: 'oxblood', door: { type: 'louvre', tint: 'oxblood', locked: true }, id: 'last-door' });
}

export function choir(b, L) {
  const W = { throats: [] };
  b.inCell('choir', () => {
    BAYS.forEach((z, i) => {
      // the last bay before the open floor is a low one, so that the end of the room opens out
      const rows = i === 2 ? RANKS.slice(0, 5) : RANKS;
      for (const s of [-1, 1]) {
        const o = { at: [s * 2.95, Y, z], ry: -s * (PI / 2), len: 8.4, turn: s * 0.45, seed: i * 2 + s + 2, rows };
        W.throats.push(...choirTiers(b, o));
      }
      choirShell(b, { at: [0, Y + 16.9, z], drop: 6 + (i % 2) * 1.2 });
    });
    PIERS.forEach((q, i) => choirPier(b, { ...q, depth: 9.95, h: i > 3 ? 9 : 13 }));
    greatHorn(b, { at: HORN });
    for (const s of [-1, 1]) tuningRail(b, [s * 2.2, Y, 94], [s * 2.2, Y, 57], {});
    tuningTrolley(b, { at: [-2.2, Y, 79.4] });
    tuningTrolley(b, { at: [2.2, Y, 58.8], ry: PI });
    velvetRope(b, [[-1.35, 93.4], [-1.35, 91.4], [-1.35, 89.4]], { y: Y }); // prettier-ignore
    velvetRope(b, [[1.35, 93.4], [1.35, 91.4], [1.35, 89.4]], { y: Y }); // prettier-ignore
    chorusCase(b, { ...CASE_AT, door: false });
    choirShell(b, { at: [0, Y + 16.9, 54.6], drop: 6.6, r: 2.4, power: 90 });
    haze(b, L, [...BAYS, 54.6].map((z, i) => ({ at: [0, Y + 10.3 - (i % 2) * 1.2, z], r: 0.9, r2: 3.4, h: 9, k: 0.05 }))); // prettier-ignore
    W.organ = practiceOrgan(b, { ...ORGAN, live: true, tune: 'The Morning Note', plate: 'FOR LISTENING WITH' });
    lampAndChair(b);
    torchere(b, { at: [-7.9, Y, 43.7], h: 1.75 });
    b.light({ type: 'spot', at: [-6.3, Y + 5.6, 48.6], dir: [-0.46, -0.71, -0.53], angle: 0.46, soft: 0.8, color: 0xf2eee2, power: 85, range: 14, size: 0.3 }); // prettier-ignore
    sign(b, 'THE CHOIR IS NOT TO BE\nJOINED IN WITH.', { at: [2.6, Y + 1.6, 95.98], ry: PI, h: 0.46, w: 1.6, style: 'plate' });
    sign(b, 'THE CONSOLE\nWIPE YOUR FEET', { at: [WAYOUT, Y + 2.95, CHOIR.z[0] + 0.02], h: 0.42, w: 1.7, style: 'plate' });
  });
  marks(L);
  return W;
}

/** One lamp, one chair. */
function lampAndChair(b) {
  b.at({ x: CHAIR.at[0], y: Y, z: CHAIR.at[2], ry: CHAIR.ry }, () => {
    b.box('walnut', { at: [0, 0.42, 0], size: [0.46, 0.05, 0.44], bevel: 0.012 });
    b.box('leather', { at: [0, 0.47, 0], size: [0.4, 0.03, 0.38], tint: 'oxblood', bevel: 0.012 });
    for (const x of [-0.19, 0.19]) {
      b.box('walnut', { at: [x, 0, 0.18], size: [0.045, 0.42, 0.045], bevel: 0.008 });
      b.box('walnut', { at: [x, 0, -0.19], size: [0.045, 1.02, 0.045], bevel: 0.008 });
    }
    for (const y of [0.62, 0.78, 0.92]) b.box('walnut', { at: [0, y, -0.19], size: [0.36, 0.07, 0.025], bevel: 0.008 });
    b.wall({ at: [0, 0, 0], size: [0.46, 0.5, 0.44], noNav: true, surf: 'wood' });
  });
  torchere(b, { at: [CHAIR.at[0] + 0.9, Y, CHAIR.at[2] - 1.1], h: 1.9 });
  b.light({ type: 'spot', at: [6.2, Y + 5.6, 48.4], dir: [0.42, -0.62, -0.66], angle: 0.4, soft: 0.8, color: 0xffe2bd, power: 60, range: 14, size: 0.3 }); // prettier-ignore
}

function marks(L) {
  const m = (n, x, z, yaw = 0) => L.mark(n, x, Y, z, yaw);
  m('lobby', 0, 98.6, 0);
  m('choir', 0, 94.6, 0);
  PIERS.forEach((q, i) => m(`niche${i}`, q.at[0] + Math.sign(q.at[0]) * 0.95, q.at[2], Math.sign(q.at[0]) * (PI / 2)));
  m('nave', 0, 82.1, 0);
  m('crossing', 0, 60, 0);
  m('case', 0, 55, 0);
  const c = Math.cos(ORGAN.ry);
  const s = Math.sin(ORGAN.ry);
  m('organ', ORGAN.at[0] + s * 1.75, ORGAN.at[2] + c * 1.75, ORGAN.ry);
  m('stroud', 8.6, 43.1, PI);
  m('before-stroud', 7.6, 46.6, -0.25);
  m('chair', CHAIR.at[0], CHAIR.at[2], CHAIR.ry + PI);
  m('duel', 1.5, 60.5, -0.5);
  m('stroud-end', 9.6, 43.6, PI + 0.5);
  m('vestry', 8.5, 37.4, 0);
  m('last-door', WAYOUT, VESTRY.z[0] + 1);
  m('sill', WAYOUT, SILL1.z[0] + 1.1);
}
