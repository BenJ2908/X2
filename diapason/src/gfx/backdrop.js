// Everything outside the windows.
//
//   const bd = makeBackdrop(G, L, { view: 'bridge' })   -> assign to L.backdrop; Level.update() keeps it moving
//
// Station frame (S): one unit is a hundred metres, tines run along -z either side of x = 0, y is up. Each view
// says where in S the level's origin sits and which way the level faces; levels never need to think in S.
import * as THREE from 'three';
import { makeDome, skyDir, SUN } from './backdrop/sky.js';
import { cityUniforms, DISTRICTS } from './backdrop/citymat.js';
import { makeStation } from './backdrop/station.js';
import { SunShadow } from './backdrop/shade.js';
import { makeOttava, makeTacet } from './backdrop/planets.js';

const X = [1, 0, 0];
const Y = [0, 1, 0];
const v3 = (a) => new THREE.Vector3(...a);

// at: level origin in S. up, forward: level +y and -z in S. len: how long the tines are drawn (60 km is 600;
// views down the Gap foreshorten them so the tips frame the moon). near: nearest thing drawn, in units.
const VIEWS = {
  sky: { at: [0, 0, 0], station: false },
  bridge: { at: [0, 0.6, 19.2], len: 380, near: 0.5, ottava: { dir: skyDir(0, -52), size: 0.52, pole: [0.16, 0.8, 0.58] }, tacet: { size: 0.04 } },
  gap: { at: [3, 2, -60], len: 380, near: 0.03, ottava: { dir: skyDir(0, -52), size: 0.52, pole: [0.16, 0.8, 0.58] }, tacet: { size: 0.036 } },
  hull: { at: [47, 0, -150], up: X, forward: [0, 0, -1], near: 0.3, ottava: { dir: [0.27, -0.74, -0.62], size: 0.62, pole: [0.5, 0.55, 0.67] } },
  battery: { at: [42, 14, -220], forward: [0.9, 0, -0.42], near: 0.1, ottava: { dir: skyDir(120, -12), size: 0.4 } },
  swell: { at: [30, -16, 40], forward: [0.75, 0, -0.66], near: 0.1, ottava: { dir: skyDir(75, -8), size: 0.45 } },
  flight: { at: [0, 0, 0], len: 380, near: 0.03, tacet: { size: 0.04 } },
  title: { at: [0, 0, 0], len: 520, near: 0.3 },
};

/** Level-space rotation for a view: takes level directions to S. */
function facing(V, yaw = 0) {
  const f = v3(V.forward || [0, 0, -1]).normalize();
  const up = v3(V.up || Y);
  const r = new THREE.Vector3().crossVectors(f, up).normalize();
  up.crossVectors(r, f);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, up, f.negate()));
  return q.multiply(new THREE.Quaternion().setFromAxisAngle(v3(Y), yaw));
}
/** Where the sun is, in the level's own axes, for a level's `sunShadow.dir`. */
export function sunIn(view, yaw = 0) {
  return SUN.clone().applyQuaternion(facing(VIEWS[view], yaw).invert()).toArray();
}

export function makeBackdrop(G, L, o = {}) {
  const V = { ...VIEWS[o.view || 'gap'], ...o };
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(74, 1, V.near || 0.3, 2400);
  const origin = v3(V.at);
  const turn = facing(V, o.yaw || 0);
  const dome = makeDome(G);
  const u = cityUniforms(G, dome.sky);
  const fix = (p) => ({ ...p, dir: p?.dir && (p.dir.isVector3 ? p.dir : v3(p.dir)), pole: p?.pole && (p.pole.isVector3 ? p.pole : v3(p.pole)) });
  const ottava = makeOttava(G, dome.sky, fix(V.ottava));
  const tacet = makeTacet(G, dome.sky, fix(V.tacet));
  scene.add(dome.mesh, ottava.mesh, tacet.mesh);
  let station = null;
  let shadow = null;
  if (V.station !== false) {
    station = makeStation(G, u, { len: V.len });
    scene.add(station.group);
    const box = new THREE.Box3(new THREE.Vector3(-56, -16, -(V.len || 600) - 12), new THREE.Vector3(56, 16, 235));
    shadow = new SunShadow(G.engine.renderer, box, G.engine.tier.name === 'low' ? 1536 : 3072);
    shadow.take(station.solid, u);
  }

  // The engine points the backdrop camera the way the player looks, in level axes. Turn that into S here, so it
  // also holds for the cameras that photograph reflections.
  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const size = new THREE.Vector2();
  scene.onBeforeRender = (r, _s, cam) => {
    const rt = r.getRenderTarget();
    u.uPx.value = (rt ? rt.height : r.getDrawingBufferSize(size).y) / 2;
    p.setFromMatrixPosition(cam.matrixWorld);
    if (!cam.userData.inS) p.sub(origin).applyQuaternion(turn).add(origin);
    q.setFromRotationMatrix(cam.matrixWorld);
    if (!cam.userData.inS) q.premultiply(turn);
    cam.matrixWorld.compose(p, q, one);
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  };

  return {
    scene,
    camera,
    scale: 0.01,
    origin,
    visible: true,
    u,
    station,
    ottava,
    tacet,
    sun: SUN.clone().applyQuaternion(turn.clone().invert()),
    districts: DISTRICTS,
    setScope(k) {
      tacet.u.uScope.value = k;
    },
    setDistrict(i, on) {
      u.uDistrict.value[i] = +on;
    },
    update(dt) {
      dome.u.uTime.value += dt;
      u.uTime.value += dt;
      ottava.u.uTime.value += dt;
      tacet.u.uTime.value += dt;
    },
    dispose() {
      scene.traverse((m) => m.geometry?.dispose());
      shadow?.dispose();
    },
  };
}
