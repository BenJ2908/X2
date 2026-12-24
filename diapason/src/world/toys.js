// Controls that move under the player's hand: wheels, levers, stop knobs, push buttons, gauges, lamps.
//
// Every toy is mounted on a panel: `at` is the point on the panel, +z points out at the person using it, y is up.
// Turn it with `ry` (and `rx` to lay it on a desk). All of them light themselves and add their own Use prompt.
import * as THREE from 'three';
import { ModelBuilder } from '../gfx/builder.js';
import { clamp, damp, Spring, TAU } from '../core/util.js';
import { addUse } from './script.js';

const shapes = new Map();
/** Geometry shared by every copy of a part. */
function shape(key, build) {
  let g = shapes.get(key);
  if (!g) {
    const b = new ModelBuilder();
    build(b);
    shapes.set(key, (g = b.geometry()));
  }
  return g;
}

/** Small printed face: cream enamel with ink lettering. */
function printed(text, { w = 256, h = 256, ink = '#231d17', paper = '#f3ead6', font = 'Federo', round = false } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = paper;
  x.fillRect(0, 0, w, h);
  x.fillStyle = ink;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const lines = String(text).split('\n');
  const fit = round ? 0.74 : 0.88;
  let size = (h * 0.8) / Math.max(1, lines.length * 1.1);
  x.font = `${size}px ${font}`;
  const widest = Math.max(...lines.map((l) => x.measureText(l).width));
  size *= Math.min(1, (w * fit) / widest, round ? 0.62 : 1);
  x.font = `${size}px ${font}`;
  x.strokeStyle = ink;
  x.lineWidth = size * 0.045; // the face is a light one; thicken it so it still reads from two metres
  lines.forEach((l, i) => {
    const y = h / 2 + (i - (lines.length - 1) / 2) * size * 1.08 + size * 0.04;
    x.fillText(l, w / 2, y);
    x.strokeText(l, w / 2, y);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Shared behaviour: a lit group on a panel with moving parts. */
export class Toy {
  constructor(L, o) {
    this.L = L;
    this.G = L.G;
    this.o = o;
    const mats = L.G.engine.mats;
    this.u = mats.actorUniforms();
    this.mat = mats.actor(this.u, { weave: false });
    this.root = new THREE.Group();
    this.root.position.fromArray(o.at);
    this.root.rotation.set(o.rx || 0, o.ry || 0, 0, 'YXZ');
    this.root.scale.setScalar(o.s || 1);
    this.root.updateMatrixWorld(true);
    this.front = this.point(0, 0, 0.12);
    this.relight = Math.random() * 0.2;
    this.L.light(this.u, this.front.x, this.front.y, this.front.z);
    L.add(this);
  }
  /** A point in the toy's own frame, in world space. */
  point(x, y, z) {
    return new THREE.Vector3(x, y, z).applyMatrix4(this.root.matrixWorld);
  }
  part(key, build, parent = this.root) {
    const m = new THREE.Mesh(shape(key, build), this.mat);
    parent.add(m);
    return m;
  }
  /** Printed face on a disc or plate, d metres out from the panel. */
  face(text, { r, w, h, d = 0.02, parent = this.root, ...style }) {
    const round = !!r;
    const t = printed(text, { ...style, round, w: 256, h: round ? 256 : Math.round((256 * h) / w) });
    this.mapped ||= [];
    const m = this.G.engine.mats.actor(this.u, { weave: false });
    m.map = t;
    const key = round ? `disc ${r}` : `plate ${w} ${h}`;
    const g = shape(key, (b) => {
      if (round) disc(b, r);
      else b.quad('enamel', { p: [[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]], uv01: [0, 0, 1, 1], nu: 1, nv: 1 }); // prettier-ignore
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.z = d;
    parent.add(mesh);
    this.mapped.push(m);
    return mesh;
  }
  prompt(o, at = [0, 0, 0.1]) {
    this.worked = 0; // how many times it has been used, for S.work()
    const fn = (u) => {
      this.worked++;
      o.fn?.(u);
    };
    this.use = addUse(this.L, { pos: this.point(...at), ...o, fn });
    return this.use;
  }
  sound(name, o) {
    this.G.audio?.at?.(name, this.front, o);
  }
  update(dt) {
    this.relight -= dt;
    if (this.relight <= 0) {
      this.relight = 0.12;
      this.L.light(this.u, this.front.x, this.front.y, this.front.z);
    }
    this.animate?.(dt);
  }
  dispose() {
    this.use?.remove();
    this.mat.dispose();
    for (const m of this.mapped || []) {
      m.map.dispose();
      m.dispose();
    }
  }
}

/** Flat disc facing +z with a square 0..1 texture frame. */
function disc(b, r, n = 32, tint = 0xffffff) {
  const pos = [0, 0, 0];
  const nor = [0, 0, 1];
  const uv = [0.5, 0.5];
  const idx = [];
  for (let i = 0; i <= n; i++) {
    const a = (TAU * i) / n;
    pos.push(Math.cos(a) * r, Math.sin(a) * r, 0);
    nor.push(0, 0, 1);
    uv.push(0.5 + Math.cos(a) / 2, 0.5 + Math.sin(a) / 2);
    if (i) idx.push(0, i, i + 1);
  }
  b.mesh('enamel', { pos, nor, uv, idx, rawUV: true, tint });
}

const flange = (b, r, d) => {
  b.at({ rx: Math.PI / 2 }, () => {
    b.lathe('iron', { tint: 'soot', profile: [[r * 1.5, 0], [r * 1.5, 0.012], [r * 1.35, 0.022], [r * 0.7, 0.026], [r * 0.5, d]], seg: 20 }); // prettier-ignore
    for (let i = 0; i < 6; i++) {
      const a = (TAU * i) / 6;
      b.cyl('brass', { at: [Math.cos(a) * r * 1.18, 0.018, Math.sin(a) * r * 1.18], r: 0.007, h: 0.008, seg: 6 });
    }
  });
};

/**
 * Hand wheel. Hold Use to wind it.
 * o: { r (0.3), spokes (5), tint, turns (3), hold (4 s), keep (true: stays where you leave it), label, back (reverse direction),
 *      onTurn(k), onDone(wheel), locked, when, sound:'crank' }
 * wheel.k is how far it has been wound, 0..1. wheel.reset() lets it be wound again.
 */
export class Wheel extends Toy {
  constructor(L, o) {
    super(L, o);
    const r = o.r || 0.3;
    const n = o.spokes || 5;
    const tint = o.tint || 'oxide';
    this.part('wheel stand', (b) => {
      flange(b, 0.075, 0.1);
      b.at({ rx: Math.PI / 2 }, () => b.cyl('steel', { r: 0.024, h: 0.17, seg: 14 }));
    });
    this.spin = new THREE.Group();
    this.spin.position.z = 0.15;
    this.root.add(this.spin);
    this.part(
      `wheel ${r} ${n} ${tint}`,
      (b) => {
        b.at({ rx: Math.PI / 2 }, () => {
          b.torus('enamel', { R: r, r: 0.021, tint, seg: 40, tubeSeg: 10 });
          b.lathe('iron', { tint: 'soot', profile: [[0, -0.035], [0.05, -0.035], [0.056, -0.028], [0.056, 0.012], [0.04, 0.026], [0.026, 0.03], [0.026, 0.045], [0, 0.047]], seg: 18 }); // prettier-ignore
          b.cyl('brass', { at: [0, 0.044, 0], r: 0.018, h: 0.014, seg: 6 });
        });
        for (let i = 0; i < n; i++) {
          const a = (TAU * i) / n;
          const c = Math.cos(a);
          const s = Math.sin(a);
          const bow = 0.35;
          const mid = [Math.cos(a + bow) * r * 0.55, Math.sin(a + bow) * r * 0.55, 0.004];
          b.tube('enamel', { r: 0.0125, tint, radial: 8, bend: r * 0.3, path: [[c * 0.045, s * 0.045, 0], mid, [Math.cos(a + 0.2) * r, Math.sin(a + 0.2) * r, 0]] }); // prettier-ignore
        }
        b.at({ x: Math.cos(0.2) * r, y: Math.sin(0.2) * r, z: 0.02, rx: Math.PI / 2 }, () => {
          b.lathe('walnut', { profile: [[0.009, 0], [0.013, 0.006], [0.021, 0.03], [0.019, 0.07], [0.013, 0.088], [0, 0.092]], seg: 12 }); // prettier-ignore
        });
      },
      this.spin,
    );
    this.k = 0;
    this.shown = 0;
    this.notch = 0;
    this.lean = new Spring(140, 9);
    const hold = o.hold || 4;
    this.prompt(
      {
        label: o.label || 'Turn the wheel',
        hold,
        keep: o.keep !== false,
        when: o.when,
        locked: o.locked,
        reach: o.reach || 2.2,
        onHold: (k, dt) => {
          this.held = 0.1;
          this.k = k;
          o.onTurn?.(k, dt);
        },
        fn: () => {
          this.k = 1;
          this.done = true;
          this.use.off = true;
          this.sound('valve');
          this.lean.kick(o.back ? 3 : -3);
          o.onDone?.(this);
        },
      },
      [0, 0, 0.2],
    );
  }
  reset(k = 0) {
    this.k = k;
    this.done = false;
    this.use.off = false;
    this.use.prog = k * (this.use.hold || 1);
  }
  animate(dt) {
    const o = this.o;
    this.held = (this.held || 0) - dt;
    if (this.held <= 0 && o.keep === false && !this.done && this.k > 0) {
      this.k = Math.max(0, this.k - (dt * 3) / this.use.hold);
      o.onTurn?.(this.k, dt);
    }
    this.shown = damp(this.shown, this.k, 14, dt);
    const turns = o.turns || 3;
    const step = Math.floor(this.k * turns * 6);
    if (step !== this.notch) {
      this.notch = step;
      if (this.held > 0) this.sound(o.sound || 'crank', { rate: 0.9 + this.k * 0.25, vol: 0.7 });
    }
    this.spin.rotation.z = (o.back ? 1 : -1) * this.shown * turns * TAU + this.lean.step(dt) * 0.2;
  }
}

/**
 * Lever on a quadrant. o: { label, on (false), tint, once, onThrow(on), locked, when, sound:'lever' }
 * lever.on is where it stands; lever.set(on) moves it without calling onThrow.
 */
export class Lever extends Toy {
  constructor(L, o) {
    super(L, o);
    this.on = !!o.on;
    this.part('lever base', (b) => {
      b.box('iron', { at: [0, -0.16, 0.012], size: [0.12, 0.32, 0.024], tint: 'soot', bevel: 0.006 });
      const arc = [];
      for (let i = 0; i <= 12; i++) {
        const a = -0.95 + (1.9 * i) / 12;
        arc.push([Math.cos(a) * 0.17, Math.sin(a) * 0.17]);
      }
      const inner = arc.map(([x, y]) => [x * 0.86, y * 0.86]).reverse();
      for (const x of [-0.026, 0.018]) {
        b.at({ x, y: 0, z: 0.02, ry: -Math.PI / 2 }, () => b.extrude('brass', { shape: [...arc, ...inner], d: 0.008, bevel: 0.0015 }));
        for (const s of [-1, 1]) b.box('brass', { at: [x + 0.004, s * 0.128 - 0.01, 0.065], size: [0.008, 0.02, 0.09], bevel: 0.002 });
      }
      for (let i = 0; i <= 8; i++) {
        const a = -0.8 + (1.6 * i) / 8; // engraved steps along the quadrant
        b.at({ x: 0.027, y: Math.sin(a) * 0.158, z: 0.02 + Math.cos(a) * 0.158, rx: -a }, () => b.box('enamel', { size: [0.0012, 0.0022, 0.016], tint: 'ink', bevel: 0 })); // prettier-ignore
      }
      b.at({ x: 0, y: 0, z: 0.055, rz: Math.PI / 2 }, () => b.cyl('steel', { at: [0, -0.05, 0], r: 0.02, h: 0.1, seg: 14 }));
      for (const y of [-0.13, 0.13])
        for (const x of [-0.045, 0.045]) b.at({ x, y, z: 0.022, rx: Math.PI / 2 }, () => b.cyl('brass', { r: 0.008, h: 0.008, seg: 6 }));
    });
    this.arm = new THREE.Group();
    this.arm.position.z = 0.055;
    this.root.add(this.arm);
    const tint = o.tint || 'oxblood';
    this.part(
      `lever arm ${tint}`,
      (b) => {
        b.at({ rx: Math.PI / 2 }, () => {
          b.lathe('steel', { profile: [[0.014, 0], [0.012, 0.18], [0.011, 0.27]], seg: 12 }); // prettier-ignore
          b.lathe('leather', { tint, profile: [[0.012, 0.262], [0.021, 0.27], [0.024, 0.31], [0.022, 0.36], [0.026, 0.395], [0.016, 0.412], [0, 0.414]], seg: 16 }); // prettier-ignore
          b.torus('brass', { at: [0, 0.264, 0], R: 0.018, r: 0.006, seg: 16, tubeSeg: 8 });
        });
        b.tube('brass', { r: 0.005, radial: 6, path: [[0, 0.02, 0.17], [0, 0.03, 0.27], [0, 0.036, 0.36]] }); // prettier-ignore
      },
      this.arm,
    );
    this.tilt = new Spring(210, 17, this.on ? -0.72 : 0.72);
    this.prompt({
      label: o.label || 'Pull the lever',
      when: o.when,
      locked: o.locked,
      reach: o.reach || 2.1,
      fn: () => {
        this.set(!this.on);
        this.sound(o.sound || 'lever');
        if (o.once) this.use.off = true;
        o.onThrow?.(this.on, this);
      },
    });
  }
  set(on) {
    this.on = on;
    this.tilt.target = on ? -0.72 : 0.72;
  }
  animate(dt) {
    this.arm.rotation.x = -this.tilt.step(dt);
  }
}

/**
 * Organ stop: an ivory-faced knob on a walnut shank. o: { text, label, out (false), once, onPull(out), locked, when }
 * stop.set(out) moves it quietly.
 */
export class Stop extends Toy {
  constructor(L, o) {
    super(L, o);
    this.out = !!o.out;
    this.part('stop collar', (b) => {
      b.at({ rx: Math.PI / 2 }, () => b.lathe('brass', { profile: [[0.034, 0], [0.034, 0.004], [0.026, 0.01], [0.0175, 0.01]], seg: 20 })); // prettier-ignore
    });
    this.knob = new THREE.Group();
    this.root.add(this.knob);
    this.part(
      'stop knob',
      (b) => {
        b.at({ rx: Math.PI / 2 }, () => {
          b.lathe('walnut', { profile: [[0.016, -0.09], [0.016, 0.012], [0.019, 0.02], [0.035, 0.034], [0.04, 0.044], [0.04, 0.052], [0.037, 0.056], [0.031, 0.057]], seg: 24 }); // prettier-ignore
        });
      },
      this.knob,
    );
    this.face(o.text || '', { r: 0.0315, d: 0.0568, parent: this.knob, ink: o.ink || '#231d17' });
    this.slide = new Spring(320, 21, this.out ? 1 : 0);
    this.prompt({
      label: o.label || ((o.text && `Pull ${String(o.text).replace(/\n/g, ' ')}`) || 'Pull the stop'),
      when: o.when,
      locked: o.locked,
      reach: o.reach || 1.9,
      cone: o.cone ?? 0.93,
      fn: () => {
        this.set(!this.out);
        this.sound('stop', { rate: this.out ? 1.06 : 0.94 });
        if (o.once) this.use.off = true;
        o.onPull?.(this.out, this);
      },
    });
  }
  set(out) {
    this.out = out;
    this.slide.target = out ? 1 : 0;
  }
  animate(dt) {
    this.knob.position.z = this.slide.step(dt) * 0.07;
  }
}

/** Mushroom push button. o: { tint, label, lit, onPress(button), once, locked, when } button.lit glows. */
export class Button extends Toy {
  constructor(L, o) {
    super(L, o);
    const tint = o.tint || 'coral';
    this.part('button collar', (b) => {
      b.at({ rx: Math.PI / 2 }, () => b.lathe('brass', { profile: [[0.062, 0], [0.062, 0.008], [0.052, 0.018], [0.04, 0.02], [0.036, 0.012]], seg: 24 })); // prettier-ignore
    });
    this.cap = new THREE.Group();
    this.root.add(this.cap);
    this.part(
      `button cap ${tint}`,
      (b) =>
        b.at({ rx: Math.PI / 2 }, () =>
          b.lathe('glowing', { tint, power: 1, profile: [[0.02, 0], [0.02, 0.022], [0.035, 0.026], [0.037, 0.033], [0.028, 0.044], [0.012, 0.049], [0, 0.05]], seg: 22 }), // prettier-ignore
        ),
      this.cap,
    );
    this.lit = o.lit ?? true;
    this.push = new Spring(420, 26);
    this.prompt({
      label: o.label || 'Press',
      when: o.when,
      locked: o.locked,
      reach: o.reach || 2,
      fn: () => {
        this.push.kick(-16);
        this.sound(o.sound || 'switch');
        if (o.once) this.use.off = true;
        o.onPress?.(this);
      },
    });
  }
  animate(dt) {
    this.cap.position.z = clamp(this.push.step(dt), -1, 0.2) * 0.022;
    this.u.uGlow.value = damp(this.u.uGlow.value, this.lit ? 1.6 : 0.12, 10, dt);
  }
}

/** Round pressure gauge with a real needle. o: { r (0.12), text, value 0..1, red (0.8: where the red band starts) } gauge.value = 0..1 */
export class Gauge extends Toy {
  constructor(L, o) {
    super(L, o);
    const r = o.r || 0.12;
    const red = o.red ?? 0.8;
    this.part(`gauge ${r} ${red}`, (b) => {
      b.at({ rx: Math.PI / 2 }, () => {
        b.lathe('brass', { profile: [[r * 1.08, 0], [r * 1.12, 0.012], [r * 1.12, 0.03], [r * 1.04, 0.042], [r * 0.97, 0.04], [r * 0.96, 0.024]], seg: 36 }); // prettier-ignore
      });
      b.at({ z: 0.02 }, () => disc(b, r * 0.97, 36, 0xd9ceb4));
      for (let i = 0; i <= 20; i++) {
        const a = needleAngle(i / 20);
        const big = i % 5 === 0;
        const hot = i / 20 >= red;
        b.at({ z: 0.0205, rz: a }, () => b.box('enamel', { at: [0, r * (big ? 0.66 : 0.74), 0], size: [big ? r * 0.035 : r * 0.02, r * (big ? 0.2 : 0.12), 0.002], tint: hot ? 'oxide' : 'ink', bevel: 0 })); // prettier-ignore
      }
    });
    if (o.text) this.face(o.text, { w: r * 0.9, h: r * 0.22, d: 0.0213 }).position.y = -r * 0.42;
    this.needle = new THREE.Group();
    this.needle.position.z = 0.027;
    this.root.add(this.needle);
    this.part(
      `needle ${r}`,
      (b) => {
        b.extrude('enamel', { shape: [[-r * 0.03, -r * 0.2], [r * 0.03, -r * 0.2], [r * 0.008, r * 0.78], [-r * 0.008, r * 0.78]], d: 0.002, tint: 'oxide', bevel: 0 }); // prettier-ignore
        b.at({ rx: Math.PI / 2 }, () => b.cyl('brass', { r: r * 0.075, h: 0.006, seg: 12 }));
      },
      this.needle,
    );
    this.value = o.value || 0;
    this.swing = new Spring(60, 7, this.value);
  }
  animate(dt) {
    this.swing.target = clamp(this.value, -0.02, 1.05);
    this.needle.rotation.z = needleAngle(this.swing.step(dt) + (this.value > 0.02 ? Math.sin(this.L.time * 31) * 0.0025 : 0));
  }
}
const needleAngle = (k) => 2.25 - 4.5 * k;

/** Jewel lamp. o: { tint, r (0.022), on } lamp.on = true|false, lamp.level for in between. */
export class Lamp extends Toy {
  constructor(L, o) {
    super(L, o);
    const r = o.r || 0.022;
    const tint = o.tint || 'mustard';
    this.part(`jewel ${r} ${tint}`, (b) => {
      b.at({ rx: Math.PI / 2 }, () => {
        b.lathe('brass', { profile: [[r * 1.5, 0], [r * 1.5, r * 0.3], [r * 1.15, r * 0.62], [r, r * 0.5]], seg: 18 }); // prettier-ignore
        b.sphere('glowing', { at: [0, -r * 0.35, 0], r, from: 0, power: 3, tint, seg: 16, rings: 6 });
      });
    });
    this.on = !!o.on;
    this.level = null;
    this.u.uGlow.value = 0.05;
  }
  animate(dt) {
    this.u.uGlow.value = damp(this.u.uGlow.value, this.level ?? (this.on ? 2.2 : 0.05), 16, dt);
  }
}
