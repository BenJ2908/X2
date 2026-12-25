// FORM 7-C, HAZARD. It hangs on a clip on the lift wall, and at the end of the shift it turns up again on a crate. The pencil is real:
// the name goes on as you hold the key down.
import * as THREE from 'three';

const [PW, PH] = [420, 594];
const LINES = [
  ['Name', 'FORTY'],
  ['Were you frightened', 'NO'],
  ['Was this in working hours', 'YES'],
  ['Next of kin', 'WICKS'],
];

/** Somebody's quick, unwilling signature, as points from 0 to 1. */
const NAME = [];
for (let i = 0; i <= 60; i++) {
  const t = i / 60;
  NAME.push([t, 0.5 - Math.sin(t * 21) * 0.34 * (1 - t * 0.7) - (t < 0.12 ? (0.12 - t) * 3 : 0) + (t > 0.9 ? (t - 0.9) * 2 : 0)]);
}

export class Form {
  constructor(L, car) {
    this.L = L;
    this.k = 0;
    this.counter = 0;
    const c = (this.canvas = document.createElement('canvas'));
    c.width = PW;
    c.height = PH;
    const t = (this.tex = new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    this._draw();
    this.u = L.G.engine.mats.actorUniforms();
    this.mat = L.G.engine.mats.actor(this.u, { weave: false });
    this.mat.map = t;
    const g = new THREE.PlaneGeometry(0.3, 0.424);
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(12).fill(1), 3));
    this.geo = g;
    this.root = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, color: 0x9a917f }));
    this.root.position.set(-1.37, 1.42, -0.3);
    this.root.rotation.y = Math.PI / 2;
    car.root.add(this.root);
    this.car = car;
  }
  /** Where a hand goes to sign it. */
  get at() {
    const p = this.root.getWorldPosition(this._p || (this._p = new THREE.Vector3()));
    return { x: p.x + 0.05, y: p.y - 0.1, z: p.z };
  }
  sign(k) {
    this.k = k;
    this._draw();
  }
  /** Wicks has signed too. */
  countersign() {
    this.counter = 1;
    this._draw();
  }
  /** Lay it flat on something in the open. */
  lay(x, y, z, turn = 0) {
    this.L.scene.add(this.root);
    this.root.position.set(x, y, z);
    this.root.rotation.set(-Math.PI / 2, 0, turn);
  }
  _draw() {
    const x = this.canvas.getContext('2d');
    x.fillStyle = '#efe4cb';
    x.fillRect(0, 0, PW, PH);
    x.strokeStyle = '#6a2a24';
    x.lineWidth = 3;
    x.strokeRect(16, 16, PW - 32, PH - 32);
    x.fillStyle = '#231a10';
    x.textAlign = 'center';
    x.font = '34px Federo';
    x.fillText('FORM 7-C, HAZARD', PW / 2, 66);
    x.font = '17px Federo';
    x.fillText('To be filled in before you are hurt', PW / 2, 92);
    x.textAlign = 'left';
    LINES.forEach(([q, a], i) => {
      const y = 150 + i * 54;
      x.font = '19px Federo';
      x.fillStyle = '#231a10';
      x.fillText(q, 38, y);
      x.fillStyle = '#3b5a78';
      x.font = '24px Federo';
      x.fillText(a, 292, y);
      x.fillStyle = '#b9a988';
      x.fillRect(38, y + 9, PW - 76, 1.5);
    });
    this._line(x, 'Signed', 420, this.k, '#2b3f63');
    this._line(x, 'Countersigned', 500, this.counter, '#7a2f22');
    x.fillStyle = '#231a10';
    x.font = '14px Federo';
    x.fillText('Three quarters of a scrip each. No change given.', 38, 560);
    this.tex.needsUpdate = true;
  }
  _line(x, label, y, k, ink) {
    x.fillStyle = '#231a10';
    x.font = '17px Federo';
    x.fillText(label, 38, y);
    x.fillRect(160, y + 4, PW - 200, 1.5);
    if (k <= 0) return;
    x.strokeStyle = ink;
    x.lineWidth = 3;
    x.beginPath();
    NAME.slice(0, Math.max(2, Math.ceil(NAME.length * k))).forEach(([u, v], i) => {
      const [px, py] = [170 + u * (PW - 230), y - 34 + v * 40];
      if (i) x.lineTo(px, py);
      else x.moveTo(px, py);
    });
    x.stroke();
  }
  dispose() {
    this.root.removeFromParent();
    this.root.material.dispose();
    this.mat.dispose();
    this.geo.dispose();
    this.tex.dispose();
  }
}
