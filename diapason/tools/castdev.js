import * as THREE from 'three';
import { LOOKS } from '../src/actors/looks.js';
import { Body } from '../src/actors/body.js';
import { Actor } from '../src/actors/actor.js';

export function dev(G, L) {
  const cast = (window.cast = {
    THREE,
    LOOKS,
    list: [],
    put(look, x, z, yaw = 0, o = {}) {
      const a = new Actor(G, { x, y: 0, z, yaw, ...o });
      a.solid = false;
      a.body = new Body(G, look, { team: a.team, ...o.body });
      if (o.held) a.body.setHeld(o.held);
      L.addActor(a);
      cast.list.push(a);
      return a;
    },
    clear() {
      for (const a of cast.list.splice(0)) L.dropActor(a);
    },
    line(names = Object.keys(LOOKS), z = 0, gap = 1.2, o = {}) {
      return names.map((n, i) => cast.put(n, (i - (names.length - 1) / 2) * gap, z, Math.PI, typeof o === 'function' ? o(n, i) : o));
    },
    /** The same person n times, in step but out of phase, walking to the right (+x). */
    walk(look, n = 8, o = {}) {
      const v = o.v ?? 1.5;
      const period = o.period ?? 1;
      const list = [];
      for (let i = 0; i < n; i++) {
        const a = cast.put(look, -8.5 + i * (o.gap ?? 1.05), o.z ?? 0, o.yaw ?? -Math.PI / 2, o);
        a.walk = v;
        a.run = v;
        a.aiming = !!o.aiming;
        a.crouch = o.crouch || 0;
        list.push(a);
      }
      for (let i = 0; i < n; i++) {
        const a = list[i];
        a.strafe = !!o.strafe;
        a.wantYaw = o.yaw ?? -Math.PI / 2;
        a.goTo({ x: a.pos.x + 40, y: 0, z: a.pos.z }, { direct: true });
        a.path[0].x = 60;
        lab.step(period / n);
      }
      lab.step(o.sec ?? 1.6);
      return list;
    },
  });
}
