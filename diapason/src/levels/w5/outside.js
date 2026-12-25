// Things that go by beyond the glass because of something somebody did in here.
import * as THREE from 'three';
import { clamp } from '../../core/util.js';

/** The ship you were asked about crosses the window, and is where you said it would be. */
export function crossing(S, L) {
  const bd = L.backdrop;
  if (!bd?.scene) return;
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.5, 4.2, 2.4), fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  mat.toneMapped = false;
  const g = new THREE.SphereGeometry(0.16, 10, 8);
  const lamps = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(g, mat);
    m.scale.setScalar(i ? 0.55 : 1);
    bd.scene.add(m);
    return m;
  });
  const end = () => {
    for (const m of lamps) m.removeFromParent();
    g.dispose();
    mat.dispose();
  };
  let t = 0;
  const thing = {
    update(dt) {
      t += dt / 9;
      // out from behind the right tine, over the Gap and away under the left one
      const k = clamp(t);
      lamps.forEach((m, i) => {
        const q = clamp(k - i * 0.012);
        m.position.set(17 - 34 * q, 5.5 + Math.sin(q * 3.1) * 3.2 + i * 0.22 * (i === 1 ? 1 : -1), -46 - 22 * Math.sin(q * 3.1));
      });
      if (k >= 1 && !this.over) {
        this.over = true;
        end();
        L.remove?.(thing);
      }
    },
    dispose: () => thing.over || end(),
  };
  L.add(thing);
  S.sound('moth_engine', { x: 12, y: 7, z: -30 }, { vol: 0.25, rate: 0.7, range: 90 });
}
