// The fight. Three ways in, and the player chooses which to shut first:
//   the ramp      the tender's own people, a wave at a time, as long as it is there
//   the gangway   through Shutter One on to the west gallery; pulled away when One has come half way down
//   the rails     Ticks, through Shutter Three, along the overhead rails, dropping where they like; none once Three is shut
// Waves wait for the last one to be dealt with and then a little longer: that is when to crank.
import { makeRng } from '../../core/util.js';
import { until } from '../../actors/brains/job.js';
import { Mover } from '../../world/mover.js';
import { makeShip } from '../../gfx/ships.js';
import { smooth } from '../../core/util.js';
import { EAST, LIP, RAIL_Y, UP, WEST, WHALE } from './map.js';

const GANG = { x: -26, z0: -46.2, z1: -55.4 };
const CROSS = -45; // where the transfer rail runs from side to side
const NEXT = { x: -26.6, y: 8.6, z: -64.5, away: 60 }; // the one that is queuing, outside Shutter One, with its gangway out

/** One more for a group. (S.spawn answers with everybody in it, the first comers first.) */
export const one = (S, group, kind, at, o) => S.spawn(group, [[kind, at, o]]).at(-1);

/**
 * Do this first, then arrive as usual. Nobody is talked out of it half way down a ramp or along a rail, and somebody who has been
 * knocked about on the way goes on from where they were: steps(e, at) gets a note to itself, { n: 0 }, to keep its place in.
 */
export function first(e, steps) {
  const { arrive } = e;
  const at = { n: 0 };
  e.entering = true;
  e.become = () => {};
  e.arrive = function* () {
    yield* steps(e, at);
    e.entering = false;
    delete e.become;
    delete e.arrive;
    e.o = { ...e.o, from: null, drop: 0 };
    yield* arrive.call(e);
  };
}
/** Walk through these points in turn. */
export function* through(e, at, pts) {
  for (; at.n < pts.length; at.n++) yield* e.go(pts[at.n], { direct: true, run: true, near: 0.6, sec: 5 });
}

export class Siege {
  constructor(S, L, W) {
    Object.assign(this, { S, L, W, G: L.G });
    this.rng = makeRng('siege');
    this.on = true;
    this.pulled = false;
    this.gang = new Mover(L, {
      at: [GANG.x, UP - 0.04, (GANG.z0 + GANG.z1) / 2],
      build: plank,
      cols: [
        { c: [0, -0.08, 0], h: [0.62, 0.08, (GANG.z0 - GANG.z1) / 2], surf: 'wood' },
        { c: [0, 1.2, -4.4], h: [0.7, 1.2, 0.1], see: true, shot: false },
      ],
    });
    this.gang.root.visible = false;
    // another tender, waiting its turn. It is the one that puts the gangway across
    this.next = makeShip(L.G, 'tender', { crew: false, fine: false, plume: false, outside: true, bd: L.backdrop });
    this.root = this.next.root;
    this.root.rotation.y = Math.PI * 0.93;
    this.root.visible = false;
    this.near = { k: 0, to: 0, t: 0 };
    this.lines = {};
    this.lull = 99; // the first lot is not kept waiting
    this.gullet();
    L.add(this);
  }
  update(dt) {
    if (this.alive) this.lull = 0;
    else this.lull += dt;
    const n = this.near;
    n.t += dt;
    n.k += Math.sign(n.to - n.k) * Math.min(Math.abs(n.to - n.k), dt / (n.to ? 5 : 7));
    const k = smooth(n.k);
    const r = this.root;
    r.visible = n.k > 0.001;
    if (r.visible) r.position.set(NEXT.x - (1 - k) * 26, NEXT.y + Math.sin(n.t * 0.5) * 0.12 - (1 - k) * 3, NEXT.z - (1 - k) * NEXT.away);
  }
  dispose() {
    this.next.dispose?.();
  }
  /**
   * Straight down its throat. A clapper that goes off inside the tender rings everybody waiting in there like a dinner service, and
   * nobody gets up for a while. Nobody says that this can be done.
   */
  gullet() {
    const { L, G } = this;
    this.deaf = 0;
    L.addTarget({
      pos: { x: WHALE.x, y: WHALE.y - 0.2, z: WHALE.z + 1.4 },
      r: 1.5,
      team: 'quiet',
      surf: 'felt',
      onHit: (h) => {
        if (h.kind !== 'clapper' || this.S.time < this.deaf || this.W.whale.state !== 'docked') return;
        this.deaf = this.S.time + 13;
        const at = { x: WHALE.x, y: WHALE.y - 0.4, z: WHALE.z + 6 };
        G.fx?.ring?.(at, { r: 5, color: 0x3ff0d0, life: 0.9, normal: { x: 0, y: 0, z: 1 } });
        G.fx?.burst?.('dust', at, { r: 3.5, dir: { x: 0, y: 0, z: 1 } });
        G.audio?.at?.('bell', at, { vol: 1, range: 120, rate: 0.45 });
        G.audio?.at?.('impact_felt', at, { vol: 1, range: 90, rate: 0.5 });
        this.S.shake(0.3);
        this.W.whale.shiver?.();
        this.onDeaf?.();
      },
    });
  }
  get alive() {
    return ['ramp', 'gallery', 'rails'].reduce((n, g) => n + this.S.alive(g), 0);
  }
  /** Is there room for so many more? And once the last of them is down nobody comes for a while: a fight has to breathe. */
  room(n) {
    const most = [5, 6, 9][this.G.save?.data?.difficulty ?? 1];
    return this.alive ? this.alive + n <= most : this.lull > 5;
  }
  get shut() {
    return this.W.home.filter(Boolean).length;
  }
  /** Once each: the first time something new happens. */
  once(name, lines) {
    if (this.lines[name]) return;
    this.lines[name] = true;
    this.S.hush(); // a warning does not wait for somebody to finish a story
    this.S.talk(lines);
  }

  // ---- the ramp --------------------------------------------------------------------------------------------------------
  /** One of the people in the tender gets up, goes down the ramp and joins in. */
  down(kind, i, o = {}) {
    const from = this.W.whale.seat(i);
    const side = ((i % 3) - 1) * 3.4;
    const e = one(this.S, 'ramp', kind, { x: side, y: 0, z: LIP + 4 + (i % 2) * 2, yaw: Math.PI }, { from, ...o });
    first(e, (_, at) => through(e, at, [{ x: from.x * 0.6, y: 0, z: LIP - 4 }, { x: from.x * 0.8 + side * 0.2, y: 0, z: LIP + 1.8 }])); // prettier-ignore
    return e;
  }
  async wave(list, gap = 1.1) {
    const { S } = this;
    for (let i = 0; i < list.length && this.on; i++) {
      const [kind, o] = Array.isArray(list[i]) ? list[i] : [list[i]];
      this.down(kind, i, o);
      await S.wait(gap * (kind === 'muffler' ? 1.6 : 1));
    }
  }
  async ramp(waves, lull = 9) {
    const { S } = this;
    for (let n = 0; this.on; n++) {
      const w = waves(n);
      if (!w) return;
      await S.until(() => !this.on || (S.time > this.deaf && this.room(w.length)));
      await this.wave(w);
      const t = S.time;
      await S.until(() => !this.on || S.alive('ramp') <= (S.time - t > 22 ? 2 : 0));
      if (!this.on) return;
      await S.wait(lull);
    }
  }

  /** They have had enough for now: everybody who can still stand goes back up the ramp at a run. Resolves when the deck is empty. */
  async recall() {
    const { S, L } = this;
    this.stop();
    const all = ['ramp', 'rails', 'gallery'].flatMap((g) => (S.groups.get(g) || []).filter((e) => !e.down && !e.dead));
    all.forEach((e, i) => {
      const seat = this.W.whale.seat(i % 6);
      e.leaveSpot?.();
      e.fly = e.aiming = e.watch = false;
      e.crouch = 0;
      e.foe = null;
      first(e, function* () {
        yield* e.go({ x: ((i % 3) - 1) * 0.9, y: 0, z: LIP + 2.4 }, { run: true, near: 1.3, sec: 15 });
        yield* e.go({ x: seat.x * 0.6, y: 0, z: LIP - 4 }, { direct: true, run: true, near: 0.8, sec: 4 });
        e.retire();
        L.remove(e);
      });
      e.state = 'arriving';
      e.job.start('arrive', e.arrive());
    });
    const t = S.time;
    await S.until(() => !this.alive || S.time > t + 12);
  }

  // ---- the gangway ---------------------------------------------------------------------------------------------------------
  /** The next one in the queue comes alongside. Resolves when it is near enough for a gangway. */
  async queue(now) {
    if (this.pulled) return;
    this.near.to = 1;
    if (now) this.near.k = 1;
    await this.S.until(() => this.near.k > 0.97 || this.pulled);
  }
  extend(now) {
    if (this.pulled) return;
    this.gang.root.visible = true;
    const z = (GANG.z0 + GANG.z1) / 2;
    if (now) return;
    this.gang.pos.z = z - 11;
    this.gang.moveTo([GANG.x, UP - 0.04, z], 1.6);
    this.S.sound('breach_drag', { x: GANG.x, y: UP, z: GANG.z0 }, { vol: 0.8, range: 70 });
  }
  /** Shutter One has come down as far as the gangway: it goes, and whoever is on it goes with it. */
  pull() {
    if (this.pulled) return;
    this.pulled = true;
    this.near.to = 0;
    this.S.sound('breach_drag', { x: GANG.x, y: UP, z: GANG.z0 }, { vol: 1, range: 70 });
    this.gang.moveTo([GANG.x, UP - 2, -70], 1.1).then(() => (this.gang.root.visible = false));
    for (const e of this.S.groups.get('gallery') || []) if (!e.down && e.pos.z < -46.6) e.retire?.();
  }
  across(kind, i, o = {}) {
    const from = { x: GANG.x, y: UP + 0.02, z: GANG.z1 + 1.4, yaw: Math.PI };
    const post = { x: -29.9, y: UP, z: -36 + (i % 3) * 5, yaw: Math.PI };
    const e = one(this.S, 'gallery', kind, post, { from, ...o });
    first(e, (_, at) => through(e, at, [{ x: GANG.x, y: UP, z: GANG.z0 + 1.6 }, { x: -29.4, y: UP, z: -43.6 }])); // prettier-ignore
    return e;
  }
  async gallery(squads, lull = 16) {
    const { S, W } = this;
    for (let n = 0; this.on && !this.pulled; n++) {
      const list = squads(n);
      if (!list) return;
      await S.until(() => !this.on || this.pulled || this.room(list.length));
      for (let i = 0; i < list.length && this.on && !this.pulled; i++) {
        this.across(list[i], i);
        await S.wait(1.3);
      }
      if (n === 0) this.once('gallery', W.T.hold_gallery);
      await S.until(() => !this.on || this.pulled || !S.alive('gallery'));
      await S.wait(lull);
    }
  }

  // ---- the rails ----------------------------------------------------------------------------------------------------------------
  /** A Tick, in through Shutter Three and along the rails to somewhere over your head. */
  bead(i) {
    const { S, G, L } = this;
    const P = G.player.pos;
    const x = P.x < 0 ? WEST : EAST;
    const y = RAIL_Y + 0.24;
    const z = Math.max(-40, Math.min(34, P.z + this.rng.range(-7, 5)));
    const way = [
      { x: EAST, z: CROSS },
      { x, z: CROSS },
      { x, z },
    ];
    const land = L.phys.floor(x, z, 6, 9) ?? 0;
    const e = one(S, 'rails', 'tick', { x, y: land, z, yaw: 0 }, { from: { x: EAST, y, z: -54 - i * 1.6, yaw: Math.PI } });
    e.fly = true;
    e.o.onDown = () => (e.fly = false);
    first(e, function* (_, at) {
      for (; at.n < way.length; at.n++) {
        const p = way[at.n];
        yield () => {
          const [dx, dz] = [p.x - e.pos.x, p.z - e.pos.z];
          const d = Math.hypot(dx, dz);
          if (d < 0.25) return true;
          const v = Math.min(9.5, d * 12);
          e.vel.set((dx / d) * v, 0, (dz / d) * v);
          e.wantYaw = Math.atan2(-dx, -dz);
          return false;
        };
      }
      e.vel.set(0, 0, 0);
      e.crouch = 1;
      e.sound('tick_coil', { range: 40 });
      yield 0.35;
      e.crouch = 0;
      e.fly = false;
      e.grounded = false;
      yield until(() => e.grounded, 4);
      e.sound('tick_land', { range: 30 });
      G.fx?.burst?.('dust', e.pos, { r: 0.6 });
      yield 0.2;
    });
    return e;
  }
  async rails(counts, lull = 18) {
    const { S, W } = this;
    for (let n = 0; this.on && !W.home[2]; n++) {
      const k = counts(n);
      if (!k) return;
      // the first two come whatever else is going on: whoever starts with this shutter would never meet them
      await S.until(() => !this.on || W.home[2] || (!n && this.alive < 5) || this.room(k));
      for (let i = 0; i < k && this.on && !W.home[2]; i++) {
        this.bead(i);
        await S.wait(0.55);
      }
      if (n === 0) S.wait(2).then(() => this.once('rails', W.T.hold_rails));
      await S.until(() => !this.on || W.home[2] || !S.alive('rails'));
      await S.wait(lull);
    }
  }
  /** Nobody else is coming. What is there may finish what it is doing. */
  stop() {
    this.on = false;
  }
}

function plank(b) {
  const len = GANG.z0 - GANG.z1;
  for (let i = 0; i < 5; i++) b.box('walnut', { at: [-0.48 + i * 0.24, -0.06, 0], size: [0.225, 0.07, len], tint: 0x6b4a30, bevel: 0.012 });
  for (let i = 0; i < 12; i++)
    b.box('leather', { at: [0, 0.005, -len / 2 + 0.5 + i * 0.76], size: [1.16, 0.035, 0.08], tint: 0xc8a06a, bevel: 0.01 });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) b.cyl('brass', { at: [s * 0.62, -0.02, -len / 2 + 0.6 + i * 1.6], r: 0.018, h: 0.95, seg: 6 });
    b.box('felt', { at: [s * 0.62, 0.9, 0], size: [0.05, 0.07, len - 1], tint: 0x474f78, bevel: 0.02 });
  }
}
