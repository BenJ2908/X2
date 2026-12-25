// A loaded place: geometry split into cells, collision, nav grid, baked light, reflections, alert state,
// and the list of things that live in it.
import * as THREE from 'three';
import { softener } from '../gfx/env.js';
import { Builder, bucketGeometry } from '../gfx/builder.js';
import { cellUniforms } from '../gfx/materials.js';
import { runBake, attachBake, Probes } from '../gfx/bake.js';
import { lightName } from '../gfx/light.js';
import { SignAtlas } from '../gfx/signs.js';
import { Physics } from './physics.js';
import { Nav } from './nav.js';
import { clamp, damp, makeRng, nextFrame } from '../core/util.js';

// Average colour of each material before tint, for bounced light.
const ALBEDO = {
  enamel: [0.78, 0.77, 0.75],
  panel: [0.74, 0.74, 0.72],
  steel: [0.42, 0.42, 0.41],
  brass: [0.6, 0.42, 0.18],
  iron: [0.55, 0.53, 0.5],
  rubber: [0.13, 0.13, 0.12],
  terrazzo: [0.52, 0.48, 0.41],
  tile: [0.76, 0.75, 0.73],
  tread: [0.33, 0.32, 0.3],
  walnut: [0.2, 0.1, 0.045],
  leather: [0.5, 0.5, 0.5],
  cloth: [0.62, 0.62, 0.62],
  corrugated: [0.64, 0.6, 0.56],
  carpet: [0.3, 0.09, 0.06],
  carpet_blue: [0.06, 0.1, 0.24],
  foam: [0.4, 0.4, 0.4],
  hull: [0.46, 0.44, 0.41],
  plate: [0.6, 0.59, 0.57],
  parquet: [0.17, 0.08, 0.036],
  burl: [0.25, 0.12, 0.05],
  gilt: [0.72, 0.5, 0.21],
  tufted: [0.48, 0.48, 0.48],
  lino: [0.53, 0.51, 0.46],
  brick: [0.62, 0.6, 0.56],
  strand: [0.3, 0.29, 0.27],
  mesh: [0.3, 0.3, 0.29],
  mosaic: [0.62, 0.61, 0.57],
};
const UNBAKED = new Set(['glow', 'screen', 'glass']);
export const ALERTS = {
  green: { main: [1, 1, 1], color: [0, 0, 0], pulse: 0 },
  amber: { main: [0.72, 0.66, 0.56], color: [1.0, 0.42, 0.06], pulse: 0.35 },
  red: { main: [0.34, 0.27, 0.25], color: [1.7, 0.13, 0.05], pulse: 0.8 },
};

export class Level {
  /** def: { id, build(b, L), sky?, ambient?, fog?, grade?, bake? } */
  constructor(G, def) {
    this.G = G;
    this.def = def;
    this.id = def.id;
    this.scene = new THREE.Scene();
    this.phys = new Physics();
    this.rng = makeRng(def.seed || def.id);
    const t = G.engine.tier;
    this.b = new Builder({ tileOf: G.engine.mats.tileOf, detail: t.detail, seg: t.seg });
    this.signs = new SignAtlas(t.tex >= 1024 ? 2048 : 1024);
    this.b.signs = this.signs;
    this.cells = new Map();
    this.portals = [];
    this.doors = new Map();
    this.things = [];
    this.actors = []; // crew and enemies, also in things
    this.targets = []; // breakables that shots can hit
    this.uses = []; // things the player can press Use on
    this.lit = new Set();
    this.marks = new Map();
    this.zones = new Map();
    this.meshes = [];
    this.alert = 'green';
    this._am = [1, 1, 1];
    this._ac = [0, 0, 0];
    this._pulse = 0;
    this.time = 0;
    this.onVisible = null;
    this.navBoxes = [];
    this.disposed = false;
  }

  // ---- authoring ------------------------------------------------------------
  /** Declare a cell. box = interior extents [x0,y0,z0,x1,y1,z1]. sky: true if it can see outside. reverb: key in audio.REVERBS. */
  cell(name, o = {}) {
    const c = {
      name,
      box: o.box,
      u: cellUniforms(),
      power: 1,
      _p: 1,
      sky: !!o.sky,
      reverb: o.reverb || 'room',
      ambience: o.ambience || null,
      probe: o.probe || null,
      env: null,
      group: new THREE.Group(),
      visible: true,
      links: [],
      always: !!o.always,
      nav: o.nav !== false,
      floor: o.floor || null,
      label: o.label || null,
    };
    c.group.name = name;
    this.cells.set(name, c);
    this.scene.add(c.group);
    return c;
  }
  /** Opening between two cells. box = the hole. door = id of a door that can close it. */
  portal(a, b, box, door = null) {
    const p = { a, b, box: new THREE.Box3(new THREE.Vector3(...box.slice(0, 3)), new THREE.Vector3(...box.slice(3))), door };
    this.portals.push(p);
    this.cells.get(a).links.push([b, p]);
    this.cells.get(b).links.push([a, p]);
    return p;
  }
  /** Named spot: L.mark('lift', x, y, z, yaw). */
  mark(name, x, y, z, yaw = 0) {
    const m = { x, y, z, yaw };
    this.marks.set(name, m);
    return m;
  }
  /** Named box volume for triggers. */
  zone(name, box) {
    this.zones.set(name, box);
  }
  inZone(name, p) {
    const b = this.zones.get(name);
    return !!b && p.x >= b[0] && p.y >= b[1] - 0.5 && p.z >= b[2] && p.x <= b[3] && p.y <= b[4] && p.z <= b[5];
  }
  add(thing) {
    this.things.push(thing);
    if (thing.root && !thing.root.parent) this.scene.add(thing.root);
    return thing;
  }
  remove(thing) {
    const i = this.things.indexOf(thing);
    if (i >= 0) this.things.splice(i, 1);
    thing.root?.parent?.remove(thing.root);
  }
  addActor(a) {
    this.actors.push(a);
    this.things.push(a);
    if (a.body?.root) this.scene.add(a.body.root);
    return a;
  }
  dropActor(a) {
    for (const l of [this.actors, this.things]) {
      const i = l.indexOf(a);
      if (i >= 0) l.splice(i, 1);
    }
    a.body?.root?.parent?.remove(a.body.root);
    a.dispose?.();
  }
  /** Breakable: { pos, r | box, hp, team, onHit, onBreak, surf }. */
  addTarget(t) {
    this.targets.push(t);
    return t;
  }
  /** Clear everything that is not part of the building, ready to run the script again. */
  reset() {
    for (const a of [...this.actors]) this.dropActor(a);
    for (const t of [...this.things]) {
      this.remove(t);
      t.dispose?.();
      if (t.col) this.phys.remove(t.col);
    }
    for (const c of [...this.phys.dynamic]) this.phys.remove(c);
    this.nav?.blocks.clear();
    if (this.nav) for (const c of this.nav.cover) c.by = null;
    this.targets.length = this.uses.length = 0;
    this.doors.clear();
    this.alert = 'green';
    for (const c of this.cells.values()) c.power = 1;
    for (const d of this.dyn) d.life = Math.min(d.life, 0.01);
  }

  // ---- loading ----------------------------------------------------------------
  async load(progress = () => {}) {
    const { G, b, def } = this,
      eng = G.engine,
      mats = eng.mats;
    progress(0.02, 'Laying plate');
    await nextFrame();
    def.build(b, this);
    if (!this.cells.size) this.cell('main', { box: [-50, -5, -50, 50, 20, 50] });
    for (const n of b.cells.keys()) if (!this.cells.has(n)) this.cell(n, { box: [...this.cells.values()][0].box });
    for (const c of b.colliders) this.phys.add(c);
    this.stats = b.stats();
    progress(0.12, 'Mixing paint');
    await nextFrame();
    // textures, one per frame so the page stays alive
    const names = new Set();
    for (const c of b.cells.values()) for (const n of c.keys()) if (!UNBAKED.has(n) && n !== 'decal') names.add(n);
    let i = 0;
    names.add('cloth'); // whatever moves is dressed in it
    mats.gen.makeRoom?.(names, eng.tier.surfaces);
    await mats.gen.prepare(names);
    if (this.disposed) return this;
    for (const n of names) {
      mats.gen.get(n);
      progress(0.12 + 0.2 * (++i / names.size), 'Mixing paint');
      await nextFrame();
      if (this.disposed) return this;
    }
    mats.gen.tidy();
    this.signTex = this.signs.map.size ? this.signs.texture(eng.tier.aniso) : null;
    const env0 = mats.fallbackEnv;
    for (const [cn, bs] of b.cells) {
      const cell = this.cells.get(cn);
      for (const [mn, bk] of bs) {
        if (!bk.nv) continue;
        const g = bucketGeometry(bk),
          m = mn === 'decal' ? mats.decal(this.signTex, cell.u, env0) : mats.cell(mn, cell.u, env0),
          mesh = new THREE.Mesh(g, m);
        mesh.name = `${cn}/${mn}`;
        mesh.matrixAutoUpdate = false;
        mesh.userData.mat = mn;
        if (mn === 'glass') mesh.renderOrder = 5;
        if (mn === 'decal') mesh.renderOrder = 1;
        if (def.sunShadow && !UNBAKED.has(mn) && mn !== 'decal') mesh.castShadow = mesh.receiveShadow = true;
        cell.group.add(mesh);
        this.meshes.push(mesh);
      }
    }
    // a deck without fog gets one that is not there: then every deck is drawn with the same programs, and they are only made once
    const fog = def.fog || { density: 0 };
    this.scene.fog = new THREE.FogExp2(new THREE.Color(...(Array.isArray(fog.color) ? fog.color : [0.1, 0.1, 0.1])), fog.density);
    this._dynLights();
    // fog and lamps are in, so the shaders can be made; the driver does that while we see to the light and the floor
    const bd = this.backdrop,
      shaders = eng.compile([[this.scene, eng.camera], bd && [bd.scene, bd.camera]]);
    // light
    progress(0.34, 'Hanging lamps');
    await nextFrame();
    const baked = this.meshes.filter((m) => !UNBAKED.has(m.userData.mat)),
      bx = this._bounds(),
      t = eng.tier;
    const job = {
      meshes: baked.map((m) => ({
        pos: m.geometry.attributes.position.array,
        nor: m.geometry.attributes.normal.array,
        col: m.geometry.attributes.color.array,
        alb: ALBEDO[m.userData.mat] || [0.5, 0.5, 0.5],
      })),
      occ: b.occluders.map((o) => ({ type: o.type, c: o.c, h: o.h, ax: o.ax, r: o.r, hh: o.hh })),
      lights: b.lights.map((l) => ({ ...l })),
      bounds: bx,
      rays: def.bake?.rays || t.rays,
      ambient: def.ambient || [0.02, 0.02, 0.022],
      sky: def.sky || null,
      cell: def.bake?.cell || 0.25,
      probeStep: def.bake?.probe || 2,
    };
    const t0 = performance.now(),
      out = await runBake(job, (p) => progress(0.34 + 0.4 * p, 'Hanging lamps'), lightName(def.id, this.part, t));
    if (this.disposed) return this;
    this.bakeMs = performance.now() - t0;
    baked.forEach((m, k) => attachBake(m, out.meshes[k]));
    this.probes = new Probes(out.probes);
    progress(0.76, 'Walking the floor');
    await nextFrame();
    const boxes = this.navBoxes.length ? this.navBoxes : [...this.cells.values()].filter((c) => c.nav && c.box).map((c) => c.box);
    // the thresholds too: they lie between two cells' boxes, and without them a gap of half a metre cuts the floor in two
    const sills = this.navBoxes.length ? [] : this.portals.filter((p) => this.cells.get(p.a).nav && this.cells.get(p.b).nav);
    this.nav = def.nav === false ? null : new Nav(this.phys, [...boxes, ...sills.map((p) => [...p.box.min, ...p.box.max])]);
    progress(0.84, 'Polishing brass');
    await nextFrame();
    await shaders;
    if (this.disposed) return this;
    await this._captureEnv(progress);
    for (const c of b.cells.values()) c.clear();
    this.b.cells.clear();
    progress(1, 'Doors open');
    return this;
  }
  _bounds() {
    const o = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (const c of this.cells.values())
      if (c.box)
        for (let k = 0; k < 3; k++) {
          o[k] = Math.min(o[k], c.box[k]);
          o[k + 3] = Math.max(o[k + 3], c.box[k + 3]);
        }
    return o;
  }

  /** Fixed pool of real-time lights: muzzle flash, sparks, blasts. Count never changes, so shaders never recompile. */
  _dynLights() {
    this.dyn = [];
    for (let i = 0; i < this.G.engine.tier.lights; i++) {
      const l = new THREE.PointLight(0xffffff, 0, 10, 1.8);
      l.position.set(0, -200, 0);
      this.scene.add(l);
      this.dyn.push({ l, life: 0, max: 1, power: 0 });
    }
    if (this.def.sunShadow) {
      const s = this.def.sunShadow,
        d = new THREE.DirectionalLight(new THREE.Color(...s.color), s.power);
      d.castShadow = this.G.engine.tier.shadow > 0;
      if (d.castShadow) {
        d.shadow.mapSize.setScalar(this.G.engine.tier.shadow);
        const c = d.shadow.camera,
          r = s.radius || 26;
        c.left = c.bottom = -r;
        c.right = c.top = r;
        c.near = 1;
        c.far = s.far || 160;
        d.shadow.bias = -0.0006;
        d.shadow.normalBias = 0.05;
      }
      this.sun = d;
      this.sunDir = new THREE.Vector3(...s.dir).normalize();
      this.scene.add(d, d.target);
    }
  }
  /** Short-lived light. */
  flash(x, y, z, color, power, range = 8, life = 0.08) {
    let s = this.dyn[0];
    for (const d of this.dyn)
      if (d.life <= 0) {
        s = d;
        break;
      } else if (d.life < s.life) s = d;
    s.l.position.set(x, y, z);
    s.l.color.set(color);
    s.l.distance = range;
    s.power = power;
    s.life = s.max = life;
    return s; // keep raising .life to hold the lamp on
  }

  /** Photograph each room from its middle so polished floors and brass reflect it. */
  async _captureEnv(progress) {
    const eng = this.G.engine,
      r = eng.renderer,
      size = eng.tier.env,
      pm = softener(r),
      rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false }),
      cc = new THREE.CubeCamera(0.05, 400, rt);
    cc.coordinateSystem = r.coordinateSystem;
    cc.updateCoordinateSystem();
    let i = 0;
    this._env = [];
    const list = eng.blind ? [] : [...this.cells.values()];
    for (const c of list) c.group.visible = true;
    for (const c of list) {
      if (c.box && c.probe !== false) {
        const b = c.box,
          p = c.probe || [(b[0] + b[3]) / 2, b[1] + Math.min(2.4, (b[4] - b[1]) * 0.45), (b[2] + b[5]) / 2];
        cc.position.set(...p);
        cc.updateMatrixWorld(true);
        const near = new Set([c.name, ...c.links.map((l) => l[0])]);
        for (const o of list) o.group.visible = o.always || near.has(o.name);
        const bd = this.backdrop;
        for (let f = 0; f < 6; f++) {
          const cam = cc.children[f];
          r.setRenderTarget(rt, f);
          r.clear(true, true, true);
          if (bd && c.sky) {
            const k = bd.camera.clone();
            k.projectionMatrix.copy(cam.projectionMatrix);
            k.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
            cam.matrixWorld.decompose(k.position, k.quaternion, k.scale);
            k.position.multiplyScalar(bd.scale).add(bd.origin);
            k.updateMatrixWorld(true);
            k.projectionMatrixAutoUpdate = false;
            r.render(bd.scene, k);
            r.clear(false, true, false);
          }
          r.render(this.scene, cam);
        }
        r.setRenderTarget(null);
        const e = pm.fromCubemap(rt.texture);
        this._env.push(e);
        c.env = e.texture;
        c.u.uBoxOn.value = 1;
        c.u.uBoxMin.value.set(b[0], b[1], b[2]);
        c.u.uBoxMax.value.set(b[3], b[4], b[5]);
        c.u.uBoxPos.value.set(...p);
        progress(0.84 + 0.15 * (++i / list.length), 'Polishing brass');
        await nextFrame();
        if (this.disposed) break;
      }
    }
    for (const c of list) {
      c.group.visible = true;
      if (c.env)
        c.group.traverse((m) => {
          if (m.isMesh && m.material.envMap !== undefined) {
            m.material.envMap = c.env;
            m.material.needsUpdate = true;
          }
        });
    }
    rt.dispose();
  }

  // ---- queries -------------------------------------------------------------------
  cellAt(x, y, z) {
    let best = null,
      bv = 1e18;
    for (const c of this.cells.values()) {
      const b = c.box;
      if (!b || x < b[0] - 0.3 || x > b[3] + 0.3 || z < b[2] - 0.3 || z > b[5] + 0.3 || y < b[1] - 1 || y > b[4] + 1) continue;
      const v = (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]);
      if (v < bv) {
        bv = v;
        best = c;
      }
    }
    return best || this._nearCell(x, y, z);
  }
  /** Between rooms (a thick doorway) belongs to whichever cell is closest; more than a metre and a half out belongs to nobody. */
  _nearCell(x, y, z) {
    let best = null;
    let bd = 1.5;
    for (const c of this.cells.values()) {
      const b = c.box;
      if (!b) continue;
      const d = Math.hypot(Math.max(b[0] - x, 0, x - b[3]), Math.max(b[1] - y, 0, y - b[4]), Math.max(b[2] - z, 0, z - b[5]));
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
    return best;
  }
  /** Light a moving object: u = mats.actorUniforms(). */
  light(u, x, y, z) {
    const c = this.cellAt(x, y, z),
      k = c ? c.u.uMain.value : null,
      a = this.probes ? this.probes.sample(x, y, z, u.uSH.value) : 0;
    if (k)
      for (const v of u.uSH.value) {
        v.x *= k.r;
        v.y *= k.g;
        v.z *= k.b;
      }
    const al = (c || [...this.cells.values()][0]).u.uAlert.value;
    u.uSH.value[0].x += al.r * a;
    u.uSH.value[0].y += al.g * a;
    u.uSH.value[0].z += al.b * a;
  }

  // ---- state ----------------------------------------------------------------------
  setAlert(a) {
    if (this.alert === a) return;
    this.alert = a;
    this.G.events.emit('alert', a);
  }
  /** Dim or kill the normal lamps in one cell or 'all'. */
  setPower(cell, v) {
    for (const c of this.cells.values()) if (cell === 'all' || c.name === cell) c.power = v;
  }
  update(dt) {
    this.time += dt;
    const A = ALERTS[this.alert];
    this._pulse += dt;
    const pu = A.pulse ? 1 - A.pulse * (0.5 + 0.5 * Math.cos(this._pulse * 4.2)) : 0;
    for (let k = 0; k < 3; k++) {
      this._am[k] = damp(this._am[k], A.main[k], 5, dt);
      this._ac[k] = damp(this._ac[k], A.color[k], 5, dt);
    }
    for (const c of this.cells.values()) {
      c._p = damp(c._p, c.power, c.power < c._p ? 14 : 4, dt);
      let f = c._p;
      if (c.power < 0.99 && c._p > c.power + 0.05) {
        // going out, a lamp stutters: thirty times a second, or a fast screen would only show it dimmer
        if ((c._dice = (c._dice || 0) - dt) <= 0) [c._dice, c._dip] = [0.033, Math.random() < 0.3 ? 0.3 : 1];
        f *= c._dip;
      }
      c.u.uMain.value.setRGB(this._am[0] * f, this._am[1] * f, this._am[2] * f);
      c.u.uAlert.value.setRGB(this._ac[0] * pu, this._ac[1] * pu, this._ac[2] * pu);
    }
    for (const d of this.dyn)
      if (d.life > 0) {
        d.life -= dt;
        const k = clamp(d.life / d.max);
        d.l.intensity = d.power * k * k;
        if (d.life <= 0) {
          d.l.intensity = 0;
          d.l.position.y = -200;
        }
      }
    for (const t of [...this.things]) if (!t.dead || t.keepUpdating) t.update?.(dt);
    this.backdrop?.update?.(dt);
    if (this.sun) {
      const p = this.G.engine.camera.position;
      this.sun.target.position.set(Math.round(p.x), Math.round(p.y), Math.round(p.z));
      this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, 80);
    }
  }
  /** Which cells can the camera see? Walks open portals whose holes are on screen. */
  cull(camera) {
    const f = this._f || (this._f = new THREE.Frustum()),
      m = this._m || (this._m = new THREE.Matrix4());
    camera.updateMatrixWorld();
    f.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const p = camera.position,
      here = this.cellAt(p.x, p.y, p.z),
      seen = new Set();
    let sky = false;
    if (!here) {
      for (const c of this.cells.values()) seen.add(c.name);
      sky = true;
    } else {
      const q = [here.name];
      seen.add(here.name);
      while (q.length) {
        const c = this.cells.get(q.pop());
        for (const [n, po] of c.links) {
          if (seen.has(n)) continue;
          if (po.door) {
            const d = this.doors.get(po.door);
            if (d && d.shut) continue;
          }
          if (po.box.distanceToPoint(p) > 1.5 && !f.intersectsBox(po.box)) continue;
          seen.add(n);
          q.push(n);
        }
      }
    }
    for (const c of this.cells.values()) {
      c.visible = c.always || seen.has(c.name);
      c.group.visible = c.visible;
      if (c.visible && c.sky) sky = true;
    }
    if (this.backdrop) this.backdrop.visible = sky;
    this.here = here;
    return here;
  }
  dispose() {
    this.disposed = true;
    for (const t of [...this.things]) t.dispose?.();
    this.things.length = 0;
    for (const m of this.meshes) {
      m.geometry.dispose();
      m.material.dispose();
    }
    this._env?.forEach((e) => e.dispose());
    this.signTex?.dispose();
    this.backdrop?.dispose?.();
    // and whatever else still hangs in here: its shape, its paint, and the pictures drawn for it. Somebody may go on using one of
    // these: then the card is simply sent it again
    const paints = new Set();
    this.scene.traverse((o) => {
      if (o.isMesh || o.isPoints || o.isLine) {
        o.geometry?.dispose?.();
        for (const m of [o.material].flat()) if (m) paints.add(m);
      }
      if (o.isLight || o.isInstancedMesh) o.dispose?.();
    });
    for (const m of paints) {
      for (const t of Object.values(m)) if (t?.isCanvasTexture) t.dispose();
      m.dispose();
    }
  }
}
