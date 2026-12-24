// Test level for machines and crew behaviour. Three uses:
//   node tools/play.mjs --mod ../../tools/machineroom.js            the bot walks through crew, Fipple and a fight
//   node tools/play.mjs --mod ../../tools/machineroom.js --tour     everybody at work, no fighting
//   tools/shot.mjs --mod ../tools/machineroom.js --eval "stage.show('grand', 0, -20, Math.PI)"   a photo studio
import * as THREE from 'three';
import { Plan, crate, bench, desk, chair } from '../src/gfx/kit.js';
import { makeBody } from '../src/actors/bodies.js';

/** A body with nobody driving it: enough of an actor to hold a pose for a photograph. */
class Sitter {
  constructor(G, L, look, x, z, yaw, o = {}) {
    Object.assign(this, { G, L, look: null, down: false, downT: 0, crouch: 0, aiming: false, talking: false, pace: 'walk', speed: 0, grounded: true });
    this.pos = new THREE.Vector3(x, o.y || 0, z);
    this.vel = new THREE.Vector3();
    this.yaw = yaw;
    this.body = makeBody(G, look, { team: o.team || 'quiet' });
    this.root = this.body.root;
    this.o = o;
    Object.assign(this, o.set || {});
    o.init?.(this.body, this);
    L.add(this);
  }
  update(dt) {
    this.o.tick?.(this.body, this, dt);
    if (this.down) this.downT += dt;
    this.pos.addScaledVector(this.vel, dt);
    this.speed = Math.hypot(this.vel.x, this.vel.z);
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;
    this.body.update(dt, this);
    this.L.light(this.body.u, this.pos.x, this.pos.y + 1.2, this.pos.z);
  }
}

export default {
  id: 'machineroom',
  title: 'Machine room',
  seed: 7,
  start: 'start',
  ambient: [0.03, 0.028, 0.026],
  build(b, L) {
    const p = new Plan(b, L);
    p.room('hall', { x: [-15, 15], z: [-46, 0], h: 9, style: 'great', ceil: 'vault', rise: 3 });
    p.room('crew', { x: [-6, 6], z: [0.7, 20], h: 3.4, style: 'service' });
    p.link('hall', 'crew', { w: 2.4, h: 2.6, door: { type: 'louvre' } });
    p.build();
    b.inCell('crew', () => {
      bench(b, { at: [-5.2, 0, 8], ry: Math.PI / 2 });
      desk(b, { at: [4.9, 0, 12], ry: -Math.PI / 2, w: 2 });
      chair(b, { at: [4.0, 0, 12], ry: Math.PI / 2 });
      crate(b, { at: [-4.6, 0, 16], label: 'ROSIN' });
    });
    b.inCell('hall', () => {
      for (const [x, z] of [
        [-6, -12],
        [6, -14],
        [-8, -24],
        [3, -22],
        [9, -27],
        [-3, -32],
      ])
        crate(b, { at: [x, 0, z], size: [1.5, 1.15, 1], label: 'FELT' });
    });
    L.mark('start', 0, 0, 18, 0);
    L.mark('bench', -5.0, 0, 8, -Math.PI / 2);
    L.mark('desk', 4.0, 0, 12, -Math.PI / 2);
  },
  beats: [],
};

/** Photo studio used from the lab page. */
if (typeof window !== 'undefined')
  window.stage = {
    list: [],
    show(look, x, z, yaw = Math.PI, o = {}) {
      const { G, L } = window.lab;
      const s = new Sitter(G, L, look, x, z, yaw, o);
      this.list.push(s);
      return s;
    },
    clear() {
      for (const s of this.list) {
        window.lab.L.remove(s);
        s.body.dispose();
      }
      this.list.length = 0;
    },
  };
