// Contact sheet for the shipyard: each kind three ways round, in front of the real sky. Used by tools/outside.js.
import * as THREE from 'three';
import { makeBackdrop } from '../backdrop.js';
import { makeShip, SHIPS } from '../ships.js';

const WAYS = [
  // yaw, pitch, roll of the ship as the camera sees it; how big
  [2.45, 0.32, 0.0],
  [1.5708, 0.0, 0],
  [-0.62, 0.42, 0],
];
let up = [];

/** kinds: 'cutter' or 'cutter/option=value'. Fills the picture with rows x three angles. */
export async function shipSheet(G, kinds, o = {}) {
  const eng = G.engine;
  for (const s of up) s.dispose();
  up = [];
  eng.scene.clear();
  eng.backdrop ||= makeBackdrop(G, null, { view: 'sky', yaw: o.yaw ?? 2.2 });
  const sun = new THREE.Vector3(...(o.sun || [-0.55, 0.52, 0.65])).normalize();
  const fov = 20;
  const cam = eng.camera;
  cam.position.set(0, 0, 100);
  cam.rotation.set(0, 0, 0);
  cam.near = 1;
  cam.far = 1000;
  cam.fov = fov;
  cam.updateProjectionMatrix();
  const H = 2 * 100 * Math.tan((fov * Math.PI) / 360);
  const W = H * cam.aspect;
  const rows = kinds.length;
  const tris = {};
  kinds.forEach((spec, row) => {
    const [kind, ...opts] = spec.split('/');
    const opt = Object.fromEntries(opts.map((x) => x.split('=')).map(([k, v]) => [k, v === undefined ? true : Number.isNaN(+v) ? v === 'true' : +v]));
    const S = SHIPS[kind];
    // one ship alone gets a big picture with two small ones beside it
    const solo = rows === 1;
    WAYS.forEach((w, col) => {
      const s = makeShip(G, kind, { outside: true, sun, ...opt, fine: opt.fine !== 0 });
      up.push(s);
      const hold = new THREE.Group();
      if (solo) hold.position.set(W * (col ? 0.31 : -0.17), H * (col ? 0.25 * (col === 1 ? 1 : -1) : -0.02), 0);
      else hold.position.set(((col - 1) * W) / 3, H * (0.5 - (row + 0.5) / rows), 0);
      const span = Math.max(S.length, S.r * 2.4) * (opt.span || 1);
      const [cw, ch] = solo ? (col ? [W * 0.38, H * 0.5] : [W * 0.66, H]) : [W / 3, H / rows];
      hold.scale.setScalar(Math.min((cw / span) * 0.92, ((ch / (S.r * 2)) * 0.86) / (opt.span || 1)));
      hold.rotation.set(w[1], 0, 0);
      s.root.rotation.set(0, w[0], w[2]);
      hold.add(s.root);
      eng.scene.add(hold);
      s.burn(opt.burn ?? 0.7);
      s.ramp?.(opt.ramp ?? [0, 0, 1][col]);
      s.open?.(opt.open ?? [0, 0.5, 1][col]);
      s.gardens?.forEach((g, i) => {
        g.open(opt.open ?? (col ? (i % 3) / 2 : i < 3 ? 1 : 0));
        if (col === 2 && i === 4) g.kill();
      });
      if (s.flap && col === 2) s.flap(0.9);
      if (s.flap && col === 1) s.flap(0.15);
      for (let i = 0; i < 90; i++) s.update(1 / 30);
      if (!col) {
        let t = 0;
        s.root.traverse((m) => {
          if (m.geometry && !m.material.uniforms) t += m.geometry.index.count / 3;
        });
        tris[spec] = t;
      }
    });
  });
  return { ships: tris };
}
