// Test level for people: a lit room for line-ups, close-ups, walks, poses and falls.
//   node tools/shot.mjs  … or any page with the lab: window.cast has put, line, walk, fall, clear (see below)
//   node tools/play.mjs --level cast --mod ../../tools/castroom.js   walk among everybody
import * as THREE from 'three';
import { Plan } from '../src/gfx/kit.js';
import { Actor } from '../src/actors/actor.js';
import { Body } from '../src/actors/body.js';
import { LOOKS } from '../src/actors/looks.js';

/** Somebody to look at: an actor with a real body and no plans of its own. */
function put(G, L, look, x, z, yaw = 0, o = {}) {
  const a = new Actor(G, { x, y: 0, z, yaw, ...o });
  a.solid = false;
  a.body = new Body(G, look, { team: a.team, ...o.body });
  if (o.held) a.body.setHeld(o.held);
  if (o.pose) a.body.play(o.pose, { loop: true, hold: true });
  if (o.crouch) a.crouch = o.crouch;
  if (o.aiming) a.aiming = true;
  L.addActor(a);
  return a;
}

/** Test bench for the lab, in window.cast. */
function bench(G, L) {
  const list = [];
  const T = Math.PI;
  const c = {
    THREE,
    LOOKS,
    list,
    put(look, x, z, yaw, o) {
      const a = put(G, L, look, x, z, yaw, o);
      list.push(a);
      return a;
    },
    clear() {
      for (const a of list.splice(0)) L.dropActor(a);
    },
    /** names side by side facing the camera; o: options, or fn(name, i) giving them. */
    line(names = Object.keys(LOOKS), z = 0, gap = 1.2, o = {}, yaw = T) {
      return names.map((n, i) => c.put(n, (i - (names.length - 1) / 2) * gap, z, yaw, typeof o === 'function' ? o(n, i) : o));
    },
    /** The same person n times, walking to the right (+x), each a little later in the stride. */
    walk(look, n = 8, o = {}) {
      const v = o.v ?? 1.5;
      const yaw = o.yaw ?? -T / 2;
      const men = Array.from({ length: n }, (_, i) => c.put(look, -8.5 + i * (o.gap ?? 1.05), o.z ?? 0, yaw, o));
      for (const a of men) {
        a.walk = a.run = v;
        a.strafe = !!o.strafe;
        a.wantYaw = yaw;
        a.goTo({ x: a.pos.x + 40, y: 0, z: a.pos.z }, { direct: true });
        a.path[0].x = 60;
        window.lab.step((o.period ?? 1) / n);
      }
      window.lab.step(o.sec ?? 1.6);
      return men;
    },
    /** The same fall n times over, at the given moments (seconds) after the hit. from: angle it was hit from, 0 = in front. */
    fall(look, kind, times, o = {}) {
      const men = times.map((_, i) => c.put(look, (i - (times.length - 1) / 2) * (o.gap ?? 1.7), o.z ?? 0, o.yaw ?? T, o));
      window.lab.step(0.6);
      const yaw = (o.yaw ?? T) + (o.from ?? 0);
      const hit = { dir: { x: Math.sin(yaw), y: 0, z: Math.cos(yaw) }, push: o.push ?? 1.5, part: o.part || 'body', fall: kind, kind: o.kind };
      const last = Math.max(...times);
      const wait = times.map((t) => last - t);
      for (let t = 0; t < last - 1e-3; t += 1 / 30) {
        men.forEach((a, i) => !a.down && t >= wait[i] - 1e-3 && a.fall(hit));
        window.lab.step(1 / 30);
      }
      men.forEach((a) => !a.down && a.fall(hit));
      return men;
    },
  };
  window.cast = c;
}

export default {
  id: 'cast',
  title: 'Cast room',
  ambient: [0.05, 0.047, 0.043],
  build(b, L) {
    const p = new Plan(b, L);
    p.room('cast', { x: [-10, 10], z: [-7, 7], h: 4.4, style: 'service' });
    p.window('cast', 'e', { at: 0, w: 5, h: 2.6, y0: 1, light: { color: 0xffd0a0, power: 16 } });
    p.build();
    L.mark('start', 0, 0, 5, 0);
  },
  lab(G, L) {
    bench(G, L);
  },
  /** To walk about in: the whole company along the walls, and then some of them in earnest. */
  setup(S, L) {
    const names = Object.keys(LOOKS);
    names.forEach((n, i) => put(S.G, L, n, (i - (names.length - 1) / 2) * 0.95, -5.8, Math.PI, { pose: i % 3 === 1 ? 'talk' : null }));
  },
  beats: [
    {
      id: 'company',
      at: 'start',
      async run(S) {
        S.objective('Say hello to everybody');
        // one line each, to see the photographs beside the subtitles
        await S.talk([
          ['dunnock', 'Morning.'],
          ['forty', 'Morning.'],
          ['pell', 'You two look like you want soup.'],
          ['fipple', '[a hopeful whistle]'],
          ['quiet', 'We would like some soup. If there is any.'],
        ]);
        S.done();
      },
    },
    {
      id: 'brawl',
      at: 'start',
      async run(S) {
        S.issue('key');
        S.issue('carbine');
        const trio = (kinds) => kinds.map((k, i) => [k, { x: -6 + i * 6, y: 0, z: -3.5, yaw: Math.PI }, { team: 'quiet' }]);
        S.spawn('one', trio(['verger', 'officer', 'timpanist']));
        await S.clear('one', { text: 'The Vergers' });
        S.spawn('two', trio(['hush', 'stopper', 'muffler']));
        await S.clear('two', { text: 'The Quiet' });
        S.end({ next: 'title' });
      },
    },
  ],
};
