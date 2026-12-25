// Three terraces standing up from the roof of the tine: Candlewick, Tallow Street and Reedham, with their lamps on. They
// are here so that when a tender drinks, the gunner can watch the windows go out, one after another. One mesh, one call.
import * as THREE from 'three';
import { makeRng } from '../../core/util.js';
import * as GLSL from './shaders.js';
import { DEG } from './models.js';
import { STREETS } from './waves.js';

const LONG = 250;
const BASE = -420; // down past the edge of the roof, however far that is
const EAVES = 9;
const TOP = 20;

function build() {
  const pos = [];
  const nor = [];
  const tag = [];
  const idx = [];
  const quad = (F, a, b, c, d, n, t) => {
    const base = pos.length / 3;
    for (const p of [a, b, c, d]) pos.push(...F(p));
    const m = F(n, true);
    for (let i = 0; i < 4; i++) nor.push(...m) && tag.push(...t);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  Object.values(STREETS).forEach((s, k) => {
    const r = makeRng(31 + k * 7);
    const a = s.at[0] * DEG;
    const [sin, cos] = [Math.sin(a), Math.cos(a)];
    // x along the street, y up, z toward the gun
    const F = ([x, y, z], dir) => {
      const far = dir ? 0 : s.at[2];
      return [-sin * (far - z) + cos * x, y, -cos * (far - z) - sin * x];
    };
    const wall = (x0, x1, y0, y1, z, t) => quad(F, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], t);
    const plain = [k, 0, 0, r()];
    wall(-LONG / 2, LONG / 2, BASE, EAVES, 0, plain);
    // the roof leans back, and has a glass ridge along it
    quad(
      F,
      [-LONG / 2 - 2, EAVES, 2],
      [LONG / 2 + 2, EAVES, 2],
      [LONG / 2 + 2, TOP - 5, -14],
      [-LONG / 2 - 2, TOP - 5, -14],
      [0, 0.82, 0.57],
      [k, 0, 2, r()],
    );
    for (const e of [-1, 1]) {
      const x = (e * LONG) / 2;
      quad(F, [x, BASE, 0], [x, BASE, -30], [x, TOP - 5, -30], [x, EAVES, 0], [e, 0, 0], plain);
    }
    // gables with a chimney each: the skyline is what makes it a street
    for (let i = 0; i < 5; i++) {
      const x = -LONG / 2 + (LONG * (i + 0.5)) / 5;
      const h = TOP + 1 + r() * 5;
      const base = pos.length / 3;
      for (const p of [
        [x - 11, EAVES - 1, 3],
        [x + 11, EAVES - 1, 3],
        [x, h, 3],
      ])
        pos.push(...F(p)) && nor.push(...F([0, 0, 1], true)) && tag.push(...plain);
      idx.push(base, base + 1, base + 2);
      wall(x + 14, x + 19, EAVES, TOP + 9 + r() * 6, -4, plain);
      wall(x - 2.6, x + 2.6, EAVES + 1, EAVES + 7, 3.4, [k, (x + LONG / 2) / LONG, 1, r()]);
    }
    const n = 34;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const x = (u - 0.5) * (LONG - 8);
      for (let row = 0; row < 3; row++) wall(x - 2.1, x + 2.1, -19 + row * 9, -13 + row * 9, 0.6, [k, u, r() < 0.14 ? 3 : 1, r()]);
      quad(
        F,
        [x - 3.1, TOP - 5, -13.4],
        [x + 3.1, TOP - 5, -13.4],
        [x + 3.1, TOP, -15],
        [x - 3.1, TOP, -15],
        [0, 0.4, 0.9],
        [k, u, 1, 0.2 + r() * 0.2],
      );
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aTag', new THREE.Float32BufferAttribute(tag, 4));
  g.setIndex(idx);
  return g;
}

export class Streets {
  constructor(sky) {
    this.lit = { value: new THREE.Vector3(1, 1, 1) };
    this.order = Object.values(STREETS).map((s) => s.i);
    this.mesh = new THREE.Mesh(
      build(),
      new THREE.ShaderMaterial({
        name: 'streets',
        uniforms: { ...sky.u, uLit: this.lit },
        vertexShader: GLSL.STREET_VERT,
        fragmentShader: GLSL.STREET_FRAG,
        side: THREE.DoubleSide,
      }),
    );
    this.mesh.name = 'streets';
    this.mesh.frustumCulled = false;
    sky.root.add(this.mesh);
  }
  /** District i has k of its lamps left. */
  light(i, k) {
    const n = this.order.indexOf(i);
    if (n >= 0) this.lit.value.setComponent(n, k);
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
