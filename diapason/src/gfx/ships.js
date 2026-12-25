// Everything that flies.
//
//   const s = makeShip(G, 'cutter', { outside: true })   scene.add(s.root); s.update(dt) each frame; s.dispose()
//     s.root      THREE.Group, metres, -z forward, y up, origin near the middle
//     s.hard      named THREE.Object3D anchors on it (guns, seats, hooks); use getWorldPosition / add things to them
//     s.parts     named pieces that can be moved or taken off: s.shed('engineL') cuts one loose and hands it over
//     s.u         actor uniforms. Indoors: L.light(s.u, x, y, z). In open space: openAir(s.u, bd.sun, lit 0..1)
//     s.burn(k)   engines, 0 out .. 1 full
//     s.haze(m)   dust between the camera and the ship: about how far off it is lost. 0 for clear air. outside: true only
//   moth.flap(a)  tender.ramp(k)  bomber.load / bomber.drop()  rest.gardens[i]  tram.lights(k)  borer.open(k)  cutter.crew
//
//   const f = makeFlock(G, 'moth', 30, { outside: true })   three draw calls for any number of them
//     f.pose(i, position, quaternion, flap, scale)  f.flash(i, k)  f.hide(i)  f.commit() once per frame
//
//   const g = shipGeometry('moth', { fine: false })          one geometry with aPart, for your own shader
//   const c = makeCockpit(G)                                 the back seat from the inside: see ships/cockpit.js
//
//   SHIPS[kind] = { length, r, hard, parts, build(modelBuilder, o) }   build() puts hull and wings in one builder
import * as THREE from 'three';
import { clamp, damp, smooth } from '../core/util.js';
import { ShipBuilder, shipMaterial } from './ships/kit.js';
import { decalMaterial } from './ships/decals.js';
import { makePlume } from './ships/plume.js';
import { cutterBody, cutterCrew, cutterEngine, cutterGlass, cutterPaint } from './ships/cutter.js';
import { barge, drogue, tram, tramPaint } from './ships/workboats.js';
import { BORER, TENDER, bomber, borer, moth, mothWing, mute, petal, quietPaint, tender, tenderJaw } from './ships/quiet.js';
import { REST, garden, gardenHeart, gardenLid, restGardens, restHull } from './ships/rest.js';
import { bakeSky, skyEnv } from './backdrop/sky.js';
import { openAir } from './ships/cockpit.js';
export { makeCockpit, openAir } from './ships/cockpit.js';

const cutterParts = (style) => ({
  body: { fn: (b, o) => cutterBody(b, { ...o, style }) },
  crew: { fn: cutterCrew, when: (o) => o.crew !== false && style === 'work' },
  engineL: { at: [-1.3, 0, 0.6], fn: (b, o) => cutterEngine(b, -1, { ...o, style }) },
  engineR: { at: [1.3, 0, 0.6], fn: (b, o) => cutterEngine(b, 1, { ...o, style }) },
  paint: { mat: 'paint', fn: (b, o) => cutterPaint(b, { ...o, style }) },
  glass: { mat: 'glass', fn: (b, o) => cutterGlass(b, { ...o, style }), when: () => style === 'work' },
});
const cutterHard = {
  seatFront: [0, 0.86, -0.42],
  seatBack: [0, 0.86, 1.02],
  gunL: [-0.98, -0.86, -3.9],
  gunR: [0.98, -0.86, -3.9],
  exhaustL: [-3.22, -0.12, 2.72],
  exhaustR: [3.22, -0.12, 2.72],
  bow: [0, -0.3, -4.65],
  belly: [0, -1.74, 0.3],
  tow: [0, -1.1, 4.2],
  hook0: [0, 0.98, -1.75],
  hook1: [0, 1.0, 1.98],
  hook2: [0, 0.96, 3.1],
};
const wings = [-1, 1];
const dampers = restGardens(1);

export const SHIPS = {
  cutter: { length: 11, r: 3, hard: cutterHard, parts: cutterParts('work'), plume: { at: ['exhaustL', 'exhaustR'], r: 0.3, len: 5.5 } },
  vcutter: {
    length: 11,
    r: 3,
    hard: cutterHard,
    parts: cutterParts('verger'),
    plate: [1.6, 0.8],
    plume: { at: ['exhaustL', 'exhaustR'], r: 0.3, len: 6.5, hot: [8, 3.4, 1.8], cool: [2.6, 0.3, 0.1] },
  },
  moth: {
    length: 5.6,
    r: 2.2,
    hard: { eye: [0, 0.02, -2.6], gun: [0, -0.52, -2.45], tail: [0, -0.1, 2.75], belly: [0, -0.8, 0] },
    parts: { body: { fn: moth }, wingL: { at: [-0.5, 0.28, 0], fn: (b) => mothWing(b, -1) },
      wingR: { at: [0.5, 0.28, 0], fn: (b) => mothWing(b, 1) } },
    plume: { at: ['tail'], r: 0.18, len: 2.6, quiet: true },
  },
  tender: {
    length: 20,
    r: 3.4,
    hard: { eye: [0, 1.9, -8.2], ramp: TENDER.hinge, hold: [0, -1.3, -1.2], exhaustL: [-1.5, 0, 5.7], exhaustR: [1.5, 0, 5.7], mouth: [0, -1.1, -9] },
    parts: { body: { fn: tender }, jaw: { at: TENDER.hinge, fn: tenderJaw }, paint: { mat: 'paint', fn: (b) => quietPaint(b, 'tender') } },
    plume: { at: ['exhaustL', 'exhaustR'], r: 0.34, len: 5, quiet: true },
  },
  bomber: {
    length: 12,
    r: 4.5,
    hard: { eye: [0, 0.42, -6.1], load0: [-2.6, -1.15, -1.5], load1: [2.6, -1.15, -1.5], load2: [-2.6, -1.15, 1.7], load3: [2.6, -1.15, 1.7],
      exhaustL: [-4.7, 0, 4.5], exhaustR: [4.7, 0, 4.5] },
    parts: {
      body: { fn: bomber },
      paint: { mat: 'paint', fn: (b) => quietPaint(b, 'bomber') },
      ...Object.fromEntries([0, 1, 2, 3].map((i) => [`mute${i}`, { at: [i % 2 ? 2.6 : -2.6, -1.15, i < 2 ? -1.5 : 1.7], fn: mute, key: 'mute' }])),
    },
    plume: { at: ['exhaustL', 'exhaustR'], r: 0.32, len: 5, quiet: true },
  },
  rest: {
    length: 900,
    r: 70,
    side: 1,
    wearScale: 0.05,
    hard: { eye: [58, -14, -330], bell: [0, 0, -240], belly: [0, -80, 40], door: [0, 0, 455],
      ...Object.fromEntries(dampers.map((g, i) => [`garden${i}`, [g.x, g.y, g.z]])) },
    parts: { hull: { fn: restHull } },
    plume: { at: [], r: 12, len: 90, quiet: true, extra: [[0, 40, 482], [-36, -28, 482], [36, -28, 482]] },
  },
  tram: {
    length: 12.2,
    r: 2.8,
    hard: { lamp: [0, -0.35, -6.4], hoopF: [0, 0.1, -3.25], hoopB: [0, 0.1, 3.25], card: [0, 0.4, -3.25], roof: [0, 1.9, 0] },
    parts: { body: { fn: tram }, paint: { mat: 'paint', fn: tramPaint } },
  },
  barge: {
    length: 31,
    r: 4.4,
    hard: { eyeL: [-2.4, 1, -14.4], eyeR: [2.4, 1, -14.4], mast: [0, 6.5, -12.2], exhaustL: [-2.1, 0.1, 16.2], exhaustR: [2.1, 0.1, 16.2],
      tow: [0, 1, 15] },
    parts: { body: { fn: barge } },
    plume: { at: ['exhaustL', 'exhaustR'], r: 0.32, len: 4 },
  },
  drogue: { length: 8, r: 1.7, hard: { tow: [0, 0, -4.6], lamp: [0, 0, -1.35] }, parts: { body: { fn: drogue } } },
  borer: {
    length: 5.4,
    r: 2.2,
    hard: { mouth: [0, 0, -0.4], step: [0, -1.34, -0.2], lamp: [0, 0, 2] },
    parts: { body: { fn: borer } },
  },
};
for (const [kind, S] of Object.entries(SHIPS)) {
  S.kind = kind;
  S.build = (b, o = {}) => {
    for (const p of Object.values(S.parts)) {
      if (p.mat || (p.when && !p.when(o))) continue; // paint and glass need materials of their own
      const [x, y, z] = p.at || [0, 0, 0];
      b.at({ x, y, z }, () => p.fn(b, o));
    }
    return b;
  };
}

// ---- making them -------------------------------------------------------------------------------------------
const shapes = new Map();
/** Geometry is made once per kind, style and fineness, and kept. */
function shape(key, fn, o) {
  let g = shapes.get(key);
  if (!g) {
    const b = new ShipBuilder({ fine: o.fine !== false });
    fn(b, o);
    g = b.geometry();
    g.computeBoundingSphere();
    shapes.set(key, g);
  }
  return g;
}

const SUN = new THREE.Vector3(0.44, 0.34, -0.83).normalize();
/** What the dust shader needs. bd: the backdrop the ship is seen against, so that its haze is the colour of that sky. */
function makeAir(G, o) {
  return { uHaze: { value: 0 }, uToSky: o.bd ? { value: o.bd.toSky } : { value: new THREE.Matrix3() },
    tSky: bakeSky(G.engine.renderer, G.engine.tier).u };
}

export function makeShip(G, kind, o = {}) {
  const S = SHIPS[kind];
  if (!S) throw new Error(`No ship called "${kind}"`);
  const mats = G.engine.mats;
  const env = o.env || (o.outside ? skyEnv(G) : undefined);
  const u = o.u || mats.actorUniforms();
  const air = o.outside ? makeAir(G, o) : null;
  if (o.outside) openAir(u, o.sun || o.bd?.sun || SUN);
  const own = [];
  const hullMat = (uu) => {
    const m = shipMaterial(G, uu, { plate: S.plate, scale: S.wearScale, env, air });
    own.push(m);
    return m;
  };
  const M = {
    ship: hullMat(u),
    get paint() {
      return (this._p ||= own[own.push(decalMaterial(G, u, env)) - 1]);
    },
    get glass() {
      if (this._g) return this._g;
      const m = mats.actor(u, { weave: false, env });
      m.transparent = true;
      m.opacity = 0.2;
      m.depthWrite = false;
      m.envMapIntensity = 1.6;
      own.push(m);
      return (this._g = m);
    },
  };
  const root = new THREE.Group();
  root.name = kind;
  const s = { kind, root, u, length: S.length, r: S.r, parts: {}, hard: {}, materials: own, _burn: 0, _burnTo: 0 };
  const tag = `${kind}|${o.fine !== false}|${o.side || 1}|${!!o.wreck}`;
  for (const [name, p] of Object.entries(S.parts)) {
    if (p.when && !p.when(o)) continue;
    const m = new THREE.Mesh(shape(`${tag}|${p.key || name}`, p.fn, o), M[p.mat || 'ship']);
    m.name = `${kind}-${name}`;
    m.position.set(...(p.at || [0, 0, 0]));
    m.renderOrder = p.mat === 'glass' ? 6 : p.mat === 'paint' ? 1 : 0;
    m.castShadow = !p.mat && !!o.shadow;
    m.receiveShadow = !!o.shadow;
    root.add(m);
    s.parts[name] = m;
  }
  for (const [name, p] of Object.entries(S.hard)) {
    const h = new THREE.Object3D();
    h.position.set(kind === 'rest' && o.side === -1 ? -p[0] : p[0], p[1], p[2]);
    root.add(h);
    s.hard[name] = h;
  }
  const P = S.plume;
  const plume = P && o.plume !== false ? makePlume(G, P.quiet ? { hot: [0.8, 2.6, 2.2], cool: [0.14, 0.62, 0.62], soft: 1 } : P) : null;
  if (plume) {
    for (const h of P.at) {
      const side = h.endsWith('L') ? 'engineL' : 'engineR';
      const parent = s.parts[side] || root;
      const p = [...S.hard[h]];
      if (s.parts[side]) parent.position.toArray().forEach((v, i) => (p[i] -= v));
      plume.at(parent, p, P.r, P.len);
    }
    for (const p of P.extra || []) plume.at(root, p, P.r, P.len);
  }
  /** Engines. The flame takes a moment to follow. */
  s.burn = (k) => {
    s._burnTo = k;
  };
  s.haze = (metres) => {
    if (air) air.uHaze.value = metres ? 1 / metres : 0;
  };
  /** Cut a piece loose where it is. Returns it, in world space, added to `scene`, for the caller to throw about. */
  s.shed = (name, scene) => {
    const m = s.parts[name];
    if (!m) return null;
    scene.attach(m);
    delete s.parts[name];
    return m;
  };
  const extra = [];
  s.update = (dt) => {
    if (plume && s._burn !== s._burnTo) {
      s._burn = Math.abs(s._burn - s._burnTo) < 0.004 ? s._burnTo : damp(s._burn, s._burnTo, 5, dt);
      plume.set(s._burn);
    }
    for (const f of extra) f(dt);
  };
  s.dispose = () => {
    root.removeFromParent();
    own.forEach((m) => m.dispose());
    plume?.dispose();
  };
  KINDS[kind]?.({ G, s, S, o, M, hullMat, extra, tag });
  return s;
}

// what each kind can do besides fly
const KINDS = {
  moth({ s, extra }) {
    let [a, to, beat] = [0.12, null, Math.random() * 6];
    s.pace = 9;
    const put = (v) => {
      s.parts.wingL.rotation.z = -v;
      s.parts.wingR.rotation.z = v;
    };
    /** Wings by hand: -0.5 down, 1.2 up. null lets them beat. */
    s.flap = (v) => {
      to = v;
    };
    extra.push((dt) => {
      beat += dt * s.pace;
      a = damp(a, to ?? 0.24 + 0.52 * Math.sin(beat), 18, dt);
      put(a);
    });
    put(a);
  },
  tender({ s }) {
    /** The chin comes down. 0 shut, 1 on the deck. */
    s.ramp = (k) => {
      s.parts.jaw.rotation.x = -smooth(clamp(k)) * TENDER.open;
      s.rampK = k;
    };
    s.ramp(0);
  },
  bomber({ s }) {
    s.load = [0, 1, 2, 3].map((i) => s.parts[`mute${i}`]);
    /** Let the next one go. Returns the mesh, now in `scene`, nose along its own -z; null when empty. */
    s.drop = (scene) => {
      const m = s.load.shift();
      if (!m) return null;
      scene.attach(m);
      return m;
    };
  },
  rest(k) {
    rest(k);
  },
  tram({ s }) {
    s.lights = (k) => {
      s.u.uGlow.value = k;
    };
  },
  borer({ s, M, tag }) {
    const n = BORER.petals;
    s.petals = Array.from({ length: n }, (_, i) => {
      const hub = new THREE.Group();
      hub.rotation.z = (-i / n) * Math.PI * 2;
      const m = new THREE.Mesh(shape(`${tag}|petal`, petal, {}), M.ship);
      m.position.set(0, BORER.r, 0);
      hub.add(m);
      s.root.add(hub);
      return m;
    });
    /** 0 a closed drill, 1 folded back like a flower that has seen you. */
    s.open = (k) => {
      const a = smooth(clamp(k)) * 2.05;
      for (const p of s.petals) p.rotation.x = -a;
    };
    /** Turn the closed head. */
    s.spin = (a) => {
      for (let i = 0; i < n; i++) s.petals[i].parent.rotation.z = a - (i / n) * Math.PI * 2;
    };
    s.open(0);
  },
};

/** The six gardens of the Long Rest. */
function rest({ G, s, o, hullMat, extra, tag }) {
  const up = new THREE.Vector3(0, 1, 0);
  s.lamps = (k) => {
    s.u.uGlow.value = k;
  };
  s.gardens = restGardens(o.side || 1).map((g, i) => {
    const u = G.engine.mats.actorUniforms();
    const m = hullMat(u);
    const hub = new THREE.Group();
    const out = new THREE.Vector3(Math.cos(g.tilt) * g.side, Math.sin(g.tilt), 0);
    hub.position.set(g.x, g.y, g.z);
    hub.quaternion.setFromUnitVectors(up, out);
    const mesh = (key, fn, mat = m) => new THREE.Mesh(shape(`${tag}|${key}`, fn, o), mat);
    const uh = { ...u, uGlow: { value: 0 } };
    const heart = mesh('heart', gardenHeart, hullMat(uh));
    const lids = [mesh('lid', gardenLid), mesh('lid', gardenLid)];
    const pivots = lids.map((l, j) => {
      const p = new THREE.Group();
      p.rotation.y = Math.PI / 2 + j * Math.PI;
      p.position.y = 5;
      p.add(l);
      hub.add(p);
      return l;
    });
    hub.add(mesh('garden', garden), heart);
    s.root.add(hub);
    const q = {
      i,
      root: hub,
      r: REST.R,
      out,
      u,
      k: 0,
      to: 0,
      dead: false,
      /** Lids: 0 shut, 1 open. */
      open(k) {
        if (!q.dead) q.to = k;
      },
      flash(k) {
        u.uFlash.value.w = k;
      },
      /** It stops listening. The lamps go, and the lids come down and do not quite meet. */
      kill() {
        q.dead = true;
        q.to = 0.32;
      },
    };
    let [hang, glow] = [0, 1];
    const set = () => {
      const e = REST.shut + smooth(clamp(q.k)) * (REST.open - REST.shut);
      pivots[0].rotation.x = e * (1 - 0.45 * hang);
      pivots[1].rotation.x = e * (1 + 0.9 * hang);
      hub.rotation.z += 0;
      uh.uGlow.value = glow * smooth(clamp(q.k * 1.6 - 0.1));
      u.uGlow.value = 0.25 + 0.75 * glow;
    };
    extra.push((dt) => {
      q.k = damp(q.k, q.to, q.dead ? 1.1 : 2.2, dt);
      if (q.dead) {
        hang = damp(hang, 1, 0.9, dt);
        glow = damp(glow, 0, 3.5, dt);
        u.uGlow.value = 0;
        if (glow < 0.02) glow = 0;
      }
      u.uFlash.value.w = damp(u.uFlash.value.w, 0, 9, dt);
      set();
      if (q.dead) u.uGlow.value = glow;
    });
    // gardens are lit like the ship they stand on
    u.uSH.value = s.u.uSH.value;
    u.uRim.value = s.u.uRim.value;
    set();
    return q;
  });
}

/**
 * A whole ship as one geometry, for people who bring their own shader: position, normal, uv, color, aMat (rough, metal,
 * glow, age) and aPart (0 hull, -1 port wing, 1 starboard wing). Wings are in place, as if spread; the hinge is at
 * SHIPS[kind].parts.wingR.at. Yours to dispose.
 */
export function shipGeometry(kind, o = {}) {
  const S = SHIPS[kind];
  const b = new ShipBuilder({ fine: !!o.fine });
  const marks = [];
  for (const [name, p] of Object.entries(S.parts)) {
    if (p.mat || (p.when && !p.when({ crew: false, ...o }))) continue;
    const from = b.bucket().nv;
    const [x, y, z] = p.at || [0, 0, 0];
    b.at({ x, y, z }, () => p.fn(b, o));
    marks.push([from, b.bucket().nv, name === 'wingL' ? -1 : name === 'wingR' ? 1 : 0]);
  }
  const g = b.geometry();
  const part = new Float32Array(g.attributes.position.count);
  for (const [i, j, v] of marks) part.fill(v, i, j);
  g.setAttribute('aPart', new THREE.BufferAttribute(part, 1));
  g.computeBoundingSphere();
  return g;
}

/** Many of one kind, cheaply. Wings (if it has any) flap on their own instances. */
export function makeFlock(G, kind, n, o = {}) {
  const S = SHIPS[kind];
  const u = o.u || G.engine.mats.actorUniforms();
  const env = o.env || (o.outside ? skyEnv(G) : undefined);
  const air = o.outside ? makeAir(G, o) : null;
  if (o.outside) openAir(u, o.sun || o.bd?.sun || SUN);
  const mat = shipMaterial(G, u, { plate: S.plate, env, air });
  const winged = !!S.parts.wingL;
  const opt = { fine: false, crew: false, ...o };
  const group = new THREE.Group();
  const make = (key, fn) => {
    const m = new THREE.InstancedMesh(shape(`${kind}|flock|${opt.fine}|${key}`, fn, opt), mat, n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
    m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    group.add(m);
    return m;
  };
  const body = make('body', winged ? S.parts.body.fn : S.build);
  const [wl, wr] = winged ? wings.map((s) => make(`wing${s}`, (b) => mothWing(b, s))) : [];
  const [M, W, H, one, q, e] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Vector3(), new THREE.Quaternion(),
    new THREE.Euler()];
  const hang = (mesh, i, side, flap) => {
    const p = S.parts[side < 0 ? 'wingL' : 'wingR'].at;
    W.compose(one.set(...p), q.setFromEuler(e.set(0, 0, side * flap)), H1);
    mesh.setMatrixAt(i, W.premultiply(M));
  };
  const H1 = new THREE.Vector3(1, 1, 1);
  const size = new THREE.Vector3();
  const f = {
    group,
    u,
    count: n,
    haze(metres) {
      if (air) air.uHaze.value = metres ? 1 / metres : 0;
    },
    /** Where one of them is, and how its wings are held (-0.5 down .. 1.2 up). */
    pose(i, pos, quat, flap = 0.2, scale = 1) {
      M.compose(pos, quat, size.setScalar(scale));
      body.setMatrixAt(i, M);
      if (winged) {
        hang(wl, i, -1, flap);
        hang(wr, i, 1, flap);
      }
    },
    hide(i) {
      H.makeScale(0, 0, 0);
      for (const m of group.children) m.setMatrixAt(i, H);
    },
    /** 0 as painted, 1 white hot. */
    flash(i, k) {
      const v = 1 + k * 2.2;
      for (const m of group.children) m.instanceColor.setXYZ(i, v, v * 0.96, v * 0.9);
      f._col = true;
    },
    commit() {
      for (const m of group.children) {
        m.instanceMatrix.needsUpdate = true;
        if (f._col) m.instanceColor.needsUpdate = true;
      }
      f._col = false;
    },
    dispose() {
      group.removeFromParent();
      for (const m of group.children) m.dispose();
      mat.dispose();
    },
  };
  for (let i = 0; i < n; i++) f.hide(i);
  return f;
}
