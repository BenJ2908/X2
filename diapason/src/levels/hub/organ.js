// The practice organ: three octaves you can really play, with the mouse, with fingers, along the number row or on a pad.
//
// L.H.organ keeps the keys and the knobs; playing it is a mode, so the mouse is free and nobody walks off. The number row is the scale
// of D, which is the one the station is in; the letters are a piano (A is C, W the black one next to it, and so on).
//
// From the sixth evening, four notes in the right order are answered. Nobody has been told who by.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { organKey, stopKnob } from '../../gfx/decks/front.js';
import { plays } from '../../audio/score.js';
import { clamp } from '../../core/util.js';
import { MODES } from '../index.js';
import { Glide, strip } from '../../ui/counter.js';

const LOW = 48; // the bottom C
const N = 37;
const KW = 0.036;
/** What is behind each of the six knobs. The names on them are the maker's. */
const RANKS = ['flute', 'principal', 'celeste', 'vox', 'reed', 'mixture'];
const SCALE = [62, 64, 66, 67, 69, 71, 73, 74, 76, 78, 79, 81]; // the number row, D to A
const ROW = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'];
const PIANO = 'KeyA KeyW KeyS KeyE KeyD KeyF KeyT KeyG KeyY KeyH KeyU KeyJ KeyK KeyO KeyL KeyP Semicolon Quote BracketRight'.split(' ');
const NOTES = new Map([...ROW.map((c, i) => [c, SCALE[i]]), ...PIANO.map((c, i) => [c, 60 + i])]);

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _r = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _one = new THREE.Vector3(1, 1, 1);
const X = new THREE.Vector3(1, 0, 0);

export class PracticeOrgan {
  constructor(L, F) {
    this.L = L;
    this.G = L.G;
    this.F = F;
    this.on = new Map(); // who is holding -> which key
    this.depth = new Float32Array(N);
    this.out = new Float32Array(6); // how far out each knob is
    this.drawn = [true, false, false, false, false, false];
    this.last = [];
    const mats = L.G.engine.mats;
    this.u = mats.actorUniforms();
    const mat = mats.actor(this.u, {});
    this.root = new THREE.Group();
    L.cells.get('practice').group.add(this.root);
    const many = (fn, n) => {
      const mb = new ModelBuilder();
      fn(mb);
      const m = new THREE.InstancedMesh(mb.geometry(), mat, n);
      m.frustumCulled = false; // it is only there while its room is
      this.root.add(m);
      return m;
    };
    this.meshes = [many((b) => organKey(b, {}), 22), many((b) => organKey(b, { black: true }), 15)];
    this.knobs = many((b) => stopKnob(b, { out: 0.018 }), 6);
    const at = [0, 0];
    this.slot = F.keys.map((k) => at[+k.black]++);
    this.q = new THREE.Quaternion().fromArray(F.keys[0].q);
    this.across = new THREE.Vector3(1, 0, 0).applyQuaternion(this.q);
    this.toward = new THREE.Vector3(0, 0, 1).applyQuaternion(this.q);
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -F.keys[0].y);
    for (let i = 0; i < N; i++) this._lay(i);
    this._knobs(1);
    L.light(this.u, F.music.x + 0.3, F.music.y, F.music.z);
    L.add(this);
  }
  dispose() {
    for (const m of this.root.children) {
      m.geometry.dispose();
      m.dispose();
    }
  }
  _lay(i) {
    const k = this.F.keys[i];
    _q.copy(this.q).multiply(_r.setFromAxisAngle(X, 0.06 * this.depth[i]));
    const m = this.meshes[+k.black];
    m.setMatrixAt(this.slot[i], _m.compose(_p.set(k.x, k.y, k.z), _q, _one));
    m.instanceMatrix.needsUpdate = true;
  }
  _knobs(dt) {
    let moved = false;
    for (let i = 0; i < 6; i++) {
      const want = this.drawn[i] ? 1 : 0;
      if (this.out[i] === want && dt < 1) continue;
      this.out[i] = clamp(this.out[i] + clamp(want - this.out[i], -dt * 9, dt * 9));
      const f = this.F.stops[i];
      _p.set(f.x, f.y, f.z).addScaledVector(this.toward, 0.006 + this.out[i] * f.travel);
      this.knobs.setMatrixAt(i, _m.compose(_p, _q.fromArray(f.q), _one));
      moved = true;
    }
    if (moved) this.knobs.instanceMatrix.needsUpdate = true;
  }
  update(dt) {
    for (let i = 0; i < N; i++) {
      const want = this.held(i) ? 1 : i === this.cursor ? 0.32 : 0;
      if (this.depth[i] === want) continue;
      this.depth[i] += clamp(want - this.depth[i], -dt * 14, dt * 22);
      this._lay(i);
    }
    this._knobs(dt);
  }
  held(i) {
    for (const k of this.on.values()) if (k === i) return true;
    return false;
  }
  /** Somebody (a finger, a key on the keyboard, the mouse) puts a key down, or slides to another. i: -1 lets go. */
  hold(who, i) {
    const was = this.on.has(who) ? this.on.get(who) : -1;
    if (was === i) return;
    this.on.delete(who);
    if (was >= 0 && !this.held(was)) this._speak(was, false);
    if (i < 0 || i >= N) return;
    const already = this.held(i);
    this.on.set(who, i);
    if (already) return;
    this._speak(i, true);
    this.last.push(LOW + i);
    if (this.last.length > 4) this.last.shift();
    if (plays(this.last)) this.onFour?.();
  }
  _speak(i, on) {
    const { music } = this.G;
    RANKS.forEach((r, s) => this.drawn[s] && (on ? music.noteOn(LOW + i, r, 0.72) : music.noteOff(LOW + i, r)));
  }
  release() {
    for (const who of [...this.on.keys()]) this.hold(who, -1);
    this.G.music.allOff();
  }
  /** Pull a knob, or push it in. The last one in play stays out: an organ with nothing drawn is a cupboard. */
  pull(s) {
    if (this.drawn[s] && this.drawn.filter(Boolean).length === 1) return this.G.audio.play('stop_push');
    for (const i of new Set(this.on.values())) this._speak(i, false);
    this.drawn[s] = !this.drawn[s];
    for (const i of new Set(this.on.values())) this._speak(i, true);
    this.G.audio.play(this.drawn[s] ? 'stop' : 'stop_push', { at: this.F.stops[s] });
  }
  /** One knob, on its own. */
  only(s) {
    for (let i = 0; i < 6; i++) if (this.drawn[i] !== (i === s)) this.drawn[i] || i === s ? this._swap(i, i === s) : 0;
  }
  _swap(i, on) {
    this.drawn[i] = on;
    if (on) this.G.audio.play('stop', { at: this.F.stops[i] });
  }
  /** Which key is under a ray, or -1; which knob, or -1. */
  keyAt(ray) {
    if (!ray.intersectPlane(this.plane, _p)) return -1;
    const k0 = this.F.keys[0];
    const x = (_p.x - k0.x) * this.across.x + (_p.z - k0.z) * this.across.z;
    const z = (_p.x - k0.x) * this.toward.x + (_p.z - k0.z) * this.toward.z;
    if (z < -0.03 || z > 0.26 || x < -KW || x > 22 * KW) return -1;
    let best = -1;
    let d = 1e9;
    this.F.keys.forEach((k, i) => {
      if (k.black && z > 0.125) return;
      const kx = (k.x - k0.x) * this.across.x + (k.z - k0.z) * this.across.z;
      const e = Math.abs(x - kx) - (k.black ? KW * 0.27 : KW * 0.5) - (k.black ? 0.002 : 0);
      if (e < d) [d, best] = [e, i];
    });
    return best;
  }
  knobAt(ray) {
    let best = -1;
    let d = 0.045;
    this.F.stops.forEach((f, i) => {
      _p.set(f.x, f.y, f.z).addScaledVector(this.toward, 0.04);
      const e = ray.distanceToPoint(_p);
      if (e < d) [d, best] = [e, i];
    });
    return best;
  }
}

const WORDS = {
  mouse: ['1 to = or the letters', 'or press the keys themselves', 'Knobs are stops. Up and Down change them'],
  touch: ['Touch the keys. The knobs are stops'],
  pad: ['Left and right find a key', 'Up and Down change the stop'],
};

const mode = {
  create(G, L, o) {
    const org = o.organ;
    const cam = G.engine.camera;
    const F = org.F;
    const K = F.keys;
    const mid = { x: (K[0].x + K[36].x) / 2, z: (K[0].z + K[36].z) / 2 };
    const t = org.toward;
    const eye = [mid.x + t.x * 0.72, F.keys[0].y + 0.62, mid.z + t.z * 0.72];
    const look = new Glide(G, { eye, at: [mid.x + t.x * 0.06, F.keys[0].y + 0.07, mid.z + t.z * 0.06], fov: 56 });
    let ok;
    const done = new Promise((r) => (ok = r));
    const ray = new THREE.Raycaster();
    const v = new THREE.Vector2();
    const bar = strip(G, WORDS, 'Get up', () => leave());
    let gone = false;
    let pad = 17; // the key the pad is resting on
    let padT = 0;
    const leave = () => {
      if (gone) return;
      gone = true;
      org.release();
      look.back();
    };
    const aim = (e) => {
      const r = G.engine.renderer.domElement.getBoundingClientRect();
      v.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
      ray.setFromCamera(v, cam);
      return ray.ray;
    };
    const fingers = new Set();
    const on = {
      pointerdown(e) {
        if (gone || G.state !== 'play' || e.target.closest?.('button')) return;
        const q = aim(e);
        const s = org.knobAt(q);
        if (s >= 0) return org.pull(s);
        fingers.add(e.pointerId);
        org.hold(`p${e.pointerId}`, org.keyAt(q));
      },
      pointermove(e) {
        if (fingers.has(e.pointerId)) org.hold(`p${e.pointerId}`, org.keyAt(aim(e)));
      },
      pointerup: (e) => lift(e),
      pointercancel: (e) => lift(e),
      keydown(e) {
        if (G.state !== 'play' || gone || e.ctrlKey || e.metaKey || e.altKey) return;
        const note = NOTES.get(e.code);
        const step = { ArrowDown: 1, ArrowUp: -1 }[e.code];
        if (e.code !== 'Escape' && note === undefined && !step) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.repeat) return;
        if (e.code === 'Escape') leave();
        else if (step) turn(step);
        else org.hold(e.code, note - LOW);
      },
      keyup: (e) => org.hold(e.code, -1),
      blur: () => org.release(),
    };
    const lift = (e) => {
      fingers.delete(e.pointerId);
      org.hold(`p${e.pointerId}`, -1);
    };
    const turn = (d) => org.only((org.drawn.indexOf(true) + d + 6) % 6);
    for (const [k, f] of Object.entries(on)) addEventListener(k, f, true);
    G.hud.show(false);
    G.music.prepare(...RANKS.map((r) => `stop/${r}`));
    org.onFour = o.onFour;
    const padded = (dt) => {
      const I = G.input;
      if (I.device !== 'pad') return (org.cursor = -1);
      const d = Math.abs(I.move.x) > 0.5 ? Math.sign(I.move.x) : 0;
      const tap = (I.hit('next') ? 1 : 0) - (I.hit('prev') ? 1 : 0);
      padT = d ? padT - dt : 0;
      if (tap || (d && padT <= 0)) {
        pad = clamp(pad + (tap || d), 0, N - 1);
        if (d) padT = 0.13;
      }
      org.cursor = pad;
      org.hold('pad', I.down('jump') || I.down('fire') ? pad : -1);
      if (I.hit('up')) turn(-1);
      if (I.hit('lamp')) turn(1);
      if (I.hit('crouch')) leave();
      return 0;
    };
    return {
      done,
      lock: false,
      hideHands: true,
      leave,
      update(dt) {
        look.update(dt);
        padded(dt);
        if (gone && look.k === 0) ok();
      },
      auto(dt) {
        this.t = (this.t || 0) + dt;
        org.hold('bot', [21, -1, 23, -1, 26, -1, 28, -1][Math.floor(this.t * 6)] ?? -1);
        if (this.t > 1.6) leave();
      },
      dispose() {
        for (const [k, f] of Object.entries(on)) removeEventListener(k, f, true);
        org.release();
        org.cursor = -1;
        org.onFour = null;
        bar.remove();
        G.hud.show(true);
        ok();
      },
    };
  },
};
MODES.practice = () => Promise.resolve(mode);

/** Sit down at it. Resolves when you get up. */
export async function sitDown(S, L) {
  const { n } = L.tonight;
  const f = S.G.save.data.flags;
  let busy = false;
  const onFour = async () => {
    if (n < 6 || busy) return;
    busy = true;
    // whoever it is leaves the length of a breath, the way you would on a line this long
    L.setPower('practice', 0.45);
    await S.wait(0.9);
    f.answered = (f.answered | 0) + 1;
    S.G.music.card((f.answered - 1) % 8, { now: true });
    await S.wait(7);
    L.setPower('practice', 1);
    busy = false;
  };
  await S.mode('practice', { organ: L.H.organ, onFour });
  S.G.input.capture();
}
