// Fifty-two people in this room, he says. These are the ones you can see from the door. All of them are very good at something, and would
// like you to notice without having to be told.
import * as THREE from 'three';
import { bentChair } from '../../gfx/decks/front/crewprops.js';
import { clamp, makeRng, smooth } from '../../core/util.js';
import T from '../../story/lines/w5.js';
import { Live } from './live.js';
import { BACK, CHAIRS, H, NICHES, SEAT, Y, on } from './map.js';
import { Organist } from './manuals.js';

const PI = Math.PI;
const chair = (i, turn = 0) => {
  const [a, r, tier] = CHAIRS[i];
  return Object.assign(on(a, r, tier, turn), { chair: i });
};
/** Next to where somebody sits, and in under the edge of the desk. */
const beside = (p, s = 0.62, f = 0.34) => ({
  x: p.x + Math.cos(p.yaw) * s - Math.sin(p.yaw) * f,
  y: p.y,
  z: p.z - Math.sin(p.yaw) * s - Math.cos(p.yaw) * f,
  yaw: p.yaw,
});
const NEVER = ['ambry', 'cobb', 'lightowler']; // some people do not get down on floors

/** id, what they look like, where, and the rest for S.npc(). `rest`: what they do while he plays. */
const STAFF = [
  ['mate', 'pilot', chair(0), { do: 'type', seat: SEAT, seed: 2, name: 'Helm, second hand' }],
  ['gunsA', 'gunner', chair(1), { do: 'type', seat: SEAT, seed: 3, name: 'Guns' }],
  ['gunsB', 'gunner', on(0.86, 13.7, 1), { do: 'drink', held: 'mug', seed: 1, name: 'Guns, from two' }],
  ['plotter', 'clerk', { x: 1.78, y: H[1], z: -0.5, yaw: 1.45 }, { do: 'type', height: 0.98, seed: 3, name: 'Plotter' }],
  ['earphones', 'clerk', chair(3), { do: 'type', seat: SEAT, seed: 0, name: 'Earphones' }],
  ['under', 'tuner', chair(4), { do: 'type', seat: SEAT, seed: 2, name: 'Wind, below' }],
  ['tramsA', 'rigger', chair(5), { do: 'type', seat: SEAT, seed: 0, name: 'Trams' }],
  ['tramsB', 'clerk', chair(6), { do: 'sit', held: 'book', seat: SEAT, seed: 3, name: 'Trams, spare' }],
  ['returnsA', 'clerk', chair(7), { do: 'type', seat: SEAT, seed: 0, name: 'Returns' }],
  ['returnsB', 'medic', chair(8), { do: 'type', seat: SEAT, seed: 1, name: 'Returns, again' }],
  ['lamps', 'rigger', { x: NICHES[0][0] - 0.95, y: H[2], z: NICHES[0][1], yaw: -PI / 2 }, { do: 'work', seed: 2, name: 'Lamps' }],
  ['doors', 'tuner', { x: NICHES[1][0] + 0.95, y: H[2], z: NICHES[1][1], yaw: PI / 2 }, { do: 'work', seed: 0, name: 'Doors' }],
  ['tansley', 'cook', { x: -5.2, y: Y, z: 24.6, yaw: 0.4 }, { do: 'idle', held: 'tray', seed: 1, name: 'Mrs Tansley', tea: true }],
  ['brass', 'rigger', { x: 5.4, y: 0, z: -9.6, yaw: 0.8 }, { do: 'sweep', wander: 2.6, seed: 3, name: 'Brass' }],
  ['lookout', 'pilot', { x: -5.6, y: 0, z: -23.7, yaw: 0.1 }, { do: 'watch', seed: 3, name: 'Lookout' }],
  ['relief', 'gunner', { x: -11.6, y: Y, z: 26.05, yaw: 0 }, { do: 'sleep', seat: 0.45, seed: 2, name: 'Relief', glance: false }],
];
/** Round with the tray: every desk, in the order of who complains. */
const TEA = [
  { x: -5.2, y: Y, z: 24.6, yaw: 0.4 },
  { x: 5.6, y: Y, z: 21.6, yaw: 0.6 },
  on(0.36, 21.6, 2),
  on(0.62, 14.6, 1),
  on(-0.62, 14.6, 1),
  on(-0.36, 21.6, 2),
];

export class People {
  constructor(S, L, W) {
    Object.assign(this, { S, L, W, all: new Map() });
    this.lean = 0;
    const add = (id, who, at, o = {}) => {
      const n = S.npc(who, at, o);
      this.all.set(id, n);
      n.was = { do: o.do || 'idle', held: o.held || null, at };
      return n;
    };
    const say = (id) => ({ talk: T.crew[id], chat: T.murmur[id] });
    this.helm = add('helm', 'helm', 'b.crew.helm', { do: 'drink', held: 'mug', alert: 'duck', ...say('helm') });
    this.signals = add('signals', 'signals', chair(2), { do: 'type', seat: SEAT, alert: 'duck', ...say('signals') });
    this.wind = add('wind', 'wind', 'b.crew.wind', { do: 'idle', held: 'clipboard', alert: 'duck', ...say('wind') });
    this.obuya = add('obuya', 'obuya', 'b.crew.plot', { do: 'idle', held: 'pencil', alert: 'duck', talk: T.crew.obuya });
    this.ambry = add('ambry', 'ambry', this.bench(), { do: 'sit', seat: this.benchHigh, alert: 'stay', glance: false });
    this.hands = new Organist(this.ambry.body, W.organ);
    for (const [id, who, at, o] of STAFF) {
      const more = o.tea ? { route: TEA.map((p) => ({ at: p, wait: [4, 7] })), pace: 1.05 } : {};
      add(id, who, at, { alert: 'duck', ...say(id), ...o, ...more });
    }
    this.vergers();
    L.add({ update: (dt) => this.update(dt), dispose: () => this.hands.dispose() });
  }
  get(id) {
    return this.all.get(id);
  }
  /** The two on the door, who have known each other a long time without ever agreeing to. */
  vergers() {
    const V = this.W.ante.vergers;
    const at = (f, s) => ({ x: f.x + s * 0.1, y: Y, z: f.z + 0.5, yaw: PI });
    const put = (who, f, s) => {
      const n = this.S.npc(who, at(f, s), { do: 'idle', alert: 'stay' });
      this.all.set(who, n);
      n.was = { do: 'idle', held: null, at: at(f, s) };
      return n;
    };
    this.cobb = put('cobb', V[0], 1);
    this.lightowler = put('lightowler', V[1], -1);
  }
  // ---- him ------------------------------------------------------------------------------------------------------------------
  bench(turn = 0) {
    const f = this.W.F.organ.seat;
    this.benchHigh = f.y - Y;
    return { x: f.x, y: Y, z: f.z, yaw: f.ry + turn };
  }
  /** On the bench: 'keys' to play, 'round' to talk to somebody. */
  sit(how = 'keys') {
    const a = this.ambry;
    a.o.glance = how === 'keys' ? false : undefined;
    a.set('sit', { at: this.bench(how === 'keys' ? 0 : -1.05), seat: this.benchHigh });
    this.hands.play(how === 'keys' && !!this.playing);
    return a;
  }
  play(on = true) {
    this.playing = on;
    this.hands.play(on);
  }
  // ---- everybody ------------------------------------------------------------------------------------------------------------
  /** He is playing. Nobody has been told to stop; they have. Nobody looks round. */
  still(on = true) {
    for (const [id, n] of this.all) {
      if (n === this.ambry || id === 'cobb' || id === 'lightowler' || id === 'relief' || n.gone) continue;
      n.o.glance = on ? false : undefined;
      if (on) {
        n.hushed = true;
        if (n.talk) n.setTalk(null);
        if (n.use) n.use.off = true;
        n.lines = null;
        const seated = n.o.seat > 0;
        n.route = null;
        n.set(seated ? 'sit' : 'idle', {});
        n.watchFor(seated ? null : this.high);
      } else if (n.hushed) {
        n.hushed = false;
        n.watchFor(null);
        if (n.use) n.use.off = false;
        n.setTalk(T.crew[id] || null);
        this.back(id);
      }
    }
  }
  /** Back to whatever it was. */
  back(id) {
    const n = this.all.get(id);
    if (!n || n.gone) return;
    const o = { at: n.was.at };
    if (id === 'tansley') o.route = TEA.map((p) => ({ at: p, wait: [4, 7] }));
    n.set(n.was.do, o);
    if (id === 'brass') n.range = 2.6;
  }
  /** Anyone who isn't armed, on the floor, please. */
  duck() {
    for (const [id, n] of this.all) {
      if (NEVER.includes(id) || n.gone) continue;
      n.o.glance = false;
      const p = n.was.at;
      if (id === 'relief') continue; // on at four
      n.set('hide', p.chair === undefined ? { at: n.pos.clone(), route: null } : { at: beside(p) });
    }
  }
  /** Up again, one after another. Each picks up a chair, and nobody remarks on it. */
  up() {
    this.mouth(false);
    let wait = 0.8;
    for (const [id, n] of this.all) {
      if (NEVER.includes(id) || id === 'relief' || n.gone) continue;
      n.o.glance = undefined;
      const { chair: c } = n.was.at;
      if (c === undefined) {
        this.back(id);
        continue;
      }
      n.set('idle', {});
      this.S.wait((wait += 0.55)).then(() => {
        this.W.chairs.raise(c);
        this.S.wait(0.9).then(() => this.back(id));
      });
    }
  }
  /** Talking, all of them, as hard as they can, and nothing comes out. */
  mouth(on = true) {
    this.shouting = on;
    if (!on) for (const n of this.all.values()) n.talking = false;
  }
  update(dt) {
    this.hands.update(dt);
    const { trim } = this.W;
    const P = this.S.G.player;
    let i = 0;
    for (const n of this.all.values()) {
      i++;
      if (this.shouting && !n.down && n !== this.ambry && n.chore !== 'sleep') n.talking = Math.sin(this.S.time * (1.9 + (i % 5) * 0.23) + i * 2.1) > -0.35;
      // they stand up straight, whichever way up the floor is
      const r = n.body?.root;
      if (!r || !trim) continue;
      const k = trim.on ? 0.75 : 0;
      if (k || r.rotation.z || r.rotation.x) {
        if (r.rotation.order !== 'ZXY') r.rotation.order = 'ZXY';
        r.rotation.z = trim.roll * k;
        r.rotation.x = -trim.pitch * k;
      }
    }
    void P;
  }
}

/** Chairs that go over when people get up in a hurry. */
export class Chairs extends Live {
  constructor(S, L) {
    super(L, [0, 3.4, 6]);
    this.S = S;
    this.mesh = this.many((b) => bentChair(b, { tint: 0x7c2f28 }), CHAIRS.length);
    const rnd = makeRng('w5 chairs');
    this.list = CHAIRS.map(([a, r, tier, turn]) => {
      const p = on(a, r, tier, turn);
      const away = 0.5 + rnd() * 0.6;
      const dir = a + rnd() * 1.6 - 0.8;
      return {
        p, side: rnd() > 0.5 ? 1 : -1, back: rnd() > 0.4, late: 0.2 + rnd() * 0.6, spin: (rnd() - 0.5) * 2.4, k: 0, goal: 0, wait: 0,
        to: [p.x + Math.sin(dir) * away, p.y, p.z + Math.cos(dir) * away],
      }; // prettier-ignore
    });
    this.write();
  }
  /** Over they go. now: at once, for a restart after it has happened. */
  knock(now = false) {
    for (const c of this.list) Object.assign(c, { goal: 1, wait: now ? 0 : c.late, k: now ? 1 : c.k });
    this.write();
  }
  raise(i) {
    this.list[i].goal = 0;
  }
  move(dt) {
    let moved = false;
    for (const c of this.list) {
      if (c.k === c.goal || (c.wait -= dt) > 0) continue;
      const was = c.k;
      c.k = clamp(c.k + (c.goal ? dt / 0.45 : -dt / 0.8));
      moved = true;
      if (was < 0.9 && c.k >= 0.9) this.S.sound('impact_wood', c.p, { vol: 0.8, rate: 0.8, range: 30 });
      if (was > 0.1 && c.k <= 0.1) this.S.sound('footlocker', c.p, { vol: 0.25, rate: 1.3, range: 18 });
    }
    if (moved) this.write();
  }
  write() {
    this.list.forEach((c, i) => {
      const k = smooth(c.k);
      _e.set(c.back ? k * 1.52 : 0, c.p.yaw + PI + c.spin * k, c.back ? 0 : c.side * k * 1.5, 'YXZ');
      const y = c.p.y + Math.sin(k * PI) * 0.16 + k * (c.back ? 0.21 : 0.19);
      _p.set(c.p.x + (c.to[0] - c.p.x) * k, y, c.p.z + (c.to[2] - c.p.z) * k);
      this.mesh.setMatrixAt(i, _m.compose(_p, _q.setFromEuler(_e), ONE));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const ONE = new THREE.Vector3(1, 1, 1);
export { BACK };
