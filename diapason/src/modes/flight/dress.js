// Near things, because speed is made of them: channel markers, frames to fly through, cables with somebody's washing on.
// All of one stretch goes into one mesh, one set of wires and one set of lamps.
import * as THREE from 'three';
import { K, LAMP, sag } from './leg.js';

const p = new THREE.Vector3();
const h = { yaw: 0, pitch: 0 };

const DO = {
  /** Pairs of floating lamps along both sides of the lane, red to the left and green to the right. */
  bollards(leg, o, every = 130) {
    for (let s = o.s0 + 60; s < o.s0 + o.len - 20; s += every) {
      leg.lane.at(-s, p);
      const w = leg.lane.width(-s);
      const far = 1100;
      leg.F.herds.add('bollardL', { x: p.x - w, y: p.y - 8, z: -s, leg, far, s: 1.15 });
      leg.F.herds.add('bollardR', { x: p.x + w, y: p.y - 8, z: -s, leg, far, s: 1.15 });
      leg.lamp([p.x - w, p.y - 2, -s], LAMP.RED, 9, 1.6);
      leg.lamp([p.x + w, p.y - 2, -s], LAMP.GREEN, 7, 1.6);
    }
  },
  /** Gauge frames: a brass gate the lane goes through. */
  frames(leg, o, every = 420) {
    const g = leg.geo;
    for (let s = o.s0 + every * 0.6; s < o.s0 + o.len - 60; s += every) {
      leg.lane.at(-s, p);
      const w = leg.lane.width(-s) + 14;
      const [x, y, z] = [p.x, p.y, -s];
      const top = w * 0.78;
      g.paint(K.trim, 0, leg.rng(), 0);
      for (const a of [-1, 1]) g.box([x + a * (w + 3), y, z], [6, top * 2 + 12, 7]);
      for (const a of [-1, 1]) g.box([x, y + a * (top + 3), z], [w * 2 + 12, 6, 7]);
      g.paint(K.brass, 0, leg.rng(), 0);
      for (const a of [-1, 1]) for (const b of [-1, 1]) g.box([x + a * (w + 1), y + b * (top + 1), z], [13, 13, 11]);
      leg.passes.push({ x, y, z, r: w * 1.1 });
      // it hangs from the walls, like everything else
      const side = x > 0 ? 1 : -1;
      g.paint(K.dark, 0, leg.rng(), 0);
      for (const b of [-1, 1])
        g.rod([x + side * (w + 5), y + b * top * 0.8, z], [side * (leg.width / 2 + 8), y + b * (top + 26), z], 1.6, { seg: 5, caps: false });
      for (const a of [-1, 1]) leg.box([x + a * (w + 3), y, z], [3, top + 6, 3.5], 'frame');
      for (const a of [-1, 1]) leg.box([x, y + a * (top + 3), z], [w + 6, 3, 3.5], 'frame');
      for (let i = 0; i < 12; i++) {
        const t = -1 + (2 * (i + 0.5)) / 12;
        for (const a of [-1, 1]) leg.lamp([x + t * w, y + a * top, z + 4], i % 3 ? LAMP.CREAM : LAMP.AMBER, 6, 1.7);
      }
    }
  },
  /** Cables across the Gap, near the lane but never in it, with shirts. */
  washing(leg, o, every = 95) {
    const { rng, geo: g } = leg;
    for (let s = o.s0 + 40; s < o.s0 + o.len - 30; s += every * rng.range(0.7, 1.3)) {
      leg.lane.at(-s, p);
      const w = leg.lane.width(-s);
      const over = rng() < 0.62 ? 1 : -1;
      const y = p.y + over * (w * 0.8 + rng.range(8, 46));
      const e = leg.width / 2 + 30;
      const pts = sag([-e, y + rng.range(0, 60) * over, -s], [e, y + rng.range(0, 60) * over, -s + rng.range(-30, 30)], 10, 14);
      leg.wire(pts);
      if (rng() < 0.75) {
        const n = 5 + Math.floor(rng() * 9);
        const at = p.x + rng.range(-50, 50);
        for (let i = 0; i < n; i++) {
          const x = at + (i - n / 2) * 4.4;
          const f = (x + e) / (2 * e);
          const j = Math.min(pts.length - 2, Math.floor(f * (pts.length - 1)));
          const t = f * (pts.length - 1) - j;
          const [a, b] = [pts[j], pts[j + 1]];
          const [yy, zz] = [a[1] + (b[1] - a[1]) * t - 0.4, a[2] + (b[2] - a[2]) * t];
          const [hh, ww, sw] = [rng.range(2.6, 5), rng.range(2, 3.4), rng.range(-0.9, 0.9)];
          g.paint(rng() < 0.5 ? K.felt : K.bone, Math.floor(rng() * 8), rng(), 0);
          g.quad([x, yy - hh, zz + sw], [x + ww, yy - hh, zz + sw * 0.6], [x + ww, yy, zz], [x, yy, zz]);
          g.quad([x + ww, yy - hh, zz + sw * 0.6], [x, yy - hh, zz + sw], [x, yy, zz], [x + ww, yy, zz]);
        }
      }
    }
  },
  /** Hoops on the lane, worth something if you go through them. */
  hoops(leg, o, every = 520) {
    const P = o.inst;
    P.hoops ||= [];
    for (let s = o.s0 + every * 0.5; s < o.s0 + o.len - 40; s += every) {
      leg.lane.at(-s, p);
      leg.lane.heading(-s, h);
      const it = leg.F.herds.add('hoop', { x: p.x, y: p.y, z: -s, yaw: h.yaw, pitch: h.pitch, leg });
      P.hoops.push({ it, done: false });
    }
  },
};

/** o.dress: ['bollards', { washing: 80 }, …] */
export function dress(leg, o) {
  for (const d of o.dress || []) {
    if (typeof d === 'string') DO[d](leg, o);
    else for (const [k, v] of Object.entries(d)) DO[k](leg, o, v);
  }
}
