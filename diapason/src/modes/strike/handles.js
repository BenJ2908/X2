// The things on the desk that can be taken hold of: what each weighs, where the hand goes, what it says and what it sounds like.
import * as THREE from 'three';
import { Pull } from './pull.js';
import { clamp } from '../../core/util.js';

const V = () => new THREE.Vector3();
const _q = new THREE.Quaternion();
const _n = V();
const PI = Math.PI;
const BAR = 0.5146; // from the lyre's foot to its ivory bar

/** Turn a hand by a radians about one of the axes of `on`. */
function roll(on, axis, a, q) {
  on.getWorldQuaternion(_q);
  _n.copy(axis).applyQuaternion(_q);
  q.premultiply(_q.setFromAxisAngle(_n, a));
}
const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

/**
 * m: { G, desk, hands, o, play(name, vol, rate, at) }. Each handle is
 * { id, text, stand, pull, grips: { right, left }, second (where the other hand joins in), base, local(x, v), write(x), r, px }
 */
export function makeHandles(m) {
  const { G, desk, hands, play } = m;
  const { s, F } = desk;
  const hard = [0.78, 1, 1.12][G.save?.data?.difficulty ?? 1] ?? 1;
  const buzz = (h, l, ms) => G.input.rumble?.(h, l, ms);
  const { rest = -0.12, pull = 0.75 } = F.lever;
  const tilt = (x) => rest + (pull - rest) * x;

  const key = {
    id: 'key',
    text: 'Turn the key',
    stand: 'keys',
    spin: true, // you go round it, not along it
    r: 0.055,
    px: 44,
    base: desk.keys[0].base,
    local: (x, v) => v.set(0, 0, 0.1),
    write: (x) => (s.keys[0] = x),
    pull: new Pull({
      rate: 0.62,
      slow: 0.4,
      loose: 34,
      load: (x) => (x > 0.8 ? 0 : 4 + 15 * x) * hard,
      catches: [{ id: 'slack', at: 0.17, w: 0.05, f: 9 }, { id: 'give', at: 0.6, w: 0.1, f: 27 * hard, give: 1.2, lock: true }],
      onCatch(c) {
        if (c.id === 'slack') return play('tick', 0.5, 0.75, key.base), buzz(0, 0.25, 30);
        play('key_turn', 0.9, 0.9, key.base);
        buzz(0.5, 0.4, 90);
      },
      onEnd: (e) => e && play('click', 0.6, 0.6, key.base),
    }),
  };
  const twist = (on, sign) => (q) => roll(on, Z, (0.5 - s.keys[on === key.base ? 0 : 1]) * 2.1 * sign, q);
  key.grips = { left: hands.grip({ on: key.base, at: [0, 0, 0.104], f: [0.12, 0.5, -0.86], p: [1, 0, 0.12], pose: 'pinch', by: 'pinch', left: true, bend: twist(key.base, 1) }) };
  key.main = 'left';

  const glass = {
    id: 'glass',
    text: 'Lift the glass',
    stand: 'glass',
    r: 0.05,
    px: 40,
    base: desk.cover,
    local(x, v) {
      const a = (F.cover.open ?? -1.72) * x;
      return v.set(0, 0.012 * Math.cos(a) - 0.256 * Math.sin(a), 0.012 * Math.sin(a) + 0.256 * Math.cos(a));
    },
    write: (x) => (s.cover = x),
    main: 'right',
    pull: new Pull({
      rate: 0.6,
      loose: 24,
      drag: 44,
      load: (x) => 1.5 + 19 * Math.cos(1.72 * x),
      onEnd(e, v) {
        play('glass_note', e ? 0.12 : 0.1 + 0.2 * clamp(v), e ? 0.62 : 0.8, glass.base);
        play('click', e ? 0.5 : 0.7, e ? 0.8 : 0.55, glass.base);
        buzz(0, 0.35, 40);
      },
    }),
  };
  glass.grips = { right: hands.grip({ on: desk.lid, at: [0, 0.012, 0.257], f: [0.25, -0.3, -0.92], p: [0, -1, 0.3], pose: 'pinch', by: 'pinch', bend: (q) => roll(desk.lid, X, 0.75 * s.cover, q) }) };

  const stop = {
    id: 'stop',
    text: 'Draw the stop',
    stand: 'stop',
    r: 0.05,
    px: 44,
    base: desk.knobBase,
    local: (x, v) => v.set(0, 0, 0.07 + (F.knob.travel ?? 0.06) * x),
    write: (x) => (s.knob = x),
    main: 'right',
    pull: new Pull({
      rate: 0.55,
      slip: 9,
      loose: 60,
      drag: 34,
      catches: [{ at: 0.8, w: 0.18, f: 20 * hard, give: 1.6, lock: true }],
      onCatch() {
        play('stop', 1, 0.82, stop.base);
        buzz(0.45, 0.5, 70);
      },
    }),
  };
  stop.grips = { right: hands.grip({ on: desk.knob, at: [0, 0, 0.056], f: [-0.12, 0.42, -0.9], p: [-0.25, -0.86, -0.4], pose: 'claw', by: 'claw' }) };

  const over = (sx) => ({ on: desk.lever, at: [sx * 0.072, BAR, 0], f: [0, 0.32, -0.95], p: [0, -0.95, -0.32], pose: 'bar', by: 'palm', r: 0.0235, left: sx < 0, bend: (q) => roll(desk.lever, X, -0.62 * (pull - rest) * s.lever, q) });
  const lever = {
    id: 'lever',
    text: 'Pull the lever',
    stand: 'lever',
    r: 0.1,
    px: 56,
    base: desk.leverBase,
    local: (x, v) => v.set(0.05, Math.cos(tilt(x)) * BAR, Math.sin(tilt(x)) * BAR),
    write: (x) => (s.lever = x),
    main: 'right',
    second: 0.3,
    grips: { right: hands.grip(over(1)), left: hands.grip(over(-1)) },
    pull: new Pull({
      rate: 0.34,
      slow: 0.72,
      loose: 95,
      drag: 105, // it will not be hurried
      ticks: 12,
      load: (x) => (7 + 31 * Math.pow(clamp(x), 1.5)) * hard,
      catches: [{ id: 'over', at: 0.88, w: 0.085, f: 15, give: 4.4, lock: true }],
      onTick(n, v) {
        play('click', 0.34 + 0.03 * n, 0.52 + 0.02 * n + (v < 0 ? -0.08 : 0), lever.base);
        buzz(0.05 + 0.02 * n, 0.18, 26);
      },
      onCatch() {
        play('clamp_release', 0.8, 0.62, lever.base);
        play('lever', 0.9, 0.7, lever.base);
        buzz(1, 0.6, 180);
      },
      onEnd: (e, v) => play('door_heavy', e ? 0.5 : 0.1 + 0.2 * clamp(v), e ? 1.35 : 1.9, lever.base),
    }),
  };

  const jam = {
    id: 'jam',
    text: 'Jam the yoke',
    stand: 'yoke',
    r: 0.07,
    px: 48,
    base: desk.yoke,
    local: (x, v) => v.set(0, 0.13 + 0.21 * (1 - x), 0),
    write: (x) => (s.jam = x),
    main: 'right',
    second: 0.35,
    pull: new Pull({
      rate: 0.42,
      slow: 0.55,
      loose: 30,
      drag: 48,
      ticks: 9,
      load: (x) => (x < 0.52 ? 3 : 3 + 50 * (x - 0.52)) * hard,
      catches: [{ id: 'mouth', at: 0.54, w: 0.05, f: 10 }, { id: 'in', at: 0.87, w: 0.09, f: 17, give: 4, lock: true }],
      onTick: (n) => n > 4 && (play('tick', 0.5, 0.5 + 0.03 * n, jam.base), buzz(0.1, 0.2, 26)),
      onCatch(c) {
        if (c.id === 'mouth') return play('ring_dull', 0.35, 1.5, jam.base), buzz(0.2, 0.3, 40);
        play('clamp_release', 1, 0.8, jam.base);
        play('latch', 1, 0.6, jam.base);
        buzz(1, 1, 200);
      },
      onEnd: (e) => e && play('ring_dull', 0.7, 0.7, jam.base),
    }),
  };

  const door = {
    id: 'door',
    text: 'Open the little door',
    stand: 'kneel',
    r: 0.07,
    px: 48,
    base: desk.doorBase,
    local(x, v) {
      const a = (F.door.open ?? -1.9) * x;
      return v.set(0.282 * Math.cos(a) + 0.012 * Math.sin(a), -0.016, 0.012 * Math.cos(a) - 0.282 * Math.sin(a));
    },
    write: (x) => (s.door = x),
    main: 'right',
    pull: new Pull({
      rate: 0.75,
      slip: 3,
      loose: 14,
      load: (x) => (x < 0.06 ? 6 : 1 - 2 * x),
      catches: [{ at: 0.06, w: 0.06, f: 34 * hard, give: 0.3 }],
      onCatch(c) {
        c.off = true;
        play('latch', 0.9, 0.7, door.base);
        play('hatch', 0.35, 1.5, door.base);
        buzz(0.5, 0.5, 80);
      },
      onEnd: (e) => play('click', 0.6, e ? 0.5 : 0.7, door.base),
    }),
  };
  door.grips = { right: hands.grip({ on: desk.door, at: [0.284, -0.02, 0.014], f: [-0.25, 0.18, -0.95], p: [-0.5, -0.85, 0], pose: 'pinch', by: 'pinch', bend: (q) => roll(desk.door, Y, 0.9 * s.door, q) }) };

  const card = {
    id: 'card',
    text: 'Feed in a card',
    stand: 'kneel',
    r: 0.09,
    px: 56,
    i: 0,
    get base() {
      return desk.cards[card.i].parent;
    },
    local: (x, v) => v.set(0, 0, 0.18 - 0.185 * x),
    write: (x) => (s.cards[card.i] = x),
    main: 'right',
    pull: new Pull({ rate: 0.62, loose: 16, drag: 30, load: () => 3, slip: 2, catches: [{ at: 0.3, w: 0.05, f: 9, lock: true }] }),
  };
  const held = desk.cards.map((c, i) => hands.grip({ on: c, at: [-0.088, i % 2 ? 0.006 : -0.004, 0], f: [0.93, 0.36, 0], p: [0, 0, -1], pose: 'pinch', by: 'pinch' }));
  Object.defineProperty(card, 'grips', { get: () => ({ right: held[card.i] }) });

  const lyre = {
    id: 'lyre',
    text: 'Turn it round',
    stand: 'lyre',
    r: 0.07,
    px: 48,
    base: desk.leverBase,
    local(x, v) {
      const a = PI * x;
      const z = Math.sin(a) * 0.118;
      const t = tilt(s.lever);
      return v.set(0.118 * Math.cos(a), BAR * Math.cos(t) - z * Math.sin(t), BAR * Math.sin(t) + z * Math.cos(t));
    },
    write: (x) => (s.turn = x),
    main: 'right',
    pull: new Pull({
      rate: 0.36,
      slow: 0.5,
      loose: 40,
      drag: 78,
      ticks: 10,
      load: (x) => (x < 0.5 ? 6 + 34 * x : -12) * hard,
      catches: [{ id: 'out', at: 0.05, w: 0.05, f: 14 }, { id: 'over', at: 0.5, w: 0.16, f: 18, give: 1.2, lock: true }],
      onTick: (n) => (play('tick', 0.42, 0.62 + 0.012 * n, lyre.base), buzz(0.06, 0.2, 26)),
      onCatch(c) {
        play(c.id === 'out' ? 'latch' : 'clamp_release', c.id === 'out' ? 0.6 : 0.9, c.id === 'out' ? 1 : 0.55, lyre.base);
        buzz(c.id === 'out' ? 0.3 : 1, 0.5, c.id === 'out' ? 60 : 200);
      },
      onEnd: (e) => e && play('stop', 0.9, 0.6, lyre.base),
    }),
  };
  lyre.grips = { right: hands.grip({ on: desk.lever, at: [0.108, BAR, 0], f: [-0.2, 0.2, -0.95], p: [-0.25, -0.95, -0.1], pose: 'bar', by: 'palm', r: 0.0235, deep: 0.082, bend: (q) => roll(desk.lever, Y, PI * 0.82 * s.turn, q) }) };

  const all = { key, glass, stop, lever, jam, door, card, lyre };
  for (const h of Object.values(all)) {
    h.at = V(); // what to point at, kept up to date by tip()
    h.on = false;
    const { pull: p } = h;
    h.start = () => {
      for (const c of p.catches) c.past = false;
      p.set(0);
    };
  }
  /** What goes into the yoke decides how it is held. */
  all.arm = (what) => {
    const on = desk.jamWith(what);
    const long = what === 'pipe';
    jam.grips = {
      right: hands.grip({ on, at: [0, long ? 0.17 : 0.052, 0], f: [-0.6, 0.05, -0.8], p: [-0.8, 0, 0.6], pose: 'pole', by: 'palm', r: long ? 0.0285 : 0.0165 }),
      left: long
        ? hands.grip({ on, at: [0, 0.33, 0], f: [0.6, 0.05, -0.8], p: [0.8, 0, 0.6], pose: 'pole', by: 'palm', r: 0.0285, left: true })
        : hands.grip({ on, at: [-0.02, 0.362, 0], f: [0.45, 0.1, -0.88], p: [0, -1, -0.1], pose: 'rest', by: 'palm', r: 0.012, left: true }),
    };
  };
  return all;
}
/** Where a handle is when it has travelled x, in the world. */
export function tip(h, x, out) {
  h.base.updateWorldMatrix(true, false);
  return h.local(x, out).applyMatrix4(h.base.matrixWorld);
}
