// Things that go wrong for whoever is standing next to them. Three carts of fuel that ring like a glass before they burst, two loads
// hanging by one hook each, and four joints in the steam main. All of it belongs to the station, so it may be as loud as it likes:
// what the player sets off counts as theirs, shoves them if they are close, and never does them much harm.
import { Mover } from '../../world/mover.js';
import { chain } from '../../gfx/decks/works/common.js';
import { clamp } from '../../core/util.js';
import { LIP } from './map.js';

const CARTS = [
  { x: 7.4, z: -27.4, ry: 0.5 },
  { x: -15.2, z: -32.2, ry: -0.7 },
  { x: 16.8, z: -31.2, ry: 1.9 },
];
const LOADS = [
  { x: 3.4, z: -24.4 },
  { x: -5.6, z: -29.2 },
];
/** Joints, and which way they let go. */
const JOINTS = [
  { x: -30.9, y: 1.5, z: -39.2, d: [1, -0.12, 0.25] },
  { x: 30.9, y: 1.5, z: -37.2, d: [-1, -0.12, 0.2] },
  { x: 12.6, y: 1.35, z: -45.9, d: [0.35, -0.1, 1] },
  { x: -30.9, y: 7.4, z: -27.6, d: [1, -0.1, -0.9] },
];

export class Trouble {
  constructor(L, W) {
    this.L = L;
    this.G = L.G;
    this.W = W;
    this.carts = CARTS.map((c) => this.cart(c));
    this.loads = LOADS.map((c) => this.load(c));
    this.joints = JOINTS.map((c) => this.joint(c));
    this.t = 0;
    L.add(this);
  }

  // ---- fuel ------------------------------------------------------------------------------------------------------------
  cart({ x, z, ry }) {
    const m = new Mover(this.L, { at: [x, 0, z], ry, build: cart, cols: [{ c: [0, 0.75, 0], h: [1.35, 0.75, 0.55] }] }); // prettier-ignore
    const c = { m, x, z, fuse: 0, leak: null };
    const at = { x, y: 0.95, z };
    c.target = this.L.addTarget({
      pos: at,
      r: 0.95,
      hp: 46,
      team: 'quiet',
      surf: 'metal',
      onHit: () => {
        if (c.leak || c.fuse) return;
        c.leak = this.G.fx?.steam?.({ x, y: 1.4, z }, { x: 0.3, y: 1, z: 0.1 }, { size: 0.5 });
      },
      onBreak: (h) => this.light(c, h.by),
    });
    return c;
  }
  /** It has been hit enough. It says so for a second first, rising, which is time for a sensible person to leave. */
  light(c, by) {
    if (c.fuse) return;
    c.fuse = 1.05;
    c.by = by;
    this.G.audio?.at?.('ring', c.m.pos, { vol: 1, range: 70, rate: 0.8 });
    this.G.audio?.at?.('charge', c.m.pos, { vol: 0.9, range: 60, rate: 1.2 });
    // the Quiet are sensible people; they are only not very quick
    for (const e of this.L.actors) if (e.team === 'quiet' && !e.down && Math.hypot(e.pos.x - c.x, e.pos.z - c.z) < 5.5) e.sound?.('spotted', { range: 30 }); // prettier-ignore
  }
  burst(c) {
    const { G } = this;
    const at = { x: c.x, y: 0.9, z: c.z };
    c.gone = true;
    c.leak?.stop?.();
    this.L.phys.remove(c.m.cols[0]);
    c.m.cols.length = 0;
    G.combat.blast({ at, r: 6.4, dmg: 230, push: 13, team: 'player', by: c.by || G.player, kind: 'clapper', self: 0.12, sound: 'blast' });
    G.audio?.at?.('metal_crash', at, { vol: 0.9, range: 90, rate: 0.8 });
    G.fx?.burst?.('dust', at, { r: 4 });
    c.fly = { vy: 9.5, w: 5.4, vx: (c.x > 0 ? 1 : -1) * 1.4 };
    this.W.coats.rock(0.5);
  }

  // ---- loads ---------------------------------------------------------------------------------------------------------------
  load({ x, z }) {
    const HANG = 6.6;
    const m = new Mover(this.L, { at: [x, HANG, z], ry: 0.3, build: bundle });
    const up = new Mover(this.L, { at: [x, HANG + 2.5, z], build: hook });
    const l = { m, up, x, z, y: HANG };
    l.target = this.L.addTarget({
      pos: { x, y: HANG + 2.75, z },
      r: 0.62,
      hp: 20,
      team: 'quiet',
      surf: 'metal',
      onBreak: (h) => this.drop(l, h.by),
    });
    return l;
  }
  drop(l, by) {
    if (l.gone) return;
    l.gone = true;
    l.target.off = true;
    this.G.audio?.at?.('coupler_break', l.up.pos, { vol: 1, range: 80 });
    l.m.moveTo([l.x, 0.02, l.z], 0.72, { ease: 'fall', ry: 0.9 }).then(() => {
      const at = { x: l.x, y: 0.5, z: l.z };
      this.G.combat.blast({
        at,
        r: 3.9,
        dmg: 420,
        push: 9,
        team: 'player',
        by: by || this.G.player,
        kind: 'blast',
        self: 0.1,
        sound: 'crane_drop',
      });
      this.G.fx?.burst?.('dust', at, { r: 3 });
      // and there it stays: something else to stand behind
      l.col = this.L.phys.addDynamic({ type: 'box', c: [l.x, 0.85, l.z], h: [1.05, 0.85, 1.05], surf: 'cloth' });
      this.L.phys.touch(l.col);
    });
    l.up.moveTo([l.x, l.y + 3.4, l.z], 0.5);
  }

  // ---- steam ---------------------------------------------------------------------------------------------------------------
  joint({ x, y, z, d }) {
    const n = Math.hypot(...d);
    const j = { at: { x, y, z }, dir: { x: d[0] / n, y: d[1] / n, z: d[2] / n }, on: 0, rest: 0, tick: 0 };
    new Mover(this.L, { at: [x, y, z], ry: Math.atan2(j.dir.x, j.dir.z), build: (b) => flange(b, y) });
    j.target = this.L.addTarget({
      pos: j.at,
      r: 0.36,
      hp: 1e9,
      team: 'quiet',
      surf: 'metal',
      onHit: (h) => this.open(j, h.by),
    });
    return j;
  }
  open(j, by) {
    if (j.on > 0 || j.rest > 0) return;
    j.on = 4.5;
    j.by = by || this.G.player;
    this.G.audio?.at?.('steam_burst', j.at, { vol: 1, range: 70 });
    j.jet = this.G.fx?.steam?.(j.at, j.dir, { size: 2.1 });
    j.loop = this.G.audio?.loop?.(`w2:joint${this.joints.indexOf(j)}`, 'steam', j.at, { vol: 0.9, range: 45 });
  }
  shutJoint(j) {
    j.jet?.stop?.();
    j.loop?.stop?.(0.5);
    j.jet = j.loop = null;
    j.rest = 9; // the main has to build up again
  }
  /** Whoever is in the way of it goes the way it is going. */
  scald(j) {
    for (const e of this.L.actors) {
      if (e.team !== 'quiet' || e.down || e.dead) continue;
      const [x, y, z] = [e.pos.x - j.at.x, e.pos.y + 0.9 - j.at.y, e.pos.z - j.at.z];
      const along = x * j.dir.x + y * j.dir.y + z * j.dir.z;
      if (along < 0 || along > 8) continue;
      if (Math.hypot(x - j.dir.x * along, y - j.dir.y * along, z - j.dir.z * along) > 0.7 + along * 0.2) continue;
      e.hurt({ dmg: 22, dir: j.dir, by: j.by, team: 'player', kind: 'blast', push: 5, from: j.at, at: e.center(), part: 'body' });
    }
  }

  update(dt) {
    if (!dt) return;
    this.t += dt;
    for (const c of this.carts) {
      if (c.fuse > 0) {
        const k = 1 - clamp((c.fuse -= dt) / 1.05);
        const s = 1 + 0.12 * k + 0.05 * k * Math.sin(this.t * 60);
        c.m.root.scale.set(s, 1 + 0.3 * k, s);
        if (c.fuse <= 0) this.burst(c);
      } else if (c.fly) this.tumble(c, dt);
    }
    for (const j of this.joints) {
      j.rest -= dt;
      if (j.on <= 0) continue;
      j.on -= dt;
      if ((j.tick -= dt) <= 0) {
        j.tick = 0.4;
        this.scald(j);
      }
      if (j.on <= 0) this.shutJoint(j);
    }
    this.sway();
  }
  /** What is left of a cart goes up, turns over, and comes down on its back. */
  tumble(c, dt) {
    const r = c.m.root;
    const f = c.fly;
    f.vy -= 17 * dt;
    c.m.pos.y += f.vy * dt;
    c.m.pos.x += f.vx * dt;
    r.rotation.z += f.w * dt;
    if (c.m.pos.y > 1.15 || f.vy > 0) return;
    c.m.pos.y = 1.15;
    r.rotation.z = Math.PI;
    r.scale.set(1.08, 0.82, 1.08);
    c.fly = null;
    this.G.audio?.at?.('metal_crash', c.m.pos, { vol: 0.8, range: 70 });
    this.G.fx?.burst?.('dust', { x: c.m.pos.x, y: 0.1, z: c.z }, { r: 1.6 });
  }
  sway() {
    this.loads.forEach((l, i) => {
      if (l.gone) return;
      l.m.root.rotation.z = Math.sin(this.t * 0.9 + i * 2) * 0.025;
      l.m.root.rotation.x = Math.sin(this.t * 0.7 + i) * 0.02;
    });
  }
  /** Before an engine is lit indoors: nothing may hang in the way, and nothing may be standing where the tender will go. */
  tidy() {
    for (const l of this.loads) if (!l.gone) this.drop(l);
    for (const c of this.carts) if (!c.gone && !c.fuse && Math.abs(c.x) < 9 && c.z < LIP + 6) this.light(c);
  }
}

/** The kit's fuel cart, plainer, and in the red that means what it says. */
function cart(b) {
  const lie = { rot: [0, 0, Math.PI / 2], seg: 22 };
  for (const x of [-0.78, 0.78])
    for (const z of [-0.5, 0.5]) {
      b.cyl('rubber', { at: [x, 0.25, z - 0.06], r: 0.25, h: 0.12, bevel: 0.03, rot: [Math.PI / 2, 0, 0], seg: 16 });
      b.cyl('enamel', { at: [x, 0.25, z + 0.055 * Math.sign(z) - 0.01], r: 0.12, h: 0.03, rot: [Math.PI / 2, 0, 0], seg: 12, tint: 'mustard' });
    }
  b.box('enamel', { at: [0, 0.3, 0], size: [2.1, 0.12, 0.8], tint: 'soot', bevel: 0.03 });
  b.cyl('enamel', { at: [0.98, 0.92, 0], r: 0.48, h: 1.96, bevel: 0.1, ...lie, tint: 'coral' });
  for (const x of [-0.62, 0.1, 0.82]) b.cyl('brass', { at: [x, 0.92, 0], r: 0.492, h: 0.07, ...lie });
  b.cyl('enamel', { at: [-0.18, 0.92, 0], r: 0.488, h: 0.22, ...lie, tint: 'cream' });
  b.cyl('brass', { at: [-0.3, 1.36, 0], r: 0.13, h: 0.16, seg: 14 });
  b.torus('enamel', { at: [-0.3, 1.58, 0], R: 0.15, r: 0.022, tubeSeg: 6, seg: 16, tint: 'coral' });
  b.cyl('brass', { at: [0.42, 1.36, 0], r: 0.05, h: 0.14, seg: 8 });
  // the dial: it has been in the red since the summer
  b.cyl('brass', { at: [0.42, 1.6, -0.04], r: 0.13, h: 0.07, rot: [Math.PI / 2, 0, 0], seg: 18 });
  b.cyl('enamel', { at: [0.42, 1.6, 0.032], r: 0.105, h: 0.006, rot: [Math.PI / 2, 0, 0], seg: 18, tint: 'cream' });
  b.box('enamel', { at: [0.46, 1.62, 0.042], size: [0.1, 0.014, 0.006], rot: [0, 0, 0.5], tint: 'coral' });
  b.tube('leather', { path: [[-0.98, 0.7, 0.2], [-1.25, 0.5, 0.3], [-1.2, 0.14, 0.4], [-0.7, 0.1, 0.62], [0.3, 0.06, 0.66]], r: 0.035, radial: 6, bend: 0.14, tint: 0x3a2c24 }); // prettier-ignore
  b.tube('steel', {
    path: [
      [1.05, 0.4, -0.3],
      [1.4, 0.85, -0.3],
      [1.4, 0.85, 0.3],
      [1.05, 0.4, 0.3],
    ],
    r: 0.025,
    radial: 6,
    bend: 0.1,
  });
}
/** Eleven days of washing in a net. */
function bundle(b) {
  const bags = [[-0.45, 0.46, -0.4, 0.58], [0.5, 0.46, -0.35, 0.56], [-0.4, 0.48, 0.5, 0.58], [0.48, 0.46, 0.46, 0.58], [0, 1.1, 0, 0.7], [0.35, 1.32, 0.4, 0.42], [-0.45, 1.3, -0.3, 0.44]]; // prettier-ignore
  const tints = [0xe9dcc2, 0xc9d6cf, 0xe3c8a0, 0xd8d3c4, 0xeee4d0, 0xb9c8c4, 0xd9b48f];
  bags.forEach(([x, y, z, r], i) => b.sphere('cloth', { at: [x, y - r * 0.82, z], r, sy: 0.82, seg: 14, rings: 8, tint: tints[i] }));
  const cord = { tint: 0x7a5a3a };
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    const path = [[x * 0.15, 0.02, z * 0.15], [x * 0.84, 0.3, z * 0.84], [x * 0.84, 1.05, z * 0.84], [x * 0.3, 1.95, z * 0.3], [0, 2.42, 0]]; // prettier-ignore
    b.tube('leather', { path, r: 0.03, radial: 5, bend: 0.2, ...cord });
  }
  for (const [y, R] of [[0.4, 1.02], [1.05, 1]]) b.torus('leather', { at: [0, y, 0], R, r: 0.026, tubeSeg: 5, seg: 24, ...cord }); // prettier-ignore
  b.torus('brass', { at: [0, 2.5, 0], R: 0.1, r: 0.026, tubeSeg: 6, seg: 14, rot: [Math.PI / 2, 0, 0] });
}
/** The one hook it hangs by, striped so that you cannot say nobody told you, and a chain to the roof. */
function hook(b) {
  for (let i = 0; i < 4; i++) b.cyl('enamel', { at: [0, 0.1 + i * 0.15, 0], r: 0.24, h: 0.15, seg: 14, tint: i % 2 ? 'mustard' : 'ink' });
  b.cyl('enamel', { at: [0, 0.7, 0], r: 0.3, r2: 0.12, h: 0.2, seg: 14, tint: 'oxide' });
  b.sphere('glowing', { at: [0, -0.07, 0], r: 0.09, seg: 10, rings: 6, tint: 0xff5a2a, power: 5 });
  chain(b, [0, 0.9, 0], [0, 17.2, 0], { r: 0.09 });
}
/** Two plates and six bolts that somebody has been meaning to look at, and the main behind them. */
function flange(b, y) {
  const across = { rot: [Math.PI / 2, 0, 0], seg: 16 };
  b.tube('enamel', { path: [[0, 0.02 - y, -0.42], [0, 4.1, -0.42]], r: 0.11, radial: 12, tint: 0x9c8f78 }); // prettier-ignore
  b.cyl('enamel', { at: [0, 0, -0.42], r: 0.1, h: 0.32, ...across, tint: 0x9c8f78 });
  b.cyl('brass', { at: [0, 0, -0.12], r: 0.2, h: 0.08, ...across });
  b.cyl('enamel', { at: [0, 0, -0.03], r: 0.24, h: 0.05, ...across, tint: 'coral' });
  b.cyl('brass', { at: [0, 0, 0.03], r: 0.13, h: 0.12, ...across });
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    b.cyl('steel', { at: [Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0.02], r: 0.026, h: 0.06, rot: [Math.PI / 2, 0, 0], seg: 6 });
  }
}
