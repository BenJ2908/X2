// The view behind the title: the Gap from the spot the poster was drawn from, except that this one is moving.
// It is put together a piece at a time, so the menu in front of it never stumbles, and draws nothing until it is ready;
// the poster stays up until then. If somebody starts a shift before that, whatever has been made is kept for the shift.
import * as THREE from 'three';
import { makeBackdrop } from '../gfx/backdrop.js';
import { quickSky, refineSky, skyEnv } from '../gfx/backdrop/sky.js';
import { dustVolume } from '../gfx/backdrop/noise.js';
import { makeShip } from '../gfx/ships.js';
import { decalSheet } from '../gfx/ships/decals.js';
import { smooth } from '../core/util.js';

// where the lines of the picture meet: fractions of the window across and down, and how wide the lens is
const WIDE = { x: 0.652, y: 0.24, f: 0.66 };
const TALL = { x: 0.5, y: 0.25, f: 0.5 };
const LAP = 260; // seconds for the camera to come round again
const WIRE = { mid: 0.247, reach: 0.062 }; // the stretch of the tram line the camera keeps beside
const TRAM = { every: 58, behind: 0.9 }; // seconds, and hundreds of metres
const BOAT = { every: 71, first: 26, sec: 26 };

export class TitleScene {
  constructor(G) {
    this.G = G;
    const e = G.engine;
    this.was = { scene: e.scene, backdrop: e.backdrop };
    this.stage = new THREE.Scene();
    this.t = 0;
    this.drawn = 0;
    this.called = 0;
    this.heavy = 0; // milliseconds of slow pictures lately
    this.since = 0; // game steps since the last picture
    this.still = false; // true once this has become a photograph
    this.shot = ''; // what the picture on the canvas was made with
    this.ready = false;
    this.steps = this._build();
    this.p = new THREE.Vector3();
    this.q = new THREE.Vector3();
  }

  /** One thing after another, one for each frame. */
  *_build() {
    const { G } = this;
    const { renderer, tier, post } = G.engine;
    dustVolume();
    yield;
    quickSky(renderer);
    yield;
    const bd = (this.bd = makeBackdrop(G, null, { view: 'title', quick: true }));
    bd.free = true; // the camera is ours, and already thinks in the station's axes
    bd.camera.userData.inS = true;
    yield;
    yield this._warm(bd.scene, renderer, post);
    this.ready = true;
    // the rest arrives while people are reading the menu
    for (let i = 0; i < 20; i++) yield;
    while (!refineSky(renderer, tier)) for (let i = 0; i < 5; i++) yield;
    skyEnv(G);
    this.sharp = true;
    yield;
    if (this.still) return; // nobody will see them move
    decalSheet();
    yield;
    const o = { outside: true, fine: false };
    this.tram = this._hang('tram', o);
    yield this._warm(this.tram.root, renderer, post);
    this.boat = this._hang('cutter', { ...o, crew: false });
    this.boat.burn(1);
    yield this._warm(this.boat.root, renderer, post);
    this.sail = this.t; // time starts for them now
  }
  _hang(kind, o) {
    const s = makeShip(this.G, kind, o);
    s.root.scale.setScalar(0.01);
    s.root.visible = false;
    s.haze(75);
    this.bd.scene.add(s.root);
    return s;
  }
  /** Have the shaders made without waiting for them. */
  _warm(what, renderer, post) {
    const was = renderer.getRenderTarget();
    renderer.setRenderTarget(post.hdr);
    const p = renderer.compileAsync(what, this.bd.camera, this.bd.scene).catch(() => {});
    renderer.setRenderTarget(was);
    return p;
  }

  update(dt) {
    // one piece for each picture, however many steps the game had to take to get there
    if (this.steps && this.turn && !this.waiting) {
      this.turn = false;
      const s = this.steps.next();
      if (s.done) this.steps = null;
      else if (s.value) {
        this.waiting = true;
        s.value.then(() => (this.waiting = false));
      }
    }
    this.since++;
    if (!this.ready) return;
    if (!this.still) {
      this.t += dt;
      this.bd.update(dt);
    }
    this._look();
    if (this.still) return;
    if (this.sail !== undefined) this._traffic(dt);
  }

  /** A long slow loop, always facing down the Gap. The lens slides, not the head: every upright stays upright. */
  _look() {
    const c = this.bd.camera;
    const a = this.G.settings.reduce ? 0 : (this.t / LAP) * Math.PI * 2;
    this.s = WIRE.mid + WIRE.reach * Math.cos(a - 2.6); // sets out from near the poster's spot, forward
    c.position.fromArray(this.bd.station.ride.at(this.s));
    c.position.x -= 0.36 - 0.09 * Math.sin(a * 2);
    c.position.y += 0.27 + 0.06 * Math.sin(a * 3);
    c.rotation.set(0.008 * Math.sin(a * 3), 0.022 * Math.sin(a * 2), 0);
    const { cssW: w, cssH: h } = this.G.engine;
    if (this.w === w && this.h === h) return;
    this.w = w;
    this.h = h;
    const k = smooth(Math.min(1, Math.max(0, (w / h - 0.75) / 0.6)));
    const mix = (n) => TALL[n] + (WIDE[n] - TALL[n]) * k;
    c.fov = (2 * Math.atan(0.5 / mix('f')) * 180) / Math.PI;
    c.aspect = w / h;
    c.setViewOffset(w, h, (0.5 - mix('x')) * w, (0.5 - mix('y')) * h, w, h);
  }

  /** A tram going about its business, and somebody late in a cutter. */
  _traffic(dt) {
    const t = this.t - this.sail;
    const { tram, boat, bd, p, q } = this;
    const along = (s, out) => out.fromArray(bd.station.ride.at(s));
    const v = t % TRAM.every;
    const total = bd.station.ride.total;
    if (v < this.v || this.v === undefined) {
      this.at = this.s - TRAM.behind / total; // sets off from just behind you
      this.G.audio?.play?.('tram_far');
    }
    this.v = v;
    // overtakes at a walking pace, whichever way the camera happens to be drifting, and never goes backwards
    const drift = dt > 0 && this.wasS !== undefined ? ((this.s - this.wasS) * total) / dt : 0;
    this.wasS = this.s;
    this.at += (Math.max(0.2, drift + 0.13 + 0.013 * v) * dt) / total;
    const s = this.at;
    tram.root.visible = true;
    along(s, p);
    along(s + 0.003, q);
    tram.root.position.copy(p);
    tram.root.lookAt(p.multiplyScalar(2).sub(q)); // lookAt turns +z that way, and a tram goes the other
    tram.root.rotateZ(0.02 * Math.sin(this.t * 1.7));
    tram.update(dt);
    const u = (t - BOAT.first) % BOAT.every;
    boat.root.visible = u > 0 && u < BOAT.sec;
    if (!boat.root.visible) this.start = null;
    else {
      const c = bd.camera.position;
      this.start ||= { x: c.x + 0.62, y: c.y - 0.24, z: c.z + 0.35 }; // comes past your right shoulder
      this.start.z -= Math.max(0, drift) * dt;
      const at = (w, out) => {
        const d = 0.17 * w + 0.035 * w * w;
        const { x, y, z } = this.start;
        return out.set(x - 0.5 * smooth(Math.min(1, w / 5)) + 0.05 * w * Math.sin(w * 0.9), y - 0.1 * w + 0.035 * w * Math.sin(w * 1.3), z - d);
      };
      at(u, p);
      at(u + 0.12, q);
      boat.root.position.copy(p);
      const bank = (q.x - p.x) * 0.9;
      boat.root.lookAt(p.multiplyScalar(2).sub(q));
      boat.root.rotateZ(-bank);
      boat.update(dt);
    }
  }

  draw() {
    this.turn = true;
    if (!this.ready) return;
    const e = this.G.engine;
    const now = performance.now();
    const wait = now - this.called;
    // no picture for a while means slow, unless the game went on without one (another page was in front) or stopped (a hidden tab)
    const slow = this.called && this.since < 4 && wait < 5000;
    this.called = now;
    this.since = 0;
    // a machine that can only just manage this has better things to do: after a few slow seconds the view becomes a photograph
    if (wait < 100) this.heavy = Math.max(0, this.heavy - wait * 2);
    else if (slow) this.heavy += Math.min(wait, 1500);
    if (this.heavy > 4000) this.still = true;
    // a photograph is taken again only for a finished sky, or when a new size has wiped the canvas
    const shot = `${this.w} ${this.h} ${e.canvas.width} ${e.canvas.height} ${!!this.sharp}`;
    if (this.still && shot === this.shot) return;
    // half the frames are enough for something this slow, and a phone would like the rest of them back
    if (e.tier.name === 'low' && now - this.drawn < 24) return;
    this.drawn = now;
    this.shot = shot;
    e.scene = this.stage;
    e.backdrop = this.bd;
    e.render();
  }

  dispose() {
    const e = this.G.engine;
    this.steps = null;
    if (e.scene === this.stage) e.scene = this.was.scene;
    if (e.backdrop === this.bd) e.backdrop = this.was.backdrop;
    this.tram?.dispose();
    this.boat?.dispose();
    this.bd?.dispose();
    this.ready = false;
  }
}
