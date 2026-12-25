// What the room does while the station rings: rings in a cup of tea, pencils that walk, lamps that dip, a picture that bends.
import * as THREE from 'three';
import { clamp, makeRng } from '../../core/util.js';
import * as M from './models.js';

const TEA_VERT = 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }';
const TEA_FRAG = /* glsl */ `
uniform float uT, uAmp; uniform vec3 uLight; varying vec2 vP;
void main(){
  float r = length(vP), a = uAmp;
  // rings standing in the cup, and past a certain loudness the square figure that every liquid finds for itself
  float w = cos(r*21.0)*cos(uT*21.0) + .6*cos(r*33.0 + 1.0)*cos(uT*34.0);
  float k = smoothstep(.45, .85, a), e = smoothstep(1.0, .8, r)*a;
  float h = w*e*(1.0 - k);
  vec2 s = vec2(dFdx(h), dFdy(h))/max(length(dFdx(vP)) + length(dFdy(vP)), 1e-4);
  vec2 g = mat2(.866, .5, -.5, .866)*vP*11.0; float sq = abs(cos(g.x)*cos(g.y))*k*e*(.72 + .28*cos(uT*17.0));
  float sl = clamp((s.x*.6 - s.y)*.10, -1.0, 1.0) + sq*sq*1.3 - .3*k*e;
  vec3 tea = vec3(.17, .052, .012)*(1.0 - .45*r*r);
  float sheen = smoothstep(.30, .9, vP.y*.7 + .35 + sl*.9);
  vec3 c = tea*(1.0 + 1.6*max(sl, 0.0)) + vec3(1.0, .80, .60)*(.05 + .34*sheen) + vec3(1.0,.9,.75)*pow(max(sl, 0.0), 3.0)*.9;
  gl_FragColor = vec4(c*uLight, 1.0);
}`;

/** Somebody's tea, and two pencils, on the strike desk of all places. */
export class Tea {
  constructor(desk) {
    this.desk = desk;
    const f = desk.F.lamps[0];
    this.board = new THREE.Object3D();
    desk.point(0, 1, 0, this.board.position);
    this.board.quaternion.fromArray(f.q);
    desk.root.add(this.board);
    this.cup = desk.mesh(M.cup(), this.board);
    this.cup.position.set(-0.405, 0.0042, 0.075);
    this.cup.rotation.y = -0.75;
    this.u = { uT: { value: 0 }, uAmp: { value: 0 }, uLight: { value: new THREE.Vector3(1, 1, 1) } };
    this.mat = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: TEA_VERT, fragmentShader: TEA_FRAG });
    this.geo = new THREE.CircleGeometry(1, 28);
    this.top = desk.mesh(this.geo, desk.root, this.mat);
    this.board.updateMatrixWorld(true);
    // the cup leans with the board; the tea does not
    this.top.position.set(0, M.TEA.y, 0).applyMatrix4(this.cup.matrixWorld.multiplyMatrices(this.board.matrixWorld, new THREE.Matrix4().makeTranslation(-0.405, 0.0042, 0.075)));
    this.top.rotation.set(-Math.PI / 2, 0, 0);
    this.top.scale.setScalar(M.TEA.r * 0.985);
    const rng = (this.rng = makeRng('pencils'));
    this.pencils = [
      [-0.23, 0.165, 0.09, 'mustard'],
      [-0.2, 0.19, -0.03, 'oxblood'],
    ].map(([x, z, a, tint]) => ({ mesh: desk.mesh(M.pencil(tint), this.board), home: [x, z, a], x, z, a, y: 0, vy: 0, vz: 0, roll: rng() * 6, off: false }));
    this.t = 0;
    this.put();
  }
  put() {
    for (const p of this.pencils) {
      if (p.off) continue;
      p.mesh.position.set(p.x, 0.0078 + p.y, p.z);
      p.mesh.rotation.set(0, p.a, 0);
      p.mesh.rotateX(p.roll);
    }
  }
  /** Straighten everything up. */
  reset() {
    for (const p of this.pencils) {
      [p.x, p.z, p.a] = p.home;
      p.y = p.vy = p.vz = 0;
      if (p.off) this.board.add(p.mesh);
      p.off = false;
    }
    this.put();
  }
  /** One of them has walked far enough. It rolls off the front of the desk, and it is the only thing you can hear. */
  fall() {
    const p = this.pencils[1];
    if (p.off || p.vz) return;
    p.vz = 0.02;
    this.desk.G.audio?.play?.('pencil_roll');
  }
  update(dt, shake) {
    this.t = (this.t + dt) % 1000;
    this.u.uT.value = this.t;
    this.u.uAmp.value += (clamp(shake * 1.15) - this.u.uAmp.value) * (1 - Math.exp(-5 * dt));
    const sh = this.desk.u.uSH.value[0];
    this.u.uLight.value.set(sh.x, sh.y, sh.z).multiplyScalar(0.85).addScalar(0.12);
    let moved = false;
    for (const p of this.pencils) {
      if (p.off) {
        this._drop(p, dt);
        continue;
      }
      if (p.vz) {
        // rolling
        p.vz += 0.62 * dt;
        p.z += p.vz * dt;
        p.roll += (p.vz * dt) / 0.0036;
        moved = true;
        if (p.z > 0.318) this._over(p);
        continue;
      }
      if (shake > 0.12 && p.y <= 0 && this.rng() < dt * (4 + 26 * shake)) {
        p.vy = 0.05 + 0.13 * shake * this.rng();
        p.dz = (this.rng() - 0.36) * 0.05 * shake;
        p.dx = (this.rng() - 0.5) * 0.05 * shake;
        p.da = (this.rng() - 0.5) * 1.5 * shake;
      }
      if (p.vy || p.y > 0) {
        p.vy -= 9.8 * dt * 0.55;
        p.y += p.vy * dt;
        p.x = clamp(p.x + (p.dx || 0) * dt * 4, -0.3, -0.13);
        p.z = clamp(p.z + (p.dz || 0) * dt * 4, 0.13, 0.27);
        p.a = clamp(p.a + (p.da || 0) * dt * 2, -0.35, 0.35);
        p.roll += (p.dz || 0) * dt * 400;
        if (p.y <= 0) p.y = p.vy = 0;
        moved = true;
      }
    }
    if (moved) this.put();
  }
  _over(p) {
    const w = this.desk;
    p.mesh.updateWorldMatrix(true, false);
    p.at = new THREE.Vector3().setFromMatrixPosition(p.mesh.matrixWorld);
    p.vel = new THREE.Vector3(Math.sin(w.ry), -0.25, Math.cos(w.ry)).multiplyScalar(p.vz);
    p.floor = w.point(0, 0.004, 0).y;
    w.root.attach(p.mesh);
    p.off = true;
    p.n = 0;
  }
  _drop(p, dt) {
    if (p.n > 3) return;
    p.vel.y -= 9.8 * dt;
    p.at.addScaledVector(p.vel, dt);
    p.mesh.rotateZ(dt * (7 - p.n * 2));
    if (p.at.y < p.floor) {
      p.at.y = p.floor;
      p.desk = this.desk.G.audio?.at?.('pencil', p.at, { vol: 1 / (1 + p.n * 1.1), rate: 1 + p.n * 0.06, range: 14 });
      p.vel.y = Math.abs(p.vel.y) * 0.36;
      if (++p.n > 3) p.mesh.rotation.set(0, p.a + 0.4, 0);
    }
    p.mesh.position.copy(p.at);
  }
  dispose() {
    this.geo.dispose();
    this.mat.dispose();
  }
}

/**
 * The picture and the lamps. Everything it touches is put back by dispose().
 * set({ dim 0..1, bend 0..1, close 0..1, hum 0..1 }): lamps down, light bending in the room, the edges drawing in, how hard it rings.
 */
export class Room {
  constructor(G, L, desk) {
    this.G = G;
    this.L = L;
    this.desk = desk;
    const u = G.engine.post.u;
    this.u = u;
    this.was = { ca: u.ca.value, vig: u.vig.value, bloom: u.bloom.value, ring: u.ring.value.clone(), sat: u.sat.value };
    const at = desk ? desk.center : { x: 0, y: 1, z: 0 };
    this.cell = L.cellAt?.(at.x, at.y, at.z) || null;
    this.power = this.cell?.power ?? 1;
    this.now = { dim: 0, bend: 0, close: 0, hum: 0 };
  }
  set(o) {
    const n = Object.assign(this.now, o);
    const { u, was } = this;
    const calm = this.G.settings.reduce;
    u.ca.value = was.ca + (calm ? 0 : 0.0042 * n.bend);
    u.vig.value = was.vig + 0.26 * n.close;
    u.bloom.value = was.bloom + 0.25 * n.bend;
    u.sat.value = was.sat - 0.12 * n.close;
    // small steps, or the lamps think the mains has failed and flicker
    if (this.cell) this.cell.power = this.power * (1 - 0.72 * n.dim);
    if (this.desk) this.desk.shake = n.hum;
  }
  dispose() {
    const { u, was } = this;
    u.ca.value = was.ca;
    u.vig.value = was.vig;
    u.bloom.value = was.bloom;
    u.sat.value = was.sat;
    u.ring.value.copy(was.ring);
    if (this.cell) this.cell.power = this.power;
    if (this.desk) this.desk.shake = 0;
  }
}
