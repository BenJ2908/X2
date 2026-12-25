// Test pilot. Plays through the real input path: walks to objectives, uses things, fights what it can see.
// Loaded into the page by tools/play.mjs; never part of the shipped game.
import * as THREE from 'three';
import './kept.js';
import { angleDelta, clamp } from '../src/core/util.js';

export class Bot {
  /** o: { god, aim (0..1 skill), pick(options) -> index, verbose } */
  constructor(G, o = {}) {
    this.G = G;
    this.o = { god: true, aim: 0.8, ...o };
    if (!this.o.closed) for (const l of Object.values(G.levels)) delete l.soon; // decks still shut to players are open to the pilot
    this.path = null;
    this.repath = 0;
    this.useT = 0;
    this.taps = 0; // steps in which it wanted to strike, ring or load: it does so three times a second
    this.heldT = 0; // how long something has had hold of it
    this.log = [];
    this.still = 0;
    this.last = new THREE.Vector3();
    this.fireT = 0;
    this.lineT = 0;
    this.deadT = 0;
    this.killed = new Set();
    G.events.on('beat', (id) => {
      this.note('beat', id);
      this.beat = id;
      this.beatT = G.time;
    });
    G.events.on('script-error', (e) => this.note('SCRIPT ERROR', String(e?.stack || e)));
    G.events.on('mode', (n) => this.note('mode', n));
    G.events.on('died', () => this.note('died', this.where()));
    G.events.on('state', (s) => this.note('state', s.now));
    G.events.on('down', (e) => this.note('down', e.actor.kind || e.actor.who));
  }
  note(k, v) {
    this.log.push(`${this.G.time.toFixed(1)} ${k} ${v ?? ''}`);
  }
  where() {
    const p = this.G.player.pos;
    return [p.x, p.y, p.z].map((v) => v.toFixed(1)).join(',');
  }
  /** Turn the view toward a point. Returns the remaining angle. */
  aimAt(p, dt, speed = 9) {
    const P = this.G.player;
    const dx = p.x - P.eye.x;
    const dy = p.y - P.eye.y;
    const dz = p.z - P.eye.z;
    const yaw = Math.atan2(-dx, -dz);
    const pitch = Math.atan2(dy, Math.hypot(dx, dz));
    const a = angleDelta(P.yaw, yaw);
    const b = pitch - P.pitch;
    const k = 1 - Math.exp(-speed * dt);
    const z = 1 + (0.52 - 1) * P.aiming;
    const s = this.G.input.sens * z;
    this.G.input.addLook((-a * k) / s, ((-b * k) / s) * (this.G.input.invert ? -1 : 1));
    return Math.hypot(a, b);
  }
  walkTo(p, dt, look = true) {
    const { G } = this;
    const P = G.player;
    this.repath -= dt;
    const far = !this.goal || Math.hypot(this.goal.x - p.x, this.goal.z - p.z) > 0.8;
    if (far || this.repath <= 0 || !this.path) {
      this.goal = { x: p.x, y: p.y, z: p.z };
      // goal.direct(): somewhere the floor plan does not go (steep iron stairs): walk straight at it
      this.path = (G.script?.goal?.direct?.() && [p]) || G.level.nav?.path(P.pos, p) || this.stepOff(p) || [p];
      if (this.path.length > 1) this.path.shift();
      this.repath = 1.5;
    }
    let q = this.path[0];
    while (this.path.length > 1 && Math.hypot(q.x - P.pos.x, q.z - P.pos.z) < 0.45) {
      this.path.shift();
      q = this.path[0];
    }
    const dx = q.x - P.pos.x;
    const dz = q.z - P.pos.z;
    const d = Math.hypot(dx, dz) || 1e-6;
    if (look) this.aimAt({ x: q.x, y: P.eye.y, z: q.z }, dt);
    const s = Math.sin(P.yaw);
    const c = Math.cos(P.yaw);
    const wx = dx / d;
    const wz = dz / d;
    G.input.vmove.x = wx * c - wz * s;
    G.input.vmove.y = -wx * s - wz * c;
    if (this.path.length === 1 && d < 0.3) G.input.vmove.x = G.input.vmove.y = 0;
  }
  /** Standing on a crate, or anywhere else the floor does not lead to: the way from the nearest bit of floor that does. */
  stepOff(p) {
    const N = this.G.level.nav;
    const at = this.G.player.pos;
    const g = N?.node(p.x, p.y, p.z);
    let from = null;
    let near = 5;
    for (const n of g ? N.nodes : []) {
      const d = n.c === g.c ? Math.hypot(n.x - at.x, n.y - at.y, n.z - at.z) : 99;
      if (d < near) [near, from] = [d, n];
    }
    return from && N.path(from, p);
  }
  foe() {
    const { G } = this;
    const P = G.player;
    let best = null;
    let bs = 1e9;
    for (const a of G.level.actors) {
      if (a.down || a.dead || a.ghost || !G.combat.hostile('player', a.team)) continue;
      const c = a.center();
      const d = c.distanceTo(P.eye);
      const see = d < (G.script?.goal?.snipe ? 95 : 70) && G.level.phys.sees(P.eye.x, P.eye.y, P.eye.z, c.x, c.y, c.z, 2);
      const s = d + (see ? 0 : 500);
      if (s < bs) {
        bs = s;
        best = { a, d, see, c };
      }
    }
    return best;
  }
  /** Blunder about, jump at walls, and note every place where the world lets you out of it or holds you fast. */
  roam(dt) {
    const { G } = this;
    const L = G.level;
    const P = G.player;
    const r = (this.r ||= { t: 0, stuck: 0, from: new THREE.Vector3(), good: new THREE.Vector3(), leaks: new Map(), floor: Math.min(...[...L.cells.values()].map((c) => c.box?.[1] ?? 0)) });
    const jumpTo = () => {
      const nodes = L.nav?.nodes || [];
      const n = nodes[Math.floor(Math.random() * nodes.length)] || L.marks.get(L.def.start || 'start');
      P.spawn({ x: n.x, y: n.y, z: n.z, yaw: Math.random() * 6.28 });
      r.t = r.stuck = 0;
    };
    const tell = (what) => {
      const key = `${what} near ${[r.good.x, r.good.y, r.good.z].map((v) => Math.round(v)).join(',')}`;
      r.leaks.set(key, (r.leaks.get(key) || 0) + 1);
      jumpTo();
    };
    const p = P.pos;
    if (p.y < r.floor - 2.5) return tell('FELL OUT');
    if (!L.cellAt(p.x, p.y + 0.5, p.z)) return tell('OUTSIDE EVERY CELL');
    if (P.grounded) r.good.copy(p);
    r.t -= dt;
    if (r.t <= 0) {
      r.stuck = p.distanceTo(r.from) < 0.25 ? r.stuck + 1 : 0;
      if (r.stuck > 5) return tell('STUCK');
      r.from.copy(p);
      if (Math.random() < 0.12) jumpTo();
      r.t = 0.8 + Math.random() * 2.4;
      r.yaw = Math.random() * Math.PI * 2;
      r.hop = Math.random() < 0.6;
      r.run = Math.random() < 0.6;
    }
    P.yaw = r.yaw;
    G.input.vmove.y = 1;
    G.input.vmove.x = Math.sin(G.time * 1.7) * 0.5;
    if (r.run) G.input.press('sprint', true, 'bot');
    if (r.hop && Math.random() < dt * 2.5) G.input.tap('jump');
  }
  /** Before every simulated step. */
  step(dt) {
    const { G } = this;
    const I = G.input;
    const P = G.player;
    I.device = 'mouse';
    I.vmove.x = I.vmove.y = 0;
    for (const a of ['fire', 'use', 'aim', 'sprint']) I.press(a, false, 'bot');
    P.god = this.o.god;
    if (G.state === 'dead') {
      this.deadT += dt;
      if (this.deadT < 2) return;
      this.deadT = 0;
      this.note('restart', this.beat);
      G.restart();
      return;
    }
    if (G.state !== 'play') return;
    if (this.o.roam) return this.roam(dt);
    if (this.o.die && this.beat && !this.killed.has(this.beat) && G.time - this.beatT > this.o.die && P.active && !G.mode) {
      // knock the player out once in every beat, to prove that each one restarts cleanly
      this.killed.add(this.beat);
      P.god = false;
      P.hurt({ dmg: 9999, kind: 'fall' });
      return;
    }
    if (G.talk.choice) {
      const i = this.o.pick ? this.o.pick(G.talk.choice.options, G.talk.choice.prompt) : 0;
      this.note('choose', G.talk.choice.options[i]?.id);
      return G.talk.pick(i);
    }
    if (G.talk.now && !G.talk.now.bark && this.o.hurry !== false) {
      this.lineT += dt;
      if (this.lineT > 0.4) {
        this.lineT = 0;
        G.talk.skip();
      }
    }
    if (G.mode) {
      if (G.mode.auto) G.mode.auto(dt, this);
      else this.note('NO AUTO', G.mode.name);
      return;
    }
    if (G.cineCam || !P.active) return;
    if (P.frozen) return this.seated(dt);
    if (P.pos.distanceTo(this.last) < 0.6 * dt) this.still += dt; // slower than 0.6 m/s, however long a step is
    else this.still = 0;
    this.last.copy(P.pos);
    const goal = G.script?.goal;
    const at = goal && (goal.stand || (typeof goal.at === 'function' ? goal.at() : goal.at)); // goal.stand: where to shoot them from
    const f = this.foe();
    // close enough to put a hand on it: do that, whoever is shooting (and every few seconds shoot back after all)
    // across the floor; and a place on another storey is not near, however exactly it lies below one's feet
    const gap = at ? Math.hypot(at.x - P.pos.x, at.z - P.pos.z) + (Math.abs((at.y ?? P.pos.y) - P.pos.y) > 3 ? 4 : 0) : 0;
    // not everything can be walked right up to (string Nine stands on a plinth): where the way ends, the arm has to do
    const end = this.path?.length === 1 && Math.hypot(this.path[0].x - P.pos.x, this.path[0].z - P.pos.z) < 0.3;
    const arm = end ? 2.4 : 1.7;
    const hands = at && goal.kind === 'use' && G.time % 6 < 3.5 && gap < arm;
    const far = goal?.snipe; // goal.snipe: shoot them from here, through the glass
    const urgent = f && f.see && f.d < (far ? 95 : 45) && !hands;
    if (urgent) {
      const weak = f.a.weakPoint?.(f.a.eye.clone());
      const shut = !weak && f.a.spec?.boss; // nothing on it can be hurt just now: keep the rounds, and load
      const lead = weak || f.a.eye.clone().lerp(f.c, 0.6);
      const off = this.aimAt(lead, dt, 6 + 10 * this.o.aim);
      // the long reed is no use across a table, and an empty gun none anywhere
      const W = G.weapons;
      const left = (n) => W.has(n) && W.ammo[n] && W.ammo[n].mag + W.ammo[n].spare > 0;
      if (!far && ((W.cur === 'reed' && f.d < 26) || (W.cur !== 'key' && W.ammo[W.cur] && !left(W.cur)))) {
        const n = ['carbine', 'shutter', 'bell', 'reed'].find((g) => g !== W.cur && left(g));
        if (n && this.swapT !== n) W.select((this.swapT = n));
      } else if (!far && W.cur === 'carbine' && W.ammo.carbine.mag === 0 && f.d < 11 && W.ammo.shutter?.mag > 0) W.select('shutter'); // no time to load
      else if (!far && W.cur === 'shutter' && (f.d > 16 || W.ammo.shutter.mag === 0) && W.ammo.carbine?.mag > 0) W.select('carbine');
      else this.swapT = null;
      const key = G.weapons.cur === 'key'; // nothing but the pitch key: walk right up to them, and use the Ring on the way
      if (far) I.press('aim', true, 'bot');
      if (off < (far ? 0.008 : 0.12) && !shut && (!key || f.d < 2.3)) I.press('fire', true, 'bot');
      if (shut && this.taps++ % 40 === 0) I.tap('reload');
      const held = G.level.actors.some((a) => a.latched && a.host === P); // a tick on the face: strike it off, whoever else there is
      this.heldT = held ? this.heldT + dt : 0;
      if ((f.d < 2 || this.heldT > 0.6) && !key && this.taps++ % 20 === 0) I.tap('melee'); // a person needs a moment to see what it is
      if (key && f.d < 8 && G.weapons.ringReady >= 1 && this.taps++ % 20 === 0) I.tap('ring');
      if (!(at && (goal.kind === 'use' || goal.pass))) {
        // goal.pass: get on with it, and shoot back on the way
        if (f.d > (key ? 1.5 : 16) && !far) this.walkTo(f.a.pos, dt, false);
        return;
      }
    }
    if (!urgent && goal?.look?.()) {
      // somebody wants to know what a thing looks like: hold the glass on it. goal.look() is a direction
      const d = goal.look();
      this.aimAt({ x: P.eye.x + d.x * 500, y: P.eye.y + d.y * 500, z: P.eye.z + d.z * 500 }, dt);
      I.press('aim', true, 'bot');
      return;
    }
    if (at) {
      const d = gap;
      // something to be shot off something: from wherever it can be seen
      if (goal.kind === 'shoot' && !urgent && d < 45 && G.level.phys.sees(P.eye.x, P.eye.y, P.eye.z, at.x, at.y, at.z, 2)) {
        if (G.weapons.cur === 'shutter' && d > 9) G.weapons.select('carbine');
        if (this.aimAt(at, dt, 10) < 0.04) I.press('fire', true, 'bot');
        return;
      }
      if (goal.kind === 'use') {
        if (P.focus && Math.hypot((P.focus.pos?.x ?? at.x) - at.x, (P.focus.pos?.z ?? at.z) - at.z) < 0.6) {
          this.useT += dt;
          if (P.focus.hold || this.useT % 0.3 < 0.05) I.press('use', true, 'bot');
          if (!urgent) this.aimAt(this.thing(at), dt);
          return;
        }
        if (d < arm) this.aimAt(this.thing(at), dt);
        if (d > 0.9) this.walkTo(at, dt, d >= 1.7);
      } else this.walkTo(at, dt, !urgent);
      // a plate to be rung at: stop short of it, look at it, ring
      if (goal.kind === 'ring' && d < 2.6) {
        I.vmove.x = I.vmove.y = 0;
        this.ringT = (this.ringT || 0) + dt;
        if (this.ringT > 0.7 && G.weapons.ringReady >= 1) this.ringT = I.tap('ring') || 0;
      }
      if (d > 14 && !urgent) I.press('sprint', true, 'bot');
      if (this.still > 1.5) I.tap('jump');
      return;
    }
    if (f) this.walkTo(f.a.pos, dt);
  }
  /** What a marker stands for. It may lie on the floor under the thing, and nobody looking at their own feet has it in reach. */
  thing(at) {
    let [best, near] = [at, 0.6];
    for (const u of this.G.level.uses) {
      if (u.off || (u.when && !u.when())) continue;
      const p = u.follow ? u.follow() : u.pos;
      const d = Math.hypot(p.x - at.x, p.z - at.z) + Math.abs(p.y - at.y) * 0.01;
      if (d < near) [best, near] = [p, d];
    }
    return { x: best.x, y: best.y, z: best.z };
  }
  /** Sitting down: the feet are not ours but the hands are. */
  seated(dt) {
    const { G } = this;
    const goal = G.script?.goal;
    const f = G.player.focus;
    if (goal?.kind !== 'use' || !f) return;
    const at = typeof goal.at === 'function' ? goal.at() : goal.at;
    if (Math.hypot((f.pos?.x ?? at.x) - at.x, (f.pos?.z ?? at.z) - at.z) > 0.6) return;
    this.useT += dt;
    if (f.hold || this.useT % 0.3 < 0.05) G.input.press('use', true, 'bot');
  }
}
window.Bot = Bot;
