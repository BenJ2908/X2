// Small moving things: made like models, lit by the lamps where they are.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';

/** Put an object at a frame that the building gave us. */
export function seat(o, f) {
  o.position.set(f.x, f.y, f.z);
  if (f.q) o.quaternion.fromArray(f.q);
  else o.rotation.set(0, f.ry || 0, 0);
  return o;
}

/**
 * The colour of a cell's lamps, over and above how bright they are. The bake keeps what came in at the window and what came from the lamps in
 * one layer, but they are different colours: pull this toward blue as the lamps go down, and it is the lamps that go and the window that stays.
 */
export class Mood {
  constructor(L, name) {
    this.cell = L.cells.get(name);
    this.now = new THREE.Color(1, 1, 1);
    this.want = new THREE.Color(1, 1, 1);
    this.sec = 1;
    L.add(this);
  }
  to(r, g, b, sec = 1) {
    this.want.setRGB(r, g, b);
    this.sec = sec;
    if (!sec) this.now.copy(this.want);
  }
  update(dt) {
    this.now.lerp(this.want, 1 - Math.exp((-3 * dt) / Math.max(this.sec, 0.01)));
    this.cell.u.uMain.value.multiply(this.now);
  }
}

/** A handful of parts that share one light. Give it a point to be lit at, or let the first part decide. */
export class Live {
  constructor(L, at = null) {
    this.L = L;
    this.G = L.G;
    this.root = new THREE.Group();
    this.at = at;
    const { mats } = L.G.engine;
    this.u = mats.actorUniforms();
    this.mat = mats.actor(this.u, { weave: false });
    this.own = [];
    this.thing = L.add(this);
  }
  geo(build) {
    const b = new ModelBuilder();
    build(b);
    const g = b.geometry();
    this.own.push(g);
    return g;
  }
  part(build, frame = null, parent = this.root) {
    const m = new THREE.Mesh(this.geo(build), this.mat);
    if (frame) {
      seat(m, frame);
      this.at ||= [frame.x, frame.y + 0.2, frame.z];
    }
    parent.add(m);
    return m;
  }
  /** Many of the same: set them with put(i, matrix). */
  many(build, n, parent = this.root) {
    const m = new THREE.InstancedMesh(this.geo(build), this.mat, n);
    m.frustumCulled = false;
    parent.add(m);
    this.own.push(m);
    return m;
  }
  update(dt) {
    this.move?.(dt);
    if (this.at) this.L.light(this.u, this.at[0], this.at[1], this.at[2]);
  }
  dispose() {
    this.end?.();
    for (const g of this.own) g.dispose();
    this.mat.dispose();
  }
}

const _f = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _y = new THREE.Vector3(0, 1, 0);
const ONE = new THREE.Vector3(1, 1, 1);
/** A frame as a matrix. */
export function matrixOf(f, out = new THREE.Matrix4()) {
  if (f.q) _q.fromArray(f.q);
  else _q.setFromAxisAngle(_y, f.ry || 0);
  return out.compose(_p.set(f.x, f.y, f.z), _q, ONE);
}
/** A point given in a frame's own axes, in the world. */
export function pointOf(f, x, y, z) {
  matrixOf(f, _f);
  const v = _p.set(x, y, z).applyMatrix4(_f);
  return [v.x, v.y, v.z];
}
