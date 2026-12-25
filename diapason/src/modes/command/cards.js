// Two place cards held up over the table when only one of two districts can be kept. They stand square to the camera.
import * as THREE from 'three';
import { clamp, damp } from '../../core/util.js';
import { BODY, INK, PAPER, TITLE, write } from './pieces.js';
import { Quads } from './table.js';

const W = 512;
const H = 330;
const FACE = [[0, 0.5, 0.5, 1], [0.5, 0.5, 1, 1]]; // prettier-ignore
const EDGE = [0.02, 0.06, 0.03, 0.07]; // a plain bit of card
const LINE = [0.06, 0.06, 0.07, 0.07]; // and a bit of brass

export class Cards {
  constructor(root) {
    this.c = document.createElement('canvas');
    this.c.width = W * 2;
    this.c.height = H * 2;
    this.map = new THREE.CanvasTexture(this.c);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.map.anisotropy = 4;
    this.q = new Quads(this.map, 5);
    this.q.mesh.visible = false;
    this.q.mesh.renderOrder = 6;
    this.q.mat.depthTest = false;
    this.q.mat.transparent = true;
    root.add(this.q.mesh);
    this.up = 0;
    this.want = 0;
    this.warm = [0, 0];
    this.gone = [0, 0];
    this.over = -1;
    this.out = -1; // the one that was let go
    this.left = 1;
    this.at = [new THREE.Vector3(), new THREE.Vector3()]; // in the room, for the pointer
    this.r = 0.1;
  }
  show(list) {
    const g = this.c.getContext('2d');
    g.fillStyle = PAPER;
    g.fillRect(0, 0, W * 2, H);
    g.fillStyle = '#7c7263';
    g.fillRect(0, H, 48, H);
    g.fillStyle = '#d9a441';
    g.fillRect(48, H, 60, H);
    list.forEach((d, i) => {
      g.save();
      g.translate(i * W, 0);
      g.strokeStyle = '#a9854a';
      g.lineWidth = 5;
      g.strokeRect(15, 15, W - 30, H - 30);
      write(g, d.name, W / 2, 104, W - 76, 84, TITLE, INK);
      g.fillStyle = '#a9854a';
      g.fillRect(W / 2 - 60, 160, 120, 4);
      write(g, `${d.doors} front doors`, W / 2, 205, W - 80, 46, BODY, INK);
      write(g, d.note, W / 2, 262, W - 70, 40, BODY, '#5b4a33');
      g.restore();
    });
    this.map.needsUpdate = true;
    this.want = 1;
    this.out = -1;
    this.gone[0] = this.gone[1] = 0;
  }
  hide(out = -1) {
    this.want = 0;
    this.out = out;
  }
  update(dt) {
    this.up = damp(this.up, this.want || (this.out >= 0 && this.gone[this.out] < 1) ? 1 : 0, 7, dt);
    if (this.out >= 0) this.gone[this.out] = Math.min(1, this.gone[this.out] + dt * 1.5);
    for (let i = 0; i < 2; i++) this.warm[i] = damp(this.warm[i], this.over === i ? 1 : 0, 11, dt);
  }
  /** Square to the camera, whatever it is doing. */
  draw(cam, root, upright) {
    const Q = this.q;
    Q.mesh.visible = this.up > 0.01;
    if (!Q.mesh.visible) return;
    const d = 0.8;
    const h = Math.tan((cam.fov * Math.PI) / 360) * d; // half the height of the view there
    const w = h * cam.aspect;
    const half = upright ? w * 0.45 : Math.min(w * 0.3, h * 0.62);
    const gap = upright ? w * 0.475 : half * 1.09;
    qi.copy(root.quaternion).invert().multiply(cam.quaternion);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      const g = this.gone[i];
      const k = half * (1 + this.warm[i] * 0.05);
      const fall = g * g;
      // in the camera's own space first
      c.set(s * gap, h * (upright ? 0.16 : 0.1) - (1 - this.up) * h * 1.7 - fall * h * 1.8 + this.warm[i] * h * 0.02, -d);
      this.at[i].copy(c).applyQuaternion(cam.quaternion).add(cam.position);
      c.applyQuaternion(cam.quaternion).add(cam.position);
      root.worldToLocal(c);
      const roll = s * -0.018 + fall * s * -0.7;
      a.set(Math.cos(roll) * k, Math.sin(roll) * k, 0).applyQuaternion(qi);
      const t = Math.cos(fall * 1.3);
      b.set(-Math.sin(roll) * k * 0.645 * t, Math.cos(roll) * k * 0.645 * t, 0).applyQuaternion(qi);
      e.set(k * 0.02, -k * 0.03, -0.001)
        .applyQuaternion(qi)
        .add(c);
      Q.set(i, e, a, b, EDGE, 0.3);
      const f = (0.72 + this.warm[i] * 0.2) * (1 - g * 0.6);
      Q.set(2 + i, c, a, b, FACE[i], f, f * 0.98, f * 0.93);
    }
    // how long there is to think
    const L = clamp(this.left) * gap * 1.6;
    c.set(0, h * (upright ? 0.16 : 0.1) - half * 0.645 - h * 0.075 - (1 - this.up) * h * 1.7, -d)
      .applyQuaternion(cam.quaternion)
      .add(cam.position);
    root.worldToLocal(c);
    a.set(L, 0, 0).applyQuaternion(qi);
    b.set(0, h * 0.007, 0).applyQuaternion(qi);
    if (this.want) Q.set(4, c, a, b, LINE, 0.9);
    else Q.hide(4);
    Q.flush();
    this.r = half * 0.8;
  }
  dispose() {
    this.q.mesh.removeFromParent();
    this.q.dispose();
    this.map.dispose();
  }
}
const a = new THREE.Vector3();
const b = new THREE.Vector3();
const c = new THREE.Vector3();
const e = new THREE.Vector3();
const qi = new THREE.Quaternion();
