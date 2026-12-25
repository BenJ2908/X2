// The Ring. Strike the pitch key and a wall of sound goes out from you: it staggers people, cracks shields, springs Ticks,
// quietens charges, shows you everyone behind the walls, and sets off anything in the level that answers to it.
import * as THREE from 'three';
import { clamp } from '../../core/util.js';

const SPEED = 34; // metres a second: fast enough to feel instant, slow enough to see arrive
const LOOK = 62; // the quieter wave that finds people behind walls
const _d = new THREE.Vector3();
const _c = new THREE.Vector3();

export class Ring {
  constructor(W) {
    this.W = W;
    this.reset();
  }
  reset() {
    this.wait = 0; // seconds until the key has settled
    this.waves = [];
    this.dull = 0;
  }
  /** 0..1, ready at 1. */
  get ready() {
    return 1 - clamp(this.wait / this.W.def('ring').every);
  }
  /** May the key sound here at all? A Damper's field, or a level, can say no. */
  get allowed() {
    const c = this.W.canRing;
    return typeof c === 'function' ? !!c() : c !== false;
  }
  /** Something to hear when it will not. */
  refuse(name = 'ring_dull', vol = 0.4) {
    if (this.dull > 0) return;
    this.dull = 0.4;
    this.W.G.audio?.play?.(name, { vol });
  }
  /** The moment the key is struck. Returns true if it rang. */
  strike() {
    const { W } = this;
    const { G } = W;
    const P = G.player;
    if (!this.allowed) {
      this.wait = 1.2;
      G.audio?.play?.('ring_dull');
      P.kick(-0.12);
      G.events.emit('ring-dull', { by: P });
      return false;
    }
    const def = W.def('ring');
    this.wait = def.every;
    const at = { x: P.pos.x, y: P.pos.y + 1.05, z: P.pos.z };
    this.waves.push({ at, r: 0.3, look: 0.3, def, met: new Set(), seen: new Set() });
    G.audio?.play?.('ring');
    G.fx?.ring?.(at, { r: def.radius });
    G.freeze?.(0.075);
    P.kick(-0.95, 0.12);
    P.shake(0.34);
    P.dip.kick(-0.75);
    P.noise = Math.max(P.noise, 24);
    G.input.rumble?.(1, 0.6, 320);
    G.events.emit('ring', { by: P, pos: at, r: def.radius });
    return true;
  }
  update(dt) {
    this.wait = Math.max(0, this.wait - dt);
    this.dull -= dt;
    const L = this.W.G.level;
    if (!L) return;
    for (const a of L.actors) if (a.revealed > 0) a.revealed = Math.max(0, a.revealed - dt);
    if (!this.waves.length) return;
    for (const w of this.waves) {
      w.r = Math.min(w.def.radius, w.r + SPEED * dt);
      w.look += LOOK * dt;
      this._meet(w, L);
    }
    this.waves = this.waves.filter((w) => w.look < w.def.reveal);
  }
  /** Everything the wave has reached since last time. */
  _meet(w, L) {
    const { G } = this.W;
    const P = G.player;
    for (const a of [...L.actors]) {
      if (a.down || a.dead) continue;
      const c = a.center(_c);
      const d = _d.subVectors(c, w.at).length();
      if (d < w.look && d < w.def.reveal && !w.seen.has(a)) {
        w.seen.add(a);
        a.revealed = w.def.shows;
      }
      if (d > w.r || w.met.has(a)) continue;
      w.met.add(a);
      if (a.ghost || !G.combat.hostile('player', a.team)) {
        a.onRing?.(P);
        continue;
      }
      // through a door is fine, through a wall is not
      if (d > 2.5 && !L.phys.sees(w.at.x, w.at.y, w.at.z, c.x, c.y, c.z)) continue;
      this._shove(a, d, w);
    }
    for (const list of [L.targets, L.uses, L.things]) for (const g of [...list]) this._answer(g, w);
    for (const s of G.combat.shots) if (!s.dead && s.by !== P && (s.kind === 'mine' || s.blast) && s.pos.distanceTo(w.at) < w.r) this._quiet(s);
  }
  _shove(a, d, w) {
    const { G } = this.W;
    const P = G.player;
    const near = 1 - clamp(d / w.def.radius);
    const dir = new THREE.Vector3(_d.x, 0, _d.z).normalize();
    a.onRing?.(P);
    const dmg = w.def.dmg * (0.6 + 0.4 * near) + (w.def.near && d < 4 ? w.def.near : 0);
    const at = { x: a.pos.x, y: a.pos.y + a.height * 0.55, z: a.pos.z };
    a.hurt({ dmg, dir, from: w.at, at, by: P, team: 'player', kind: 'ring', push: w.def.push * (0.45 + 0.55 * near), part: 'body' });
    G.events.emit('hit', { actor: a, part: 'body', dmg, kill: a.down });
  }
  /** Bell-plates, mines, glass, whatever a level has hung up that knows its own note. */
  _answer(g, w) {
    if (!g.onRing || g.isPlayer || w.met.has(g) || g.off || g.down) return;
    const p = g.follow?.() || g.pos || g.root?.position;
    if (!p) return;
    const r = Math.hypot(p.x - w.at.x, p.y - w.at.y, p.z - w.at.z);
    if (r > w.r + (g.r || 0.4)) return;
    w.met.add(g);
    g.onRing(this.W.G.player);
  }
  /** A charge somebody has thrown at you loses interest. */
  _quiet(s) {
    const { G } = this.W;
    s.dead = true;
    G.fx?.sparks?.(s.pos, { x: 0, y: 1, z: 0 }, 6);
    G.fx?.smoke?.(s.pos, { n: 3, size: 0.25 });
    G.audio?.at?.('mine_off', s.pos, { range: 24 });
  }
}
