// The firing range: a test level for everything in src/actors/weapons.js and src/actors/pickups.js.
//   node tools/range.mjs                      checks the rules (ammunition, swapping, upgrades, the Ring, pickups)
//   node tools/range.mjs --sheet /tmp/x.png   photographs every gun held, aimed, half way through reloading and firing
//   node tools/play.mjs --mod ../../tools/range.js --beat drill   the test pilot fights with each gun in turn
// Gongs hang at 5, 10, 20, 30, 45 and 60 metres. Behind you: a rack of real guns, and one of everything there is to pick up.
// Through the door on the right is the cellar, which is dark.
import * as THREE from 'three';
import { layGun, spawnPickup } from '../src/actors/pickups.js';
import { Spring } from '../src/core/util.js';
import { ModelBuilder } from '../src/gfx/builder.js';
import { Plan, bench, crate, drum, floorSign, sign } from '../src/gfx/kit.js';

/** x, metres down the range, radius. */
const GONGS = [
  [-4.3, 5, 0.42],
  [4.2, 10, 0.42],
  [-2.6, 20, 0.5],
  [2.7, 30, 0.5],
  [-1.3, 45, 0.6],
  [1.4, 60, 0.6],
];
const HOOK = 2.5;
const GUNS = ['carbine', 'shutter', 'bell', 'reed', 'chorus'];
const GOODS = ['carbine', 'shutter', 'bell', 'reed', 'clapper', 'tea'];
/** Where gun number i hangs on the rack. */
const place = (i) => ({ y: 0.8 + (i % 3) * 0.4, z: 3.8 - i * 0.55 });

function frame(b, [x, far, r]) {
  const z = -far;
  for (const s of [-1, 1]) {
    b.cyl('iron', { at: [x + s * (r + 0.22), 0, z], r: 0.028, h: HOOK + 0.08, solid: true });
    b.box('iron', { at: [x + s * (r + 0.22), 0, z], size: [0.09, 0.05, 0.7], bevel: 0.01 });
  }
  b.box('iron', { at: [x, HOOK + 0.04, z], size: [r * 2 + 0.6, 0.06, 0.06], bevel: 0.01 });
  floorSign(b, `${far} M`, { at: [x, 0, z + 1.1], h: 0.42, w: 1.5 });
}

/** A gong on two cords. It swings when it is struck, and each one has its own note. */
class Gong {
  constructor(G, L, [x, far, r], i) {
    this.G = G;
    this.L = L;
    this.rate = 2 ** (-i / 6);
    this.swing = new Spring(24, 1.1, 0);
    this.u = G.engine.mats.actorUniforms();
    this.drop = HOOK - 1.45;
    this.hits = 0;
    const b = new ModelBuilder();
    const y = -this.drop;
    const face = [[0, 0.035], [r * 0.3, 0.035], [r * 0.36, 0.012], [r * 0.86, 0.012], [r, -0.02], [r, -0.045], [r * 0.9, -0.03],
      [0, -0.02]]; // prettier-ignore
    b.lathe('brass', { at: [0, y, 0], rot: [Math.PI / 2, 0, 0], profile: face, seg: 28, crease: 0.5 });
    const ring = [[r * 0.6, 0.0135], [r * 0.74, 0.0135]]; // prettier-ignore
    b.lathe('enamel', { at: [0, y, 0], rot: [Math.PI / 2, 0, 0], profile: ring, seg: 28, tint: 0x8a3a2b });
    for (const s of [-1, 1]) b.cyl('leather', { at: [s * r * 0.7, y + r * 0.66, -0.02], r: 0.008, h: this.drop - r * 0.66, seg: 6 });
    this.root = new THREE.Mesh(b.geometry(), G.engine.mats.actor(this.u));
    this.root.position.set(x, HOOK, -far);
    L.add(this);
    L.addTarget({ pos: { x, y: 1.45, z: -far }, box: [r * 0.95, r * 0.95, 0.05], surf: 'metal', onHit: (h) => this.struck(h) });
  }
  struck(h) {
    this.hits++;
    this.swing.kick(Math.min(5, 1 + h.dmg / 22));
    this.G.audio?.at?.('bell_plate', this.root.position, { rate: this.rate, range: 90, vol: 0.5 });
  }
  update(dt) {
    this.swing.step(dt);
    this.root.rotation.x = this.swing.x * 0.4;
    const p = this.root.position;
    this.L.light(this.u, p.x, 1.4, p.z + 0.3);
  }
  dispose() {
    this.root.geometry.dispose();
  }
}

export default {
  id: 'range',
  ambient: [0.03, 0.028, 0.026],
  build(b, L) {
    const p = new Plan(b, L);
    p.room('hall', { x: [-6, 6], z: [-64, 5], h: 4.4, style: 'service' });
    p.room('cellar', { x: [6.7, 15], z: [-9, 4], h: 3.2, style: 'service' });
    p.link('hall', 'cellar', { w: 1.6, h: 2.3 });
    p.build();
    b.inCell('hall', () => {
      GONGS.forEach((g) => frame(b, g));
      sign(b, 'THE RANGE', { at: [0, 3.1, 4.98], ry: Math.PI, h: 0.5 });
      sign(b, 'ONE AT A TIME', { at: [-5.98, 2.2, -2.4], ry: Math.PI / 2, h: 0.22 });
      crate(b, { at: [-4.9, 0, -13], label: 'FELT' });
      crate(b, { at: [4.9, 0, -17], label: 'ROSIN' });
      drum(b, { at: [0.6, 0, -24], label: 'WHALE OIL' });
      bench(b, { at: [-5.3, 0, 1.6], ry: Math.PI / 2 });
      // the rack: a board to stand off the wall, and two pegs for each gun
      b.box('cloth', { at: [5.9, 0.5, 2.7], size: [0.07, 1.4, 3.3], bevel: 0.012, tint: 0x5f8a6e, solid: true });
      GUNS.forEach((_, i) => {
        const { y, z } = place(i);
        for (const s of [-1, 1]) b.cyl('brass', { at: [5.87, y - 0.045, z + s * 0.11], rot: [0, 0, Math.PI / 2], r: 0.012, h: 0.16, seg: 8 });
      });
    });
    b.inCell('cellar', () => {
      crate(b, { at: [13.6, 0, -7], label: 'CORK' });
      crate(b, { at: [13.7, 0.9, -7], size: [0.7, 0.6, 0.7], ry: 0.4, tint: 'celadon' });
      drum(b, { at: [8.2, 0, -7.6], tint: 'oxide' });
    });
    L.mark('start', 0, 0, 1.2, 0);
    L.mark('cellar', 13.6, 0, 1.6, 0.85);
    L.mark('close', 0.6, 0, -7, Math.PI);
    L.mark('left', -3.6, 0, -17, Math.PI);
    L.mark('right', 3.6, 0, -21, Math.PI);
    L.mark('far', 0, 0, -34, Math.PI);
  },
  setup(S, L) {
    const { G } = S;
    L.setPower('cellar', 0.05);
    L.gongs = GONGS.map((g, i) => new Gong(G, L, g, i));
    GUNS.forEach((k, i) => layGun(G, k, { x: 5.79, ...place(i), yaw: 0 }));
    GOODS.forEach((k, i) => spawnPickup(G, { x: -4 + i * 1.3, y: 0, z: 3.9 }, k, { every: 8 }));
  },
  beats: [
    {
      id: 'line',
      at: 'start',
      skip: (S) => kitOut(S),
      async run(S, L) {
        kitOut(S);
        S.objective('Ring all six gongs');
        await S.until(() => L.gongs.every((g) => g.hits > 0));
        S.done();
      },
    },
    {
      id: 'drill',
      at: 'start',
      async run(S) {
        for (const gun of GUNS) {
          S.G.weapons.select(gun);
          S.spawn(gun, [
            ['hush', 'left'],
            ['hush', 'right'],
            ['verger', 'far', { team: 'quiet' }],
          ]);
          await S.clear(gun, { text: `The ${S.G.weapons.def(gun).label.toLowerCase()}` });
        }
        S.end({ next: 'title' });
      },
    },
  ],
};
function kitOut(S) {
  for (const k of GUNS) S.issue(k);
  S.give('clapper', 3);
}
