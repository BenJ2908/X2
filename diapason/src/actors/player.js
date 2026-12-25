// First-person body: movement, camera, health, interaction. Weapons live in weapons.js and hang off this.
import * as THREE from 'three';
import { clamp, damp, lerp, Spring, noise1, wrapAngle } from '../core/util.js';

export const MOVE = {
  walk: 4.3,
  sprint: 6.9,
  crouch: 2.1,
  aim: 2.7,
  accel: 13,
  air: 3.2,
  jump: 5.34, // up to 0.98 m
  step: 0.23, // a lip this high is walked up, at any number of pictures a second
  gravity: 14.5,
  radius: 0.36,
  tall: 1.78,
  low: 1.12,
  eye: 0.13,
};

export class Player {
  constructor(G) {
    this.G = G;
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;
    this.height = MOVE.tall;
    this.radius = MOVE.radius;
    this.team = 'player';
    this.isPlayer = true;
    this.active = true;
    this.dead = false;
    this.maxHp = 100;
    this.hp = 100;
    this.maxShield = 50;
    this.shield = 50;
    this._lastHurt = 99;
    this.grounded = true;
    this.crouched = false;
    this.sprinting = false;
    this.aiming = 0;
    this.bob = 0;
    this.stepAcc = 0;
    this.stamina = 1;
    this.winded = false;
    this.noise = 0;
    this.roll = new Spring(90, 12);
    this.dip = new Spring(170, 17);
    this.punch = { x: new Spring(210, 19), y: new Spring(210, 19) };
    this.trauma = 0;
    this.lean = 0;
    this._res = {};
    this.eye = new THREE.Vector3();
    this.dir = new THREE.Vector3(0, 0, -1);
    this.focus = null;
    this.useT = 0;
    this.gravity = 1;
    this.speedK = 1;
    this.wind = new THREE.Vector3(); // m/s added on top of walking: the Bellows' breath, a proving pulse
    this.frozen = false;
    this.lookFree = true;
    this.god = false;
    this.lamp = false;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.lampLight = new THREE.SpotLight(0xfff0d8, 0, 26, 0.46, 0.65, 1.3);
    this.lampLight.castShadow = false;
  }
  spawn(m) {
    this.pos.set(m.x, m.y, m.z);
    this.vel.set(0, 0, 0);
    this.yaw = m.yaw || 0;
    this.pitch = m.pitch || 0;
    this.dead = false;
    this.hp = this.maxHp;
    this.shield = this.maxShield;
    this._lastHurt = 99;
    this.trauma = 0;
    this.height = MOVE.tall;
    this.crouched = false;
    this.grounded = true;
    this.punch.x.set(0);
    this.punch.y.set(0);
    this.dip.set(0); // they lay on the floor when we last saw them
    this.roll.set(0);
    this.coyote = this.jumpBuf = this.noise = 0;
    this.focus = null;
    this.wind.set(0, 0, 0);
    this._camera(0);
  }
  /** Attach the shoulder lamp to the current level's scene (always present so shaders stay put). */
  enter(L) {
    this.lampLight.intensity = 0;
    L.scene.add(this.lampLight, this.lampLight.target);
  }

  update(dt) {
    const G = this.G,
      I = G.input;
    this._lastHurt += dt;
    if (!this.active) {
      this.vel.set(0, 0, 0);
      this._camera(dt);
      return;
    }
    if (this.dead) {
      this.dip.target = -1.05;
      this.roll.target = 0.7;
      this._camera(dt);
      return;
    }
    if (this._lastHurt > 4.5 && this.shield < this.maxShield) this.shield = Math.min(this.maxShield, this.shield + dt * 16);
    if (this.lookFree) {
      const z = lerp(1, 0.52, this.aiming) * (this.lookK ?? 1); // lookK: telescope and thumb help, set by weapons.js
      this.yaw = wrapAngle(this.yaw - I.look.x * z);
      this.pitch = clamp(this.pitch - I.look.y * z, -1.5, 1.5);
    }
    this.dir.set(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
    if (!this.frozen) this._move(dt);
    else {
      this.vel.x = this.vel.z = 0;
    }
    this._interact(dt);
    if (I.hit('lamp')) {
      this.lamp = !this.lamp;
      G.audio?.play?.('click');
    }
    this._camera(dt);
  }

  _move(dt) {
    const G = this.G,
      I = G.input,
      L = G.level,
      m = I.move;
    const hold = G.settings.hold;
    if (I.hit('crouch')) this.crouched = hold ? true : !this.crouched;
    if (hold && !I.down('crouch')) this.crouched = false;
    const wantsRun = I.down('sprint') && m.y > 0.4 && !this.aiming;
    if (wantsRun && this.crouched) this.crouched = false;
    // out of breath: walk until some of it is back, instead of stopping and starting with every picture
    if (this.stamina < 0.02) this.winded = true;
    else if (this.stamina > 0.25 || !wantsRun) this.winded = false;
    this.sprinting = wantsRun && !this.winded && Math.hypot(m.x, m.y) > 0.5;
    this.stamina = clamp(this.stamina + (this.sprinting ? -dt / 9 : dt / 4));
    const tall = this.crouched ? MOVE.low : MOVE.tall;
    if (tall > this.height) {
      const up = L.phys.ray(this.pos.x, this.pos.y + this.height - 0.1, this.pos.z, 0, 1, 0, tall - this.height + 0.16, 1);
      if (up) {
        if (!this.crouched) this.crouched = true;
      } else this.height = Math.min(tall, this.height + dt * 4.2);
    } else if (tall < this.height) this.height = Math.max(tall, this.height - dt * 5);
    const sp = (this.crouched ? MOVE.crouch : this.sprinting ? MOVE.sprint : lerp(MOVE.walk, MOVE.aim, this.aiming)) * this.speedK,
      s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      wx = (m.x * c - m.y * s) * sp,
      wz = (-m.x * s - m.y * c) * sp,
      k = this.grounded ? MOVE.accel : MOVE.air * (this.gravity < 0.6 ? 0.35 : 1);
    this.vel.x = damp(this.vel.x, wx, k, dt);
    this.vel.z = damp(this.vel.z, wz, k, dt);
    const g = MOVE.gravity * this.gravity;
    this.vel.y -= g * dt;
    if (this.vel.y < -26) this.vel.y = -26;
    this.coyote = this.grounded ? 0.12 : this.coyote - dt;
    this.jumpBuf = I.hit('jump') ? 0.14 : this.jumpBuf - dt;
    if (this.jumpBuf > 0 && this.coyote > 0) {
      if (this.crouched) this.crouched = false;
      this.vel.y = MOVE.jump * (this.gravity < 0.6 ? 0.78 : 1) - g * dt;
      this.coyote = this.jumpBuf = 0;
      this.grounded = false;
      G.audio?.play?.('jump');
    }
    const n = Math.max(1, Math.ceil(((this.vel.length() + this.wind.length()) * dt) / 0.18)),
      h = dt / n,
      was = this.grounded,
      fall = this.vel.y,
      mid = was ? 0 : 0.5 * g * dt, // in the air: the speed half way through the step, so that a jump is as high at 30 a second as at 240
      step = was ? MOVE.step : 0;
    let ground = false;
    const r = this._res;
    if (was && r.on?.vel && r.on.on) {
      // standing on something that moves
      this.pos.x += r.on.vel[0] * dt;
      this.pos.y += r.on.vel[1] * dt;
      this.pos.z += r.on.vel[2] * dt;
    }
    const y0 = this.pos.y;
    for (let i = 0; i < n; i++) {
      this.pos.x += (this.vel.x + this.wind.x) * h;
      this.pos.z += (this.vel.z + this.wind.z) * h;
      this.pos.y += (this.vel.y + mid + this.wind.y) * h;
      L.phys.resolve(this.pos, this.radius, this.height, r, step);
      if (r.ground) {
        ground = true;
        if (this.vel.y < 0) this.vel.y = 0;
      }
      if (r.ceil && this.vel.y > 0) this.vel.y = 0;
      if (r.wall) {
        const d = this.vel.x * r.wx + this.vel.z * r.wz;
        if (d < 0) {
          this.vel.x -= d * r.wx;
          this.vel.z -= d * r.wz;
        }
      }
      if (was && !ground && this.vel.y <= 0.01) {
        const f = L.phys.floor(this.pos.x, this.pos.z, this.pos.y + 0.3, 0.7);
        if (f !== null && this.pos.y - f < 0.36 && this.pos.y - f > -0.3) {
          this.pos.y = f - 0.0005;
          L.phys.resolve(this.pos, this.radius, this.height, r, step); // f is under the middle of the foot: on a slope the heel stands higher
          ground = true;
          this.vel.y = 0;
        }
      } // hug stairs and ramps
    }
    if (was && ground) this.dip.x -= clamp(this.pos.y - y0, -0.3, 0.12) * 0.5; // the eye follows the feet up and down steps smoothly
    this.grounded = ground;
    if (ground && !was && fall < -3) {
      this.dip.kick(clamp(fall * 0.16, -2.4, 0));
      G.audio?.play?.('land', { vol: clamp(-fall / 12) });
      if (fall < -13) this.hurt({ dmg: (-fall - 13) * 9, kind: 'fall' });
    }
    if (this.pos.y < (L.def.killY ?? -30)) this.hurt({ dmg: 999, kind: 'fall' });
    const v = Math.hypot(this.vel.x, this.vel.z);
    this.speed = v;
    if (ground && v > 0.6) {
      this.bob += dt * (this.sprinting ? 9.4 : this.crouched ? 5.4 : 7.2) * clamp(v / 4, 0.5, 1.25);
      this.stepAcc += v * dt;
      const st = this.sprinting ? 2.5 : this.crouched ? 1.6 : 2.0;
      if (this.stepAcc > st) {
        this.stepAcc = 0;
        this.side = -(this.side || 1);
        G.audio?.step?.(r.surf || 'metal', { vol: this.crouched ? 0.25 : this.sprinting ? 1 : 0.6, pan: this.side * 0.12 });
        this.noise = Math.max(this.noise, (this.crouched ? 2 : this.sprinting ? 13 : 7) * (L.def.steps?.[r.surf] ?? 1)); // def.steps: Watch 6
      }
    }
    this.noise = Math.max(0, this.noise - dt * 9);
    this.roll.target = -m.x * 0.012 * (this.sprinting ? 1.6 : 1);
  }

  _camera(dt) {
    const G = this.G,
      cam = G.engine.camera,
      st = G.settings,
      red = st.reduce ? 0 : 1;
    this.dip.step(dt);
    this.roll.step(dt);
    this.punch.x.step(dt);
    this.punch.y.step(dt);
    this.trauma = Math.max(0, this.trauma - dt * 1.5);
    const v = clamp((this.speed || 0) / 5) * (this.grounded ? 1 : 0) * red * (1 - this.aiming * 0.75),
      t = G.time,
      q = this.trauma * this.trauma * (st.shake ?? 1) * red;
    this.eye.set(this.pos.x, this.pos.y + this.height - MOVE.eye + this.dip.x + Math.abs(Math.sin(this.bob * 0.5)) * 0.038 * v, this.pos.z);
    const side = Math.cos(this.bob * 0.5) * 0.026 * v;
    this.eye.x += Math.cos(this.yaw) * side;
    this.eye.z -= Math.sin(this.yaw) * side;
    const l = this.lampLight;
    const own = !G.cineCam && !(G.mode && G.mode.player !== true); // scenes and hands-on modes place the camera themselves
    l.intensity = damp(l.intensity, this.lamp && !this.dead && own ? 46 : 0, 14, dt);
    if (!own) return;
    cam.position.copy(this.eye);
    cam.rotation.set(
      this.pitch + this.punch.x.x + noise1(t * 21, 3) * 0.045 * q,
      this.yaw + this.punch.y.x + noise1(t * 19, 7) * 0.045 * q,
      this.roll.x + noise1(t * 17, 11) * 0.06 * q,
      'YXZ',
    );
    const fov = (st.fov || 78) + (this.sprinting && red ? 5 : 0) - this.aiming * (this.zoom ?? 18);
    this._fov = this._fov === undefined ? fov : damp(this._fov, fov, 10, dt);
    G.engine.setFov(this._fov);
    l.position.set(this.eye.x + Math.cos(this.yaw) * 0.18, this.eye.y - 0.12, this.eye.z - Math.sin(this.yaw) * 0.18);
    l.target.position.copy(this.eye).addScaledVector(this.dir, 8);
  }

  /** The thing under the crosshair that can be used. */
  _interact(dt) {
    const G = this.G,
      L = G.level,
      I = G.input;
    let best = null,
      bs = 1e9;
    for (const it of L.uses || []) {
      if (it.off || (it.when && !it.when())) continue;
      const p = it.follow ? it.follow() : it.pos,
        dx = p.x - this.eye.x,
        dy = p.y - this.eye.y,
        dz = p.z - this.eye.z,
        d = Math.hypot(dx, dy, dz);
      if (d > (it.reach || 2.2)) continue;
      const dot = (dx * this.dir.x + dy * this.dir.y + dz * this.dir.z) / (d || 1e-5);
      const cone = it.cone ?? 0.8;
      if (dot < cone && d > 0.7) continue;
      const s = d * 0.6 + (1 - dot) * 5;
      if (s < bs) {
        if (!it.thru && !L.phys.sees(this.eye.x, this.eye.y, this.eye.z, p.x - (dx / d) * 0.25, p.y - (dy / d) * 0.25, p.z - (dz / d) * 0.25))
          continue;
        bs = s;
        best = it;
      }
    }
    if (best !== this.focus) {
      this.focus = best;
      this.useT = best?.keep ? best.prog || 0 : 0;
    }
    if (!best) {
      G.hud?.prompt?.(null);
      return;
    }
    const label = typeof best.label === 'function' ? best.label() : best.label;
    if (typeof best.locked === 'function' ? best.locked() : best.locked) {
      if (I.hit('use')) {
        G.audio?.play?.('denied');
        best.onLocked?.(best);
      }
      G.hud?.prompt?.(label, -1, true);
      return;
    }
    const hold = best.hold || 0;
    if (hold) {
      // `keep` remembers how far a crank has been wound when you let go; `onHold` lets it turn under your hands
      if (I.down('use')) {
        this.useT += dt;
        best.onHold?.(clamp(this.useT / hold), dt);
        if (this.useT >= hold) {
          this.useT = -1e9;
          best.prog = 0;
          best.fn?.(best);
        }
      } else if (!best.keep) this.useT = Math.max(0, Math.min(this.useT, hold) - dt * 3);
      if (best.keep && this.useT >= 0) best.prog = this.useT;
    } else if (I.hit('use')) best.fn?.(best);
    G.hud?.prompt?.(label, hold ? clamp(this.useT / hold) : -1, false);
  }

  /** hit: { dmg, from:{x,y,z}|null, kind } */
  hurt(hit) {
    if (this.dead || this.god || !this.active) return 0;
    const diff = [0.55, 0.85, 1.25][this.G.save.data.difficulty] ?? 0.85;
    let d = hit.dmg * (hit.kind === 'fall' ? 1 : diff);
    this._lastHurt = 0;
    const G = this.G;
    if (hit.kind !== 'fall' && hit.kind !== 'air') {
      const s = Math.min(this.shield, d);
      this.shield -= s;
      d -= s;
      if (s > 0 && this.shield <= 0) G.audio?.play?.('shield_break');
    }
    this.hp -= d;
    this.trauma = Math.min(1, this.trauma + 0.16 + hit.dmg / 90);
    let a = null;
    if (hit.from) {
      a = Math.atan2(hit.from.x - this.pos.x, hit.from.z - this.pos.z) - Math.atan2(-Math.sin(this.yaw), -Math.cos(this.yaw));
      a = wrapAngle(a);
      this.punch.y.kick(-Math.sin(a) * 0.5);
      this.punch.x.kick(0.35);
    }
    G.hud?.hurt?.(a, d > 0 ? 1 : 0.5);
    G.input.rumble(clamp(0.25 + hit.dmg / 60), 0.4, 160);
    G.audio?.play?.(d > 0 ? 'hurt' : 'shield_hit');
    if (this.hp <= 0) {
      this.hp = 0;
      if (this.rescue?.(hit)) return d; // somebody has other plans for you: world/custody.js
      this.dead = true;
      this.crouched = false;
      G.events.emit('died', hit);
    }
    return d;
  }
  heal(v) {
    const o = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + v);
    return this.hp - o;
  }
  /** Recoil and thumps: pitch/yaw in radians per second. */
  kick(p, y = 0) {
    this.punch.x.kick(p);
    this.punch.y.kick(y);
    this.G.input.rumble(Math.abs(p) * 0.35, Math.abs(p) * 0.6 + 0.1, 70);
  }
  shake(v) {
    this.trauma = Math.min(1, this.trauma + v);
    if (v > 0.08) this.G.input.rumble(v, v * 0.5, 120 + v * 260);
  }
  muzzle(out = new THREE.Vector3()) {
    return out.copy(this.eye).addScaledVector(this.dir, 0.4);
  }
}
