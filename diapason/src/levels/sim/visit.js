// A VISITOR'S PASS: every gun on the board, plates to fire them at, and the room to play with. Nobody is in the cupboards.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { layGun } from '../../actors/pickups.js';
import { addUse } from '../../world/script.js';
import { FlapBoard } from '../../gfx/decks/front/flaps.js';
import { HALL, ROOMS } from './map.js';
import { RACK, placesOf } from './run.js';

const N = 9;
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3(1, 1, 1);

/** Brass plates on springs. Hit one and it lies down, and another gets up. */
class Plates {
  constructor(S, L) {
    this.S = S;
    this.L = L;
    this.hits = 0;
    this.places = placesOf(L);
    const { mats } = L.G.engine;
    const b = new ModelBuilder();
    b.lathe('iron', { seg: 18, crease: 0.5, tint: 0x55534c, profile: [[0.26, 0], [0.26, 0.04], [0.09, 0.09], [0.035, 0.2], [0.03, 1.1]] }); // prettier-ignore
    b.at({ y: 1.42, rx: Math.PI / 2 }, () => b.lathe('brass', { seg: 26, crease: 0.6, profile: [[0, -0.03], [0.3, -0.03], [0.33, 0], [0.3, 0.03], [0.09, 0.03], [0.07, 0.05], [0, 0.055]] })); // prettier-ignore
    b.at({ y: 1.42, rx: Math.PI / 2 }, () => b.lathe('enamel', { seg: 26, tint: 'oxide', profile: [[0.15, 0.034], [0.21, 0.034]] })); // prettier-ignore
    this.u = mats.actorUniforms();
    this.root = new THREE.InstancedMesh(b.geometry(), mats.actor(this.u, {}), N);
    this.root.frustumCulled = false;
    this.all = Array.from({ length: N }, (_, i) => {
      const t = { pos: new THREE.Vector3(0, -3, 0), yaw: 0, up: 0, want: 0, wait: 0.4 + i * 0.25 };
      t.target = L.addTarget({ pos: t.pos, r: 0.36, hp: 1e9, surf: 'metal', onHit: () => this.hit(t) });
      return t;
    });
    L.add(this);
  }
  hit(t) {
    if (!t.want) return;
    t.want = 0;
    t.wait = 1.2 + Math.random();
    this.hits++;
    this.S.G.audio?.at?.('bell_plate', t.pos, { vol: 0.7, rate: [1, 9 / 8, 4 / 3, 3 / 2, 5 / 3][this.hits % 5], range: 60, ref: 9 });
    this.S.G.hud.gauge('plates', { label: 'Plates', text: String(this.hits) });
  }
  _place(t) {
    const P = this.S.G.player.pos;
    const { floor } = this.places[this.L.blocks.now || 'none'];
    for (let i = 0; i < 30; i++) {
      const n = floor[Math.floor(Math.random() * floor.length)];
      const d = Math.hypot(n.x - P.x, n.z - P.z);
      if (d < 5 || this.all.some((o) => o !== t && o.want && Math.hypot(o.x - n.x, o.z - n.z) < 1.6)) continue;
      Object.assign(t, { x: n.x, z: n.z, yaw: Math.atan2(P.x - n.x, P.z - n.z) + (Math.random() - 0.5) * 0.7, want: 1 });
      return;
    }
  }
  update(dt) {
    this.L.light(this.u, 0, 1.4, 2);
    if (dt <= 0) return;
    const moving = this.L.blocks.busy;
    for (let i = 0; i < N; i++) {
      const t = this.all[i];
      if (moving) t.want = 0;
      if (!t.want && t.up <= 0 && !moving && (t.wait -= dt) <= 0) this._place(t);
      t.up = Math.max(0, Math.min(1, t.up + (t.want ? dt * 3.2 : -dt * 3.6)));
      const k = t.up * t.up * (3 - 2 * t.up);
      _q.setFromEuler(_e.set(((1 - k) * -Math.PI) / 2, t.yaw, 0, 'YXZ'));
      this.root.setMatrixAt(i, _m.compose(_p.set(t.x || 0, k > 0 ? 0 : -3, t.z || 0), _q, _s));
      t.pos.set(0, 1.42, 0).applyQuaternion(_q).add(_p);
      if (k < 0.5) t.pos.y = -3;
    }
    this.root.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    this.root.geometry.dispose();
    this.root.material.dispose();
    this.S.G.hud.gauge('plates', null);
  }
}

export async function visit(S, L) {
  const { G } = S;
  const W = G.weapons;
  W.restore(null);
  S.music('calm');
  const board = L.simFrames?.board ? new FlapBoard(L, L.simFrames.board.faces, {}) : null;
  board?.set({ head: ['VISITORS', ''], rows: [['', ''], ['PLEASE FIRE AT THE PLATES', ''], ['THE CUPBOARDS ARE EMPTY', ''], ['WE HAVE CHECKED', '']] }, S.time); // prettier-ignore
  let t = 0;
  L.add({
    update(dt) {
      board?.update(dt);
      // nobody has to count here
      if ((t -= dt) > 0) return;
      t = 2;
      for (const k of ['carbine', 'shutter', 'bell', 'reed']) if (W.has(k) && W.ammo[k]?.spare < 20) W.give(k);
      if (W.grenades < 2) W.give('clapper', 2);
    },
    dispose: () => board?.dispose(),
  });
  ['carbine', 'shutter', 'bell', 'reed'].forEach((kind, i) =>
    layGun(G, kind, { x: RACK.x, y: RACK.y - 0.15 + i * 0.36, z: RACK.z, yaw: 0 }, { label: `Borrow the ${W.def(kind).label.toLowerCase()}`, onTake: () => W.select(kind) }),
  ); // prettier-ignore
  S.door('in').unlock();
  new Plates(S, L);
  const rooms = ['lanes', 'ring', 'maze', 'ballroom', null];
  let i = 0;
  addUse(L, {
    pos: L.marks.get('plate'),
    label: 'Turn it into another room',
    reach: 2.4,
    cone: 0.8,
    when: () => !L.blocks.busy,
    fn: () => {
      const id = rooms[i++ % rooms.length];
      G.hud.place(id ? ROOMS[id].name : 'A floor');
      void L.blocks.become(id);
    },
  });
  S.objective('Try the guns', { x: RACK.x, y: 1.4, z: RACK.z }, { note: 'The plate on the floor turns the hall into another room', up: 0.7 });
  await S.until(() => W.has('carbine') || W.has('shutter') || W.has('bell') || W.has('reed') || G.player.pos.z < HALL.z);
  S.done();
}
