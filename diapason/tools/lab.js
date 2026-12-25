// Dev harness: load one level definition, look at it from given cameras. Driven by tools/shot.mjs.
import * as THREE from 'three';
import { Engine } from '../src/core/engine.js';
import { Level } from '../src/world/level.js';
import { Emitter } from '../src/core/util.js';
import { makeStudioEnv } from '../src/gfx/env.js';
import { hangDoors } from '../src/world/doors.js';
import './kept.js';

const q = new URLSearchParams(location.search),
  log = (...a) => console.log('[lab]', ...a);
await Promise.all([document.fonts.load('40px Federo'), document.fonts.load('600 20px "Sofia Sans Semi Condensed"')]);
const engine = new Engine(document.getElementById('c'), q.get('tier') || 'medium');
engine.adaptive = false;
const G = { engine, events: new Emitter(), settings: {}, rngSeed: 1 };
engine.mats.fallbackEnv = makeStudioEnv(engine.renderer, engine.tier.env);
const mod = await import(q.get('mod') || '../tools/testroom.js'),
  def = mod.default,
  L = new Level(G, def);
G.level = L;
engine.scene = L.scene;
const t0 = performance.now();
await L.load((p, s) => {
  window.__p = [p, s];
});
log(
  'loaded',
  Math.round(performance.now() - t0) + 'ms',
  'bake',
  Math.round(L.bakeMs),
  JSON.stringify(L.stats),
  'nav',
  L.nav?.nodes.length,
  'cover',
  L.nav?.cover.length,
);
hangDoors(L);
if (L.backdrop) engine.backdrop = L.backdrop;
await def.lab?.(G, L); // a test level may hang moving things here
window.lab = {
  /** Let time pass without drawing. */
  step(sec, dt = 1 / 30) {
    for (let t = 0; t < sec; t += dt) {
      G.time = (G.time || 0) + dt;
      L.update(dt);
      G.fx?.update?.(dt);
    }
  },
  G,
  L,
  engine,
  THREE,
  view(x, y, z, yaw, pitch, fov) {
    engine.camera.position.set(x, y, z);
    engine.camera.rotation.set(pitch || 0, yaw || 0, 0, 'YXZ');
    engine.setFov(fov || 74);
    L.update(0.016);
    L.cull(engine.camera);
    engine.mats.time.value += 0.4;
    engine.render();
    return { calls: engine.renderer.info.render.calls, tris: engine.renderer.info.render.triangles };
  },
  alert(a) {
    L.setAlert(a);
    for (let i = 0; i < 40; i++) L.update(0.05);
  },
};
window.ready = true;
