// The punch hall and the tool crib: where forty people hang up their coats and one of them is always early.
import { Toy } from '../../../world/toys.js';
import { clamp, makeRng, smooth } from '../../../core/util.js';
import { sign, gauge } from '../../kit.js';
import { arc, isModel, loft, pairs, post, rivets, strut, tone, trios, wear } from './common.js';
import { place } from './ironwork.js';
import { deskLamp } from './echo-props.js';

const LW = 0.46; // locker width, height above its plinth, depth
const LH = 1.84;
const LD = 0.5;
const PLINTH = 0.13;
/** Where locker i of n is: the middle of its door sill, in the frame of the bay. */
export const lockerAt = (i, n) => [(i - (n - 1) / 2) * LW, PLINTH, LD];

/** Both. One locker door, centred, facing +z, origin at its sill. o: tint, n (number; static only), name (static only) */
export function lockerDoor(b, o = {}) {
  const w = LW - 0.022;
  const h = LH - 0.02;
  const tint = tone(b, o.tint || 'bottle');
  b.box('enamel', { at: [0, 0.01, 0.0], size: [w, h, 0.02], tint, bevel: 0.007 });
  b.box('enamel', { at: [0, 0.1, 0.012], size: [w - 0.1, 1.02, 0.012], tint, bevel: 0.006, skip: 'z-' });
  for (let k = 0; k < 4; k++)
    strut(b, 'enamel', [-0.12, 1.62 + k * 0.045, 0.012], [0.12, 1.62 + k * 0.045, 0.012], {
      w: 0.03,
      t: 0.012,
      up: [0, -0.6, 0.8],
      tint: 'ink',
      skip: [0],
    });
  b.box('brass', { at: [w * 0.36, 0.94, 0.015], size: [0.034, 0.15, 0.012], bevel: 0.004, skip: 'z-' });
  strut(b, 'brass', [w * 0.36, 1.05, 0.034], [w * 0.36, 0.97, 0.05], { w: 0.018, t: 0.012, up: [0, 0, 1], caps: true });
  b.box('brass', { at: [0, 1.36, 0.01], size: [0.17, 0.14, 0.012], bevel: 0.004, skip: 'z-' });
  if (isModel(b)) return b.box('enamel', { at: [0, 1.375, 0.017], size: [0.14, 0.11, 0.002], tint: 'cream', bevel: 0 });
  if (o.n !== undefined) sign(b, String(o.n), { at: [0, 1.375, 0.0135], h: 0.11, w: 0.14, style: 'small' });
  if (o.name) sign(b, o.name, { at: [0, 1.235, 0.0075], h: 0.075, w: 0.24, style: 'small' });
}
/** Lockers in a row, backs to the wall. o: at (floor at the wall), ry, n (6), first (1), tint, open: { 37: 1.2 } (angle), gap: [40] (no door: hang
 * one with Hinged at lockerAt(i, n)),
 *  names: { 38: 'O. PELL' }, coats: { 40: 'mustard' } (seen in open ones) */
export function lockerBay(b, o) {
  const n = o.n || 6;
  const first = o.first || 1;
  const w = n * LW;
  const tint = o.tint || 'bottle';
  b.at(place(o), () => {
    b.box('walnut', { at: [0, 0, LD / 2], size: [w + 0.02, PLINTH, LD - 0.05], bevel: 0.012, skip: 'y- z-' });
    b.box('enamel', { at: [0, PLINTH + LH, LD / 2 + 0.008], size: [w + 0.05, 0.07, LD + 0.04], tint, bevel: 0.02, skip: 'z-' });
    b.box('brass', { at: [0, PLINTH + LH + 0.07, LD / 2], size: [w, 0.012, LD - 0.02], bevel: 0.003, skip: 'y- z-' });
    const open = (i) => o.open?.[first + i] || o.gap?.includes(first + i);
    for (let i = 0; i <= n; i++) {
      const x = (i - n / 2) * LW;
      const seen = i === 0 || i === n || open(i) || open(i - 1);
      b.box('enamel', {
        at: [x, PLINTH, seen ? LD / 2 : LD - 0.03],
        size: [0.02, LH, seen ? LD - 0.01 : 0.05],
        tint,
        bevel: 0,
        skip: 'y- y+ z-',
        seg: seen ? 0.5 : 1.2,
      });
    }
    for (let i = 0; i < n; i++) {
      const [x, y, z] = lockerAt(i, n);
      const no = first + i;
      const door = { tint: o.tint, n: no, name: o.names?.[no] };
      if (!open(i)) {
        b.at([x, y, z], () => lockerDoor(b, door));
        b.wall({ at: [x, 0, LD / 2 - 0.1], size: [LW, PLINTH + LH, LD - 0.24], ghost: true });
        continue;
      }
      // you can see in: back, shelf, hook, whatever they left
      const q = LW / 2 - 0.01;
      b.quad('enamel', { tint, seg: 0.6, p: trios([x - q, y, 0.015, x + q, y, 0.015, x + q, y + LH, 0.015, x - q, y + LH, 0.015]) });
      b.box('enamel', { at: [x, y, LD / 2], size: [q * 2, 0.012, LD - 0.04], tint: 'ink', bevel: 0, skip: 'y-' });
      b.box('enamel', { at: [x, y + 1.5, LD / 2 - 0.02], size: [q * 2, 0.016, LD - 0.08], tint, bevel: 0 });
      b.tube('brass', { path: trios([x, y + 1.46, 0.02, x, y + 1.45, 0.12, x, y + 1.5, 0.14]), r: 0.008, radial: 5, bend: 0.03 });
      if (o.coats?.[no]) hangingCoat(b, { at: [x, y + 1.44, 0.17], tint: o.coats[no] });
      b.box('leather', { at: [x - 0.04, y + 0.012, 0.24], ry: 0.1, size: [0.09, 0.2, 0.26], tint: 'soot', bevel: 0.03 });
      b.box('cloth', { at: [x + 0.03, y + 1.516, 0.22], ry: 0.3, size: [0.24, 0.07, 0.2], tint: 'cream', bevel: 0.024 });
      if (o.open?.[no]) b.at({ x: x - LW / 2 + 0.01, y, z, ry: -o.open[no] }, () => b.at({ x: LW / 2 - 0.01 }, () => lockerDoor(b, door)));
    }
    b.wall({ size: [w, PLINTH + LH + 0.08, LD], at: [0, 0, LD / 2], noBake: true });
  });
}
/** Both. Coat on a hook, its loop at the origin. o: at, ry, tint ('mustard'), long (0.95) */
export function hangingCoat(b, o = {}) {
  const l = o.long || 0.95;
  const tint = o.tint || 'mustard';
  b.at(place(o), () => {
    loft(
      b,
      'cloth',
      [
        [-l, 0.18, 0.11, 0.01, 0],
        [-l + 0.02, 0.185, 0.115],
        [-l * 0.55, 0.15, 0.09],
        [-0.2, 0.17, 0.085],
        [-0.09, 0.13, 0.07],
        [-0.02, 0.05, 0.045],
        [0.0, 0.01, 0.01],
      ],
      { tint, seg: 9 },
    );
    for (const s of [-1, 1])
      loft(
        b,
        'cloth',
        [
          [-0.68, 0.045, 0.05, s * 0.21],
          [-0.66, 0.05, 0.055, s * 0.21],
          [-0.3, 0.055, 0.06, s * 0.185],
          [-0.13, 0.05, 0.055, s * 0.13],
          [-0.08, 0.01, 0.02, s * 0.1],
        ],
        { tint, seg: 6 },
      );
    strut(b, 'cloth', [0, -0.12, 0.076], [0.008, -l + 0.06, 0.112], { w: 0.022, t: 0.006, up: [0, 0, 1], tint: 'ink' });
  });
}
/** Row of coat pegs on a walnut board. at = middle of the board, on the wall. o: w (2), coats: [tint | null, …] one per peg */
export function coatPegs(b, o) {
  const w = o.w || 2;
  const coats = o.coats || ['mustard', null, 'slate', 'rust', null];
  b.at(place(o), () => {
    b.box('walnut', { at: [0, -0.06, 0.014], size: [w, 0.12, 0.028], bevel: 0.01, skip: 'z-' });
    coats.forEach((c, i) => {
      const x = w * (-0.5 + (i + 0.5) / coats.length);
      b.lathe('brass', {
        at: [x, 0, 0.028],
        rot: [Math.PI / 2 - 0.35, 0, 0],
        seg: 8,
        profile: pairs([0.022, 0, 0.012, 0.012, 0.01, 0.07, 0.02, 0.085, 0.014, 0.1, 0, 0.102]),
      });
      if (c) hangingCoat(b, { at: [x, 0.02, 0.12], tint: c, ry: ((i * 37) % 7) * 0.03 - 0.1 });
    });
  });
}

// ---- punch clock ----------------------------------------------------------------------------------------------------------------
const SLOT = [0, 1.2, 0.335]; // where the card goes in, in the clock's own frame
/** Rack of time cards. x = its middle. */
function cardRack(b, x, head, gaps, rng) {
  const [cols, rows] = [2, 8];
  const w = 0.42;
  b.at({ x, y: 0.86 }, () => {
    b.box('walnut', { at: [0, 0, 0.03], size: [w, 1.1, 0.06], bevel: 0.012, skip: 'z-' });
    b.box('brass', { at: [0, 0.98, 0.062], size: [w - 0.06, 0.1, 0.008], bevel: 0.003, skip: 'z-' });
    sign(b, head, { at: [0, 0.985, 0.0625], h: 0.09, w: 0.3, style: 'small' });
    for (let i = 0; i < rows; i++)
      for (let k = 0; k < cols; k++) {
        const u = (k - 0.5) * 0.19;
        const y = 0.06 + i * 0.112;
        if (!gaps(i * cols + k))
          b.box('enamel', {
            at: [u + rng() * 0.004, y + 0.026, 0.066],
            rot: [-0.13, 0, (rng() - 0.5) * 0.05],
            size: [0.15, 0.085, 0.003],
            tint: rng() < 0.2 ? 'mustard' : 'cream',
            bevel: 0,
            skip: 'z- y- x- x+',
          });
        strut(b, 'walnut', [u - 0.088, y + 0.02, 0.07], [u + 0.088, y + 0.02, 0.07], { w: 0.05, t: 0.014, up: [0, 0.25, 1], skip: [0] });
      }
  });
}
/** The clock everybody works for, standing on a cast bracket against a wall. at = floor at the wall. o: racks (true: IN on the left, OUT on the
 * right), text. new PunchClock(L, { at, ry }) gives it its lever and your card. */
export function punchClock(b, o) {
  b.at(place(o), () => {
    const w = 0.5;
    b.box('walnut', { at: [0, 0.9, 0.15], size: [w, 0.8, 0.3], bevel: 0.02, skip: 'z-', seg: 0.5 });
    b.extrude('walnut', { at: [0, 1.7, 0], shape: [...arc(0, 0, w / 2 + 0.03, 0, Math.PI, 12).map((p) => [p[0], p[1]])], d: 0.315, bevel: 0.016 });
    b.box('walnut', { at: [0, 0.84, 0.17], size: [w + 0.1, 0.07, 0.38], bevel: 0.022, skip: 'z-' });
    for (const s of [-1, 1]) {
      post(b, 'iron', [s * 0.17, 0.84, 0.03], [s * 0.17, 0.5, 0.03], { w: 0.05, t: 0.04, tint: 'ink' });
      b.tube('iron', { path: trios([s * 0.17, 0.5, 0.03, s * 0.17, 0.66, 0.22, s * 0.17, 0.84, 0.3]), r: 0.014, radial: 6, bend: 0.1, tint: 'ink' });
    }
    b.at({ y: 1.7, z: 0.315 }, () => {
      b.lathe('brass', {
        rot: [Math.PI / 2, 0, 0],
        seg: b.detail ? 24 : 16,
        crease: 0.5,
        profile: pairs([0.19, 0, 0.2, 0.02, 0.185, 0.035, 0.17, 0.03, 0.166, 0.01]),
      });
      b.screen({ at: [0, -0.168, 0.012], size: [0.336, 0.336], kind: 9, tint: 0xffe9c2, power: 4.5 });
    });
    b.box('brass', { at: [0, 0.96, 0.3], size: [0.36, 0.42, 0.018], bevel: 0.006, skip: 'z-' });
    b.box('iron', { at: [SLOT[0], SLOT[1] - 0.02, 0.31], size: [0.2, 0.06, 0.05], tint: 'ink', bevel: 0.012, skip: 'z-' });
    sign(b, o.text || 'CARD FACING YOU.\nYOU FACING THE CARD.', { at: [0, 0.99, 0.3095], h: 0.13, w: 0.3, style: 'note' });
    rivets(
      b,
      [
        [-0.16, 0.98, 0.31],
        [0.16, 0.98, 0.31],
        [-0.16, 1.36, 0.31],
        [0.16, 1.36, 0.31],
      ],
      [0, 0, 1],
      { mat: 'brass', r: 0.012 },
    );
    b.lathe('brass', {
      at: [w / 2, 1.24, 0.2],
      rot: [0, 0, -Math.PI / 2],
      seg: 12,
      profile: pairs([0.045, 0, 0.045, 0.012, 0.024, 0.02, 0.024, 0.04]),
    });
    b.light({ at: [0, 1.95, 0.75], color: 0xffe2b4, power: 1.6, range: 3, size: 0.2, noShadow: true });
    if (o.racks !== false) {
      const rng = makeRng('cards'); // the same cards every time: a level that is always built alike can keep its light
      cardRack(b, -0.62, 'IN', (i) => i === 9, rng);
      cardRack(b, 0.72, 'OUT', (i) => i !== 5 && i !== 6, rng);
    }
    b.wall({ at: [0, 0.5, 0.16], size: [o.racks === false ? w : 1.9, 1.5, 0.32], noBake: true, surf: 'wood' });
    b.wall({ at: [0, 0.9, 0.12], size: [w, 1, 0.24], ghost: true });
  });
}
/**
 * The clock's moving parts: Use puts your card in, the lever stamps it, and it goes to the IN rack. new PunchClock(L, { at, ry }) with the same
 * at and ry as punchClock(b).
 * o also: label ('Punch in'), name ('FORTY'), time ('05:51'), when, locked, onPunch(clock). done = a promise for the stamp.
 */
export class PunchClock extends Toy {
  constructor(L, o) {
    const [s, c] = [Math.sin(o.ry || 0), Math.cos(o.ry || 0)];
    const w = (x, y, z) => [o.at[0] + c * x + s * z, o.at[1] + y, o.at[2] - s * x + c * z];
    super(L, { ...o, at: w(...SLOT) });
    this.lever = this.part('punch lever', (b) => {
      strut(b, 'steel', [0.02, 0, 0], [0.02, 0.02, 0.22], { w: 0.022, t: 0.012, caps: true });
      b.sphere('walnut', { at: [0.02, 0.022, 0.24], r: 0.03, seg: 10, rings: 7 });
    });
    this.lever.position.set(0.29, 0.04, -0.135);
    this.lever.rotation.x = -0.75;
    this.card = this.part('time card', (b) => b.box('enamel', { at: [0, 0, 0], size: [0.15, 0.24, 0.003], tint: 'cream', bevel: 0 }));
    this.face(`${o.name || 'FORTY'}\nIN ${o.time || '05:51'}`, { w: 0.14, h: 0.1, d: 0.0025, parent: this.card }).position.y = 0.17;
    this.t = -1;
    this.done = new Promise((ok) => (this.ok = ok));
    this.prompt({
      label: o.label || 'Punch in',
      when: o.when,
      locked: o.locked,
      reach: 1.9,
      fn: () => {
        this.use.off = true;
        this.t = 0;
        this.sound('page');
      },
    });
    this.pose(0);
  }
  /** Seconds since Use: in by 0.45, the lever falls at 0.7, up again at 1.3, in the rack by 2.1. */
  pose(t) {
    const down = smooth(clamp(t / 0.45));
    const up = smooth(clamp((t - 1.2) / 0.3));
    const away = smooth(clamp((t - 1.5) / 0.6));
    this.card.visible = t > 0;
    this.card.position.set(
      -0.525 * away,
      0.12 - 0.16 * (down - up) - 0.115 * away + Math.sin(away * Math.PI) * 0.05,
      0.02 + 0.08 * (1 - down) - 0.262 * away + Math.sin(away * Math.PI) * 0.12,
    );
    this.card.rotation.x = -0.3 * (1 - down) - 0.13 * away;
    const pull = smooth(clamp((t - 0.62) / 0.12)) - smooth(clamp((t - 0.95) / 0.3));
    this.lever.rotation.x = -0.75 + pull * 0.95;
  }
  animate(dt) {
    if (this.t < 0 || this.t > 2.4) return;
    const was = this.t;
    this.t += dt;
    if (was < 0.74 && this.t >= 0.74) {
      this.sound('stamp');
      this.G.input?.rumble?.(0.5, 0.2, 70);
      this.o.onPunch?.(this);
      this.ok(this);
    }
    this.pose(this.t);
  }
}

// ---- the foreman ------------------------------------------------------------------------------------------------------------------
/** Steel flask, with its lid beside it full of tea. */
export function teaFlask(b, o = {}) {
  b.at(place(o), () => {
    b.lathe('enamel', {
      tint: 'bottle',
      seg: 12,
      crease: 0.6,
      profile: pairs([0, 0, 0.044, 0, 0.047, 0.008, 0.047, 0.2, 0.04, 0.225, 0.028, 0.235]),
    });
    b.lathe('steel', { seg: 12, crease: 0.6, profile: pairs([0.0475, 0.05, 0.0482, 0.053, 0.0482, 0.06, 0.0475, 0.063]) });
    b.lathe('steel', { at: [0, 0.235, 0], seg: 10, profile: pairs([0.028, 0, 0.028, 0.022, 0.022, 0.026, 0, 0.026]) });
    if (o.lid !== false)
      b.at({ x: 0.13, z: 0.05 }, () => {
        b.lathe('steel', { seg: 12, crease: 0.6, profile: pairs([0, 0, 0.034, 0, 0.041, 0.06, 0.038, 0.06, 0.036, 0.05]) });
        b.lathe('walnut', { at: [0, 0.05, 0], tint: 0xc08850, gloss: 0.1, seg: 12, profile: pairs([0.0365, 0, 0, 0.0005]) });
        b.tube('steel', { path: trios([0.038, 0.05, 0, 0.066, 0.045, 0, 0.062, 0.02, 0, 0.036, 0.014, 0]), r: 0.0045, radial: 5, bend: 0.015 });
      });
  });
}
/** Dunnock's desk: a high walnut table with a green top, nine dials (one for each string), a lamp, the tea. at = floor in the middle; he stands at
 * -z, you at +z. o: lamp (5), dials ([9 values 0..1]), wrong (9) */
export function dunnockDesk(b, o = {}) {
  const w = 2.1;
  const d = 0.9;
  const h = 0.98;
  b.at(place(o), () => {
    b.box('walnut', { at: [0, h - 0.06, 0], size: [w, 0.06, d], bevel: 0.022, seg: 0.6 });
    b.box('leather', { at: [0, h, 0.02], size: [w - 0.2, 0.006, d - 0.2], tint: 'bottle', bevel: 0.002, skip: 'y-', seg: 0.5 });
    b.box('walnut', { at: [0, h - 0.2, 0], size: [w - 0.14, 0.14, d - 0.12], bevel: 0.008, skip: 'y+' });
    for (const s of [-1, 1]) {
      b.box('walnut', { at: [s * (w / 2 - 0.3), 0.08, -0.03], size: [0.46, h - 0.28, d - 0.2], bevel: 0.014, seg: 0.7 });
      b.box('walnut', { at: [s * (w / 2 - 0.3), 0, -0.03], size: [0.42, 0.08, d - 0.26], bevel: 0, tint: 0x887060, skip: 'y- y+' });
      for (let i = 0; i < 3; i++) {
        b.box('walnut', { at: [s * (w / 2 - 0.3), 0.13 + i * 0.2, 0.32], size: [0.4, 0.17, 0.02], bevel: 0.008, skip: 'z-' });
        b.lathe('brass', {
          at: [s * (w / 2 - 0.3), 0.215 + i * 0.2, 0.33],
          rot: [Math.PI / 2, 0, 0],
          seg: 8,
          profile: pairs([0.014, 0, 0.01, 0.012, 0.02, 0.026, 0.012, 0.036, 0, 0.037]),
        });
      }
    }
    b.quad('walnut', {
      tint: 0xa08c7a,
      seg: 0.6,
      p: trios([-w / 2 + 0.53, 0.05, 0.1, w / 2 - 0.53, 0.05, 0.1, w / 2 - 0.53, h - 0.2, 0.1, -w / 2 + 0.53, h - 0.2, 0.1]),
    });
    b.at({ z: 0.1 }, () => sign(b, 'DUNNOCK\nFOREMAN, STRINGWORKS', { at: [0, 0.42, 0.001], h: 0.24, w: 0.86, style: 'plate' }));
    // nine dials along the front, tilted to whoever stands behind; the top is a rail for elbows
    const vals = o.dials || [0.5, 0.5, 0.52, 0.31, 0.5, 0.49, 0.68, 0.5, 0.94];
    b.box('walnut', { at: [0.1, h, 0.36], size: [1.64, 0.2, 0.09], bevel: 0.012, skip: 'y-' });
    b.box('brass', { at: [0.1, h + 0.2, 0.36], size: [1.68, 0.02, 0.11], bevel: 0.006 });
    b.at({ x: 0.1, y: h, z: 0.315, ry: Math.PI }, () => {
      for (let i = 0; i < 9; i++) {
        gauge(b, { at: [0.72 - i * 0.18, 0.115, 0], r: 0.056, value: vals[i], seed: i + 11, power: i + 1 === (o.wrong ?? 9) ? 2.4 : 1.3 });
        sign(b, String(i + 1), { at: [0.72 - i * 0.18, 0.012, 0.0], h: 0.03, w: 0.05, style: 'small' });
      }
    });
    // what is on it
    deskLamp(b, o.lamp ?? 5, { at: [-0.62, h + 0.006, -0.02], ry: Math.PI + 0.25 });
    b.at({ x: 0.02, y: h + 0.006, z: -0.12, ry: 0.06 }, () => {
      b.box('leather', { size: [0.62, 0.014, 0.42], tint: 'oxblood', bevel: 0.004, skip: 'y-' });
      for (const s of [-1, 1])
        b.at({ x: s * 0.148, y: 0.014, rz: s * -0.05 }, () => b.box('cloth', { size: [0.285, 0.028, 0.39], tint: 'cream', bevel: 0.01, skip: 'y-' }));
      strut(b, 'brass', [0.1, 0.05, 0.1], [0.25, 0.052, -0.02], { w: 0.01, t: 0.01, caps: true });
    });
    teaFlask(b, { at: [0.52, h + 0.006, -0.06], ry: 0.5 });
    b.at({ x: 0.84, y: h, z: -0.1, ry: -0.12 }, () => {
      for (const [i, t] of ['cream', 'mustard', 'cream', 'celadon'].entries())
        b.box('cloth', {
          at: [((i * 7) % 3) * 0.008, 0.004 + i * 0.024, 0],
          ry: ((i * 5) % 4) * 0.05 - 0.07,
          size: [0.24, 0.022, 0.32],
          tint: t,
          bevel: 0.006,
          skip: i ? undefined : 'y-',
        });
      // a stamp, resting
      b.lathe('steel', { at: [0.02, 0.1, 0.02], seg: 10, profile: pairs([0.05, 0, 0.05, 0.008, 0.02, 0.014, 0.012, 0.05, 0.02, 0.07, 0, 0.075]) });
    });
    b.at({ x: -0.9, y: h, z: 0.2 }, () => {
      b.box('walnut', { size: [0.12, 0.04, 0.1], bevel: 0.01 });
      for (const [i, k] of [0.24, 0.2, 0.165].entries()) {
        const x = -0.035 + i * 0.035;
        strut(b, 'steel', [x, 0.04, 0], [x, 0.09, 0], { w: 0.007, t: 0.007 });
        for (const s of [-1, 1]) strut(b, 'steel', [x, 0.09, s * 0.009], [x, 0.09 + k * 0.6, s * 0.012], { w: 0.007, t: 0.005, caps: 'end' });
      }
    });
    b.wall({ size: [w, h, d], noBake: true, surf: 'wood' });
    b.wall({ at: [0.1, h, 0.36], size: [1.7, 0.22, 0.12], noBake: true, noNav: true, surf: 'wood' });
    b.wall({ at: [0, 0.1, 0], size: [w - 0.2, h - 0.25, d - 0.3], ghost: true });
  });
}
const NOTES = [
  'SHIFT ROTA\nMON: FORTY\nTUE: FORTY\nWED: SEE MON',
  'DAYS SINCE\nA WRONG NOTE\n0',
  'WHOEVER TUNED\nTHE KETTLE:\nTHANK YOU',
  'CHOIR PRACTICE\nIS OPTIONAL.\nSINGING IS NOT.',
  'FOUND: ONE\nEARPLUG. LEFT.\nLIGHTLY USED.',
  'NINE IS FLAT\nAGAIN. DO NOT\nTELL IT.',
];
/** Cork board of notices. at = bottom centre on the wall. o: w (1.5), h (1), notes: [texts] */
export function noticeBoard(b, o = {}) {
  const w = o.w || 1.5;
  const h = o.h || 1;
  const notes = o.notes || NOTES;
  b.at(place(o), () => {
    b.box('cloth', { at: [0, 0, 0.012], size: [w, h, 0.02], tint: 0xb08a5c, bevel: 0, skip: 'z-', seg: 0.6 });
    for (const s of [-1, 1]) {
      b.box('walnut', { at: [0, s > 0 ? h - 0.02 : -0.03, 0.02], size: [w + 0.1, 0.05, 0.045], bevel: 0.01, skip: 'z-' });
      b.box('walnut', { at: [s * (w / 2 + 0.025), 0.02, 0.02], size: [0.05, h - 0.04, 0.044], bevel: 0.01, skip: 'z- y- y+' });
    }
    const cols = Math.ceil(notes.length / 2);
    notes.forEach((t, i) => {
      const x = w * (-0.5 + ((i % cols) + 0.5) / cols) + ((i * 13) % 5) * 0.012 - 0.024;
      const y = h * (i < cols ? 0.54 : 0.08) + ((i * 7) % 4) * 0.012;
      const tilt = (((i * 31) % 9) - 4) * 0.016;
      sign(b, t, { at: [x, y, 0.0225 + (i % 2) * 0.002], rot: [0, 0, tilt], h: h * 0.38, w: (w / cols) * 0.84, style: 'note' });
      b.sphere('brass', { at: [x - Math.sin(tilt) * h * 0.35, y + h * 0.35, 0.03], r: 0.011, seg: 6, rings: 4 });
    });
  });
}

// ---- tool crib --------------------------------------------------------------------------------------------------------------------
// tools as flat outlines (x, y), hung by the top at the origin; the same outline, fattened, is the painted shadow
const bar = (w, y0, y1) => pairs([-w, y1, w, y1, w, y0, -w, y0]);
const TOOLS = {
  spanner: {
    m: 'steel',
    d: 0.012,
    parts: [
      bar(0.014, -0.36, -0.07),
      pairs([-0.014, -0.08, 0.014, -0.08, 0.04, -0.045, 0.034, 0, 0.016, -0.022, -0.016, -0.022, -0.034, 0, -0.04, -0.045]),
      pairs([-0.03, -0.4, 0.03, -0.4, 0.034, -0.36, 0.014, -0.34, -0.014, -0.34, -0.034, -0.36]),
    ],
  },
  hammer: {
    m: 'steel',
    d: 0.03,
    parts: [pairs([-0.075, -0.045, 0.05, -0.045, 0.085, -0.02, 0.05, 0, -0.075, 0])],
    wood: [bar(0.012, -0.36, -0.045)],
  },
  fork: {
    m: 'steel',
    d: 0.01,
    parts: [bar(0.008, -0.42, -0.24), pairs([-0.034, -0.24, 0.034, -0.24, 0.034, 0, 0.02, 0, 0.02, -0.21, -0.02, -0.21, -0.02, 0, -0.034, 0])],
  },
  mallet: { m: 'leather', d: 0.09, parts: [pairs([-0.07, -0.09, 0.07, -0.09, 0.075, 0, -0.075, 0])], wood: [bar(0.014, -0.4, -0.09)] },
  pliers: {
    m: 'iron',
    d: 0.016,
    parts: [
      pairs([-0.022, -0.09, 0.022, -0.09, 0.018, -0.02, 0.004, 0, -0.004, 0, -0.018, -0.02]),
      pairs([-0.05, -0.27, -0.034, -0.27, 0.014, -0.09, -0.006, -0.07]),
      pairs([0.034, -0.27, 0.05, -0.27, 0.006, -0.07, -0.014, -0.09]),
    ],
  },
  crank: {
    m: 'brass',
    d: 0.02,
    parts: [bar(0.012, -0.3, 0), pairs([-0.012, -0.3, 0.13, -0.3, 0.13, -0.275, -0.012, -0.275])],
    wood: [pairs([0.11, -0.4, 0.14, -0.4, 0.14, -0.3, 0.11, -0.3])],
  },
};
const fat = (P, k) => {
  const c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]);
  return P.map((p) => [p[0] + Math.sign(p[0] - c[0]) * k, p[1] + Math.sign(p[1] - c[1]) * k]);
};
const flat = (b, P, z, tint) => {
  const n = P.length;
  const pos = P.flatMap((p) => [p[0], p[1], z]);
  b.mesh('enamel', {
    pos,
    nor: P.flatMap(() => [0, 0, 1]),
    uv: P.flat(),
    idx: P.slice(2)
      .flatMap((_, i) => [0, i + 1, i + 2])
      .slice(0, (n - 2) * 3),
    tint,
    gloss: 0.4,
  });
};
/** Wall of tools, each hung in front of its own painted shadow. at = bottom centre on the wall. o: w (2.4), h (1.5), gone: [slots] (only the shadow
 * is left; [5]), note, tools: [names] */
export function toolWall(b, o = {}) {
  const w = o.w || 2.4;
  const h = o.h || 1.5;
  const names = o.tools || ['spanner', 'spanner', 'hammer', 'pliers', 'fork', 'fork', 'crank', 'mallet'];
  const cols = Math.floor(w / 0.3);
  const rows = Math.floor(h / 0.56);
  const gone = o.gone || [cols + 3];
  b.at(place(o), () => {
    b.box('enamel', { at: [0, 0, 0.02], size: [w, h, 0.03], tint: 'cream', bevel: 0.006, skip: 'z-', seg: 0.7 });
    for (const y of [-0.03, h - 0.03]) b.box('walnut', { at: [0, y, 0.03], size: [w + 0.08, 0.06, 0.06], bevel: 0.014, skip: 'z-' });
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const t = TOOLS[names[(c + r * 3) % names.length]];
        const x = w * (-0.5 + (c + 0.5) / cols);
        const y = h - 0.16 - (r * (h - 0.16)) / rows;
        const s = 1 + 0.16 * ((c * 5 + r * 3) % 3) - 0.1;
        b.at({ x, y, z: 0.0355, s }, () => {
          for (const P of [...t.parts, ...(t.wood || [])]) flat(b, fan(fat(P, 0.011)), 0.0018, 0x2f3b38);
          b.cyl('brass', { at: [0, -0.012, 0], rot: [Math.PI / 2, 0, 0], r: 0.007, h: 0.05, seg: 5 });
          if (gone.includes(i)) {
            if (o.note !== false) sign(b, o.note || 'DUNNOCK\nHAS IT', { at: [0, -0.24, 0.004], rot: [0, 0, 0.06], h: 0.11, w: 0.19, style: 'note' });
            return;
          }
          b.at({ y: 0, z: 0.012, rz: (((i * 29) % 7) - 3) * 0.012 }, () => {
            for (const P of t.parts) b.extrude(t.m, { shape: ccw(P), d: t.d, bevel: 0, tint: t.m === 'leather' ? 'ochre' : undefined });
            for (const P of t.wood || []) b.extrude('walnut', { at: [0, 0, (t.d - 0.02) / 2], shape: ccw(P), d: 0.02, bevel: 0 });
          });
        });
      }
    b.wall({ at: [0, 0, 0.05], size: [w, h, 0.1], noNav: true, noBake: true });
  });
}
const area = (P) => P.reduce((a, p, i) => a + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0);
const ccw = (P) => (area(P) > 0 ? P : P.slice().reverse());
const fan = (P) => ccw(P);

/** Shelves of small bins with labels nobody agrees with. at = floor at the wall. o: w (1.8), h (2), cols, rows (6), tint */
export function binShelves(b, o = {}) {
  const w = o.w || 1.8;
  const h = o.h || 2;
  const rows = o.rows || 6;
  const cols = o.cols || Math.round(w / 0.26);
  const d = 0.34;
  const tints = ['bottle', 'mustard', 'oxide', 'bottle', 'cream', 'bottle', 'celadon'];
  const words = ['A FEW', 'SPARE A', 'SPARE B', 'NO C', 'BITS', 'TEETH', 'REEDS', 'LEFT ONES', 'RIGHT ONES', 'DO NOT', 'PINS', 'SORRY'];
  b.at(place(o), () => {
    for (const s of [-1, 1]) b.box('steel', { at: [s * (w / 2 + 0.02), 0, d / 2], size: [0.035, h, d + 0.04], tint: 'soot', bevel: 0.004 });
    b.quad('steel', { tint: 'soot', seg: 0.8, p: trios([-w / 2, 0.04, 0.012, w / 2, 0.04, 0.012, w / 2, h, 0.012, -w / 2, h, 0.012]) });
    const e = (h - 0.12) / rows;
    for (let r = 0; r <= rows; r++) {
      const y = 0.08 + r * e;
      b.box('steel', { at: [0, y - 0.02, d / 2], size: [w, 0.02, d], tint: 'soot', bevel: 0 });
      if (r === rows) break;
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        if ((i * 7) % 11 === 4) continue; // somebody has it
        const bw = w / cols - 0.02;
        const x = w * (-0.5 + (c + 0.5) / cols);
        const t = tints[(i * 3 + r) % tints.length];
        const bh = e * 0.52;
        const z = d - 0.02 + ((i * 5) % 4) * 0.012;
        b.box('enamel', { at: [x, y, z - 0.14], size: [bw, bh, 0.28], tint: t, bevel: 0.01, skip: 'y- y+ z-' });
        b.quad('iron', {
          tint: i % 3 ? 'ink' : 'rust',
          nu: 1,
          nv: 1,
          p: trios([
            x - bw / 2 + 0.01,
            y + bh * 0.8,
            z - 0.01,
            x + bw / 2 - 0.01,
            y + bh * 0.8,
            z - 0.01,
            x + bw / 2 - 0.01,
            y + bh * 0.95,
            z - 0.27,
            x - bw / 2 + 0.01,
            y + bh * 0.95,
            z - 0.27,
          ]),
        });
        if (b.detail && i % 2 === 0)
          for (let k = 0; k < 2; k++)
            b.cyl('steel', { at: [x + (k - 0.5) * 0.08, y + bh * 0.82, z - 0.08 - k * 0.04], rot: [0.5, i, 0.9], r: 0.018, h: 0.05, seg: 6 });
        if (i % 2 === r % 2) sign(b, words[(i >> 1) % words.length], { at: [x, y + bh * 0.22, z + 0.0005], h: 0.055, w: bw * 0.84, style: 'small' });
      }
    }
    b.wall({ at: [0, 0, d / 2], size: [w + 0.08, h, d], noBake: true });
    b.wall({ at: [0, 0.1, 0.12], size: [w - 0.1, h - 0.2, 0.2], ghost: true });
  });
}
/** Where gun i of n lies in a gunRack, in the rack's frame: { at: middle of the gun, on its side with the muzzle toward -x }. */
export const gunRackSlot = (i) => ({ at: [0, 0.86 + i * 0.27, 0.2] });
/** Walnut rack for long tools and pressure carbines, held level on leather-lined pegs. at = floor at the wall. o: w (1.3), n (4 places), text */
export function gunRack(b, o = {}) {
  const w = o.w || 1.3;
  const n = o.n || 4;
  const h = 0.86 + n * 0.27;
  b.at(place(o), () => {
    b.box('walnut', { at: [0, 0.6, 0.02], size: [w, h - 0.6, 0.04], bevel: 0.014, skip: 'z-', seg: 0.6 });
    b.box('cloth', { at: [0, 0.8, 0.042], size: [w - 0.1, h - 0.86, 0.008], tint: 'deepgreen', bevel: 0, skip: 'z-', seg: 0.5 });
    b.box('walnut', { at: [0, 0.52, 0.14], size: [w + 0.06, 0.08, 0.28], bevel: 0.018 });
    for (const s of [-1, 1]) {
      b.box('walnut', { at: [s * 0.38, 0, 0.13], size: [0.07, h + 0.046, 0.12], bevel: 0.012, skip: 'y-' });
      b.box('brass', { at: [s * 0.38, 0, 0.13], size: [0.085, 0.09, 0.135], bevel: 0.008, skip: 'y-' });
      for (let i = 0; i < n; i++) {
        const y = 0.86 + i * 0.27 - 0.07;
        b.extrude('walnut', {
          at: [s * 0.38 - 0.026, y, 0.17],
          ry: Math.PI / 2,
          shape: pairs([-0.13, -0.05, 0, -0.05, 0, 0.03, -0.03, 0.0, -0.1, 0.0, -0.13, 0.07]),
          d: 0.052,
          bevel: 0.006,
        });
        strut(b, 'leather', [s * 0.38, y + 0.004, 0.195], [s * 0.38, y + 0.004, 0.275], { w: 0.056, t: 0.008, tint: 'oxblood', caps: true });
      }
    }
    sign(b, o.text || 'SIGN FOR IT.\nMEAN IT.', { at: [0, 0.63, 0.0405], h: 0.13, w: 0.36, style: 'note' });
    const c = 0xffdba4;
    b.box('brass', { at: [0, h + 0.05, 0.16], size: [w * 0.7, 0.05, 0.09], bevel: 0.016 });
    b.glow('box', { at: [0, h + 0.034, 0.17], size: [w * 0.62, 0.016, 0.05], tint: c, power: 5 });
    b.light({ type: 'tube', at: [-w * 0.3, h, 0.24], to: [w * 0.3, h, 0.24], color: c, power: 2.6, range: 3, size: 0.1, noShadow: true });
    b.wall({ at: [0, 0, 0.14], size: [w, h, 0.28], noBake: true, surf: 'wood' });
  });
}
/** Counter for signing things out: walnut top, enamel front, ledger, bell. at = floor in the middle, public side +z. o: w (1.8), d (0.55), text */
export function cribCounter(b, o = {}) {
  const w = o.w || 1.8;
  const d = o.d || 0.55;
  const h = 1.02;
  b.at(place(o), () => {
    b.box('walnut', { at: [0, h - 0.05, 0], size: [w + 0.08, 0.05, d + 0.08], bevel: 0.018, seg: 0.6 });
    b.box('enamel', { at: [0, 0.1, 0], size: [w, h - 0.15, d - 0.04], tint: 'bottle', bevel: 0.02, skip: 'y- y+', seg: 0.7 });
    b.box('iron', { size: [w - 0.06, 0.1, d - 0.1], tint: 'ink', bevel: 0, skip: 'y- y+' });
    const n = Math.max(2, Math.round(w / 0.45));
    for (let i = 0; i < n; i++)
      b.box('enamel', {
        at: [w * (-0.5 + (i + 0.5) / n), 0.2, d / 2 - 0.02],
        size: [w / n - 0.09, h - 0.36, 0.016],
        tint: 'bottle',
        bevel: 0.007,
        skip: 'z-',
      });
    wear(b, 'scuffs', { at: [0, 0.12, d / 2 - 0.018], w: w * 0.7, h: 0.1 });
    b.at({ x: -0.3, y: h, ry: 0.08 }, () => {
      b.box('leather', { size: [0.5, 0.012, 0.34], tint: 'oxblood', bevel: 0.004, skip: 'y-' });
      for (const s of [-1, 1])
        b.at({ x: s * 0.118, y: 0.012, rz: s * -0.05 }, () =>
          b.box('cloth', { size: [0.226, 0.026, 0.31], tint: 'cream', bevel: 0.009, skip: 'y-' }),
        );
    });
    b.lathe('brass', {
      at: [0.45, h, 0.05],
      seg: 14,
      profile: pairs([0.055, 0, 0.055, 0.012, 0.05, 0.02, 0.048, 0.04, 0.03, 0.058, 0.008, 0.062, 0.008, 0.074, 0, 0.076]),
    });
    if (o.text !== null)
      sign(b, o.text || 'TOOLS ARE LENT.\nTHUMBS ARE YOUR OWN.', { at: [0, 0.42, d / 2 - 0.0115], h: 0.24, w: 0.9, style: 'plate' });
    b.wall({ size: [w, h, d], surf: 'wood', noBake: true });
    b.wall({ at: [0, 0.1, 0], size: [w - 0.1, h - 0.25, d - 0.2], ghost: true });
  });
}
