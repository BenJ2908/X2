// Builds everything in Watch Five that stands still: the lift, the antechamber, the bridge, and what fifty-two people have put on it since.
import { Plan, sign } from '../../gfx/kit.js';
import { breachPoint } from '../../world/breach.js';
import { antechamber, buildBridge } from '../../gfx/decks/front.js';
import { curvedDesk, dial, headphones, level, mug, onFace, onSlope } from '../../gfx/decks/front/desks.js';
import { jewel, keys, readingLamp, sconce, speakingTube } from '../../gfx/decks/front/parts.js';
import { banquette } from '../../gfx/decks/front/decor.js';
import { bookRow, telephone, typewriter } from '../../gfx/decks/front/goods.js';
import { frameOf, label, polished, spoke } from '../../gfx/decks/front/util.js';
import { ANTE, BACK, C, CLOTH, H, LIFT, NICHES, POD, R, Y, on } from './map.js';

const PI = Math.PI;

// The room answers the window: midnight blue wherever nobody has to touch it, wood wherever they do, brass wherever they like to.
const PAINT = { field: 0x4470b4, vault: 0x4a78bc, pipes: 0x2c4a86 };
const SKYLIGHT = { color: 0x86a8e8, power: 720, range: 64 }; // what falls in: slate, wide and weak
const WASH = 0.85; // and what is left of the warm troughs along the walls, so that the small lamps are the warm ones

export function build(b, L) {
  // every carpet up here is the blue one
  const { bucket } = b;
  b.bucket = function (mat) {
    return bucket.call(this, mat === 'carpet' ? 'carpet_blue' : mat);
  };
  rooms(b, L);
  b.bucket = bucket;
}
function rooms(b, L) {
  const W = (L.W5 = {});
  const p = new Plan(b, L);
  p.room('lift', {
    ...LIFT, y: Y, style: 'console', reverb: 'small', label: 'The Private Lift', runner: false, bay: 2.8, lampPower: 3.4,
    dress: (bb, r) => polished(bb, () => (W.lift = car(bb, r))),
  }); // prettier-ignore
  p.room('ante', {
    ...ANTE, y: Y, style: 'console', runner: 'z', runnerW: 3.4, reverb: 'room', label: 'The Antechamber',
    dress: (bb, r) => (W.ante = antechamber(bb, r, { south: true })),
  }); // prettier-ignore
  p.link('ante', 'lift', { at: 0, w: 1.7, h: 2.4, trim: 'oxblood', door: { type: 'louvre', tint: 'oxblood' }, id: 'lift-door' });
  p.cut('ante', 'n', { at: 0, w: 3.2, h: 3.4 }); // the bridge's own door goes in here
  p.build();
  W.F = buildBridge(b, L, {
    live: true, playable: true, paint: PAINT, windowLight: SKYLIGHT, from: { cell: 'ante', gap: 0.5, id: 'bridge-door', door: { type: 'louvre', tint: 'oxblood' } },
  }); // prettier-ignore
  for (const l of b.lights) if (l.cell === 'bridge' && l.type === 'tube' && l.range < 30) l.power *= WASH;
  b.inCell('bridge', () => polished(b, () => lived(b, W)));
  clearShelf(b);
  breachPoint(b, L, 'pod', { cell: 'bridge', at: POD.at, ry: POD.ry });
  marks(L, W.F);
}

/** The pipe shelf over the way in goes with the wall when the pod comes through, and a Damper on the sill of the pod is taller than it. */
function clearShelf(b) {
  const [x, y, z] = POD.at;
  const inWay = (c) => c.type === 'box' && c.c[0] > x && c.c[0] < x + 2 && c.c[1] > y + 2 && c.c[1] < y + 3.2 && Math.abs(c.c[2] - z) < 4;
  for (let i = b.colliders.length - 1; i >= 0; i--) if (inWay(b.colliders[i])) b.colliders.splice(i, 1);
}

// ---- the lift ------------------------------------------------------------------------------------------------------------
/** One bench, a half-round dial over the door, and a slot in each side wall for the floors to go by in. */
function car(b, r) {
  const F = { slots: [] };
  const zm = (r.z[0] + r.z[1]) / 2;
  banquette(b, { at: [0, r.y, r.z[1] - 0.06], ry: PI, w: 1.9 });
  // the dial: five floors in an arc, and a needle that is somebody else's job
  b.at({ x: 0, y: r.y + 2.52, z: r.z[0] + 0.03 }, () => {
    b.cyl('burl', { at: [0, 0, 0], rot: [PI / 2, 0, 0], r: 0.3, h: 0.03, seg: 28 });
    b.torus('brass', { at: [0, 0, 0.03], rot: [PI / 2, 0, 0], R: 0.3, r: 0.014, seg: 32, tubeSeg: 6 });
    b.cyl('enamel', { at: [0, 0, 0.03], rot: [PI / 2, 0, 0], r: 0.27, h: 0.006, seg: 28, tint: 'cream' });
    ['PEDAL', 'SWELL', 'GREAT', 'CHOIR', 'CONSOLE'].forEach((t, i) => {
      const a = (i / 4 - 0.5) * 2.3;
      label(b, t, { at: [Math.sin(a) * 0.19, Math.cos(a) * 0.19 - 0.02, 0.037], h: 0.036, w: 0.115, bg: '#f3ead6', fg: '#2a1c14', px: 46 });
    });
    F.dial = frameOf(b, [0, -0.02, 0.045]);
  });
  for (const s of [-1, 1])
    b.at({ x: s * (r.x[1] - 0.02), y: r.y + 1.05, z: zm - 0.35, ry: (-s * PI) / 2 }, () => {
      b.box('brass', { at: [0, 0, 0], size: [0.3, 1.16, 0.03], bevel: 0.008 });
      b.box('rubber', { at: [0, 0.03, 0.012], size: [0.24, 1.1, 0.022], tint: 'ink', bevel: 0 });
      F.slots.push(frameOf(b, [0, 0.58, 0.036], { h: 1.06, w: 0.23 }));
    });
  b.at({ x: r.x[1] - 0.04, y: r.y + 1.3, z: r.z[1] - 0.55, ry: -PI / 2 }, () => {
    b.box('brass', { size: [0.16, 0.36, 0.03], bevel: 0.008 });
    for (let i = 0; i < 5; i++) b.lathe('enamel', { at: [0, 0.05 + i * 0.065, 0.03], rot: [PI / 2, 0, 0], profile: [[0.02, 0], [0.018, 0.008], [0, 0.012]], seg: 10, tint: i === 4 ? 'oxblood' : 'ivory' }); // prettier-ignore
  });
  sign(b, 'Private. If you are reading this, stand still.', { at: [0, r.y + 2.06, r.z[1] - 0.035], ry: PI, h: 0.09, w: 1.2, bg: '#efe6d2', fg: '#2a1c14' });
  return F;
}

// ---- the bridge as its people have it --------------------------------------------------------------------------------------
function lived(b, W) {
  thirdBank(b, W);
  niches(b);
  helmExtras(b, W);
  clothStand(b, W);
  desktops(b);
}

/** Two long desks along the foot of the top tier: whatever moves, and whatever has to be written down three times. */
function thirdBank(b) {
  b.at({ z: C }, () => {
    for (const [side, [a0, a1]] of [['port', BACK.port], ['starboard', BACK.starboard]]) {
      curvedDesk(b, { r: BACK.r, a0, a1, y: H[2], leather: side === 'port' ? 'bottle' : 'oxblood', pedestals: 3 });
      const mid = (a0 + a1) / 2;
      const at = (a, fn) => spoke(b, a, BACK.r, fn, H[2]);
      at(mid, () => {
        sign(b, side === 'port' ? 'TRAMS. AND ANYTHING ELSE THAT MOVES.' : 'RETURNS. EVERYTHING, THREE TIMES.', {
          at: [0, 0.82, -0.012], ry: PI, h: 0.09, w: 1.5, bg: '#c79a45', fg: '#1b1d1c',
        }); // prettier-ignore
        onFace(b, () => {
          for (let i = 0; i < 16; i++) jewel(b, { at: [(i - 7.5) * 0.085, 0.045, 0], r: 0.012, tint: i % 5 ? 0xffb648 : 0x7fe0a8, on: (i * 7) % 5 < 2 }); // prettier-ignore
          for (const s of [-1, 1]) dial(b, { at: [s * 0.92, 0, 0], r: 0.08, needle: 0.3 + s * 0.12, text: s < 0 ? 'EARLY' : 'LATE' });
        });
      });
      for (const a of side === 'port' ? [-0.43, -0.24] : [0.25, 0.42]) {
        at(a, () => onSlope(b, () => (side === 'port' ? keys(b, { n: 18, d: 0.12, kw: 0.026 }) : typewriter(b, { at: [0, 0.0, 0.02] }))));
        at(a + 0.032, () => mug(b, { at: [0, 1.06, 0.13], ry: a * 9, tint: a > 0.3 ? 'bottle' : 'cream' }));
      }
      at(mid - 0.05, () => telephone(b, { at: [0, 1.06, 0.12] }));
      at(mid + 0.06, () => bookRow(b, { at: [0, 1.06, 0.13], w: 0.5, d: 0.16, seed: side === 'port' ? 3 : 8 }));
      for (const s of [-1, 1]) at(mid + s * 0.125, () => readingLamp(b, { at: [0, 1.06, 0.11] }));
      at(a0 + 0.012, () => speakingTube(b, { at: [0, 0, 0.98], h: 1.25, text: side === 'port' ? 'TRAMS' : 'STORES', cork: side !== 'port' }));
    }
  });
}

/** A shelf of a desk in each gallery, where two people do something with switches. */
function niches(b) {
  for (const [x, z, ry] of NICHES)
    b.at({ x, y: H[2], z, ry }, () => {
      b.box('walnut', { at: [0, 0.72, 0.3], size: [2.3, 0.05, 0.6], bevel: 0.012 });
      for (const s of [-1, 1]) b.box('burl', { at: [s * 1.08, 0, 0.3], size: [0.08, 0.72, 0.56], bevel: 0.01, skip: 'y-' });
      b.box('burl', { at: [0, 0.77, 0.06], size: [2.2, 0.75, 0.1], bevel: 0.012 });
      for (let i = 0; i < 30; i++) jewel(b, { at: [(i % 10) * 0.19 - 0.855, 1.4 - Math.floor(i / 10) * 0.15, 0.112], r: 0.014, tint: i % 4 ? 0xffb648 : 0xff5a3c, on: (i * 11) % 7 < 3 }); // prettier-ignore
      for (let i = 0; i < 10; i++) b.lathe('brass', { at: [i * 0.19 - 0.855, 0.94, 0.112], rot: [PI / 2, 0, 0], profile: [[0.016, 0], [0.012, 0.02], [0.006, 0.022], [0.009, 0.055], [0, 0.058]], seg: 7 }); // prettier-ignore
      sconce(b, { at: [0, 1.72, 0.02], r: 0.13, out: 0.2, power: 4, range: 6 });
      label(b, x > 0 ? 'LAMPS. Please leave some on.' : 'DOORS. Knock.', { at: [0, 0.84, 0.113], h: 0.05, w: 0.7, bg: '#efe6d2', fg: '#3a2a1e', px: 110 }); // prettier-ignore
      b.wall({ at: [0, 0, 0.3], size: [2.3, 1.5, 0.62], noNav: true, surf: 'wood' });
    });
}

/** The little bubble: a second level on a stalk beside the big one, for how far her nose is up. */
function helmExtras(b, W) {
  const f = W.F.helm.bubble;
  b.at({ x: f.x, y: f.y, z: f.z, ry: f.ry }, () => {
    b.cyl('brass', { at: [0.93, -0.34, 0], r: 0.016, h: 0.18, seg: 8, caps: false });
    W.little = level(b, { at: [0.93, 0.06, 0], w: 0.42, live: true });
    label(b, 'LITTLE', { at: [0.93, -0.13, 0.06], h: 0.034, w: 0.17, bg: '#c79a45', fg: '#1b1d1c', px: 60 });
    label(b, 'LARGE', { at: [0, -0.13, 0.062], h: 0.034, w: 0.17, bg: '#c79a45', fg: '#1b1d1c', px: 60 });
  });
}

/** A dial on a brass stand at the far corner of the plot table. The cloth is not built here: it moves. */
function clothStand(b, W) {
  const [x, y, z] = CLOTH;
  b.at({ x, y, z, ry: 0.72 }, () => {
    b.lathe('brass', { profile: [[0.17, 0], [0.16, 0.025], [0.05, 0.06], [0.024, 0.1], [0.022, 0.9], [0.05, 0.96]], seg: 14, crease: 0.9 });
    b.at({ y: 1.1, rx: -0.5 }, () => {
      b.cyl('brass', { at: [0, 0, -0.06], rot: [PI / 2, 0, 0], r: 0.17, h: 0.12, seg: 22 });
      dial(b, { at: [0, 0, 0.062], r: 0.155, needle: 0.93, red: 0.0, text: 'ANSWERS' });
      W.cloth = frameOf(b, [0, 0, 0.0]);
    });
    b.wall({ at: [0, 0, 0], size: [0.3, 1.3, 0.3], noNav: true, see: true });
  });
}

/** What people have left about. Every one of these belongs to somebody with a line about it. */
function desktops(b) {
  b.at({ z: C }, () => {
    const front = (a, r, y, fn) => spoke(b, a, r, fn, y);
    front(-0.93, R[0], H[1], () => mug(b, { at: [0, 1.06, 0.13], ry: 0.4, tint: 'oxblood' }));
    front(-0.335, R[1], H[2], () => onSlope(b, () => headphones(b, { at: [0.3, 0, 0.0], ry: -0.4 })));
    front(0.6, R[1], H[2], () => mug(b, { at: [0, 1.06, 0.13], ry: 2.4, tint: 'ochre' }));
    front(0.33, R[1], H[2], () => telephone(b, { at: [0, 1.06, 0.13] }));
    // what to draw, where whoever draws it can see it
    front(0.46, R[1] + 0.02, H[2], () => onFace(b, () => {
      b.box('brass', { at: [0, -0.075, 0], size: [1.24, 0.15, 0.012], bevel: 0.004 });
      label(b, 'WIND FOR TODAY\nLark    Sigh    Kettle    Breeze    Puff', { at: [0, 0, 0.0135], h: 0.13, w: 1.2, bg: '#f3ead6', fg: '#2a1c14', px: 150 });
    })); // prettier-ignore
    front(0.665, R[0], H[1], () => bookRow(b, { at: [0, 1.06, 0.13], w: 0.34, d: 0.16, seed: 5 }));
  });
}

// ---- places ----------------------------------------------------------------------------------------------------------------
function marks(L, F) {
  const m = (n, x, y, z, yaw = 0) => L.mark(n, x, y, z, yaw);
  const o = (n, p) => L.mark(n, p.x, p.y, p.z, p.yaw);
  m('start', 0.55, Y, 42.15, 0.5);
  m('l-stroud', -0.62, Y, 41.25, PI + 0.72);
  m('l-badge', -0.18, Y, 41.55, PI + 0.72);
  m('l-stroud-out', -2.9, Y, 38.1, -0.4);
  m('ante', 0, Y, 38.4, 0);
  m('ante-door', 0, Y, 30.4, 0);
  m('in', 0, Y, 24.6, 0);
  m('carpet', 0, Y, 21, 0);
  m('top', 0, Y, 16.6, 0);
  m('lift-out', 0, Y, 41.6, PI);
  m('a-steps', -1.7, Y, 17.2, 0.1); // Ambry at the head of the steps
  m('a-organ', -6.4, Y, 20.4, 0.6); // beside his bench
  m('a-desk', -1.9, 0, -11.2, -0.5);
  m('o-lift', 1.1, Y, 24.4, 0.2);
  m('table', F.plot.stand.x, F.plot.stand.y, F.plot.stand.z, 0);
  o('fight', on(-0.12, 17.2, 1)); // behind the table, whatever the pilot was doing
  o('g-one', on(-1.02, 21, 2, -0.4));
  m('v-a', -2.2, Y, 16.2, 0.35);
  m('v-b', 2.2, Y, 16.2, -0.2);
  o('sweep-a', on(-0.95, 15.4, 1, 0.6));
  o('sweep-b', on(-1.05, 21.4, 2, 0.4));
  L.zone('bridge', [-23, -1, -28, 23, 15, 26.4]);
  L.zone('threshold', [-3, Y - 0.5, 20, 3, Y + 3, 26.2]);
}
