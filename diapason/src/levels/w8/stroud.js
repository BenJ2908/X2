// Captain Stroud, at the far end, with one lamp and one chair. What she says depends on the week you have had: she lets go of a pencil, or she
// fights you once, properly, or she is sitting down.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { addUse } from '../../world/script.js';
import { CHOIR_TEXT, comfort } from './choir.js';
import { P as FLOOR, Y } from './map.js';
import { T, loyal, on } from './say.js';

const PI = Math.PI;

export function setupStroud(S, L) {
  comfort(S);
  if (loyal(S)) L.stroud = S.npc('stroud', 'chair', { do: 'sit', held: 'notebook', glance: false });
  else L.stroud = S.npc('stroud', 'stroud', { do: 'idle', held: 'notebook' });
}

export const stroud = [
  {
    id: 'stroud',
    at: 'crossing',
    async run(S, L) {
      L.clock.window(720, 630);
      if (!L.tone.on) L.tone.rounds(24);
      const she = L.stroud;
      S.objective(CHOIR_TEXT, () => (she.pos.y > FLOOR ? { x: 7.2, y: Y, z: 46.6 } : null));
      S.talk(on(S, 'choir_key'));
      S.nag(T.choir_idle, 34);
      await S.reach({ x: 7.4, y: Y, z: 46.4 }, { r: 3.4 });
      S.done();
      L.clock.hush = true;
      if (loyal(S)) await sitting(S, L, she);
      else if (S.flag('mercy')) await pencil(S, L, she);
      else await duel(S, L, she);
      L.clock.hush = false;
      S.door('stroud-door').unlock();
      S.sound('key_turn', 'stroud');
    },
    skip(S, L) {
      S.door('stroud-door').unlock();
    },
  },
  {
    id: 'last',
    at: 'vestry',
    save: false,
    async run(S, L) {
      L.tone.stop();
      S.door('last-door').unlock();
      await S.reach('last-door', { text: 'Go through to the Console', r: 1.4 });
      await S.reach('sill', { text: 'Go through to the Console', r: 1.3, sound: false });
      S.done();
      await S.fade(1, 0.5);
      onward(S);
      return S.later;
    },
  },
];
/** The bridge is the next building. The same shift goes on: nothing is counted afresh, nothing is taken away. */
function onward(S) {
  const { G } = S;
  G.checkpoint('w8', 'console');
  G.goto('w8', 'console', { restore: true });
}

// ---- she has had a good week of it ----------------------------------------------------------------------------------------------
async function pencil(S, L, she) {
  she.face(S.G.player);
  await S.talk(T.stroud_dissent);
  const why = S.flag('cap') ? 'cap' : S.flag('gap') ? 'gap' : S.flag('back') ? 'back' : 'cap';
  await S.talk(T[`stroud_${why}`]);
  await S.talk(S.flag('told_stroud') ? T.stroud_page_lights : T.stroud_page_moon);
  await S.say(...T.stroud_pencil[0]);
  she.hold('pencil');
  await S.wait(0.8);
  she.play('point');
  await S.wait(0.7);
  she.hold(null);
  const it = new Pencil(L, she);
  await S.say(...T.stroud_pencil[1]);
  she.goToMark({ x: it.at.x - 0.6, y: Y, z: it.at.z + 0.2, yaw: PI / 2 }, { near: 0.3, do: 'work' });
  await S.say(...T.stroud_pencil[2]);
}
/** It falls where she lets go of it, and rolls a little. */
class Pencil {
  constructor(L, she) {
    const a = she.yaw;
    this.at = new THREE.Vector3(she.pos.x - Math.sin(a) * 0.75, Y + 1.25, she.pos.z - Math.cos(a) * 0.75);
    const b = new ModelBuilder();
    b.cyl('enamel', { at: [0, -0.08, 0], r: 0.0045, h: 0.15, tint: 'mustard', seg: 6 });
    b.cyl('enamel', { at: [0, 0.07, 0], r: 0.0045, r2: 0.001, h: 0.018, tint: 'cream', seg: 6 });
    const { mats } = L.G.engine;
    this.u = mats.actorUniforms();
    this.root = new THREE.Mesh(b.geometry(), mats.actor(this.u, { weave: false }));
    this.root.rotation.set(0.3, a, PI / 2);
    this.L = L;
    this.v = 0;
    this.n = 0;
    L.add(this);
    this.update(0);
  }
  update(dt) {
    if (this.n < 3) {
      this.v -= 9.8 * dt;
      this.at.y += this.v * dt;
      this.root.rotation.x += dt * 5 * (this.n ? 0.4 : 1);
      if (this.at.y < Y + 0.006) {
        this.at.y = Y + 0.006;
        this.v *= -0.32;
        this.n++;
        this.L.G.audio?.at?.('impact_wood', this.at, { vol: 0.4 / this.n, rate: 2.4 });
        if (this.n === 3) this.root.rotation.x = 0;
      }
    } else if (this.n < 4) {
      this.roll = (this.roll || 0) + dt;
      this.at.x += dt * 0.35 * Math.max(0, 1 - this.roll);
      this.root.rotation.z = PI / 2;
    }
    this.root.position.copy(this.at);
    this.L.light(this.u, this.at.x, this.at.y + 0.4, this.at.z);
  }
  dispose() {
    this.root.geometry.dispose();
    this.root.material.dispose();
  }
}

// ---- nobody was shown any ---------------------------------------------------------------------------------------------------------
async function duel(S, L, she) {
  L.tone.stop(); // she would not take that advantage
  she.face(S.G.player);
  await S.talk(T.stroud_dissent.slice(0, 1));
  await S.talk(T.stroud_hard);
  const at = { x: she.pos.x, y: she.pos.y, z: she.pos.z, yaw: she.yaw };
  she.remove();
  S.music('fight');
  const [foe] = S.spawn('duel', [
    ['officer', at, { duel: true, look: 'stroud', who: 'stroud', name: 'Captain Stroud', barks: { idle: T.stroud_hard_idle }, alert: true }],
  ]);
  await S.clear('duel', { text: CHOIR_TEXT, note: 'Captain Stroud' });
  S.music('silence');
  foe.pose('sit', { loop: true });
  await S.talk(T.stroud_beaten);
  await take(S, 'Take the key off her belt', () => ({ x: foe.pos.x, y: foe.pos.y + 0.75, z: foe.pos.z }));
}
async function take(S, label, at) {
  const p = at();
  S.objective('Take the key', p, { kind: 'use', up: 0.5 });
  await new Promise((ok) => {
    const u = addUse(S.L, { pos: p, label, hold: 0.7, reach: 2.6, fn: () => (u.remove(), ok()) });
  });
  S.sound('key_turn', p, { rate: 1.5 });
  S.toast('The key to the Console', { icon: 'key' });
  S.done();
}

// ---- the other road ---------------------------------------------------------------------------------------------------------------------
async function sitting(S, L, she) {
  await S.talk(T.stroud_loyal);
  await S.ask(T.stroud_loyal_choice);
  await S.talk(T.stroud_loyal_key.slice(0, 2));
  she.hold(null);
  she.play('point');
  await take(S, 'Take the key', () => ({ x: she.pos.x - Math.sin(she.yaw) * 0.45, y: Y + 0.95, z: she.pos.z - Math.cos(she.yaw) * 0.45 }));
  she.hold('notebook');
  await S.talk(T.stroud_loyal_key.slice(2));
}
