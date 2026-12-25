// Everything in the hall that moves without being a person: the departure board, the lifts, the tram, the telescope.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { FlapBoard, gate, telescopeTube } from '../../gfx/decks/front.js';
import { makeShip } from '../../gfx/ships.js';
import { board as boardText } from '../../story/notices.js';
import { Lifts } from './lifts.js';

export function hang(S, L) {
  const { F } = L;
  const T = L.tonight;
  const { G } = L;
  const H = (L.H = {});
  H.board = new FlapBoard(L, F.board);
  H.board.set(says(G, T), true);
  H.lifts = new Lifts(L, F);
  H.tram = new Tram(L, F.tram);
  still(L, F.telescope.tube, telescopeTube);
  const B = H.board;
  L.add({
    update: (dt) => B.update(dt),
    dispose() {
      for (const m of B.meshes) m.removeFromParent();
      for (const q of [B.geo, B.mat, B.tex]) q.dispose();
    },
  });
  return H;
}
/** What the big board has on it: the days left, or how it came out. */
function says(G, T) {
  const d = G.save.data;
  if (d.ending && !T.visitor && d.chapter >= 8) return boardText(d.ending);
  return boardText(T.n, T.n === 3 && !!d.flags.dark);
}
/** One small thing built in place, in the hall's own light. It goes when the level starts again, like anything else in L.things. */
export function still(L, f, fn, o = {}) {
  const mats = L.G.engine.mats;
  const u = mats.actorUniforms();
  const mb = new ModelBuilder();
  fn(mb);
  const m = new THREE.Mesh(mb.geometry(), mats.actor(u, {}));
  m.position.set(f.x, f.y, f.z);
  if (f.q) m.quaternion.fromArray(f.q);
  L.light(u, f.x, f.y + (o.up || 0.1), f.z);
  m.userData.u = u;
  L.add({ root: m, dispose: () => m.geometry.dispose() });
  return m;
}

/** The tram. It comes in, thinks about it, and goes out again. */
class Tram {
  constructor(L, f) {
    this.L = L;
    this.f = f;
    this.ship = makeShip(L.G, 'tram', {});
    const r = (this.root = this.ship.root);
    r.quaternion.fromArray(f.berth.q);
    this.along = new THREE.Vector3(0, 0, 1).applyQuaternion(r.quaternion);
    this.gate = still(L, f.gate, (mb) => gate(mb, -0.7, 0.7, 0));
    this.t = 14; // it is standing there as you come out of your door
    this.off = 0;
    this.update(0);
    L.add(this);
  }
  dispose() {
    this.ship.dispose?.();
  }
  /** 0 to 20 s standing, then out to the north, a while with nothing, and in from the south. */
  update(dt) {
    this.t = (this.t + dt) % 74;
    const t = this.t;
    const was = this.off;
    let s = 0;
    if (t > 20 && t < 60) s = Math.min(1, (t - 20) / 9) ** 2 * 60;
    else if (t >= 60) s = -((1 - Math.min(1, (t - 60) / 12)) ** 2) * 60;
    this.off = s;
    const { audio } = this.L.G;
    if (was === 0 && s > 0) {
      audio.play('tram_bell', { at: this.f.gate });
      audio.play('tram_run', { at: this.f.gate });
    }
    if (was < 0 && s === 0) audio.play('tram_stop', { at: this.f.gate });
    const r = this.ship.root;
    const b = this.f.berth;
    r.visible = Math.abs(s) < 40;
    r.position.set(b.x + this.along.x * s, b.y, b.z + this.along.z * s);
  }
}
