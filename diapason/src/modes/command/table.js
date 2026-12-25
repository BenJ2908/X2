// The plot table as you see it: reads a Battle, moves the toys, draws the ink. No rules in here.
//
//   const T = new Table(L, { x, y, z, ry });      the frame of the table's glass (plotTable(b, …).chart). At rest until T.use(battle)
//   T.use(battle, { scale, look })                 what to show; scale: how much bigger the counters should stand (phones)
//   T.tell(event)                                  every event of the battle, for flashes, falls and flags
//   T.update(dt);  T.draw(camera);  T.dispose()
import * as THREE from 'three';
import { clamp, damp, lerp, makeRng, wrapAngle } from '../../core/util.js';
import { Ink, chartGlass } from './ink.js';
import { FACE } from './battle.js';
import { BATTERIES, DISTRICTS, PIVOT, YOKE } from './plan.js';
import * as P from './pieces.js';

const LIFT = 0.046; // the drum stands this far above the table's own glass
const DOT = 0.0012; // ink lies just over the glass
const AMBER = [1.0, 0.44, 0.1];
const GOLD = [1.0, 0.68, 0.26];
const RED = [1.0, 0.16, 0.07];
const MINT = [0.3, 0.92, 0.66];
const CHALK = [0.8, 0.78, 0.7];
const VIOLET = [0.46, 0.3, 1.0];
const TINT = { moths: [0.5, 0.72, 1.0], bombers: [1.0, 0.24, 0.1], tender: [1.0, 0.62, 0.14], big: VIOLET };
const SIZE = { moths: 0.062, bombers: 0.07, tender: 0.072, big: 0.16 };
/** Where the ships of one counter stand: x across, y ahead. */
const PACK = {
  moths: [[-0.027, 0.02], [0.027, 0.02], [-0.027, -0.028], [0.027, -0.028]], // prettier-ignore
  bombers: [
    [0, 0.03],
    [-0.036, -0.026],
    [0.036, -0.026],
  ],
  tender: [[0, 0]],
  big: [[0, 0]],
};
const ROOM = { moths: 28, bombers: 24, tender: 6, big: 1 };
/** People round the table with a rake: bearing they stand at. */
const HANDS = [0.86, -0.86, 1.72, -2.2];

const m4 = new THREE.Matrix4();
const q4 = new THREE.Quaternion();
const qx = new THREE.Quaternion();
const e3 = new THREE.Euler(0, 0, 0, 'YXZ');
const v3 = new THREE.Vector3();
const s3 = new THREE.Vector3();
const X = new THREE.Vector3(1, 0, 0);
const col = new THREE.Color();

/** A handful of lettered quads that move: flags on the chart, numbers on the sliders. One draw call. */
export class Quads {
  constructor(map, n) {
    const g = (this.geo = new THREE.BufferGeometry());
    this.n = n;
    this.pos = new Float32Array(n * 12);
    this.uv = new Float32Array(n * 8);
    this.col = new Float32Array(n * 12).fill(1);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    const idx = [];
    for (let i = 0; i < n; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    g.setIndex(idx);
    this.mat = new THREE.MeshBasicMaterial({ map, vertexColors: true, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
  }
  /** Quad i: middle, half-width vector a, half-height vector b, [u0, v0, u1, v1], colour (r, g, b). */
  set(i, c, a, b, r, cr = 1, cg = cr, cb = cr) {
    const p = this.pos;
    let k = i * 12;
    for (const [sa, sb] of CORNERS) {
      p[k] = c.x + a.x * sa + b.x * sb;
      p[k + 1] = c.y + a.y * sa + b.y * sb;
      p[k + 2] = c.z + a.z * sa + b.z * sb;
      this.col[k] = cr;
      this.col[k + 1] = cg;
      this.col[k + 2] = cb;
      k += 3;
    }
    const u = this.uv;
    k = i * 8;
    u[k] = u[k + 6] = r[0];
    u[k + 1] = u[k + 3] = r[1];
    u[k + 2] = u[k + 4] = r[2];
    u[k + 5] = u[k + 7] = r[3];
  }
  hide(i) {
    this.pos.fill(0, i * 12, i * 12 + 12);
  }
  flush() {
    for (const a of ['position', 'uv', 'color']) this.geo.attributes[a].needsUpdate = true;
  }
  dispose() {
    this.geo.dispose();
    this.mat.dispose();
  }
}
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; // prettier-ignore

export class Table {
  constructor(L, f) {
    this.L = L;
    const mats = L.G.engine.mats;
    this.root = new THREE.Group();
    this.root.name = 'plot';
    this.root.position.set(f.x, f.y + LIFT, f.z);
    this.root.rotation.y = f.ry || 0;
    this.u = mats.actorUniforms();
    this.mat = mats.actor(this.u, { weave: false });
    this.sheet = P.sheet();
    this.map = this.sheet.texture();
    this.print = mats.actor(this.u, { weave: false });
    this.print.map = this.map;
    this.geos = [];
    this.b = null;
    this.t = 0;
    this.wake = 0.4;
    this.scale = 1.3;
    this.alarm = 0;
    this.hover = null; // what the pointer is over
    this.picked = null; // a battery waiting to be told what to shoot at
    this.crew = 0; // 0: nobody has a hand on the table, 1: everybody
    this.quiet = true; // no flags and no hands: you are looking at something else
    this.falls = [];
    this.sparks = [];
    this.kick = new Float32Array(5);
    this.lit = new Float32Array(8).fill(1);
    this.glow = new Float32Array(49).fill(1);
    this.flag = DISTRICTS.map(() => ({ up: 0, want: 0, hold: 0, tone: 0 }));
    this.heading = new Map();
    this.rng = makeRng('table');
    this._build(mats);
    L.scene.add(this.root);
    L.light(this.u, f.x, f.y + 0.5, f.z);
    this.update(0);
  }
  _mesh(geo, parent = this.root, mat = this.mat) {
    this.geos.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    parent.add(m);
    return m;
  }
  _many(geo, n, parent = this.root) {
    this.geos.push(geo);
    const m = new THREE.InstancedMesh(geo, this.mat, n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    parent.add(m);
    return m;
  }
  _build(mats) {
    this.glass = chartGlass(mats);
    this.root.add(this.glass.mesh);
    this._mesh(P.drum());
    this.ink = new Ink(mats, 420);
    this.ink.mesh.position.y = DOT;
    this.root.add(this.ink.mesh);
    // she turns about her pivot, and everything that stands on her with her
    const st = (this.st = new THREE.Group());
    st.position.set(PIVOT[0], 0, -PIVOT[1]);
    this.root.add(st);
    this._mesh(P.station(), st);
    this._mesh(P.plates(this.sheet), st, this.print);
    this.guns = this._many(P.gun(), 5, st);
    this.slats = this._many(P.slat(), 34, st);
    this.lamps = this._many(P.dome(), 49, st);
    const glints = P.TOWNS.flatMap((t) => t.glints);
    this.panes = this._many(P.pane(), glints.length, st);
    this.glints = glints;
    glints.forEach((g, i) => {
      const [x, y, h, w, l] = g;
      this.panes.setMatrixAt(i, m4.makeScale(w, l, 0.0016).setPosition(x, h, -y - 0.0004));
      this.panes.setColorAt(i, col.setRGB(1, 0.6, 0.25));
    });
    this._lamps();
    this.ships = {};
    for (const k in ROOM) this.ships[k] = this._many(P.ship(k), ROOM[k]);
    this.rakes = this._many(P.rake(), HANDS.length);
    this.sleeves = this._many(P.sleeve(), HANDS.length);
    this.hands = HANDS.map((a) => ({ a, sx: -Math.sin(a) * 1.5, sy: Math.cos(a) * 1.5, x: -Math.sin(a), y: Math.cos(a), lift: 0, c: null, hold: 0 }));
    this.flags = new Quads(this.map, 8);
    this.root.add(this.flags.mesh);
    this.poles = this._many(P.pole(), 8);
  }
  /** Lamps stand still on the station; only their light changes. */
  _lamps() {
    let i = 0;
    const put = (x, y, h, r) => this.lamps.setMatrixAt(i++, m4.makeScale(r, r, r).setPosition(x, h, -y));
    for (const d of DISTRICTS) for (let k = 0; k < 3; k++) put(d.x + d.side * P.OUT, d.y + (k - 1) * 0.055, 0.0305, 0.0165);
    for (const g of BATTERIES) for (let k = 0; k < 3; k++) put(...P.gunLamp(g, k), 0.0115, 0.0125);
    for (let k = 0; k < 10; k++) put(YOKE.x, YOKE.y, -1, 0.001);
    this.yokeN = 0;
    for (let k = 0; k < 49; k++) this.lamps.setColorAt(k, col.setRGB(0.02, 0.02, 0.02));
  }
  _yokeLamps(n) {
    this.yokeN = n;
    for (let k = 0; k < 10; k++) {
      const [x, y] = P.yokeLamp(k, n);
      this.lamps.setMatrixAt(39 + k, k < n ? m4.makeScale(0.0135, 0.0135, 0.0135).setPosition(x, 0.0275, -y) : m4.makeScale(1e-4, 1e-4, 1e-4));
    }
    this.lamps.instanceMatrix.needsUpdate = true;
  }

  // ---- taking and leaving --------------------------------------------------------------------------------------------
  use(b, o = {}) {
    this.b = b;
    this.scale = o.scale || this.scale;
    this.falls.length = this.sparks.length = 0;
    this.heading.clear();
    this.picked = this.hover = null;
    for (const f of this.flag) f.up = f.want = f.hold = f.tone = 0;
    for (const h of this.hands) h.c = null;
  }
  /** A point on the chart, in the room. */
  at(x, y, up = 0.03, out = new THREE.Vector3()) {
    return this.root.localToWorld(out.set(x, up, -y));
  }

  // ---- what has happened -----------------------------------------------------------------------------------------------
  tell(e) {
    const b = this.b;
    switch (e.what) {
      case 'shot':
        this.kick[e.b.i] = 1;
        break;
      case 'hit':
        this._spark(e.c.x + this.rng.range(-0.03, 0.03), e.c.y + this.rng.range(-0.03, 0.03), e.cross ? 0.075 : 0.05, e.cross ? GOLD : AMBER, 0.22);
        break;
      case 'ship':
        this._fall(e.c);
        break;
      case 'district_hit':
        this._wave(
          b.districts.find((d) => d.name === e.name),
          1.6,
          0,
        );
        break;
      case 'district_lost':
      case 'let_go':
        this._wave(b.districts[e.i], 1e9, 1);
        this._spark(b.districts[e.i].at.x, b.districts[e.i].at.y, 0.34, RED, 0.9);
        break;
      case 'district_back':
        this.flag[e.i].tone = 0;
        this.flag[e.i].hold = 2.2;
        break;
      case 'latched':
        this._wave(
          b.districts.find((d) => d.name === e.name),
          3,
          0,
        );
        break;
      case 'shrugged':
        this._wave(
          b.districts.find((d) => d.name === e.name),
          1.4,
          0,
        );
        break;
      case 'battery_hit':
      case 'battery_out':
        this._spark(b.batteries[e.battery - 1].at.x, b.batteries[e.battery - 1].at.y, 0.2, RED, 0.6);
        break;
      case 'yoke_hit':
        this._spark(b.yoke.at.x, b.yoke.at.y, 0.4, RED, 0.8);
        this.alarm = 1;
        break;
    }
  }
  _wave(d, sec, tone) {
    if (!d) return;
    const f = this.flag[d.i];
    f.hold = Math.max(f.hold, sec);
    f.tone = tone;
  }
  _spark(x, y, r, c, sec) {
    if (this.sparks.length > 40) this.sparks.shift();
    this.sparks.push({ x, y, r, c, t: 0, sec });
  }
  /** One toy goes over. */
  _fall(c) {
    const h = this.heading.get(c.id) || 0;
    const [x, y] = this._stand(c, c.n, h);
    this.falls.push({ kind: c.kind, x, y, h, t: 0, spin: this.rng.range(-3, 3) });
  }
  /** All that are left of a counter go over at once. */
  drop(c, n) {
    for (let i = 0; i < n; i++) {
      const h = this.heading.get(c.id) || 0;
      const [x, y] = this._stand(c, i, h);
      this.falls.push({ kind: c.kind, x, y, h, t: -i * 0.07, spin: this.rng.range(-3, 3) });
    }
    this._spark(c.x, c.y, c.kind === 'big' ? 0.7 : 0.2, c.kind === 'big' ? VIOLET : GOLD, c.kind === 'big' ? 1.4 : 0.5);
  }
  _stand(c, i, h) {
    const p = PACK[c.kind][Math.min(i, PACK[c.kind].length - 1)];
    const s = this.scale;
    const cs = Math.cos(h);
    const sn = Math.sin(h);
    const a = p[0] * s;
    const b = p[1] * s;
    _xy[0] = c.x + a * cs - b * sn;
    _xy[1] = c.y + a * sn + b * cs;
    return _xy;
  }

  // ---- every frame ------------------------------------------------------------------------------------------------------
  update(dt) {
    this.t += dt;
    this.step = dt;
    const g = this.glass.u;
    this.wakes = damp(this.wakes ?? this.wake, this.wake, 3, dt);
    this.alarm = Math.max(0, this.alarm - dt * 0.8);
    g.uTime.value = this.t;
    g.uWake.value = this.wakes;
    g.uSweep.value = this.t * 0.9;
    g.uAlarm.value = this.alarm * (this.L.G.settings.reduce ? 0.35 : 1);
    this.st.rotation.y = this.b ? this.b.turn.now : 0;
    const yoke = this.b ? this.b.yoke.at : { x: 0, y: PIVOT[1] + YOKE.y };
    g.uYoke.value.set(yoke.x, yoke.y + 0.1);
    this._light(dt);
    this._guns(dt);
    this._slats();
    this._fleet(dt);
    this._rakes(dt);
    this._ink(dt);
  }
  _light(dt) {
    const b = this.b;
    const t = this.t;
    let i = 0;
    const set = (want, r, g, bl, k = 1) => {
      const now = (this.glow[i] = damp(this.glow[i], want, want ? 5 : 9, dt));
      const f = now * k * 1.15 + 0.012;
      this.lamps.setColorAt(i++, col.setRGB(r * f + 0.01, g * f + 0.01, bl * f + 0.012));
    };
    for (const d of DISTRICTS) {
      const q = b?.districts[d.i];
      const n = q ? q.lamps : 3;
      const drink = q?.tender ? 0.55 + 0.45 * Math.sin(t * 9) : 1; // the one being drunk gutters
      for (let k = 0; k < 3; k++) set(k < n ? 1 : 0, 1, 0.56, 0.2, k === n - 1 ? drink : 1);
      const lit = (this.lit[d.i] = damp(this.lit[d.i], n / 3, 4, dt));
      if (Math.abs(lit - (this.shown?.[d.i] ?? -1)) > 0.01) this._town(d.i, lit);
    }
    for (const g of BATTERIES) {
      const q = b?.batteries[g.n - 1];
      const n = q ? q.lamps : 3;
      for (let k = 0; k < 3; k++) set(k < n ? 1 : 0, 1, 0.34, 0.12, q?.faced ? 0.35 + 0.3 * Math.sin(t * 13 + k) : 1);
    }
    const max = Math.min(10, b ? b.yoke.max : 5);
    if (max !== this.yokeN) this._yokeLamps(max);
    for (let k = 0; k < 10; k++) set(k < (b ? b.yoke.lamps : 5) ? 1 : 0, 0.95, 0.85, 0.6);
    this.lamps.instanceColor.needsUpdate = true;
  }
  _town(i, lit) {
    (this.shown ||= new Float32Array(8).fill(-1))[i] = lit;
    this.glints.forEach((g, k) => {
      if (g[6] !== i) return;
      const on = clamp((lit * 1.25 - g[5]) * 4); // windows go out one by one
      const f = 0.02 + on * (0.55 + 0.4 * g[5]);
      this.panes.setColorAt(k, col.setRGB(f, f * (0.5 + 0.14 * g[5]), f * 0.2));
    });
    this.panes.instanceColor.needsUpdate = true;
  }
  _guns(dt) {
    const b = this.b;
    const turn = b ? b.turn.now : 0;
    for (const g of BATTERIES) {
      const i = g.n - 1;
      const q = b?.batteries[i];
      this.kick[i] = damp(this.kick[i], 0, 11, dt);
      const a = q ? q.aim - turn : g.dir;
      const k = this.kick[i] * 0.012;
      const sag = q && !q.lamps ? 0.12 : 0;
      q4.setFromEuler(e3.set(-sag, a, 0));
      this.guns.setMatrixAt(i, m4.compose(v3.set(g.x + Math.sin(a) * k, 0, -g.y + Math.cos(a) * k), q4, s3.setScalar(1.36)));
      const f = q ? (q.lamps ? 1 : 0.3) : 1;
      this.guns.setColorAt(i, col.setRGB(f, f, f));
    }
    this.guns.instanceMatrix.needsUpdate = this.guns.instanceColor.needsUpdate = true;
  }
  _slats() {
    const S = this.b?.shutters;
    if (S && S.left === this.wasL && S.right === this.wasR) return;
    this.wasL = S?.left ?? 0;
    this.wasR = S?.right ?? 0;
    for (let i = 0; i < 34; i++) {
      const side = i < 17 ? -1 : 1;
      const k = i % 17;
      const shut = clamp((side < 0 ? this.wasL : this.wasR) * 1.7 - (k / 17) * 0.7);
      q4.setFromEuler(e3.set(0, side * lerp(0.12, 1.5, shut), 0));
      const x = side * (0.27 + P.SHUT);
      // leave the guns their room
      const y = -0.262 + k * 0.0502;
      const gun = Math.abs(y + 0.03) < 0.07 || Math.abs(y - 0.42) < 0.07;
      this.slats.setMatrixAt(i, m4.compose(v3.set(x - (gun ? side * 0.012 : 0), 0.004, -y), q4, s3.set(1.12, gun ? 0.6 : 0.95 + shut * 0.2, 1)));
    }
    this.slats.instanceMatrix.needsUpdate = true;
  }
  _fleet(dt) {
    const s = this.scale;
    const n = _n;
    n.moths = n.bombers = n.tender = n.big = 0;
    const put = (kind, x, y, h, up, tip, k, roll = 0) => {
      const mesh = this.ships[kind];
      if (n[kind] >= ROOM[kind]) return;
      // leaned a little toward you, so that you see what it is
      qx.setFromAxisAngle(X, kind === 'big' ? 0 : 0.34);
      q4.setFromEuler(e3.set(tip, h, roll)).premultiply(qx);
      const z = kind === 'big' ? Math.min(1.12, 0.8 + s * 0.16) : s;
      mesh.setMatrixAt(n[kind]++, m4.compose(v3.set(x, up, -y), q4, s3.setScalar(z * k)));
    };
    for (const c of this.b?.contacts || NONE) {
      let h = this.heading.get(c.id);
      const want = c.kind === 'big' ? c.face : c.state === 'latched' ? Math.atan2(c.goal.side, 0) : this._way(c, h);
      h = h === undefined ? want : h + clamp(wrapAngle(want - h), -2.4 * dt, 2.4 * dt);
      this.heading.set(c.id, h);
      const grow = clamp(c.age * 2.2);
      for (let i = 0; i < c.n; i++) {
        const [x, y] = this._stand(c, i, h);
        const live = c.kind === 'moths' ? Math.sin(this.t * 5 + i * 2 + c.id) : 0;
        const jolt = c.hurt > 0.2 ? Math.sin(this.t * 60) * 0.004 : 0;
        put(c.kind, x + jolt, y, h + live * 0.12, live > 0 ? live * 0.006 : 0, 0, grow, live * 0.14);
      }
    }
    for (let i = this.falls.length - 1; i >= 0; i--) {
      const f = this.falls[i];
      f.t += dt;
      const t = clamp(f.t / 0.75);
      if (t >= 1) {
        this.falls.splice(i, 1);
        continue;
      }
      put(f.kind, f.x, f.y, f.h + f.spin * t, Math.sin(Math.min(1, t * 1.6) * Math.PI) * 0.09, t * 1.4, 1 - t * t * t, f.spin * t * 0.8);
    }
    for (const k in this.ships) {
      this.ships[k].count = n[k];
      this.ships[k].instanceMatrix.needsUpdate = true;
    }
  }
  /** Which way a counter is going, from its lane. */
  _way(c, h) {
    const dx = c.x - (c.px ?? c.x);
    const dy = c.y - (c.py ?? c.y);
    c.px = c.x;
    c.py = c.y;
    if (Math.abs(dx) + Math.abs(dy) < 1e-6) return h ?? Math.atan2(-(c.goal.at.x - c.x), c.goal.at.y - c.y);
    return Math.atan2(-dx, dy);
  }
  _rakes(dt) {
    const list = this.b?.contacts || NONE;
    this.crew = damp(this.crew, this.b && !this.quiet ? 1 : 0, this.quiet ? 6 : 3.2, dt);
    const off = 1 - this.crew;
    this.rakes.visible = this.sleeves.visible = off < 0.97;
    if (off >= 0.97) return;
    this.hands.forEach((p, i) => {
      p.hold -= dt;
      if (p.c && (p.c.state !== 'lane' || p.hold < 0)) p.c = null;
      if (!p.c) {
        // the nearest one nobody is pushing
        let best = null;
        let bs = 1.15;
        for (const c of list) {
          if (c.state !== 'lane' || c.kind === 'big' || this.hands.some((q) => q !== p && q.c === c)) continue;
          const d = Math.hypot(c.x - p.sx, c.y - p.sy) + Math.min(c.age, 4) * 0.05;
          if (d < bs) [bs, best] = [d, c];
        }
        if (best) {
          p.c = best;
          p.hold = 2.6 + (i % 2);
        }
      }
      const c = p.c;
      const rest = 1.04 + 0.02 * Math.sin(this.t * 0.6 + i * 2);
      let tx = -Math.sin(p.a) * rest;
      let ty = Math.cos(p.a) * rest;
      if (c) {
        const l = Math.hypot(p.sx - c.x, p.sy - c.y) || 1;
        const r = SIZE[c.kind] * this.scale * 0.92;
        tx = c.x + ((p.sx - c.x) / l) * r;
        ty = c.y + ((p.sy - c.y) / l) * r;
      }
      const far = Math.hypot(tx - p.x, ty - p.y);
      p.x = damp(p.x, tx, c && far < 0.05 ? 14 : 4.2, dt);
      p.y = damp(p.y, ty, c && far < 0.05 ? 14 : 4.2, dt);
      p.lift = damp(p.lift, clamp(far * 0.9, 0, 0.12) + (c ? 0 : 0.03), 9, dt);
      const yaw = Math.atan2(p.sx - p.x, -(p.sy - p.y)); // the stick runs back along +z
      q4.setFromEuler(e3.set(0, yaw, 0));
      // the hand is where the stick crosses the edge of the table
      const ux = Math.sin(yaw);
      const uy = -Math.cos(yaw);
      const along = p.x * ux + p.y * uy;
      const D = -along + Math.sqrt(Math.max(0, along * along - (p.x * p.x + p.y * p.y) + 1.255 * 1.255));
      const long = D + 0.24; // no more stick behind the hand than somebody would leave
      const down = -off * 0.75;
      const ox = Math.sin(yaw) * off * 0.5;
      const oz = Math.cos(yaw) * off * 0.5;
      this.rakes.setMatrixAt(i, m4.compose(v3.set(p.x + ox, p.lift + down, -p.y + oz), q4, s3.set(1, 1, long / 1.75)));
      v3.set(p.x + ux * D + ox, p.lift + 0.025 + 0.17 * (D / long) + down, -(p.y + uy * D) + oz);
      q4.setFromEuler(e3.set(-0.1, yaw + (i % 2 ? -0.3 : 0.3), 0));
      this.sleeves.setMatrixAt(i, m4.compose(v3, q4, s3.setScalar(1.06)));
    });
    this.rakes.instanceMatrix.needsUpdate = this.sleeves.instanceMatrix.needsUpdate = true;
  }

  // ---- ink -----------------------------------------------------------------------------------------------------------------
  _ink(dt) {
    const I = this.ink;
    const b = this.b;
    I.begin();
    if (b) {
      const k = this.wakes;
      for (const q of b.batteries) this._arc(I, b, q, k);
      if (b.big && b.big.state !== 'gone' && b.big.opened < 6) {
        const c = b.big;
        const w = 0.8 + 0.2 * Math.sin(this.t * 3);
        I.fan(c.x, c.y, c.face, FACE.half, FACE.reach, VIOLET, 0.75 * w * clamp(c.age), 0.34, 0);
        for (let i = 0; i < 4; i++) {
          // the wind goes in
          const r = FACE.reach * (1 - ((this.t * 0.28 + i / 4) % 1));
          I.ring(c.x, c.y, r, 0.006, VIOLET, 0.5 * clamp(r * 3) * clamp((FACE.reach - r) * 5), FACE.half, c.face);
        }
      }
      this._tally(I, b.left || 0);
      for (const c of b.contacts) this._lane(I, b, c);
      this._work(I, b);
      this._aims(I, b);
      for (const s of b.shots) this._shot(I, s);
      if (this.picked) this._ringOf(I, this.picked, MINT, 0.9);
      if (this.hover && this.hover !== this.picked) this._ringOf(I, this.hover, CHALK, 0.55);
      if (this.hint) this._ringOf(I, this.hint, MINT, 0.5 + 0.5 * Math.sin(this.t * 6));
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.t += dt / s.sec;
      if (s.t >= 1) {
        this.sparks.splice(i, 1);
        continue;
      }
      const a = 1 - s.t;
      I.glow(s.x, s.y, s.r * (0.7 + s.t * 0.6), s.c, a * a * 1.5);
      if (s.r > 0.12) I.ring(s.x, s.y, s.r * (0.25 + s.t * 0.75), 0.008, s.c, a);
    }
    I.end();
  }
  /** How many are still to come: chalk strokes along the edge nearest you, in fives. Rubbed out one by one. */
  _tally(I, n) {
    this.count = damp(this.count ?? n, n, 9, this.step);
    const most = Math.min(45, Math.ceil(this.count - 0.02));
    for (let i = 0; i < most; i++) {
      const a = Math.PI + 0.62 - (i + Math.floor(i / 5) * 0.8) * 0.0262;
      const x = -Math.sin(a);
      const y = Math.cos(a);
      I.line(x * 0.945, y * 0.945, x * 1.0, y * 1.0, 0.0085, CHALK, i === most - 1 ? clamp(this.count - i) : 0.9, 0, 0, 0, 0.5, 0.75);
    }
  }
  _arc(I, b, q, k) {
    const busy = q.target && q.rate > 0.02;
    const me = this.picked === q || this.hover === q || this.hint === q;
    const blind = Math.max(b.closed(q.side), q.faced ? 1 : 0, q.lamps ? 0 : 1);
    const c = blind > 0.5 ? CHALK : AMBER;
    const a = (me ? 1 : busy ? 0.6 : 0.36) * k * (q.lamps ? 1 : 0.4);
    I.fan(q.at.x, q.at.y, q.dir + b.turn.now, q.half, q.reach, c, a, me ? 0.42 : busy ? 0.3 : 0.2, blind * 0.9);
    if (this.kick[q.i] > 0.15) {
      const x = q.at.x - Math.sin(q.aim) * 0.1;
      const y = q.at.y + Math.cos(q.aim) * 0.1;
      I.glow(x, y, 0.075, GOLD, this.kick[q.i] * 1.7);
    }
  }
  /** The way a counter still has to go, in chalk, and a mark where it means to end up. */
  _lane(I, b, c) {
    const tint = TINT[c.kind];
    const r = SIZE[c.kind] * this.scale;
    const T = c.goal.at;
    if (c.state === 'latched') {
      const w = 0.5 + 0.5 * Math.sin(this.t * 5);
      I.ring(c.x, c.y, r * 1.12, 0.007, tint, 0.55 + 0.45 * w);
      I.glow(c.x, c.y, r * 2.1, tint, 0.35 + 0.3 * w);
      return;
    }
    if (c.kind === 'big') {
      if (c.state === 'open') {
        // what is left of it
        I.ring(c.x, c.y, 0.19, 0.012, CHALK, 0.25);
        I.ring(c.x, c.y, 0.19, 0.014, GOLD, 1, Math.PI * clamp(c.hp / (c.each * c.max)), 0);
      }
      I.glow(c.x, c.y, 0.34, VIOLET, 0.5);
    } else I.glow(c.x, c.y, r * 1.9, tint, 0.34 + (c.hurt > 0 ? 0.5 : 0));
    // dashes along what is left of the lane
    const dx = T.x - c.ex;
    const dy = T.y - c.ey;
    const l = Math.hypot(dx, dy) || 1;
    const bx = c.ex + dx * 0.5 - (dy / l) * c.bow * 2;
    const by = c.ey + dy * 0.5 + (dx / l) * c.bow * 2;
    let x0 = c.x;
    let y0 = c.y;
    const N = 7;
    const run = -this.t * 0.03;
    const fade = c.goal.type === 'round' ? 0.4 : 0.85;
    let gone = 0;
    for (let i = 1; i <= N; i++) {
      const s = c.s + ((1 - c.s) * i) / N;
      const a = 1 - s;
      const x = a * a * c.ex + 2 * a * s * bx + s * s * T.x;
      const y = a * a * c.ey + 2 * a * s * by + s * s * T.y;
      if (Math.hypot(x - c.x, y - c.y) > r * 0.9) I.line(x0, y0, x, y, 0.0085, tint, fade, 0.034, 0.56, run - gone, 0.25, 0.4);
      gone -= Math.hypot(x - x0, y - y0);
      x0 = x;
      y0 = y;
    }
    if (c.goal.type !== 'stand' && c.goal.type !== 'round') {
      // it will get there: the mark closes as it comes
      const left = ((1 - c.s) * c.len) / c.speed;
      const soon = clamp(1 - left / 12);
      const beat = soon > 0 ? 0.6 + 0.4 * Math.sin(this.t * (4 + soon * 10)) : 0.5;
      I.ring(T.x, T.y, 0.05 + 0.05 * (1 - soon), 0.0075, tint, (0.35 + 0.65 * soon) * beat);
    }
  }
  _aims(I, b) {
    for (const q of b.batteries) {
      const c = q.target;
      if (!c || q.rate < 0.02 || c.state === 'gone') continue;
      const cross = b.guns(c) > 1;
      const x0 = q.at.x - Math.sin(q.aim) * 0.1;
      const y0 = q.at.y + Math.cos(q.aim) * 0.1;
      const r = SIZE[c.kind] * this.scale;
      const l = Math.hypot(c.x - x0, c.y - y0) || 1;
      const x1 = c.x - ((c.x - x0) / l) * r * 0.9;
      const y1 = c.y - ((c.y - y0) / l) * r * 0.9;
      I.line(x0, y0, x1, y1, cross ? 0.0065 : 0.004, cross ? GOLD : AMBER, cross ? 0.8 : 0.42);
    }
    for (const c of b.contacts) {
      if (c.state !== 'lane' && c.state !== 'open') continue;
      const r = (c.kind === 'big' ? 0.215 : SIZE[c.kind] * this.scale * 1.12) + 0.004;
      const n = b.guns(c);
      if (n > 1) {
        // crossfire: a bright double ring that turns
        I.ring(c.x, c.y, r, 0.008, GOLD, 1);
        for (let i = 0; i < 4; i++) I.ring(c.x, c.y, r + 0.016, 0.012, GOLD, 0.9, 0.22, this.t * 1.4 + (i * Math.PI) / 2);
      } else if (c === b.focus || b.batteries.some((q) => q.order === c)) I.ring(c.x, c.y, r, 0.006, CHALK, 0.8, 4, 0, 0.5, 0.6);
    }
  }
  _shot(I, s) {
    const c = s.c;
    const f = clamp(1 - s.t / 0.32);
    const x0 = s.b.at.x - Math.sin(s.b.aim) * 0.1;
    const y0 = s.b.at.y + Math.cos(s.b.aim) * 0.1;
    const g = Math.max(0, f - 0.34);
    I.line(lerp(x0, c.x, g), lerp(y0, c.y, g), lerp(x0, c.x, f), lerp(y0, c.y, f), 0.013, GOLD, 1.5);
    I.glow(lerp(x0, c.x, f), lerp(y0, c.y, f), 0.032, GOLD, 1.4);
  }
  /** Who is being mended, and how far they have got. */
  _work(I, b) {
    const m = b.mending;
    if (!m || (!b.wind[2] && !b.work)) return;
    const on = b.wind[2] > 0;
    I.ring(m.at.x, m.at.y, 0.092, 0.006, MINT, on ? 0.35 : 0.2);
    I.ring(m.at.x, m.at.y, 0.092, 0.014, MINT, on ? 1 : 0.4, Math.PI * clamp(b.work), 0);
    if (on) I.glow(m.at.x, m.at.y, 0.15, MINT, 0.25 + 0.1 * Math.sin(this.t * 7));
  }
  _ringOf(I, q, c, a) {
    const r = q.type === 'contact' ? (q.kind === 'big' ? 0.24 : SIZE[q.kind] * this.scale * 1.3) : q.type === 'battery' ? 0.082 : 0.12;
    I.ring((q.at || q).x, (q.at || q).y, r, 0.008, c, a);
    I.ring((q.at || q).x, (q.at || q).y, r + 0.013, 0.003, c, a * 0.6);
  }

  // ---- flags: they face you, so they are set just before the picture ----------------------------------------------------------
  draw(cam) {
    const px = innerHeight / (2 * Math.tan((cam.fov * Math.PI) / 360) * cam.position.distanceTo(this.root.position));
    const w = clamp(clamp(innerWidth * 0.072, 66, 110) / px, 0.2, 0.5) * 0.5;
    // the camera's right and up, in the table's own frame
    q4.copy(this.root.quaternion).invert().multiply(cam.quaternion);
    _a.set(1, 0, 0).applyQuaternion(q4);
    _b.set(0, 1, 0).applyQuaternion(q4);
    const dt = Math.min(0.1, this.t - (this.drawn ?? this.t));
    this.drawn = this.t;
    let any = 0;
    DISTRICTS.forEach((d, i) => {
      const f = this.flag[i];
      const q = this.b?.districts[i];
      f.hold = Math.max(0, f.hold - dt);
      f.want = f.hold > 0 || q?.tender || this.hover === q || this.hint === q ? 1 : 0;
      if (!this.b || this.quiet) f.want = 0;
      f.up = damp(f.up, f.want, 9, dt);
      // it leans in over the gap between the tines, where there is nothing to cover up
      const at = this.b ? this.b.out(d.x - d.side * 0.03, d.y, _at) : _at;
      const up = f.up * (f.tone ? 0.075 : 0.115);
      if (f.up < 0.03) {
        this.flags.hide(i);
        this.poles.setMatrixAt(i, m4.makeScale(1e-5, 1e-5, 1e-5));
        return;
      }
      any++;
      // two in one row make room for each other
      const pair = clamp((this.flag[(i + 4) % 8].up - 0.2) * 2) * Math.max(0, w * 2 - 0.235);
      const x = at.x + d.side * pair;
      this.poles.setMatrixAt(i, m4.makeScale(1, up + 0.02, 1).setPosition(x, 0, -at.y));
      _c.set(x, up + 0.03, -at.y).addScaledVector(_a, -d.side * w * f.up);
      _d.copy(_a).multiplyScalar(w * f.up);
      _e.copy(_b).multiplyScalar(w * 0.247 * f.up);
      const flap = 0.86 + 0.08 * Math.sin(this.t * 3 + i);
      if (f.tone) this.flags.set(i, _c, _d, _e, this.sheet.at[d.name], 0.85 * flap, 0.26, 0.17);
      else this.flags.set(i, _c, _d, _e, this.sheet.at[d.name], 0.92 * flap, 0.86 * flap, 0.72 * flap);
    });
    this.flags.mesh.visible = this.poles.visible = any > 0;
    if (any) this.flags.flush();
    this.poles.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    this.root.removeFromParent();
    for (const g of this.geos) g.dispose();
    this.root.traverse((o) => o.isInstancedMesh && o.dispose());
    this.ink.dispose();
    this.glass.dispose();
    this.flags.dispose();
    this.mat.dispose();
    this.print.dispose();
    this.map.dispose();
  }
}
const NONE = [];
const _n = { moths: 0, bombers: 0, tender: 0, big: 0 };
const _xy = [0, 0];
const _at = { x: 0, y: 0 };
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _d = new THREE.Vector3();
const _e = new THREE.Vector3();
