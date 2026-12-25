// The three great shutters of this deck. Each is a wall of louvres that can turn its blades, like the ones on any swell box, and can
// also be drawn up like a blind, so that something the size of a cutter can get out. Or something the size of a tender can get in.
import * as THREE from 'three';
import { LouvreBay, PressureCurtain } from '../../gfx/decks/works.js';
import { clamp, damp, lerp, smooth } from '../../core/util.js';
import { BAY, BAYS } from './map.js';

const STACK = 0.36; // how close the blades lie when they are gathered up
const CROOK = [0.05, -0.02, 0.07, -0.06, 0.02, -0.04, 0.03, 0.06, -0.03, 0.01, -0.05, 0.02];

export class Shutter extends LouvreBay {
  /** i: 0 to 2. The bottom is drawn up by `up` (0 on the sill, 1 out of the way), the blades are turned by `open` (0 shut). */
  constructor(L, i, o = {}) {
    super(L, { at: [BAYS[i], 0, BAY.z], w: BAY.w, h: BAY.h, blades: BAY.blades, open: 1, dial: [8.75, 2.2, 0.95], ...o });
    this.i = i;
    this.up = o.up || 0;
    this.crook = o.crook || 0;
    this.move = null;
    this.curtain = new PressureCurtain(L, { at: [BAYS[i], 0, -49.1], w: BAY.w, h: BAY.h, k: 0.9 });
    if (this.rays) this._patch(this.rays.material);
    // the curtain holds the air in, and people who have not thought about it
    this.rail = L.phys.addDynamic({
      type: 'box',
      c: [BAYS[i], i ? 10 : 2.6, -49.9],
      h: [8, i ? 10 : 2.6, 0.2],
      see: true,
      noShot: true,
      surf: 'cloth',
    });
    this.wind = L.G.audio?.loop?.(`w2:wind${i}`, 'wind_curtain', { x: BAYS[i], y: 7, z: -48 }, { vol: 0, range: 60 });
    this._pose();
  }
  /** Light that comes in under the blind has no stripes in it. */
  _patch(m) {
    m.uniforms.uB = { value: 0 };
    m.uniforms.uTop = { value: 0 };
    m.fragmentShader = m.fragmentShader
      .replace('uniform vec3 uColor;', 'uniform vec3 uColor; uniform float uB, uTop;')
      .replace('return 0.0; float i = floor', 'return 0.0; if (y < uTop) return 1.0-smoothstep(uB-soft-.01, uB+soft, y); float i = floor');
    m.needsUpdate = true;
  }
  /** Height of the lowest blade's bottom edge. */
  get bottom() {
    return (this.up || 0) * (this.h - STACK * this.n - 0.3);
  }
  /** How much light it lets in, 0 to 1. */
  get lit() {
    const B = this.bottom / this.h;
    return clamp(B * 1.25 + (1 - B) * smooth(this.open) * 0.85);
  }
  get home() {
    return this.up < 0.004 && this.open < 0.02;
  }
  _pose() {
    const { h, n, _m: m } = this;
    const B = this.bottom;
    const k = this.lag;
    const crook = this.crook || 0;
    let top = B;
    for (let i = 0; i < n; i++) {
      const rest = (h * (i + 0.5)) / n;
      const packed = B + 0.2 + STACK * i;
      const flat = this.up ? clamp((packed - rest) / STACK + 1) : 0;
      if (flat > 0.5 && B > 0.01) top = packed;
      const t = lerp(smooth(clamp(this.open * (1 + k) - (k * i) / n)), 1, flat);
      m.position.set(0, Math.max(rest, packed), 0);
      m.rotation.set(-(0.05 + t * 1.3) + CROOK[i % 12] * crook * 4, 0, CROOK[(i * 5) % 12] * crook * (flat > 0.5 ? 0.4 : 1));
      m.updateMatrix();
      this.mesh.setMatrixAt(i, m.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.pointer) this.pointer.rotation.z = 3.52 - 3.9 * this.lit;
    const { col } = this;
    col.c[1] = (B + h) / 2;
    col.h[1] = Math.max(0.1, (h - B) / 2);
    col.see = col.noShot = this.open > 0.34 && !this.up;
    if (col.b) this.L.phys.touch(col);
    if (this.rays) {
      const u = this.rays.material.uniforms;
      u.uOpen.value = this.open;
      u.uLag.value = k;
      if (u.uB) [u.uB.value, u.uTop.value] = [B, top + 0.1];
    }
    if (this.wind) this.wind.set?.({ vol: 0.1 + this.lit * 0.5 });
  }
  /** Put it somewhere at once. */
  put(up, open) {
    this.move?.ok();
    this.move = null;
    this.up = up;
    this.open = this.goal = open;
    this._pose();
    return this;
  }
  /** Take it there. ease: 'smooth' | 'fall' */
  glide(up, open, sec, ease = 'smooth') {
    this.move?.ok();
    return new Promise((ok) => (this.move = { t: 0, sec, ease, u0: this.up, u1: up, o0: this.open, o1: open, ok }));
  }
  /** By hand: k is how far the crank has been turned. The blind comes down first; in the last fifth the blades clap shut. */
  crank(k) {
    this.move = null;
    this.up = 1 - clamp(k / 0.8);
    this.open = this.goal = 1 - clamp((k - 0.8) / 0.2);
    this._pose();
  }
  update(dt) {
    const g = this.move;
    if (g && dt > 0) {
      g.t += dt;
      const t = clamp(g.t / g.sec);
      const k = g.ease === 'fall' ? t * t : smooth(t);
      this.up = lerp(g.u0, g.u1, k);
      this.open = this.goal = lerp(g.o0, g.o1, k);
      this._pose();
      if (t >= 1) {
        this.move = null;
        g.ok();
      }
    }
    super.update(dt);
    this.curtain.goal = 0.25 + 0.75 * this.lit;
  }
  dispose() {
    this.wind?.stop?.(0.2);
    this.L.phys.remove(this.rail);
    super.dispose();
  }
}

/** How much of the deck's light is on, all shut and all open. The sun has not been told about the alarm. */
const DAY = { green: [0.85, 1], amber: [1.2, 1.35], red: [1.35, 1.7] };
/** An alarm turns every lamp in the ship towards red. In here most of the light is daylight, and that keeps its colour. */
const COOL = { green: [1, 1, 1], amber: [0.95, 1.06, 1.22], red: [0.95, 1.25, 1.4] };
const _c = new THREE.Color();

/** The deck is lit from outside. This keeps the lamps, the dust and the fog in step with how much of the wall is open. */
export class Daylight {
  constructor(L, shutters) {
    this.L = L;
    this.shutters = shutters;
    this.root = new THREE.Group();
    this.fog = L.scene.fog.color.clone();
    this.k = this.value;
    this.cool = [...COOL.green];
    this.update(0);
    L.add(this);
  }
  get value() {
    return this.shutters.reduce((s, x) => s + x.lit, 0) / this.shutters.length;
  }
  update(dt) {
    const { L } = this;
    this.k = dt ? damp(this.k, this.value, 5, dt) : this.value;
    const [shut, open] = DAY[L.alert] || DAY.green;
    const p = shut + (open - shut) * Math.pow(this.k, 0.75);
    L.setPower('deck', p);
    const deck = L.cells.get('deck');
    if (!dt) deck._p = p;
    const c = COOL[L.alert] || COOL.green;
    this.cool.forEach((v, i) => (this.cool[i] = dt ? damp(v, c[i], 5, dt) : c[i]));
    if (dt) deck.u.uMain.value.multiply(_c.fromArray(this.cool)); // the level has just set it afresh
    L.scene.fog.color.copy(this.fog).multiplyScalar(0.3 + 0.7 * this.k);
  }
  dispose() {
    this.L.scene.fog.color.copy(this.fog);
  }
}
