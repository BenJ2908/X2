// Looks at everything outside the windows without loading a level. One file, two halves:
// run by node it drives a headless browser; loaded by tools/outside.html it is the page.
//
//   node tools/outside.js --out dir [--tier low] [--size 960x540] then any of these, done in the order given:
//     --view bridge[:{json options}]     open a backdrop
//     --cam name:yaw,pitch,fov[,x,y,z]   photograph it (degrees; position in level metres)
//     --eval "js"                        run code with `lab` in scope
//     --ships a,b,c                      three-angle contact sheet, one picture per call
//     --title                            open the title scene; follow with --shot name
//     --shot name                        photograph whatever is up
//     --resize 390x844
const inNode = typeof window === 'undefined';

if (inNode) await drive();
else await page();

async function drive() {
  const { createRequire } = await import('node:module');
  const { mkdirSync } = await import('node:fs');
  const { serve } = await import('./serve.mjs');
  const { chromium } = createRequire(import.meta.url)('playwright');
  const a = process.argv.slice(2);
  const get = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d);
  const [W, H] = get('size', '960x540').split('x').map(Number);
  const out = get('out', '.');
  mkdirSync(out, { recursive: true });
  const s = await serve();
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: H } });
  let bad = 0;
  p.on('console', (m) => {
    const t = m.text();
    if (m.type() === 'error' || m.type() === 'warning' || t.startsWith('[')) console.log(m.type(), t.slice(0, 1800));
    if (m.type() === 'error') bad++;
  });
  p.on('pageerror', (e) => {
    bad++;
    console.log('PAGEERROR', (e.stack || e.message).slice(0, 1500));
  });
  const shot = async (name) => {
    await p.screenshot({ path: `${out}/${name}.png` });
  };
  try {
    await p.goto(`http://127.0.0.1:${s.port}/tools/outside.html?tier=${get('tier', 'low')}`);
    await p.waitForFunction('window.ready===true', null, { timeout: 60000 });
    for (let i = 0; i < a.length; i++) {
      const v = a[i + 1];
      if (a[i] === '--view') console.log('view', v, JSON.stringify(await p.evaluate((x) => lab.view(x), v)));
      else if (a[i] === '--ships') {
        console.log('ships', v, JSON.stringify(await p.evaluate((x) => lab.ships(x.split(',')), v)));
        await shot('ships-' + v.split(',')[0].replace(/[^\w-]+/g, '-'));
      } else if (a[i] === '--title') console.log('title', JSON.stringify(await p.evaluate(() => lab.title())));
      else if (a[i] === '--shot') {
        await p.evaluate(() => lab.draw());
        await shot(v);
      } else if (a[i] === '--resize') {
        const [w, h] = v.split('x').map(Number);
        await p.setViewportSize({ width: w, height: h });
        await p.evaluate(() => lab.engine.resize());
      } else if (a[i] === '--eval') console.log('eval', JSON.stringify(await p.evaluate(v)));
      else if (a[i] === '--cam') {
        const [n, c] = v.split(':');
        const r = await p.evaluate((x) => lab.look(...x), c.split(',').map(Number));
        await shot(n);
        console.log(n, JSON.stringify(r));
      }
    }
  } catch (e) {
    bad++;
    console.log('FAILED', e.message.slice(0, 1500));
  }
  await b.close();
  s.close();
  process.exit(bad ? 1 : 0);
}

async function page() {
  const THREE = await import('three');
  const { Engine } = await import('../src/core/engine.js');
  const { Emitter } = await import('../src/core/util.js');
  const { makeStudioEnv } = await import('../src/gfx/env.js');
  const q = new URLSearchParams(location.search);
  const engine = new Engine(document.getElementById('c'), q.get('tier') || 'low');
  engine.adaptive = false;
  const G = { engine, events: new Emitter(), settings: {}, time: 0, real: 0, rngSeed: 1 };
  engine.mats.fallbackEnv = makeStudioEnv(engine.renderer, engine.tier.env);
  const gl = engine.renderer.getContext();
  const finish = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  const info = () => {
    const i = engine.renderer.info;
    return { calls: i.render.calls, tris: i.render.triangles, points: i.render.points };
  };
  const lab = (window.lab = {
    THREE,
    G,
    engine,
    bd: null,
    title_: null,
    async view(spec) {
      const cut = spec.indexOf(':');
      const name = cut < 0 ? spec : spec.slice(0, cut);
      const { makeBackdrop } = await import('../src/gfx/backdrop.js');
      this.bd?.dispose?.();
      const t = performance.now();
      this.bd = makeBackdrop(G, { rng: Math.random }, { view: name, ...(cut < 0 ? {} : JSON.parse(spec.slice(cut + 1))) });
      finish();
      const t1 = performance.now();
      engine.backdrop = this.bd;
      engine.resize();
      this.bd.update(1 / 60);
      engine.render();
      finish();
      return { build: Math.round(t1 - t), firstDraw: Math.round(performance.now() - t1), ...info() };
    },
    /** The flying stretch of the Gap, in the level's scene. */
    async gap(o = {}) {
      const { buildGap } = await import('../src/gfx/backdrop.js');
      const t = performance.now();
      this.gap_ = buildGap(G, { ...o, sun: this.bd.sun });
      finish();
      engine.camera.far = 9000;
      engine.camera.near = 0.5;
      engine.camera.updateProjectionMatrix();
      engine.scene.add(this.gap_.group);
      return { build: Math.round(performance.now() - t), boxes: this.gap_.colliders.length };
    },
    /** Sit in the back seat. */
    async cockpit(o = {}) {
      const { makeCockpit } = await import('../src/gfx/ships.js');
      const t = performance.now();
      this.pit?.dispose();
      const c = (this.pit = makeCockpit(G, o));
      engine.vmScene.add(c.root);
      engine.vmVisible = o.off !== true;
      engine.vmCamera.near = 0.03;
      engine.vmCamera.far = 12;
      engine.vmCamera.fov = o.fov || 74;
      engine.vmCamera.updateProjectionMatrix();
      let tris = 0;
      c.root.traverse((m) => (tris += m.geometry ? (m.geometry.index.count / 3) * (m.count || 1) : 0));
      return { build: Math.round(performance.now() - t), tris };
    },
    /** Draw the boxes that can hit you. */
    boxes() {
      const g = new THREE.BoxGeometry(2, 2, 2);
      const m = new THREE.MeshBasicMaterial({ color: 0x40ff90, wireframe: true });
      for (const c of this.gap_.colliders) {
        const b = new THREE.Mesh(g, m);
        b.position.set(...c.c);
        b.scale.set(...c.h);
        engine.scene.add(b);
      }
    },
    /** Hang one piece of the works in open sky, three ways round. */
    async part(name, size = 10, o = {}) {
      const w = await import('../src/gfx/backdrop/works.js');
      const { cityMaterial } = await import('../src/gfx/backdrop/citymat.js');
      const g = w[name](1, o).build();
      const m = cityMaterial(this.bd.u);
      this.bd.scene.children.filter((c) => c.userData.part).forEach((c) => this.bd.scene.remove(c));
      const c = g.boundingSphere.center;
      [0, 1.1, 2.4].forEach((a, i) => {
        const p = new THREE.Group();
        const q = new THREE.Mesh(g, m);
        q.position.copy(c).negate();
        p.add(q);
        p.position.set((i - 1) * size * 1.25, 0, -size * 2.1);
        p.rotation.set(0.35 * (i === 2 ? -1 : 1), a, 0);
        p.userData.part = true;
        this.bd.scene.add(p);
      });
      return { tris: g.index.count / 3 };
    },
    step(sec, dt = 1 / 30) {
      for (let t = 0; t < sec; t += dt) {
        G.time += dt;
        G.real += dt;
        engine.mats.time.value += dt;
        (this.title_ || this.bd)?.update(dt);
        this.gap_?.update(dt);
        this.pit?.update(dt);
      }
    },
    look(yaw, pitch, fov = 74, x = 0, y = 1.7, z = 0) {
      const r = Math.PI / 180;
      engine.camera.position.set(x, y, z);
      engine.camera.rotation.set(pitch * r, yaw * r, 0, 'YXZ');
      engine.setFov(fov);
      this.bd?.update(1 / 60);
      engine.render();
      finish();
      const t = performance.now();
      engine.render();
      finish();
      return { ms: Math.round(performance.now() - t), ...info() };
    },
    draw() {
      if (this.title_) {
        this.title_.drawn = 0;
        this.title_.draw();
      }
      else engine.render();
      finish();
      return info();
    },
    async title() {
      const { TitleScene } = await import('../src/ui/titlescene.js');
      this.bd?.dispose?.();
      this.bd = null;
      engine.backdrop = null;
      const t = performance.now();
      let longest = 0;
      let frames = 0;
      this.title_ = new TitleScene(G);
      while (!this.title_.ready) {
        const a = performance.now();
        this.title_.draw();
        this.title_.update(1 / 60);
        longest = Math.max(longest, performance.now() - a);
        frames++;
        await new Promise((r) => setTimeout(r, 1));
      }
      this.title_.update(1 / 60);
      this.title_.draw();
      finish();
      return { start: Math.round(performance.now() - t), longest: Math.round(longest), frames, ...info() };
    },
    /** Let the title finish itself, then run it on by so many seconds. */
    async titleOn(sec) {
      const T = this.title_;
      const slow = [];
      while (T.steps) {
        const a = performance.now();
        T.turn = true;
        T.update(1 / 60);
        finish();
        if (performance.now() - a > 60) slow.push(Math.round(performance.now() - a));
        await new Promise((r) => setTimeout(r, 0));
      }
      for (let t = 0; t < sec; t += 0.1) {
        engine.mats.time.value += 0.1;
        T.update(0.1);
      }
      T.drawn = 0;
      return { t: +T.t.toFixed(1), slow, boat: T.boat.root.visible };
    },
    async ships(kinds) {
      const { shipSheet } = await import('../src/gfx/ships/sheet.js');
      const t = performance.now();
      this.title_?.dispose();
      this.title_ = null;
      const r = await shipSheet(G, kinds);
      engine.render();
      finish();
      return { ms: Math.round(performance.now() - t), ...r, ...info() };
    },
  });
  window.lab = lab;
  window.ready = true;
}
