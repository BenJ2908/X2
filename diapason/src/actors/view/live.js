// The workings of each gun that move by themselves: needles, pins, drums, keys. Each class gets the rig once and then the
// state of play every frame, and leaves every part where it should be before any clip has its say.
//   s: { mag, size, heat, charge, chord, ring, vent, trigger, shots, hollow, next }   see Weapons._show()
//   hollow: what held the rounds is out of the gun, and its successor, with `next` rounds in it, is on its way
import { Spring, clamp, damp, noise1, smooth } from '../../core/util.js';
import { needleAngle } from '../../gfx/guns/shapes.js';

const GONE = 0.0001; // a bone scaled to nothing hides its part

class Carbine {
  constructor(rig) {
    this.p = rig.parts;
    this.needle = new Spring(120, 9, 1);
    this.valve = [0, 0, 0];
    this.shots = 0;
  }
  reset(s) {
    this.needle.set(s ? s.mag / s.size : 1);
    this.shots = s?.shots ?? 0;
  }
  update(dt, s) {
    if (s.shots !== this.shots) {
      // three valves, played in turn like a trumpet
      this.shots = s.shots;
      this.valve[s.shots % 3] = 1;
      this.needle.kick(-1.1);
    }
    this.needle.target = s.hollow ? 0 : s.mag / s.size;
    this.needle.step(dt);
    this.p.needle.rotation.z = needleAngle(clamp(this.needle.x, -0.03, 1.04));
    for (let i = 0; i < 3; i++) {
      this.valve[i] = damp(this.valve[i], 0, 13, dt);
      this.p[`v${i}`].position.y = -0.0055 * this.valve[i];
    }
  }
}

class Shutter {
  constructor(rig) {
    this.p = rig.parts;
    this.pins = Array.from({ length: 6 }, () => new Spring(420, 20, 1));
    this.slats = new Spring(260, 15, 0);
    this.open = 0;
    this.shots = 0;
  }
  reset(s) {
    this.pins.forEach((q, i) => q.set(!s || i < s.mag ? 1 : 0));
    this.slats.set(0);
    this.shots = s?.shots ?? 0;
  }
  update(dt, s) {
    if (s.shots !== this.shots) {
      this.shots = s.shots;
      this.open = 0.16;
      this.slats.kick(26);
    }
    this.open -= dt;
    this.slats.target = this.open > 0 ? 1 : 0;
    this.slats.step(dt);
    const a = clamp(this.slats.x, -0.08, 1.15) * 1.3;
    for (let i = 0; i < 5; i++) this.p[`slat${i}`].rotation.x = a;
    this.pins.forEach((q, i) => {
      q.target = i < s.mag ? 1 : 0;
      q.step(dt);
      this.p[`pin${i}`].position.y = -0.0082 * (1 - clamp(q.x, 0, 1.2));
    });
    this.p.shell.scale.setScalar(s.shell ? 1 : GONE);
  }
}

class Bell {
  constructor(rig) {
    this.p = rig.parts;
    this.turn = new Spring(210, 13, 0);
    this.shots = 0;
  }
  reset(s) {
    this.turn.set(0);
    this.shots = s?.shots ?? 0;
  }
  update(dt, s) {
    if (s.shots !== this.shots) {
      this.shots = s.shots;
      this.turn.target -= Math.PI / 2;
    }
    if (s.hollow) this.turn.set(0);
    this.turn.step(dt);
    this.p.drum.rotation.y = this.turn.x;
    const n = s.hollow ? s.next : s.mag;
    for (let i = 0; i < 4; i++) this.p[`round${i}`].scale.setScalar(i >= s.size - n ? 1 : GONE);
  }
}

class Reed {
  constructor(rig) {
    this.p = rig.parts;
    this.keys = Array.from({ length: 5 }, () => new Spring(520, 26, 0));
  }
  reset() {}
  update(dt, s) {
    this.keys.forEach((q, i) => {
      q.target = clamp(s.charge * 6 - i * 1.1);
      q.step(dt);
      this.p[`k${i}`].rotation.z = -0.3 * clamp(q.x, -0.1, 1.15);
    });
    const n = s.hollow ? s.next : s.mag;
    for (let i = 0; i < 5; i++) this.p[`t${i}`].scale.setScalar(i < n ? 1 : GONE);
  }
}

class Chorus {
  constructor(rig) {
    this.p = rig.parts;
    this.keys = [0, 0, 0, 0, 0];
    this.air = new Spring(60, 10, 0); // how far the bellows are squeezed
    this.flap = new Spring(130, 9, 0);
    this.t = 0;
  }
  reset() {
    this.air.set(0);
    this.flap.set(0);
  }
  update(dt, s, vm) {
    this.t += dt;
    for (let i = 0; i < 5; i++) {
      const down = s.trigger && s.chord * 5 + 1 > i ? 1 : 0;
      this.keys[i] = damp(this.keys[i], down, 24, dt);
      this.p[`key${i}`].rotation.z = 0.085 * this.keys[i];
    }
    const pump = s.vent > 0 ? 0.5 - 0.5 * Math.cos(s.vent * Math.PI * 4) : 0;
    this.air.target = s.vent > 0 ? pump : s.trigger ? 0.55 + 0.45 * Math.sin(this.t * 5.4) : 0;
    this.air.step(dt);
    const c = clamp(this.air.x, -0.1, 1) * 0.024;
    this.p.board.position.z = -c;
    for (let i = 0; i < 5; i++) this.p[`fold${i}`].position.z = (-c * (i + 0.5)) / 5.5;
    this.flap.target = s.vent > 0 ? 1 : 0;
    this.flap.step(dt);
    for (let i = 0; i < 3; i++) {
      const f = Math.max(0, this.flap.x) * (0.9 + 0.12 * noise1(this.t * 17, i)) + s.heat * 0.1 * Math.max(0, noise1(this.t * 9, i + 4));
      this.p[`flap${i}`].rotation.x = f;
    }
    const hot = clamp(s.heat);
    this.p.mercury.scale.x = Math.max(0.015, hot);
    this.p.tips.scale.setScalar(s.trigger || hot > 0.04 ? 1 : GONE);
    vm.gunU.uGlow.value = 0.25 + smooth(hot) * 1.5 + (s.trigger ? 0.35 + 0.15 * noise1(this.t * 30, 2) : 0);
  }
  /** The left hand plays whichever keys are down. */
  fingers(side, pose) {
    if (side !== 'left') return;
    // little finger on the far key, thumb on the near one
    for (let i = 0; i < 5; i++) {
      const f = i === 4 ? 4 : 3 - i;
      pose[f * 4 + 1] += this.keys[i] * (f === 4 ? 6 : 11);
    }
  }
}

class Key {
  constructor(rig) {
    this.p = rig.parts;
    this.ringing = 0;
    this.t = 0;
  }
  reset() {}
  update(dt, s, vm) {
    this.t += dt;
    this.ringing = damp(this.ringing, 0, 3.2, dt);
    const fill = clamp(s.ring);
    this.p.glow.scale.z = Math.max(0.02, fill);
    const u = vm.keyU.uGlow;
    u.value = this.ringing * 7 + (fill >= 1 ? 1 + 0.18 * Math.sin(this.t * 3.1) : 0.22);
  }
}

class Clapper {
  constructor(rig) {
    this.p = rig.parts;
  }
  reset() {}
  update(dt, s, vm) {
    this.p.ring.scale.setScalar(vm.pulled ? GONE : 1);
    vm.gunU.uGlow.value = 1;
  }
}

export const LIVE = { carbine: Carbine, shutter: Shutter, bell: Bell, reed: Reed, chorus: Chorus, key: Key, clapper: Clapper };
