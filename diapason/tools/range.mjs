// Proves src/actors/weapons.js and pickups.js on the firing range (tools/range.js), in the real game, headless.
//   node tools/range.mjs                       run every rule and say which ones hold
//   node tools/range.mjs --sheet f.png         contact sheet: each gun held, aimed, half way through reloading, firing
//        [--room cellar] [--size 844x390] [--touch] [--guns carbine,reed] [--keep dir] (also every picture at full size)
//   node tools/range.mjs --cost                triangles, draw calls and script time of the hands and each gun
//   node tools/range.mjs --try "js" [--shot f.png]   run something with G, W, P and run(sec, ...buttons) at hand
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const a = process.argv.slice(2);
const has = (k) => a.includes('--' + k);
const get = (k, d) => (has(k) ? a[a.indexOf('--' + k) + 1] : d);
const [W, H] = get('size', '960x540').split('x').map(Number);
const s = await serve();
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: W, height: H }, hasTouch: has('touch'), isMobile: has('touch') });
let bad = 0;
p.on('console', (m) => {
  const t = m.text();
  if (t.includes('GL Driver') || t.includes('KHR_parallel')) return;
  if (m.type() === 'error') bad++;
  if (m.type() === 'error' || m.type() === 'warning' || t.startsWith('[range]')) console.log(m.type(), t.slice(0, 900));
});
p.on('pageerror', (e) => {
  bad++;
  console.log('PAGE ERROR', (e.stack || e.message).slice(0, 1200));
});
await p.addInitScript(() => localStorage.setItem('diapason.v1', JSON.stringify({ settings: { quality: 'low' } })));
await p.goto(`http://127.0.0.1:${s.port}/index.html`);
await p.waitForFunction('window.diapason?.ready===true', null, { timeout: 60000 });
await p.evaluate(async (touch) => {
  const G = window.diapason;
  G.manual = true;
  G.engine.adaptive = false;
  if (touch) G.input.setDevice('touch');
  const { LEVELS } = await import('/src/levels/index.js');
  LEVELS.range = { title: 'range', sub: 'dev', load: () => import('/tools/range.js') };
  await G.goto('range', 'line');
  G.player.god = true;
  /** Hold some buttons for so many seconds of play. */
  window.run = async (sec, ...held) => {
    for (const k of held) G.input.press(k, true, 'test');
    await G.sim(sec, 1 / 60);
    for (const k of held) G.input.press(k, false, 'test');
    await G.sim(1 / 60, 1 / 60);
  };
}, has('touch'));

if (get('sheet')) await sheet();
else if (has('cost')) await cost();
else if (has('try')) {
  const code = `const G = diapason, W = G.weapons, P = G.player, run = window.run; ${get('try')}`;
  const r = await p.evaluate((c) => new (Object.getPrototypeOf(async function () {}).constructor)(c)(), code);
  console.log(typeof r === 'string' ? r : JSON.stringify(r));
  if (has('shot')) await p.evaluate('diapason.draw()');
  if (has('shot')) await p.screenshot({ path: get('shot') });
} else await rules();
await b.close();
s.close();
process.exit(bad ? 1 : 0);

// ---- pictures ------------------------------------------------------------------------------------------
async function sheet() {
  const guns = get('guns', 'key,carbine,shutter,bell,reed,chorus,clapper').split(',');
  const cells = [];
  const keep = get('keep');
  if (keep) mkdirSync(keep, { recursive: true });
  for (const gun of guns)
    for (const what of gun === 'clapper' ? ['Ring', 'cook', 'throw', 'burst'] : ['held', 'aimed', gun === 'key' ? 'inspect' : 'reload', 'fire']) {
      await p.evaluate(
        async ([gun, what, room]) => {
          const G = window.diapason;
          const W = G.weapons;
          const P = G.player;
          for (const k of ['fire', 'aim', 'grenade']) G.input.press(k, false, 'pose');
          G.save.data.difficulty = 0; // so that the clapper draws its line
          W._fresh();
          G.combat.shots.length = 0;
          G.fx.reset();
          P.spawn(G.level.marks.get(room));
          W.holster(false);
          W.grenades = 3;
          W.cur = gun === 'clapper' ? 'carbine' : gun;
          for (const k in W.ammo) W.ammo[k] = { mag: W.def(k).mag, spare: 30 };
          await G.sim(1.1, 1 / 60);
          const T = { carbine: 0.5, shutter: 0.45, bell: 0.8, reed: 0.95, chorus: 0.8 };
          if (what === 'aimed') G.input.press('aim', true, 'pose');
          if (what === 'aimed') await G.sim(0.8, 1 / 60);
          if (what === 'inspect') W.act('inspect');
          if (what === 'inspect') await G.sim(0.5, 1 / 60);
          if (what === 'reload') {
            if (gun === 'chorus') W.heat = 0.9;
            else W.ammo[gun].mag = 1;
            await window.run(1 / 60, 'reload');
            await G.sim(T[gun], 1 / 60);
          }
          if (what === 'fire') {
            G.input.press('fire', true, 'pose');
            const hold = { key: 0.17, carbine: 0.38, reed: 0.72, chorus: 1.6 }[gun] ?? 0;
            await G.sim(hold + 1 / 60, 1 / 60);
            if (gun === 'reed') G.input.press('fire', false, 'pose');
            for (let i = 0; i < 30 && gun !== 'key' && W.vm.flare < 0.6; i++) await G.sim(1 / 60, 1 / 60);
          }
          if (what === 'Ring') {
            await window.run(1 / 60, 'ring');
            await G.sim(0.24, 1 / 60);
          }
          if (['cook', 'throw', 'burst'].includes(what)) {
            G.input.press('grenade', true, 'pose');
            await G.sim(0.5, 1 / 60);
            if (what !== 'cook') G.input.press('grenade', false, 'pose');
            if (what === 'throw') await G.sim(0.16, 1 / 60);
            if (what === 'burst') for (let i = 0; i < 200 && (i < 20 || G.combat.shots.length); i++) await G.sim(1 / 60, 1 / 60);
            if (what === 'burst') await G.sim(0.08, 1 / 60);
          }
          G.draw();
        },
        [gun, what, get('room', 'start')],
      );
      const jpeg = await p.screenshot({ type: 'jpeg', quality: 88 });
      cells.push([`${gun}, ${what}`, jpeg.toString('base64')]);
      if (keep) writeFileSync(`${keep}/${gun}-${what}.jpg`, jpeg);
    }
  const q = await b.newPage({ viewport: { width: 1960, height: 120 } });
  await q.setContent(
    `<style>body{margin:8px;background:#17130f;color:#f3ead6;font:14px/1.2 sans-serif;display:flex;flex-wrap:wrap;gap:6px 8px}` +
      `figure{margin:0;width:479px}img{width:100%;display:block}</style>` +
      cells.map(([t, d]) => `<figure><img src="data:image/jpeg;base64,${d}"><figcaption>${t}</figcaption></figure>`).join(''),
  );
  await q.screenshot({ path: get('sheet'), fullPage: true });
  console.log(`SHEET ${get('sheet')} (${cells.length} pictures)`);
}

// ---- what it costs ---------------------------------------------------------------------------------------
async function cost() {
  const rows = await p.evaluate(async () => {
    const G = window.diapason;
    const W = G.weapons;
    const { renderer, vmScene, vmCamera } = G.engine;
    const out = [];
    const count = (what) => {
      // the hands alone, straight to the screen, so that nothing of the room or the picture finishing is counted
      const auto = renderer.info.autoReset;
      renderer.info.autoReset = false;
      renderer.info.reset();
      renderer.setRenderTarget(null);
      renderer.render(vmScene, vmCamera);
      out.push(`${what}: ${renderer.info.render.calls} calls, ${renderer.info.render.triangles} triangles`);
      renderer.info.autoReset = auto;
    };
    for (const gun of ['key', ...W.list]) {
      W._fresh();
      W.holster(false);
      W.cur = gun;
      await G.sim(1.2, 1 / 60);
      count(`${gun}, held`);
      G.input.press('fire', true, 'cost');
      for (let i = 0; i < 90 && !W.vm.flash.t; i++) await G.sim(1 / 60, 1 / 60);
      G.input.press('fire', false, 'cost');
      count(`${gun}, firing`);
      if (gun === 'key') continue;
      await G.sim(1, 1 / 60);
      await window.run(1 / 60, 'melee');
      await G.sim(0.1, 1 / 60);
      count(`${gun}, striking with the key`);
      await G.sim(1, 1 / 60);
    }
    // script time: every step of ten seconds of ordinary use, with the clock on Weapons.update alone
    const real = W.update.bind(W);
    const ms = [];
    W.update = (dt) => {
      const t = performance.now();
      real(dt);
      ms.push(performance.now() - t);
    };
    for (const gun of W.list) {
      W.select(gun);
      await window.run(1.5, 'fire');
      await window.run(1, 'aim', 'fire');
    }
    delete W.update;
    ms.sort((x, y) => x - y);
    const at = (k) => ms[Math.floor((ms.length - 1) * k)].toFixed(3);
    out.push(`script: ${ms.length} steps, median ${at(0.5)} ms, 95th ${at(0.95)}, worst ${at(1)}`);
    return out;
  });
  console.log(rows.join('\n'));
}

// ---- rules -----------------------------------------------------------------------------------------------
async function rules() {
  const r = await p.evaluate(async () => {
    const G = window.diapason;
    const W = G.weapons;
    const P = G.player;
    const { run } = window;
    const out = [];
    const ok = (what, good, note = '') => out.push([!!good, what, String(note)]);
    const near = (x, y, e) => Math.abs(x - y) <= e;
    const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
    const up = (o = {}) => (G.save.data.up = { carbine: 0, shutter: 0, bell: 0, reed: 0, ring: 0, vest: 0, clapper: 0, ...o });
    const fresh = async (cur = 'carbine') => {
      up();
      W._fresh();
      P.spawn(G.level.marks.get('start'));
      W.restore(null);
      for (const k of ['carbine', 'shutter', 'bell', 'reed', 'chorus']) W.give(k);
      W._fresh();
      W.holster(false);
      W.cur = cur;
      W.last = null;
      await run(1);
    };
    const aimAt = (e) => {
      const c = e.center();
      P.yaw = Math.atan2(P.eye.x - c.x, P.eye.z - c.z);
      P.pitch = Math.atan2(c.y - P.eye.y, Math.hypot(c.x - P.eye.x, c.z - P.eye.z));
    };
    /** Point at somebody and pull the trigger once. The long reed goes off when it is let go. */
    const shoot = async (e, gun) => {
      if (gun === 'reed') {
        G.input.press('fire', true, 'x');
        await run(0.75);
      }
      aimAt(e);
      if (gun !== 'reed') await run(1 / 60, 'fire');
      G.input.press('fire', false, 'x');
      await run(0.8);
    };
    /** Seconds until fn() is true. */
    const until = async (fn, most = 6) => {
      const t = G.time;
      while (!fn() && G.time - t < most) await G.sim(1 / 60, 1 / 60);
      return G.time - t;
    };

    // having things
    W.restore(null);
    ok(
      'restore(null) leaves the pitch key and nothing else',
      same(W.list, ['key']) && W.cur === 'key' && !W.grenades && !W.hasClappers,
      `${W.list} ${W.cur}`,
    );
    ok(
      'has(): key and Ring yes, the rest no',
      W.has('key') && W.has('ring') && !['carbine', 'shutter', 'bell', 'reed', 'chorus', 'clapper'].some((k) => W.has(k)),
    );
    ok(
      'give(gun) hands it over loaded',
      W.give('carbine') === 1 && W.has('carbine') && same(W.ammo.carbine, { mag: 28, spare: 112 }),
      JSON.stringify(W.ammo),
    );
    await run(1.2);
    ok('... and it comes up by itself', W.cur === 'carbine' && W.vm.kind === 'carbine');
    ok(
      'give(gun, n) again adds up to the most it holds',
      W.give('carbine', 20) === 20 && W.give('carbine', 999) === 64 && W.give('carbine', 1) === 0,
      W.ammo.carbine.spare,
    );
    ok('give(clapper) stops at the pouch', W.give('clapper', 2) === 2 && W.give('clapper', 5) === 1 && W.has('clapper'), W.grenades);
    ok('give(nonsense) is refused', W.give('trumpet') === 0);
    W.give('shutter');
    W.give('reed', 7);
    W.ammo.shutter.mag = 2;
    const kit = JSON.parse(JSON.stringify(W.snapshot()));
    W.restore(null);
    W.restore(kit);
    const again = JSON.parse(JSON.stringify(W.snapshot()));
    ok(
      'snapshot, JSON, restore: the same guns, clappers and Ring',
      same(again.list, kit.list) && again.grenades === kit.grenades && again.cur === kit.cur,
      JSON.stringify(again),
    );
    const sum = (k, n) => k.ammo[n].mag + k.ammo[n].spare;
    ok(
      '... and the same number of rounds, with the guns filled',
      ['carbine', 'shutter', 'reed'].every((n) => sum(kit, n) === sum(again, n)) && again.ammo.shutter.mag === 6,
    );
    W.take('shutter');
    ok('take(gun)', !W.has('shutter') && !W.list.includes('shutter'));
    W.take('all');
    ok("take('all') leaves the key", same(W.list, ['key']));

    // changing guns
    await fresh();
    await run(1 / 60, 'w2');
    const t2 = await until(() => W.cur === 'shutter' && W.vm.lift.x > 0.78);
    ok('2 brings up the second gun', W.cur === 'shutter', `${t2.toFixed(2)} s until it can fire`);
    await run(1 / 60, 'prev');
    await run(0.7);
    ok('Q goes back to the one before', W.cur === 'carbine', W.cur);
    await run(1 / 60, 'w1');
    await run(0.7);
    ok('the same number again leaves the key', W.cur === 'key', W.cur);
    await run(1 / 60, 'next');
    await run(0.7);
    ok('next goes round', W.cur !== 'key', W.cur);

    // whatever the hands are in the middle of, changing guns must leave a gun that fires
    const stuck = [];
    const guns = ['carbine', 'shutter', 'bell', 'reed'];
    let worst = 0;
    for (const a of guns)
      for (const what of ['fire', 'reload', 'melee', 'ring', 'grenade'])
        for (const wait of [0.04, 0.14, 0.3, 0.55]) {
          const b = guns[(guns.indexOf(a) + 1) % 3];
          W._fresh();
          W.holster(false);
          W.cur = a;
          W.grenades = 3;
          W.ringer.wait = 0;
          for (const g of guns) W.ammo[g] = { mag: 3, spare: 30 };
          await G.sim(0.7, 1 / 30);
          G.input.press(what, true, 'x');
          await G.sim(wait, 1 / 30);
          G.input.press(what, false, 'x');
          W.select(b);
          const n = W.shots;
          G.input.press('fire', true, 'x');
          const t = await until(() => W.cur === b && W.shots > n, 4);
          G.input.press('fire', false, 'x');
          worst = Math.max(worst, t);
          if (t >= 3) stuck.push(`${a} ${what} ${wait}`);
        }
    ok(
      'changing guns in the middle of anything leaves a gun that fires',
      !stuck.length,
      stuck.join(', ') || `80 ways, slowest ${worst.toFixed(1)} s`,
    );
    // and a minute of somebody sitting on the keyboard
    let seed = 7;
    const rnd = (n) => (seed = (seed * 16807) % 2147483647) % n;
    const keys = ['fire', 'aim', 'reload', 'melee', 'ring', 'grenade', 'next', 'prev', 'w1', 'w2', 'w3', 'w4', 'w5', 'sprint', 'fire', 'fire'];
    for (let round = 0; round < 6; round++) {
      await fresh(guns[round % 4]);
      for (let i = 0; i < 70; i++) {
        const k = keys[rnd(keys.length)];
        G.input.press(k, !!rnd(2), 'mash');
        if (!rnd(9)) W.holster(!!rnd(2));
        for (const g of guns) W.ammo[g].spare = 20;
        W.grenades = 3;
        await G.sim((1 + rnd(8)) / 30, 1 / 30);
      }
      for (const k of keys) G.input.press(k, false, 'mash');
      W.holster(false);
      await G.sim(4, 1 / 30);
      const n = W.shots;
      const calm = !W.doing && !W.next && W.vm.lift.x > 0.9 && P.aiming < 0.01;
      if (W.cur === 'key') W.select('carbine');
      await run(2.4, 'fire');
      ok(`mashing the keys, round ${round + 1}`, calm && (W.shots > n || W.cur === 'chorus'), `${W.cur} ${W.doing} ${W.shots - n} shots`);
    }

    // rounds
    await fresh();
    W.ammo.carbine = { mag: 3, spare: 60 };
    await run(1 / 60, 'reload');
    const tr = await until(() => W.ammo.carbine.mag === 28);
    ok('carbine reload', W.ammo.carbine.mag === 28 && W.ammo.carbine.spare === 35, `${tr.toFixed(2)} s to full`);
    W.ammo.carbine = { mag: 0, spare: 40 };
    await run(2.2);
    ok('empty carbine reloads itself', W.ammo.carbine.mag === 28, JSON.stringify(W.ammo.carbine));
    await fresh('shutter');
    W.ammo.shutter = { mag: 2, spare: 10 };
    await run(1 / 60, 'reload');
    const ts = await until(() => W.ammo.shutter.mag === 6);
    ok('shutter gun loads a shell at a time', W.ammo.shutter.spare === 6, `${ts.toFixed(2)} s for four`);
    await run(0.6);
    W.ammo.shutter = { mag: 2, spare: 10 };
    await run(1 / 60, 'reload');
    await run(0.85);
    const m = W.ammo.shutter.mag;
    const shots = W.shots;
    await run(0.1, 'fire');
    await run(0.2);
    ok('... and can be interrupted by firing', m >= 3 && m < 6 && W.shots > shots, `${m} in, then fired`);
    await fresh('bell');
    W.ammo.bell = { mag: 0, spare: 0 };
    let dry = 0;
    const play = G.audio.play;
    G.audio.play = function (n, o) {
      if (n === 'dry') dry++;
      return play.call(this, n, o);
    };
    await run(0.1, 'fire');
    await run(1);
    delete G.audio.play;
    ok('nothing left: a click, then a gun that works', dry === 1 && W.cur === 'carbine', `${dry} clicks, ${W.cur}`);
    await fresh();
    W.ammo.carbine = { mag: 28, spare: 0 };
    const tt = await until(() => W.ammo.carbine.spare >= 28, 30);
    await run(3);
    ok('the carbine refills itself to one cylinder and no more', W.ammo.carbine.spare === 28, `${tt.toFixed(1)} s`);

    // firing
    for (const [gun, sec, want, slack] of [
      ['carbine', 3, 26, 2],
      ['shutter', 4, 5, 1],
      ['bell', 2.6, 4, 1],
      ['reed', 5, 1, 3],
    ]) {
      // prettier-ignore
      await fresh(gun);
      const n = W.shots;
      await run(sec, 'fire');
      ok(`${gun}: shots in ${sec} s of holding fire`, near(W.shots - n, want, slack), W.shots - n);
    }
    const st = G.save.data.stats;
    for (const gun of ['carbine', 'shutter', 'bell', 'reed']) {
      await fresh(gun);
      const e = G.spawnEnemy('hush', { x: 0, y: 0, z: -9, yaw: Math.PI }, { alert: false });
      await run(0.1);
      const [s0, h0, l0, hp0] = [st.shots, st.hits, W.landed, e.hp];
      await shoot(e, gun);
      const note = `${(hp0 - e.hp).toFixed(0)} damage, ${W.landed - l0} on the crosshair`;
      ok(`${gun}: one pull is one shot and one hit in the tally`, st.shots - s0 === 1 && st.hits - h0 === 1 && e.hp < hp0, note);
      e.remove();
    }
    await fresh('chorus');
    G.input.press('fire', true, 'x');
    const hot = await until(() => W.doing === 'vent', 9);
    G.input.press('fire', false, 'x');
    const cold = await until(() => W.heat <= 0.01 && !W.doing, 9);
    ok('chorus boils over, vents and cools', hot > 4 && hot < 7 && cold < 3, `${hot.toFixed(1)} s to boil, ${cold.toFixed(1)} s to cool`);
    await fresh('carbine');
    W.holster(true);
    await run(0.5);
    const n0 = W.shots;
    await run(0.3, 'fire');
    ok('holster(true): hands away, nothing fires', !W.visible && W.shots === n0);
    W.holster(false);
    await run(0.8);
    ok('holster(false): back up', W.visible && W.vm.lift.x > 0.9);

    // scope
    await fresh('reed');
    G.input.press('aim', true, 'x');
    await run(1.2);
    ok(
      'the long reed looks through its scope at 8 degrees',
      W.scoped && near(G.engine.camera.fov, 8, 0.2) && W.zoomFov === 8,
      G.engine.camera.fov.toFixed(2),
    );
    G.input.press('aim', false, 'x');
    await run(0.6);
    ok('... and out again', !W.scoped && G.engine.camera.fov > 60, G.engine.camera.fov.toFixed(1));

    // the key, the Ring, clappers
    await fresh('carbine');
    const L = G.level;
    const e = G.spawnEnemy('hush', { x: 0, y: 0, z: -0.6, yaw: 0 }, { alert: false, asleep: true });
    P.pos.set(0, 0, 1.0);
    await run(0.9);
    await run(1 / 60, 'melee');
    await run(0.5);
    ok('the key from behind puts a sleeper down', e.down);
    await fresh('carbine');
    const f = G.spawnEnemy('hush', { x: 2, y: 0, z: -4, yaw: 0 }, { alert: false, asleep: true });
    let heard = 0;
    const g = L.addTarget({ pos: { x: -3, y: 1, z: -4 }, r: 0.3, onRing: () => heard++ });
    const far = L.addTarget({ pos: { x: -3, y: 1, z: -14 }, r: 0.3, onRing: () => (heard += 100) });
    const hp = f.hp;
    await run(1 / 60, 'ring');
    await run(0.8);
    ok('the Ring hurts, staggers and shows', f.hp < hp && f.revealed > 0, `${(hp - f.hp).toFixed(1)} damage, shown for ${f.revealed?.toFixed(1)} s`);
    ok('... and calls onRing(player) once within nine metres', heard === 1, heard);
    const was = W.ringReady;
    await run(1 / 60, 'ring');
    await run(0.5);
    ok('... not again until it has settled', W.ringReady < 0.2 && W.ringReady >= was, W.ringReady.toFixed(2));
    W.ringer.wait = 0;
    W.canRing = false;
    await run(1 / 60, 'ring');
    await run(0.6);
    ok('canRing = false: a dull thud and nothing else', heard === 1);
    W.canRing = true;
    g.off = far.off = true;
    f.remove();
    await fresh('carbine');
    W.give('clapper', 3);
    const near2 = G.spawnEnemy('hush', { x: 0, y: 0, z: -13, yaw: 0 }, { alert: false, asleep: true });
    G.input.press('grenade', true, 'x');
    await run(0.4);
    G.input.press('grenade', false, 'x');
    const tb = await until(() => !G.combat.shots.length && W.grenades === 2 && !W.doing, 5);
    ok('clapper: thrown, and it goes off', W.grenades === 2, `${tb.toFixed(1)} s, sleeper at 14 m ${near2.down ? 'down' : near2.hp + ' left'}`);
    near2.remove();

    // what the Ring does to particular people
    await fresh('carbine');
    let rung = null;
    G.events.on('ring', (e) => (rung = e));
    const m2 = G.spawnEnemy('muffler', { x: -2, y: 0, z: -4, yaw: Math.PI }, { alert: true });
    const t3 = G.spawnEnemy('tick', { x: 2, y: 0, z: -4, yaw: Math.PI }, { alert: false, asleep: true });
    await run(0.5);
    const [sh, th, mh] = [m2.shield, t3.hp, m2.hp];
    await run(1 / 60, 'ring');
    await run(0.8);
    // (one that has swung its shield aside to fire takes it in person)
    const told = `shield ${sh} to ${m2.shield.toFixed(0)}, muffler ${mh} to ${m2.hp.toFixed(0)}, tick ${th} to ${t3.hp.toFixed(0)}`;
    ok('the Ring cracks a shield and shakes a Tick', (m2.shield < sh || m2.hp < mh) && t3.hp < th, told);
    ok("... and tells everybody: 'ring' { by, pos, r }", rung?.by === P && rung.r === 9 && Math.abs(rung.pos.z - P.pos.z) < 1);
    m2.remove();
    t3.remove();

    // a knock-out is heard and felt
    await fresh('reed');
    const heardOf = [];
    G.audio.play = function (n, o) {
      heardOf.push(n);
      return play.call(this, n, o);
    };
    const e5 = G.spawnEnemy('hush', { x: 0, y: 0, z: -9, yaw: Math.PI }, { alert: false });
    await run(0.1);
    await shoot(e5, 'reed');
    delete G.audio.play;
    ok('a knock-out has a sound of its own', e5.down && heardOf.filter((n) => n === 'knockout').length === 1, heardOf.join(' '));

    // thumbs
    for (const [device, helped] of [
      ['mouse', false],
      ['touch', true],
      ['pad', true],
    ]) {
      // prettier-ignore
      await fresh('carbine');
      G.input.setDevice(device);
      G.settings.assist = true;
      G.settings.autofire = false;
      const e = G.spawnEnemy('hush', { x: 0, y: 0, z: -9, yaw: Math.PI }, { alert: false, asleep: true });
      await run(0.3);
      P.pitch = Math.atan2(e.center().y - P.eye.y, P.eye.z - e.center().z);
      P.yaw = 0.035;
      await run(0.1);
      const bent = Math.atan2(-W.dir.x, -W.dir.z);
      ok(
        `${device}: ${helped ? 'shots lean towards the target' : 'no help at all'}`,
        helped ? Math.abs(bent) < 0.03 : near(bent, 0.035, 0.002),
        `2 degrees off, fired at ${((bent * 180) / Math.PI).toFixed(1)}`,
      );
      if (device === 'touch' && G.hud.touch?.on) {
        G.settings.autofire = true;
        P.yaw = 0;
        const n = W.shots;
        await run(0.8);
        ok('touch: automatic fire does the shooting when it is on', W.shots > n, `${W.shots - n} shots`);
        G.settings.autofire = false;
      }
      e.remove();
    }
    G.input.setDevice('mouse');

    // upgrades
    const { UPGRADES } = await import('/src/actors/weapons.js');
    const all = Object.keys(UPGRADES);
    ok(
      'UPGRADES: seven things, three tiers each',
      all.length === 7 && all.every((k) => UPGRADES[k].tiers.length === 3 && UPGRADES[k].tiers.every((t) => t.name && t.line && t.price && t.fx)),
    );
    for (const id of all) {
      const lines = [];
      for (let n = 0; n <= 3; n++) {
        up({ [id]: n });
        lines.push(JSON.stringify(W.def(id)));
      }
      ok(`${id}: each tier changes something`, new Set(lines).size === 4);
    }
    up({ vest: 3, carbine: 1 });
    await run(0.1);
    ok(
      'vest raises shield and health at once; a longer cylinder is a longer cylinder',
      P.maxShield === 100 && P.maxHp === 125 && W.def('carbine').mag === 36,
      `${P.maxShield} ${P.maxHp}`,
    );

    // things on the floor
    await fresh('carbine');
    W.give('clapper'); // the pouch
    P.pos.set(0, 0, -2);
    for (const [kind, get] of [
      ['carbine', () => W.ammo.carbine.spare],
      ['shutter', () => W.ammo.shutter.spare],
      ['bell', () => W.ammo.bell.spare],
      ['reed', () => W.ammo.reed.spare],
      ['clapper', () => W.grenades],
      ['tea', () => P.hp],
      ['ammo', () => ['carbine', 'shutter', 'bell', 'reed'].reduce((n, k) => n + W.ammo[k].spare, 0)],
    ]) {
      for (const k in W.ammo) W.ammo[k].spare = 1;
      W.ammo.carbine.spare = 40;
      W.grenades = 0;
      P.hp = 50;
      const v = get();
      G.dropPickup(G, { x: 0.8, y: 0, z: -2.6 }, kind);
      const t = await until(() => get() > v, 4);
      ok(`pickup: ${kind}`, get() > v, `+${(get() - v).toFixed(0)} after ${t.toFixed(1)} s`);
    }
    for (const k in W.ammo) W.ammo[k].spare = W.def(k).most;
    const n1 = G.pickups.all.length;
    G.dropPickup(G, { x: 0.5, y: 0, z: -2.3 }, 'shutter');
    await run(1.5);
    ok('nothing is wasted on full pockets', G.pickups.all.length === n1 + 1);
    W.restore(null);
    const at = { x: 0, y: 0, z: -20 };
    const left = [G.dropPickup(G, at, 'clapper').kind, G.dropPickup(G, at, 'ammo').kind];
    W.give('carbine');
    left.push(G.dropPickup(G, at, 'clapper').kind, G.spawnPickup(G, at, 'clapper').kind);
    ok('nobody drops what you have no use for yet', left.join() === 'tea,tea,carbine,clapper', left.join());
    up();
    return out;
  });
  for (const [good, what, note] of r) {
    if (!good) bad++;
    console.log(`${good ? ' ok ' : 'BAD '} ${what}${note ? `  (${note})` : ''}`);
  }
  console.log(`${r.filter((x) => x[0]).length} of ${r.length} hold`);
}
