// Where the work is done. A rig has the strobe, whatever moves, and knows where to look from:
//   strobe, grip            the instrument and the hands (see strobe.js, grip.js)
//   how, lift               'tee' or 'tap', and whether up and down turn it too
//   stand(), yaw            where the person stands, and which way they face
//   shot(tall), up(h)       where the camera goes for the work, and to look up; tall: the screen is upright
//   move(dt, s)             once a frame. s: { k (how loud, 0..1), cents, angle, push, away, lamp, tap }
//   tone, base              the sound it makes, and the note that sound is recorded at
//   song(top)               it is true: let it sing. top: something stops the wave at this height
//   level                   how high the wave has got        spot   where its sounds come from
import * as THREE from 'three';
import { Cable } from './cable.js';
import { Grip } from './grip.js';
import { block, part, rod } from './shapes.js';
import { EYE, Strobe } from './strobe.js';
import { C } from '../../gfx/guns/shapes.js';
import { gunMaterial } from '../../gfx/guns/rig.js';
import { tuningCollar } from '../../gfx/decks/front/organ.js';
import { clamp, damp } from '../../core/util.js';

const v = new THREE.Vector3();
const near = (a, b, d) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < d;

/** One pair of hands to a level; whoever is working has them. */
export function handsOf(L) {
  if (!L.grip) {
    const g = (L.grip = new Grip(L));
    L.add({
      dispose() {
        g.dispose();
        if (L.grip === g) L.grip = null;
      },
    });
  }
  return L.grip;
}
/** Start compiling what will be needed, so that nothing stutters when it is first seen. */
export function ready(L, ...objects) {
  const E = L.G.engine;
  if (!E.post?.hdr) return;
  const was = E.renderer.getRenderTarget();
  E.renderer.setRenderTarget(E.post.hdr);
  for (const o of objects) E.renderer.compile(o, E.camera, L.scene);
  E.renderer.setRenderTarget(was);
}

/** What is there to stand on, and is there a desk in the way? Heights above the mark. */
function footing(L, m) {
  const c = Math.cos(m.yaw);
  const s = Math.sin(m.yaw);
  const drop = (x, z) => {
    const h = L.phys?.ray?.(m.x + x * c + z * s, m.y + 1.8, m.z - x * s + z * c, 0, -1, 0, 3);
    return h ? m.y + 1.8 - h.t - m.y : 0;
  };
  const h = drop(0.2, -0.42);
  return h > 0.5 ? { z: -0.06, step: Math.max(0, Math.min(0.4, drop(0.2, -0.06))) } : { z: -0.42, step: Math.max(0, h) };
}

/** A strobe on its column. o: { at, ry, plate, number, scale, … }. Lives in the level until it is reset. */
export function standStrobe(L, o) {
  const m = { x: o.at[0], y: o.at[1], z: o.at[2], yaw: o.ry || 0 };
  const s = new Strobe(L, { ...footing(L, m), ...o });
  (L.strobes ||= []).push(s);
  L.add(s);
  return s;
}

export class StringRig {
  /** m: { x, y, z, yaw } the mark. o: the mode's options. */
  constructor(L, m, o) {
    this.L = L;
    this.how = 'tee';
    this.lift = false;
    this.tone = 'string_pluck';
    this.base = 110;
    this.strobe = o.strobe || (L.strobes || []).find((s) => near(s.root.position, m, 0.7));
    this.strobe ||= standStrobe(L, { at: [m.x, m.y, m.z], ry: m.yaw, plate: o.plate, number: o.number });
    const root = this.strobe.root;
    this.mat = root.matrixWorld;
    this.reach = o.reach || 1.9;
    const p = this.at(0, 0, -this.reach);
    this.cable = o.cable || (L.cables || []).find((c) => Math.hypot(c.foot.x - p.x, c.foot.z - p.z) < 0.5);
    if (!this.cable) {
      // one of the building's strings: put a sheath over it that can move
      const roof = L.phys?.ray?.(m.x, m.y + 2.2, m.z, 0, 1, 0, 60);
      const up = o.up || (roof ? 2.2 + roof.t : 18);
      this.cable = L.add(new Cable(L, { at: [p.x, m.y, p.z], ry: m.yaw, r: (o.r || 0.34) * 1.035, up, sheath: true }));
      ready(L, this.cable.root);
    }
    this.grip = handsOf(L);
    this.spot = this.at(0, 1.6, -this.reach + 0.4, new THREE.Vector3());
  }
  /** A point in the frame of the stand: x right, y up from the mark, z back toward the person. */
  at(x, y, z, out = new THREE.Vector3()) {
    return out.set(x, y, z).applyMatrix4(this.mat);
  }
  begin() {
    this.strobe.wake();
    this.grip.to(this.strobe.peg, 'tee');
  }
  shot(tall) {
    const { x, z } = this.strobe;
    if (tall) return { pos: this.at(x - 0.13, EYE + 0.27, z + 1.3), look: this.at(x - 0.035, EYE - 0.07, z), fov: 62 };
    return { pos: this.at(x - 0.5, EYE + 0.19, z + 1.12), look: this.at(x - 0.17, EYE - 0.115, z), fov: 47 };
  }
  /** Where the person stands. */
  stand() {
    return this.at(this.strobe.x - 0.16, 0, this.strobe.z + 0.98);
  }
  get yaw() {
    return this.strobe.root.rotation.y;
  }
  /** Looking up along the string, or at a point on it. Under a gallery there is only the gallery: lean out until the view is clear. */
  up(h, tall, spot) {
    const { x, z } = this.strobe;
    const look = spot ? new THREE.Vector3().fromArray(spot) : this.at(0, h, -this.reach);
    // not only the place we look at: the wave runs on from there
    const on = spot ? look : this.at(0, Math.min(h * 1.9, (this.cable.up || 9) - 1), -this.reach);
    let pos;
    for (const lean of [0, 0.5, 1, 1.4, 1.75]) {
      pos = this.at(x - 0.3 - lean * 0.25, EYE + 0.3, z + 1.25 - lean);
      if (this._clear(pos, look) && this._clear(pos, on)) break;
    }
    return { pos, look, fov: tall ? 74 : 62 };
  }
  _clear(a, b) {
    const far = v.subVectors(b, a).length();
    v.divideScalar(far);
    return !this.L.phys?.ray?.(a.x, a.y, a.z, v.x, v.y, v.z, far - (this.cable.r || 0.3) - 0.7, 255);
  }
  get level() {
    return this.cable.front ?? 999;
  }
  song(top) {
    this.cable.run?.(top);
  }
  move(dt, s) {
    this.cable.sing?.(s.k, dt);
    this.grip.update(dt, s);
  }
  /** Leave everything as it should stand when nobody is there. rest: how much the string goes on humming. */
  end(rest) {
    this.grip.leave();
    this.strobe.idle(rest !== undefined);
    this.cable.sing?.(0, 0);
    if (rest !== undefined) this.cable.rest = rest;
  }
  /** How high above the floor a point in the world is. */
  height(p) {
    return v.fromArray(p).y - this.strobe.root.position.y;
  }
}

/**
 * A pipe of the organ. f: what tuningPipe(b, { …, live: true }) returned: where its collar is. The strobe is a small one, clamped to
 * the pipe itself, and the key is a hammer: tap the collar down and the pipe is shorter and sharper.
 */
const SMALL = 0.52;
const AT = [-0.255, -0.2, 0.075]; // where the small drum hangs, from the middle of the collar: left, for the key comes from the right
export class PipeRig {
  constructor(L, f, o) {
    this.L = L;
    this.how = 'tap';
    this.lift = true;
    this.tone = 'organ_note';
    this.base = 220;
    this.f = f;
    const { mats } = L.G.engine;
    this.root = new THREE.Group();
    this.root.position.set(f.x, f.y, f.z);
    this.root.rotation.y = f.ry || 0;
    this.root.updateMatrixWorld(true);
    this.mat = this.root.matrixWorld;
    const small = { x: AT[0], y: AT[1], z: AT[2], scale: SMALL, column: false };
    this.strobe = L.add(new Strobe(L, { at: [f.x, f.y, f.z], ry: f.ry, plate: o.plate, number: o.number, ...small }));
    this.strobe.face(this.at(-0.04, 0.04, 0.9));
    const r = f.r || 0.075;
    const m = (this.skin = gunMaterial(mats, this.strobe.u));
    m.envMap = this.strobe.mat.envMap;
    // a band round the pipe and an arm to the drum
    this.root.add(new THREE.Mesh(part(`clamp ${r}`, (b) => bracket(b, r), 0.004), m));
    this.collar = new THREE.Mesh(part(`collar ${r}`, (b) => tuningCollar(b, { r }), 0.005), m);
    this.root.add(this.collar);
    this.hand = new THREE.Group(); // where the key strikes
    this.root.add(this.hand);
    this.grip = handsOf(L);
    this.spot = this.at(0, 0, 0.1);
    this.side = 1;
    this.y = 0.09;
    // it stays on the pipe afterwards, like the one that was there before; tuned again, the new one takes its place
    const all = (L.pipeRigs ||= []);
    const before = all.find((p) => Math.hypot(p.f.x - f.x, p.f.y - f.y, p.f.z - f.z) < 0.1);
    for (const t of before?.fitted || []) {
      L.remove(t);
      t.dispose();
    }
    const collar = {
      root: this.root,
      update() {},
      dispose: () => {
        this.root.removeFromParent();
        m.dispose();
        all.splice(all.indexOf(this), 1);
      },
    };
    this.fitted = [this.strobe, L.add(collar)];
    all.push(this);
    ready(L, this.root, this.strobe.root);
  }
  at(x, y, z, out = new THREE.Vector3()) {
    return out.set(x, y, z).applyMatrix4(this.mat);
  }
  begin() {
    this.strobe.wake();
    this.grip.to(this.hand, 'tap');
  }
  stand() {
    return this.at(-0.06, 0, 0.95).setY(this.f.y - 1.9);
  }
  get yaw() {
    return this.f.ry || 0;
  }
  shot(tall) {
    if (tall) return { pos: this.at(-0.075, 0.12, 1.2), look: this.at(-0.075, -0.1, 0), fov: 59 };
    return { pos: this.at(-0.03, 0.08, 0.84), look: this.at(-0.06, -0.09, 0), fov: 44 };
  }
  up(h, tall) {
    return { pos: this.at(-0.3, -0.05, 1.05), look: this.at(0.05, 0.4, 0), fov: tall ? 66 : 56 };
  }
  get level() {
    return 999;
  }
  /** It clears its throat. Small: the camera is a metre away and there is a disc to look at. */
  song() {
    this.L.G.fx?.smoke?.(this.at(0, 0.27, 0), { n: 4, size: 0.06, life: 1.1, rise: 0.55, soft: true, alpha: 0.24, color: 0xf0dfb8 });
  }
  move(dt, s) {
    // the collar only goes where it is knocked
    this.y = damp(this.y, clamp(0.085 - s.pull * 0.0019, -0.1, 0.12), 26, dt);
    this.collar.position.y = this.y;
    if (s.tap) this.side = damp(this.side, Math.sign(s.tap), 20, dt);
    const k = this.side;
    this.hand.position.set((this.f.r || 0.075) + 0.018, this.y + k * (0.082 + 0.05 * (1 - Math.min(1, Math.abs(s.tap) * 1.6))), 0.035);
    this.grip.update(dt, s);
  }
  end(rest) {
    this.grip.leave();
    this.strobe.idle(rest !== undefined);
  }
  height(p) {
    return v.fromArray(p).y - this.f.y;
  }
}
/** What holds the small strobe on to the pipe. */
function bracket(b, r) {
  const y = AT[1] - 0.316 * SMALL;
  const o = { tint: C.brass, seg: 30, crease: 0.5 };
  const band = [[r + 0.001, 0], [r + 0.009, 0.002], [r + 0.011, 0.02], [r + 0.009, 0.038], [r + 0.001, 0.04]]; // prettier-ignore
  b.lathe('brass', { ...o, at: [0, y - 0.02, 0], profile: band });
  const s = Math.sign(AT[0]);
  block(b, 'brass', [s * (r + 0.014), y, 0.012], [0.03, 0.036, 0.04], { tint: C.gilt, bevel: 0.004 });
  rod(b, 'brass', [s * (r + 0.02), y, 0.012], [AT[0] - s * 0.02, y, AT[2] - 0.02], 0.0085, { n: 14, tint: C.gilt });
  b.cyl('brass', { at: [s * (r + 0.03), y + 0.018, 0.012], r: 0.008, h: 0.026, seg: 12, bevel: 0.002, tint: C.gilt });
}
