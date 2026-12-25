// WHERE THE SCORE IS WRITTEN: beside the sight, in twenty bulbs on the wall, and on a list of people who have been here before you.
import * as THREE from 'three';
import { BULBS } from './map.js';

/** Everybody who has had a go, best first. */
export const LADDER = [
  { name: 'THE MOP', points: 120000, say: 'You have passed the mop' },
  { name: 'MR POCOCK', points: 60000, say: 'You have passed Mr Pocock' },
  { name: 'THE LAUNDRY', points: 30000, say: 'You have passed the laundry' },
  { name: 'PELL', points: 14000, say: 'You have passed Pell, who had a tray' },
  { name: 'DUNNOCK', points: 6000, say: 'You have passed Dunnock' },
  { name: 'BINNS', points: 1500, say: 'You have passed Binns' },
];

/** What the last one was worth, for a moment, beside the sight. */
export class Pops {
  constructor(G) {
    this.G = G;
    this.i = 0;
    this.box = document.createElement('div');
    this.box.setAttribute('aria-hidden', 'true');
    Object.assign(this.box.style, { position: 'absolute', left: '50%', top: '50%', width: '0', height: '0', pointerEvents: 'none', fontSize: 'clamp(15px, 2.7vmin, 27px)' }); // prettier-ignore
    this.all = Array.from({ length: 8 }, () => {
      const e = document.createElement('div');
      Object.assign(e.style, { position: 'absolute', whiteSpace: 'nowrap', fontWeight: '700', opacity: '0', textShadow: '0 0 .35em #17130f, 0 0 .12em #17130f' }); // prettier-ignore
      this.box.append(e);
      return e;
    });
    G.hud.el.append(this.box);
  }
  /** side: 1 right of the sight (what it was worth), -1 left of it (how many times). */
  show(text, side, loud) {
    const e = this.all[this.i++ % this.all.length];
    if (e.textContent !== text) e.textContent = text;
    e.style.color = loud ? '#ffce6b' : '#f6ecd6';
    e.style[side > 0 ? 'left' : 'right'] = '2.3em';
    e.style[side > 0 ? 'right' : 'left'] = 'auto';
    const still = !!this.G.settings.reduce;
    const at = (y, s, o, offset) => ({ opacity: o, offset, transform: still ? 'none' : `translateY(${y}em) scale(${s})` });
    e.getAnimations().forEach((a) => a.cancel());
    const s = loud ? 1.3 : 1;
    e.animate([at(0.4, 0.5 * s, 0, 0), at(-0.7, 1.16 * s, 1, 0.1), at(-0.6, s, 1, 0.2), at(-0.9, s, 1, 0.65), at(-1.9, 0.9 * s, 0, 1)], { duration: loud ? 1150 : 900, easing: 'ease-out' }); // prettier-ignore
  }
  dispose() {
    this.box.remove();
  }
}

const OFF = new THREE.Color(0.075, 0.05, 0.035);
const ON = new THREE.Color(7, 3.4, 0.95);
const GOLD = new THREE.Color(9, 6.4, 2.6);
const _m = new THREE.Matrix4();
const _c = new THREE.Color();
/** One bulb for each question answered; the fifth, the tenth and the twentieth are larger, and those are the medals. */
export class Bulbs {
  constructor(L) {
    this.L = L;
    this.lit = 0;
    this.want = 0;
    this.t = 0;
    this.k = BULBS.map(() => 0);
    this.root = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 14, 10), new THREE.MeshBasicMaterial(), BULBS.length);
    BULBS.forEach((q, i) => {
      this.root.setMatrixAt(i, _m.makeScale(q.r, q.r, q.r).setPosition(q.x, q.y, q.z));
      this.root.setColorAt(i, OFF);
    });
    L.add(this);
  }
  /** One after another, with a click. */
  show(n) {
    this.want = Math.min(BULBS.length, n);
  }
  update(dt) {
    this.t -= dt;
    if (this.lit !== this.want && this.t <= 0) {
      this.t = 0.14;
      if (this.lit < this.want) this.L.G.audio?.at?.('lamp_on', BULBS[this.lit], { vol: 0.9, range: 60, ref: 12 });
      this.lit += Math.sign(this.want - this.lit);
    }
    let moved = false;
    for (let i = 0; i < BULBS.length; i++) {
      const to = i < this.lit ? 1 : 0;
      if (Math.abs(this.k[i] - to) < 0.004) continue;
      moved = true;
      this.k[i] += (to - this.k[i]) * Math.min(1, dt * 9);
      if (Math.abs(this.k[i] - to) < 0.004) this.k[i] = to;
      this.root.setColorAt(i, _c.copy(OFF).lerp(BULBS[i].r > 1.2 ? GOLD : ON, this.k[i]));
    }
    if (moved) this.root.instanceColor.needsUpdate = true;
  }
  dispose() {
    this.root.geometry.dispose();
    this.root.material.dispose();
    this.root.dispose();
  }
}
