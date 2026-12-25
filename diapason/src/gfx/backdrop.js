// Everything outside the windows.
//
//   const bd = makeBackdrop(G, L, { view: 'bridge' })   -> assign to L.backdrop; Level.update() keeps it moving
//
// Station frame (S): one unit is a hundred metres, tines run along -z either side of x = 0, y is up. Each view
// says where in S the level's origin sits and which way the level faces; levels never need to think in S.
import * as THREE from 'three';
import { HOURS, makeDome, skyDir, SUN, mood as shared } from './backdrop/sky.js';
import { cityUniforms, DISTRICTS } from './backdrop/citymat.js';
import { makeStation } from './backdrop/station.js';
import { SunShadow } from './backdrop/shade.js';
import { makeOttava, makeTacet } from './backdrop/planets.js';
import { makeLooks } from './backdrop/looks.js';
import { makeRock } from './backdrop/rock.js';
export { buildGap } from './backdrop/gap.js';
export { makeRock };

const X = [1, 0, 0];
const Y = [0, 1, 0];
const v3 = (a) => new THREE.Vector3(...a);

// at: level origin in S. up, forward: level +y and -z in S. len: how long the tines are drawn (60 km is 600;
// views down the Gap foreshorten them so the tips frame the moon). near: nearest thing drawn, in units. A view only draws what can
// be seen from within `room` units of its origin, or of the tram's way: say roam: true if a camera is to go anywhere else.
// hour: 'day' | 'haze' | 'dusk' | 'late' | 'night', the colour of the cloud's shadows (HOURS in backdrop/sky.js). Usually said once, in
// the level's definition, so that every window and every flight in it agree.
const BELOW = { dir: skyDir(0, -52), size: 0.52, pole: [0.16, 0.8, 0.58] };
const VIEWS = {
  sky: { at: [0, 0, 0], station: false },
  bridge: { outside: false, strike: true, at: [0, 0.6, 19.2], len: 380, near: 0.5, ottava: BELOW, tacet: { size: 0.04 } },
  gap: { outside: false, at: [3, 2, -60], len: 380, near: 0.03, ottava: BELOW, tacet: { size: 0.036 },
    ride: [[-7, 5, -150], [-2, 1, -112], [6, 3, -70], [3, -1, -30], [0, 0.6, 8]] },
  hull: { at: [47.06, 2, -101], up: X, forward: [0, 0, -1], near: 0.25, houses: 0, bare: -101, roof: 'side',
    ottava: { dir: [0.4, -0.9, 0.12], size: 0.6, pole: [0.82, -0.06, 0.57] },
    tacet: { dir: [0.2334, -0.0509, -0.971], size: 0.042 } }, // clear of the roofs, beside the signal mast as you come out of the lock
  battery: { at: [36, 13.62, -101], forward: [0.94, 0, -0.34], near: 0.08, houses: -1, roof: 'top',
    roofing: { keep: 0.35, reach: 9, wide: 2.6, n: 40 }, ottava: { dir: skyDir(104, 6), size: 0.4, pole: [0.42, 0.78, 0.46] } },
  swell: { at: [55, -5, 18], forward: [0.72, 0, -0.69], near: 0.1, houses: 0, lead: true,
    ottava: { dir: skyDir(84, -9), size: 0.34, pole: [0.3, 0.86, 0.42] } },
  flight: { at: [0, 0, 0], station: false, ottava: BELOW, tacet: { size: 0.04 } },
  title: {
    outside: false,
    detail: 0, // nothing stands near enough to need more
    at: [0, 0, 0],
    len: 520,
    near: 0.06,
    ottava: BELOW,
    tacet: { size: 0.044 },
    stretch: [0.17, 0.33], // the part of the line that titlescene.js keeps beside
    room: 1,
    ride: [[-9, 4.2, 34], [-5.5, 5.8, 8], [-1.2, 6.6, -8], [2.4, 6.8, -26], [3.4, 5.6, -52], [0.5, 3, -100], [-4, 0, -170]],
  },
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
  const dome = makeDome(G, V.quick);
  const u = cityUniforms(G, dome.sky);
  const fix = (p) => ({ ...p, dir: p?.dir && (p.dir.isVector3 ? p.dir : v3(p.dir)), pole: p?.pole && (p.pole.isVector3 ? p.pole : v3(p.pole)) });
  const ottava = makeOttava(G, dome.sky, fix(V.ottava));
  const tacet = makeTacet(G, dome.sky, fix(V.tacet));
  scene.add(dome.mesh, ottava.mesh, tacet.mesh);
  for (const q of [dome, ottava, tacet]) q.u.uWarp.value = u.uWarp.value;
  let station = null;
  let shadow = null;
  if (V.station !== false) {
    station = makeStation(G, u, V);
    scene.add(station.group);
    const box = new THREE.Box3(new THREE.Vector3(-56, -16, -(V.len || 600) - 12), new THREE.Vector3(56, 16, 235));
    shadow = new SunShadow(G.engine.renderer, box, G.engine.tier.name === 'low' ? 1536 : 3072);
    shadow.take(station.solid, u);
    station.settle();
  }

  // Watch Five has an audience: { rock: true }, or { rock: { at, r } }
  const rock = o.rock ? makeRock(G, { u, at: [0, 0.6, -(V.len || 600) - 20], ...(o.rock === true ? {} : o.rock) }) : null;
  if (rock) scene.add(rock.group);

  // The engine points the backdrop camera the way the player looks, in level axes. Turn that into S here, so it
  // also holds for the cameras that photograph reflections.
  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const size = new THREE.Vector2();
  const mood = new THREE.Vector4(...HOURS[V.hour || L?.def?.hour || 'day']);
  scene.onBeforeRender = (r, _s, cam) => {
    shared.value.copy(mood);
    const rt = r.getRenderTarget();
    u.uPx.value = (rt ? rt.height : r.getDrawingBufferSize(size).y) / 2;
    p.setFromMatrixPosition(cam.matrixWorld);
    if (!cam.userData.inS) p.sub(origin).applyQuaternion(turn).add(origin);
    q.setFromRotationMatrix(cam.matrixWorld);
    if (!cam.userData.inS) q.premultiply(turn);
    cam.matrixWorld.compose(p, q, one);
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  };

  const looks = makeLooks(G, { u, station, scene });
  if (V.strike) looks.exposures();

  return {
    scene,
    camera,
    scale: 0.01,
    origin,
    visible: true,
    mood, // the hour, in numbers: may be changed at any time
    u,
    station,
    ottava,
    tacet,
    rock,
    sun: SUN.clone().applyQuaternion(turn.clone().invert()),
    toSky: new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(turn)), // level axes to the sky's
    districts: DISTRICTS,
    strike: looks.strike,
    listen: looks.listen,
    jam: looks.jam,
    /** Watch One: the tram's way in, 0 far out over the Gap, 1 at the platform. The level stays still; this moves. */
    travel(k) {
      const p = station?.ride?.at(k); // only 'gap' has a tram line to follow
      if (!p) return;
      origin.set(p[0], p[1], p[2]);
      station.settle(k < 1 ? 'way' : 'end');
    },
    /** Where along travel() each lit hoop goes by, for the rattle. */
    hoops: station?.ride?.hoops || [],
    /** Watch Four: lamps run down the hull toward you. 0 nothing, 1 they reach you, a little past 1 they have gone by. */
    pulse(k) {
      const far = Math.min(160, V.len || 600);
      u.uRun.value.set(V.at[2] - far * (1 - k), 5, k > 0 ? 1 : 0);
    },
    /** 0 at rest, 1 is felt on brass, a little below 0 leans back out of the way. They stay where you put them. */
    setHammer: looks.hammer,
    /** 1 when somebody is looking through a scope: the night side of Tacet turns out to have streets. */
    setScope(k) {
      tacet.u.uScope.value = k;
    },
    /** The proving: 0 a rock in its seat, 1 dust. See backdrop/rock.js for what happens in between. */
    crumble(k) {
      rock?.crumble(k);
    },
    /** The same for Tacet, for the ending in which somebody turns the key. 0 to 1, slowly. */
    tacetEnd: tacet.end,
    setDistrict(i, on) {
      u.uDistrict.value[i] = +on;
    },
    update(dt) {
      const t = dt * looks.pace;
      dome.u.uTime.value += t;
      u.uTime.value += t;
      ottava.u.uTime.value += t;
      tacet.u.uTime.value += t;
      looks.update(dt);
      rock?.update(dt);
    },
    dispose() {
      looks.dispose();
      scene.traverse((m) => {
        m.geometry?.dispose();
        m.material?.dispose?.();
        if (m.isInstancedMesh) m.dispose();
      });
      shadow?.dispose();
    },
  };
}
