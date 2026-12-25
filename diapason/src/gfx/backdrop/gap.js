// The Gap at flying height. The real one is four kilometres across, which at two hundred metres a second feels like
// standing still, so this is a narrow part of it: the same walls, closer, with things in the way.
//
//   const gap = buildGap(G, { length: 9000, sun: bd.sun })     metres, level axes; fly from z = 0 toward -z
//   scene.add(gap.group);  engine.camera.far = 7000;           the walls carry their own haze
//
// Everything solid is listed in gap.colliders as { c:[x,y,z], h:[hx,hy,hz], kind, on } boxes, sorted along the run.
import * as THREE from 'three';
import { TAU, clamp, makeRng, smooth } from '../../core/util.js';
import { bakeSky, SUN } from './sky.js';
import { DISTRICTS, cityMaterial, cityUniforms } from './citymat.js';
import { Geo, K } from './geo.js';
import { SunShadow } from './shade.js';
import { rib, section, setAt, sweep, tiers } from './station.js';
import { couplerHead, hammerGeometry, makeBlocks, pipework } from './works.js';
import { LAMP, Lamps, Wires, sag } from './lights.js';

const SHRINK = 0.42; // how much smaller this stretch of wall is than the great one
const U = 100;

export function buildGap(G, o = {}) {
  const length = o.length || 9000;
  const width = o.width || 760;
  const q = o.detail ?? G.engine.tier.detail;
  const rng = makeRng(o.seed || 'gap');
  const sun = (o.sun || SUN).clone().normalize();
  const sky = bakeSky(G.engine.renderer, G.engine.tier);
  const u = cityUniforms(G, sky);
  u.uUnit.value = 1 / U;
  u.uFog.value = 1 / (o.haze || 115);
  u.uSun.value = sun;
  u.uAmb.value = 0.33;
  u.uGain.value = 0.78;
  // the sun may have been turned with the level; turn the sky the same way
  const turn = new THREE.Quaternion().setFromUnitVectors(flat(sun), flat(SUN));
  u.uToSky.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(turn));

  const group = new THREE.Group();
  group.name = 'gap';
  const mat = cityMaterial(u, { paint: true });
  const matB = cityMaterial(u, { blocks: true, paint: true });
  const colliders = [];
  const solidBox = (c, h, kind = 'wall') => {
    const b = { c, h, kind, on: true };
    colliders.push(b);
    return b;
  };
  const add = (g, name, parent = group) => {
    const m = new THREE.Mesh(g.isBufferGeometry ? g : g.build(), mat);
    m.name = name;
    parent.add(m);
    return m;
  };
  const shades = [];

  // ---- walls, in the great wall's own units and then shrunk; runs on past both ends into the dust
  const k = SHRINK * U;
  const half = width / 2 / k; // where the lip of the balconies stands
  const mid = half + 12;
  const extra = 3200;
  const lines = {
    [-1]: (s) => ({ x: -mid, z: s, w: [1, 0], t: [0, 1] }),
    1: (s) => ({ x: mid, z: -s, w: [-1, 0], t: [0, -1] }),
  };
  const secs = Object.fromEntries(['fine', 'terraces', 'broad', 'case'].map((n) => [n, section(n)]));
  const kinds = ['terraces', 'case', 'fine', 'broad', 'case', 'terraces', 'fine'];
  const chunks = 9;
  const edges = [];
  for (let z = extra; z > -length - extra; z -= (rng.range(8.5, 15) * k) / 1) edges.push(z);
  edges.push(-length - extra);
  const perChunk = Math.ceil(edges.length / chunks);
  const districtAt = (side, z) => (side < 0 ? 0 : DISTRICTS / 2) + clamp(Math.floor((-z / length) * (DISTRICTS / 2)), 0, DISTRICTS / 2 - 1);
  for (let c = 0; c * perChunk < edges.length - 1; c++) {
    const g = new Geo();
    const bays = [];
    for (let i = c * perChunk; i < Math.min(edges.length - 1, (c + 1) * perChunk); i++)
      for (const side of [-1, 1]) {
        const [z0, z1] = [edges[i] / k, edges[i + 1] / k];
        const line = lines[side];
        const [a, b] = side < 0 ? [z1, z0] : [-z0, -z1];
        const d = districtAt(side, edges[i]);
        const kind = kinds[(i + (side > 0 ? 2 : 0)) % kinds.length];
        const f = new Geo();
        sweep(f, secs[kind], a, b, 1, d, rng, undefined, line);
        const t = 0.75 + 0.35 * rng();
        rib(f, side < 0 ? z0 : -z0, 1.9 * t, 1.25 * t, d, rng, line);
        if (kind === 'case') pipework(f, [1.4, b - a - 1.4], setAt(a, line), d, rng, q);
        g.copy(f, (x, y, z) => [x * k, y * k, z * k], false, SHRINK);
        const far = -edges[i] > length || edges[i] > 0 ? 0.6 : 0.12;
        bays.push({ kind, s0: a, s1: b, district: d, far, tiers: tiers(kind), put: (aa, y, off, s) => setAt(s, line)(aa, y, off), dirs: line });
        // the wall, a little proud of the balcony lips, and the rib standing out from it
        const [m, h] = [(edges[i] + edges[i + 1]) / 2, (edges[i] - edges[i + 1]) / 2];
        if (kind !== 'broad') {
          solidBox([side * (width / 2 + 260), 0, m], [262, 13 * k, h]);
        } else {
          for (const s of [-1, 1]) solidBox([side * (width / 2 + 260), s * 7.2 * k, m], [262, 5.6 * k, h]);
          solidBox([side * (width / 2 + 6.2 * k), 0, m], [60, 2 * k, h]);
        }
        for (const s of [-1, 1]) solidBox([side * (width / 2 - 0.62 * t * k + 60), s * 8 * k, edges[i]],
          [0.62 * t * k + 60, 5 * k, 0.95 * t * k], 'rib');
      }
    const walls = add(g, `walls ${c}`);
    shades.push(walls);
    const houses = makeBlocks(bays, matB, q, makeRng(`h${c}`));
    houses.scale.setScalar(k);
    houses.updateMatrixWorld(true);
    // houses are as tall as houses, so there are more of them to a street here
    const own = houses.geometry.attributes.aB;
    for (let i = 0; i < own.count; i++) own.setW(i, own.getW(i) * SHRINK);
    houses.frustumCulled = true;
    houses.computeBoundingSphere();
    group.add(houses);
    shades.push(houses);
  }

  const lamps = new Lamps();
  const wires = new Wires();
  const L = (x, y, z, col, pow, size, opt) => lamps.add([x, y, z], col, pow, size / U, opt);
  for (const side of [-1, 1])
    for (let z = 200; z > -length - 600; z -= q ? 45 : 75) {
      const d = districtAt(side, z);
      for (const y of [11.45 * k, -11.45 * k]) L(side * (width / 2 - 2), y, z, LAMP.WHITE, 3, 3.2, { district: d });
      for (const y of [1.35 * k, -1.35 * k]) L(side * (width / 2 + 3.6 * k), y, z, LAMP.AMBER, 3.4, 4, { district: d });
    }

  // ---- couplers: two half arches and the drum that holds them together
  const zs = o.couplers || [0.2, 0.4, 0.6, 0.8].map((t) => -length * t);
  const [arm, headGeo] = [halfArch(width, q), drum(q)];
  const couplers = zs.map((z, i) => {
    const up = i % 2 ? -1 : 1;
    const root = new THREE.Group();
    root.position.set(0, 0, z);
    root.name = `coupler ${i}`;
    group.add(root);
    const arms = [-1, 1].map((s) => {
      const p = new THREE.Group();
      p.position.set(s * (width / 2 + 40), 0, 0);
      p.scale.set(-s, up, 1);
      add(arm, 'coupler arm', p);
      root.add(p);
      return p;
    });
    const crown = up * ARCH(width).crown;
    const head = add(headGeo, 'coupler head', root);
    head.position.y = crown;
    const boxes = [];
    const n = 5;
    for (const s of [-1, 1])
      for (let j = 0; j < n; j++) {
        const [t0, t1] = [j / n, (j + 1) / n];
        const [y0, y1] = [t0, t1].map((t) => ARCH(width).y((1 - t) * (width / 2 + 40)) * up);
        const [x0, x1] = [t0, t1].map((t) => s * (width / 2 + 40) * (1 - t));
        boxes.push(solidBox([(x0 + x1) / 2, (y0 + y1) / 2 - up * 12, z], [Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2 + 22, 34], 'coupler'));
      }
    const road = solidBox([0, up * ARCH(width).road, z], [width / 2 + 40, 8, 26], 'coupler');
    boxes.push(road);
    const pos = new THREE.Vector3(0, crown, z);
    // its own lamps go out with it: white and green along the road, a ring of white round the drum to find it by, and the red one
    const own = new Lamps();
    for (let j = 0; j < 24; j++) own.add([((j + 0.5) / 24 - 0.5) * (width + 60), up * (ARCH(width).road + 7), 27], j % 4 ? LAMP.WHITE : LAMP.GREEN, 5, 2.4 / U);
    for (let j = 0; j < 28; j++) {
      const a = (j / 28) * TAU;
      own.add([Math.cos(a) * 64, crown + Math.sin(a) * 64, 30], LAMP.WHITE, 11, 5 / U);
    }
    own.add([0, crown + up * 74, 0], LAMP.RED, 30, 11 / U, { blink: 0.5, phase: i * 0.2 });
    const ownMesh = own.build(u);
    root.add(ownMesh);
    return {
      z,
      up,
      root,
      head,
      /** Middle of the drum, and how big it is to shoot at. */
      pos,
      r: 62,
      broken: false,
      /** 0 whole, 1 the arms have let go and hang back against their walls. */
      part(t) {
        this.broken = t > 0;
        head.visible = t < 0.02;
        ownMesh.visible = t < 0.1;
        const a = smooth(clamp(t));
        arms.forEach((p, n2) => (p.rotation.z = (n2 ? 1 : -1) * up * -a * 0.62));
        for (const b of boxes) b.on = t < 0.1;
      },
    };
  });

  // ---- hammers, for flying between
  const hz = o.hammers || [];
  const hg = hz.length ? shrinkHammer(q) : null;
  const hammers = hz.map((z, i) => {
    const sides = [-1, 1].map((s) => {
      const p = new THREE.Group();
      p.position.set(s * (width / 2 - 20), -430, z);
      p.scale.x = -s;
      add(hg, 'hammer', p);
      group.add(p);
      const box = solidBox([0, 0, z], [120, 66, 62], 'hammer');
      const shank = solidBox([0, 0, z], [26, 200, 26], 'hammer');
      return { p, s, box, shank };
    });
    const me = {
      z,
      /** 0 stands back against the walls, 1 meets in the middle. */
      set(t) {
        this.k = t;
        for (const { p, s, box, shank } of sides) {
          const a = -0.06 + t * 0.42;
          p.rotation.z = s * a;
          const [sn, cs] = [Math.sin(a), Math.cos(a)];
          const R = 13 * HAMMER;
          box.c[0] = p.position.x - s * (sn * R + cs * 10);
          box.c[1] = p.position.y + cs * R;
          shank.c[0] = p.position.x - s * sn * R * 0.5;
          shank.c[1] = p.position.y + cs * R * 0.5;
          shank.h[0] = 26 + Math.abs(sn) * R * 0.5;
        }
      },
    };
    me.set(o.hammerRest ?? 0);
    void i;
    return me;
  });

  // ---- cranes reaching out over the drop, tram wires, and what is left of other people's shifts
  const cranes = new Geo();
  const nCranes = o.cranes ?? 14;
  for (let i = 0; i < nCranes; i++) {
    const side = rng.sign();
    const z = -length * ((i + 0.5 + rng.range(-0.3, 0.3)) / nCranes);
    if (zs.some((c) => Math.abs(c - z) < 160) || hz.some((c) => Math.abs(c - z) < 260)) continue;
    const y = rng.pick([-300, -170, 60, 190, 330]) + rng.range(-20, 20);
    crane(cranes, side, width, y, z, rng.range(120, 230), rng, L, solidBox);
  }
  const craneMesh = add(cranes, 'cranes');
  shades.push(craneMesh);
  const trams = [];
  const nW = o.wires ?? 12;
  for (let i = 0; i < nW; i++) {
    const z = -length * ((i + 0.2 + rng() * 0.6) / nW);
    if (zs.some((c) => Math.abs(c - z) < 120)) continue;
    const [y0, y1] = [rng.range(-260, 280), rng.range(-260, 280)];
    const pts = sag([-width / 2 - 60, y0, z], [width / 2 + 60, y1, z], 24, 16);
    for (const d of [-3, 3]) wires.add(pts.map((p) => [p[0] / U, p[1] / U, (p[2] + d) / U]), 0.0022);
    trams.push({ z, pts, t: rng(), v: rng.range(0.03, 0.06) * rng.sign() });
  }
  const wreckGeo = [0, 1, 2].map((n) => wreck(n, makeRng(`wreck${n}`)).build());
  const wrecks = [];
  for (let i = 0; i < (o.wrecks ?? 9); i++) {
    const m = add(wreckGeo[i % 3], 'wreck');
    const s = rng.range(0.7, 1.7);
    m.scale.setScalar(s);
    m.position.set(rng.range(-0.34, 0.34) * width, rng.range(-240, 240), -length * ((i + 0.6 + rng() * 0.5) / ((o.wrecks ?? 9) + 0.6)));
    m.rotation.set(rng() * TAU, rng() * TAU, rng() * TAU);
    const axis = new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize();
    const col = solidBox(m.position.toArray(), [34 * s, 34 * s, 34 * s], 'wreck');
    wrecks.push({ root: m, pos: m.position, r: 42 * s, axis, spin: rng.range(0.02, 0.09), col });
  }
  const tramGeo = tramCar().build();
  for (const t of trams) {
    t.root = add(tramGeo, 'tram');
    t.col = solidBox([0, 0, t.z], [13, 8, 6], 'tram');
  }

  const intake = o.intake === false ? null : makeIntake(add, solidBox, L, -length - 260, q, width);

  // points and wires are written in hundreds of metres like everywhere else, then drawn a hundred times bigger
  const wireMesh = wires.build(u);
  wireMesh.scale.setScalar(U);
  const lampMesh = lamps.build(u);
  group.add(wireMesh, lampMesh);

  const shadow = new SunShadow(
    G.engine.renderer,
    new THREE.Box3(new THREE.Vector3(-width / 2 - 1100, -600, -length - 900), new THREE.Vector3(width / 2 + 1100, 600, 900)),
    G.engine.tier.name === 'low' ? 1536 : 3072,
    sun,
  );
  const cast = [...shades];
  couplers.forEach((c) => cast.push(c.root));
  shadow.take(cast, u);
  u.uShadowM.value.multiply(new THREE.Matrix4().makeScale(U, U, U));

  colliders.sort((a, b) => b.c[2] - a.c[2]);
  const p = new THREE.Vector3();
  const size = new THREE.Vector2();
  const gap = {
    group,
    u,
    length,
    width,
    /** Everything between the balcony lips: stay inside this and only the things in the way can hit you. */
    bounds: { x: width / 2 - 0.75 * k, y: 11 * k },
    couplers,
    hammers,
    trams,
    wrecks,
    intake,
    colliders,
    setDistrict(i, on) {
      u.uDistrict.value[i] = +on;
    },
    update(dt) {
      u.uTime.value += dt;
      const rt = G.engine.renderer.getDrawingBufferSize(size);
      u.uPx.value = rt.y / 2;
      for (const w of wrecks) w.root.rotateOnAxis(w.axis, w.spin * dt);
      for (const t of trams) {
        t.t = (t.t + t.v * dt + 1) % 1;
        const f = t.t * (t.pts.length - 1);
        const i = Math.min(t.pts.length - 2, Math.floor(f));
        const [a, b] = [t.pts[i], t.pts[i + 1]];
        p.set(a[0] + (b[0] - a[0]) * (f - i), a[1] + (b[1] - a[1]) * (f - i) - 9, a[2]);
        t.root.position.copy(p);
        t.root.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]);
        t.col.c[0] = p.x;
        t.col.c[1] = p.y;
      }
    },
    dispose() {
      group.removeFromParent();
      group.traverse((m) => {
        m.geometry?.dispose();
        if (m.isPoints) m.material.dispose();
      });
      mat.dispose();
      matB.dispose();
      lampMesh.material.dispose();
      wireMesh.material.dispose();
      shadow.dispose();
    },
  };
  gap.update(0);
  return gap;
}

const flat = (v) => new THREE.Vector3(v.x, 0, v.z).normalize();

/** The line of an arch, metres, from the crown (x = 0) to the wall. */
const ARCH = (w) => {
  const W = w / 2 + 40;
  const y = (x) => 190 + 150 * (1 - Math.pow(Math.abs(x) / W, 2.1));
  return { W, y, crown: 326, road: 150 };
};

/** Half an arch with its road, wall at x = 0, reaching to +x. */
function halfArch(width, q) {
  const g = new Geo();
  const rng = makeRng('arm');
  const { W, y, road } = ARCH(width);
  const n = q ? 12 : 8;
  const X = (i) => (W * i) / n;
  const top = (x) => y(W - x);
  const M1 = 0.01; // Geo measures surfaces in hundreds of metres
  for (const z of [-26, 26]) {
    for (const [off, th, dz, kind] of [
      [0, 20, 6, K.trim],
      [-46, 11, 4, K.plate],
    ]) {
      g.paint(kind, 0, rng(), 0);
      for (let i = 0; i < n; i++) {
        const [a, b] = [X(i), X(i + 1)];
        const [ya, yb] = [top(a) + off, top(b) + off];
        const [ta, tb] = [a, b].map((x) => th * (0.8 + 0.6 * (1 - x / W) ** 2));
        g.quad([a, ya - ta, z + dz], [b, yb - tb, z + dz], [b, yb, z + dz], [a, ya, z + dz]);
        g.quad([b, yb - tb, z - dz], [a, ya - ta, z - dz], [a, ya, z - dz], [b, yb, z - dz]);
        g.quad([a, ya, z + dz], [b, yb, z + dz], [b, yb, z - dz], [a, ya, z - dz]);
        g.quad([a, ya - ta, z - dz], [b, yb - tb, z - dz], [b, yb - tb, z + dz], [a, ya - ta, z + dz]);
      }
    }
    g.paint(K.dark, 0, rng(), 0);
    for (let i = 0; i < n; i++) {
      const [a, b] = [X(i), X(i + 1)];
      g.rod(i % 2 ? [a, top(a) - 12, z] : [a, top(a) - 50, z], i % 2 ? [b, top(b) - 50, z] : [b, top(b) - 12, z], 2.6, { seg: 4, caps: false });
      if (i) g.rod([a, road, z * 0.8], [a, top(a) - 50, z], 1.2, { seg: 3, caps: false });
    }
  }
  g.paint(K.street, 0, rng(), 0.42).box([W / 2, road, 0], [W, 5, 46]);
  g.paint(K.trim, 0, rng(), 0);
  for (const z of [-23, 23]) g.box([W / 2, road - 3, z], [W, 16, 2.4]);
  // the foot, let into the wall
  g.paint(K.trim, 0, rng(), 0).box([18, top(0) - 22, 0], [70, 90, 92]);
  g.paint(K.brass, 0, rng(), 0);
  for (const z of [-34, 34]) g.lathe([36, top(0) - 22, z], [0, 0, Math.sign(z)],
    [[0, 14], [20, 14], [20, 20], [10, 24], [0, 24]].map(([r, h]) => [r, h]), { seg: 14 });
  fixMetres(g, M1);
  return g.build();
}
/** Geo writes uv for hundreds of metres; a piece modelled in metres wants a hundredth of that. */
function fixMetres(g, s) {
  for (let i = 0; i < g.uv.length; i++) g.uv[i] *= s;
}
function drum(q) {
  const f = new Geo();
  couplerHead(f, [0, 0, 0], 0, makeRng('drum'), q);
  const g = new Geo();
  const s = 38;
  g.copy(f, (x, y, z) => [x * s, y * s, z * s], false, s / U);
  return g.build();
}
const HAMMER = 40;
function shrinkHammer(q) {
  const g = new Geo();
  g.copy(hammerGeometry(q), (x, y, z) => [x * HAMMER, y * HAMMER, z * HAMMER], false, HAMMER / U);
  return g.build();
}

function crane(g, side, width, y, z, reach, rng, L, solidBox) {
  const x0 = side * (width / 2 + 20);
  const f = new Geo();
  // built reaching along +x from the wall
  f.paint(K.trim, 0, rng(), 0);
  const h = 15;
  for (const [yy, zz] of [[0, -7], [0, 7], [h, 0]]) f.rod([-30, yy, zz], [reach, yy * 0.5, zz * 0.5], 1.5, { seg: 5 });
  f.paint(K.dark, 0, rng(), 0);
  const n = Math.round(reach / 16);
  for (let i = 0; i < n; i++) {
    const [a, b] = [(reach * i) / n, (reach * (i + 1)) / n];
    const t = 1 - (0.5 * i) / n;
    f.rod([a, 0, -7 * t], [b, h * t, 0], 0.7, { seg: 3, caps: false });
    f.rod([a, 0, 7 * t], [b, h * t, 0], 0.7, { seg: 3, caps: false });
    f.rod([a, 0, -7 * t], [b, 0, 7 * t], 0.6, { seg: 3, caps: false });
  }
  f.paint(K.house, 0, rng(), 12).box([-6, 8, 0], [26, 22, 24]);
  f.paint(K.trim, 0, rng(), 0).rod([reach * 0.2, h + 26, 0], [reach * 0.2, h * 0.6, 0], 1.6, { seg: 5 });
  f.rod([reach * 0.2, h + 26, 0], [reach * 0.96, h * 0.55, 0], 0.6, { seg: 3, caps: false });
  f.rod([reach * 0.2, h + 26, 0], [-20, 10, 0], 0.8, { seg: 3, caps: false });
  // whatever it was lifting when the bell went
  const drop = rng.range(30, 80);
  f.paint(K.dark, 0, rng(), 0).rod([reach * 0.93, 4, 0], [reach * 0.93, -drop, 0], 0.5, { seg: 3, caps: false });
  f.paint(rng() < 0.5 ? K.bone : K.brass, 0, rng(), 0).lathe([reach * 0.93, -drop - 34, 0], [0, 1, 0],
    [[0, 0], [5, 1], [8, 4], [8, 30], [5, 33], [0, 34]], { seg: 10 });
  fixMetres(f, 0.01);
  g.copy(f, (a, b, c) => [x0 - side * a, y + b, z + side * c], false);
  L(x0 - side * reach, y + 9, z, LAMP.RED, 16, 5, { blink: 0.6, phase: rng() });
  L(x0 - side * reach * 0.5, y + 2, z, LAMP.CREAM, 7, 3);
  solidBox([x0 - side * reach * 0.5, y + 6, z], [reach * 0.5, 12, 9], 'crane');
  solidBox([x0 - side * reach * 0.93, y - drop * 0.5 - 14, z], [7, drop * 0.5 + 20, 7], 'crane');
}

function wreck(n, rng) {
  const g = new Geo();
  if (n === 0) {
    // the broken hoop of a tram, still nearly round
    g.paint(K.trim, 0, rng(), 0);
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const a = 0.5 + (i / 14) * 5.1;
      pts.push([Math.cos(a) * 34, Math.sin(a) * 34, (i - 7) * 0.7]);
    }
    for (let i = 0; i < 14; i++) g.rod(pts[i], pts[i + 1], 2.6, { seg: 6 });
    g.paint(K.brass, 0, rng(), 0);
    for (const i of [2, 6, 10]) g.box(pts[i], [6, 6, 6]);
  } else if (n === 1) {
    // half a barge
    g.paint(K.plate, 0, rng(), 0).lathe([-30, 0, 0], [1, 0, 0], [[0, 0], [9, 2], [14, 10], [15, 30], [14, 52]], { seg: 11 });
    g.paint(K.dark, 0, rng(), 0).lathe([22, 0, 0], [-1, 0, 0], [[14, 0], [12.5, 1], [12, 30], [0, 34]], { seg: 11 });
    g.paint(K.trim, 0, rng(), 0);
    for (let i = 0; i < 6; i++) g.rod([20, Math.cos(i) * 12, Math.sin(i) * 12],
      [32 + rng() * 10, Math.cos(i) * 15, Math.sin(i) * 15 + rng() * 8], 0.8, { seg: 4 });
  } else {
    // plating, folded like a letter
    g.paint(K.plate, 0, rng(), 0);
    let [x, y] = [-28, 0];
    for (let i = 0; i < 5; i++) {
      const [nx, ny] = [x + 12, y + rng.range(-9, 9)];
      g.prism([[x, y], [nx, ny], [nx, ny + 1.4], [x, y + 1.4]], -18 + rng() * 6, 18 - rng() * 8);
      [x, y] = [nx, ny];
    }
    g.paint(K.brass, 0, rng(), 0).rod([-20, 2, -4], [30, -6, 10], 1.2, { seg: 5 });
  }
  fixMetres(g, 0.01);
  return g;
}
function tramCar() {
  const g = new Geo();
  g.paint(K.trim, 0, 0.3, 0).lathe([-12, 0, 0], [1, 0, 0], [[0, 0], [3.4, 0.6], [4, 2.4], [4, 21.6], [3.4, 23.4], [0, 24]], { seg: 10 });
  g.paint(K.lamp, 0, 0.2, 5);
  for (const z of [-3.6, 3.6]) for (let i = 0; i < 6; i++) g.box([-8.5 + i * 3.4, 0.6, z], [2.2, 1.7, 0.8]);
  g.paint(K.brass, 0, 0.5, 0);
  for (const x of [-7, 7]) g.rod([x, 3.6, 0], [x, 9.4, 0], 0.4, { seg: 5 });
  fixMetres(g, 0.01);
  return g;
}

/** Where the flight ends: the mouth of the Pedal intake, a brass horn let into the Yoke, with a shutter that closes. */
function makeIntake(add, solidBox, L, z, q, width) {
  const R = 58;
  const seg = q ? 48 : 30;
  const g = new Geo();
  const rng = makeRng('intake');
  // the wall it is set in, as a ring of tall bays with the horn in the middle
  g.paint(K.dark, 0, rng(), 0).lathe([0, 0, z], [0, 0, 1], [[760, 0, K.plate], [330, 0, K.trim], [330, 14], [300, 14, K.brass]], { seg });
  g.lathe(
    [0, 0, z + 14],
    [0, 0, 1],
    // cream enamel between brass hoops, and iron ones further in, where it is Pedal's
    [[300, 0, K.brass], [270, -6, K.bone], [214, -28, K.brass], [208, -32, K.bone], [168, -62, K.brass], [163, -67, K.bone], [128, -112, K.dark],
      [124, -119, K.bone], [96, -180, K.dark], [93, -189, K.bone], [74, -262, K.dark], [R + 5, -330, K.trim], [R + 5, -344, K.brass],
      [R, -346], [R, -700, K.dark], [0, -700]],
    { seg },
  );
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    L(Math.cos(a) * 315, Math.sin(a) * 315, z + 22, i % 2 ? LAMP.AMBER : LAMP.CREAM, 8, 8);
    L(Math.cos(a) * (R + 3), Math.sin(a) * (R + 3), z - 318, LAMP.RED, 9, 3);
  }
  fixMetres(g, 0.01);
  add(g, 'intake');
  const e = width / 2 + 500;
  for (const [c, h] of [
    [[0, 340 + 220, z - 200], [e, 340, 230]],
    [[0, -340 - 220, z - 200], [e, 340, 230]],
    [[e / 2 + 220, 0, z - 200], [e / 2, 900, 230]],
    [[-e / 2 - 220, 0, z - 200], [e / 2, 900, 230]],
  ])
    solidBox(c, h, 'wall');
  // six swell shutters across the throat, hinged along their middles
  const slats = [];
  const n = 6;
  const w = (R * 2) / n;
  const sg = new Geo();
  sg.paint(K.trim, 0, 0.4, 0).box([0, 0, 0], [R * 2.1, w * 1.04, 2.2]);
  sg.paint(K.brass, 0, 0.4, 0).rod([-R * 1.04, 0, 0], [R * 1.04, 0, 0], 1.6, { seg: 8 });
  fixMetres(sg, 0.01);
  const geo = sg.build();
  for (let i = 0; i < n; i++) {
    const m = add(geo, 'shutter');
    m.position.set(0, -R + w * (i + 0.5), z - 338);
    slats.push({ m, col: solidBox([0, m.position.y, m.position.z], [R, 1.5, w / 2], 'shutter') });
  }
  const me = {
    /** Aim here. */
    pos: new THREE.Vector3(0, 0, z - 338),
    r: R,
    set(t) {
      this.k = t;
      for (const { m, col } of slats) {
        m.rotation.x = (1 - t) * Math.PI * 0.5;
        col.h[1] = 1.5 + (w / 2) * t;
        col.h[2] = 1.5 + (w / 2) * (1 - t);
      }
    },
  };
  me.set(0);
  return me;
}
