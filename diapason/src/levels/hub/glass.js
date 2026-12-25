// The brass telescope in the promenade window: the Gap, a good deal nearer.
import * as THREE from 'three';
import { clamp, damp } from '../../core/util.js';
import { el } from '../../ui/dom.js';
import { strip } from '../../ui/counter.js';
import { MODES } from '../index.js';

const WIDE = 0.5; // how far it turns either way, and how far up and down
const HIGH = 0.26;

const mode = {
  create(G, L, o) {
    let ok;
    const done = new Promise((r) => (ok = r));
    const cam = G.engine.camera;
    let yaw = 0.12;
    let pitch = 0.04;
    let ty = yaw;
    let tp = pitch;
    let fov = 24;
    let want = 13;
    const e = new THREE.Euler(0, 0, 0, 'YXZ');
    const ring = el('div', { class: 'gl-ring', style: { position: 'fixed', inset: 0, 'z-index': 1, 'pointer-events': 'none', background: ROUND } });
    document.body.append(ring);
    const nearer = () => (want = want < 9 ? 20 : want * 0.65);
    const bar = strip(G, WORDS, 'Step back', () => ok(), { text: 'Nearer', go: nearer });
    const key = (ev) => {
      if (ev.code !== 'Escape' || G.state !== 'play') return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      ok();
    };
    addEventListener('keydown', key, true);
    G.hud.show(false);
    return {
      done,
      hideHands: true,
      update(dt) {
        const I = G.input;
        const k = fov / 60;
        ty = clamp(ty - I.look.x * k + I.move.x * -dt * 0.3 * k * 4, -WIDE, WIDE);
        tp = clamp(tp - I.look.y * k + I.move.y * dt * 0.3 * k * 4, -HIGH, HIGH);
        // it is a heavy thing on a good pivot
        yaw = damp(yaw, ty, 9, dt);
        pitch = damp(pitch, tp, 9, dt);
        const w = (I.hit('prev') || I.hit('up') ? 1 : 0) - (I.hit('next') || I.hit('lamp') ? 1 : 0);
        want = clamp(want * (w > 0 ? 0.8 : w < 0 ? 1.25 : 1), 6, 26);
        fov = damp(fov, want, 5, dt);
        cam.position.set(o.eye.x, o.eye.y + 0.6, o.eye.z - 5.2); // the far side of the glass, clear of the bars
        cam.quaternion.setFromEuler(e.set(pitch, yaw, 0));
        cam.fov = fov;
        cam.updateProjectionMatrix();
        if (I.hit('use') || I.hit('crouch') || I.hit('jump')) ok();
      },
      auto(dt) {
        this.t = (this.t || 0) + dt;
        if (this.t > 1) ok();
      },
      dispose() {
        removeEventListener('keydown', key, true);
        ring.remove();
        bar.remove();
        G.hud.show(true);
        ok();
      },
    };
  },
};
const WORDS = {
  mouse: ['Look about', 'The wheel brings it nearer'],
  touch: ['Look about'],
  pad: ['Look about', 'Up brings it nearer'],
};
const ROUND = 'radial-gradient(circle at 50% 50%, transparent 0 42vmin, rgb(8 7 6 / .55) 43.4vmin, #080706 46vmin)';
MODES.glass = () => Promise.resolve(mode);

export async function lookOut(S, L) {
  S.sound('click');
  await S.mode('glass', { eye: L.F.telescope.eye });
}
