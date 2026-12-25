// How each gun goes off. FIRE[name] = { update(W, dt, t), rest(W) }: update is called every frame that the gun is up and
// the hands are free, with the trigger as t = { down, hit, up }; rest is called when it has to let go of what it was doing.
import * as THREE from 'three';
import { clamp, lerp } from '../../core/util.js';
import { HIT } from '../../world/physics.js';
import { spread } from '../combat.js';

const V = () => new THREE.Vector3();
const _at = V();
const _end = V();
const rnd = (a) => (Math.random() * 2 - 1) * a;

/** Everything a shot does to the hands, the view and the counters. */
function bang(W, def, kind, o = {}) {
  const { G } = W;
  const P = G.player;
  const k = def.kick;
  const s = (def.steady ?? 1) * (o.k ?? 1);
  W.vm.kick(k.z * s, k.p * s, rnd(k.y) * s, rnd(k.r) * s);
  W.vm.fire(kind, o);
  P.kick(k.cam * s * (P.crouched ? 0.8 : 1), rnd(k.side) * s);
  // a little of it stays, and has to be pulled down again
  const thumbs = W.assist.wanted ? 0.45 : 1;
  P.pitch = clamp(P.pitch + k.climb * s * thumbs, -1.5, 1.5);
  P.yaw += rnd(k.climb * 0.7) * s * thumbs;
  W.bloom = Math.min(def.spread.most, W.bloom + def.spread.bloom * s);
  W.sinceShot = 0;
  W.shots++;
  if (!o.quiet) G.fx?.muzzle?.(W.vm.muzzle(_at), W.dir, kind);
}
/** Count a pull of the trigger, and never more than one hit for it. */
function counted(W, fn) {
  const st = W.G.save.data.stats;
  st.shots++;
  const hits = st.hits;
  const r = fn();
  st.hits = Math.min(st.hits, hits + 1);
  return r;
}

const carbine = {
  update(W, dt, t) {
    if (!t.down || W.cool > 0) return;
    if (!W.spend()) return;
    const { G } = W;
    const def = W.def('carbine');
    // stay on the beat however long a frame takes
    W.cool = Math.max(W.cool, -dt) + 1 / def.rate;
    const twice = def.octave && ++W.beat % def.octave === 0;
    counted(W, () => {
      const o = this.shot(W, def);
      if (twice) o.dmg *= 2;
      if (twice) o.look = { width: 1.9, color: [1, 0.86, 0.55] };
      G.combat.shoot(o);
    });
    G.audio?.play?.('shot_carbine');
    if (twice) G.audio?.play?.('shot_carbine', { rate: 2, vol: 0.5 });
    bang(W, def, 'tone', { size: twice ? 1.6 : 1, k: twice ? 1.25 : 1 });
  },
  shot(W, def) {
    const P = W.G.player;
    return {
      from: P.eye.clone(),
      dir: W.dir.clone(),
      muzzle: W.vm.muzzle(V()),
      team: 'player',
      by: P,
      dmg: def.dmg,
      crit: def.crit,
      range: def.range,
      spread: W.spread,
      falloff: def.falloff,
      push: def.push,
      kind: 'tone',
    };
  },
  rest() {},
};

const shutter = {
  update(W, dt, t) {
    if (!t.down || W.cool > 0) return;
    if (!W.spend()) return;
    const { G } = W;
    const P = G.player;
    const def = W.def('shutter');
    W.cool = 1 / def.rate;
    const cone = W.spread;
    const muzzle = W.vm.muzzle(V());
    const from = P.eye.clone();
    counted(W, () => {
      for (let i = 0; i < def.pellets; i++) {
        // one down the middle, a ring of three, and the rest round the outside
        const inner = i < 4;
        const r = i === 0 ? 0 : inner ? 0.42 : 0.86;
        const n = inner ? 3 : def.pellets - 4;
        const a = ((i + (inner ? 0 : 0.5)) / n) * Math.PI * 2 + rnd(0.35);
        const dir = off(W.dir, Math.cos(a) * r * cone, Math.sin(a) * r * cone);
        spread(dir, cone * 0.16);
        G.combat.shoot({
          from,
          dir,
          muzzle,
          team: 'player',
          by: P,
          dmg: def.dmg,
          crit: def.crit,
          range: def.range,
          falloff: def.falloff,
          push: def.push,
          kind: 'scatter',
        });
      }
    });
    G.audio?.play?.('shot_shutter');
    P.vel.addScaledVector(W.dir, P.grounded ? -0.7 : -1.6);
    bang(W, def, 'scatter', { flare: 1.25 });
    W.after(0.13, () => W.cur === 'shutter' && !W.doing && W.act('pump', null, { rate: def.reload }));
  },
  rest() {},
};
/** A direction tilted by x and y radians across the view. */
function off(d, x, y) {
  const l = Math.hypot(d.x, d.z) || 1e-6;
  const rx = -d.z / l;
  const rz = d.x / l;
  // up, square to both
  const ux = -d.y * rz;
  const uy = rz * d.x - rx * d.z;
  const uz = rx * d.y;
  return V()
    .set(d.x + rx * x + ux * y, d.y + uy * y, d.z + rz * x + uz * y)
    .normalize();
}

const bell = {
  update(W, dt, t) {
    if (!t.down || W.cool > 0) return;
    if (!W.spend()) return;
    const { G } = W;
    const P = G.player;
    const def = W.def('bell');
    W.cool = 1 / def.rate;
    const from = this.mouth(W);
    const dir = this.lob(W, from, def);
    spread(dir, W.spread);
    G.save.data.stats.shots++;
    G.combat.fire({
      from,
      dir,
      speed: def.speed,
      gravity: def.gravity,
      r: 0.14,
      life: 5,
      kind: 'bell',
      team: 'player',
      by: P,
      push: 4,
      onEnd: (s, hit) => this.burst(W, s, hit, def),
    });
    G.audio?.play?.('shot_bell');
    P.vel.addScaledVector(W.dir, -0.9);
    bang(W, def, 'bell', { flare: 1.1 });
    W.after(0.1, () => G.audio?.play?.('click', { vol: 0.7, rate: 0.7 }));
  },
  /** Start it at the bell you can see, unless that is on the far side of a wall. */
  mouth(W) {
    const { G } = W;
    const P = G.player;
    const m = W.vm.muzzle(V());
    _at.subVectors(m, P.eye);
    const d = _at.length();
    _at.divideScalar(d || 1);
    const h = G.level.phys.ray(P.eye.x, P.eye.y, P.eye.z, _at.x, _at.y, _at.z, d + 0.25, HIT.SHOT);
    return h ? P.eye.clone().addScaledVector(W.dir, Math.max(0, h.t - 0.3)) : m;
  },
  /** The gunner has done this before: it goes up by as much as it has to, to come down on the crosshair. */
  lob(W, from, def) {
    const { G } = W;
    const P = G.player;
    const h = G.combat.trace(P.eye, W.dir, { max: 70, team: 'player' });
    const to = h ? _end.set(h.x, h.y, h.z) : _end.copy(P.eye).addScaledVector(W.dir, 48);
    const x = to.x - from.x;
    const z = to.z - from.z;
    const y = to.y - from.y;
    const d = Math.hypot(x, z);
    if (d < 1.5) return V().subVectors(to, from).normalize();
    const v2 = def.speed * def.speed;
    const g = def.gravity;
    const D = v2 * v2 - g * (g * d * d + 2 * y * v2);
    const a = D > 0 ? Math.atan2(v2 - Math.sqrt(D), g * d) : Math.PI / 4;
    const c = Math.cos(a) / d;
    return V().set(x * c, Math.sin(a), z * c);
  },
  burst(W, s, hit, def) {
    const { G } = W;
    const P = G.player;
    const st = G.save.data.stats;
    const go = (at, k) =>
      G.combat.blast({ at, r: def.radius * (k < 1 ? 0.85 : 1), dmg: def.dmg * k, push: def.push * k, self: 0.4, kind: 'bell', team: 'player', by: P });
    const before = W.landed;
    if (hit?.actor) hit.actor.hurt({ dmg: def.direct, dir: s.vel.clone().normalize(), from: s.from, at: hit, by: P, team: 'player', kind: 'bell', push: 4, part: hit.part }); // prettier-ignore
    go(s.pos, 1);
    if (W.landed > before) st.hits++;
    W.boom(s.pos, def.radius);
    if (def.echo) {
      const at = s.pos.clone();
      W.after(def.echo, () => go(at, 0.5));
    }
  },
  rest() {},
};

const reed = {
  update(W, dt, t) {
    const { G } = W;
    const def = W.def('reed');
    if (W.charge > 0) {
      const was = W.charge;
      W.charge = Math.min(1, W.charge + dt / def.charge);
      if (was < 1 && W.charge >= 1) {
        G.audio?.play?.('click', { vol: 0.35, rate: 1.5 });
        W.full = 0;
      }
      if (W.charge >= 1) W.full += dt;
      // it cannot be held for ever; and thumbs that fire by themselves let go by themselves
      const auto = G.settings.autofire && G.input.device === 'touch' && W.full > 0.05;
      if (!t.down || W.full > 3.2 || auto) this.loose(W, def);
      return;
    }
    if (!t.down || W.cool > 0 || !W.ready()) return;
    W.charge = 0.001;
    W.full = 0;
    this.sound = G.audio?.play?.('charge', { rate: 0.7 / def.charge });
  },
  loose(W, def) {
    const k = W.charge;
    this.rest(W);
    if (k < 0.12) return; // changed your mind
    if (!W.spend()) return;
    const { G } = W;
    const P = G.player;
    W.cool = 1 / def.rate;
    const power = k >= 1 ? 1 : 0.28 + 0.5 * k * k;
    counted(W, () =>
      G.combat.shoot({
        from: P.eye.clone(),
        dir: W.dir.clone(),
        muzzle: W.scoped ? this.beside(W) : W.vm.muzzle(V()),
        team: 'player',
        by: P,
        dmg: def.dmg * power,
        crit: def.crit,
        range: def.range,
        spread: W.spread * (k >= 1 ? 1 : 2),
        push: def.push * power,
        pierce: k > 0.6 ? def.pierce : 0,
        kind: 'reed',
      }),
    );
    G.audio?.play?.('shot_reed', { vol: 0.55 + 0.45 * power, rate: 1.12 - 0.12 * power });
    P.noise = Math.max(P.noise, 44);
    bang(W, def, 'reed', { k: 0.4 + 0.6 * power, flare: power });
    if (W.scoped) W.G.fx?.pulse?.(0.5, 0.5, 0.5);
    W.after(0.2, () => W.cur === 'reed' && !W.doing && W.ammo.reed.mag > 0 && W.act('bolt'));
  },
  /** Through the glass the barrel is out of sight below you. */
  beside(W) {
    const P = W.G.player;
    return P.eye.clone().addScaledVector(W.dir, 1.2).add(_at.set(0, -0.12, 0));
  },
  rest(W) {
    W.charge = 0;
    this.sound?.stop?.(0.06);
    this.sound = null;
  },
};

const chorus = {
  update(W, dt, t) {
    const { G } = W;
    const def = W.def('chorus');
    if (!t.down || W.heat >= 1) return this.rest(W);
    if (!this.on) {
      this.on = true;
      this.tick = 0;
      this.count = 0;
      W.chord = Math.max(W.chord, 0.02);
    }
    this.loop = G.audio?.loop?.('chorus', 'shot_chorus', null, { vol: 1 });
    W.chord = Math.min(1, W.chord + dt / def.chord);
    W.heat = Math.min(1, W.heat + (dt / def.hot) * lerp(0.7, 1.15, W.chord));
    W.sinceShot = 0;
    const P = G.player;
    const d = W.dir;
    const hit = G.combat.trace(P.eye, d, { max: def.range, team: 'player' });
    if (hit) _end.set(hit.x, hit.y, hit.z);
    else _end.copy(P.eye).addScaledVector(d, def.range);
    W.vm.muzzle(_at);
    G.fx?.beam?.('chorus', _at, _end, { kind: 'chorus', build: W.chord });
    this.tick -= dt;
    if (this.tick <= 0) this._bite(W, def, hit);
    if (W.heat >= 1) W.vent();
  },
  /** Ten times a second it does something to whatever is at the other end. */
  _bite(W, def, hit) {
    const { G } = W;
    const P = G.player;
    this.tick += 0.1;
    const st = G.save.data.stats;
    if (this.count++ % 5 === 0) {
      st.shots++;
      this.cap = st.hits + 1;
    }
    if (hit) {
      G.combat.land(hit, {
        dmg: lerp(def.dps[0], def.dps[1], W.chord) * 0.1,
        dir: W.dir.clone(),
        from: P.eye.clone(),
        by: P,
        team: 'player',
        kind: 'chorus',
        push: def.push,
        crit: 1.25,
      });
      st.hits = Math.min(st.hits, this.cap);
    }
    const k = def.kick;
    W.vm.kick(k.z * (0.4 + W.chord), k.p, rnd(k.y), rnd(k.r));
    W.vm.fire('chorus', { flare: 0.4 + 0.45 * W.chord, size: 0.7 + 0.6 * W.chord, color: [1, 0.55, 0.22] });
    P.kick(k.cam * (0.5 + W.chord), rnd(k.side));
  },
  rest(W) {
    if (!this.on) return;
    this.on = false;
    this.loop?.stop?.(0.22);
    this.loop = null;
    W.G.fx?.beam?.('chorus', null);
  },
};

export const FIRE = { carbine, shutter, bell, reed, chorus, key: null };
